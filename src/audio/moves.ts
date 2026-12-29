import { Filter, type Random, tune } from './engine.ts';

// Short actions: a lever, a gear, a door mirror hitting the road. Each is a handful of small blows with its own
// timing, and every blow is a bit of ringing plus a bit of noise. Nothing falls on the same moment twice.

const TAU = Math.PI * 2, MOST = 72;
export type Move = 'gear' | 'lever' | 'release' | 'start' | 'land' | 'part';

export class Moves {
  private sr: number; private rnd: Random; private next = 0; private live = 0;
  private wait = new Float32Array(MOST); private hz = new Float32Array(MOST); private phase = new Float32Array(MOST); private ring = new Float32Array(MOST); private ringFade = new Float32Array(MOST);
  private puff = new Float32Array(MOST); private puffFade = new Float32Array(MOST); private puffHz = new Float32Array(MOST); private pan = new Float32Array(MOST); private age = new Float32Array(MOST); private f = Array.from({ length: MOST }, () => new Filter());
  l = 0; r = 0;
  constructor(sr: number, rnd: Random) { this.sr = sr; this.rnd = rnd; }

  /** one blow: when, ringing (pitch, seconds, strength), noise (pitch, seconds, strength), side */
  private blow(at: number, hz: number, ring: number, a: number, noiseHz: number, noise: number, b: number, pan = 0): void {
    const i = this.next; this.next = (i + 1) % MOST; const w = 0.92 + 0.16 * this.rnd.unit(), g = 0.8 + 0.4 * this.rnd.unit();
    this.wait[i] = Math.max(0, at); this.age[i] = 0; this.hz[i] = hz * w; this.phase[i] = 0; this.ring[i] = a * g; this.ringFade[i] = 1 - 1 / (this.sr * ring); this.puff[i] = b * g; this.puffFade[i] = 1 - 1 / (this.sr * noise);
    this.puffHz[i] = tune(noiseHz * w, this.sr); this.pan[i] = pan; this.f[i].low = this.f[i].band = 0; this.live = Math.max(this.live, at + 8 * Math.max(ring, noise));
  }

