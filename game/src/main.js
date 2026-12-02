// main.js — loop utama PENYEBERANG TERAKHIR: state machine, tabrakan, skor,
// kamera, dan pengikat semua modul. Satu-satunya modul yang tahu urutan frame.
import { CFG, BABAK } from './config.js';
import { River, addDockCrowd, setDockSpirit } from './river.js';
import { makeTag } from './signs.js';
import { Ferry } from './ferry.js';
import { Passengers } from './passengers.js';
import { Director } from './waves.js';
import { Hud } from './hud.js';
import { AudioEngine } from './audio.js';
import { Input } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot') || null;
const SEED = Number(params.get('seed') || '1');

const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 300);
camera.position.set(...CFG.CAM_POS);

const river = new River(scene);
const ferry = new Ferry(scene);
const pax = new Passengers();
const director = new Director();
const hud = new Hud(document.getElementById('hud'));
const audio = new AudioEngine();
const input = new Input();

const state = {
  screen: 'title',      // title | play | over | ending
  score: 0,
  best: 0,
  lives: CFG.LIVES,
  delivered: 0,
  speedFactor: 1.0,
  boostTime: 0,
  boostCooldown: 0,
  shake: 0,
  time: 0,
  // Buku besar risiko (dibaca panel ARUS & BAHAYA + layar game over).
  rocksPassed: 0,
  grazes: 0,
  chain: 0,          // rantai NYARIS aktif (pengganda bonus graze)
  chainBest: 0,
  chainTimer: 0,     // sisa detik sebelum rantai putus
  whirls: 0,
  endless: false,
  paused: false,
  frozen: false,        // mode ?shot=: dunia dibekukan untuk screenshot
};
try { state.best = Number(localStorage.getItem('lete-best') || '0') || 0; } catch { /* abaikan */ }

const rocks = [];    // THREE.Group karang
const whirls = [];   // THREE.Group pusaran
const docks = [];    // THREE.Group dermaga

function saveBest() {
  if (state.score > state.best) {
    state.best = state.score;
    try { localStorage.setItem('lete-best', String(state.best)); } catch { /* abaikan */ }
  }
}

function clearWorld() {
  for (const arr of [rocks, whirls, docks]) {
    for (const g of arr) scene.remove(g);
    arr.length = 0;
  }
}

function startGame(endless = false) {
  clearWorld();
  pax.reset();
  director.reset();
  ferry.reset();
  state.screen = 'play';
  state.score = 0;
  state.lives = CFG.LIVES;
  state.delivered = 0;
  state.speedFactor = 1.0;
  state.boostTime = 0; state.boostCooldown = 0;
  state.rocksPassed = 0; state.grazes = 0;
  state.chain = 0; state.chainBest = 0; state.chainTimer = 0; state.whirls = 0;
  state.shake = 0; state.endless = endless; state.paused = false;
  river.setBabak(0);
  ferry.babak = 0;
  hud.hideScreen();
  syncHud();
  hud.event('Antar arwah ke dermaga yang menyala — pelankan arus untuk merapat!');
}

const CHAIN_WINDOW = 4;   // detik untuk menyambung rantai NYARIS sebelum putus

/** Baris panel MANIFEST: di feri -> menunggu -> antrean -> terakhir diantar. */
function manifestRows() {
  const rows = [];
  for (const a of pax.aboard) rows.push({ name: a.spirit.name, story: a.spirit.story, status: 'aboard' });
  const waiting = docks.filter((d) => d.userData.spirit).map((d) => d.userData.spirit);
  for (const s of waiting) rows.push({ name: s.name, story: s.story, status: 'wait' });
  let qi = pax.waitingSpawned;
  while (rows.length < 6 && qi < pax.queue.length) {
    const s = pax.queue[qi++];
    if (!waiting.includes(s) && !pax.aboard.some((a) => a.spirit === s)) {
      rows.push({ name: s.name, story: s.story, status: 'wait' });
    }
  }
  for (const s of pax.deliveredNames.slice(-2)) rows.push({ name: s.name, story: s.story, status: 'done' });
  return rows.slice(0, 5);
}

/** Nama pendek untuk papan feri: 'Mbak Laras' -> 'LARAS'. */
function shortName(name) {
  if (name === 'SANG PENYEBERANG') return 'PENYEBERANG';
  const parts = name.split(' ');
  return parts[parts.length - 1].toUpperCase();
}

/** Papan manifest DI ATAS FERI (dalam adegan): siapa menumpang & tujuannya. */
function updateFerryTag() {
  ferry.setTag(pax.aboard.map((a) => `${shortName(a.spirit.name)}→${a.destSide < 0 ? 'KIRI' : 'KANAN'}`));
}

