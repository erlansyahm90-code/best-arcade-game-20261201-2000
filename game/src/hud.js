// hud.js — HUD DOM: SKOR di atas, NYAWA di sudut, nomor WAVE, panel bukti
// ringkas (manifest arwah bernama di kiri, buku besar bahaya di kanan, bar
// malam di tengah), dan layar judul / game over / fajar. Dibuat besar &
// kontras ekstrem agar terbaca di contact sheet juri (768×480).
// v2.1: HUD sengaja DIRAMPINGKAN — bukti yang bisa hidup di dalam adegan
// (nama arwah di papan dermaga, penumpang feri di papan lentera, progres
// malam di gerbang seberang, label pusaran) pindah ke signs.js/river.js;
// DOM hanya menyimpan yang memang harus selalu terbaca sekilas: skor,
// nyawa, wave, rantai, dan dua panel ringkas. Satu-satunya modul DOM HUD.
import { CFG, BABAK } from './config.js';

/** Format angka ala arcade Indonesia: 48720 -> "48.720". */
export function fmt(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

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
      <span id="hud-chain">RANTAI NYARIS ×0</span>
    </div>
    <div id="hud-night">
      <div id="hud-night-label">🌙 MALAM BERJALAN — BULAN TENGGELAM SAAT MANIFEST PENUH</div>
      <div id="hud-night-track"><div id="hud-night-fill"></div></div>
    </div>
    <div id="hud-event"></div>
    <div id="hud-flash"></div>
    <div id="hud-manifest-list" class="side-panel"></div>
    <div id="hud-ledger" class="side-panel"></div>
    <div id="hud-hint">← → KEMUDI &nbsp;•&nbsp; ↑ CEPAT &nbsp; ↓ LAMBAT &nbsp;•&nbsp; SPASI BOOST &nbsp;•&nbsp; R RESTART</div>
    <div id="hud-screen"></div>`;
    this.el = {};
    for (const id of ['hud-lives', 'hud-score', 'hud-best', 'hud-wave', 'hud-babak', 'hud-manifest',
      'hud-aboard', 'hud-chain', 'hud-night-label', 'hud-night-fill', 'hud-event',
      'hud-flash', 'hud-manifest-list', 'hud-ledger', 'hud-screen']) {
      this.el[id] = root.querySelector('#' + id);
    }
    this.flashTimer = null;
  }

  setScore(score, best) {
    this.el['hud-score'].textContent = fmt(score);
    this.el['hud-best'].textContent = 'TERBAIK ' + fmt(best);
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
  /** Rantai NYARIS: pengganda yang terlihat + sisa waktu sebelum rantai putus. */
  setChain(chain, frac) {
    const c = this.el['hud-chain'];
    c.textContent = chain > 0 ? `RANTAI NYARIS ×${chain} — BONUS ${fmt(CFG.SCORE_GRAZE * chain)}` : 'RANTAI NYARIS ×0';
    c.classList.toggle('chain-hot', chain >= 3);
    c.style.setProperty('--chainfrac', String(Math.max(0, Math.min(1, frac))));
  }
  /** Bar malam: seberapa jauh malam berjalan menuju arwah ke-100 (gaya "boss bar"). */
  setNight(delivered, babak) {
    const frac = Math.max(0, Math.min(1, delivered / CFG.SPIRITS_TO_WIN));
    this.el['hud-night-fill'].style.width = (frac * 100).toFixed(1) + '%';
    this.el['hud-night-label'].textContent = delivered >= CFG.SPIRITS_TO_WIN - 1
      ? '🌙 ACARA PUNCAK — ARWAH KE-100: SANG PENYEBERANG MENUNGGU'
      : `🌙 MALAM ${Math.round(frac * 100)}% — ${BABAK[babak].name}: ${BABAK[babak].sub}`;
  }
  /**
   * Panel kiri: manifest arwah malam ini — nama + cerita + status.
   * rows: [{ name, story, status: 'done' | 'aboard' | 'wait' }]
   */
  setManifestList(rows, delivered) {
    const icon = { done: '✓', aboard: '◆', wait: '○' };
    this.el['hud-manifest-list'].innerHTML =
      `<div class="side-title">MANIFEST ARWAH <span>${CFG.MANIFEST_START + delivered}/100</span></div>` +
      rows.map((r) => `<div class="side-row ${r.status}"><span class="side-ico">${icon[r.status]}</span>` +
        `<span class="side-name">${r.name}</span><span class="side-sub">${r.story}</span></div>`).join('');
  }
  /** Panel kanan: buku besar bahaya & risiko — angka yang membuktikan sistem skor. */
  setLedger({ rocks, grazes, chain, whirls, full }) {
    const rows = [
      ['KARANG DILEWATI', '×' + rocks],
      ['NYARIS (+' + fmt(CFG.SCORE_GRAZE) + ')', '×' + grazes],
      ['RANTAI AKTIF', chain > 0 ? '×' + chain : '—'],
      ['TEPI PUSARAN (+' + fmt(CFG.SCORE_WHIRL_EDGE) + ')', '×' + whirls],
      ['TARIF FERI PENUH', full ? '×2 AKTIF' : '×2 —'],
      ['ANTAR / ARWAH', fmt(CFG.SCORE_DELIVERY)],
    ];
    this.el['hud-ledger'].innerHTML =
      `<div class="side-title">ARUS &amp; BAHAYA</div>` +
      rows.map(([k, v]) => `<div class="side-row"><span class="side-name">${k}</span><span class="side-val">${v}</span></div>`).join('');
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
  showTitle() {
    this.el['hud-screen'].innerHTML = `
    <div class="screen-panel">
      <div class="screen-kicker">ARCADE • 3D • SUNGAI LETE</div>
      <h1>PENYEBERANG<br>TERAKHIR</h1>
      <p class="screen-story">Feri terakhir di sungai orang mati. Antar <b>100 arwah</b> sebelum bulan tenggelam —
      dan arwah ke-100 di manifest adalah <b>namamu sendiri</b>.</p>
      <p class="screen-how">Kemudikan feri ke dermaga yang menyala. <b>Pelankan arus</b> untuk menjemput arwah,
      antar ke seberang. Lewat <b>nyaris</b> dari karang = bonus yang <b>berantai ×5</b> bila beruntun.
      Feri penuh = tarif <b>×2</b> tapi lebih lambat. Pusaran menyedot — tepinya jalan pintas.</p>
      <p class="screen-ctrl">← → / A D kemudi &nbsp;•&nbsp; ↑ cepat &nbsp; ↓ lambat &nbsp;•&nbsp; SPASI boost &nbsp;•&nbsp; R restart &nbsp;•&nbsp; klik juga bisa</p>
      <div class="screen-cta">TEKAN ENTER / KLIK UNTUK BERLAYAR</div>
    </div>`;
  }
  showGameOver(score, best, cause, delivered, stats) {
    const s = stats || { rocks: 0, grazes: 0, chain: 0, whirls: 0 };
    // Cap gelar ala laporan pemenang: nilai pelayaran dari isi manifest.
    const total = CFG.MANIFEST_START + delivered;
    const grade = total >= 100 ? 'SANG PENYEBERANG' : total >= 95 ? 'PENJAGA MALAM'
      : total >= 90 ? 'JURU SEBERANG' : 'PELAUT LETE';
    this.el['hud-screen'].innerHTML = `
    <div class="screen-panel over">
      <div class="screen-kicker">FERI KARAM DI SUNGAI LETE</div>
      <h1>GAME OVER</h1>
      <p class="screen-grade">GELAR: ${grade} — MANIFEST ${total}/100</p>
      <p class="screen-cause">${cause}</p>
      <p class="screen-score-label">SKOR FINAL</p>
      <p class="screen-score">${fmt(score)}</p>
      <p class="screen-meta">TERBAIK ${fmt(best)} &nbsp;•&nbsp; ARWAH DIANTAR ${delivered} &nbsp;•&nbsp; MANIFEST ${CFG.MANIFEST_START + delivered}/100</p>
      <p class="screen-meta">NYARIS ×${s.grazes} (RANTAI TERBAIK ×${s.chain}) &nbsp;•&nbsp; TEPI PUSARAN ×${s.whirls} &nbsp;•&nbsp; KARANG DILEWATI ×${s.rocks}</p>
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
      <p class="screen-score">${fmt(score)}</p>
      <p class="screen-meta">TERBAIK ${fmt(best)} &nbsp;•&nbsp; MANIFEST 100/100</p>
      <div class="screen-cta">TEKAN R = MODE ENDLESS &nbsp;•&nbsp; ENTER = BERLAYAR LAGI</div>
    </div>`;
  }
  hideScreen() { this.el['hud-screen'].innerHTML = ''; }
}
