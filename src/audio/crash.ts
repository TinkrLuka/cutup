import { Filter, type Random, tune } from './engine.ts';
import { Grit } from './grit.ts';

// Metal, plastic and glass. A crash is a deep thud, then hundreds of small dry blows as panels fold, thick at first and
// thinning out, then bits settling. When each blow falls, and what it hits, is new every time.

/** 0 = a side window bursts into cubes, 1 = a windscreen cracks but holds, 2 = a lamp or mirror */
export type Pane = 0 | 1 | 2;

export class Wreck {
  private sr: number; private rnd: Random; private grit: Grit; private bits: Grit;
  private left = 0; private long = 1; private hard = 0; private crunch = 0; private crunchTo = 0; private fold = new Filter(); private tear = new Filter(); private settle = 0;
  private cubes = 0; private cubesLong = 0.2; private burst = 0; private burstF = new Filter(); private flurry = 1; private crackle = 0;
  private rub = 0; private rough = 0; private roughTo = 0; private hold = 0; private skin = new Filter(); private bite = new Filter(); private shriek = new Filter(); private grind = new Filter(); private biteHz = 1700; private shriekHz = 3300; private biteTo = 1700; private shriekTo = 3300;
  constructor(sr: number, rnd: Random) { this.sr = sr; this.rnd = rnd; this.grit = new Grit(sr, rnd); this.bits = new Grit(sr, rnd); }

  hit(amount: number): void {
    const a = Math.min(1.2, amount), { rnd, grit } = this, u = rnd.unit();
    // the weight of two cars meeting: felt in the chest, gone in a tenth of a second
    grit.add(0, 58 + 18 * u, 0.9, 0.05 + 0.05 * a, 0.5 * a + 0.75 * a * a, 0, 1.2, 0.002); grit.add(0.002, 150 + 50 * u, 1, 0.03 + 0.025 * a, 0.55 * a + 0.35 * a * a, 0, 0.8, 0.001);
    if (a < 0.45) { // a nudge: the plastic bumper gives, knocks on what is behind it and creaks back
      const b = 0.5 + a; grit.add(0, 520 + 160 * u, 0.7, 0.012, 0.42 * b, 0, 0.5); grit.add(0.003, 1500 + 500 * u, 1.1, 0.005, 0.3 * b); grit.add(0.028 + 0.02 * u, 380 + 120 * u, 0.8, 0.014, 0.24 * b, 0, 0.5);
      for (let k = 0, t = 0.05; k < 7; k++) { t += 0.008 + 0.022 * rnd.unit(); grit.add(t, 900 + 1500 * rnd.unit(), 0.9, 0.003, 0.11 * b * (1 - k / 8)); }
      return;
    }
    grit.add(0, 2300, 1.3, 0.006, 0.5 * a); grit.add(0.004, 900, 1.1, 0.016, 0.6 * a, 0, 0.6);
    this.hard = Math.max(a, this.hard * Math.max(0, this.left / this.long)); this.long = this.left = 0.16 + 0.24 * a * (0.7 + 0.6 * u); this.settle = Math.max(this.settle, a);
  }

  shatter(amount: number, pane: Pane = 0): void {
    const a = Math.min(1.2, amount), { rnd, bits } = this;
    if (pane === 1) { // two sheets with plastic between: a dull crunch and cracks running out, nothing falls
      bits.add(0, 700, 1, 0.018, 0.4 * a, 0, 0.6); bits.add(0.002, 2600, 1.2, 0.007, 0.42 * a); this.crackle = Math.max(this.crackle, a); return;
    }
    if (pane === 2) { bits.add(0, 3000, 1, 0.005, 0.4 * a); bits.add(0.001, 1100, 0.9, 0.009, 0.25 * a); this.cubes = Math.max(this.cubes, 0.35 * a); this.cubesLong = 0.09 + 0.08 * rnd.unit(); return; }
    // a side window: a pop as the tension lets go, then a rush of dull little cubes, more like gravel than like bells
    bits.add(0, 420, 1, 0.012, 0.45 * a, 0, 0.6); this.burst = Math.max(this.burst, a); this.cubes = Math.max(this.cubes, a); this.cubesLong = 0.24 + 0.24 * rnd.unit();
  }

