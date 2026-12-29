import { K } from './knobs.ts';
import { Rng } from './rng.ts';
import { type Car, HALF_BODY, HALF_LENGTH, STEP } from './car.ts';
import type { CrashWorld, Shape } from './crash.ts';
import { HALF_WIDTH, LANES, LANE_WIDTH, laneCentre, type Road, type RoadPoint, type RoadPos } from './road.ts';

export const MAX_TRAFFIC = 130;

/** Driver types. Each has its own speed, patience, following distance and reactions. */
export const COMMUTER = 0, TRUCK = 1, SPEEDER = 2, NERVOUS = 3, DISTRACTED = 4;
export interface Style {
  share: number; slow: number; fast: number;
  /** seconds kept to the car ahead */ gap: number;
  accel: number;
  /** chance per look to change lanes without needing to */ restless: number;
  moveTime: number; signal: number;
  /** metres of wandering inside the lane */ wander: number;
}
export const STYLES: Style[] = [
  { share: 0.44, slow: 26, fast: 33, gap: 1.15, accel: 1.6, restless: 0.09, moveTime: 2.6, signal: 1.1, wander: 0.12 },
  { share: 0.14, slow: 22.5, fast: 25.5, gap: 1.6, accel: 0.8, restless: 0.02, moveTime: 3.7, signal: 1.8, wander: 0.1 },
  { share: 0.15, slow: 37, fast: 43, gap: 0.75, accel: 3.2, restless: 0.3, moveTime: 1.75, signal: 0.8, wander: 0.07 },
  { share: 0.13, slow: 23.5, fast: 28, gap: 1.7, accel: 1.2, restless: 0.03, moveTime: 3.2, signal: 1.7, wander: 0.16 },
  { share: 0.14, slow: 26, fast: 32, gap: 1.05, accel: 1.4, restless: 0.12, moveTime: 2.8, signal: 1.1, wander: 0.42 },
];
/** Where broken cars park, clear of the lanes where the shoulder is wide enough. */
const park = (): number => (LANES * LANE_WIDTH) / 2 + 1.3;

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
  /** 0 fine, 1 broken and limping to the shoulder, 2 parked there, 3 finished where it lies */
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
  /** set when a driver has just lost it: which way */
  private lost = new Int8Array(MAX_TRAFFIC);
  /** wheels locked right now, for tire marks and smoke, 0..1 */
  readonly skid = new Float64Array(MAX_TRAFFIC);
  private slip = new Float64Array(MAX_TRAFFIC); // seconds left of a needless brake tap
  private riled = new Float64Array(MAX_TRAFFIC); // seconds a speeder keeps racing the player
  private crowded = new Float64Array(MAX_TRAFFIC); // how long the player has sat on the bumper
  private quiet = new Float64Array(MAX_TRAFFIC); // seconds until this driver may honk again

  /** damage so far; at 1 the car is finished */
  readonly hurt = new Float64Array(MAX_TRAFFIC);
  /** changes each time a pool entry becomes a new car */
  readonly born = new Uint32Array(MAX_TRAFFIC);
  // what each driver last saw, refreshed 30 times a second
  private seenGap = new Float64Array(MAX_TRAFFIC);
  private seenLead = new Float64Array(MAX_TRAFFIC);
  private seenSlow = new Float64Array(MAX_TRAFFIC);
  private playerS = 0;
  readonly crash: CrashWorld;
  private shape: Shape = { halfWid: 0, halfLen: 0, height: 0, mass: 0, truck: false };
  private pos: RoadPos = { s: 0, d: 0 };

  private timer = new Float64Array(MAX_TRAFFIC);
  readonly moveT = new Float64Array(MAX_TRAFFIC);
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
  /** 0..1, share of the pool in use */
  density = 0.9;
  /** a phone gets fewer cars on a shorter stretch of road, packed just as tight */
  limit = MAX_TRAFFIC; reach = 1;
  private get ahead(): number { return K.ahead * this.reach; }

  private rng: Rng;
  private tick = 0;
  private nudge = new Float32Array(MAX_TRAFFIC);
  private beside = new Uint8Array(MAX_TRAFFIC);
  private pt: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 };
  road: Road | null = null;
  private bendMax = new Float32Array(MAX_TRAFFIC).fill(1e9);
  private hit = { depth: 0, nx: 0, nz: 0, px: 0, pz: 0 };

  constructor(crash: CrashWorld, seed = 11) {
    this.crash = crash;
    this.rng = new Rng(seed);
    for (let i = 0; i < 8; i++) this.passes.push({ side: 1, gap: 0, closing: 0, near: false });
    for (let i = 0; i < 4; i++) this.honks.push({ side: 0, loud: 0, tone: 0, length: 0 });
  }

  /** which blinker to draw: a real signal or one the driver forgot */
  lamp(i: number): number { return this.signal[i] || (this.stale[i] > 0 ? this.staleSide[i] : 0); }

  /** At most this many of the five lanes may be filled side by side, so one is always open. */
  private get abreast(): number { return Math.max(1, this.density > 0.55 ? LANES - 1 : LANES - 2); }
  /** Drivers sit closer together in heavy traffic. */
  private get squeeze(): number { return 1 - K.crowd * this.density; }

  get target(): number { return Math.max(4, Math.round(this.density * this.limit)); }

  setEnabled(on: boolean, car: Car): void {
    this.enabled = on;
    for (let i = 0; i < MAX_TRAFFIC; i++) this.remove(i);
    if (on) this.fill(car.pose.s);
  }

  private remove(i: number): void { this.live[i] = 0; this.crash.release(i + 1); }

  /** Empty the area around the player, e.g. after a reset. */
  clearNear(s: number): void {
    for (let i = 0; i < MAX_TRAFFIC; i++) {
      if (this.live[i] && this.s[i] > s - 90 && this.s[i] < s + 130) this.remove(i);
    }
  }

  /** Tests only: stop the first car from changing lanes. */
  timer0(): void { this.timer[0] = 1e9; this.moveT[0] = 0; this.signal[0] = 0; }

  private fill(at: number): void {
    for (let i = 0; i < this.target; i++) this.spawn(i, at + 60 + ((this.ahead - 90) * i) / this.target, 45);
  }

  /** Lanes taken within `reach` of s, counting both ends of a lane change. */
  private lanesTaken(s: number, reach: number, skip: number): number {
    let mask = 0;
    for (let j = 0; j < MAX_TRAFFIC; j++) {
      if (!this.live[j] || j === skip || this.aside(j)) continue;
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
    for (let attempt = 0; attempt < 10; attempt++) {
      const s = near + r.range(-spread, spread);
      if (this.road && (s < this.road.busy[0] || s > this.road.busy[1])) continue;
      let pick = r.next();
      let kind = 0;
      while (kind < STYLES.length - 1 && pick > STYLES[kind].share) pick -= STYLES[kind++].share;
      const style = STYLES[kind];
      const truck = kind === TRUCK;
      const lane = truck ? LANES - 2 + Math.floor(r.next() * 2) : Math.min(LANES - 1, Math.floor(r.next() * (kind === SPEEDER ? LANES - 1 : LANES)));
      const mask = this.lanesTaken(s, K.rowGap + 2, i);
      if (mask & (1 << lane) || this.bits(mask) >= this.abreast) continue;
      let rushed = false; // never appear in front of someone who could not stop
      for (let j = 0; j < MAX_TRAFFIC; j++) {
        const back = s - this.s[j];
        if (j !== i && this.live[j] && back > 0 && back < 90 && (this.lane[j] === lane || this.goal[j] === lane) && back < 24 + Math.max(0, this.speed[j] - style.slow) * 3) { rushed = true; break; }
      }
      if (rushed) continue;
      const big = !truck && r.next() < K.vans;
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
      this.cruise[i] = (r.range(style.slow, style.fast) + (truck ? 0 : ((LANES - 1) / 2 - lane) * K.laneSlow)) * (1.05 - K.denseSlow * this.density);
      this.wreck[i] = 0;
      this.phase[i] = r.range(0, 100);
      this.dive[i] = this.lean[i] = this.lost[i] = this.skid[i] = this.stale[i] = this.dodge[i] = this.scare[i] = this.slip[i] = this.riled[i] = this.crowded[i] = this.quiet[i] = 0;
      // arrive already matched to whoever is ahead in this lane
      let pace = this.cruise[i];
      for (let j = 0; j < MAX_TRAFFIC; j++) {
        const ds = this.s[j] - s;
        if (j !== i && this.live[j] && ds > 0 && ds < 110 && (this.lane[j] === lane || this.goal[j] === lane)) pace = Math.min(pace, this.speed[j] + ds * 0.06);
      }
      this.speed[i] = pace;
      this.signal[i] = 0;
      this.braking[i] = 0;
      this.hurt[i] = this.moveT[i] = 0;
      this.born[i]++;
      this.seenGap[i] = 1e9; this.seenSlow[i] = 1e9;
      this.timer[i] = r.range(1, 9);
      this.side[i] = 0;
      this.told[i] = this.touched[i] = 0;
      return true;
    }
    return false;
  }

  step(road: Road, car: Car): void {
    this.passCount = this.honkCount = 0;
    this.road = road;
    if (!this.enabled) return;
    const dt = STEP;
    this.clock += dt;
    if (this.hush > 0) this.hush -= dt;
    this.wreckS = -1e9;
    for (let i = 0; i < MAX_TRAFFIC; i++) if (this.live[i] && this.wreck[i]) this.wreckS = this.s[i];
    const me = car.pose;
    this.playerS = me.s;
    this.tick++;
    const target = this.target;

    for (let i = 0; i < MAX_TRAFFIC; i++) {
      if (!this.live[i]) {
        // refill far away, a few tries per second, never in view up close
        if (i < target && (this.tick + i * 7) % 16 === 0) {
          const faster = car.speed < this.cruise[i] - 3 && this.rng.next() < 0.6;
          this.spawn(i, faster ? me.s - K.behind + 25 : me.s + this.ahead - 110, faster ? 20 : 100);
        }
        continue;
      }
      this.ps[i] = this.s[i]; this.pd[i] = this.d[i]; this.pyaw[i] = this.yaw[i];
      const rel = this.s[i] - me.s;
      if (rel < -K.behind - 25 || rel > this.ahead + 60 || (i >= target && Math.abs(rel) > 250) || this.s[i] > road.busy[1]) { this.remove(i); continue; }

      const before = this.speed[i];
      if (this.crash.active[i + 1]) this.follow(i, road);
      else if (this.wreck[i]) this.limp(i, dt);
      else {
        this.react(i, dt, car); this.drive(i, dt, car);
        if (this.lost[i] !== 0) {
          const way = this.lost[i];
          this.lost[i] = 0;
          this.wake(i, road);
          this.crash.spin(i + 1, way * K.panicSpin);
        }
      }
      const force = Math.max(-9, Math.min(4, (this.speed[i] - before) / dt));
      this.dive[i] += (-force * 0.0042 - this.dive[i]) * Math.min(1, dt * 7);
      this.lean[i] += (this.yaw[i] * (this.moveT[i] > 0 ? 0.5 : 0) - this.lean[i]) * Math.min(1, dt * 5);
      this.watchPass(i, car);
      if (!this.crash.active[0] && Math.abs(this.s[i] - me.s) < 9 && Math.abs(this.d[i] - me.d) < 7) this.collide(i, road, car);
      if (!this.crash.active[i + 1]) this.hold(i);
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
    this.quiet[i] = K.honkWait;
    this.hush = 0.45;
  }

  /** The player just went by very close. Each driver takes it differently. */
  private startle(i: number, car: Car): void {
    if (this.crash.active[i + 1] || this.wreck[i]) return;
    const away = this.d[i] >= car.pose.d ? 1 : -1;
    const k = this.kind[i];
    if (k === NERVOUS) { this.scare[i] = K.scareTime; this.dodge[i] = away * K.nervousDodge; this.panic(i, away); if (this.rng.next() < K.nervousHonk) this.honk(i, car, 0.7); }
    else if (k === SPEEDER) { this.riled[i] = K.chaseTime; this.honk(i, car, 0.25); }
    else if (k === TRUCK) { if (this.rng.next() < K.truckHonk) this.honk(i, car, 0.9); }
    else if (k === DISTRACTED) { this.dodge[i] = away * K.distractedDodge; this.scare[i] = 0.35; this.panic(i, away); }
    else { this.dodge[i] = away * K.commuterDodge; if (this.rng.next() < K.commuterHonk) this.honk(i, car, 0.4); }
  }

  /** Now and then a scared driver stamps on the brakes, yanks the wheel and loses it. */
  private panic(i: number, away: number): void {
    if (this.kind[i] === TRUCK || this.speed[i] < K.panicFrom || this.rng.next() >= K.loseControl) return;
    this.lost[i] = away;
  }

  /** Slower feelings: being tailgated, being cut off, losing focus. */
  private react(i: number, dt: number, car: Car): void {
    if (this.quiet[i] > 0) this.quiet[i] -= dt;
    if (this.scare[i] > 0) this.scare[i] -= dt;
    if (this.slip[i] > 0) this.slip[i] -= dt;
    if (this.riled[i] > 0) this.riled[i] -= dt;
    if (this.stale[i] > 0) this.stale[i] -= dt;
    this.dodge[i] *= Math.exp(-K.dodgeFade * dt);
    const k = this.kind[i];
    const ds = car.pose.s - this.s[i];
    const inLine = Math.abs(car.pose.d - this.d[i]) < 1.7;

    // you are right behind: let you by, tap the brakes, or speed up
    if (inLine && ds < 0 && ds > -(this.halfLen[i] + HALF_LENGTH + K.crowdGap) && car.u > 12) {
      this.crowded[i] += dt;
      if (this.crowded[i] > K.crowdTime) {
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
    if (k === DISTRACTED && this.slip[i] <= 0 && this.rng.next() < dt * K.randomBrake) this.slip[i] = 1.2;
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

  /** How far from the middle this car can stand before a corner touches the wall. On the outside of a bend its ends stick out. */
  private room(i: number, side: number): number {
    const road = this.road!, l = this.halfLen[i], w = this.halfWid[i], s = this.s[i];
    const k = road.at(s, this.pt).k, out = k * side < 0 ? (l * l * Math.abs(k)) / 2 : 0;
    const wall = Math.min(road.edge(s, side), road.edge(s - l, side), road.edge(s + l, side));
    return Math.max(0, wall - w * Math.cos(this.yaw[i]) - l * Math.abs(Math.sin(this.yaw[i])) - out);
  }

  /** Pushed, dodging or drifting: a car never goes into the wall. */
  private hold(i: number): void {
    const side = this.d[i] < 0 ? -1 : 1, room = this.room(i, side);
    if (Math.abs(this.d[i]) > room) this.d[i] = side * room;
  }

  /** Parked and out of everyone's way. On a narrow road a broken car still sticks into the last lane. */
  private aside(j: number): boolean { return this.wreck[j] === 2 && Math.abs(this.d[j]) - this.halfWid[j] > laneCentre(LANES - 1) + 1.35; }

  /** A broken car creeps to the nearest shoulder with its hazards on, then parks. */
  private limp(i: number, dt: number): void {
    const side = this.d[i] >= 0 ? 1 : -1;
    const to = side * Math.min(park(), this.room(i, side) - 0.15);
    const left = Math.abs(to - this.d[i]);
    if (left < 0.05) this.wreck[i] = 2;
    const want = this.wreck[i] === 2 ? 0 : K.limpSpeed;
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

  /** Nobody corners harder than about 0.35 g: the fastest speed for the bend ahead. */
  private bend(i: number): number {
    const v = this.speed[i];
    let most = 1e9;
    for (let n = 0; n < 4; n++) {
      const far = n * (4 + v * 0.8), k = Math.abs(this.road!.at(this.s[i] + far, this.pt).k);
      if (k > 0.002) most = Math.min(most, Math.sqrt(3.4 / k + 2 * 2.2 * far));
    }
    return most;
  }

  /** What this driver sees: the car ahead, and whether the road is about to fill up. */
  private look(i: number, car: Car): void {
    // follow whoever is ahead in either lane this car is using
    let gap = 1e9;
    let lead = 0;
    for (let j = 0; j < MAX_TRAFFIC; j++) {
      if (j === i || !this.live[j] || this.aside(j)) continue;
      const ds = this.s[j] - this.s[i];
      if (ds <= 0 || ds > 150) continue;
      const wide = Math.abs(this.d[j] - this.d[i]) < LANE_WIDTH / 2;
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

    // someone alongside: sit still in the lane and leave a slot the player's car fits through
    let nudge = 0, beside = 0;
    for (let j = 0; j < MAX_TRAFFIC; j++) {
      if (j === i || !this.live[j] || Math.abs(this.s[j] - this.s[i]) > this.halfLen[i] + this.halfLen[j] + K.alongside) continue;
      const step = this.lane[j] - this.lane[i];
      if (step !== 1 && step !== -1) continue;
      beside = 1;
      nudge -= step * Math.max(0, (K.slot + this.halfWid[i] + this.halfWid[j] - LANE_WIDTH) / 2);
    }
    this.nudge[i] = nudge; this.beside[i] = beside;

    // never close the last gaps: hang back instead of joining a row that is full
    const ahead = this.lanesTaken(this.s[i] + K.rowGap * 0.6, K.rowGap * 0.62, i);
    const mine = (1 << this.lane[i]) | (1 << this.goal[i]);
    let slow = 1e9;
    if (this.bits(ahead | mine) > this.abreast) {
      for (let j = 0; j < MAX_TRAFFIC; j++) {
        if (j === i || !this.live[j]) continue;
        const ds = this.s[j] - this.s[i];
        if (!this.aside(j) && ds > 0 && ds < K.rowGap * 1.25 && this.speed[j] < slow) slow = this.speed[j];
      }
    }

    this.seenGap[i] = gap; this.seenLead[i] = lead; this.seenSlow[i] = slow;
  }

  private drive(i: number, dt: number, car: Car): void {
    const v = this.speed[i];
    const style = STYLES[this.kind[i]];
    let cruise = this.cruise[i] * K.paceAll;
    if (this.riled[i] > 0) cruise = Math.max(cruise, Math.min(K.chaseMax, car.u + K.chaseFaster));
    if ((this.tick + i) % 8 === 0) this.bendMax[i] = this.bend(i);
    if (cruise > this.bendMax[i]) cruise = this.bendMax[i];
    const toWreck = this.wreckS - this.s[i];
    if (toWreck > -8 && toWreck < 80) cruise *= K.lookWreck; // everyone slows down to look
    let accel = style.accel * (1 - (v / Math.max(cruise, 1)) ** 4);

    if ((this.tick + i) % 4 === 0) this.look(i, car);
    const gap = this.seenGap[i], lead = this.seenLead[i];
    if (this.seenSlow[i] < 1e8) accel = Math.min(accel, (this.seenSlow[i] - 2.5 - v) * 1.2);

    if (gap < 1e8) {
      const want = K.nose + Math.max(0, v * style.gap * this.squeeze + (v * (v - lead)) / (2 * Math.sqrt(K.comfort * K.comfortBrake)));
      const q = want / Math.max(gap, 0.6);
      accel = Math.min(accel, K.comfort * (1 - (v / Math.max(cruise, 1)) ** 4 - q * q));
    }
    if (this.scare[i] > 0) accel = Math.min(accel, -K.scareBrake);
    // brake lights come on first, real slowing follows, so there is always a warning
    if (this.slip[i] > 0) accel = Math.min(accel, this.slip[i] > 0.8 ? -0.6 : -4);
    accel = Math.max(accel, -K.hardestBrake);
    this.braking[i] = accel < -1.4 || this.slip[i] > 0 ? 1 : 0;
    this.speed[i] = Math.max(0, v + accel * dt);
    this.s[i] += this.speed[i] * dt;

    // stamping on the brakes: the wheels lock and the tail wags
    const locked = accel < -3.9 && v > 9 ? 1 : 0;
    this.skid[i] += (locked - this.skid[i]) * Math.min(1, dt * (locked ? 8 : 4));

    this.yaw[i] += this.skid[i] * K.fishtail * K.fishtailSpeed * Math.cos(this.clock * K.fishtailSpeed + this.phase[i]) * dt;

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
        if (this.free(i, this.goal[i], car) && this.rng.next() > K.abort) { // now and then they change their mind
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
      const near = laneCentre(this.lane[i]) + this.nudge[i] + (this.beside[i] ? roam * K.wanderNear : roam) + this.dodge[i];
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
    if (lane < 0 || lane >= LANES || (this.kind[i] === TRUCK && lane < LANES - 3)) return false;
    const s = this.s[i];
    for (let j = 0; j < MAX_TRAFFIC; j++) {
      if (j === i || !this.live[j] || this.aside(j) || (this.lane[j] !== lane && this.goal[j] !== lane)) continue;
      const ds = this.s[j] - s;
      const closing = this.speed[i] - this.speed[j];
      const own = this.halfLen[i] + this.halfLen[j] - 4.6; // longer vehicles need more room
      if (ds > -12 - own + Math.min(0, closing * 2.5) && ds < 13 + own + Math.max(0, closing * 2.5)) return false;
    }
    const mask = this.lanesTaken(s, K.rowGap, i);
    if (this.bits(mask | (1 << lane) | (1 << this.lane[i])) > this.abreast) return false;
    // give the player about two seconds of warning
    const ds = car.pose.s - s;
    const reach = K.playerRoom + Math.max(0, car.u - this.speed[i]) * K.playerTime;
    return !(Math.abs(car.pose.d - laneCentre(lane)) < LANE_WIDTH * 0.8 && ds < 14 && ds > -14 - reach);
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
      p.near = gap < K.nearGap && gap > -0.2 && Math.abs(closing) > K.nearSpeed && !this.touched[i];
      if (p.near) { this.nearMisses++; this.startle(i, car); }
      this.told[i] = 1;
    }
    if (Math.abs(rel) > 25) { this.told[i] = 0; this.touched[i] = 0; }
    if (now !== 0) this.side[i] = now;
  }

  // ---- contact with the player while the player is still driving normally
  private collide(i: number, road: Road, car: Car): void {
    const crash = this.crash;
    const slot = i + 1;
    const body = crash.active[slot] === 1;
    const p = this.pt;
    road.at(this.s[i], p);
    let tx = p.x + Math.cos(p.psi) * this.d[i];
    let tz = p.z + Math.sin(p.psi) * this.d[i];
    let tyaw = p.psi + this.yaw[i];
    if (body) {
      if (crash.y[slot] > 1.3) return; // flying over
      tx = crash.x[slot]; tz = crash.z[slot]; tyaw = crash.yaw(slot);
    }
    const me = car.pose;
    if (!this.overlap(me.x, me.z, me.yaw, HALF_LENGTH, HALF_BODY, tx, tz, tyaw, this.halfLen[i], this.halfWid[i])) return;
    const h = this.hit; // normal points from the player to the other car
    const mass = this.massOf(i);
    // Forgiving hits: the player's car counts as heavier than it is, so it shoves cars aside and rolls on.
    const easy = car.forgive;
    const truck = this.kind[i] === TRUCK;
    const mine = car.tune.mass * (1 + (truck ? K.heavyTruck : K.heavy) * easy);
    const total = mine + mass;
    const fx = Math.sin(p.psi), fz = -Math.cos(p.psi), rx = Math.cos(p.psi), rz = Math.sin(p.psi);
    const ovx = body ? crash.vx[slot] : fx * this.speed[i], ovz = body ? crash.vz[slot] : fz * this.speed[i];
    const ax = h.px - me.x, az = h.pz - me.z;
    const rvx = car.vx - car.yawRate * az - ovx;
    const rvz = car.vz + car.yawRate * ax - ovz;
    const into = rvx * h.nx + rvz * h.nz;
    const side = Math.sign(this.d[i] - me.d) || 1;
    this.touched[i] = 1;

    const back = body ? h.depth : h.depth * (mass / total);
    me.x -= h.nx * back;
    me.z -= h.nz * back;
    if (!body) {
      this.s[i] += (h.nx * fx + h.nz * fz) * (h.depth - back);
      this.d[i] += (h.nx * rx + h.nz * rz) * (h.depth - back);
    }
    if (into > K.hardHit + (truck ? K.easyHitTruck : K.easyHit) * easy) {
      // Too hard for simple physics: both cars become real 3D bodies this very step.
      car.wantsCrash = true;
      this.wake(i, road);
      if (easy > 0 && !truck) { // it peels off to the side instead of riding on your nose
        const push = (Math.abs(this.d[i]) > HALF_WIDTH - 2.5 ? -Math.sign(this.d[i]) : side) * mass * Math.min(into, 30) * K.shoveHard * easy;
        crash.push(slot, tx, 0.5, tz, rx * push, rz * push);
      }
      this.crashes++;
      car.registerHit(into, side);
      return;
    }
    car.scrape = Math.max(car.scrape, 0.5);
    crash.rub(0, slot, me.x, me.z, me.yaw, h.px, 0.55, h.pz, -h.nx, -h.nz, -rvx, -rvz);
    if (into <= 0) return;
    const arm = ax * h.nz - az * h.nx;
    const turn = K.bumpTurn * (1 - K.bumpEase * easy);
    const inertia = mine * car.spec.yawRadius ** 2;
    const j = ((1 + K.bumpBounce) * into) / (1 / mine + 1 / mass + (arm * arm * turn) / inertia);
    const slipX = -h.nz, slipZ = h.nx;
    const slip = rvx * slipX + rvz * slipZ;
    const jt = -Math.sign(slip) * Math.min(K.bumpGrip * j + 200, Math.abs(slip) * mine * 0.2);
    const jx = -h.nx * j + slipX * jt, jz = -h.nz * j + slipZ * jt;
    const own = car.tune.mass / mine;
    car.impulse(h.px, h.pz, jx * own, jz * own, turn);
    car.refresh();
    if (into > 1.2) {
      const y = 0.55;
      crash.dent(0, me.x, me.z, me.yaw, h.px, y, h.pz, -h.nx, -h.nz, j / mine, 0.6, slot, -rvx, -rvz);
      crash.dent(slot, tx, tz, tyaw, h.px, y, h.pz, h.nx, h.nz, j / mass, 0.6, 0, rvx, rvz);
    }
    if (into > K.wakeAt || body) {
      if (!body) this.crashes++;
      this.wake(i, road);
      // and the car that was hit goes a little sideways, out of the way
      const aside = into > K.wakeAt && !truck ? (Math.abs(this.d[i]) > HALF_WIDTH - 2.5 ? -Math.sign(this.d[i]) : side) * mass * into * K.shove * easy : 0;
      crash.push(slot, h.px, 0.5, h.pz, -jx, -jz);
      if (aside) crash.push(slot, tx, 0.5, tz, rx * aside, rz * aside);
    } else {
      this.speed[i] = Math.max(0, this.speed[i] - (jx * fx + jz * fz) / mass);
      this.dodge[i] = side * 0.4;
    }
    car.registerHit(into, side);
  }

  /** box trucks carry a load, so they weigh more than their length says */
  massOf(i: number): number { return this.kind[i] === TRUCK ? K.truckMass : K.carMass + this.halfLen[i] * K.carMassLong + Math.max(0, this.height[i] - 2.3) * 2400; }

  /** Turn a normally driving car into a 3D body, keeping its place and speed. */
  wake(i: number, road: Road): void {
    const slot = i + 1;
    if (this.crash.active[slot]) return;
    const p = road.at(this.s[i], this.pt);
    const yaw = p.psi + this.yaw[i];
    const sh = this.shape;
    sh.halfWid = this.halfWid[i]; sh.halfLen = this.halfLen[i]; sh.height = this.height[i];
    sh.mass = this.massOf(i); sh.truck = this.kind[i] === TRUCK;
    const v = this.speed[i];
    this.crash.activate(slot, sh, p.x + Math.cos(p.psi) * this.d[i], p.z + Math.sin(p.psi) * this.d[i], yaw, Math.sin(yaw) * v, -Math.cos(yaw) * v, 0, this.s[i]);
    this.signal[i] = 0;
    this.moveT[i] = 0;
    this.dive[i] = this.lean[i] = 0;
  }

  /** Anything about to touch a moving wreck joins the crash. */
  spread(road: Road): void {
    const crash = this.crash;
    if (crash.count === 0) return;
    for (let k = 0; k < crash.slots; k++) {
      if (!crash.active[k]) continue;
      const ks = k ? this.s[k - 1] : this.playerS;
      const kl = k ? this.halfLen[k - 1] : HALF_LENGTH, kw = k ? this.halfWid[k - 1] : HALF_BODY;
      const moving = Math.hypot(crash.vx[k], crash.vz[k]);
      for (let i = 0; i < MAX_TRAFFIC; i++) {
        if (!this.live[i] || crash.active[i + 1] || Math.abs(this.s[i] - ks) > 14) continue;
        if (moving < 1 && this.speed[i] < 1) continue;
        const p = road.at(this.s[i], this.pt);
        const x = p.x + Math.cos(p.psi) * this.d[i], z = p.z + Math.sin(p.psi) * this.d[i];
        if (this.overlap(crash.x[k], crash.z[k], crash.yaw(k), kl + 0.4, kw + 0.25, x, z, p.psi + this.yaw[i], this.halfLen[i] + 0.2, this.halfWid[i] + 0.1)) {
          this.wake(i, road);
        }
      }
    }
  }

  /** Read a crashed car back into road terms, and decide whether it can carry on. */
  private follow(i: number, road: Road): void {
    const crash = this.crash, k = i + 1;
    crash.onRoad(k, road, this.s[i], this.pos);
    this.s[i] = this.pos.s;
    this.d[i] = this.pos.d;
    const p = road.at(this.pos.s, this.pt);
    const yaw = crash.yaw(k) - p.psi;
    this.yaw[i] = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    this.speed[i] = Math.max(0, crash.vx[k] * Math.sin(p.psi) - crash.vz[k] * Math.cos(p.psi));
    this.braking[i] = this.hurt[i] < 1 ? 1 : 0;
    this.nearestLane(i);
    if (this.hurt[i] >= 1) { this.wreck[i] = 3; return; }
    const age = crash.age[k];
    const steady = crash.calm[k] > 0.6 && crash.upright[k] > 0.97 && crash.tumble[k] < 0.5 && Math.abs(this.yaw[i]) < 0.6 && Math.abs(crash.y[k]) < 0.12;
    if (age > 0.35 && steady && Math.abs(this.d[i]) < HALF_WIDTH) {
      crash.release(k);
      this.wreck[i] = this.hurt[i] > K.limpAt ? 1 : 0;
      this.timer[i] = 5;
    } else if (age > 5 && this.speed[i] < 0.4) this.wreck[i] = 3; // sideways or on its roof: done
  }

  private overlap(ax: number, az: number, ayaw: number, al: number, aw: number, bx: number, bz: number, byaw: number, bl: number, bw: number): boolean {
    const h = this.hit;
    const s1 = Math.sin(ayaw), c1 = Math.cos(ayaw), s2 = Math.sin(byaw), c2 = Math.cos(byaw);
    const dx = bx - ax, dz = bz - az;
    h.depth = 1e9;
    for (let n = 0; n < 4; n++) {
      const nx = n === 0 ? s1 : n === 1 ? c1 : n === 2 ? s2 : c2;
      const nz = n === 0 ? -c1 : n === 1 ? s1 : n === 2 ? -c2 : s2;
      const ra = al * Math.abs(s1 * nx - c1 * nz) + aw * Math.abs(c1 * nx + s1 * nz);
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
      let x = ax + s1 * l * al + c1 * w * aw;
      let z = az - c1 * l * al + s1 * w * aw;
      if (Math.abs((x - bx) * s2 - (z - bz) * c2) < bl + 0.02 && Math.abs((x - bx) * c2 + (z - bz) * s2) < bw + 0.02) { px += x; pz += z; n++; }
      x = bx + s2 * l * bl + c2 * w * bw;
      z = bz - c2 * l * bl + s2 * w * bw;
      if (Math.abs((x - ax) * s1 - (z - az) * c1) < al + 0.02 && Math.abs((x - ax) * c1 + (z - az) * s1) < aw + 0.02) { px += x; pz += z; n++; }
    }
    if (n) { h.px = px / n; h.pz = pz / n; } else { h.px = (ax + bx) / 2; h.pz = (az + bz) / 2; }
    return true;
  }
}
