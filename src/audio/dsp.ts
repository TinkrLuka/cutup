import { Engine, Filter, PLAIN, Random, tune, type Voice } from './engine.ts';
import { Wreck } from './crash.ts';

// All sound is made here, sample by sample. Plain code so it can be tested without a browser.

export const PARAMS = ['rpm', 'load', 'speed', 'squeal', 'scrape', 'volume', 'boost', 'limiter', 'wet'] as const;
export type ParamName = (typeof PARAMS)[number];
/** whoosh: a car goes by, `tone` = how much faster you are (m/s), `length` = gap (m). horn: `tone` = pitch, `length` = seconds */
export type SoundEvent = { type: 'pop' | 'whoosh' | 'hit' | 'horn' | 'glass' | 'blow'; amount: number; pan: number; tone: number; length: number };

const TAU = Math.PI * 2, AIR = 343;

/** A car going by: tires and engine, higher as it comes, lower as it goes, louder and brighter when close. */
class Passer {
  left = 0; private t = 0; private v = 20; private gap = 2; private amount = 0; private side = 1; private hum = 0; private hum2 = 0; private hz = 90; private roll = new Filter(); private hiss = new Filter(); private far = 0;
  l = 0; r = 0;
  start(amount: number, side: number, closing: number, gap: number, luck: number): void { this.t = -0.3; this.left = 1.1; this.v = Math.min(90, Math.max(6, Math.abs(closing))); this.gap = Math.max(1.5, gap + 0.8); this.amount = amount; this.side = Math.sign(side) || 1; this.hz = 62 + 70 * luck; this.far = 0; }
  sample(white: number, wet: number, sr: number): void {
    const dt = 1 / sr; this.t += dt; this.left -= dt;
    const x = this.v * this.t, d = Math.sqrt(x * x + this.gap * this.gap), shift = AIR / (AIR + (this.v * x) / d), near = this.gap / d;
    this.hum = (this.hum + this.hz * shift * dt) % 1; this.hum2 = (this.hum2 + this.hz * 2.01 * shift * dt) % 1;
    this.roll.run(white, tune((520 + 500 * near) * shift, sr), 0.8); this.hiss.run(white, tune((1700 + 1500 * near) * shift, sr), 0.8);
    const s = this.roll.band * 0.55 + this.roll.low * 0.3 + this.hiss.band * (0.08 + 0.2 * wet) * near + (Math.sin(TAU * this.hum) + 0.6 * Math.sin(TAU * this.hum2)) * 0.09;
    this.far = s * near * this.amount * Math.min(1, (this.t + 0.3) / 0.08) * Math.min(1, this.left / 0.25);
    const pan = this.side * (0.25 + 0.65 * near); this.l = this.far * (0.75 - 0.6 * pan); this.r = this.far * (0.75 + 0.6 * pan);
  }
}

/** Walls, road and buildings throw the sound back. */
class Street {
  private line = new Float32Array(16384); private at = 0; private a = 0; private b = 0; private taps: number[];
  l = 0; r = 0;
  constructor(sr: number) { this.taps = [0.0171, 0.0313, 0.0472, 0.0893, 0.0213, 0.0368, 0.0537, 0.0787].map((s) => Math.round(s * sr)); }
  sample(x: number): void {
    const { line, taps, at } = this, m = 16383, g = (k: number): number => line[(at - taps[k]) & m];
    this.a += (g(0) * 0.5 + g(1) * 0.36 + g(2) * 0.26 + g(3) * 0.3 - this.a) * 0.3; this.b += (g(4) * 0.5 + g(5) * 0.36 + g(6) * 0.26 + g(7) * 0.3 - this.b) * 0.3;
    line[at] = x + (this.a + this.b) * 0.17; this.at = (at + 1) & m; this.l = this.a; this.r = this.b;
  }
}

