// shots.js — adegan screenshot deterministik (?shot=cover|graze|gorge|over).
// BUKAN komposit: tiap adegan menata dunia nyata game (mesh, HUD, skor yang
// sama dengan yang dimainkan) lalu membekukannya untuk ditangkap headless.
// Seed yang sama selalu memberi frame yang sama.
import { CFG, SPIRITS } from './config.js';
import { Passengers } from './passengers.js';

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
function placeDock(ctx, side, z, spirit) {
  const g = ctx.river.createDock(side, z);
  if (spirit) {
    const ghost = Passengers.waitingGhost(spirit);
    ghost.position.set(-side * 1.6, 0.4, 0);
    g.add(ghost);
    g.userData.spirit = spirit;
    g.userData.ghostMesh = ghost;
  }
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

export function stageShot(name, seed, ctx) {
  const { state, hud, ferry, pax, director, river } = ctx;
  clearWorld(ctx);
  ferry.reset();
  pax.reset();
  director.reset();
  state.screen = 'play';
  state.paused = false;
  state.boostTime = 0; state.boostCooldown = 0; state.shake = 0;

  if (name === 'cover') {
    // Babak 2, Wave 3: feri di tengah arus dengan 3 arwah, karang + pusaran dekat.
    state.score = 1240; state.lives = 3; state.delivered = 4;
    director.wave = 3; director.babak = 1;
    river.setBabak(1); ferry.babak = 1;
    ferry.x = -2;
    boardAboard(ctx, SPIRITS[3], -1);   // Mbak Laras
    boardAboard(ctx, SPIRITS[0], 1);    // Mbah Wiryo
    boardAboard(ctx, SPIRITS[6], -1);   // Bang Jali
    placeRock(ctx, 2.5, -9, 101); placeRock(ctx, -6, -15, 102); placeRock(ctx, 5, -22, 103);
    placeRock(ctx, -2, -30, 104);
    placeWhirl(ctx, 6, -13);
    placeDock(ctx, -1, -7, SPIRITS[1]); // Nyai Sarti menunggu di kiri
    placeDock(ctx, 1, -20, null);
    hud.event('Mbak Laras naik — sinden, suara terakhirnya. Tujuan: DERMAGA KANAN.');
  } else if (name === 'graze') {
    // Feri PENUH 4 arwah, melintas nyaris menyentuh karang: bonus NYARIS menyala.
    state.score = 2180; state.lives = 2; state.delivered = 6;
    director.wave = 4; director.babak = 1;
    river.setBabak(1); ferry.babak = 1;
    ferry.x = 1.2;
    boardAboard(ctx, SPIRITS[3], -1);
    boardAboard(ctx, SPIRITS[0], 1);
    boardAboard(ctx, SPIRITS[6], -1);
    boardAboard(ctx, SPIRITS[4], 1);
    placeRock(ctx, 3.8, -2.5, 201);      // karang di samping haluan — NYARIS
    placeRock(ctx, -5, -12, 202); placeRock(ctx, 6, -18, 203);
    placeWhirl(ctx, -7, -20);
    placeDock(ctx, 1, -9, SPIRITS[8]);
    hud.flashSticky('NYARIS! +25', 'gain');
    hud.event('Feri penuh 4 arwah — tarif ×2, tapi feri lebih lambat & lebar!');
  } else if (name === 'gorge') {
    // Babak 3, ngarai sempit, bulan nyaris tenggelam, manifest 99/100 menyala:
    // SANG PENYEBERANG menunggu di dermaga kanan.
    state.score = 3420; state.lives = 1; state.delivered = 11;
    director.wave = 6; director.babak = 2;
    river.setBabak(2); ferry.babak = 2;
    state.time = 90;                    // malam sudah larut — bulan rendah
    river.moon.position.set(-26, 0, -95);
    river.moonHalo.position.set(-26, 0, -94.5);
    ferry.x = 0.4;
    boardAboard(ctx, SPIRITS[2], 1);
    placeRock(ctx, -3.5, -8, 301); placeRock(ctx, 3.8, -14, 302);
    placeRock(ctx, -4, -22, 303); placeRock(ctx, 4.2, -28, 304);
    placeWhirl(ctx, 0, -20);
    placeDock(ctx, 1, -6, SPIRITS[SPIRITS.length - 1]); // SANG PENYEBERANG
    placeDock(ctx, -1, -16, null);
    hud.event('MANIFEST 99/100 — arwah terakhir menunggu: SANG PENYEBERANG.');
  } else {
    // 'over' (dan apa pun): GAME OVER dengan skor final.
    state.score = 2870; state.best = 2870; state.lives = 0; state.delivered = 7;
    director.wave = 4; director.babak = 1;
    river.setBabak(1); ferry.babak = 1;
    state.screen = 'over';
    ferry.x = -1;
    ferry.group.rotation.z = 0.55;      // feri karam, miring
    ferry.group.position.y = -0.35;
    placeRock(ctx, 1.5, -4, 401); placeRock(ctx, -5, -14, 402);
    hud.showGameOver(state.score, state.best, 'TERTABRAK KARANG!', state.delivered);
  }
  ctx.syncHud();
  hud.setScore(state.score, state.best);
  hud.setLives(state.lives);
  hud.setWave(director.wave, director.babak);
  hud.setManifest(state.delivered);
  hud.setAboard(pax.aboard.length);
  hud.setPassengers(pax.aboard);
  return { screen: state.screen };
}
