import { type Random, tune, Filter } from './engine.ts';
import { Grit } from './grit.ts';

/**
 * Fuel burning in the hot exhaust: separate bangs you can count, not a buzz in the engine note. Each is a pressure wave
 * a millisecond long, the crack of it leaving the pipe, and the thump of the pipe behind it.
 * kind 0: hard cracks with gaps. 1: a fast crackle with a few big ones. 2: a few deep bangs.
 */
export class Pops {
  private sr: number; private rnd: Random; private grit: Grit; private wait = new Float32Array(20); private amp = new Float32Array(20); private long = new Float32Array(20); private count = 0; private t = 1; private size = 0; private secs = 0.001; private pipe = new Filter();
  constructor(sr: number, rnd: Random) { this.sr = sr; this.rnd = rnd; this.grit = new Grit(sr, rnd); }

  /** `single`: one bang for a gear change, else a run of them as you lift */
  fire(amount: number, single: boolean, kind: number): void {
    if (amount < 0.12) return; const { rnd } = this, a = Math.min(1.5, amount), u = (lo: number, hi: number): number => lo + (hi - lo) * rnd.unit();
    this.count = 0; const add = (at: number, amp: number, long: number): void => { if (this.count < 20) { this.wait[this.count] = at; this.amp[this.count] = amp; this.long[this.count++] = long; } };
    const long = kind === 2 ? 0.0021 : kind === 1 ? 0.0008 : 0.0012, loud = a * (kind === 1 ? 0.95 : 1);
    if (single) { add(0.004, loud, long); if (rnd.unit() < 0.6) add(u(0.05, 0.09), loud * u(0.3, 0.6), long); return; }
    const n = kind === 1 ? Math.round(7 + 7 * a) : kind === 2 ? Math.round(2 + 1.6 * a) : Math.round(3 + 4 * a);
    for (let k = 0, t = u(0.03, 0.08); k < n; k++) { // the first ones are the strongest, then it runs out of fuel
      const big = kind === 1 ? (k % 4 === 0 || rnd.unit() < 0.15 ? 1 : u(0.25, 0.55)) : u(0.55, 1); add(t, loud * big * (1 - (0.5 * k) / n), long * u(0.8, 1.25));
      t += kind === 1 ? u(0.018, 0.075) : kind === 2 ? u(0.13, 0.27) : rnd.unit() < 0.3 ? u(0.035, 0.05) : u(0.075, 0.17);
    }
  }
  sample(): number {
    const { sr, rnd } = this, dt = 1 / sr; let s = 0;
    for (let k = 0; k < this.count; k++) if (this.wait[k] > 0 && (this.wait[k] -= dt) <= 0) {
      const a = this.amp[k], deep = this.long[k] / 0.0012; this.size = a; this.secs = this.long[k]; this.t = 0;
      this.grit.add(0.0003, 1500 / deep, 1.2, 0.0045 * deep, 0.55 * a); this.grit.add(0.001, 420 / Math.sqrt(deep), 0.8, 0.012 * deep, 0.5 * a, 0, 0.5); this.grit.add(0.001, 125, 0.8, 0.028 * deep, 0.5 * a * deep, 0, 0.9, 0.001); this.grit.add(0.02, 800, 1.2, 0.03, 0.07 * a, 0, 0, 0.006);
    }
    if (this.t < 0.02) { this.t += dt; const x = this.t / this.secs, shock = x < 1 ? 1 - 2 * x : x < 1.6 ? -(1.6 - x) / 0.6 : 0; this.pipe.run(shock * this.size * (0.95 + 0.05 * rnd.next()), tune(5200, sr), 1.2); s = this.pipe.low * 0.75; }
    this.grit.sample(); return s + this.grit.l;
  }
}