export class Synth {
  private sr: number; private rnd = new Random(); private engine: Engine; private wreck: Wreck; private street: Street;
  private rpm = 900; private load = 0; private speed = 0; private squeal = 0; private scrape = 0; private boost = 0; private wet = 0; private volume = 0;
  private windL = new Filter(); private windR = new Filter(); private buffet = 0; private buffet2 = 0; private roar = new Filter(); private road = new Filter(); private grain = new Filter(); private spray = new Filter(); private sprayR = new Filter(); private patter = 0;
  private tire = Array.from({ length: 2 }, () => ({ p: 0, hz: 700, jit: 0, f: new Filter(), f2: new Filter() }));
  private passers = Array.from({ length: 4 }, () => new Passer()); private horns = Array.from({ length: 3 }, () => ({ left: 0, total: 1, amount: 0, pan: 0, tone: 400, p1: 0, p2: 0, f: new Filter() })); private hornNext = 0;
  private squash = 1;

  constructor(sampleRate: number) { this.sr = sampleRate; this.engine = new Engine(sampleRate, this.rnd); this.wreck = new Wreck(sampleRate, this.rnd); this.street = new Street(sampleRate); }

  set voice(v: Voice) { this.engine.voice = { ...PLAIN, ...v }; }

  event(e: SoundEvent): void {
    if (!(e.amount > 0)) return;
    if (e.type === 'pop') this.engine.bang(Math.min(1, e.amount));
    else if (e.type === 'blow') this.engine.blow(Math.min(1, e.amount));
    else if (e.type === 'hit') this.wreck.hit(e.amount);
    else if (e.type === 'glass') this.wreck.shatter(e.amount);
    else if (e.type === 'horn') {
      const h = this.horns[this.hornNext]; this.hornNext = (this.hornNext + 1) % this.horns.length;
      h.total = h.left = e.length; h.amount = e.amount; h.pan = e.pan; h.tone = e.tone;
    } else { let p = this.passers[0]; for (const o of this.passers) if (o.left < p.left) p = o; p.start(e.amount, e.pan, e.tone || 20, e.length || 2, this.rnd.unit()); }
  }