/** Papan gerbang malam di seberang (dalam adegan): progres menuju arwah ke-100. */
function updateBanner() {
  const pct = Math.round((state.delivered / CFG.SPIRITS_TO_WIN) * 100);
  const final = state.delivered >= CFG.SPIRITS_TO_WIN - 1;
  river.setBanner([
    { text: `MALAM ${pct}%`, size: 150, color: '#ffd27a' },
    {
      text: final ? 'ARWAH KE-100: SANG PENYEBERANG MENUNGGU' : `${BABAK[director.babak].name} — MENUJU ARWAH KE-100`,
      size: 72, color: '#fff3d6',
    },
  ]);
}

function syncHud() {
  hud.setScore(state.score, state.best);
  hud.setLives(state.lives);
  hud.setWave(director.wave, director.babak);
  hud.setManifest(state.delivered);
  hud.setAboard(pax.aboard.length);
  hud.setChain(state.chain, state.chainTimer / CHAIN_WINDOW);
  hud.setNight(state.delivered, director.babak);
  hud.setManifestList(manifestRows(), state.delivered);
  hud.setLedger({
    rocks: state.rocksPassed, grazes: state.grazes, chain: state.chain,
    whirls: state.whirls, full: pax.aboard.length >= CFG.MAX_ABOARD,
  });
  updateFerryTag();
  updateBanner();
}

function addScore(n, label) {
  state.score += n;
  hud.setScore(state.score, state.best);
  if (label) hud.flash(label, 'gain');
}

// ---- Popup skor melayang DI DALAM dunia (pola pemenang: callout menempel
// di titik aksi, membawa nama mekanik + angka) — sprite yang naik perlahan
// lalu memudar. `hold` membekukannya untuk adegan poster (?shot=). ----
const popups = [];
function spawnPopup(x, y, z, lines, hold = false) {
  const s = makeTag(1.5, lines, { fog: false });
  s.position.set(x, y, z);
  scene.add(s);
  popups.push({ s, t: 0, hold });
  return s;
}
function updatePopups(dt) {
  for (let i = popups.length - 1; i >= 0; i--) {
    const p = popups[i];
    if (p.hold) continue;
    p.t += dt;
    p.s.position.y += dt * 1.7;
    p.s.material.opacity = Math.max(0, 1 - p.t / 1.25);
    if (p.t >= 1.25) { scene.remove(p.s); popups.splice(i, 1); }
  }
}
const fmtId = (n) => n.toLocaleString('id-ID');

function gameOver(cause) {
  state.screen = 'over';
  saveBest();
  audio.crash();
  hud.showGameOver(state.score, state.best, cause, state.delivered, {
    rocks: state.rocksPassed, grazes: state.grazes, chain: state.chainBest, whirls: state.whirls,
  });
}

function winEnding() {
  state.screen = 'ending';
  saveBest();
  audio.win();
  // Fajar: langit memanas perlahan (dilakukan di loop lewat state.dawnT).
  state.dawnT = 0;
  hud.showEnding(state.score, state.best);
}

// ---- spawn (dipanggil Director) ----
function spawnRock(x, z, seed) {
  const g = river.createRock(x, z, seed);
  rocks.push(g);
}
function spawnWhirl(x, z) {
  const g = river.createWhirl(x, z);
  whirls.push(g);
}
function spawnDock(side) {
  const spirit = pax.takeNext();
  const g = river.createDock(side, CFG.SPAWN_Z);
  addDockCrowd(g, 2, 5000 + Math.floor(Math.random() * 4000));
  if (spirit) {
    const ghost = Passengers.waitingGhost(spirit);
    ghost.position.set(-side * 1.6, 0.4, 0);
    g.add(ghost);
    g.userData.spirit = spirit;
    g.userData.ghostMesh = ghost;
  }
  setDockSpirit(g, spirit);
  // Penanda panah: menyala bila dermaga ini tujuan arwah di feri.
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 4),
    new THREE.MeshBasicMaterial({ color: 0xffd27a }));
  marker.rotation.x = Math.PI; marker.position.set(0, 4.4, 0);
  marker.visible = false;
  g.add(marker);
  g.userData.marker = marker;
  docks.push(g);
}

