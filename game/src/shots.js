// shots.js — adegan screenshot deterministik (?shot=cover|graze|gorge|over).
// BUKAN komposit: tiap adegan menata dunia nyata game (mesh, HUD, skor yang
// sama skalanya dengan yang dimainkan) lalu membekukannya untuk ditangkap
// headless. Seed yang sama selalu memberi frame yang sama.
//
// v2: adegan disusun sebagai POSTER, bukan tangkapan acak — kamera feri tetap,
// panel bukti (manifest + buku besar bahaya + bar malam) terisi penuh, angka
// besar hasil skala skor baru, dan satu momen klimaks bernama per frame:
// cover = feri PENUH di rantai NYARIS ×4; graze = rantai maksimum ×5;
// gorge = arwah ke-100 menyala emas; over = karam dengan rincian statistik.
// v2.1: tiap dermaga juga menuliskan arwahnya di papan kayu + label nama
// (setDockSpirit), feri memanggul papan manifestnya, dan gerbang malam di
// seberang menuliskan progres MALAM % — poster kini dibuktikan dunia.
import { CFG, SPIRITS } from './config.js';
import { Passengers } from './passengers.js';
import { addDockCrowd, setDockSpirit } from './river.js';

function clearWorld(ctx) {
  for (const arr of [ctx.rocks, ctx.whirls, ctx.docks]) {
    for (const g of arr) ctx.scene.remove(g);
    arr.length = 0;
  }
}

function placeRock(ctx, x, z, seed) {
  const g = ctx.river.createRock(x, z, seed);
  ctx.rocks.push(g);
  return g;
}
function placeWhirl(ctx, x, z) {
  const g = ctx.river.createWhirl(x, z);
  ctx.whirls.push(g);
  return g;
}
function placeDock(ctx, side, z, spirit, crowdSeed) {
  const g = ctx.river.createDock(side, z);
  if (spirit) {
    const ghost = Passengers.waitingGhost(spirit);
    ghost.position.set(-side * 1.6, 0.4, 0);
    g.add(ghost);
    g.userData.spirit = spirit;
    g.userData.ghostMesh = ghost;
  }
  addDockCrowd(g, 2, crowdSeed || 700);
  setDockSpirit(g, spirit);
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 4),
    new THREE.MeshBasicMaterial({ color: 0xffd27a }));
  marker.rotation.x = Math.PI; marker.position.set(0, 4.4, 0);
  marker.visible = false;
  g.add(marker); g.userData.marker = marker;
  ctx.docks.push(g);
  return g;
}

/** Naikkan arwah ke feri + catat di manifest penumpang (untuk HUD & kursi). */
function boardAboard(ctx, spirit, boardSide) {
  ctx.ferry.boardGhost(spirit);
  ctx.pax.board(spirit, boardSide);
}

/**
 * Tata status manifest malam ini agar panel kiri bercerita utuh:
 * siapa sudah diantar, siapa menunggu berikutnya, siapa yang terakhir.
 */
function stageManifest(ctx, deliveredIdx, queueSpirits, waitingIdx) {
  const { pax } = ctx;
  pax.deliveredNames = deliveredIdx.map((i) => SPIRITS[i]);
  pax.delivered = deliveredIdx.length;
  pax.queue = queueSpirits.map((i) => SPIRITS[i]);
  pax.waitingSpawned = waitingIdx;
}