  /** p holds the target for each entry of PARAMS. */
  render(left: Float32Array, right: Float32Array, p: ArrayLike<number>): void {
    const { sr, rnd, engine, wreck, street } = this, n = left.length, dt = 1 / sr;
    const quick = 1 - Math.exp(-1 / (sr * 0.007)), pedal = 1 - Math.exp(-1 / (sr * 0.02)), slow = 1 - Math.exp(-1 / (sr * 0.06));
    const sp0 = Math.min(1.4, this.speed / 60);
    const windF = tune(170 + 520 * sp0, sr), roarF = tune(900 + 900 * sp0, sr), roadF = tune(85 + 60 * sp0, sr), grainF = tune(700 + 500 * sp0, sr), sprayF = tune(1900 + 900 * sp0, sr);
    for (let i = 0; i < n; i++) {
      this.rpm += (p[0] - this.rpm) * quick; this.load += (p[1] - this.load) * pedal; this.speed += (p[2] - this.speed) * slow; this.squeal += (p[3] - this.squeal) * slow; this.scrape += (p[4] - this.scrape) * pedal;
      this.volume += (p[5] - this.volume) * slow; this.boost += (p[6] - this.boost) * slow; this.wet += (p[8] - this.wet) * slow;
      const white = rnd.next(), white2 = rnd.next(), sp = Math.min(1.4, this.speed / 60);
      const tail = engine.sample(Math.min(13000, Math.max(300, this.rpm)), this.load, this.boost, p[7], this.speed);
      let mono = tail + engine.front;

      // ---- road under the tires: a low rumble, stone grain, and on a wet road water thrown at the arches
      let l = 0, r = 0;
      if (sp > 0.01) {
        this.road.run(white, roadF, 0.8); this.grain.run(white2, grainF, 0.9);
        mono += this.road.low * Math.min(1, sp * 1.5) * 0.2 + this.grain.band * sp * 0.055;
        if (this.wet > 0.01) { this.patter += (Math.abs(white) - 0.5 - this.patter) * 0.004; this.spray.run(white, sprayF, 1); this.sprayR.run(white2, sprayF, 1); const w = this.wet * sp * 0.05 * (1 + this.patter * 9); l += (this.spray.band * 0.5 + this.spray.low * 0.6) * w; r += (this.sprayR.band * 0.5 + this.sprayR.low * 0.6) * w; }
        // ---- wind: mostly low, pushing in uneven gusts, different at each ear
        this.buffet += (white - this.buffet) * 0.0006; this.buffet2 += (white2 - this.buffet2) * 0.0005;
        this.windL.run(white2, windF, 1.2); this.windR.run(white, windF, 1.2); this.roar.run(white, roarF, 1);
        const w = sp * sp * 0.36; l += (this.windL.low * (1 + this.buffet * 22) + this.roar.band * 0.14) * w; r += (this.windR.low * (1 + this.buffet2 * 22) + this.roar.band * 0.14) * w;
      }

      // ---- tires sliding: rubber grabs and lets go hundreds of times a second, never evenly. Wet rubber hisses more than it screams
      if (this.squeal > 0.003) {
        const s = Math.min(1.3, this.squeal); let t = 0;
        for (let k = 0; k < 2; k++) {
          const w = this.tire[k], x = k ? white : white2; w.jit += (x - w.jit) * 0.02; w.hz += ((k ? 610 : 745) + 190 * s + w.jit * 900 - w.hz) * 0.02;
          w.p += w.hz * dt; if (w.p >= 1) w.p -= 1; const saw = w.p < 0.82 ? w.p / 0.82 : (1 - w.p) / 0.18;
          w.f.run(saw - 0.5 + x * 0.35, tune(w.hz * 1.9, sr), 0.4); w.f2.run(x, tune(1250, sr), 0.6);
          t += w.f.band * 0.5 * (1 - 0.55 * this.wet) + w.f2.band * (0.4 + 0.35 * this.wet);
        }
        mono += t * s * (0.55 + 0.45 * s) * 0.13;
      }
      mono += wreck.sample(this.scrape);

      for (const q of this.passers) if (q.left > 0) { q.sample(q === this.passers[0] ? white : white2, this.wet, sr); l += q.l; r += q.r; }
      for (const h of this.horns) {
        if (h.left <= 0) continue;
        // two steel plates a third apart, driven hard into a short trumpet
        h.p1 = (h.p1 + h.tone * dt) % 1; h.p2 = (h.p2 + h.tone * 1.257 * dt) % 1;
        const raw = Math.tanh(3 * Math.sin(TAU * h.p1) + 0.8 * Math.sin(2 * TAU * h.p1 + 0.4)) + Math.tanh(3 * Math.sin(TAU * h.p2) + 0.8 * Math.sin(2 * TAU * h.p2 + 0.4));
        h.f.run(raw, tune(1500, sr), 0.75);
        const v = (h.f.band * 0.75 + h.f.low * 0.35) * h.amount * 0.15 * Math.min(1, (h.total - h.left) / 0.018) * Math.min(1, h.left / 0.06);
        l += v * (0.6 - 0.4 * h.pan); r += v * (0.6 + 0.4 * h.pan); mono += v * 0.12; h.left -= dt;
      }
      street.sample(mono + (l + r) * 0.1);
      const echo = 0.42 * engine.voice.space, vol = this.volume * this.volume * 1.9;
      l = (mono + l + street.l * echo) * vol; r = (mono + r + street.r * echo) * vol;
      // too loud for a moment: turn everything down instead of clipping
      const top = Math.max(Math.abs(l), Math.abs(r)), need = top > 0.9 ? 0.9 / top : 1;
      this.squash = need < this.squash ? need : this.squash + (1 - this.squash) * 0.00014;
      left[i] = l * this.squash; right[i] = r * this.squash;
    }
  }
}
