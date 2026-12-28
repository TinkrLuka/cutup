import { Rng } from './rng.ts';
import { type Car, HALF_BODY, HALF_LENGTH, STEP } from './car.ts';
import { HALF_WIDTH, LANES, LANE_WIDTH, laneCentre, type Road, type RoadPoint } from './road.ts';

export const MAX_TRAFFIC = 40;
const AHEAD = 900;
const BEHIND = 220;
/** At most this many of the five lanes may be filled side by side. */
const MAX_ABREAST = 3;
const ABREAST_GAP = 26;

/** Driver types. Each has its own speed, patience, following distance and reactions. */
export const COMMUTER = 0, TRUCK = 1, SPEEDER = 2, NERVOUS = 3, DISTRACTED = 4;
interface Style {
  share: number; slow: number; fast: number;
  /** seconds kept to the car ahead */ gap: number;
  accel: number;
  /** chance per look to change lanes without needing to */ restless: number;
  moveTime: number; signal: number;
  /** metres of wandering inside the lane */ wander: number;
}
const STYLES: Style[] = [
  { share: 0.44, slow: 26, fast: 33, gap: 1.15, accel: 1.6, restless: 0.09, moveTime: 2.6, signal: 1.1, wander: 0.12 },
  { share: 0.14, slow: 22.5, fast: 25.5, gap: 1.6, accel: 0.8, restless: 0.02, moveTime: 3.7, signal: 1.8, wander: 0.1 },
  { share: 0.15, slow: 37, fast: 43, gap: 0.75, accel: 3.2, restless: 0.3, moveTime: 1.75, signal: 0.8, wander: 0.07 },
  { share: 0.13, slow: 23.5, fast: 28, gap: 1.7, accel: 1.2, restless: 0.03, moveTime: 3.2, signal: 1.7, wander: 0.16 },
  { share: 0.14, slow: 26, fast: 32, gap: 1.05, accel: 1.4, restless: 0.12, moveTime: 2.8, signal: 1.1, wander: 0.42 },
];
/** Where broken cars park, clear of the lanes. */
const PARK = (LANES * LANE_WIDTH) / 2 + 1.3;

export interface Honk { side: number; loud: number; tone: number; length: number }

export interface PassEvent {
  /** -1 left, 1 right */
  side: number;
  /** metres between the two bodies */
  gap: number;
  closing: number;
  near: boolean;
}

/** Pooled traffic. All state lives in flat arrays; nothing is created while driving. */
export class Traffic {
  readonly s = new Float64Array(MAX_TRAFFIC);
  readonly d = new Float64Array(MAX_TRAFFIC);
  readonly yaw = new Float64Array(MAX_TRAFFIC); // relative to the road
  readonly ps = new Float64Array(MAX_TRAFFIC);
  readonly pd = new Float64Array(MAX_TRAFFIC);
  readonly pyaw = new Float64Array(MAX_TRAFFIC);
  readonly speed = new Float64Array(MAX_TRAFFIC);
  readonly cruise = new Float64Array(MAX_TRAFFIC);
  readonly lane = new Int8Array(MAX_TRAFFIC);
  readonly goal = new Int8Array(MAX_TRAFFIC);
  /** -1 / 0 / 1: which blinker is on */
  readonly signal = new Int8Array(MAX_TRAFFIC);
  readonly braking = new Uint8Array(MAX_TRAFFIC);
  readonly halfLen = new Float64Array(MAX_TRAFFIC);
  readonly halfWid = new Float64Array(MAX_TRAFFIC);
  readonly height = new Float64Array(MAX_TRAFFIC);
  readonly shade = new Float64Array(MAX_TRAFFIC);
  readonly live = new Uint8Array(MAX_TRAFFIC);
  readonly kind = new Uint8Array(MAX_TRAFFIC);
  /** 0 fine, 1 broken and limping to the shoulder, 2 parked there */
  readonly wreck = new Uint8Array(MAX_TRAFFIC);
  /** body lean from braking and steering, for drawing */
  readonly dive = new Float64Array(MAX_TRAFFIC);
  readonly lean = new Float64Array(MAX_TRAFFIC);
  /** seconds a forgotten blinker keeps going, and its side */
  private stale = new Float64Array(MAX_TRAFFIC);
  private staleSide = new Int8Array(MAX_TRAFFIC);
  private phase = new Float64Array(MAX_TRAFFIC);
  /** pushed sideways inside the lane, away from a scare */
  private dodge = new Float64Array(MAX_TRAFFIC);
  private scare = new Float64Array(MAX_TRAFFIC); // seconds of startled braking left
  private slip = new Float64Array(MAX_TRAFFIC); // seconds left of a needless brake tap
  private riled = new Float64Array(MAX_TRAFFIC); // seconds a speeder keeps racing the player
  private crowded = new Float64Array(MAX_TRAFFIC); // how long the player has sat on the bumper
  private quiet = new Float64Array(MAX_TRAFFIC); // seconds until this driver may honk again

