import { Rng } from './rng.ts';

export type Mode = 'auto' | 'on' | 'off';
/** water on the road that is always there after an old shower, and at the end of a long one */
export const DAMP = 0.82, SOAKED = 1.5;

/** Showers that come and go. Dry most of the time; the road gets wet faster than it dries. */
export class Weather {
  mode: Mode = 'auto';
  /** falling right now, 0..1 */
  rain = 0;
  /** water on the road, what the wet road is drawn with */
  wet = DAMP;
  private left: number; private strong = 0; private rnd: Rng;
  constructor(seed = 1) { this.rnd = new Rng(seed); this.left = this.rnd.range(50, 100); }

  step(dt: number): void {
    this.left -= dt;
    if (this.left <= 0) {
      if (this.strong > 0) { this.strong = 0; this.left = this.rnd.range(110, 220); } else { this.strong = this.rnd.range(0.55, 1); this.left = this.rnd.range(45, 80); }
    }
    const want = this.mode === 'on' ? 1 : this.mode === 'off' ? 0 : this.strong;
    this.rain += Math.max(-dt / 10, Math.min(dt / 7, want - this.rain));
    const soak = DAMP + (SOAKED - DAMP) * Math.min(1, this.rain * 1.3);
    this.wet += (soak - this.wet) * (1 - Math.exp(-dt / (soak > this.wet ? 9 : 30)));
  }
}
