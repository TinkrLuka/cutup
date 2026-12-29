import { Filter, type Random, tune } from './engine.ts';

/** How one kind of sliding sounds. Rubber sticks and lets go hundreds of times a second: `hz` is how often. */
interface Slide { hz: number; rise: number; wander: number; dirt: number; howl: number; tear: number; tearHz: number; low: number; hop: number; hopHz: number; gain: number }

export const SLIDES = {
  /** front tires pushed a little past their grip in a corner */
  corner: { hz: 680, rise: 190, wander: 900, dirt: 0.35, howl: 1, tear: 0.8, tearHz: 1250, low: 0, hop: 0, hopHz: 9, gain: 0.13 },
  /** the tail out, part one: the rubber itself. Two wide rears in the same voice as the corner squeal, lower, sliding up and down */
  howl: { hz: 610, rise: 150, wander: 800, dirt: 0.32, howl: 1.15, tear: 0.35, tearHz: 1400, low: 0, hop: 0.45, hopHz: 3.2, gain: 0.17 },
  /** part two: tread tearing off and smoke, a broad rough rush with some weight under it */
  drift: { hz: 505, rise: 120, wander: 700, dirt: 0.5, howl: 0.45, tear: 1.25, tearHz: 1050, low: 0.85, hop: 0.3, hopHz: 7, gain: 0.13 },
  /** wheels locked by the brake: one long steady scream, juddering as the tread hops */
  lock: { hz: 930, rise: 90, wander: 420, dirt: 0.25, howl: 1.15, tear: 0.9, tearHz: 2100, low: 0.35, hop: 0.4, hopHz: 19, gain: 0.15 },
} satisfies Record<string, Slide>;

export class Rubber {
  private kind: Slide; private rnd: Random; private sr: number; private amount = 0; private hopAt = 0; private hopNow = 1; private hopTo = 1; private rumble = new Filter(); private tone = 1;
  private side = [0, 1].map((k) => ({ p: 0.4 * k, hz: 500, jit: 0, f: new Filter(), f2: new Filter() }));
  constructor(kind: Slide, sr: number, rnd: Random) { this.kind = kind; this.sr = sr; this.rnd = rnd; }

  /** `want`: how hard it slides, 0..1.3. `lift` moves the pitch, 1 = normal. */
  sample(want: number, wet: number, lift = 1): number {
    this.amount += (want - this.amount) * (want > this.amount ? 0.0009 : 0.0004);
    if (this.amount < 0.003) return 0;
    const { kind: c, rnd, sr } = this, s = Math.min(1.3, this.amount), dt = 1 / sr;
    this.hopAt -= dt; if (this.hopAt <= 0) { this.hopAt = (0.5 + rnd.unit()) / c.hopHz; this.hopTo = 1 - c.hop * rnd.unit(); }
    this.hopNow += (this.hopTo - this.hopNow) * 0.002; this.tone += (lift - this.tone) * 0.001;
    let t = 0;
    for (let k = 0; k < 2; k++) {
      const w = this.side[k], x = rnd.next();
      w.jit += (x - w.jit) * 0.02; w.hz += (c.hz * (k ? 0.91 : 1.09) * this.tone + c.rise * s + w.jit * c.wander + (this.hopNow - 1) * 90 - w.hz) * 0.02;
      w.p += w.hz * dt; if (w.p >= 1) w.p -= 1;
      const saw = w.p < 0.82 ? w.p / 0.82 : (1 - w.p) / 0.18;
      w.f.run(saw - 0.5 + x * c.dirt, tune(w.hz * 1.9, sr), 0.4); w.f2.run(x, tune(c.tearHz * (0.85 + 0.25 * s), sr), 0.6);
      t += w.f.band * 0.5 * c.howl * (1 - 0.55 * wet) + w.f2.band * 0.5 * c.tear * (1 + 0.8 * wet);
    }
    if (c.low) { this.rumble.run(rnd.next(), tune(170, sr), 0.6); t += this.rumble.band * c.low * 1.6; }
    return t * s * (0.5 + 0.5 * s) * this.hopNow * c.gain * 1.25;
  }
}
