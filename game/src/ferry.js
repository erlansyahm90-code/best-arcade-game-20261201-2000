// ferry.js — feri arwah: badan kayu, kabin lentera, dan arwah yang menumpang.
// Satu-satunya modul yang tahu bentuk feri dan cara ia bergerak di atas air.
import { CFG } from './config.js';
import { makeGhost } from './river.js';
import { makeTag } from './signs.js';

export class Ferry {
  constructor(scene) {
    this.scene = scene;
    this.x = 0;
    this.z = CFG.FERRY_Z;
    this.tilt = 0;          // kemiringan saat belok (visual)
    this.bob = 0;           // goyangan air
    this.invuln = 0;        // detik kebal sesudah tabrakan
    this.group = new THREE.Group();

    const hullMat = new THREE.MeshStandardMaterial({ color: 0x77502a, roughness: 0.85 });
    const hullDark = new THREE.MeshStandardMaterial({ color: 0x54381a, roughness: 0.9 });
    // Lambung: kotak panjang dengan haluan meruncing (dua kerucut).
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 6.4), hullMat);
    hull.position.y = 0.45;
    const bow = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.2, 4), hullMat);
    bow.rotation.x = -Math.PI / 2; bow.rotation.y = Math.PI / 4;
    bow.position.set(0, 0.45, -4.2); bow.scale.set(1, 1, 0.45);
    const stern = bow.clone(); stern.rotation.x = Math.PI / 2; stern.position.z = 4.2;
    // Kabin kecil + lentera besar di haluan (cahaya penuntun arwah).
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.3, 2.0), hullDark);
    cabin.position.set(0, 1.5, 1.2);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.9, 4), hullDark);
    roof.position.set(0, 2.6, 1.2); roof.rotation.y = Math.PI / 4;
    const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.6, 8), hullDark);
    lampPost.position.set(0, 1.6, -3.4);
    this.lamp = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xff9a1f, emissiveIntensity: 2.6 }));
    this.lamp.position.set(0, 2.6, -3.4);
    this.lampGlow = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.2 }));
    this.lampGlow.position.copy(this.lamp.position);
    // Lampu sorot lentera (satu-satunya PointLight dinamis di game).
    this.light = new THREE.PointLight(0xffb347, 1.3, 20, 1.6);
    this.light.position.set(0, 3.2, -3.4);
    this.group.add(hull, bow, stern, cabin, roof, lampPost, this.lamp, this.lampGlow, this.light);
    // Papan manifest melayang di atas lentera haluan: siapa di feri dan ke
    // dermaga mana — dibaca di dalam adegan, menggantikan chip overlay lama.
    this.tag = makeTag(1.28, [{ text: 'FERI KOSONG', size: 36, color: '#ffe9a8' }]);
    this.tag.position.set(0, 4.3, -3.2);
    this.tag.visible = false;
    this.group.add(this.tag);
    // Tempat duduk arwah di geladak (4 slot).
    this.seats = [];
    for (let i = 0; i < 4; i++) {
      const seat = new THREE.Object3D();
      seat.position.set(i < 2 ? -0.7 : 0.7, 0.9, i % 2 === 0 ? -1.2 : -2.2);
      this.group.add(seat); this.seats.push(seat);
    }
    this.group.position.set(0, 0, this.z);
    scene.add(this.group);
    this.ghosts = [];   // mesh arwah yang sedang menumpang
  }

  /**
   * Isi papan manifest feri. items: ['LARAS→KANAN', ...] atau null/kosong
   * untuk menyembunyikan papan (feri kosong tidak perlu papan).
   */
  setTag(items) {
    if (!items || items.length === 0) { this.tag.visible = false; return; }
    const lines = [{ text: `DI FERI ${items.length}/4`, size: 34, color: '#7df3ff' }];
    for (let i = 0; i < items.length; i += 2) {
      lines.push({ text: items.slice(i, i + 2).join('  ·  '), size: 38, color: '#fff3d6' });
    }
    this.tag.userData.setLines(lines);
    this.tag.visible = true;
  }

  /** Lebar efektif feri membesar saat penuh (risiko-skor: feri penuh = lebih lebar). */
  get radius() { return CFG.FERRY_RADIUS + this.ghosts.length * 0.12; }

  /** Kecepatan lateral; feri penuh lebih lambat. */
  lateralSpeed() { return CFG.LATERAL_SPEED * (1 - CFG.FULL_SLOW_PER_PASSENGER * this.ghosts.length); }

  move(steer, dt) {
    const half = CFG.RIVER_HALF[this.babak ?? 0] - 1.6;
    this.x = Math.max(-half, Math.min(half, this.x + steer * this.lateralSpeed() * dt));
    this.tilt += ((steer * -0.16) - this.tilt) * Math.min(1, dt * 8);
  }

  boardGhost(spirit) {
    if (this.ghosts.length >= CFG.MAX_ABOARD) return false;
    const ghost = makeGhost(0.85);
    const seat = this.seats[this.ghosts.length];
    seat.add(ghost);
    this.ghosts.push({ spirit, mesh: ghost, seat });
    return true;
  }

  alightGhost(index) {
    const g = this.ghosts[index];
    if (!g) return null;
    g.seat.remove(g.mesh);
    this.ghosts.splice(index, 1);
    // Geser arwah yang tersisa ke kursi depan (visual rapi).
    this.ghosts.forEach((gg, i) => { this.seats[i].add(gg.mesh); gg.seat = this.seats[i]; });
    return g.spirit;
  }

  update(dt, time) {
    this.bob += dt;
    this.group.position.x = this.x;
    this.group.position.y = Math.sin(this.bob * 1.7) * 0.08;
    this.group.rotation.z = this.tilt + Math.sin(this.bob * 1.1) * 0.02;
    this.group.rotation.x = Math.sin(this.bob * 0.9) * 0.015;
    if (this.invuln > 0) {
      this.invuln -= dt;
      const blink = Math.floor(time * 12) % 2 === 0;
      this.group.visible = blink;
      if (this.invuln <= 0) this.group.visible = true;
    }
    for (const g of this.ghosts) {
      g.mesh.position.y = Math.sin(time * 2 + g.mesh.id) * 0.12;
      g.mesh.rotation.y = Math.sin(time * 0.8 + g.mesh.id) * 0.3;
    }
  }

  reset() {
    this.x = 0; this.tilt = 0; this.invuln = 0; this.group.visible = true;
    for (const g of [...this.ghosts]) this.alightGhost(0);
    this.setTag(null);
  }
}
