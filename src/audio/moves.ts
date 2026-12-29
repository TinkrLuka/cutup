import { Filter, type Random, tune } from './engine.ts';
import { Grit } from './grit.ts';

// Short actions: a lever, a gear, a bumper bouncing down the road. Each is a handful of dry blows with its own timing.
// Nothing falls on the same moment twice.

const TAU = Math.PI * 2;
export type Move = 'gear' | 'lever' | 'release' | 'start' | 'land' | 'part';

export class Moves {
  private rnd: Random; private grit: Grit; private start: Starter; private drag = 0; private dragLong = 0.2; private dragPan = 0; private wait = 0; private dragHz = 900; private dragRough = 1; private f = new Filter(); private sr: number;
  l = 0; r = 0;
  constructor(sr: number, rnd: Random) { this.sr = sr; this.rnd = rnd; this.grit = new Grit(sr, rnd); this.start = new Starter(sr, rnd); }

  /** `tone` for a part: 0 = small plastic, 1 = a whole bumper or door */
  play(what: Move, amount: number, pan = 0, tone = 0.5): void {
    tone = Math.min(1, Math.max(0, tone)); const a = Math.min(1.2, amount), g = this.grit, u = (lo: number, hi: number): number => lo + (hi - lo) * this.rnd.unit();
    if (what === 'gear') { // clutch down, lever out, through the gate and home, then the whole driveline takes the load
      g.add(0, 260, 0.9, 0.012, 0.16 * a, 0, 0.8, 0.002); g.add(0.012, u(1500, 1900), 0.6, 0.0035, 0.26 * a); g.add(u(0.014, 0.018), 700, 0.7, 0.006, 0.2 * a);
      const t = u(0.075, 0.095); g.add(t, u(2100, 2700), 0.6, 0.003, 0.34 * a); g.add(t + 0.002, u(560, 680), 0.5, 0.01, 0.42 * a, 0, 0.4); g.add(t + 0.006, 190, 0.7, 0.02, 0.36 * a, 0, 0.9, 0.001);
      g.add(t + u(0.045, 0.06), 88, 0.8, 0.035, 0.5 * a, 0, 1, 0.003); g.add(t + 0.055, 420, 0.9, 0.012, 0.13 * a);
    } else if (what === 'lever') { // the pawl jumping over its teeth, quicker and tighter, the shoes biting at the end
      let t = 0; for (let k = 0; k < 7; k++) { const h = 0.7 + 0.05 * k; g.add(t, u(2900, 3500), 0.5, 0.0018, 0.32 * a * h); g.add(t + 0.0008, u(1050, 1300), 0.5, 0.004, 0.24 * a * h); g.add(t + 0.001, 330, 0.8, 0.008, 0.13 * a * h, 0, 0.5); t += u(0.024, 0.034) - 0.0012 * k; }
      g.add(t + 0.01, 240, 0.8, 0.022, 0.34 * a, 0, 0.8, 0.003); for (let k = 0; k < 5; k++) g.add(t + u(0, 0.09), u(700, 1200), 0.6, 0.004, 0.06 * a);
    } else if (what === 'release') { g.add(0, u(2300, 2800), 0.6, 0.002, 0.26 * a); g.add(0.001, 900, 0.7, 0.004, 0.16 * a); const t = u(0.07, 0.1); g.add(t, 480, 0.6, 0.012, 0.36 * a, 0, 0.6); g.add(t + 0.002, 170, 0.8, 0.022, 0.34 * a, 0, 0.9, 0.001); g.add(t + u(0.03, 0.04), 620, 0.7, 0.007, 0.12 * a); }
    else if (what === 'start') this.start.play(a);
    else if (what === 'land') { // four tires slap, the springs run out of travel, then the car shakes itself out
      for (const [p, t] of [[-0.35, 0], [0.35, u(0.012, 0.03)], [0.1, u(0.045, 0.075)]] as const) { const h = a * (t < 0.04 ? 1 : 0.65); g.add(t, 82, 0.9, 0.05, 0.75 * h, p, 1.2, 0.002); g.add(t, 330, 0.9, 0.022, 0.6 * h, p, 0.7); g.add(t + 0.001, 1250, 1.2, 0.012, 0.36 * h, p); }
      g.add(u(0.03, 0.04), 190, 0.6, 0.03, 0.62 * a, 0, 0.6, 0.001); g.add(u(0.05, 0.06), 760, 0.6, 0.009, 0.4 * a); // bump stops, skid of the underside
      for (let k = 0; k < 22; k++) { const w = this.rnd.unit(); g.add(0.03 + 0.36 * w * w, u(420, 2600), 0.7, u(0.002, 0.007), 0.2 * a * (1 - 0.8 * w) * this.rnd.unit(), u(-0.6, 0.6), 0.2); }
      g.add(u(0.2, 0.24), 95, 0.8, 0.05, 0.28 * a, 0, 1, 0.006); // settles back on its springs
    } else { // clips snap, it flies, then corner after corner of a light hollow thing claps on the road and it slides to a stop
      const deep = 1.35 - 0.75 * tone; for (let k = 0; k < 5; k++) g.add(u(0, 0.045), u(1500, 3200), 0.8, u(0.0015, 0.004), 0.34 * a * u(0.5, 1), pan);
      let t = u(0.22, 0.36), hard = 1; const n = 4 + Math.round(3 * this.rnd.unit());
      for (let k = 0; k < n; k++) {
        for (let c = 0, s = t; c < 2 + (k & 1); c++, s += u(0.012, 0.05)) { const h = a * hard * (c ? u(0.35, 0.8) : 1), hz = u(430, 820) * deep; g.add(s, hz, 0.6, 0.006 + 0.008 * tone, 0.5 * h, pan, 0.4); g.add(s, hz * u(2.6, 3.6), 0.9, 0.0035, 0.34 * h, pan); if (tone > 0.5) g.add(s, 150, 0.9, 0.018, 0.3 * h, pan, 0.8); }
        t += u(0.08, 0.26) * (0.45 + 0.55 * hard); hard *= u(0.62, 0.86);
      }
      this.drag = 0.2 * a * (0.5 + 0.5 * tone); this.wait = u(0.4, 0.55); this.dragLong = 0.2 + 0.22 * tone; this.dragPan = pan; this.dragHz = 1250 * deep;
    }
  }

