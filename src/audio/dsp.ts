// All sound is made here, sample by sample. Plain code so it can be tested without a browser.

export const PARAMS = ['rpm', 'load', 'speed', 'squeal', 'scrape', 'voice', 'volume', 'boost', 'limiter', 'wet'] as const;
export type ParamName = (typeof PARAMS)[number];
export type SoundEvent = { type: 'pop' | 'whoosh' | 'hit' | 'horn' | 'glass' | 'shift' | 'blow'; amount: number; pan: number; tone: number; length: number };

const TAU = Math.PI * 2;

/** Two-pole filter giving low and band outputs. */
class Filter {
  low = 0; band = 0;
  run(x: number, f: number, q: number): void {
    // f = 2 sin(pi fc / sr), kept below 1 for stability
    this.low += f * this.band;
    const high = x - this.low - q * this.band;
    this.band += f * high;
  }
}

export class Synth {
  private sr: number;
  private fire = 0; private cylinder = 0;
  private rpm = 900; private load = 0; private speed = 0; private squeal = 0; private scrape = 0; private voice = 0; private volume = 0;
  private body = new Filter(); private bark = new Filter(); private tone = new Filter(); private tone2 = new Filter();
  private windL = new Filter(); private windR = new Filter(); private road = new Filter();
  private tyre = new Filter(); private metal = new Filter(); private air = new Filter(); private crack = new Filter();
  private sq1 = 0; private sq2 = 0; private wander = 0; private gust = 0;
  private pop = 0; private popPhase = 0;
  private whoosh = 0; private whooshLen = 1; private whooshAmt = 0; private whooshPan = 0;
  private horns = Array.from({ length: 3 }, () => ({ left: 0, total: 1, amount: 0, pan: 0, tone: 400, p1: 0, p2: 0 }));
  private hornNext = 0;
  private glass = 0; private ting = 0; private tingP = 0; private tingHz = 5000; private shard = new Filter();
  private crunch = 0; private crunchHold = 0; private bend = new Filter();
  private hit = 0; private hitPhase = 0;
  private seed = 1234567; private dc = 0; private dcIn = 0;
  private uneven8 = [1, 0.86, 1.06, 0.9, 1.1, 0.84, 0.97, 1.04];
  private uneven2 = [1, 0.78, 1.05, 0.82];

  constructor(sampleRate: number) { this.sr = sampleRate; }

  event(e: SoundEvent): void {
    if (e.type === 'pop') this.pop = Math.max(this.pop, e.amount);
    else if (e.type === 'horn') {
      const h = this.horns[this.hornNext];
      this.hornNext = (this.hornNext + 1) % this.horns.length;
      h.total = h.left = e.length; h.amount = e.amount; h.pan = e.pan; h.tone = e.tone;
    } else if (e.type === 'glass') this.glass = Math.max(this.glass, e.amount);
    else if (e.type === 'hit') { this.crunch = Math.max(this.crunch, e.amount * e.amount); this.hit = Math.max(this.hit, e.amount); this.hitPhase = 0; }
    else if (e.type === 'whoosh' && e.amount > this.whooshAmt * (this.whoosh > 0 ? this.whoosh / this.whooshLen : 0)) {
      this.whooshLen = this.whoosh = 0.34;
      this.whooshAmt = e.amount;
      this.whooshPan = e.pan;
    }
  }

  private noise(): number {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0;
    return this.seed / 2147483648;
  }

