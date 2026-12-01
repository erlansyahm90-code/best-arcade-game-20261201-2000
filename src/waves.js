// waves.js — sutradara eskalasi: wave, babak, dan pola spawn karang/pusaran/dermaga.
// Satu-satunya modul yang memutuskan SEBERAPA SULIT sungai di tiap wave.
import { CFG } from './config.js';
import { rng } from './river.js';

export class Director {
  constructor() {
    this.reset();
  }

  reset() {
    this.wave = 1;
    this.babak = 0;
    this.rockTimer = 1.2;
    this.dockTimer = 2.0;
    this.seed = 1234;
    this.rand = rng(this.seed);
  }

  /** Wave naik tiap 2 arwah diantar; babak berganti tiap 2 wave. */
  waveFor(delivered) {
    return Math.min(6, Math.floor(delivered / CFG.DELIVERIES_PER_WAVE) + 1);
  }
  babakFor(wave) {
    return Math.min(2, Math.floor((wave - 1) / CFG.WAVES_PER_BABAK));
  }

  /**
   * Dipanggil tiap frame. `world` menyediakan spawnRock(x,z), spawnWhirl(x,z),
   * spawnDock(side) dan memberi tahu director saat wave/babak berubah.
   */
  update(dt, ctx) {
    const wave = this.waveFor(ctx.delivered);
    if (wave !== this.wave) {
      this.wave = wave;
      ctx.onWave(wave);
    }
    const babak = this.babakFor(wave);
    if (babak !== this.babak) {
      this.babak = babak;
      ctx.onBabak(babak);
    }
    const half = CFG.RIVER_HALF[babak];
    // Karang: makin rapat di tiap babak.
    this.rockTimer -= dt;
    if (this.rockTimer <= 0) {
      this.rockTimer = CFG.ROCK_SPAWN_EVERY[babak] * (0.8 + this.rand() * 0.5);
      const x = (this.rand() * 2 - 1) * (half - 2.5);
      ctx.spawnRock(x, CFG.SPAWN_Z - this.rand() * 12, 1000 + Math.floor(this.rand() * 9000));
      // Babak 3: kadang karang berpasangan membentuk celah sempit.
      if (babak === 2 && this.rand() < 0.45) {
        const x2 = x > 0 ? x - 5 - this.rand() * 2 : x + 5 + this.rand() * 2;
        ctx.spawnRock(Math.max(-half + 2, Math.min(half - 2, x2)), CFG.SPAWN_Z - 6 - this.rand() * 6, 2000 + Math.floor(this.rand() * 9000));
      }
    }
    // Pusaran: hanya babak 2-3.
    if (CFG.WHIRL_CHANCE[babak] > 0 && this.rand() < CFG.WHIRL_CHANCE[babak] * dt * 0.55) {
      const x = (this.rand() * 2 - 1) * (half - 4);
      ctx.spawnWhirl(x, CFG.SPAWN_Z - this.rand() * 10);
    }
    // Dermaga berpenumpang: bergantian kiri-kanan.
    this.dockTimer -= dt;
    if (this.dockTimer <= 0 && ctx.hasWaitingSpirit()) {
      this.dockTimer = CFG.DOCK_SPAWN_EVERY * (0.9 + this.rand() * 0.3);
      const side = this.rand() < 0.5 ? -1 : 1;
      ctx.spawnDock(side);
    }
  }
}