// ---- tabrakan & interaksi ----
function hitFerry(cause) {
  if (ferry.invuln > 0 || state.screen !== 'play') return;
  state.chain = 0; state.chainTimer = 0;   // tertabrak = rantai NYARIS putus
  state.lives -= 1;
  ferry.invuln = 2.0;
  state.shake = 0.7;
  hud.setLives(state.lives);
  audio.crash();
  if (state.lives <= 0) {
    gameOver(cause);
  } else {
    hud.flash(cause + ' — NYAWA ' + state.lives, 'hurt');
    hud.event(cause + ' Feri oleng! Dua detik kebal — menjauhlah dari karang.');
  }
}

function updatePlay(dt) {
  const edges = input.consumeEdges();

  // Kecepatan arus: tahan ↑ untuk cepat, ↓ untuk lambat.
  if (input.faster) state.speedFactor = Math.min(CFG.SPEED_MAX, state.speedFactor + dt * 0.9);
  if (input.slower) state.speedFactor = Math.max(CFG.SPEED_MIN, state.speedFactor - dt * 0.9);
  if (edges.boost && state.boostCooldown <= 0 && state.boostTime <= 0) {
    state.boostTime = CFG.BOOST_TIME; state.boostCooldown = CFG.BOOST_COOLDOWN;
  }
  state.boostCooldown = Math.max(0, state.boostCooldown - dt);
  state.boostTime = Math.max(0, state.boostTime - dt);
  // Rantai NYARIS meluruh: lewati karang berikutnya sebelum barnya habis.
  if (state.chain > 0) {
    state.chainTimer -= dt;
    if (state.chainTimer <= 0) { state.chain = 0; state.chainTimer = 0; syncHud(); }
    else hud.setChain(state.chain, state.chainTimer / CHAIN_WINDOW);
  }
  const boosting = state.boostTime > 0;
  const scroll = CFG.SCROLL_BASE * state.speedFactor * (boosting ? CFG.BOOST_MULT : 1);

  // Kemudi (menjawab di frame yang sama).
  ferry.babak = director.babak;
  ferry.move(input.steer(), dt);

  // Sutradara: spawn + eskalasi wave/babak.
  director.update(dt, {
    delivered: state.delivered,
    hasWaitingSpirit: () => pax.hasNext() || pax.aboard.length > 0,
    spawnRock, spawnWhirl, spawnDock,
    onWave: (w) => {
      addScore(CFG.WAVE_BONUS, `WAVE ${w} — BONUS +${CFG.WAVE_BONUS}`);
      audio.waveUp();
    },
    onBabak: (b) => {
      river.setBabak(b);
      hud.setWave(director.wave, b);
      hud.flash(`BABAK ${b + 1} — ${BABAK[b].name}`, 'babak');
      hud.event(BABAK[b].sub);
      audio.waveUp();
    },
  });
  hud.setWave(director.wave, director.babak);

  // Gerakkan dunia ke arah kamera.
  const move = (arr, extra) => {
    for (let i = arr.length - 1; i >= 0; i--) {
      const g = arr[i];
      g.position.z += scroll * dt;
      if (extra) extra(g, dt, scroll);
      if (g.position.z > CFG.DESPAWN_Z) { scene.remove(g); arr.splice(i, 1); }
    }
  };
  move(rocks);
  move(whirls, (g, dt2) => {
    g.userData.spin += dt2 * 2.4;
    g.children[1].rotation.z = g.userData.spin;
    g.children[2].rotation.z = -g.userData.spin * 1.4;
  });
  move(docks, (g, dt2) => {
    // Penanda tujuan berkedip bila ada arwah di feri yang menuju sisi ini.
    const isTarget = pax.aboard.some((a) => a.destSide === g.userData.side);
    g.userData.marker.visible = isTarget;
    if (isTarget) g.userData.marker.position.y = 4.4 + Math.sin(state.time * 4) * 0.25;
    if (g.userData.ghostMesh) g.userData.ghostMesh.position.y = 0.4 + Math.sin(state.time * 2 + g.position.z) * 0.15;
  });

  // --- Karang: tabrakan & NYARIS (graze) ---
  for (const g of rocks) {
    const dx = g.position.x - ferry.x;
    const dz = g.position.z - ferry.z;
    const d = Math.hypot(dx, dz);
    const rr = g.userData.radius + ferry.radius * 0.8;
    if (d < rr) {
      hitFerry('TERTABRAK KARANG!');
      scene.remove(g); rocks.splice(rocks.indexOf(g), 1);
      break;
    }
    if (!g.userData.grazed && d < CFG.GRAZE_DIST + g.userData.radius * 0.5 && d > rr && Math.abs(dz) < 6) {
      g.userData.grazed = true;
      state.chain = Math.min(CFG.GRAZE_CHAIN_MAX, state.chain + 1);
      state.chainBest = Math.max(state.chainBest, state.chain);
      state.chainTimer = CHAIN_WINDOW;
      state.grazes += 1;
      addScore(CFG.SCORE_GRAZE * state.chain,
        state.chain > 1 ? `NYARIS ×${state.chain}! +${CFG.SCORE_GRAZE * state.chain}` : `NYARIS! +${CFG.SCORE_GRAZE}`);
      spawnPopup(g.position.x, 2.7, g.position.z, [
        { text: '+' + fmtId(CFG.SCORE_GRAZE * state.chain), size: 46, color: '#8dff9e' },
        { text: 'NYARIS ×' + state.chain, size: 32, color: '#fff3d6' },
      ]);
      syncHud();
      audio.graze();
    }
    if (!g.userData.passed && g.position.z > ferry.z + 5) {
      g.userData.passed = true;
      state.rocksPassed += 1;
    }
  }

  // --- Pusaran: sedot + tabrakan; tepi = shortcut berbayar ---
  for (const g of [...whirls]) {
    const dx = g.position.x - ferry.x;
    const dz = g.position.z - ferry.z;
    const d = Math.hypot(dx, dz);
    if (d < 8 && Math.abs(dz) < 7) {
      // Tarikan ke pusat pusaran — makin dekat makin kuat.
      ferry.x += (dx / Math.max(d, 0.5)) * (1 - d / 8) * 3.2 * dt;
    }
    if (d < g.userData.hurtRadius + ferry.radius * 0.6) {
      hitFerry('TERSEDOT PUSARAN!');
      scene.remove(g); whirls.splice(whirls.indexOf(g), 1);
      continue;
    }
    if (!g.userData.edgeBonus && d < 4.6 && d > g.userData.hurtRadius + 0.6 && Math.abs(dz) < 4) {
      g.userData.edgeBonus = true;
      state.whirls += 1;
      addScore(CFG.SCORE_WHIRL_EDGE, `POTONG PUSARAN +${CFG.SCORE_WHIRL_EDGE}`);
      spawnPopup(g.position.x, 3.0, g.position.z, [
        { text: '+' + fmtId(CFG.SCORE_WHIRL_EDGE), size: 46, color: '#7df3ff' },
        { text: 'TEPI PUSARAN', size: 32, color: '#fff3d6' },
      ]);
      state.boostTime = Math.max(state.boostTime, 0.6);
      audio.whirl();
    }
  }

  // --- Dermaga: antar (turun) dulu, lalu jemput (naik) ---
  for (const g of [...docks]) {
    const near = Math.abs(g.position.z - ferry.z) < CFG.DOCK_PICKUP_DIST &&
      Math.abs(g.position.x - ferry.x) < 3.4;
    if (!near) continue;
    // 1) Turunkan arwah yang tujuannya sisi ini (butuh melambat juga).
    if (state.speedFactor <= CFG.DOCK_SLOW_MAX) {
      const arrived = pax.alightAt(g.userData.side);
      if (arrived.length > 0) {
        const full = ferry.ghosts.length + arrived.length >= CFG.MAX_ABOARD;
        for (const spirit of arrived) {
          const idx = ferry.ghosts.findIndex((gg) => gg.spirit === spirit);
          if (idx >= 0) ferry.alightGhost(idx);
          state.delivered += 1;
          const fare = CFG.SCORE_DELIVERY * (full ? CFG.FULL_FERRY_MULT : 1);
          state.score += fare;
        }
        hud.setScore(state.score, state.best);
        hud.setManifest(state.delivered);
        hud.setAboard(pax.aboard.length);
        updateFerryTag();
        spawnPopup(g.position.x, 3.4, g.position.z, [
          { text: '+' + fmtId(CFG.SCORE_DELIVERY * (full ? CFG.FULL_FERRY_MULT : 1) * arrived.length), size: 46, color: '#ffd27a' },
          { text: full ? 'TARIF PENUH ×2' : 'ANTAR SAMPAI', size: 32, color: '#fff3d6' },
        ]);
        audio.deliver();
        const last = arrived[arrived.length - 1];
        hud.flash(last.name === 'SANG PENYEBERANG'
          ? 'SANG PENYEBERANG SAMPAI — FAJAR MENYINGSING'
          : `${arrived.map((s) => s.name).join(', ')} SAMPAI +${CFG.SCORE_DELIVERY * (full ? CFG.FULL_FERRY_MULT : 1)}${full ? ' (FERI PENUH ×2!)' : ''}`, 'gain');
        hud.event(arrived.map((s) => `${s.name} — ${s.story}`).join(' • '));
        if (state.delivered >= CFG.SPIRITS_TO_WIN && !state.endless) { winEnding(); return; }
        syncHud();
      }
      // 2) Jemput arwah yang menunggu di dermaga ini.
      const spirit = g.userData.spirit;
      if (spirit && pax.aboard.length < CFG.MAX_ABOARD) {
        if (ferry.boardGhost(spirit) && pax.board(spirit, g.userData.side)) {
          if (g.userData.ghostMesh) { g.remove(g.userData.ghostMesh); g.userData.ghostMesh = null; }
          g.userData.spirit = null;
          setDockSpirit(g, null);
          addScore(CFG.SCORE_PICKUP, `${spirit.name} NAIK +${CFG.SCORE_PICKUP}`);
          spawnPopup(g.position.x, 3.4, g.position.z, [
            { text: '+' + fmtId(CFG.SCORE_PICKUP), size: 46, color: '#ffe9a8' },
            { text: 'NAIK: ' + shortName(spirit.name), size: 32, color: '#fff3d6' },
          ]);
          hud.setAboard(pax.aboard.length);
          updateFerryTag();
          hud.event(`${spirit.name} naik — ${spirit.story}. Tujuan: ${pax.destFor(g.userData.side) < 0 ? 'DERMAGA KIRI' : 'DERMAGA KANAN'}.`);
          audio.pickup();
        }
      }
    }
  }

  river.update(dt, scroll, state.time);
  ferry.update(dt, state.time);
}

