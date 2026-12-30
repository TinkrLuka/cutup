// The 13B-REW of the RX-7, built from what the real engine does. Two rotors fire half a turn apart. Every burst
// opens the exhaust port suddenly, runs through its own pipe to the turbos, down a long exhaust and out of the
// tail, where part of it bounces back. No loop and no fixed wave: every burst has its own strength and moment.

const TAU = Math.PI * 2;
/** How the car is voiced. All 1 = as built; the sliders in "Sound of your car" change these. */
export interface Voice { exhaust: number; intake: number; turbo: number; blow: number; pops: number; rough: number; deep: number; bright: number; mech: number; space: number; duck: number; rasp: number }
export const PLAIN: Voice = { exhaust: 1, intake: 1, turbo: 1, blow: 1, pops: 1, rough: 1, deep: 1, bright: 1, mech: 1, space: 1, duck: 1, rasp: 1 };

export class Random {
  private s = 1234567;
  /** -1..1 */
  next(): number { this.s = (Math.imul(this.s, 1664525) + 1013904223) | 0; return this.s / 2147483648; }
  /** 0..1 */
  unit(): number { return this.next() * 0.5 + 0.5; }
  /** bell shaped, about -1..1 */
  bell(): number { return (this.next() + this.next() + this.next()) * 0.577; }
}

/** Two-pole filter: low and band. */
export class Filter {
  low = 0; band = 0;
  run(x: number, f: number, q: number): void { this.low += f * this.band; this.band += f * (x - this.low - q * this.band); }
}
/** filter tuning for a pitch, safe at any pitch */
export const tune = (hz: number, sr: number): number => 2 * Math.sin((Math.PI * Math.min(hz, sr * 0.14)) / sr);

/** A pipe: what goes in comes back later, weaker and duller. */
class Pipe {
  private line: Float32Array; private at = 0; private dull = 0; private long: number;
  constructor(most: number) { this.line = new Float32Array(most); this.long = most - 2; }
  run(x: number, delay: number, back: number, loss: number): number {
    const d = Math.min(this.long, Math.max(1, delay)), k = Math.floor(d), f = d - k, n = this.line.length;
    let a = this.at - k; if (a < 0) a += n; let b = a - 1; if (b < 0) b += n;
    this.dull += (this.line[a] * (1 - f) + this.line[b] * f - this.dull) * loss;
    const y = x + this.dull * back;
    this.line[this.at] = y; if (++this.at >= n) this.at = 0;
    return y;
  }
}

export class Engine {
  /** the turbos and the blow-off, kept apart from the exhaust because they sit at the front */
  front = 0;
  voice: Voice = { ...PLAIN };
  private sr: number; private rnd: Random;
  private turn = 0; private beat = 0; private nextAt = 0; private strength = 1;
  // per rotor: two decaying numbers whose difference is the pressure of the burst
  private rise = [0, 0]; private fall = [0, 0]; private rush = [0, 0];
  private short: Float32Array; private shortAt = 0;
  private exhaust: Pipe; private can: Pipe; private sheet = new Filter(); private bark = new Filter(); private edge = new Filter(); private edge2 = new Filter();
  private lp = 0; private slowP = 0; private breath = new Filter(); private honk = new Filter(); private hiss = new Filter();
  private whine = 0; private whine2 = 0; private spin = 0; private shake = 0; private air = new Filter(); private dump = new Filter();
  private vent = 0; private flutter = 0; private gears = 0; private fizz = 0; private unburnt = 0; private popLeft = 0; private popAmp = 0;
  private churn = 0; private churn2 = 0;
  private dc = 0; private dcIn = 0;

  constructor(sr: number, rnd: Random) { this.sr = sr; this.rnd = rnd; this.short = new Float32Array(256); this.exhaust = new Pipe(Math.ceil(sr * 0.03)); this.can = new Pipe(Math.ceil(sr * 0.008)); }

  /** 0 = healthy, 1 = barely running: bursts go missing and the rest are uneven */
  sick = 0; private miss = 0;
  /** pressure of the bursts right now */
  pulse = 0;

  /** shift or lift bang, 0..1 */
  bang(amount: number): void { this.unburnt = Math.max(this.unburnt, amount); }
  blow(amount: number): void { this.vent = Math.max(this.vent, amount); this.flutter = 0; }

