import { Filter, type Random, tune } from './engine.ts';
import { Grit } from './grit.ts';
import { CRASH, Shaped } from './real.ts';

// Metal, plastic and glass. A hard crash follows a real one, measured band by band (real.ts), with new noise and small
// differences each time. Knocks, glass and scraping are built from short dry blows.

/** 0 = a side window bursts into cubes, 1 = a windscreen cracks but holds, 2 = a lamp or mirror */
export type Pane = 0 | 1 | 2;

/** One part of the noise of two cars folding: its colour, how long it lasts, how unevenly it comes, when it starts. */
interface Layer { hz: number; wide: number; gain: number; secs: number; rough: number; late: number }
/** The crash that was picked: heard from the driver's seat, deep, the body takes the edge off. */
const SMASH: Layer[] = [{ hz: 48, wide: 0.8, gain: 2.9, secs: 0.1, rough: 0.1, late: 0 }, { hz: 130, wide: 0.9, gain: 1.9, secs: 0.1, rough: 0.3, late: 0.001 }, { hz: 380, wide: 1.1, gain: 1, secs: 0.12, rough: 0.6, late: 0.003 }, { hz: 1000, wide: 1.2, gain: 0.42, secs: 0.09, rough: 0.8, late: 0.002 }, { hz: 2600, wide: 1.3, gain: 0.1, secs: 0.05, rough: 0.8, late: 0 }, { hz: 600, wide: 1.3, gain: 0.12, secs: 0.35, rough: 0.9, late: 0.08 }];

/** The body of a hard crash: one torn roar in layers, not a row of separate clicks. */
class Smash {
  private rnd: Random; private sr: number; private f = Array.from({ length: 6 }, () => new Filter()); private env = new Float32Array(6); private at = new Float32Array(6); private fast = new Float32Array(6); private fastTo = new Float32Array(6); private hold = new Float32Array(6); private stretch = 1; private live = 0;
  constructor(sr: number, rnd: Random) { this.sr = sr; this.rnd = rnd; }
  /** `share`: how much of each layer, the deep ones and the rest */
  start(a: number, deep = 1, rest = 1): void {
    this.stretch = (0.6 + 0.5 * a) * (0.85 + 0.3 * this.rnd.unit()); this.live = 2.4;
    for (let k = 0; k < 6; k++) { this.at[k] = SMASH[k].late * (0.8 + 0.4 * this.rnd.unit()); this.env[k] = Math.max(this.env[k], (k < 2 ? deep : rest) * a * a * (0.85 + 0.3 * this.rnd.unit())); }
  }
  sample(): number {
    if (this.live <= 0) return 0; const { sr, rnd } = this, dt = 1 / sr; this.live -= dt; let s = 0;
    for (let k = 0; k < 6; k++) {
      if (this.at[k] > 0) { this.at[k] -= dt; continue; } if (this.env[k] < 0.0005) continue; const c = SMASH[k];
      // folding is uneven at every scale: long heaves with quick tearing on top
      this.hold[k] -= dt; if (this.hold[k] <= 0) { this.hold[k] = 0.0015 + 0.02 * rnd.unit() ** 3; this.fastTo[k] = 1 - c.rough + c.rough * 1.9 * rnd.unit() ** 1.6; } this.fast[k] += (this.fastTo[k] - this.fast[k]) * 0.02;
      const f = tune(c.hz, sr); this.f[k].run(rnd.next() * this.env[k] * this.fast[k], f, c.wide); s += this.f[k].band * c.gain * Math.min(7, Math.sqrt(c.wide / f)) * 0.62; this.env[k] *= 1 - dt / (c.secs * this.stretch);
    }
    return s;
  }
}

export class Wreck {
  /** 0 = the picked crash with a real one inside it, 1 = the picked one alone (to compare) */
  kind = 0;
  private real: Shaped[]; private smash: Smash; private turn = 0;
  private sr: number; private rnd: Random; private grit: Grit; private bits: Grit;
  private cubes = 0; private cubesLong = 0.2; private burst = 0; private burstF = new Filter(); private flurry = 1; private crackle = 0;
  private rub = 0; private rough = 0; private roughTo = 0; private hold = 0; private skin = new Filter(); private bite = new Filter(); private shriek = new Filter(); private grind = new Filter(); private biteHz = 1700; private shriekHz = 3300; private biteTo = 1700; private shriekTo = 3300;
  constructor(sr: number, rnd: Random) { this.sr = sr; this.rnd = rnd; this.grit = new Grit(sr, rnd); this.bits = new Grit(sr, rnd); this.smash = new Smash(sr, rnd); this.real = [new Shaped(CRASH, sr, rnd), new Shaped(CRASH, sr, rnd)]; }

  hit(amount: number): void {
    const a = Math.min(1.2, amount), { rnd, grit } = this, u = rnd.unit();
    if (a < 0.45) {
      grit.add(0, 58 + 18 * u, 0.9, 0.05 + 0.05 * a, 0.5 * a + 0.75 * a * a, 0, 1.2, 0.002); grit.add(0.002, 150 + 50 * u, 1, 0.03 + 0.025 * a, 0.55 * a + 0.35 * a * a, 0, 0.8, 0.001);
      // a nudge: the plastic bumper gives, knocks on what is behind it and creaks back
      const b = 0.5 + a; grit.add(0, 520 + 160 * u, 0.7, 0.012, 0.42 * b, 0, 0.5); grit.add(0.003, 1500 + 500 * u, 1.1, 0.005, 0.3 * b); grit.add(0.028 + 0.02 * u, 380 + 120 * u, 0.8, 0.014, 0.24 * b, 0, 0.5);
      for (let k = 0, t = 0.05; k < 7; k++) { t += 0.008 + 0.022 * rnd.unit(); grit.add(t, 900 + 1500 * rnd.unit(), 0.9, 0.003, 0.11 * b * (1 - k / 8)); }
      return;
    }
    // a softer hit is quieter, shorter and duller. Two can overlap; a third takes over the one that is further along
    if (this.kind === 1) { this.smash.start(a); return; }
    this.smash.start(a, 0.62, 0.3);
    const free = this.real.findIndex((s) => !s.busy), k = free >= 0 ? free : this.turn; this.turn = 1 - k;
    this.real[k].start(0.95 * a * Math.sqrt(a), 1 + 0.9 * Math.max(0, 1 - a), 1.3 + 1.1 * Math.max(0, 1 - a));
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
    out += this.smash.sample() + this.real[0].sample() + this.real[1].sample(); grit.sample(); bits.sample(); out += grit.l + bits.l;
    return (out * 1.05) / (1 + Math.abs(out) * 0.5); // heavy blows pile up without a hard edge
  }
}