  /** `tone` for a part: 0 = small plastic, 1 = a whole bumper or door */
  play(what: Move, amount: number, pan = 0, tone = 0.5): void {
    tone = Math.min(1, Math.max(0, tone)); const a = Math.min(1.2, amount), u = (lo: number, hi: number): number => lo + (hi - lo) * this.rnd.unit();
    if (what === 'gear') { // the lever leaves one slot, falls into the next, and the gears take up the slack
      this.blow(0, 2300, 0.004, 0.05 * a, 3100, 0.004, 0.16 * a); this.blow(u(0.045, 0.06), 1450, 0.006, 0.07 * a, 2300, 0.006, 0.2 * a); this.blow(u(0.07, 0.09), 96, 0.03, 0.2 * a, 420, 0.014, 0.16 * a);
    } else if (what === 'lever') { // handbrake pulled over its teeth, then the cable goes tight
      for (let k = 0, t = 0; k < 6; k++, t += u(0.018, 0.027)) this.blow(t, 3300 + 90 * k, 0.003, 0.05 * a, 4300, 0.003, (0.13 + 0.02 * k) * a);
      this.blow(0.15, 210, 0.02, 0.1 * a, 900, 0.018, 0.12 * a);
    } else if (what === 'release') { this.blow(0, 2700, 0.004, 0.05 * a, 3600, 0.004, 0.14 * a); this.blow(u(0.05, 0.07), 340, 0.012, 0.09 * a, 1100, 0.012, 0.16 * a); }
    else if (what === 'start') { // solenoid, then the starter dragging the engine round
      this.blow(0, 900, 0.008, 0.12 * a, 2100, 0.008, 0.22 * a);
      for (let k = 0, t = 0.04; k < 11; k++, t += 0.058 - 0.0012 * k) { this.blow(t, 285 + 9 * k, 0.03, 0.075 * a, 1500, 0.024, 0.15 * a); this.blow(t + 0.02, 122, 0.02, 0.1 * a, 520, 0.02, 0.14 * a); }
    } else if (what === 'land') { // tires slap, springs hit the stops, everything loose in the car jumps
      for (const p of [-0.4, 0.4]) { const t = u(0, 0.03); this.blow(t, 52, 0.075, 0.55 * a, 260, 0.03, 0.7 * a, p); this.blow(t + 0.004, 160, 0.02, 0.2 * a, 1300, 0.012, 0.4 * a, p); }
      this.blow(u(0.1, 0.13), 68, 0.05, 0.25 * a, 330, 0.03, 0.25 * a);
      for (let k = 0; k < 11; k++) this.blow(u(0.02, 0.34), u(500, 2600), 0.012, 0.045 * a, u(1500, 4200), 0.008, 0.16 * a * this.rnd.unit(), u(-0.7, 0.7));
    } else { // breaks off with a crack, flies, comes down, bounces shorter and shorter, slides to a stop
      const deep = 1 - 0.62 * tone;
      for (let k = 0; k < 3; k++) this.blow(u(0, 0.03), 1900 * deep, 0.006, 0.08 * a, 3300, 0.006, 0.42 * a, pan);
      let t = u(0.26, 0.42), gap = u(0.2, 0.27), hard = 1;
      for (let k = 0; k < 6; k++, t += gap, gap *= u(0.58, 0.74), hard *= 0.66) {
        this.blow(t, 620 * deep, 0.03 + 0.02 * tone, 0.17 * a * hard, 1500 * deep + 500, 0.014, 0.6 * a * hard, pan); this.blow(t + 0.003, 1540 * deep, 0.016, 0.1 * a * hard, 3600, 0.007, 0.3 * a * hard, pan);
      }
      for (let k = 0; k < 24; k++) { const w = this.rnd.unit(); this.blow(t - 0.1 + w * (0.35 + 0.4 * tone), u(900, 2300) * deep, 0.008, 0.03 * a * (1 - w), 2500, 0.014, 0.26 * a * (1 - w), pan); }
    }
  }

  sample(): void {
    this.l = this.r = 0;
    if (this.live <= 0) return;
    const dt = 1 / this.sr; this.live -= dt;
    for (let i = 0; i < MOST; i++) {
      if (this.wait[i] > 0) { this.wait[i] -= dt; continue; }
      if (this.ring[i] < 1e-4 && this.puff[i] < 1e-4) continue;
      this.age[i] += dt; const soft = Math.min(1, this.age[i] / 0.0006); this.phase[i] = (this.phase[i] + this.hz[i] * dt) % 1; this.f[i].run(this.rnd.next() * this.puff[i], this.puffHz[i], 0.7);
      const s = (Math.sin(TAU * this.phase[i]) * this.ring[i] + this.f[i].band) * soft;
      this.ring[i] *= this.ringFade[i]; this.puff[i] *= this.puffFade[i];
      this.l += s * (1 - 0.7 * Math.max(0, this.pan[i])); this.r += s * (1 + 0.7 * Math.min(0, this.pan[i]));
    }
  }
}

