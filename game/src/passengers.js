// passengers.js — arwah penumpang: siapa mereka, ke mana tujuan mereka, dan
// manifest 100 arwah. Satu-satunya modul yang tahu nama & cerita penumpang.
import { CFG, SPIRITS } from './config.js';
import { makeGhost } from './river.js';

export class Passengers {
  constructor() {
    this.reset();
  }

  reset() {
    // 11 arwah pertama diacak; arwah ke-12 SELALU SANG PENYEBERANG (ke-100).
    const pool = SPIRITS.slice(0, SPIRITS.length - 1);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    this.queue = pool.slice(0, CFG.SPIRITS_TO_WIN - 1).concat([SPIRITS[SPIRITS.length - 1]]);
    this.delivered = 0;            // arwah yang sudah sampai malam ini
    this.deliveredNames = [];      // urutan arwah yang sudah diantar (untuk panel manifest HUD)
    this.aboard = [];              // { spirit, destSide } di atas feri
    this.waitingSpawned = 0;
  }

  get manifestCount() { return CFG.MANIFEST_START + this.delivered; }
  get remaining() { return CFG.SPIRITS_TO_WIN - this.delivered; }
  get nextSpirit() { return this.queue[this.waitingSpawned] ?? null; }

  /** Arwah berikutnya menunggu di dermaga? */
  hasNext() { return this.waitingSpawned < this.queue.length; }

  /** Ambil arwah berikutnya untuk diletakkan di sebuah dermaga. */
  takeNext() {
    if (!this.hasNext()) return null;
    const spirit = this.queue[this.waitingSpawned];
    this.waitingSpawned += 1;
    return spirit;
  }

  /** Tujuan arwah: seberang dari dermaga tempat ia naik. */
  destFor(boardSide) { return -boardSide; }

  board(spirit, boardSide) {
    if (this.aboard.length >= CFG.MAX_ABOARD) return false;
    this.aboard.push({ spirit, destSide: this.destFor(boardSide) });
    return true;
  }

  /** Turunkan semua arwah yang tujuannya dermaga ini. Mengembalikan daftar nama. */
  alightAt(side) {
    const out = [];
    for (let i = this.aboard.length - 1; i >= 0; i--) {
      if (this.aboard[i].destSide === side) {
        out.push(this.aboard[i].spirit);
        this.aboard.splice(i, 1);
      }
    }
    this.delivered += out.length;
    for (const s of out) this.deliveredNames.push(s);
    return out;
  }

  get lastOneAboard() {
    return this.aboard.some((a) => a.spirit.name === 'SANG PENYEBERANG');
  }
  get lastOneDelivered() { return this.delivered >= CFG.SPIRITS_TO_WIN; }

  /** Mesh arwah yang menunggu di dermaga (bercahaya, melayang). */
  static waitingGhost(spirit) {
    const g = makeGhost(1.0, spirit.name === 'SANG PENYEBERANG');
    if (spirit.name === 'SANG PENYEBERANG') {
      // Arwah ke-100 menyala emas, bukan cyan.
      g.children.forEach((c) => {
        if (c.material && c.material.emissive) { c.material = c.material.clone(); c.material.emissive.setHex(0xffc23d); c.material.color.setHex(0xffe9a8); }
      });
    }
    return g;
  }
}