  sample(): void {
    this.grit.sample(); this.l = this.grit.l; this.r = this.grit.r; const s = this.start.sample(); this.l += s; this.r += s;
    if (this.drag > 0.002) { // sliding on the road between and after the bounces
      const dt = 1 / this.sr; if (this.wait > 0) { this.wait -= dt; return; }
      if (this.rnd.unit() < 60 * dt) this.dragRough = this.rnd.unit() ** 2 * 1.6; this.f.run(this.rnd.next() * this.drag * (0.15 + this.dragRough), tune(this.dragHz, this.sr), 0.8); this.drag *= 1 - dt / this.dragLong;
      this.l += this.f.band * (1 - 0.7 * Math.max(0, this.dragPan)); this.r += this.f.band * (1 + 0.7 * Math.min(0, this.dragPan));
    }
  }
}

/** The starter motor: the solenoid, then the engine dragged round. */
class Starter {
  private sr: number; private rnd: Random; private next = 0; private live = 0;
  private wait = new Float32Array(24); private hz = new Float32Array(24); private phase = new Float32Array(24); private ring = new Float32Array(24); private ringFade = new Float32Array(24); private puff = new Float32Array(24); private puffFade = new Float32Array(24); private puffHz = new Float32Array(24); private age = new Float32Array(24); private f = Array.from({ length: 24 }, () => new Filter());
  constructor(sr: number, rnd: Random) { this.sr = sr; this.rnd = rnd; }
  private blow(at: number, hz: number, ring: number, a: number, noiseHz: number, noise: number, b: number): void {
    const i = this.next; this.next = (i + 1) % 24; const w = 0.92 + 0.16 * this.rnd.unit(), g = 0.8 + 0.4 * this.rnd.unit();
    this.wait[i] = at; this.age[i] = 0; this.hz[i] = hz * w; this.phase[i] = 0; this.ring[i] = a * g; this.ringFade[i] = 1 - 1 / (this.sr * ring); this.puff[i] = b * g; this.puffFade[i] = 1 - 1 / (this.sr * noise); this.puffHz[i] = tune(noiseHz * w, this.sr); this.f[i].low = this.f[i].band = 0; this.live = Math.max(this.live, at + 8 * Math.max(ring, noise));
  }
  play(a: number): void {
    this.blow(0, 900, 0.008, 0.12 * a, 2100, 0.008, 0.22 * a);
    for (let k = 0, t = 0.04; k < 11; k++, t += 0.058 - 0.0012 * k) { this.blow(t, 285 + 9 * k, 0.03, 0.075 * a, 1500, 0.024, 0.15 * a); this.blow(t + 0.02, 122, 0.02, 0.1 * a, 520, 0.02, 0.14 * a); }
  }
  sample(): number {
    if (this.live <= 0) return 0; const dt = 1 / this.sr; this.live -= dt; let s = 0;
    for (let i = 0; i < 24; i++) {
      if (this.wait[i] > 0) { this.wait[i] -= dt; continue; } if (this.ring[i] < 1e-4 && this.puff[i] < 1e-4) continue;
      this.age[i] += dt; this.phase[i] = (this.phase[i] + this.hz[i] * dt) % 1; this.f[i].run(this.rnd.next() * this.puff[i], this.puffHz[i], 0.7);
      s += (Math.sin(TAU * this.phase[i]) * this.ring[i] + this.f[i].band) * Math.min(1, this.age[i] / 0.0006); this.ring[i] *= this.ringFade[i]; this.puff[i] *= this.puffFade[i];
    }
    return s;
  }
}