  /** `scrape`: how hard something drags */
  sample(scrape: number): number {
    const { sr, rnd, grit, bits } = this, dt = 1 / sr; let out = 0;
    if (this.left > 0) {
      const rest = this.left / this.long; this.left -= dt; const thick = this.hard * (0.25 + 0.75 * rest);
      if (rnd.unit() < (60 + 260 * thick) * dt) { // bigger pieces fold with a deeper voice
        const v = rnd.unit(), size = rnd.unit() ** 2; grit.add(0, 260 * Math.pow(11, v) * (1.25 - 0.35 * size), 0.55 + 0.7 * rnd.unit(), 0.0025 + 0.013 * size, thick * (0.16 + 0.6 * size), 0, 0.35);
        this.crunchTo = thick * (0.35 + 0.65 * rnd.unit());
      }
      this.crunch += (this.crunchTo - this.crunch) * 0.012; this.crunchTo *= 1 - dt / 0.012;
    } else this.crunch *= 1 - dt / 0.02;
    if (this.crunch > 0.002) { // sheet metal giving way, all of it at once: a torn, uneven roar
      const w = rnd.next() * this.crunch; this.fold.run(w, tune(420 + 520 * this.crunch, sr), 0.9); this.tear.run(w, tune(1900 + 900 * this.crunch, sr), 1.1); out += this.fold.band * 1.5 + this.fold.low * 1.1 + this.tear.band * 0.55;
    }
    if (this.settle > 0.03) { // what came loose drops and rattles
      if (this.left <= 0) { if (rnd.unit() < 44 * this.settle * dt) grit.add(0, 500 + 2600 * rnd.unit(), 0.8, 0.002 + 0.006 * rnd.unit(), this.settle * (0.05 + 0.22 * rnd.unit() ** 3), 0, 0.2); this.settle *= 1 - dt / 0.55; }
    }
    if (scrape > 0.003 || this.rub > 0.002) { // steel over a rough road: grabs and slips, never two moments alike
      this.hold -= dt; if (this.hold <= 0) { this.hold = 0.006 + 0.05 * rnd.unit() ** 2; this.roughTo = 0.25 + 0.75 * rnd.unit(); if (rnd.unit() < 0.3) { this.biteTo = 1100 + 1300 * rnd.unit(); this.shriekTo = 2600 + 1700 * rnd.unit(); } if (scrape > 0.05 && rnd.unit() < 0.35) grit.add(0, 350 + 900 * rnd.unit(), 0.7, 0.005, scrape * 0.22 * rnd.unit(), 0, 0.4); }
      this.rough += (this.roughTo - this.rough) * 0.006; this.rub += (scrape - this.rub) * 0.0015; this.biteHz += (this.biteTo - this.biteHz) * 0.0004; this.shriekHz += (this.shriekTo - this.shriekHz) * 0.0004;
      const w = rnd.next(), k = this.rub * this.rough; this.skin.run(w, tune(620, sr), 0.9); this.bite.run(w, tune(this.biteHz, sr), 0.5); this.shriek.run(rnd.next(), tune(this.shriekHz, sr), 0.35); this.grind.run(w, tune(150, sr), 0.9);
      out += (this.skin.band * 0.42 + this.bite.band * 0.26 * this.rough + this.shriek.band * 0.09 * this.rough * this.rough + this.grind.band * 0.9) * k;
    }
    if (this.burst > 0.004) { const w = rnd.next(); this.burstF.run(w * this.burst, tune(3600, sr), 1.1); out += this.burstF.band * 0.75 + this.burstF.low * 0.25; this.burst *= 1 - dt / 0.02; }
    if (this.cubes > 0.012) { // they land in flurries
      if (rnd.unit() < 45 * dt) this.flurry = 0.2 + 1.3 * rnd.unit();
      if (rnd.unit() < 1500 * Math.min(1, this.cubes * 1.3) * this.flurry * dt) { const big = rnd.unit() ** 4; bits.add(0, 2100 + 4200 * rnd.unit() - 900 * big, 0.55 + 0.6 * rnd.unit(), 0.0005 + 0.0018 * rnd.unit(), (0.05 + 0.4 * big) * Math.sqrt(this.cubes)); }
      this.cubes *= 1 - dt / this.cubesLong;
    }
    if (this.crackle > 0.02) { if (rnd.unit() < 190 * this.crackle * dt) bits.add(0, 1500 + 3000 * rnd.unit(), 0.8, 0.0006 + 0.0016 * rnd.unit(), this.crackle * (0.06 + 0.34 * rnd.unit() ** 3)); this.crackle *= 1 - dt / 0.16; }
    grit.sample(); bits.sample(); out += grit.l + bits.l;
    return (out * 0.95) / (1 + Math.abs(out) * 0.42); // heavy blows pile up without a hard edge
  }
}