  /** p holds the target for each entry of PARAMS. */
  render(left: Float32Array, right: Float32Array, p: ArrayLike<number>): void {
    const n = left.length;
    const sr = this.sr;
    const slow = 1 - Math.exp(-1 / (sr * 0.012));
    const slower = 1 - Math.exp(-1 / (sr * 0.05));
    const fc = (hz: number): number => 2 * Math.sin((Math.PI * Math.min(hz, sr * 0.15)) / sr);
    for (let i = 0; i < n; i++) {
      this.rpm += (p[0] - this.rpm) * slow;
      this.load += (p[1] - this.load) * slow;
      this.speed += (p[2] - this.speed) * slower;
      this.squeal += (p[3] - this.squeal) * slower;
      this.scrape += (p[4] - this.scrape) * slow;
      this.voice += (p[5] - this.voice) * slower;
      this.volume += (p[6] - this.volume) * slower;
      const white = this.noise();
      const white2 = this.noise();
      const drift = this.voice;
      const rev = this.rpm / 8000;
      const load = this.load;

      // ---- engine. Grip car: eight cylinders. Drift car: buzzier, fewer and stronger pulses.
      const fires = 4 - 2 * drift;
      this.fire += (this.rpm / 60) * fires / sr;
      if (this.fire >= 1) { this.fire -= Math.floor(this.fire); this.cylinder = (this.cylinder + 1) & 7; }
      const amp = this.uneven8[this.cylinder] * (1 - drift) + this.uneven2[this.cylinder & 3] * drift;
      const ph = this.fire;
      const env = Math.exp(-ph * (4.6 - 2.2 * load));
      // whole-number sines meet at zero where one pulse ends and the next starts, so no clicks
      const pulse = (Math.sin(TAU * ph) + (0.55 + 0.25 * drift) * Math.sin(2 * TAU * ph) + (0.22 + 0.4 * load) * Math.sin(3 * TAU * ph)
        + (0.1 + 0.3 * load * (0.4 + drift)) * Math.sin(5 * TAU * ph)) * env * amp;
      const breath = white * env * (0.05 + 0.16 * load) * (0.4 + rev);
      const raw = pulse + breath;
      this.body.run(raw, fc(95 + 60 * rev), 0.5);
      this.bark.run(raw, fc((520 + 420 * drift) * (0.75 + 0.7 * rev)), 0.45);
      let eng = Math.tanh((this.body.band * 1.5 + this.bark.band * (0.55 + 0.75 * load) + raw * 0.35) * (1 + 1.5 * load + 0.8 * drift * rev));
      const bright = fc(420 + 2600 * rev * (0.35 + 0.65 * load) + 2300 * load * load);
      this.tone.run(eng, bright, 1.1);
      this.tone2.run(this.tone.low, bright, 1.2);
      eng = this.tone2.low * (0.2 + 0.34 * load + 0.2 * rev);

      // ---- pop on shifts and lift-off
      let extra = 0;
      if (this.pop > 0.002) {
        this.popPhase += 78 / sr;
        this.crack.run(white * this.pop, fc(1300), 0.8);
        extra += Math.tanh(this.crack.band * 1.6 + Math.sin(TAU * this.popPhase) * this.pop * 0.8) * 0.5;
        this.pop *= Math.exp(-1 / (sr * 0.028));
      }

      // ---- wind and road
      const sp = Math.min(1.3, this.speed / 90);
      this.gust += (white2 - this.gust) * 0.00025;
      const wind = sp * sp * 1.5 * (1 + this.gust * 12);
      const wf = fc(260 + 1500 * sp);
      this.windL.run(white, wf, 1.1);
      this.windR.run(white2, wf, 1.1);
      this.road.run(white, fc(70 + 90 * sp), 0.7);
      const rumble = this.road.low * Math.min(1, sp * 2) * 0.55;

      // ---- tires: two wandering tones plus rubbing noise
      let tires = 0;
      if (this.squeal > 0.003) {
        this.wander += (white * 60 - this.wander) * 0.004;
        const base = 640 + 260 * Math.min(1, this.squeal) + this.wander * 14;
        this.sq1 = (this.sq1 + base / sr) % 1;
        this.sq2 = (this.sq2 + (base * 1.337 + 9) / sr) % 1;
        this.tyre.run(white2, fc(1150), 0.5);
        const s = Math.sin(TAU * this.sq1 + 0.9 * Math.sin(TAU * this.sq2)) + 0.5 * Math.sin(TAU * this.sq2);
        tires = Math.tanh(s * 0.7 + this.tyre.band * 0.9) * this.squeal * 0.27;
      }

      // ---- passing cars, scrapes and hits
      let wl = 0, wr = 0;
      if (this.whoosh > 0) {
        const t = 1 - this.whoosh / this.whooshLen;
        const shape = Math.sin(Math.PI * Math.pow(t, 0.6)) ** 2;
        this.air.run(white, fc(1500 - 1000 * t), 0.7);
        const w = (this.air.band + this.air.low * 0.5) * shape * this.whooshAmt * 0.75;
        const pan = this.whooshPan * (1 - 0.4 * t);
        wl = w * (0.6 - 0.45 * pan);
        wr = w * (0.6 + 0.45 * pan);
        this.whoosh -= 1 / sr;
      }
      for (let k = 0; k < this.horns.length; k++) {
        const h = this.horns[k];
        if (h.left <= 0) continue;
        const gone = h.total - h.left;
        // two notes a third apart, quick attack, soft end
        h.p1 = (h.p1 + h.tone / sr) % 1;
        h.p2 = (h.p2 + (h.tone * 1.26) / sr) % 1;
        const v = Math.tanh(1.8 * (Math.sin(TAU * h.p1) + 0.45 * Math.sin(2 * TAU * h.p1) + Math.sin(TAU * h.p2) + 0.45 * Math.sin(2 * TAU * h.p2)))
          * h.amount * 0.2 * Math.min(1, gone / 0.012) * Math.min(1, h.left / 0.07);
        wl += v * (0.6 - 0.4 * h.pan);
        wr += v * (0.6 + 0.4 * h.pan);
        h.left -= 1 / sr;
      }
      if (this.scrape > 0.003) {
        this.metal.run(white, fc(2100 + this.gust * 6000), 0.25);
        extra += this.metal.band * this.scrape * 0.22;
      }
      if (this.hit > 0.003) {
        this.hitPhase += (62 + 60 * this.hit) / sr;
        extra += Math.tanh(Math.sin(TAU * this.hitPhase) * this.hit * 2 + white * this.hit * this.hit * 1.4) * 0.6;
        this.hit *= Math.exp(-1 / (sr * 0.09));
      }

      if (this.crunch > 0.003) {
        // folding metal: noise that jumps between levels, through a low ringing filter
        if (white2 > 0.994 - 0.02 * this.crunch) this.crunchHold = 0.3 + 0.7 * Math.abs(white);
        this.crunchHold *= Math.exp(-1 / (sr * 0.02));
        this.bend.run(white * this.crunchHold, fc(620 + 500 * this.crunch), 0.35);
        extra += Math.tanh(this.bend.band * 2.2) * this.crunch * 0.8;
        this.crunch *= Math.exp(-1 / (sr * 0.17));
      }
      if (this.glass > 0.003) {
        // a burst, then small pieces landing
        if (this.noise() > 0.9975) { this.ting = 0.4 + 0.6 * Math.abs(white); this.tingHz = 3200 + 4200 * Math.abs(white2); }
        this.ting *= Math.exp(-1 / (sr * 0.012));
        this.tingP = (this.tingP + this.tingHz / sr) % 1;
        this.shard.run(white, fc(5200), 0.6);
        extra += (this.shard.band * this.glass * 0.5 + Math.sin(TAU * this.tingP) * this.ting * 0.3) * Math.min(1, this.glass * 1.5);
        this.glass *= Math.exp(-1 / (sr * 0.2));
      }
      const mono = eng + extra + rumble + tires;
      const vol = this.volume * this.volume * 1.5;
      this.dc = mono - this.dcIn + 0.9985 * this.dc;
      this.dcIn = mono;
      left[i] = Math.tanh((this.dc + this.windL.low * wind + wl) * vol);
      right[i] = Math.tanh((this.dc + this.windR.low * wind + wr) * vol);
    }
  }
}
