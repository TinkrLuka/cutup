import { Filter, Random, tune } from './engine.ts';

// Metal, plastic and glass. A crash is not one noise: it is hundreds of small blows as panels fold, each one
// ringing the sheet metal around it. Which panels ring, and when each blow falls, is new every time.

const TAU = Math.PI * 2, RINGS = 30, BITS = 22;

/** Things that ring when struck: a pitch and how long it lasts. */
class Rings {
  private a: Float32Array; private b: Float32Array; private c: Float32Array; private d: Float32Array; private g: Float32Array; private next = 0; private n: number; private sr: number;
  energy = 0;
  constructor(n: number, sr: number) { this.n = n; this.sr = sr; this.a = new Float32Array(n); this.b = new Float32Array(n); this.c = new Float32Array(n); this.d = new Float32Array(n); this.g = new Float32Array(n); }
  set(hz: number, seconds: number, gain: number): number {
    const i = this.next; this.next = (i + 1) % this.n; const r = Math.exp(-1 / (this.sr * seconds)), w = (TAU * Math.min(hz, this.sr * 0.42)) / this.sr;
    this.c[i] = 2 * r * Math.cos(w); this.d[i] = -r * r; this.g[i] = gain * Math.sin(w); this.a[i] = this.b[i] = 0; return i;
  }
  /** strike one so that it peaks at `amp` */
  hit(i: number, amp: number): void { this.a[i] += amp * this.g[i]; this.energy = 1; }
  run(x: number): number {
    let s = 0; const { a, b, c, d, g } = this;
    for (let i = 0; i < this.n; i++) { const y = c[i] * a[i] + d[i] * b[i] + x * g[i]; b[i] = a[i]; a[i] = y; s += y; }
    return s;
  }
}

export class Wreck {
  private sr: number; private rnd: Random; private metal: Rings; private bits: Rings;
  private left = 0; private long = 1; private hard = 0; private grit = 0; private gritSoft = 0; private crumple = new Filter(); private bang = 0; private bangHz = 60; private bangT = 0; private snap = 0; private snapF = new Filter();
  private glass = 0; private quiet = 0; private rasp = new Filter(); private rub = 0; private chatter = 0;
  constructor(sr: number, rnd: Random) { this.sr = sr; this.rnd = rnd; this.metal = new Rings(RINGS, sr); this.bits = new Rings(BITS, sr); this.panels(1); }

  /** other panels ring now */
  private panels(hard: number): void {
    for (let i = 0; i < 12; i++) { const u = this.rnd.unit(), hz = 95 * Math.pow(55, u) * (1.15 - 0.3 * Math.min(1, hard)); this.metal.set(hz, 0.16 / (1 + hz / 420) * (0.6 + this.rnd.unit()), 0.5 + 0.5 * this.rnd.unit()); }
  }
  hit(amount: number): void {
    const a = Math.min(1.2, amount);
    this.panels(a); this.hard = Math.max(a, this.hard * (this.left / this.long)); this.long = this.left = 0.05 + 0.36 * a * (0.7 + 0.6 * this.rnd.unit());
    this.bang = Math.max(this.bang, a); this.bangHz = 74 - 26 * a + 8 * this.rnd.next(); this.bangT = 0; this.snap = Math.max(this.snap, a); this.quiet = 0;
  }
  shatter(amount: number): void { this.glass = Math.max(this.glass, Math.min(1.2, amount)); this.quiet = 0; }

  /** `scrape`: how hard something drags */
  sample(scrape: number): number {
    if (this.left <= 0 && scrape < 0.003 && this.glass < 0.004) { if (this.quiet > this.sr) return 0; this.quiet++; }
    else this.quiet = 0;
    const { sr, rnd } = this, dt = 1 / sr, white = rnd.next();
    let push = 0, out = 0;
    if (this.left > 0) {
      const rest = this.left / this.long; this.left -= dt;
      // blows come thick at first, then thin out
      if (rnd.unit() < (70 + 620 * this.hard) * rest * rest * dt) { const k = this.hard * (0.25 + 0.75 * rnd.unit() ** 2) * (0.35 + 0.65 * rest); this.grit = Math.max(this.grit, k); this.metal.hit(Math.floor(rnd.unit() * RINGS), k * (0.15 + 0.35 * this.hard)); if (rnd.unit() < 0.25) this.snap = Math.max(this.snap, k); }
    }
    this.grit *= 1 - dt / 0.0045; this.gritSoft += (this.grit - this.gritSoft) * 0.06;
    push += white * this.gritSoft;
    this.crumple.run(push, tune(420 + 700 * this.gritSoft, sr), 0.75); out += (this.crumple.band * 1.5 + this.crumple.low * 1.2) * (0.3 + 0.7 * this.hard);
    if (this.bang > 0.004) { // the whole body jolts: felt more than heard
      this.bangT += dt; const hz = this.bangHz * (0.7 + 0.8 * Math.exp(-this.bangT / 0.025)); out += Math.sin(TAU * hz * this.bangT) * this.bang * (0.35 + 0.6 * this.hard) * Math.min(1, this.bangT / 0.002); this.bang *= 1 - dt / 0.075;
    }
    if (this.snap > 0.004) { this.snapF.run(white * this.snap, tune(3400, sr), 0.7); out += this.snapF.band * 1.1; this.snap *= 1 - dt / 0.006; } // plastic cracks
    if (scrape > 0.003) { // sticks and slips along the wall
      if (rnd.unit() < 240 * dt) this.chatter = 0.25 + 0.75 * rnd.unit();
      this.rub += (this.chatter * scrape - this.rub) * 0.01; this.rasp.run(white * this.rub, tune(1500 + 900 * this.chatter, sr), 0.5); out += this.rasp.band * 0.13; push += white * this.rub * 0.06;
    } else this.rub = 0;
    out = (out + this.metal.run(push * 0.16) * 0.8) * (0.12 + 0.88 * Math.max(this.hard, scrape));
    if (this.glass > 0.004) { // the pane goes at once, then hundreds of cubes land
      if (rnd.unit() < 420 * this.glass * dt) this.bits.hit(this.bits.set(2600 + 6800 * rnd.unit(), 0.004 + 0.016 * rnd.unit(), 1), this.glass * (0.1 + 0.35 * rnd.unit() ** 3));
      if (this.glass > 0.5) out += white * (this.glass - 0.5) * 0.4;
      this.glass *= 1 - dt / 0.24;
    }
    out += this.bits.run(0) * 1.3;
    return out;
  }
}
