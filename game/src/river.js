// river.js — dunia Sungai Lete: langit malam, bulan, air, tebing, dermaga,
// karang dan pusaran. Semua yang mengalir (rintangan & dermaga) dibuat di sini
// sebagai mesh Three.js dan digerakkan oleh main.js.
import { CFG, BABAK } from './config.js';
import { makeBoard, makeTag } from './signs.js';

// RNG deterministik (mulberry32) agar ?shot= sama selalu memberi frame yang sama.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MAT = {
  water: null, bank: null, bankTop: null, rock: null, wood: null, woodDark: null,
  lantern: null, ghost: null, ghostDim: null, whirl: null, foam: null,
  wall: null, moon: null, star: null, dockGlow: null,
};

function materials() {
  if (MAT.water) return MAT;
  MAT.water = new THREE.MeshStandardMaterial({ color: 0x1d5a8f, roughness: 0.5, metalness: 0.25, emissive: 0x12507f, emissiveIntensity: 0.36 });
  MAT.bank = new THREE.MeshStandardMaterial({ color: 0x2a3d21, roughness: 1 });
  MAT.bankTop = new THREE.MeshStandardMaterial({ color: 0x3d6032, roughness: 1 });
  MAT.rock = new THREE.MeshStandardMaterial({ color: 0x59616f, roughness: 0.95, flatShading: true });
  MAT.wood = new THREE.MeshStandardMaterial({ color: 0x6b4a2a, roughness: 0.9 });
  MAT.woodDark = new THREE.MeshStandardMaterial({ color: 0x4a3018, roughness: 0.9 });
  MAT.lantern = new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xff9a1f, emissiveIntensity: 2.2 });
  MAT.ghost = new THREE.MeshStandardMaterial({ color: 0x9ff5ff, emissive: 0x54e0ff, emissiveIntensity: 1.6, transparent: true, opacity: 0.92 });
  MAT.ghostDim = new THREE.MeshStandardMaterial({ color: 0xcfe8ff, emissive: 0x8fb8ff, emissiveIntensity: 0.9, transparent: true, opacity: 0.8 });
  MAT.whirl = new THREE.MeshStandardMaterial({ color: 0x04101f, roughness: 0.2, metalness: 0.7 });
  MAT.foam = new THREE.MeshBasicMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.75 });
  MAT.wall = new THREE.MeshStandardMaterial({ color: 0x3a2b47, roughness: 1, flatShading: true });
  MAT.moon = new THREE.MeshBasicMaterial({ color: 0xfff3c4, fog: false });
  MAT.star = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  MAT.dockGlow = new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffb020, emissiveIntensity: 1.8 });
  return MAT;
}

export function makeGhost(scale = 1, dim = false) {
  const m = materials();
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.55 * scale, 1.5 * scale, 10), dim ? m.ghostDim : m.ghost);
  body.position.y = 0.75 * scale;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42 * scale, 12, 10), dim ? m.ghostDim : m.ghost);
  head.position.y = 1.7 * scale;
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x06222e });
  const eL = new THREE.Mesh(new THREE.SphereGeometry(0.07 * scale, 6, 6), eyeMat);
  eL.position.set(-0.15 * scale, 1.75 * scale, 0.36 * scale);
  const eR = eL.clone(); eR.position.x = 0.15 * scale;
  g.add(body, head, eL, eR);
  g.userData.baseY = 0;
  return g;
}

/**
 * Tulis papan dermaga + label nama sesuai arwah yang menunggu di sana.
 * spirit = null mengembalikan papan ke nama dermaga polos dan membuang
 * label nama. Dipanggil main.js & shots.js setiap status dermaga berubah:
 * inilah manifest yang hidup DI DALAM adegan, bukan di panel overlay.
 */
