// hud.js — HUD DOM: SKOR di atas, NYAWA di sudut, nomor WAVE, manifest, dan
// layar judul / game over / fajar. Dibuat besar & kontras ekstrem agar terbaca
// di contact sheet juri (768×480). Satu-satunya modul yang menyentuh DOM HUD.
import { CFG, BABAK } from './config.js';

export class Hud {
  constructor(root) {
    this.root = root;
    root.innerHTML = `
    <div id="hud-top">
      <div id="hud-lives" class="hud-box">♥♥♥<span id="hud-lives-label"> NYAWA</span></div>
      <div id="hud-score-wrap">
        <div id="hud-score-label">SKOR</div>
        <div id="hud-score">0</div>
        <div id="hud-best">TERBAIK 0</div>
      </div>
      <div id="hud-wave-wrap" class="hud-box">
        <div id="hud-wave">WAVE 1</div>
        <div id="hud-babak">BABAK 1 — DERMAGA SENJA</div>
      </div>
    </div>
    <div id="hud-sub">
      <span id="hud-manifest">MANIFEST 88/100</span>
      <span id="hud-aboard">ARWAH DI FERI 0/4</span>
      <span id="hud-speed">ARUS ×1.0</span>
    </div>
    <div id="hud-event"></div>
    <div id="hud-flash"></div>
    <div id="hud-passengers"></div>
    <div id="hud-hint">← → KEMUDI &nbsp;•&nbsp; ↑ CEPAT &nbsp; ↓ LAMBAT &nbsp;•&nbsp; SPASI BOOST &nbsp;•&nbsp; R RESTART</div>
    <div id="hud-screen"></div>`;
    this.el = {};
    for (const id of ['hud-lives', 'hud-score', 'hud-best', 'hud-wave', 'hud-babak', 'hud-manifest',
      'hud-aboard', 'hud-speed', 'hud-event', 'hud-flash', 'hud-passengers', 'hud-screen']) {
      this.el[id] = root.querySelector('#' + id);
    }
    this.flashTimer = null;
  }

  setScore(score, best) {
    this.el['hud-score'].textContent = String(score).padStart(4, '0');
    this.el['hud-best'].textContent = 'TERBAIK ' + best;
  }
  setLives(lives) {
    this.el['hud-lives'].innerHTML = '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, CFG.LIVES - lives)) +
      '<span id="hud-lives-label"> NYAWA</span>';
  }
  setWave(wave, babak) {
    this.el['hud-wave'].textContent = 'WAVE ' + wave;
    this.el['hud-babak'].textContent = `BABAK ${babak + 1} — ${BABAK[babak].name}`;
  }
  setManifest(delivered) {
    const n = CFG.MANIFEST_START + delivered;
    this.el['hud-manifest'].textContent = `MANIFEST ${n}/100`;
    this.el['hud-manifest'].classList.toggle('manifest-glow', n >= 99);
  }
  setAboard(n) { this.el['hud-aboard'].textContent = `ARWAH DI FERI ${n}/4`; }
  setSpeed(factor, boosting) {
    this.el['hud-speed'].textContent = boosting ? 'BOOST! ×' + (factor).toFixed(1) : 'ARUS ×' + factor.toFixed(1);
  }
  event(text) { this.el['hud-event'].textContent = text; }
  flash(text, cls = '') {
    const f = this.el['hud-flash'];
    f.textContent = text; f.className = 'show ' + cls;
    clearTimeout(this.flashTimer);
    this.flashTimer = setTimeout(() => { f.className = ''; }, 1400);
  }
  /** Kilat yang menetap (untuk adegan screenshot — tanpa timer hilang). */
  flashSticky(text, cls = '') {
    clearTimeout(this.flashTimer);
    const f = this.el['hud-flash'];
    f.textContent = text; f.className = 'show ' + cls;
  }
  setPassengers(aboard) {
    this.el['hud-passengers'].innerHTML = aboard.map((a) =>
      `<div class="pax"><span class="pax-name">${a.spirit.name}</span><span class="pax-dest">→ ${a.destSide < 0 ? 'DERMAGA KIRI' : 'DERMAGA KANAN'}</span></div>`
    ).join('');
  }

  showTitle() {
    this.el['hud-screen'].innerHTML = `
    <div class="screen-panel">
      <div class="screen-kicker">ARCADE • 3D • SUNGAI LETE</div>
      <h1>PENYEBERANG<br>TERAKHIR</h1>
      <p class="screen-story">Feri terakhir di sungai orang mati. Antar <b>100 arwah</b> sebelum bulan tenggelam —
      dan arwah ke-100 di manifest adalah <b>namamu sendiri</b>.</p>
      <p class="screen-how">Kemudikan feri ke dermaga yang menyala. <b>Pelankan arus</b> untuk menjemput arwah,
      antar ke seberang. Lewat <b>nyaris</b> dari karang = bonus. Feri penuh = tarif <b>×2</b> tapi lebih lambat.
      Pusaran menyedot — tepinya jalan pintas.</p>
      <p class="screen-ctrl">← → / A D kemudi &nbsp;•&nbsp; ↑ cepat &nbsp; ↓ lambat &nbsp;•&nbsp; SPASI boost &nbsp;•&nbsp; R restart &nbsp;•&nbsp; klik juga bisa</p>
      <div class="screen-cta">TEKAN ENTER / KLIK UNTUK BERLAYAR</div>
    </div>`;
  }
  showGameOver(score, best, cause, delivered) {
    this.el['hud-screen'].innerHTML = `
    <div class="screen-panel over">
      <div class="screen-kicker">FERI KARAM DI SUNGAI LETE</div>
      <h1>GAME OVER</h1>
      <p class="screen-cause">${cause}</p>
      <p class="screen-score-label">SKOR FINAL</p>
      <p class="screen-score">${String(score).padStart(4, '0')}</p>
      <p class="screen-meta">TERBAIK ${best} &nbsp;•&nbsp; ARWAH DIANTAR ${delivered} &nbsp;•&nbsp; MANIFEST ${CFG.MANIFEST_START + delivered}/100</p>
      <div class="screen-cta">TEKAN R / KLIK UNTUK BERLAYAR LAGI</div>
    </div>`;
  }
  showEnding(score, best) {
    this.el['hud-screen'].innerHTML = `
    <div class="screen-panel dawn">
      <div class="screen-kicker">ARWAH KE-100 TELAH SAMPAI</div>
      <h1>FAJAR TERBIT</h1>
      <p class="screen-story">Kau mengantar dirimu sendiri ke seberang. Sungai Lete melepaskanmu —
      seratus arwah, seratus cerita, satu fajar.</p>
      <p class="screen-score-label">SKOR FINAL</p>
      <p class="screen-score">${String(score).padStart(4, '0')}</p>
      <p class="screen-meta">TERBAIK ${best} &nbsp;•&nbsp; MANIFEST 100/100</p>
      <div class="screen-cta">TEKAN R = MODE ENDLESS &nbsp;•&nbsp; ENTER = BERLAYAR LAGI</div>
    </div>`;
  }
  hideScreen() { this.el['hud-screen'].innerHTML = ''; }
}