/**
 * Nitrous: a valve clacks open, the gas rushes out, the engine digs in, and the line sighs when it shuts. The rush is the
 * same kind of air as the turbo blow-off, held open.
 * kind 0: rush and engine, like sitting in the car. 1: a jet that climbs. 2: a short burst of gas, then almost only engine.
 */
export class Nitro {
  private sr: number; private rnd: Random; private on = 0; private was = 0; private since = 0; private open = 0; private sigh = 0; private flow = 1; private flowTo = 1; private wait = 0;
  private gas = new Filter(); private air = new Filter(); private jet = new Filter(); private jet2 = new Filter(); private low = new Filter(); private out = new Filter(); private grit: Grit; kind = 0;
  constructor(sr: number, rnd: Random) { this.sr = sr; this.rnd = rnd; this.grit = new Grit(sr, rnd); }
  /** `pulse`: pressure of the exhaust bursts right now, so the roar beats with the engine */
  sample(want: number, pulse: number): number {
    const { sr, rnd, grit, kind } = this, dt = 1 / sr;
    if (want > 0.05 && this.was <= 0.05) { this.open = 1; this.since = 0; grit.add(0, 1700, 0.6, 0.0025, 0.2); grit.add(0.001, 420, 0.7, 0.01, 0.26, 0, 0.7); }
    if (want <= 0.05 && this.was > 0.05) { this.sigh = Math.max(0.35, this.on); this.since = 0; grit.add(0, 1400, 0.6, 0.0025, 0.14); grit.add(0.001, 380, 0.7, 0.009, 0.18, 0, 0.7); }
    this.was = want; this.on += (want - this.on) * (want > this.on ? dt / 0.045 : dt / 0.06); grit.sample(); let s = grit.l;
    if (this.on < 0.002 && this.sigh < 0.003) return s;
    this.since += dt; this.wait -= dt; if (this.wait <= 0) { this.wait = 0.02 + 0.07 * rnd.unit(); this.flowTo = 0.75 + 0.5 * rnd.unit(); } this.flow += (this.flowTo - this.flow) * 0.0015;
    const w = rnd.next(), w2 = rnd.next(), up = 1 - Math.exp(-this.since / 1.1), beat = 0.4 + 0.9 * Math.min(1.3, pulse);
    this.open *= 1 - dt / (kind === 2 ? 0.2 : 0.3); const rush = kind === 1 ? 0.22 + 0.6 * this.open : kind === 2 ? 0.03 + this.open : 0.34 + 0.75 * this.open;
    // the rush: bright only for a moment, and rounded off above 3 kHz so it never bites
    this.gas.run(w, tune(1150 + 1500 * this.open, sr), 0.8); this.air.run(this.gas.band + 0.35 * this.gas.low, tune(3000, sr), 1.3); s += this.air.low * rush * 0.24 * this.on * this.flow;
    this.low.run(w2 * beat, tune(170, sr), 0.7); s += this.low.band * (kind === 2 ? 0.7 : 0.95) * this.on * this.flow;
    if (kind === 1) { const hz = 380 + 620 * up; this.jet.run(w2, tune(hz, sr), 0.22); this.jet2.run(w, tune(hz * 1.9, sr), 0.3); s += (this.jet.band * 0.13 + this.jet2.band * 0.05) * this.on * this.flow; }
    if (this.sigh > 0.003) { const chop = 0.72 + 0.28 * Math.sin(TAU * (24 - 20 * this.since) * this.since); this.out.run(w, tune(700 + 2100 * this.sigh, sr), 0.6); s += (this.out.band + 0.35 * this.out.low) * this.sigh * chop * 0.13; this.sigh *= 1 - dt / 0.15; }
    return s;
  }
}