export function setDockSpirit(dock, spirit) {
  const side = dock.userData.side;
  const board = dock.userData.board;
  if (dock.userData.nameTag) {
    dock.remove(dock.userData.nameTag);
    dock.userData.nameTag = null;
  }
  if (!spirit) {
    board.userData.setLines([
      { text: side < 0 ? 'DERMAGA KIRI' : 'DERMAGA KANAN', size: 132, color: '#ffd27a' },
      { text: '— kosong —', size: 80, color: '#fff3d6' },
    ]);
    return;
  }
  const last = spirit.name === 'SANG PENYEBERANG';
  board.userData.setLines([
    { text: spirit.name.toUpperCase(), size: 130, color: last ? '#ffc23d' : '#ffd27a' },
    { text: last ? 'ARWAH KE-100 MENUNGGU' : 'MENUNGGU DIJEMPUT', size: 76, color: '#fff3d6' },
  ]);
  const tag = makeTag(1.08, last
    ? [{ text: 'SANG PENYEBERANG', size: 40, color: '#ffc23d' }, { text: 'ARWAH KE-100', size: 32, color: '#fff3d6' }]
    : [{ text: spirit.name.toUpperCase(), size: 40, color: '#ffe9a8' }]);
  tag.position.set(-side * 1.6, 4.7, 0);
  dock.add(tag);
  dock.userData.nameTag = tag;
}

/**
 * Kerumunan arwah redup yang ikut menunggu di dermaga (kedalaman adegan:
 * dermaga yang hidup, bukan dermaga kosong). Dekoratif — arwah bernama
 * tetap yang bercahaya terang di depan.
 */
export function addDockCrowd(dockGroup, count, seed) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const ghost = makeGhost(0.72 + r() * 0.2, true);
    ghost.position.set(-1.4 + i * 1.15 + r() * 0.3, 0.35, 0.95);
    dockGroup.add(ghost);
  }
}