  /** crash state */
  readonly knocked = new Float64Array(MAX_TRAFFIC);
  private vd = new Float64Array(MAX_TRAFFIC);
  private spin = new Float64Array(MAX_TRAFFIC);

  private timer = new Float64Array(MAX_TRAFFIC);
  private moveT = new Float64Array(MAX_TRAFFIC);
  private fromD = new Float64Array(MAX_TRAFFIC);
  private side = new Int8Array(MAX_TRAFFIC); // was the car ahead (1) or behind (-1) last step
  private told = new Uint8Array(MAX_TRAFFIC);
  private touched = new Uint8Array(MAX_TRAFFIC);

  /** events of this step, reused */
  readonly passes: PassEvent[] = [];
  passCount = 0;
  readonly honks: Honk[] = [];
  honkCount = 0;
  private hush = 0;
  private clock = 0;
  private wreckS = -1e9;
  nearMisses = 0;
  crashes = 0;
  enabled = false;
  /** 0..1, share of the 40-car pool in use */
  density = 0.65;

  private rng: Rng;
  private tick = 0;
  private pt: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 };
  private hit = { depth: 0, nx: 0, nz: 0, px: 0, pz: 0 };

  constructor(seed = 11) {
    this.rng = new Rng(seed);
    for (let i = 0; i < 8; i++) this.passes.push({ side: 1, gap: 0, closing: 0, near: false });
    for (let i = 0; i < 4; i++) this.honks.push({ side: 0, loud: 0, tone: 0, length: 0 });
  }

  /** which blinker to draw: a real signal or one the driver forgot */
  lamp(i: number): number { return this.signal[i] || (this.stale[i] > 0 ? this.staleSide[i] : 0); }

  get target(): number { return Math.max(4, Math.round(this.density * MAX_TRAFFIC)); }

  setEnabled(on: boolean, car: Car): void {
    this.enabled = on;
    this.live.fill(0);
    if (on) this.fill(car.pose.s);
  }

  /** Empty the area around the player, e.g. after a reset. */
  clearNear(s: number): void {
    for (let i = 0; i < MAX_TRAFFIC; i++) {
      if (this.live[i] && this.s[i] > s - 90 && this.s[i] < s + 130) this.live[i] = 0;
    }
  }

  /** Tests only: stop the first car from changing lanes. */
  timer0(): void { this.timer[0] = 1e9; this.moveT[0] = 0; this.signal[0] = 0; }

  private fill(at: number): void {
    for (let i = 0; i < this.target; i++) this.spawn(i, at + 140 + ((AHEAD - 160) * i) / this.target, 60);
  }

  /** Lanes taken within `reach` of s, counting both ends of a lane change. */
  private lanesTaken(s: number, reach: number, skip: number): number {
    let mask = 0;
    for (let j = 0; j < MAX_TRAFFIC; j++) {
      if (!this.live[j] || j === skip || this.wreck[j] === 2) continue;
      if (Math.abs(this.s[j] - s) < reach) mask |= (1 << this.lane[j]) | (1 << this.goal[j]);
    }
    return mask;
  }

  private bits(mask: number): number {
    let n = 0;
    for (let i = 0; i < LANES; i++) if (mask & (1 << i)) n++;
    return n;
  }

  private spawn(i: number, near: number, spread: number): boolean {
    const r = this.rng;
    for (let attempt = 0; attempt < 6; attempt++) {
      const s = near + r.range(-spread, spread);
      let pick = r.next();
      let kind = 0;
      while (kind < STYLES.length - 1 && pick > STYLES[kind].share) pick -= STYLES[kind++].share;
      const style = STYLES[kind];
      const truck = kind === TRUCK;
      const lane = truck ? 3 + Math.floor(r.next() * 2) : Math.min(LANES - 1, Math.floor(r.next() * (kind === SPEEDER ? 4 : LANES)));
      const mask = this.lanesTaken(s, 34, i);
      if (mask & (1 << lane) || this.bits(mask) >= MAX_ABREAST) continue;
      const big = !truck && r.next() < 0.14;
      this.halfLen[i] = truck ? r.range(4.1, 5) : big ? r.range(3, 4.2) : r.range(2.1, 2.5);
      this.halfWid[i] = truck ? 1.22 : big ? 1.08 : r.range(0.88, 0.97);
      this.height[i] = truck ? r.range(3.2, 3.6) : big ? r.range(2.3, 2.9) : r.range(1.35, 1.7);
      this.shade[i] = r.range(0.16, 0.72);
      this.live[i] = 1;
      this.s[i] = this.ps[i] = s;
      this.d[i] = this.pd[i] = laneCentre(lane);
      this.yaw[i] = this.pyaw[i] = 0;
      this.lane[i] = this.goal[i] = lane;
      this.kind[i] = kind;
      // right lanes are slower
      this.cruise[i] = r.range(style.slow, style.fast) + (truck ? 0 : (2 - lane) * 0.9);
      this.wreck[i] = 0;
      this.phase[i] = r.range(0, 100);
      this.dive[i] = this.lean[i] = this.stale[i] = this.dodge[i] = this.scare[i] = this.slip[i] = this.riled[i] = this.crowded[i] = this.quiet[i] = 0;
      this.speed[i] = this.cruise[i];
      this.signal[i] = 0;
      this.braking[i] = 0;
      this.knocked[i] = this.vd[i] = this.spin[i] = this.moveT[i] = 0;
      this.timer[i] = r.range(1, 9);
      this.side[i] = 0;
      this.told[i] = this.touched[i] = 0;
      return true;
    }
    return false;
  }

  step(road: Road, car: Car): void {
    this.passCount = this.honkCount = 0;
    if (!this.enabled) return;
    const dt = STEP;
    this.clock += dt;
    if (this.hush > 0) this.hush -= dt;
    this.wreckS = -1e9;
    for (let i = 0; i < MAX_TRAFFIC; i++) if (this.live[i] && this.wreck[i]) this.wreckS = this.s[i];
    const me = car.pose;
    this.tick++;
    const target = this.target;

    for (let i = 0; i < MAX_TRAFFIC; i++) {
      if (!this.live[i]) {
        // refill far away, a few tries per second, never in view up close
        if (i < target && (this.tick + i * 7) % 24 === 0) {
          const faster = car.speed < this.cruise[i] - 3 && this.rng.next() < 0.6;
          this.spawn(i, faster ? me.s - BEHIND + 25 : me.s + AHEAD - 90, faster ? 20 : 80);
        }
        continue;
      }
      this.ps[i] = this.s[i]; this.pd[i] = this.d[i]; this.pyaw[i] = this.yaw[i];
      const rel = this.s[i] - me.s;
      if (rel < -BEHIND - 25 || rel > AHEAD + 60 || (i >= target && Math.abs(rel) > 250)) { this.live[i] = 0; continue; }

      const before = this.speed[i];
      if (this.knocked[i] > 0) { this.slideAlong(i, dt); this.pileUp(i); }
      else if (this.wreck[i]) this.limp(i, dt);
      else { this.react(i, dt, car); this.drive(i, dt, car); }
      const force = Math.max(-9, Math.min(4, (this.speed[i] - before) / dt));
      this.dive[i] += (-force * 0.0042 - this.dive[i]) * Math.min(1, dt * 7);
      this.lean[i] += (this.yaw[i] * (this.moveT[i] > 0 ? 0.5 : 0) - this.lean[i]) * Math.min(1, dt * 5);
      this.watchPass(i, car);
      if (Math.abs(this.s[i] - me.s) < 9 && Math.abs(this.d[i] - me.d) < 7) this.collide(i, road, car);
    }
  }

  /** Ask for a horn. Quiet for a while afterwards so the road never turns into noise. */
  private honk(i: number, car: Car, length: number): void {
    if (this.quiet[i] > 0 || this.hush > 0 || this.honkCount >= this.honks.length) return;
    const ds = this.s[i] - car.pose.s;
    const loud = 1 / (1 + (ds * ds) / 500);
    if (loud < 0.12) return;
    const h = this.honks[this.honkCount++];
    h.side = Math.max(-1, Math.min(1, (this.d[i] - car.pose.d) / 5));
    h.loud = loud;
    // lower once you have pulled away, as with real passing cars
    h.tone = (this.kind[i] === TRUCK ? 165 : 370 + (this.phase[i] % 10) * 9) * (1 - Math.max(-0.12, Math.min(0.12, -Math.sign(ds) * (car.u - this.speed[i]) / 340)));
    h.length = this.kind[i] === TRUCK ? length * 1.6 : length;
    this.quiet[i] = 5;
    this.hush = 0.45;
  }

  /** The player just went by very close. Each driver takes it differently. */
  private startle(i: number, car: Car): void {
    if (this.knocked[i] > 0 || this.wreck[i]) return;
    const away = this.d[i] >= car.pose.d ? 1 : -1;
    const k = this.kind[i];
    if (k === NERVOUS) { this.scare[i] = 1.1; this.dodge[i] = away * 0.55; if (this.rng.next() < 0.35) this.honk(i, car, 0.7); }
    else if (k === SPEEDER) { this.riled[i] = 9; this.honk(i, car, 0.25); }
    else if (k === TRUCK) { if (this.rng.next() < 0.7) this.honk(i, car, 0.9); }
    else if (k === DISTRACTED) { this.dodge[i] = away * 0.7; this.scare[i] = 0.35; }
    else { this.dodge[i] = away * 0.25; if (this.rng.next() < 0.5) this.honk(i, car, 0.4); }
  }

  /** Slower feelings: being tailgated, being cut off, losing focus. */
  private react(i: number, dt: number, car: Car): void {
    if (this.quiet[i] > 0) this.quiet[i] -= dt;
    if (this.scare[i] > 0) this.scare[i] -= dt;
    if (this.slip[i] > 0) this.slip[i] -= dt;
    if (this.riled[i] > 0) this.riled[i] -= dt;
    if (this.stale[i] > 0) this.stale[i] -= dt;
    this.dodge[i] *= Math.exp(-0.9 * dt);
    const k = this.kind[i];
    const ds = car.pose.s - this.s[i];
    const inLine = Math.abs(car.pose.d - this.d[i]) < 1.7;

    // you are right behind: let you by, tap the brakes, or speed up
    if (inLine && ds < 0 && ds > -(this.halfLen[i] + HALF_LENGTH + 13) && car.u > 12) {
      this.crowded[i] += dt;
      if (this.crowded[i] > 1.2) {
        this.crowded[i] = -4;
        if (k === SPEEDER) this.riled[i] = 7;
        else if (k === NERVOUS) this.slip[i] = 0.7;
        else if (k !== TRUCK) this.wantLane(i, car, 1);
      }
    } else if (this.crowded[i] > 0) this.crowded[i] = Math.max(0, this.crowded[i] - dt * 2);
    else if (this.crowded[i] < 0) this.crowded[i] = Math.min(0, this.crowded[i] + dt);

    // you cut in just ahead, or are blocking the lane
    const room = ds - this.halfLen[i] - HALF_LENGTH;
    if (inLine && ds > 0 && this.speed[i] > 4 && room < 3 + this.speed[i] * 0.3 && car.u < this.speed[i] + 14) this.honk(i, car, k === NERVOUS ? 0.9 : 0.5);

    // a distracted driver now and then brakes for nothing
    if (k === DISTRACTED && this.slip[i] <= 0 && this.rng.next() < dt * 0.035) this.slip[i] = 1.2;
  }

  /** Signal toward a free lane, trying `first` before the other side. */
  private wantLane(i: number, car: Car, first: number): void {
    if (this.signal[i] !== 0 || this.moveT[i] > 0) return;
    const go = this.free(i, this.lane[i] + first, car) ? first : this.free(i, this.lane[i] - first, car) ? -first : 0;
    if (go === 0) return;
    this.goal[i] = this.lane[i] + go;
    this.signal[i] = go;
    this.stale[i] = 0;
    this.timer[i] = STYLES[this.kind[i]].signal;
  }

  /** A broken car creeps to the nearest shoulder with its hazards on, then parks. */
  private limp(i: number, dt: number): void {
    const side = this.d[i] >= 0 ? 1 : -1;
    const to = side * PARK;
    const left = Math.abs(to - this.d[i]);
    if (left < 0.05) this.wreck[i] = 2;
    const want = this.wreck[i] === 2 ? 0 : 7;
    this.speed[i] += Math.max(-3 * dt, Math.min(2.5 * dt, want - this.speed[i]));
    const across = this.wreck[i] === 2 ? 0 : Math.min(1.9, left * 1.2 + 0.1) * Math.min(1, this.speed[i] / 4);
    this.s[i] += this.speed[i] * dt;
    this.d[i] += side * Math.min(left, across * dt);
    const face = this.wreck[i] === 2 ? 0 : side * Math.atan2(across, Math.max(this.speed[i], 3));
    this.yaw[i] += (face - this.yaw[i]) * Math.min(1, dt * 2.5);
    this.nearestLane(i);
  }

  private nearestLane(i: number): void {
    let lane = 0;
    for (let l = 1; l < LANES; l++) if (Math.abs(laneCentre(l) - this.d[i]) < Math.abs(laneCentre(lane) - this.d[i])) lane = l;
    this.lane[i] = this.goal[i] = lane;
  }

  /** A sliding car can take others with it. Only cars that were hit pay for this check. */
  private pileUp(i: number): void {
    const turn = Math.abs(Math.sin(this.yaw[i]));
    const li = this.halfLen[i] * (1 - turn) + this.halfWid[i] * turn;
    const wi = this.halfWid[i] * (1 - turn) + this.halfLen[i] * turn;
    for (let j = 0; j < MAX_TRAFFIC; j++) {
      if (j === i || !this.live[j]) continue;
      const ds = this.s[j] - this.s[i];
      const dd = this.d[j] - this.d[i];
      const os = li + this.halfLen[j] - Math.abs(ds);
      const od = wi + this.halfWid[j] - Math.abs(dd);
      if (os <= 0 || od <= 0) continue;
      const lengthwise = os < od;
      const dir = Math.sign(lengthwise ? ds : dd) || 1;
      const closing = (lengthwise ? this.speed[i] - this.speed[j] : this.vd[i] - this.vd[j]) * dir;
      if (lengthwise) this.s[j] += dir * os * 0.5; else this.d[j] += dir * od * 0.5;
      if (closing <= 0.5) continue;
      const push = closing * 0.6;
      if (lengthwise) {
        this.speed[i] = Math.max(0, this.speed[i] - dir * push);
        this.speed[j] = Math.max(0, this.speed[j] + dir * push);
      } else { this.vd[i] -= dir * push; this.vd[j] += dir * push; }
      if (this.knocked[j] <= 0) this.crashes++;
      this.knocked[j] = Math.max(this.knocked[j], 1.6 + closing * 0.1);
      this.spin[j] += (lengthwise ? Math.sign(dd || 1) : -dir * Math.sign(ds || 1)) * Math.min(2, closing * 0.12);
      if (closing > 7 && !this.wreck[j]) this.wreck[j] = 1;
      this.signal[j] = 0;
      this.moveT[j] = 0;
    }
  }

  private drive(i: number, dt: number, car: Car): void {
    const v = this.speed[i];
    const style = STYLES[this.kind[i]];
    let cruise = this.cruise[i];
    if (this.riled[i] > 0) cruise = Math.max(cruise, Math.min(50, car.u + 1.5));
    const toWreck = this.wreckS - this.s[i];
    if (toWreck > -8 && toWreck < 80) cruise *= 0.8; // everyone slows down to look
    let accel = style.accel * (1 - (v / cruise) ** 4);

    // follow whoever is ahead in either lane this car is using
    let gap = 1e9;
    let lead = 0;
    for (let j = 0; j < MAX_TRAFFIC; j++) {
      if (j === i || !this.live[j] || this.wreck[j] === 2) continue;
      const ds = this.s[j] - this.s[i];
      if (ds <= 0 || ds > 150) continue;
      const wide = Math.abs(this.d[j] - this.d[i]) < 2.2;
      const same = this.lane[j] === this.lane[i] || this.goal[j] === this.goal[i] || this.goal[j] === this.lane[i];
      if (!wide && !same) continue;
      const g = ds - this.halfLen[i] - this.halfLen[j];
      if (g < gap) { gap = g; lead = this.speed[j]; }
    }
    const pd = car.pose.s - this.s[i];
    if (pd > 0 && pd < 110 && Math.abs(car.pose.d - this.d[i]) < 2.1) {
      const g = pd - this.halfLen[i] - HALF_LENGTH;
      if (g < gap) { gap = g; lead = Math.max(0, car.u); }
    }

    // never close the last gaps: hang back instead of joining a row that is full
    const ahead = this.lanesTaken(this.s[i] + ABREAST_GAP * 0.6, ABREAST_GAP * 0.62, i);
    const mine = (1 << this.lane[i]) | (1 << this.goal[i]);
    if (this.bits(ahead | mine) > MAX_ABREAST) {
      let slow = 1e9;
      for (let j = 0; j < MAX_TRAFFIC; j++) {
        if (j === i || !this.live[j]) continue;
        const ds = this.s[j] - this.s[i];
        if (this.wreck[j] !== 2 && ds > 0 && ds < ABREAST_GAP * 1.25 && this.speed[j] < slow) slow = this.speed[j];
      }
      if (slow < 1e9) accel = Math.min(accel, (slow - 2.5 - v) * 1.2);
    }

    if (gap < 1e8) {
      const want = 3 + Math.max(0, v * style.gap + (v * (v - lead)) / (2 * Math.sqrt(1.6 * 3.2)));
      const q = want / Math.max(gap, 0.6);
      accel = Math.min(accel, 1.6 * (1 - (v / cruise) ** 4 - q * q));
    }
    if (this.scare[i] > 0) accel = Math.min(accel, -4.5);
    // brake lights come on first, real slowing follows, so there is always a warning
    if (this.slip[i] > 0) accel = Math.min(accel, this.slip[i] > 0.8 ? -0.6 : -4);
    accel = Math.max(accel, -8.5);
    this.braking[i] = accel < -1.4 || this.slip[i] > 0 ? 1 : 0;
    this.speed[i] = Math.max(0, v + accel * dt);
    this.s[i] += this.speed[i] * dt;

    // lane changes: blink first, then move over about two and a half seconds
    this.timer[i] -= dt;
    if (this.moveT[i] > 0) {
      const time = style.moveTime;
      this.moveT[i] = Math.min(1, this.moveT[i] + dt / time);
      const t = this.moveT[i];
      const e = t * t * t * (t * (6 * t - 15) + 10);
      const to = laneCentre(this.goal[i]);
      this.d[i] = this.fromD[i] + (to - this.fromD[i]) * e;
      const rate = ((to - this.fromD[i]) * 30 * t * t * (t - 1) * (t - 1)) / time;
      this.yaw[i] = Math.atan2(rate, Math.max(this.speed[i], 6));
      if (t >= 1) {
        this.lane[i] = this.goal[i];
        this.moveT[i] = 0;
        this.signal[i] = 0;
        this.yaw[i] = 0;
        this.timer[i] = this.rng.range(4, 14) * (this.kind[i] === SPEEDER ? 0.35 : 1);
        if (this.kind[i] === DISTRACTED && this.rng.next() < 0.4) { this.stale[i] = this.rng.range(3, 8); this.staleSide[i] = Math.sign(to - this.fromD[i]); }
      }
    } else if (this.signal[i] !== 0) {
      if (this.timer[i] <= 0) {
        if (this.free(i, this.goal[i], car) && this.rng.next() > 0.07) { // now and then they change their mind
          this.moveT[i] = 1e-6;
          this.fromD[i] = this.d[i];
        } else {
          this.goal[i] = this.lane[i];
          this.signal[i] = 0;
          this.timer[i] = this.rng.range(1.5, 5);
        }
      }
    } else {
      const t = this.clock + this.phase[i];
      const roam = style.wander * (Math.sin(t * 0.55) + 0.5 * Math.sin(t * 1.27));
      const near = laneCentre(this.lane[i]) + roam + this.dodge[i];
      const drift = (near - this.d[i]) * Math.min(1, dt * (Math.abs(this.dodge[i]) > 0.1 ? 2.6 : 0.8));
      this.d[i] += drift;
      this.yaw[i] += (Math.atan2(drift / dt, Math.max(v, 8)) - this.yaw[i]) * Math.min(1, dt * 6);
      if (this.timer[i] <= 0) {
        const stuck = gap < (lead < v * 0.6 ? 110 : 45) && lead < cruise - 1.5;
        this.timer[i] = this.rng.range(0.8, 2.2) * (this.kind[i] === SPEEDER ? 0.5 : 1);
        if (stuck || this.rng.next() < style.restless) this.wantLane(i, car, this.rng.next() < 0.5 ? -1 : 1);
      }
    }
  }

  /** Is there room to move into this lane, without boxing in the road or the player? */
  private free(i: number, lane: number, car: Car): boolean {
    if (lane < 0 || lane >= LANES || (this.kind[i] === TRUCK && lane < 2)) return false;
    const s = this.s[i];
    for (let j = 0; j < MAX_TRAFFIC; j++) {
      if (j === i || !this.live[j] || this.wreck[j] === 2 || (this.lane[j] !== lane && this.goal[j] !== lane)) continue;
      const ds = this.s[j] - s;
      const closing = this.speed[i] - this.speed[j];
      const own = this.halfLen[i] + this.halfLen[j] - 4.6; // longer vehicles need more room
      if (ds > -14 - own + Math.min(0, closing * 2.5) && ds < 16 + own + Math.max(0, closing * 2.5)) return false;
    }
    const mask = this.lanesTaken(s, ABREAST_GAP + 6, i);
    if (this.bits(mask | (1 << lane) | (1 << this.lane[i])) > MAX_ABREAST) return false;
    // give the player about two seconds of warning
    const ds = car.pose.s - s;
    const reach = 14 + Math.max(0, car.u - this.speed[i]) * 2.2;
    return !(Math.abs(car.pose.d - laneCentre(lane)) < LANE_WIDTH * 0.8 && ds < 14 && ds > -14 - reach);
  }

  /** After being hit: slide, scrub off speed, then rejoin the nearest lane. */
  private slideAlong(i: number, dt: number): void {
    this.knocked[i] -= dt;
    this.speed[i] = Math.max(0, this.speed[i] - 5.5 * dt);
    this.vd[i] *= Math.exp(-1.6 * dt);
    this.spin[i] *= Math.exp(-1.3 * dt);
    this.s[i] += this.speed[i] * dt;
    this.d[i] += this.vd[i] * dt;
    this.yaw[i] += this.spin[i] * dt;
    const lim = HALF_WIDTH - this.halfWid[i] - 0.2;
    if (Math.abs(this.d[i]) > lim) { this.d[i] = Math.sign(this.d[i]) * lim; this.vd[i] *= -0.3; this.spin[i] *= 0.6; }
    this.nearestLane(i);
    if (this.knocked[i] < 1.4) this.yaw[i] += -Math.atan2(Math.sin(this.yaw[i]), Math.cos(this.yaw[i])) * Math.min(1, dt * 3);
    if (this.knocked[i] <= 0) { this.knocked[i] = 0; this.vd[i] = this.spin[i] = 0; this.yaw[i] = Math.atan2(Math.sin(this.yaw[i]), Math.cos(this.yaw[i])); this.timer[i] = 5; }
  }

  private watchPass(i: number, car: Car): void {
    const rel = this.s[i] - car.pose.s;
    const closing = car.u - this.speed[i];
    const gap = Math.abs(this.d[i] - car.pose.d) - this.halfWid[i] - HALF_BODY;
    // Fire just before the cars are level, so the sound peaks as they pass.
    const lead = Math.abs(closing) * 0.07;
    const now = rel > lead ? 1 : rel < -lead ? -1 : 0;
    if (this.told[i] === 0 && this.side[i] !== 0 && now !== this.side[i] && Math.abs(closing) > 5 && gap < 5 && this.passCount < this.passes.length) {
      const p = this.passes[this.passCount++];
      p.side = this.d[i] > car.pose.d ? 1 : -1;
      p.gap = Math.max(0, gap);
      p.closing = Math.abs(closing);
      p.near = gap < 1.15 && gap > -0.2 && Math.abs(closing) > 9 && !this.touched[i];
      if (p.near) { this.nearMisses++; this.startle(i, car); }
      this.told[i] = 1;
    }
    if (Math.abs(rel) > 25) { this.told[i] = 0; this.touched[i] = 0; }
    if (now !== 0) this.side[i] = now;
  }

  // ---- collisions: two rotated boxes, one shared impulse
  private collide(i: number, road: Road, car: Car): void {
    const p = this.pt;
    road.at(this.s[i], p);
    const tx = p.x + Math.cos(p.psi) * this.d[i];
    const tz = p.z + Math.sin(p.psi) * this.d[i];
    const tyaw = p.psi + this.yaw[i];
    if (!this.overlap(car.pose.x, car.pose.z, car.pose.yaw, tx, tz, tyaw, this.halfLen[i], this.halfWid[i])) return;
    const h = this.hit; // normal points from the player to the other car
    const mass = this.kind[i] === TRUCK ? 5200 : 700 + this.halfLen[i] * 380;
    const total = car.tune.mass + mass;
    const fx = Math.sin(p.psi);
    const fz = -Math.cos(p.psi);
    const rx = Math.cos(p.psi);
    const rz = Math.sin(p.psi);
    // separate
    const back = h.depth * (mass / total);
    car.pose.x -= h.nx * back;
    car.pose.z -= h.nz * back;
    this.s[i] += (h.nx * fx + h.nz * fz) * (h.depth - back);
    this.d[i] += (h.nx * rx + h.nz * rz) * (h.depth - back);

    const ovx = fx * this.speed[i] + rx * this.vd[i];
    const ovz = fz * this.speed[i] + rz * this.vd[i];
    const ax = h.px - car.pose.x;
    const az = h.pz - car.pose.z;
    const rvx = car.vx - car.yawRate * az - ovx;
    const rvz = car.vz + car.yawRate * ax - ovz;
    const into = rvx * h.nx + rvz * h.nz;
    const side = Math.sign(this.d[i] - car.pose.d) || 1;
    this.touched[i] = 1;
    car.scrape = Math.max(car.scrape, 0.5);
    if (into <= 0) return;
    const arm = ax * h.nz - az * h.nx;
    const hard = Math.min(1, Math.max(0, (into - 6) / 9));
    const turn = 0.3 + 0.9 * hard;
    const inertia = car.tune.mass * car.spec.yawRadius ** 2;
    const j = (1.18 * into) / (1 / car.tune.mass + 1 / mass + (arm * arm * turn) / inertia);
    const slipX = -h.nz;
    const slipZ = h.nx;
    const slip = rvx * slipX + rvz * slipZ;
    const jt = -Math.sign(slip) * Math.min(0.2 * j + 200, Math.abs(slip) * car.tune.mass * 0.2);
    const jx = -h.nx * j + slipX * jt;
    const jz = -h.nz * j + slipZ * jt;
    car.impulse(h.px, h.pz, jx, jz, turn);
    // A hard, nearly square hit would only stop the car; make it step sideways too.
    if (hard > 0) car.yawRate += (arm >= 0 ? -1 : 1) * hard * 2.6;
    car.refresh();
    this.speed[i] = Math.max(0, this.speed[i] - (jx * fx + jz * fz) / mass);
    this.vd[i] = -(jx * rx + jz * rz) / mass;
    if (into > 2.5) {
      const ox = h.px - tx;
      const oz = h.pz - tz;
      this.spin[i] = Math.max(-4, Math.min(4, -(ox * jz - oz * jx) / (mass * 1.9)));
      if (this.knocked[i] <= 0) this.crashes++;
      this.knocked[i] = 2.2 + Math.min(2.5, into * 0.15);
      if (into > 8) this.wreck[i] = 1;
      this.signal[i] = 0;
      this.moveT[i] = 0;
    } else {
      this.d[i] += this.vd[i] * STEP;
    }
    car.registerHit(into, side);
  }

  private overlap(ax: number, az: number, ayaw: number, bx: number, bz: number, byaw: number, bl: number, bw: number): boolean {
    const h = this.hit;
    const s1 = Math.sin(ayaw), c1 = Math.cos(ayaw), s2 = Math.sin(byaw), c2 = Math.cos(byaw);
    const dx = bx - ax, dz = bz - az;
    h.depth = 1e9;
    for (let n = 0; n < 4; n++) {
      const nx = n === 0 ? s1 : n === 1 ? c1 : n === 2 ? s2 : c2;
      const nz = n === 0 ? -c1 : n === 1 ? s1 : n === 2 ? -c2 : s2;
      const ra = HALF_LENGTH * Math.abs(s1 * nx - c1 * nz) + HALF_BODY * Math.abs(c1 * nx + s1 * nz);
      const rb = bl * Math.abs(s2 * nx - c2 * nz) + bw * Math.abs(c2 * nx + s2 * nz);
      const dist = dx * nx + dz * nz;
      const depth = ra + rb - Math.abs(dist);
      if (depth <= 0) return false;
      if (depth < h.depth) {
        const sg = dist < 0 ? -1 : 1;
        h.depth = depth; h.nx = nx * sg; h.nz = nz * sg;
      }
    }
    // contact point: average of the corners that lie inside the other box
    let px = 0, pz = 0, n = 0;
    for (let i = 0; i < 4; i++) {
      const l = i < 2 ? 1 : -1, w = i & 1 ? 1 : -1;
      let x = ax + s1 * l * HALF_LENGTH + c1 * w * HALF_BODY;
      let z = az - c1 * l * HALF_LENGTH + s1 * w * HALF_BODY;
      if (Math.abs((x - bx) * s2 - (z - bz) * c2) < bl + 0.02 && Math.abs((x - bx) * c2 + (z - bz) * s2) < bw + 0.02) { px += x; pz += z; n++; }
      x = bx + s2 * l * bl + c2 * w * bw;
      z = bz - c2 * l * bl + s2 * w * bw;
      if (Math.abs((x - ax) * s1 - (z - az) * c1) < HALF_LENGTH + 0.02 && Math.abs((x - ax) * c1 + (z - az) * s1) < HALF_BODY + 0.02) { px += x; pz += z; n++; }
    }
    if (n) { h.px = px / n; h.pz = pz / n; } else { h.px = (ax + bx) / 2; h.pz = (az + bz) / 2; }
    return true;
  }
}
