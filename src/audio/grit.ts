import { type Random, tune } from './engine.ts';

const MOST = 72;

/**
 * Small dry blows. Painted, glued and bolted car metal hardly rings: every knock is a short burst of noise coloured by
 * the thing that was hit. So nothing here has a clear pitch; a pitch that hangs on sounds like a plucked string.
 */
export class Grit {
  private sr: number; private rnd: Random; private next = 0; private busy = 0;
  private wait = new Float32Array(MOST); private env = new Float32Array(MOST); private fade = new Float32Array(MOST); private soft = new Float32Array(MOST); private rise = new Float32Array(MOST);
  private f = new Float32Array(MOST); private q = new Float32Array(MOST); private g = new Float32Array(MOST); private low = new Float32Array(MOST); private band = new Float32Array(MOST); private pan = new Float32Array(MOST); private deep = new Float32Array(MOST);
  private list = new Uint8Array(MOST); private used = 0;
  l = 0; r = 0;
  constructor(sr: number, rnd: Random) { this.sr = sr; this.rnd = rnd; }

  /**
   * One blow after `at` seconds. `hz`: its colour. `wide`: 0.4 (hollow) to 1.5 (just noise). `secs`: how long it dies.
   * `body`: how much of everything below that colour comes along.
   */
  add(at: number, hz: number, wide: number, secs: number, amp: number, pan = 0, body = 0, rise = 0.0004): void {
    const i = this.next; this.next = (i + 1) % MOST; const f = tune(hz, this.sr);
    this.wait[i] = Math.max(0, at); this.env[i] = 1; this.soft[i] = 0; this.fade[i] = 1 - 1 / (this.sr * secs); this.rise[i] = 1 / (this.sr * rise + 1); this.f[i] = f; this.q[i] = wide;
    this.g[i] = amp * Math.min(7, Math.sqrt(wide / f)) * 0.75; this.low[i] = this.band[i] = 0; this.pan[i] = pan; this.deep[i] = body; this.busy = Math.max(this.busy, at + secs * 9 + 0.02);
    for (let n = 0; n < this.used; n++) if (this.list[n] === i) return; this.list[this.used++] = i;
  }
  sample(): void {
    this.l = this.r = 0; if (this.busy <= 0) { this.used = 0; return; }
    const dt = 1 / this.sr; this.busy -= dt;
    for (let n = this.used - 1; n >= 0; n--) {
      const i = this.list[n]; if (this.env[i] < 0.0004) { this.list[n] = this.list[--this.used]; continue; }
      if (this.wait[i] > 0) { this.wait[i] -= dt; continue; }
      this.env[i] *= this.fade[i]; this.soft[i] += (1 - this.soft[i]) * this.rise[i];
      const x = this.rnd.next() * this.env[i] * this.soft[i]; this.low[i] += this.f[i] * this.band[i]; this.band[i] += this.f[i] * (x - this.low[i] - this.q[i] * this.band[i]);
      const s = (this.band[i] + this.low[i] * this.deep[i]) * this.g[i]; this.l += s * (1 - 0.7 * Math.max(0, this.pan[i])); this.r += s * (1 + 0.7 * Math.min(0, this.pan[i]));
    }
  }
}
