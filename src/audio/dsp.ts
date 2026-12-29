import { Engine, Filter, PLAIN, Random, tune, type Voice } from './engine.ts';
import { Wreck } from './crash.ts';
import { Moves, Nitro, Wear, type Move } from './moves.ts';
import { Pops } from './pops.ts';
import { Rubber, SLIDES } from './tires.ts';

// All sound is made here, sample by sample. Plain code so it can be tested without a browser.

export const PARAMS = ['rpm', 'load', 'speed', 'squeal', 'scrape', 'volume', 'boost', 'limiter', 'wet', 'drift', 'lock', 'pads', 'nitro', 'hurt', 'other', 'side'] as const;
export type ParamName = (typeof PARAMS)[number];
/**
 * squeal: tires pushed in a corner. drift: tail out or wheels spinning. lock: wheels locked by the brake. pads: brake rubbing.
 * other: another car sliding near you, side: where it is (0 left, 0.5 middle, 1 right)
 */
/** part: something breaks off, `tone` = size 0..1. glass: `tone` 0 = side window bursts, 1 = windscreen cracks, 2 = lamp or mirror. whoosh: a car goes by, `tone` = how much faster you are (m/s), `length` = gap (m). pop: `tone` 1 = one bang for a gear change, else a run of them. horn: `tone` = pitch, `length` = seconds */
export type SoundEvent = { type: 'pop' | 'whoosh' | 'hit' | 'horn' | 'glass' | 'blow' | 'chirp' | Move; amount: number; pan: number; tone: number; length: number };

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
  private corner: Rubber; private tail: Rubber; private howl: Rubber; private locked: Rubber; private stranger: Rubber; private moves: Moves; private nitro: Nitro; private wear: Wear; private pops: Pops;
  private far = 0; private side = 0.5; private chirp = 0; private wreckPan = 0; private duck = 0; private asleep = 0; private flare = 0; private deep = 0;
  private passers = Array.from({ length: 4 }, () => new Passer()); private horns = Array.from({ length: 3 }, () => ({ left: 0, total: 1, amount: 0, pan: 0, tone: 400, p1: 0, p2: 0, f: new Filter() })); private hornNext = 0;
  private squash = 1;

  constructor(sampleRate: number) { this.sr = sampleRate; this.engine = new Engine(sampleRate, this.rnd); this.wreck = new Wreck(sampleRate, this.rnd); this.street = new Street(sampleRate);
    const tire = (k: keyof typeof SLIDES): Rubber => new Rubber(SLIDES[k], sampleRate, this.rnd); this.corner = tire('corner'); this.tail = tire('drift'); this.howl = tire('howl'); this.locked = tire('lock'); this.stranger = tire('lock');
    this.moves = new Moves(sampleRate, this.rnd); this.nitro = new Nitro(sampleRate, this.rnd); this.wear = new Wear(sampleRate, this.rnd); this.pops = new Pops(sampleRate, this.rnd);
  }

  /** which version of the pops, nitro and crash to use, 0 to 2 */
  popKind = 0;
  set nitroKind(k: number) { this.nitro.kind = k; }
  set crashKind(k: number) { this.wreck.kind = k; }

  set voice(v: Voice) { this.engine.voice = { ...PLAIN, ...v }; }

  event(e: SoundEvent): void {
    if (!(e.amount > 0)) return;
    if (e.type === 'pop') { this.engine.bang(0.4 * Math.min(1, e.amount)); this.pops.fire(e.amount * this.engine.voice.pops, e.tone === 1, this.popKind); }
    else if (e.type === 'blow') this.engine.blow(Math.min(1, e.amount));
    else if (e.type === 'hit') { this.wreckPan += (e.pan - this.wreckPan) * Math.min(1, e.amount * 1.5); this.wreck.hit(e.amount); }
    else if (e.type === 'glass') { this.wreckPan += (e.pan - this.wreckPan) * 0.4; this.wreck.shatter(e.amount, e.tone === 1 ? 1 : e.tone === 2 ? 2 : 0); }
    else if (e.type === 'chirp') this.chirp = Math.max(this.chirp, 1.3 * Math.min(1, e.amount));
    else if (e.type === 'gear' || e.type === 'lever' || e.type === 'release' || e.type === 'land' || e.type === 'part') this.moves.play(e.type, e.amount, e.pan, e.tone);
    else if (e.type === 'start') { this.moves.play('start', e.amount); this.asleep = 0.62; this.flare = 1; }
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
      if (this.asleep > 0) this.asleep -= dt; else this.flare *= 1 - dt / 0.28; // the starter turns, it catches, revs jump and settle
      const alive = this.asleep > 0 ? 0 : Math.min(1, Math.max(0, (this.rpm - 180) / 320)), rpm = Math.min(13000, Math.max(200, this.rpm * (1 + 1.3 * this.flare * (this.asleep > 0 ? 0 : 1))));
      engine.sick = Math.min(1, Math.max(0, (p[13] - 0.35) / 0.55));
      const tail = engine.sample(rpm, Math.max(this.load, this.asleep > 0 ? 0 : 0.6 * this.flare), this.boost, p[7], this.speed);
      // the car around you steps back for a moment when something loud happens, like your ears do
      const room = 1 - this.duck * 0.55 * Math.min(1.8, engine.voice.duck);
      this.deep += (tail - this.deep) * 0.017; // with nitro the engine digs in: more of its bottom
      const nitro = this.nitro.sample(p[12], engine.pulse);
      let mono = ((tail * (1 + 0.3 * p[12]) + this.deep * p[12] * 0.9 + engine.front) * alive + this.wear.sample(p[11], this.speed, p[13], rpm * alive, engine.pulse)) * room + nitro + this.pops.sample() * 0.8;

      // ---- road under the tires: a low rumble, stone grain, and on a wet road water thrown at the arches
      let l = 0, r = 0;
      if (sp > 0.01) {
        this.road.run(white, roadF, 0.8); this.grain.run(white2, grainF, 0.9);
        mono += (this.road.low * Math.min(1, sp * 1.5) * 0.2 + this.grain.band * sp * 0.055) * room;
        if (this.wet > 0.01) { this.patter += (Math.abs(white) - 0.5 - this.patter) * 0.004; this.spray.run(white, sprayF, 1); this.sprayR.run(white2, sprayF, 1); const w = this.wet * sp * 0.05 * (1 + this.patter * 9); l += (this.spray.band * 0.5 + this.spray.low * 0.6) * w; r += (this.sprayR.band * 0.5 + this.sprayR.low * 0.6) * w; }
        // ---- wind: mostly low, pushing in uneven gusts, different at each ear
        this.buffet += (white - this.buffet) * 0.0006; this.buffet2 += (white2 - this.buffet2) * 0.0005;
        this.windL.run(white2, windF, 1.2); this.windR.run(white, windF, 1.2); this.roar.run(white, roarF, 1);
        const w = sp * sp * 0.36 * room; l += (this.windL.low * (1 + this.buffet * 22) + this.roar.band * 0.14) * w; r += (this.windR.low * (1 + this.buffet2 * 22) + this.roar.band * 0.14) * w;
      }

      // ---- tires: each kind of slide has its own voice, and one melts into the next
      this.chirp *= 1 - dt / 0.1;
      mono += this.corner.sample(this.squeal, this.wet) + this.tail.sample(p[9], this.wet, 0.92 + 0.16 * Math.min(1, this.speed / 40)) + this.howl.sample(p[9] * 0.62, this.wet, 0.8 + 0.14 * Math.min(1, this.speed / 40)) + this.locked.sample(Math.max(p[10], this.chirp), this.wet, this.chirp > p[10] ? 1.12 : 0.9 + 0.12 * Math.min(1, this.speed / 40));
      const near = this.stranger.sample(p[14], this.wet, 0.86); // someone else sliding: duller the further away
      if (near) { this.side += (p[15] - this.side) * slow; this.far += (near - this.far) * (0.12 + 0.5 * p[14]); l += this.far * 1.5 * (1 - this.side); r += this.far * 1.5 * this.side; }
      this.moves.sample(); l += this.moves.l; r += this.moves.r;
      const crash = wreck.sample(this.scrape), blow = Math.min(1, Math.abs(crash) * 2.2 + Math.max(Math.abs(this.moves.l), Math.abs(this.moves.r)) * 1.2);
      this.wreckPan *= 1 - dt / 1.5; l += crash * (1 - 0.6 * Math.max(0, this.wreckPan)); r += crash * (1 + 0.6 * Math.min(0, this.wreckPan));
      this.duck += (blow - this.duck) * (blow > this.duck ? dt / 0.006 : dt / 0.22);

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
      street.sample(mono + (l + r) * 0.1 + crash * 0.8);
      const echo = 0.42 * engine.voice.space, vol = this.volume * this.volume * 1.9;
      l = (mono + l + street.l * echo) * vol; r = (mono + r + street.r * echo) * vol;
      // too loud for a moment: turn everything down instead of clipping
      const top = Math.max(Math.abs(l), Math.abs(r)), need = top > 0.9 ? 0.9 / top : 1;
      this.squash = need < this.squash ? need : this.squash + (1 - this.squash) * 0.00014;
      left[i] = l * this.squash; right[i] = r * this.squash;
    }
  }
}