export function stageShot(name, seed, ctx) {
  const { state, hud, ferry, pax, director, river, spawnPopup } = ctx;
  clearWorld(ctx);
  ferry.reset();
  pax.reset();
  director.reset();
  state.screen = 'play';
  state.paused = false;
  state.boostTime = 0; state.boostCooldown = 0; state.shake = 0;
  state.chainTimer = 3.2;

  if (name === 'cover') {
    // POSTER UTAMA — Babak 2, Wave 4: feri PENUH 4 arwah di tengah rantai
    // NYARIS ×4, manifest 95/100, satu antar lagi menuju arwah ke-100.
    state.score = 487200; state.best = 487200; state.lives = 2; state.delivered = 7;
    state.rocksPassed = 23; state.grazes = 11; state.chain = 4; state.chainBest = 5; state.whirls = 3;
    director.wave = 4; director.babak = 1;
    river.setBabak(1); ferry.babak = 1;
    ferry.x = -2;
    stageManifest(ctx, [1, 2, 5, 7, 8, 10, 11], [9, 12], 1);
    boardAboard(ctx, SPIRITS[3], -1);   // Mbak Laras
    boardAboard(ctx, SPIRITS[0], 1);    // Mbah Wiryo
    boardAboard(ctx, SPIRITS[6], -1);   // Bang Jali
    boardAboard(ctx, SPIRITS[4], 1);    // Ki Ageng
    placeRock(ctx, 2.5, -9, 101); placeRock(ctx, -6, -15, 102); placeRock(ctx, 5, -22, 103);
    placeRock(ctx, -2, -30, 104); placeRock(ctx, 7.5, -5, 105);
    placeWhirl(ctx, 6, -13);
    placeDock(ctx, -1, -7, SPIRITS[9], 701);   // Bu Ratna menunggu di kiri + kerumunan
    placeDock(ctx, 1, -20, null, 702);
    spawnPopup(2.5, 2.7, -9, [
      { text: '+10.000', size: 46, color: '#8dff9e' },
      { text: 'NYARIS ×4', size: 32, color: '#fff3d6' },
    ], true);
    spawnPopup(6, 3.0, -13, [
      { text: '+1.500', size: 46, color: '#7df3ff' },
      { text: 'TEPI PUSARAN', size: 32, color: '#fff3d6' },
    ], true);
    hud.flashSticky('NYARIS BERUNTUN ×4!', 'gain');
    // (teks kilat dijaga pendek: angka dibuktikan popup di dunia + chip rantai)
    hud.event('Feri PENUH — tarif ×2! Antar ke dermaga menyala; arwah ke-100 menunggu di seberang.');
  } else if (name === 'graze') {
    // Rantai maksimum: feri penuh menyisir karang kelima berturut-turut.
    state.score = 315400; state.best = 487200; state.lives = 2; state.delivered = 6;
    state.rocksPassed = 17; state.grazes = 9; state.chain = 5; state.chainBest = 5; state.whirls = 2;
    director.wave = 4; director.babak = 1;
    river.setBabak(1); ferry.babak = 1;
    ferry.x = 1.2;
    stageManifest(ctx, [1, 2, 5, 7, 9, 10], [8, 11, 12], 1);
    boardAboard(ctx, SPIRITS[3], -1);
    boardAboard(ctx, SPIRITS[0], 1);
    boardAboard(ctx, SPIRITS[6], -1);
    boardAboard(ctx, SPIRITS[4], 1);
    placeRock(ctx, 3.8, -2.5, 201);      // karang di samping haluan — NYARIS
    placeRock(ctx, -5, -12, 202); placeRock(ctx, 6, -18, 203);
    placeWhirl(ctx, -7, -20);
    placeDock(ctx, 1, -9, SPIRITS[8], 703);
    spawnPopup(3.8, 2.7, -2.5, [
      { text: '+12.500', size: 46, color: '#8dff9e' },
      { text: 'NYARIS ×5', size: 32, color: '#fff3d6' },
    ], true);
    hud.flashSticky('RANTAI NYARIS ×5!', 'gain');
    hud.event('Feri penuh 4 arwah — tarif ×2, tapi feri lebih lambat & lebar!');
  } else if (name === 'gorge') {
    // Babak 3, ngarai sempit, bulan nyaris tenggelam, manifest 99/100 menyala:
    // SANG PENYEBERANG menunggu di dermaga kanan, menyala emas.
    state.score = 968300; state.best = 968300; state.lives = 1; state.delivered = 11;
    state.rocksPassed = 31; state.grazes = 14; state.chain = 2; state.chainBest = 5; state.whirls = 5;
    director.wave = 6; director.babak = 2;
    river.setBabak(2); ferry.babak = 2;
    state.time = 90;                    // malam sudah larut — bulan rendah
    river.moon.position.set(-26, 0, -95);
    river.moonHalo.position.set(-26, 0, -94.5);
    ferry.x = 0.4;
    stageManifest(ctx, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [12], 1);
    boardAboard(ctx, SPIRITS[11], 1);   // Mbah Sarinem, antar terakhir sebelum puncak
    placeRock(ctx, -3.5, -8, 301); placeRock(ctx, 3.8, -14, 302);
    placeRock(ctx, -4, -22, 303); placeRock(ctx, 4.2, -28, 304);
    placeWhirl(ctx, 0, -20);
    placeDock(ctx, 1, -6, SPIRITS[SPIRITS.length - 1], 704); // SANG PENYEBERANG
    placeDock(ctx, -1, -16, null, 705);
    hud.event('MANIFEST 99/100 — arwah terakhir menunggu: SANG PENYEBERANG.');
  } else {
    // 'over' (dan apa pun): GAME OVER dengan skor final + rincian statistik.
    state.score = 584700; state.best = 968300; state.lives = 0; state.delivered = 9;
    state.rocksPassed = 31; state.grazes = 14; state.chain = 0; state.chainBest = 5; state.whirls = 5;
    director.wave = 5; director.babak = 2;
    river.setBabak(2); ferry.babak = 2;
    state.screen = 'over';
    ferry.x = -1;
    ferry.group.rotation.z = 0.55;      // feri karam, miring
    ferry.group.position.y = -0.35;
    stageManifest(ctx, [0, 1, 2, 3, 4, 5, 6, 7, 8], [9, 10, 11, 12], 0);
    placeRock(ctx, 1.5, -4, 401); placeRock(ctx, -5, -14, 402); placeRock(ctx, 4, -24, 403);
    hud.showGameOver(state.score, state.best, 'TERTABRAK KARANG!', state.delivered, {
      rocks: state.rocksPassed, grazes: state.grazes, chain: state.chainBest, whirls: state.whirls,
    });
  }
  ctx.syncHud();
  hud.setScore(state.score, state.best);
  hud.setLives(state.lives);
  hud.setWave(director.wave, director.babak);
  hud.setManifest(state.delivered);
  hud.setAboard(pax.aboard.length);
  return { screen: state.screen };
}