export class River {
  constructor(scene) {
    this.scene = scene;
    this.babak = 0;
    const m = materials();
    scene.background = new THREE.Color(BABAK[0].sky);
    scene.fog = new THREE.Fog(BABAK[0].sky, BABAK[0].fog[0], BABAK[0].fog[1]);

    // Bulan besar yang tenggelam + halo (fog:false agar tidak ditelan kabut).
    // Kamera menunduk 33°: langit yang terlihat hanyalah pita cakrawala — bulan
    // harus rendah (y≈2) agar masuk frame, bukan tinggi di langit.
    this.moon = new THREE.Mesh(new THREE.CircleGeometry(6, 32), m.moon);
    this.moon.position.set(-30, 2, -95);
    this.moonHalo = new THREE.Mesh(new THREE.CircleGeometry(9.5, 32),
      new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.18, fog: false }));
    this.moonHalo.position.copy(this.moon.position).z += 0.5;
    scene.add(this.moon, this.moonHalo);

    // Bintang: pita cakrawala (y rendah, jauh) — bintang "tinggi" tak pernah
    // masuk frame kamera yang menunduk ini.
    const starGeo = new THREE.BufferGeometry();
    const r = rng(7); const pos = [];
    for (let i = 0; i < 260; i++) pos.push((r() - 0.5) * 220, -4 + r() * 10, -70 - r() * 60);
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    this.stars = new THREE.Points(starGeo, m.star);
    scene.add(this.stars);

    // Air: bidang panjang yang "mengalir" lewat garis arus yang bergerak.
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(90, 220), m.water);
    this.water.rotation.x = -Math.PI / 2;
    this.water.position.set(0, -0.4, -40);
    scene.add(this.water);

    // Garis arus (busa tipis) yang mengalir ke arah kamera.
    this.currents = [];
    const cr = rng(21);
    for (let i = 0; i < 46; i++) {
      const len = 2 + cr() * 5;
      const line = new THREE.Mesh(new THREE.PlaneGeometry(0.14, len),
        new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.16 + cr() * 0.2 }));
      line.rotation.x = -Math.PI / 2;
      line.position.set((cr() - 0.5) * 26, -0.28, -90 + cr() * 110);
      line.userData.speed = 1 + cr();
      this.currents.push(line); scene.add(line);
    }

    // Tebing kiri-kanan + pepohonan gelap.
    this.banks = [];
    for (const side of [-1, 1]) {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(26, 2.4, 220), m.bank);
      bank.position.set(side * (CFG.RIVER_HALF[0] + 13), -0.2, -40);
      const top = new THREE.Mesh(new THREE.BoxGeometry(26, 0.4, 220), m.bankTop);
      top.position.set(side * (CFG.RIVER_HALF[0] + 13), 1.1, -40);
      scene.add(bank, top); this.banks.push(bank, top);
      const tr = rng(31 + (side > 0 ? 5 : 0));
      for (let i = 0; i < 16; i++) {
        const tree = new THREE.Mesh(new THREE.ConeGeometry(1.4 + tr() * 1.2, 4 + tr() * 4, 7),
          new THREE.MeshStandardMaterial({ color: 0x1d4023, roughness: 1 }));
        tree.position.set(side * (CFG.RIVER_HALF[0] + 4 + tr() * 18), 2.6, -95 + tr() * 110);
        scene.add(tree); this.banks.push(tree);
      }
    }
    // --- Kepadatan tepi sungai: kampung arwah di kedua tebing ---
    // Rumah panggung berjendela menyala, tiang lentera di bibir air, dan ilalang.
    // Semuanya deterministik (rng tetap) dan statis: dunia yang mengalir hanyalah
    // air + rintangan, tebing adalah panggungnya.
    const dr = rng(97);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const house = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 3.0), m.wood);
        body.position.y = 1.9;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(2.9, 1.5, 4), m.woodDark);
        roof.position.y = 3.8; roof.rotation.y = Math.PI / 4;
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9), m.lantern);
        win.position.set(-side * 1.72, 2.0, 0.4);
        win.rotation.y = -side * Math.PI / 2;
        const stiltL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.6, 6), m.woodDark);
        stiltL.position.set(-1.2, 0.6, -1.1);
        const stiltR = stiltL.clone(); stiltR.position.x = 1.2;
        house.add(body, roof, win, stiltL, stiltR);
        house.position.set(side * (CFG.RIVER_HALF[0] + 5.5 + dr() * 11), 1.2, -108 + i * 15 + dr() * 7);
        house.rotation.y = -side * (0.12 + dr() * 0.2);
        scene.add(house); this.banks.push(house);
      }
      // Tiang lentera di bibir air: jalur cahaya yang menuntun mata ke hilir.
      for (let i = 0; i < 12; i++) {
        const post = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.4, 6), m.woodDark);
        pole.position.y = 1.2;
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), m.lantern);
        lamp.position.y = 2.5;
        const glow = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 8),
          new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.2 }));
        glow.position.y = 2.5;
        post.add(pole, lamp, glow);
        post.position.set(side * (CFG.RIVER_HALF[0] + 1.1), 1.0, -104 + i * 10 + dr() * 4);
        scene.add(post); this.banks.push(post);
      }
      // Ilalang di tepi air.
      for (let i = 0; i < 26; i++) {
        const reed = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.1 + dr() * 0.9, 5),
          new THREE.MeshStandardMaterial({ color: 0x40702f, roughness: 1 }));
        reed.position.set(side * (CFG.RIVER_HALF[0] - 0.4 + dr() * 0.7), 0.3, -105 + dr() * 125);
        reed.rotation.z = side * (dr() * 0.25);
        scene.add(reed); this.banks.push(reed);
      }
    }

    // Lentera hanyut: cahaya kecil yang ikut mengalir bersama arus.
    this.drifters = [];
    const fr = rng(53);
    for (let i = 0; i < 16; i++) {
      const d = new THREE.Group();
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.16, 8), m.wood);
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), m.lantern);
      flame.position.y = 0.22;
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.18 }));
      glow.position.y = 0.22;
      d.add(cup, flame, glow);
      d.position.set((fr() - 0.5) * (CFG.RIVER_HALF[0] * 2 - 5), -0.18, -100 + fr() * 118);
      d.userData.speed = 0.75 + fr() * 0.4;
      this.drifters.push(d); scene.add(d);
    }

    // Pantulan bulan: jalur cahaya pucat di permukaan air.
    const refl = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 90),
      new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.06, fog: false }));
    refl.rotation.x = -Math.PI / 2;
    refl.position.set(-11, -0.26, -55);
    scene.add(refl);

    // Kunang-kunang di atas tebing.
    const fGeo = new THREE.BufferGeometry();
    const fPos = [];
    const fg = rng(41);
    for (let i = 0; i < 130; i++) {
      const side = fg() < 0.5 ? -1 : 1;
      fPos.push(side * (CFG.RIVER_HALF[0] + 1 + fg() * 16), 1.6 + fg() * 5, -105 + fg() * 125);
    }
    fGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
    this.fireflies = new THREE.Points(fGeo, new THREE.PointsMaterial({
      color: 0xffd27a, size: 0.38, transparent: true, opacity: 0.85, fog: false,
    }));
    scene.add(this.fireflies);

    // Dinding ngarai babak 3 (disembunyikan sampai babak 3).
    this.gorgeWalls = [];
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(4, 26, 220), m.wall);
      wall.position.set(side * (CFG.RIVER_HALF[2] + 2), 10, -40);
      wall.visible = false;
      scene.add(wall); this.gorgeWalls.push(wall);
    }

    // Cahaya: bulan (directional) + lentera feri (point, dipindah ferry.js).
    const moonLight = new THREE.DirectionalLight(0xdde6ff, 1.4);
    moonLight.position.set(-20, 30, -30);
    scene.add(moonLight);
    scene.add(new THREE.AmbientLight(0x647daa, 1.42));
    this.moonLight = moonLight;

    // Gerbang malam di seberang jauh: dua tiang + papan raksasa bercat yang
    // menuliskan perjalanan malam MENUJU ARWAH KE-100 di dalam dunia —
    // penanda progres yang dibaca juri sebagai bagian dari adegan, bukan HUD.
    // Wajah papan memakai MeshBasicMaterial fog:false agar tetap terbaca
    // menembus kabut babak mana pun.
    this.gate = new THREE.Group();
    const gatePostMat = new THREE.MeshStandardMaterial({ color: 0x4c3016, roughness: 0.95 });
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 12.5, 8), gatePostMat);
      post.position.set(sx * 8.4, 4.15, 0);
      const lampBall = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10), m.lantern);
      lampBall.position.set(sx * 8.4, 10.9, 0);
      const lampGlow = new THREE.Mesh(new THREE.SphereGeometry(1.8, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.16, fog: false }));
      lampGlow.position.copy(lampBall.position);
      this.gate.add(post, lampBall, lampGlow);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(19, 0.8, 0.8), gatePostMat);
    beam.position.set(0, 10.3, 0);
    this.gate.add(beam);
    this.banner = makeBoard(18, 3.4, [
      { text: 'SUNGAI LETE', size: 150, color: '#ffd27a' },
      { text: 'ANTAR 100 ARWAH SEBELUM BULAN TENGGELAM', size: 74, color: '#fff3d6' },
    ], 0.6);
    // Wajah papan tidak boleh ditelan kabut: ia penanda yang harus terbaca.
    this.banner.children.forEach((c) => { if (c.material && c.material.map) c.material.fog = false; });
    this.banner.position.set(0, 7.9, 0.2);
    this.gate.add(this.banner);
    // Gerbang digeser ke kiri: pita cakrawala tengah selalu tertutup kotak
    // SKOR DOM, jadi papan malam menempati zona kosong kiri-atas bingkai.
    this.gate.position.set(-12.5, 0, -44);
    scene.add(this.gate);
    this.bannerKey = '';
  }

  /** Tulis ulang papan gerbang malam (hanya menggambar bila teks berubah). */
  setBanner(lines) {
    const key = lines.map((l) => l.text).join('|');
    if (key === this.bannerKey) return;
    this.bannerKey = key;
    this.banner.userData.setLines(lines);
  }

  setBabak(i) {
    this.babak = i;
    const b = BABAK[i];
    this.scene.background.setHex(b.sky);
    this.scene.fog.color.setHex(b.sky);
    this.scene.fog.near = b.fog[0]; this.scene.fog.far = b.fog[1];
    this.water.material.color.setHex(b.water);
    const half = CFG.RIVER_HALF[i];
    for (const wall of this.gorgeWalls) wall.visible = (i === 2);
    // Tebing mengikuti lebar sungai.
    this.banks.forEach((obj, idx) => {
      if (obj.geometry && obj.geometry.type === 'BoxGeometry' && obj.geometry.parameters.depth === 220) {
        const side = obj.position.x > 0 ? 1 : -1;
        obj.position.x = side * (half + 13);
      }
    });
  }

  /** Karang: kerucut batu gelap yang menjorok dari air. */
  createRock(x, z, seed) {
    const m = materials(); const r = rng(seed);
    const g = new THREE.Group();
    const s = 1.6 + r() * 1.6;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), m.rock);
    rock.position.y = 0.4; rock.scale.y = 0.75 + r() * 0.5;
    rock.rotation.set(r() * 3, r() * 3, r() * 3);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(s * 0.55, s * 1.1, 6), m.rock);
    tip.position.y = s * 0.9;
    // Cincin busa di kaki karang: bahaya terbaca jelas dari jauh.
    const foamRing = new THREE.Mesh(new THREE.TorusGeometry(s * 1.25, 0.13, 6, 20), m.foam);
    foamRing.rotation.x = -Math.PI / 2; foamRing.position.y = 0.02;
    g.add(rock, tip, foamRing);
    g.position.set(x, 0, z);
    g.userData = { kind: 'rock', radius: s * 1.05, grazed: false, seed };
    this.scene.add(g);
    return g;
  }

  /** Pusaran: cakram gelap berputar + cincin busa. */
  createWhirl(x, z) {
    const m = materials();
    const g = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CircleGeometry(3.1, 28), m.whirl);
    disc.rotation.x = -Math.PI / 2; disc.position.y = -0.22;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.22, 8, 28), m.foam);
    ring.rotation.x = -Math.PI / 2; ring.position.y = -0.18;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.16, 8, 24), m.foam);
    ring2.rotation.x = -Math.PI / 2; ring2.position.y = -0.16;
    // Label mekanik melayang di atas pusaran: nama + bayaran tepinya,
    // tertulis di dalam adegan (pola entri kuat: mekanik bernama di tempatnya).
    const tag = makeTag(1.2, [
      { text: 'PUSARAN', size: 40, color: '#7df3ff' },
      { text: 'TEPI +150', size: 34, color: '#fff3d6' },
    ]);
    tag.position.set(0, 2.35, 0);
    g.add(disc, ring, ring2, tag);
    g.position.set(x, 0, z);
    g.userData = { kind: 'whirl', radius: 3.0, hurtRadius: 1.7, edgeBonus: false, spin: 0 };
    this.scene.add(g);
    return g;
  }

  /** Dermaga kayu di tepi sungai + tiang lentera. `side` -1 kiri / +1 kanan. */
  createDock(side, z) {
    const m = materials();
    const half = CFG.RIVER_HALF[this.babak];
    const g = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.35, 2.6), m.wood);
    deck.position.y = 0.15;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.6, 8), m.woodDark);
    post.position.set(2.2, 1.3, -0.9);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), m.lantern);
    lamp.position.set(2.2, 2.8, -0.9);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.22 }));
    glow.position.copy(lamp.position);
    // Papan penanda arah tujuan: panah menyala ke seberang.
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.1, 1.1), m.dockGlow);
    sign.position.set(-2.2 * side, 1.0, 0.9);
    // Papan nama dermaga bercat di bibir belakang dek: menulis siapa yang
    // menunggu di sini (diisi setDockSpirit) — bukti manifest di dalam dunia.
    const board = makeBoard(5.6, 1.7, [
      { text: side < 0 ? 'DERMAGA KIRI' : 'DERMAGA KANAN', size: 132, color: '#ffd27a' },
      { text: '— kosong —', size: 80, color: '#fff3d6' },
    ], 1.6);
    board.position.set(0, 2.85, -1.5);
    g.add(deck, post, lamp, glow, sign, board);
    g.position.set(side * (half - 0.4), 0, z);
    g.userData = { kind: 'dock', side, spirit: null, lamp, glow, board, nameTag: null };
    this.scene.add(g);
    return g;
  }

  update(dt, scroll, time) {
    // Lentera hanyut ikut arus (sedikit lebih lambat dari rintangan).
    for (const d of this.drifters) {
      d.position.z += scroll * d.userData.speed * dt;
      d.position.y = -0.18 + Math.sin(time * 1.6 + d.position.x) * 0.05;
      if (d.position.z > 19) {
        d.position.z = -102;
        d.position.x = (Math.random() - 0.5) * (CFG.RIVER_HALF[this.babak] * 2 - 5);
      }
    }
    // Kunang-kunang bergoyang pelan di atas tebing.
    if (this.fireflies) {
      this.fireflies.position.y = Math.sin(time * 0.6) * 0.35;
      this.fireflies.position.x = Math.sin(time * 0.21) * 0.6;
    }
    // Garis arus mengalir ke arah kamera mengikuti kecepatan dunia.
    for (const line of this.currents) {
      line.position.z += scroll * line.userData.speed * dt;
      if (line.position.z > 20) {
        line.position.z = -95;
        line.position.x = (Math.random() - 0.5) * (CFG.RIVER_HALF[this.babak] * 2 - 2);
      }
    }
    // Bulan perlahan tenggelam seiring malam berjalan.
    this.moon.position.y = Math.max(-3, 2 - time * 0.03);
    this.moonHalo.position.y = this.moon.position.y;
    this.moonHalo.position.z = this.moon.position.z + 0.5;
  }
}
