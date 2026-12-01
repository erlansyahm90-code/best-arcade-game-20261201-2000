// input.js — keyboard + pointer. Satu-satunya modul yang menyentuh event DOM input.
// Kontrol menjawab di frame yang sama: state dibaca langsung oleh loop utama.
export class Input {
  constructor() {
    this.left = false; this.right = false;
    this.faster = false; this.slower = false;
    this.boost = false;             // spasi ditekan (edge-triggered oleh main.js)
    this.boostPressed = false;
    this.restartPressed = false;    // R ditekan
    this.confirmPressed = false;    // Enter ditekan
    this.pausePressed = false;      // P ditekan
    this.pointerX = null;           // tahan pointer kiri/kanan layar = kemudi
    this.pointerSide = 0;
    this.anyKey = false;
    this._onKeyDown = (e) => this._key(e, true);
    this._onKeyUp = (e) => this._key(e, false);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('pointerdown', (e) => {
      this.pointerX = e.clientX;
      this.pointerSide = e.clientX < window.innerWidth / 2 ? -1 : 1;
    });
    window.addEventListener('pointerup', () => { this.pointerX = null; this.pointerSide = 0; });
    window.addEventListener('pointercancel', () => { this.pointerX = null; this.pointerSide = 0; });
    window.addEventListener('blur', () => {
      this.left = this.right = this.faster = this.slower = false;
      this.pointerX = null; this.pointerSide = 0;
    });
  }
  _key(e, down) {
    const k = e.key.toLowerCase();
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault();
    if (k === 'arrowleft' || k === 'a') this.left = down;
    if (k === 'arrowright' || k === 'd') this.right = down;
    if (k === 'arrowup' || k === 'w') this.faster = down;
    if (k === 'arrowdown' || k === 's') this.slower = down;
    if (down && k === ' ') { this.boost = true; this.boostPressed = true; }
    if (down && k === 'r') this.restartPressed = true;
    if (down && k === 'enter') this.confirmPressed = true;
    if (down && k === 'p') this.pausePressed = true;
    if (down) this.anyKey = true;
  }
  /** Arah kemudi -1..1 untuk frame ini. */
  steer() {
    let s = 0;
    if (this.left) s -= 1;
    if (this.right) s += 1;
    if (this.pointerSide !== 0) s = this.pointerSide;
    return s;
  }
  /** Konsumsi edge-trigger agar satu ketukan tidak terulang di frame berikut. */
  consumeEdges() {
    const out = { boost: this.boostPressed, restart: this.restartPressed, confirm: this.confirmPressed, pause: this.pausePressed };
    this.boostPressed = this.restartPressed = this.confirmPressed = this.pausePressed = false;
    this.boost = false;
    return out;
  }
  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
  }
}