  /** rpm, pedal 0..1, turbo pressure 0..1, limiter 0 or 1, road speed. Returns the tail pipe. */
  sample(rpm: number, load: number, boost: number, limiter: number, speed: number): number {
    const { sr, rnd, voice } = this, dt = 1 / sr, revs = Math.min(1.3, rpm / 8000), was = this.turn;
    this.turn += (rpm / 60) * dt;

    // ---- a burst: rotor 0 at a full turn, rotor 1 half a turn later, never exactly on time
    if (this.turn >= this.nextAt) {
      const late = (this.turn - this.nextAt) / Math.max(1e-6, this.turn - was) * dt;
      const b = this.beat = (this.beat + 1) % 6, rotor = b & 1;
      const calm = Math.min(1, load * 1.3 + revs * 0.7);
      // each rotor has three faces that seal a little differently: a pattern three turns long
      const face = FACES[b];
      // at idle and off the gas burnt gas stays in the chamber and many bursts are weak or missing: the "brap"
      const weak = rnd.unit() < (0.34 * (1 - calm) + 0.05 * (1 - load)) * voice.rough ? 0.35 + 0.3 * rnd.unit() : 1;
      // a hurt engine drops whole beats in clumps, then catches again
      if (this.sick > 0.01) { if (this.miss > 0) this.miss--; else if (rnd.unit() < 0.16 * this.sick) this.miss = 1 + Math.floor(3 * rnd.unit()); }
      const lame = this.sick > 0.01 ? (this.miss > 0 ? 0.12 : 1 - 0.3 * this.sick * rnd.unit()) : 1;
      if (this.miss === 1 && rnd.unit() < 0.35) { this.popLeft = 1; this.popAmp = 0.35 + 0.4 * rnd.unit(); }
      const cut = limiter > 0.5 && rnd.unit() < 0.985 ? 0.05 : 1;
      this.strength = (0.38 + 0.42 * load + 0.2 * boost * load + 0.1 * revs) * (1 + face * voice.rough) * (1 + (0.06 + 0.16 * (1 - calm)) * rnd.bell() * voice.rough) * weak * cut * lame;
      this.fall[rotor] += this.strength * Math.exp(-late / 0.0024); this.rise[rotor] += this.strength;
      this.rush[rotor] = this.strength;
      this.nextAt += 0.5 + (0.006 + 0.018 * (1 - calm)) * rnd.bell() * voice.rough;
      if (this.turn > 64) { this.turn -= 64; this.nextAt -= 64; }
      if (this.nextAt < this.turn) this.nextAt = this.turn + 0.3;
      // unburnt fuel lights up in the hot pipe
      if (cut < 1 && rnd.unit() < 0.05) { this.popLeft = 1; this.popAmp = 0.3 + 0.35 * rnd.unit(); }
      if (this.unburnt > 0.02) {
        if (rnd.unit() < 0.3 * this.unburnt * voice.pops) { this.popLeft = 1; this.popAmp = this.unburnt * (0.4 + 0.6 * rnd.unit()) * (0.75 + 0.95 * revs * revs); }
        this.unburnt *= 0.93 - 0.02 * (1 - revs);
      }
    }
    // opening is sharper with more pressure behind it; the emptying takes milliseconds, not degrees
    const open = 1 - dt / (0.0009 - 0.00035 * load), empty = 1 - dt / (0.0034 - 0.0016 * revs);
    let sum = 0, gas = 0;
    for (let r = 0; r < 2; r++) {
      this.rise[r] *= open; this.fall[r] *= empty; this.rush[r] *= empty;
      const p = this.fall[r] - this.rise[r]; gas += p;
      if (r === 0) { // the front rotor's pipe is a hand longer
        const i = this.shortAt; this.short[i] = p; sum += this.short[(i + 256 - Math.round(sr * 0.0004)) & 255] * 0.94; this.shortAt = (i + 1) & 255;
      } else sum += p;
    }
    this.pulse = gas;
    const white = rnd.next(), white2 = rnd.next();
    // gas tearing through the port and the turbine
    this.fizz += (white - this.fizz) * 0.45;
    sum += this.fizz * gas * (0.22 + 0.3 * load) * (0.6 + 0.6 * revs);
    if (this.popLeft > 0.001) { sum += (white * 0.8 + 1.1) * this.popLeft * this.popAmp * 2.1 * voice.pops; this.popLeft *= 1 - dt / 0.0021; }

    // ---- turbine, long pipe, silencer, tail
    this.slowP += (sum - this.slowP) * 0.0012; // only the changes travel on as sound
    const drive = 1.4 + 0.5 * load + 0.25 * boost;
    let x = (sum - this.slowP) * drive; x = x / (1 + Math.abs(x) * 0.42) + 0.12 * x * x / (1 + x * x); // strong waves steepen: harder edges when it works hard
    const hot = 0.92 + 0.14 * load; // hot gas carries sound faster
    // the gas in the pipe is never still, which smears the regular overtones that would buzz
    this.churn += (white2 - this.churn) * 0.012; this.churn2 += (this.churn - this.churn2) * 0.012;
    x = this.exhaust.run(x, ((sr * 0.0118 * voice.deep) / hot) * (1 + this.churn2 * (0.35 + 0.5 * load)), -0.42 + 0.24 * revs, 0.3);
    x = this.can.run(x, sr * 0.0023, 0.3, 0.5);
    this.lp += (x - this.lp) * Math.min(0.9, (TAU * 190) / sr);
    let tail = this.lp * 0.74 + (x - this.lp) * (0.52 + 0.1 * load) * voice.rasp; // an open pipe end throws out the high part better
    this.sheet.run(tail, tune(118 * (2 - voice.deep) + 120 * revs, sr), 0.5); this.bark.run(tail, tune(560 + 260 * revs, sr), 0.55);
    tail += this.sheet.band * 0.5 + this.bark.band * (0.2 + 0.24 * load) * voice.rasp;
    const top = tune((1350 + 1300 * revs + 2500 * load * (0.45 + 0.55 * revs)) * voice.bright, sr);
    this.edge.run(tail, top, 1.15); this.edge2.run(this.edge.low, top, 1.25);
    const out = this.edge2.low * (0.42 - 0.02 * load - 0.08 * revs) * voice.exhaust;

    // ---- the front: air being swallowed, turbos, gears
    let f = 0;
    const gulp = 0.5 - 0.5 * Math.cos(TAU * 2 * (this.turn % 1));
    this.breath.run(white2 * (0.35 + 0.65 * gulp), tune(620 + 900 * revs, sr), 0.6); this.honk.run(gas * 0.5 + this.breath.band * 0.4, tune(210 + 120 * revs, sr), 0.28);
    f += (this.breath.band * 0.055 + this.honk.band * 0.1) * load * (0.25 + revs) * voice.intake;
    // two wheels at up to 150,000 rpm: a thin whistle that swims a little, and hiss
    this.spin += ((0.18 + 0.82 * boost) * (0.55 + 0.45 * revs) - this.spin) * (dt / 0.12);
    this.shake += (white * 30 - this.shake) * 0.0009;
    const hz = 2300 + 6900 * this.spin; this.whine = (this.whine + (hz * (1 + this.shake * 0.012)) * dt) % 1; this.whine2 = (this.whine2 + (hz * 0.917 * (1 - this.shake * 0.01)) * dt) % 1;
    this.air.run(white, tune(hz * 0.8, sr), 0.22);
    const sp = this.spin * this.spin;
    f += (Math.sin(TAU * this.whine) * 0.008 + Math.sin(TAU * this.whine2) * 0.005 + this.air.band * 0.022) * sp * (0.35 + 0.65 * boost) * voice.turbo;
    if (this.vent > 0.004) { // pressure let go: a rush that falls in pitch, chopped as the wheel stalls
      this.flutter += dt; const chop = 0.62 + 0.38 * Math.sin(TAU * (26 - 22 * this.flutter) * this.flutter);
      this.dump.run(white, tune(900 + 3600 * this.vent, sr), 0.5);
      f += (this.dump.band + 0.35 * this.dump.low) * this.vent * Math.min(1, this.flutter / 0.012) * chop * 0.17 * voice.blow; this.vent *= 1 - dt / 0.13;
    }
    // straight-cut whisper of the gearbox and final drive, tied to road speed, louder when pulled either way
    this.gears = (this.gears + speed * 11.3 * dt) % 1; this.hiss.run(white2, tune(3100, sr), 0.4);
    f += (Math.sin(TAU * this.gears) * 0.006 * Math.min(1, speed / 25) * (0.3 + 0.7 * Math.abs(load - 0.3)) + this.hiss.band * 0.007 * revs) * voice.mech;
    this.front = f;
    this.dc = out - this.dcIn + 0.9988 * this.dc; this.dcIn = out;
    return this.dc;
  }
}
const FACES = [0.06, -0.055, -0.065, 0.045, 0.025, -0.005];