// ---- kamera chase miring tetap ----
function updateCamera(dt) {
  const targetX = ferry.x * CFG.CAM_FOLLOW_X;
  camera.position.x += (targetX - camera.position.x) * Math.min(1, dt * 3);
  camera.position.y = CFG.CAM_POS[1];
  camera.position.z = CFG.CAM_POS[2];
  if (state.shake > 0) {
    state.shake -= dt;
    camera.position.x += (Math.random() - 0.5) * state.shake * 0.9;
    camera.position.y += (Math.random() - 0.5) * state.shake * 0.9;
  }
  camera.lookAt(CFG.CAM_LOOK[0], CFG.CAM_LOOK[1], CFG.CAM_LOOK[2]);
}

// ---- loop ----
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  updatePopups(dt);

  if (state.screen === 'play') {
    // Jeda (P) ditangani di sini agar bisa dinyalakan/dimatikan saat updatePlay berhenti.
    if (input.pausePressed) {
      input.pausePressed = false;
      state.paused = !state.paused;
      hud.event(state.paused ? 'JEDA — tekan P untuk lanjut' : 'Lanjut berlayar…');
    }
    if (!state.paused && !state.frozen) updatePlay(dt);
    else if (state.paused) {
      const e = input.consumeEdges();
      if (e.restart) startGame(false);
    }
  } else if (state.screen === 'title' || state.screen === 'over') {
    // Latar hidup di balik panel: sungai mengalir pelan.
    river.update(dt, 2.0, state.time);
    ferry.update(dt, state.time);
  } else if (state.screen === 'ending') {
    // Fajar: langit memanas dari ungu malam ke jingga.
    state.dawnT = Math.min(1, (state.dawnT || 0) + dt * 0.25);
    const c = new THREE.Color(0x1a1030).lerp(new THREE.Color(0xff9a52), state.dawnT);
    scene.background.copy(c);
    scene.fog.color.copy(c);
    river.update(dt, 1.0, state.time);
    ferry.update(dt, state.time);
  }

  if (state.screen !== 'play') {
    const edges = input.consumeEdges();
    if (edges.confirm || edges.restart) {
      audio.unlock();
      if (state.screen === 'ending' && edges.restart) startGame(true); // R di ending = endless
      else startGame(false);
    } else if (input.pointerX !== null) {
      // Klik di layar judul/game-over/ending = mulai (pointer steering hanya saat bermain).
      audio.unlock();
      input.pointerX = null; input.pointerSide = 0;
      startGame(false);
    }
  }

  updateCamera(dt);
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---- mode screenshot deterministik: ?shot=cover|graze|gorge|over ----
if (SHOT) {
  state.frozen = true;
  stageShot(SHOT, SEED, { scene, river, ferry, pax, director, hud, state, rocks, whirls, docks, spawnRock, spawnWhirl, spawnDock, spawnPopup, syncHud });
} else {
  hud.showTitle();
  syncHud();
}

// Untuk pengujian otomatis & debug: window.__lete
window.__lete = { state, pax, director, ferry, rocks, whirls, docks, startGame, version: '2.0.0' };
requestAnimationFrame(frame);