/** The brakes rubbing, and what a beaten-up engine does: knocks, a loose shield buzzing along, a slipping belt, steam. */
export class Wear {
  private sr: number; private rnd: Random; private spin = 0; private rub = new Filter(); private sing = 0; private steam = new Filter(); private gust = 0; private turn = 0; private half = 0; private grit: Grit;
  private belt = 0; private beltOn = 0; private beltTo = 0; private beltF = new Filter(); private leak = new Filter(); private shield = 0;
  constructor(sr: number, rnd: Random) { this.sr = sr; this.rnd = rnd; this.grit = new Grit(sr, rnd); }
  /** `pulse`: pressure of the exhaust bursts, for the leaking pipe */
  sample(pads: number, speed: number, hurt: number, rpm: number, pulse: number): number {
    const { sr, rnd, grit } = this, dt = 1 / sr; let s = 0;
    if (pads > 0.01) { // discs are never quite flat, so the rub comes and goes once a turn
      const w = rnd.next(); this.spin = (this.spin + (speed / 2) * dt) % 1; const v = Math.min(1, speed / 25), once = 0.7 + 0.3 * Math.sin(TAU * this.spin);
      this.rub.run(w, tune(480 + 700 * v, sr), 0.7); s += this.rub.band * pads * once * (0.25 + 0.75 * v) * Math.min(1, speed) * 0.07;
      const crawl = Math.max(0, 1 - Math.abs(speed - 2.6) / 2.2); // the last metres before a stop
      if (crawl > 0) { this.sing = (this.sing + (1950 + 60 * this.spin) * dt) % 1; s += (Math.sin(TAU * this.sing) + 0.4 * Math.sin(2 * TAU * this.sing)) * crawl * pads * once * 0.007; }
    }
    const bad = Math.min(1, Math.max(0, (hurt - 0.35) / 0.55));
    if (bad > 0.01) {
      const w = rnd.next(), alive = Math.min(1, rpm / 500);
      this.turn += (rpm / 60) * dt;
      if (this.turn >= 0.5) { // a worn bearing knocks once a turn, hard then soft; the bent heat shield answers
        this.turn -= 0.5; this.half ^= 1; const k = bad * alive * (this.half ? 0.55 + 0.45 * rnd.unit() : 0.3 * rnd.unit());
        grit.add(0.002 * rnd.unit(), 620 + 160 * rnd.unit(), 0.45, 0.005, 0.2 * k, 0, 0.5); grit.add(0.001, 240, 0.7, 0.01, 0.17 * k, 0, 0.6); this.shield = Math.max(this.shield, bad * (0.3 + 0.7 * rnd.unit()));
      }
      if (this.shield > 0.03) { if (rnd.unit() < 420 * this.shield * dt) grit.add(0, 1300 + 1700 * rnd.unit(), 0.7, 0.0012, 0.05 * this.shield * bad); this.shield *= 1 - dt / 0.035; }
      this.leak.run(w * Math.min(1.2, pulse), tune(950, sr), 0.8); s += this.leak.band * bad * 0.13 * alive; // exhaust leaking out before the silencer
      if (rnd.unit() < 1.4 * dt) this.beltTo = rnd.unit() < 0.45 ? bad : 0; this.beltOn += (this.beltTo - this.beltOn) * 0.0002; // the belt slips now and then
      if (this.beltOn > 0.02) { this.belt = (this.belt + (820 + 0.12 * rpm + 40 * this.half) * dt) % 1; this.beltF.run(this.belt - 0.5 + w * 0.5, tune(1500, sr), 0.6); s += this.beltF.band * this.beltOn * 0.014 * alive; }
      this.gust += (w - this.gust) * 0.0004; this.steam.run(w, tune(2300, sr), 0.9); s += this.steam.band * bad * bad * 0.022 * Math.max(0.15, 1 + this.gust * 26);
    }
    grit.sample(); return s + grit.l;
  }
}