/** Nitrous: a valve snaps open, gas tears out of a cold nozzle, the exhaust burns harder, then the line empties. */
export class Nitro {
  private sr: number; private rnd: Random; private on = 0; private was = 0; private since = 0; private snap = 0; private purge = 0; private swell = 0;
  private hiss = new Filter(); private jet = new Filter(); private flame = new Filter(); private rush = new Filter();
  constructor(sr: number, rnd: Random) { this.sr = sr; this.rnd = rnd; }
  /** `pulse`: pressure of the exhaust bursts right now, so the flame beats with the engine */
  sample(want: number, pulse: number): number {
    if (want > 0.05 && this.was <= 0.05) { this.snap = 1; this.since = 0; }
    if (want <= 0.05 && this.was > 0.05) { this.snap = 0.6; this.purge = Math.max(0.35, this.on); }
    this.was = want; const { sr, rnd } = this, dt = 1 / sr;
    this.on += (want - this.on) * (want > this.on ? dt / 0.035 : dt / 0.06);
    if (this.on < 0.002 && this.purge < 0.003 && this.snap < 0.003) return 0;
    this.since += dt; const w = rnd.next(), w2 = rnd.next(), up = 1 - Math.exp(-this.since / 0.9); this.swell += (w - this.swell) * 0.0007;
    this.hiss.run(w, tune(5200 + 1300 * up, sr), 0.75); this.jet.run(w2, tune(1250 + 1150 * up, sr), 0.42); this.flame.run(w * (0.25 + 1.5 * Math.min(1.2, pulse)), tune(250 + 80 * up, sr), 0.5);
    let s = (this.hiss.band * 0.05 + this.jet.band * 0.062 + this.flame.band * 0.24) * this.on * (1 + this.swell * 8) * (1 + 0.7 * Math.exp(-this.since / 0.12));
    if (this.purge > 0.003) { this.rush.run(w2, tune(1500 + 5200 * this.purge, sr), 0.6); s += this.rush.band * this.purge * 0.1; this.purge *= 1 - dt / 0.17; }
    if (this.snap > 0.003) { s += w * this.snap * 0.16; this.snap *= 1 - dt / 0.004; }
    return s;
  }
}

/** The brakes rubbing, and what a beaten-up engine does: ticks, and lets steam out. */
export class Wear {
  private sr: number; private rnd: Random; private spin = 0; private rub = new Filter(); private sing = 0; private steam = new Filter(); private gust = 0; private tick = 0; private turn = 0; private tickHz = 0;
  constructor(sr: number, rnd: Random) { this.sr = sr; this.rnd = rnd; }
  sample(pads: number, speed: number, hurt: number, rpm: number): number {
    const { sr, rnd } = this, dt = 1 / sr; let s = 0;
    if (pads > 0.01) { // discs are never quite flat, so the rub comes and goes once a turn
      const w = rnd.next(); this.spin = (this.spin + (speed / 2) * dt) % 1; const v = Math.min(1, speed / 25), once = 0.7 + 0.3 * Math.sin(TAU * this.spin);
      this.rub.run(w, tune(480 + 700 * v, sr), 0.7); s += this.rub.band * pads * once * (0.25 + 0.75 * v) * Math.min(1, speed) * 0.07;
      const crawl = Math.max(0, 1 - Math.abs(speed - 2.6) / 2.2); // the last metres before a stop
      if (crawl > 0) { this.sing = (this.sing + (1950 + 60 * this.spin) * dt) % 1; s += (Math.sin(TAU * this.sing) + 0.4 * Math.sin(2 * TAU * this.sing)) * crawl * pads * once * 0.007; }
    }
    const bad = Math.min(1, Math.max(0, (hurt - 0.35) / 0.55));
    if (bad > 0.01) {
      const w = rnd.next(); this.gust += (w - this.gust) * 0.0004; this.steam.run(w, tune(3600, sr), 0.6); s += this.steam.band * bad * bad * 0.03 * Math.max(0.2, 1 + this.gust * 26);
      this.turn += (rpm / 60) * dt; if (this.turn >= 1) { this.turn = 0; if (rnd.unit() < 0.8) { this.tick = (0.5 + 0.5 * rnd.unit()) * bad; this.tickHz = 1150 + 250 * rnd.unit(); } }
      if (this.tick > 0.003) { this.rub.run(w * this.tick, tune(this.tickHz, sr), 0.25); s += this.rub.band * 0.14; this.tick *= 1 - dt / 0.004; }
    }
    return s;
  }
}
