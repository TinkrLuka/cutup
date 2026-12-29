import { K } from './knobs.ts';
import { Rng } from './rng.ts';
import { type Car, HALF_BODY, HALF_LENGTH, STEP } from './car.ts';
import { WALL_HIT, type CrashWorld, type Shape } from './crash.ts';
import { Country } from './country.ts';
import { TownDrive } from './townDrive.ts';
import { HALF_WIDTH, LANES, LANE_WIDTH, laneCentre, type Road, type RoadPoint, type RoadPos } from './road.ts';

export const MAX_TRAFFIC = 130;

/** Driver types. Each has its own speed, patience, following distance and reactions. */
/** half length, half width and height of the detailed cars, metres */
export const MODEL_SIZE: [number, number, number][] = [[2.3475, 0.8475, 1.525], [1.6975, 0.7375, 1.79], [2.18, 0.8475, 1.46]];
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
/** What a dumb driver is up to. Everything starts with a hint: a blinker, a lean toward the line, or brake lights. */
export const MERGE = 1, WRONG = 2, DRIFT = 3, WAVER = 4, STOMP = 5;
/** What an angry driver is up to. */
export const CHASE = 1, TAIL = 2, PULL = 3, SQUEEZE = 4, PASS = 5, CUT = 6, CHECK = 7, RAM = 8, BACK = 9, BOOM = 10;
/** How far gone an angry driver is: pushy, furious, or out to hit you. */
export const ANNOYED = 1, ANGRY = 2, PSYCHO = 3;
const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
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
  /** which detailed car it is: 0 none, 1 taxi, 2 small box car, 3 saloon */
  readonly model = new Uint8Array(MAX_TRAFFIC);
  readonly live = new Uint8Array(MAX_TRAFFIC);
  /** drives on the streets of a town, where lanes lead every way */
  readonly town = new Uint8Array(MAX_TRAFFIC);
  readonly streets: TownDrive = new TownDrive(this, MAX_TRAFFIC);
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

  /** 0 sensible, 1 dumb, 2 dumb and slow in the fast lane */
  readonly dumb = new Uint8Array(MAX_TRAFFIC);
  /** the dumb thing going on now, 0 none */
  readonly act = new Uint8Array(MAX_TRAFFIC);
  private actT = new Float64Array(MAX_TRAFFIC);
  private urge = new Float64Array(MAX_TRAFFIC); // seconds until the next one
  private gone = new Uint8Array(MAX_TRAFFIC); // past the point of no return
  private across = new Float64Array(MAX_TRAFFIC); // sideways speed of dumb and angry drivers
  /** a hothead: wears the sign on its roof, and is the only kind that loses it */
  readonly hot = new Uint8Array(MAX_TRAFFIC);
  private halted = 0; // seconds you have been standing still
  private miss = new Float64Array(MAX_TRAFFIC); // how far off your middle a last charge aims
  /** seconds of road rage left, 0 = calm */
  readonly rage = new Float64Array(MAX_TRAFFIC);
  readonly mode = new Uint8Array(MAX_TRAFFIC);
  /** ANNOYED, ANGRY or PSYCHO while rage lasts */
  readonly level = new Uint8Array(MAX_TRAFFIC);
  /** high beams flashing, on or off right now */
  readonly flash = new Uint8Array(MAX_TRAFFIC);
  private modeT = new Float64Array(MAX_TRAFFIC);
  private modeLen = new Float64Array(MAX_TRAFFIC);
  private flank = new Int8Array(MAX_TRAFFIC); // which side of the player it goes for
  private planD = new Float64Array(MAX_TRAFFIC);
  private swerve = new Float64Array(MAX_TRAFFIC); // seconds it sticks to going around something
  private recoil = new Float64Array(MAX_TRAFFIC); // backs off after touching you
  private cool = new Float64Array(MAX_TRAFFIC); // seconds of rolling back to normal speed
  /** set for one step when somebody loses their temper: car number + 1 */
  raged = 0;
  /** set for one step when a charge lands: car number + 1 */
  boom = 0;
  /** set for one step when an angry driver is finished off: car number + 1 */
  downed = 0;
  /** how much damage counts, 0 = none, set by the game */
  damage = 1;
  /** you are a police car with the siren on: everyone ahead makes room, each as well as they can */
  siren = false;
  /** what each driver does about it: 0 nothing, below 0 seconds until they get it, above 0 making room */
  private heard = new Float64Array(MAX_TRAFFIC);
  /** the side they make room to: -1 left like everyone, 1 right, the confused ones */
  readonly yields = new Int8Array(MAX_TRAFFIC);
  private ears = new Float64Array(MAX_TRAFFIC); // metres from which this one hears you
  private squeezed = new Float64Array(MAX_TRAFFIC); // metres out of the middle of the lane
  private hurry = new Float64Array(MAX_TRAFFIC); // share of the usual speed meanwhile
  private rode = new Float64Array(MAX_TRAFFIC); // seconds a loose car has been riding on your nose
  private struck = new Float64Array(MAX_TRAFFIC); // seconds an angry car staggers after a shove
  /** angry drivers right now */
  angry = 0;
  private dumbWait = 0;
  private lateU = 0; private lateD = 0; // the player as an angry driver sees them, a moment late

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

  private rng: Rng; private chance: Rng;
  private tick = 0;
  private nudge = new Float32Array(MAX_TRAFFIC);
  private beside = new Uint8Array(MAX_TRAFFIC);
  private pt: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 };
  road: Road | null = null;
  private bendMax = new Float32Array(MAX_TRAFFIC).fill(1e9);
  private hit = { depth: 0, nx: 0, nz: 0, px: 0, pz: 0 };

  constructor(crash: CrashWorld, seed = 11) {
    this.crash = crash;
    this.rng = new Rng(seed); this.chance = new Rng(seed + 977);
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
    this.angry = 0; this.halted = 0;
    if (on) this.fill(car.pose.s);
  }

  drop(i: number): void { this.remove(i); }
  beep(i: number, car: Car, length: number): void { this.honk(i, car, length); }
  private remove(i: number): void { this.live[i] = this.town[i] = 0; this.crash.release(i + 1); }

  /** Empty the area around the player, e.g. after a reset. */
  clearNear(s: number): void {
    for (let i = 0; i < MAX_TRAFFIC; i++) {
      if (this.live[i] && this.s[i] > s - 90 && this.s[i] < s + 130) this.remove(i);
    }
  }

  /** Tests only: stop the first car from changing lanes. */
  timer0(): void { this.timer[0] = 1e9; this.moveT[0] = 0; this.signal[0] = 0; }

  private fill(at: number): void {
    if (this.road instanceof Country && this.road.inTown) return; // the first steps do it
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

  /** A new car: its size, its driver, its habits. `small`: no trucks here. */
  fresh(i: number, small = false, kind = -1, lane = 0, hog = false, daft = false): void {
    const r = this.rng, street = kind < 0;
    if (kind < 0) { let pick = r.next(); kind = 0; while (kind < STYLES.length - 1 && pick > STYLES[kind].share) pick -= STYLES[kind++].share; if (kind === TRUCK && (small || r.next() < 0.45)) kind = COMMUTER; }
    const truck = kind === TRUCK, style = STYLES[kind]; this.town[i] = 0;
    const big = !truck && r.next() < K.vans;
    this.halfLen[i] = truck ? r.range(4.1, 5) : big ? r.range(3, 4.2) : r.range(2.1, 2.5);
    this.halfWid[i] = truck ? 1.22 : big ? 1.08 : r.range(0.88, 0.97);
    this.height[i] = truck ? r.range(3.2, 3.6) : big ? r.range(2.3, 2.9) : r.range(1.35, 1.7);
    this.shade[i] = r.range(0.16, 0.72);
    // most private cars are one of the detailed ones, taxis are everywhere in town. Picked from a number it already has, so everything else stays as it was
    const pick = this.shade[i] * 7919.7 % 1, taxis = street ? 0.33 : 0.12, m = truck || big ? 0 : pick < taxis ? 1 : pick < taxis + 0.28 ? 2 : pick < taxis + (street ? 0.55 : 0.62) ? 3 : 0;
    this.model[i] = m; if (m) { [this.halfLen[i], this.halfWid[i], this.height[i]] = MODEL_SIZE[m - 1]; }
    this.live[i] = 1;
    this.yaw[i] = this.pyaw[i] = 0;
    this.lane[i] = this.goal[i] = lane;
    this.kind[i] = kind;
    // right lanes are slower
    this.cruise[i] = (r.range(style.slow, style.fast) + (truck ? 0 : ((LANES - 1) / 2 - lane) * K.laneSlow)) * (1.05 - K.denseSlow * this.density);
    this.dumb[i] = hog ? 2 : daft ? 1 : 0;
    if (hog) this.cruise[i] *= 0.88 - 0.2 * K.dumbness;
    this.urge[i] = daft ? r.range(1, 8) : 0;
    this.hot[i] = !truck && !big && this.chance.next() < K.rageMany * K.rageSigns ? 1 : 0;
    this.act[i] = this.gone[i] = this.mode[i] = this.flash[i] = 0;
    this.rage[i] = this.across[i] = this.cool[i] = this.recoil[i] = this.swerve[i] = this.struck[i] = 0;
    this.wreck[i] = 0;
    this.phase[i] = r.range(0, 100);
    this.heard[i] = this.yields[i] = this.ears[i] = this.dive[i] = this.lean[i] = this.lost[i] = this.skid[i] = this.stale[i] = this.dodge[i] = this.scare[i] = this.slip[i] = this.riled[i] = this.crowded[i] = this.quiet[i] = 0;
    this.signal[i] = this.braking[i] = 0; this.hurt[i] = this.moveT[i] = 0; this.seenGap[i] = 1e9; this.seenSlow[i] = 1e9; this.side[i] = 0; this.told[i] = this.touched[i] = this.rode[i] = 0;
  }

  /** Somebody's own car, left in a bay: calm, no taxi, no van. */
  left(i: number, lorry: boolean): void {
    this.fresh(i, !lorry, lorry ? TRUCK : COMMUTER); this.hot[i] = 0; if (lorry) return;
    if (this.model[i] === 1 || this.halfWid[i] > 1) { const m = this.model[i] = this.shade[i] * 53 % 1 < 0.7 ? 3 : 2; [this.halfLen[i], this.halfWid[i], this.height[i]] = MODEL_SIZE[m - 1]; }
  }

  private spawn(i: number, near: number, spread: number): boolean {
    const r = this.rng;
    for (let attempt = 0; attempt < 10; attempt++) {
      const s = near + r.range(-spread, spread);
      if (this.road && (s < this.road.busy[0] || s > this.road.busy[1])) continue;
      if (this.road instanceof Country && (this.road.toEnd(s) < 12 || s < 30)) continue;
      let pick = r.next();
      let kind = 0;
      while (kind < STYLES.length - 1 && pick > STYLES[kind].share) pick -= STYLES[kind++].share;
      const style = STYLES[kind];
      const truck = kind === TRUCK;
      const daft = !truck && K.dumbMany > 0 && K.dumbness > 0 && r.next() < K.dumbMany;
      const hog = daft && r.next() < 0.3;
      const lane = hog ? 0 : truck ? LANES - 2 + Math.floor(r.next() * 2) : Math.min(LANES - 1, Math.floor(r.next() * (kind === SPEEDER ? LANES - 1 : LANES)));
      const mask = this.lanesTaken(s, K.rowGap + 2, i);
      if (mask & (1 << lane) || this.bits(mask) >= this.abreast) continue;
      let rushed = false; // never appear in front of someone who could not stop
      for (let j = 0; j < MAX_TRAFFIC; j++) {
        const back = s - this.s[j];
        if (j !== i && this.live[j] && back > 0 && back < 90 && (this.lane[j] === lane || this.goal[j] === lane) && back < 24 + Math.max(0, this.speed[j] - style.slow) * 3) { rushed = true; break; }
      }
      if (rushed) continue;
      this.fresh(i, false, kind, lane, hog, daft);
      this.s[i] = this.ps[i] = s;
      this.d[i] = this.pd[i] = laneCentre(lane);
      // arrive already matched to whoever is ahead in this lane
      let pace = this.cruise[i];
      for (let j = 0; j < MAX_TRAFFIC; j++) {
        const ds = this.s[j] - s;
        if (j !== i && this.live[j] && ds > 0 && ds < 110 && (this.lane[j] === lane || this.goal[j] === lane)) pace = Math.min(pace, this.speed[j] + ds * 0.06);
      }
      this.speed[i] = pace;
      if (this.road) this.speed[i] = Math.min(pace, this.legal(i)); // nor too fast for the bend it appears in
      this.signal[i] = 0;
      this.braking[i] = 0;
      this.hurt[i] = this.moveT[i] = 0;
      this.born[i]++;
      this.seenGap[i] = 1e9; this.seenSlow[i] = 1e9;
      this.timer[i] = r.range(1, 9);
      this.side[i] = 0;
      this.told[i] = this.touched[i] = this.rode[i] = 0;
      return true;
    }
    return false;
  }

  step(road: Road, car: Car): void {
    this.passCount = this.honkCount = this.raged = this.downed = this.boom = 0;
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
    this.temper(dt, car);
    const land = road instanceof Country ? road : null; if (land) { this.streets.begin(land, car); if (land.town) this.townsfolk(land, car); }

    for (let i = 0; i < MAX_TRAFFIC; i++) {
      if (!this.live[i]) {
        // refill far away, a few tries per second, never in view up close
        if (i < target && !land?.inTown && (this.tick + i * 7) % 16 === 0) {
          const faster = car.speed < this.cruise[i] - 3 && this.rng.next() < 0.6;
          this.spawn(i, faster ? me.s - K.behind + 25 : me.s + this.ahead - 110, faster ? 20 : 100);
        }
        continue;
      }
      this.ps[i] = this.s[i]; this.pd[i] = this.d[i]; this.pyaw[i] = this.yaw[i];
      if (this.town[i]) { this.inTown(i, dt, land!, car); continue; }
      const rel = this.s[i] - me.s;
      const after = this.rage[i] > 0 && Math.abs(rel) < K.rageFar + 20; // whoever is after you stays on the road, even far back
      if ((!after && (rel < -K.behind - 25 || rel > this.ahead + 60 || (i >= target && Math.abs(rel) > 250))) || this.s[i] > road.busy[1]) { this.remove(i); continue; }
      if (land && this.s[i] > me.s && land.toEnd(this.s[i]) < 4) { if (this.wreck[i] || this.crash.active[i + 1] || !this.streets.adopt(i, land, this.rng)) this.remove(i); continue; }

      const before = this.speed[i];
      if (this.crash.active[i + 1]) this.follow(i, road);
      else if (this.wreck[i]) this.limp(i, dt);
      else {
        if (this.rage[i] > 0) this.hunt(i, dt, road, car);
        else { this.react(i, dt, car); this.makeRoom(i, dt, car); this.drive(i, dt, car); }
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
      if (!this.crash.active[i + 1] && this.hold(i) && this.rage[i] > 0) this.grind(i, road);
      if (this.rage[i] > 0 && this.hurt[i] >= 1) this.perish(i, road);
    }
  }

  /** Keep the streets around you as busy as the place is. */
  private townsfolk(road: Country, car: Car): void {
    const near = road.inTown, want = Math.min(this.limit, Math.round(this.streets.room() / 34 * (near ? road.full : 0.5)) + this.streets.parked()); let n = 0; for (let i = 0; i < MAX_TRAFFIC; i++) if (this.live[i] && this.town[i]) n++;
    if (!near && road.toEnd(car.pose.s) > 330) return;
    const first = n === 0; let left = first ? want : this.tick % 9 === 0 ? 1 : 0;
    for (let i = MAX_TRAFFIC - 1; i >= 0 && left > 0 && n < want; i--) if (!this.live[i]) { left--; if (this.streets.spawn(i, this.rng, first && near)) { this.streets.land(i, road); n++; } }
  }
  /** One car on the streets of a town. */
  private inTown(i: number, dt: number, road: Country, car: Car): void {
    if (!road.town) { this.remove(i); return; }
    const before = this.speed[i], turned = this.yaw[i], far = (this.tick + i) % 30 === 0 ? this.streets.away(i, road) : 0;
    if (far > 320 || (far > 60 && this.wreck[i] && this.dead(i) > 25)) { this.remove(i); return; }
    if (this.quiet[i] > 0) this.quiet[i] -= dt;
    if (this.crash.active[i + 1]) this.follow(i, road); else if (this.wreck[i]) { this.speed[i] = 0; this.timer[i] += dt; } else this.streets.drive(i, dt, road, car, this.rng);
    if (!this.live[i]) return;
    const force = Math.max(-9, Math.min(4, (this.speed[i] - before) / dt));
    this.dive[i] += (-force * 0.0042 - this.dive[i]) * Math.min(1, dt * 7);
    this.lean[i] += (clamp((this.yaw[i] - turned) / dt * this.speed[i] * -0.006, -0.05, 0.05) - this.lean[i]) * Math.min(1, dt * 5);
    this.watchPass(i, car);
    if (!this.crash.active[0] && Math.abs(this.s[i] - car.pose.s) < 9 && Math.abs(this.d[i] - car.pose.d) < 9) this.collide(i, road, car);
  }
  private dead(i: number): number { return this.timer[i]; }
  /** Numbers for a new road: everybody drives through the gate with you. */
  moved(road: Country): void {
    for (let i = 0; i < MAX_TRAFFIC; i++) if (this.live[i]) {
      this.crash.along[i + 1] = this.s[i];
      if (road.inTown) { if (!this.town[i]) { this.act[i] = this.gone[i] = this.rage[i] = this.mode[i] = this.flash[i] = 0; if (this.wreck[i] || this.crash.active[i + 1]) { this.town[i] = 1; this.streets.lane[i] = 0; } else if (!this.streets.adopt(i, road, this.rng)) this.remove(i); } }
      else if (this.town[i] && this.s[i] > 30 && Math.abs(this.d[i]) < 7 && Math.abs(this.yaw[i]) < 0.7) { this.town[i] = 0; this.nearestLane(i); this.cruise[i] = this.rng.range(24, 32); this.moveT[i] = 0; this.timer[i] = 3; }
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
    if (this.crash.active[i + 1] || this.wreck[i] || this.rage[i] > 0 || this.provoke(i, 0.3, car)) return;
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
    if (this.cool[i] > 0) this.cool[i] -= dt;
    if (this.dumb[i] && (this.urge[i] -= dt) <= 0) this.blunder(i, car);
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
    if (inLine && ds > 0 && this.speed[i] > 4 && room < 3 + this.speed[i] * 0.3 && car.u < this.speed[i] + 14) {
      const was = this.honkCount;
      this.honk(i, car, k === NERVOUS ? 0.9 : 0.5);
      void was; this.provoke(i, 6 * dt, car); // cut off: it takes them a moment
    }

    // a distracted driver now and then brakes for nothing
    if (k === DISTRACTED && this.slip[i] <= 0 && this.rng.next() < dt * K.randomBrake) this.slip[i] = 1.2;
  }

  /**
   * A siren behind them. Nobody does it by the book: they hear it late or later, slow down more or less, hug the left as far as
   * the car next to them allows. Now and then somebody mixes it up and goes right, into the lane the others just cleared.
   */
  private makeRoom(i: number, dt: number, car: Car): void {
    const ahead = this.s[i] - car.pose.s, c = this.chance;
    if (this.heard[i] === 0) {
      if (!this.siren || ahead < 4 || ahead > 190) return;
      if (!this.ears[i]) this.ears[i] = c.range(K.sirenFrom * 0.45, K.sirenFrom) * (this.kind[i] === DISTRACTED ? 0.5 : 1);
      if (ahead > this.ears[i]) return;
      this.heard[i] = -c.range(0.2, this.kind[i] === DISTRACTED ? 2.4 : 1.4);
      this.yields[i] = c.next() < K.sirenConfused ? 1 : -1;
      this.hurry[i] = this.yields[i] > 0 ? c.range(0.55, 0.75) : c.range(0.62, 0.9); this.squeezed[i] = c.range(0.15, 0.85);
      return;
    }
    if (this.heard[i] < 0) { this.heard[i] = Math.min(0, this.heard[i] + dt); if (this.heard[i] === 0) this.heard[i] = 1; return; }
    // you are past them or quiet: a moment later they sort themselves out
    if (!this.siren || ahead < -8) { this.heard[i] = Math.min(1, this.heard[i]) - dt * 0.7; if (this.heard[i] <= 0) { this.heard[i] = this.yields[i] = 0; this.ears[i] = 0; } return; }
    const way = this.yields[i], lane = this.lane[i] + way;
    // the confused one notices after a few seconds that everybody else is over there
    this.heard[i] += dt; if (way > 0 && this.heard[i] > 5 && ahead > 12) { this.yields[i] = -1; this.heard[i] = 1; this.hurry[i] = 0.95; this.squeezed[i] = 0.8; return; }
    // a last change of mind, while there is still time to see it
    if (way < 0 && ahead > 45 && ahead < 70 && c.next() < dt * K.sirenConfused * 0.5) { this.yields[i] = 1; this.hurry[i] = 0.6; }
    const lean = way * this.squeezed[i] * (this.beside[i] ? 0.5 : 1);
    this.dodge[i] += (lean - this.dodge[i]) * Math.min(1, dt * 1.8);
    if (!this.signal[i] && !this.moveT[i] && !this.act[i] && this.dumb[i] !== 2 && (this.tick + i) % 12 === 0 && this.squeezeIn(i, lane, car)) {
      this.goal[i] = lane; this.signal[i] = way; this.stale[i] = 0; this.timer[i] = c.range(0.25, 0.8);
    }
  }

  /** Room enough in that lane for somebody in a hurry to make room. Whoever goes right still leaves you one lane to get through. */
  private squeezeIn(i: number, lane: number, car: Car): boolean {
    if (lane < 0 || lane >= LANES || (this.kind[i] === TRUCK && lane < LANES - 3)) return false;
    for (let j = 0; j < MAX_TRAFFIC; j++) {
      if (j === i || !this.live[j] || this.aside(j) || (this.lane[j] !== lane && this.goal[j] !== lane)) continue;
      const ds = this.s[j] - this.s[i], closing = this.speed[i] - this.speed[j], own = this.halfLen[i] + this.halfLen[j];
      if (ds > -own - 2.5 + Math.min(0, closing * 1.6) && ds < own + 2.5 + Math.max(0, closing * 1.6)) return false;
    }
    if (lane > this.lane[i] && this.bits(this.lanesTaken(this.s[i], K.rowGap, i) | (1 << lane) | (1 << this.lane[i])) > this.abreast) return false;
    const ds = car.pose.s - this.s[i], reach = K.playerRoom + Math.max(0, car.u - this.speed[i]) * K.playerTime;
    return !(Math.abs(car.pose.d - laneCentre(lane)) < LANE_WIDTH * 0.8 && ds < 14 && ds > -14 - reach);
  }

  /** Signal toward a free lane, trying `first` before the other side. */
  private wantLane(i: number, car: Car, first: number): void {
    if (this.signal[i] !== 0 || this.moveT[i] > 0 || this.act[i] || this.dumb[i] === 2) return;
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
  private hold(i: number): boolean {
    const side = this.d[i] < 0 ? -1 : 1, room = this.room(i, side);
    if (Math.abs(this.d[i]) <= room) return false;
    this.d[i] = side * room;
    return true;
  }

  /** Parked and out of everyone's way. On a narrow road a broken car still sticks into the last lane. */
  private aside(j: number): boolean { return this.wreck[j] === 2 && Math.abs(this.d[j]) - this.halfWid[j] > laneCentre(LANES - 1) + 1.35; }

  /** A broken car creeps to the nearest shoulder with its hazards on, then parks. */
  private limp(i: number, dt: number): void {
    const side = this.d[i] >= 0 ? 1 : -1;
    const to = side * Math.min(park(), this.room(i, side) - 0.15);
    const left = Math.abs(to - this.d[i]);
    if (left < 0.05) this.wreck[i] = 2;
    let want = this.wreck[i] === 2 ? 0 : K.limpSpeed, brakes = 3;
    // it still brakes for whoever is right in front, and does not lean on someone alongside
    let beside = false;
    for (let j = 0; j < MAX_TRAFFIC; j++) {
      if (j === i || !this.live[j]) continue;
      const g = this.s[j] - this.s[i] - this.halfLen[i] - this.halfLen[j], off = (this.d[j] - this.d[i]) * side, wide = this.halfWid[i] + this.halfWid[j];
      if (off > -wide && off < wide + 0.15 && g > -1.5 && g < 1.5 + this.speed[i] * 0.9 && this.s[j] > this.s[i]) { want = Math.min(want, Math.max(0, this.speed[j] - 0.5)); brakes = 7; }
      if (off > 0 && off < wide + 0.15 && g < 0.3 && this.s[i] - this.s[j] - this.halfLen[i] - this.halfLen[j] < 0.3) beside = true;
    }
    this.speed[i] += Math.max(-brakes * dt, Math.min(2.5 * dt, want - this.speed[i]));
    const across = this.wreck[i] === 2 ? 0 : Math.min(1.9, left * 1.2 + 0.1) * Math.min(1, this.speed[i] / 4);
    this.s[i] += this.speed[i] * dt;
    if (!beside) this.d[i] += side * Math.min(left, across * dt);
    const face = this.wreck[i] === 2 ? 0 : side * Math.atan2(across, Math.max(this.speed[i], 3));
    this.yaw[i] += (face - this.yaw[i]) * Math.min(1, dt * 2.5);
    this.nearestLane(i);
  }

  private laneAt(d: number): number { return clamp(Math.round(d / LANE_WIDTH + (LANES - 1) / 2), 0, LANES - 1); }
  private nearestLane(i: number): void { this.lane[i] = this.goal[i] = this.laneAt(this.d[i]); }

  // ---- dumb drivers

  /** Start something dumb, if it can be done without driving into other traffic. The player is on their own. */
  private blunder(i: number, car: Car): void {
    const r = this.rng, rel = this.s[i] - car.pose.s;
    this.urge[i] = 0.5;
    if (K.dumbness <= 0 || this.dumbWait > 0 || rel < -1 || rel > 170 || this.act[i] || this.signal[i] !== 0 || this.moveT[i] > 0 || this.scare[i] > 0 || this.speed[i] < 9) return;
    const you = this.laneAt(car.pose.d), lane = this.lane[i], roll = r.next();
    // never a surprise for somebody already right on the bumper
    if (you === lane && rel - this.halfLen[i] - HALF_LENGTH < 8 + Math.max(0, car.u - this.speed[i]) * 1.7) return;
    let act = 0, side = 0;
    if (you === lane && rel < 90 && roll < 0.45) act = STOMP;
    else {
      side = you !== lane && r.next() < 0.75 ? Math.sign(you - lane) : r.next() < 0.5 ? -1 : 1;
      if (this.angry > 0 && rel < 60 && side === Math.sign(you - lane)) return; // one bully at a time: always leave a way out
      act = this.dumb[i] === 2 ? DRIFT : roll < 0.35 ? MERGE : roll < 0.62 ? WRONG : roll < 0.8 ? DRIFT : WAVER;
      if (!this.free(i, lane + side, car, true)) return;
    }
    this.act[i] = act; this.actT[i] = this.across[i] = this.gone[i] = 0;
    this.goal[i] = lane + side;
    this.signal[i] = act === MERGE || act === WAVER ? side : act === WRONG ? -side : 0;
    this.stale[i] = 0;
    this.urge[i] = r.range(6, 16) / (0.3 + 1.4 * K.dumbness);
    this.dumbWait = r.range(3, 8) / (0.3 + 1.4 * K.dumbness);
  }

  /** The sideways half of something dumb. */
  private fumble(i: number, dt: number, car: Car): void {
    const act = this.act[i], from = laneCentre(this.lane[i]), to = laneCentre(this.goal[i]), side = Math.sign(to - from);
    const t = (this.actT[i] += dt), warn = Math.max(0.8, K.dumbWarn), room = LANE_WIDTH / 2 - this.halfWid[i];
    let aim = from + side * Math.min(0.5, Math.max(0.2, room - 0.15)), most = 2.2, over = false;
    if (act === STOMP) { aim = from; over = t > 2.1; }
    else if (act === DRIFT) {
      if (t < 3.6 && !this.gone[i]) { aim = from + side * (room + 0.4); most = 0.75; }
      else { this.gone[i] = 1; aim = from; over = Math.abs(this.d[i] - from) < 0.15; }
    } else if (this.gone[i] === 2) { aim = from; over = Math.abs(this.d[i] - from) < 0.15; } // thinks better of it
    else if (t >= warn) {
      if (!this.gone[i]) this.gone[i] = this.free(i, this.goal[i], car, this.s[i] > car.pose.s - 3) ? 1 : 2;
      if (act === WAVER) { aim = from + side * LANE_WIDTH * 0.5; if (t > warn + 1.2) { this.gone[i] = 2; this.signal[i] = 0; } }
      else { aim = to; over = Math.abs(this.d[i] - to) < 0.12; if (over) this.lane[i] = this.goal[i]; }
    }
    this.slide(i, dt, aim, most, 3.2);
    if (!over) return;
    this.act[i] = this.gone[i] = this.signal[i] = 0;
    this.goal[i] = this.lane[i];
    this.timer[i] = this.rng.range(3, 9);
  }

  /** Move sideways like a car: limited sideways speed and push, nose turned to match. */
  private slide(i: number, dt: number, aim: number, most: number, push: number): void {
    const left = aim - this.d[i], v = this.speed[i];
    most = Math.min(most, Math.abs(v) * 0.22);
    const want = clamp(Math.sign(left) * Math.min(Math.abs(left) * 2.4, Math.sqrt(1.4 * push * Math.abs(left))), -most, most);
    this.across[i] += clamp(want - this.across[i], -push * dt, push * dt);
    this.d[i] += this.across[i] * dt;
    this.yaw[i] = Math.atan2(v < 0 ? -this.across[i] : this.across[i], Math.max(Math.abs(v), 6));
  }

  // ---- road rage

  /** Counts the angry ones, and remembers where you were a moment ago. */
  private temper(dt: number, car: Car): void {
    if (this.dumbWait > 0) this.dumbWait -= dt;
    this.lateU += (car.u - this.lateU) * Math.min(1, dt / 0.35);
    this.lateD += (car.pose.d - this.lateD) * Math.min(1, dt / 0.3);
    let n = 0;
    for (let i = 0; i < MAX_TRAFFIC; i++) if (this.live[i] && this.rage[i] > 0) n++;
    this.angry = n;
    this.halted = car.u < 5 && !this.crash.active[0] ? this.halted + dt : 0;
  }

  /** Is the player somebody to be angry at right now? */
  private prey(road: Road, car: Car): boolean {
    return K.rageMany > 0 && K.rageAnger > 0 && this.angry < 2 &&
      !this.crash.active[0] && !car.dead && car.u > 4 && Math.abs(car.pose.d) < road.edge(car.pose.s, car.pose.d < 0 ? -1 : 1);
  }

  /** You did something to this driver. A hothead loses it. */
  private provoke(i: number, chance: number, car: Car): boolean {
    return this.hot[i] === 1 && this.cool[i] <= 0 && this.prey(this.road!, car) && this.chance.next() < chance && this.enrage(i);
  }

  private enrage(i: number, level = 0): boolean {
    if (this.kind[i] === TRUCK || this.wreck[i] || this.crash.active[i + 1] || this.rage[i] > 0 || this.hurt[i] > 0.7) return false;
    const roll = this.rng.next(), psycho = K.ragePsycho;
    this.level[i] = level || (roll < psycho ? PSYCHO : roll < psycho + (1 - psycho) * 0.45 ? ANNOYED : ANGRY);
    this.hot[i] = 1;
    this.rage[i] = K.rageTime * this.rng.range(0.75, 1.25) * [0, 0.45, 1, 1.6][this.level[i]];
    this.angry++;
    this.act[i] = this.gone[i] = this.signal[i] = 0;
    this.moveT[i] = this.across[i] = this.recoil[i] = this.swerve[i] = this.struck[i] = this.quiet[i] = this.scare[i] = this.slip[i] = this.dodge[i] = this.lost[i] = 0;
    this.planD[i] = this.d[i];
    this.turnTo(i, CHASE, 99);
    this.raged = i + 1;
    return true;
  }

  private turnTo(i: number, mode: number, length: number): void { this.mode[i] = mode; this.modeT[i] = 0; this.modeLen[i] = length; this.signal[i] = 0; }

  /** The anger slider, turned up or down by how far gone this one is. */
  private fury(i: number): number { return Math.min(1, K.rageAnger * [0, 0.55, 1, 1.7][this.level[i]]); }

  private relent(i: number): void {
    this.rage[i] = this.mode[i] = this.flash[i] = this.signal[i] = this.across[i] = 0;
    this.cool[i] = 15; this.timer[i] = 4;
    this.seenGap[i] = this.seenSlow[i] = 1e9;
    this.nearestLane(i);
    if (this.hurt[i] > K.limpAt && !this.crash.active[i + 1] && !this.wreck[i]) this.wreck[i] = 1; // too bent to go back to normal driving
  }

  /** You lean on an angry car or ram it: it staggers aside, and every shove brings it closer to its end. True for a fresh shove. */
  private shoved(i: number, into: number, yours: boolean, away: number): boolean {
    const cost = K.rageWeak * this.damage * (this.level[i] === PSYCHO ? 0.75 : 1);
    if (yours) this.hurt[i] += 0.1 * STEP * cost;
    if (into < 0.5 || this.struck[i] > 0) return false;
    this.struck[i] = 0.5;
    this.hurt[i] += (0.08 + 0.035 * Math.min(into, 8)) * cost * (yours ? 1 : 0.1); // its own nudges cost it little
    if (yours) this.across[i] = away * Math.max(away * this.across[i], Math.min(3.5, 1.2 + into * 0.6));
    return true;
  }

  /** Pushed into the wall: metal on concrete, and it bounces off. */
  private grind(i: number, road: Road): void {
    const side = this.d[i] < 0 ? -1 : 1, hard = this.across[i] * side;
    if (hard < 0.4) return;
    this.across[i] = -0.3 * side * hard;
    this.hurt[i] += 0.05 * Math.min(hard, 4) * K.rageWeak * this.damage;
    const p = road.at(this.s[i], this.pt), rx = Math.cos(p.psi), rz = Math.sin(p.psi), x = p.x + rx * this.d[i], z = p.z + rz * this.d[i], out = side * this.halfWid[i], v = this.speed[i];
    this.crash.dent(i + 1, x, z, p.psi + this.yaw[i], x + rx * out, 0.55, z + rz * out, -rx * side, -rz * side, hard + 1, 0.8, WALL_HIT, -Math.sin(p.psi) * v, Math.cos(p.psi) * v);
  }

  /** It has had enough: the wheels lock, it spins out and stays where it stops. */
  private perish(i: number, road: Road): void {
    const way = Math.sign(this.across[i]) || 1, rolling = !this.crash.active[i + 1];
    this.relent(i);
    this.downed = i + 1;
    if (!rolling) return;
    this.wake(i, road);
    this.crash.spin(i + 1, way * K.panicSpin);
  }

  /** An angry driver after the player: an ordinary car driven hard, with ordinary brakes and grip. */
  private hunt(i: number, dt: number, road: Road, car: Car): void {
    const me = car.pose, anger = this.fury(i), psycho = this.level[i] === PSYCHO, v = this.speed[i], ds = this.s[i] - me.s, lens = this.halfLen[i] + HALF_LENGTH, wide = this.halfWid[i] + HALF_BODY;
    this.rage[i] -= dt; this.modeT[i] += dt;
    if (this.quiet[i] > 0) this.quiet[i] -= dt;
    if (this.recoil[i] > 0) this.recoil[i] -= dt;
    if (this.swerve[i] > 0) this.swerve[i] -= dt;
    if (this.struck[i] > 0) this.struck[i] -= dt;
    const last = this.mode[i] === BACK || this.mode[i] === BOOM;
    // You stopped. It backs off for a run-up, or is far enough behind already, and then it comes at you flat out.
    if (!last && this.halted > 1.2 && K.kamikaze >= 0.5 && !car.dead) { this.miss[i] = (this.chance.next() < 0.5 ? -1 : 1) * this.chance.range(0.15, 0.55); this.turnTo(i, ds < -45 ? BOOM : BACK, 12); }
    if (this.mode[i] === BACK || this.mode[i] === BOOM) { this.charge(i, dt, road, car, ds, lens); return; }
    const waits = this.crash.active[0] === 1 || car.u < 6; // you crashed or stopped: it hangs back until you go again
    if (waits) { this.rage[i] -= dt * 2; if (this.mode[i] !== CHASE) this.turnTo(i, CHASE, 99); }
    if (this.rage[i] <= 0 || anger <= 0 || K.rageMany <= 0 || Math.abs(ds) > K.rageFar || car.dead) { this.relent(i); return; }

    const t = this.modeT[i], done = t > this.modeLen[i];
    let mode = this.mode[i], spot = -(lens + 8.5 - 4 * anger), want = this.lateD, blocks = false;
    if (waits) spot -= 8;
    if (mode === CHASE) {
      if (ds > -lens - 1) { // still in front of you: get out of your lane first, then drop back beside you
        const off = this.d[i] - me.d, first = off > 0.3 || (off > -0.3 && me.d < 0) ? 1 : -1;
        const side = this.open(i, me.d + first * LANE_WIDTH) || Math.abs(off) > wide ? first : -first;
        want = me.d + side * Math.max(LANE_WIDTH, wide + 1);
        blocks = Math.abs(off) < wide + 0.3;
      }
      if (!waits && Math.abs(ds - spot) < 5 && Math.abs(this.d[i] - me.d) < 1.2) this.turnTo(i, TAIL, psycho ? this.rng.range(0.7, 1.5) : this.rng.range(2.5, 5) * (1.2 - anger));
    } else if (mode === TAIL) {
      want += 0.45 * Math.sin(this.clock * 2.4);
      if (ds < spot - 25 || ds > 0) this.turnTo(i, CHASE, 99);
      else if (done && psycho && this.rng.next() < 0.7) this.turnTo(i, RAM, 4);
      else if (done) {
        const first = me.d > 0 ? -1 : 1; // get between you and the open road
        this.flank[i] = this.open(i, me.d + first * LANE_WIDTH) ? first : this.open(i, me.d - first * LANE_WIDTH) ? -first : 0;
        if (this.flank[i] === 0) this.modeLen[i] = t + 1;
        else this.turnTo(i, this.rng.next() < (psycho ? 0.85 : 0.6) ? PULL : PASS, 9);
      }
    } else if (mode === PULL) {
      spot = 0; want = me.d + this.flank[i] * (wide + 1.1);
      if (done) this.turnTo(i, CHASE, 99);
      else if (Math.abs(ds) < 2 && t > 1.2) this.turnTo(i, SQUEEZE, 2.4 + 1.6 * anger);
    } else if (mode === SQUEEZE) {
      spot = 0; want = me.d + this.flank[i] * (wide + (this.recoil[i] > 0 ? 1.2 : psycho ? -0.8 : 0.4 - 0.9 * anger));
      if (done || Math.abs(ds) > 6) this.turnTo(i, this.rng.next() < 0.5 ? PASS : CHASE, 7);
    } else if (mode === PASS) {
      spot = lens + 14 - 4 * anger; want = me.d + this.flank[i] * (wide + 1.3);
      if (done) this.turnTo(i, CHASE, 99);
      else if (ds > spot - 1.5) { this.turnTo(i, CUT, 4); this.signal[i] = -this.flank[i]; }
    } else if (mode === CUT) {
      spot = lens + 14 - 4 * anger;
      if (ds < lens + 5) this.turnTo(i, CHASE, 99);
      else if (Math.abs(this.d[i] - me.d) < 0.9) this.turnTo(i, CHECK, 1.3 + 0.5 * anger);
      else if (done) this.turnTo(i, CHASE, 99);
    } else if (mode === RAM) { // straight into your tail, then it drops back for the next one
      if (this.recoil[i] > 0 || done || ds > -lens * 0.6) this.turnTo(i, CHASE, 99);
    } else if (mode === CHECK) {
      want = this.d[i];
      if (done || v < 9) this.turnTo(i, CHASE, 99);
    }
    mode = this.mode[i];

    if ((this.tick + i) % 4 === 0) this.plan(i, road, car, want, mode);

    // speed: hold the chosen spot next to you, inside what the car, the bend and the cars ahead allow
    if ((this.tick + i) % 8 === 0) this.bendMax[i] = this.bend(i, 6.2);
    const aim = Math.min(this.lateU + clamp((spot - ds) * 0.55, -7, 14), K.rageTop, this.bendMax[i]);
    const goal = mode === RAM ? Math.min(this.lateU + 4.2, K.rageTop, this.bendMax[i]) : aim; // hard enough to feel, too soft to wreck you
    let accel = clamp((goal - v) * 1.6, blocks ? 0 : -5.5, 5.6 * (0.7 + 0.3 * anger) * (1 - (v / Math.max(K.rageTop, 1)) ** 2));
    if (mode === CHECK) accel = Math.min(accel, t < 0.4 ? -0.5 : -(3 + 3 * anger));
    const gap = this.seenGap[i];
    if (gap < 1e8) {
      const safe = Math.sqrt(this.seenLead[i] ** 2 + 2 * (7 + 3.5 * anger) * Math.max(0, gap - 1.5));
      if (v > safe - 1) accel = Math.min(accel, (safe - v) * 5);
    }
    accel = clamp(accel, -K.hardestBrake, 6);
    this.braking[i] = accel < -1.4 || mode === CHECK ? 1 : 0;
    const locked = accel < -7 && v > 9 ? 1 : 0;
    this.skid[i] += (locked - this.skid[i]) * Math.min(1, dt * 6);
    this.speed[i] = Math.max(0, v + accel * dt);
    this.s[i] += this.speed[i] * dt;
    this.slide(i, dt, this.planD[i], mode === SQUEEZE ? (psycho ? 2.4 : 0.7 + 0.8 * anger) : 3.2, this.struck[i] > 0 ? 2.5 : 6);
    this.lane[i] = this.laneAt(this.d[i]); this.goal[i] = this.laneAt(this.planD[i]);

    const loud = mode === CHASE || mode === TAIL || mode === PULL || mode === SQUEEZE || mode === RAM;
    this.flash[i] = loud && Math.abs(ds) < 70 && this.clock % 1.2 < 0.75 && this.clock % 0.15 < 0.08 ? 1 : 0;
    if (loud && Math.abs(ds) < 40 && this.quiet[i] <= 0) { this.honk(i, car, 0.35 + 0.8 * this.rng.next()); if (this.quiet[i] > 0) this.quiet[i] = Math.min(K.honkWait, this.rng.range(1, 2.6) * (psycho ? 0.5 : 1)); }
  }

  /** The end of it: back up for a run at you, then full throttle into you. You see it coming, and you can still get out of the way. */
  private charge(i: number, dt: number, road: Road, car: Car, ds: number, lens: number): void {
    const me = car.pose, t = this.modeT[i];
    this.rage[i] += dt; // no giving up now
    if (car.dead || K.rageMany <= 0) { this.relent(i); return; }
    let v = this.speed[i], want = this.lateD;
    if (this.mode[i] === BACK) {
      let room = 99;
      for (let j = 0; j < MAX_TRAFFIC; j++) if (j !== i && this.live[j] && this.s[j] < this.s[i] && Math.abs(this.d[j] - this.d[i]) < this.halfWid[i] + this.halfWid[j] + 0.3) room = Math.min(room, this.s[i] - this.s[j] - this.halfLen[i] - this.halfLen[j]);
      if (ds > -lens - 2) { // still beside or in front of you: around you first
        const off = this.d[i] - me.d, side = Math.abs(off) > 0.3 ? Math.sign(off) : me.d > 0 ? -1 : 1;
        want = me.d + (this.fits(i, me.d + side * LANE_WIDTH) ? side : -side) * LANE_WIDTH;
      }
      const clear = ds < -lens - 1 || Math.abs(this.d[i] - me.d) > this.halfWid[i] + HALF_BODY + 0.3;
      const goal = !clear && ds < lens + 6 ? 6 : // needs to roll to get out from in front of you
        -Math.min(20, Math.sqrt(2 * 6 * Math.max(0, room - 3)));
      v = clamp(v + clamp((goal - v) * 2, -7, 9) * dt, -20, 70);
      if (car.u > 12) { this.turnTo(i, CHASE, 99); }
      else if (ds < -K.kamikazeRun || (ds < -20 && room < 5) || (t > this.modeLen[i] && ds < -lens - 4)) this.turnTo(i, BOOM, 12);
    } else {
      want += this.miss[i];
      if (ds > -Math.max(8, v * 0.6)) want = this.planD[i]; // too late to steer
      if ((this.tick + i) % 8 === 0) this.bendMax[i] = this.bend(i, 8);
      let accel = clamp((Math.min(K.rageTop, this.bendMax[i]) - v) * 2, -6, K.kamikazePull * (1 - (Math.max(0, v) / 95) ** 2));
      const gap = this.seenGap[i];
      if (gap < 1e8 && v > 0) { const safe = Math.sqrt(this.seenLead[i] ** 2 + 2 * 9 * Math.max(0, gap - 1.5)); if (v > safe - 1) accel = Math.max(-K.hardestBrake, Math.min(accel, (safe - v) * 5)); }
      v = Math.max(Math.min(0, v), v + accel * dt);
      if (ds > lens || t > this.modeLen[i] || (car.u > 20 && ds < -60)) this.turnTo(i, CHASE, 99); // missed you
    }
    this.braking[i] = 0; this.skid[i] *= 1 - Math.min(1, dt * 6);
    this.speed[i] = v; this.s[i] += v * dt;
    if ((this.tick + i) % 4 === 0) this.plan(i, road, car, want, this.mode[i]);
    if (this.crash.active[i + 1]) return;
    this.slide(i, dt, this.planD[i], 3.4, 6);
    this.lane[i] = this.laneAt(this.d[i]); this.goal[i] = this.laneAt(this.planD[i]);
    this.flash[i] = this.clock % 0.3 < 0.15 ? 1 : 0;
    if (this.mode[i] === BOOM && this.quiet[i] <= 0) { this.honk(i, car, 1.2); if (this.quiet[i] > 0) this.quiet[i] = 0.9; }
  }
  private fits(i: number, d: number): boolean { return Math.abs(d) < this.road!.edge(this.s[i], d < 0 ? -1 : 1) - this.halfWid[i] - 0.3; }

  /** Is the strip of road at d, right beside this car and a bit ahead, empty enough to move into? */
  private open(i: number, d: number): boolean {
    const edge = this.road!.edge(this.s[i], d < 0 ? -1 : 1) - this.halfWid[i] - 0.3;
    if (Math.abs(d) > edge) return false;
    for (let j = 0; j < MAX_TRAFFIC; j++) {
      if (j === i || !this.live[j] || Math.abs(this.d[j] - d) > this.halfWid[i] + this.halfWid[j] + 0.4) continue;
      const ds = this.s[j] - this.s[i], own = this.halfLen[i] + this.halfLen[j], dv = this.speed[i] - this.speed[j];
      if (ds > -own - 3 + Math.min(0, dv * 1.5) && ds < own + 14 + Math.max(0, dv * 1.5)) return false;
    }
    return true;
  }

  /** One look around for an angry driver: who is in front, who is beside, and whether to go around. */
  private plan(i: number, road: Road, car: Car, want: number, mode: number): void {
    const me = car.pose, s = this.s[i], d = this.d[i], v = this.speed[i], w = this.halfWid[i];
    let lo = -road.edge(s, -1) + w + 0.3, hi = road.edge(s, 1) - w - 0.3, gap = 1e9, lead = 0, left = 200, right = 200, hitting = -1;
    for (let j = 0; j < MAX_TRAFFIC; j++) {
      if (j === i || !this.live[j]) continue;
      const ds = this.s[j] - s;
      if (ds < -40 || ds > 200) continue;
      const own = this.halfLen[i] + this.halfLen[j], both = w + this.halfWid[j], dd = this.d[j] - d, dv = v - this.speed[j];
      if (Math.abs(ds) < own - 0.15 && Math.abs(dd) < both - 0.08) hitting = j;
      if (Math.abs(dd) < both + 0.15) { if (ds > 0 && ds - own < gap) { gap = ds - own; lead = this.speed[j]; } }
      else if (ds > -own - 1.5 + Math.min(0, dv) && ds < own + 2 + Math.max(0, dv * 0.9)) { if (dd > 0) hi = Math.min(hi, this.d[j] - both - 0.3); else lo = Math.max(lo, this.d[j] + both + 0.3); }
      const near = ds > -own - 2 + Math.min(0, dv * 1.5) ? Math.max(0, ds - own) : 200;
      if (Math.abs(dd + LANE_WIDTH) < both + 0.3) left = Math.min(left, near);
      if (Math.abs(dd - LANE_WIDTH) < both + 0.3) right = Math.min(right, near);
    }
    if (hitting >= 0) { this.wake(i, road); this.wake(hitting, road); return; } // it got it wrong

    // the player counts too: never through you, and never against the wall with no room left
    const ds = me.s - s, lens = this.halfLen[i] + HALF_LENGTH, both = w + HALF_BODY, dd = me.d - d;
    const push = mode === SQUEEZE && this.recoil[i] <= 0 ? (this.level[i] === PSYCHO ? -0.8 : 0.4 - 0.9 * this.fury(i)) : 0.45;
    if (Math.abs(ds) < lens + 1 + Math.max(0, (v - car.u) * 0.8)) {
      if (Math.abs(dd) >= both - 0.3 && mode !== CHASE && mode !== RAM && mode !== BOOM || Math.abs(ds) < lens) {
        if (dd > 0) hi = Math.min(hi, me.d - both - push, road.edge(s, 1) - HALF_BODY * 2 - 0.6 - w);
        else lo = Math.max(lo, me.d + both + push, -road.edge(s, -1) + HALF_BODY * 2 + 0.6 + w);
      }
    }
    if ((mode === RAM || mode === BOOM) && ds > 0 && ds - lens < gap) { /* nothing but you ahead: no braking for you */ gap = 1e9; }
    else if (ds > 0 && Math.abs(dd) < both + 0.15 && ds - lens < gap) { gap = ds - lens; lead = Math.max(0, this.lateU); }
    else if (this.swerve[i] <= 0 && gap < 14 + Math.max(0, v - lead) * 2.8 && (lead < car.u - 1 || Math.abs(ds) > 25) && mode !== CHECK) {
      // someone slow in the way: around them, on the side with more road
      const a = d - LANE_WIDTH > lo ? left : 0, b = d + LANE_WIDTH < hi ? right : 0;
      if (Math.max(a, b) > gap + 12) { this.planD[i] = laneCentre(this.laneAt(d + (b > a || (a === b && want > d) ? LANE_WIDTH : -LANE_WIDTH))); this.swerve[i] = 1.3; }
    }
    this.seenGap[i] = gap; this.seenLead[i] = lead;
    if (this.swerve[i] <= 0) this.planD[i] = want;
    this.planD[i] = lo > hi ? d : clamp(this.planD[i], lo, hi);
  }

  /** Nobody corners harder than about 0.35 g: the fastest speed for the bend ahead. */
  private bend(i: number, grip = 3.4): number {
    const v = this.speed[i];
    let most = 1e9; grip *= this.road!.brisk(this.s[i]);
    for (let n = 0; n < 4; n++) {
      const far = n * (4 + v * 0.8), k = Math.abs(this.road!.at(this.s[i] + far, this.pt).k);
      if (k > 0.002) most = Math.min(most, Math.sqrt(grip / k + 2 * 2.2 * far));
    }
    return most;
  }

  /** The fastest an ordinary driver goes here: the bend ahead, and the pace of the town, a little different for each. */
  private legal(i: number): number { return Math.min(this.bend(i), this.road!.pace(this.s[i]) + (i % 7) * 0.5); }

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
        // the closer the row, the slower: also holds back when everybody ahead brakes for a bend
        if (!this.aside(j) && ds > 0 && ds < K.rowGap * 1.25) slow = Math.min(slow, Math.max(1.5, this.speed[j] - 1 + Math.min(0, ds - K.rowGap) * 0.3));
      }
    }

    this.seenGap[i] = gap; this.seenLead[i] = lead; this.seenSlow[i] = slow;
  }

  private drive(i: number, dt: number, car: Car): void {
    const v = this.speed[i];
    const style = STYLES[this.kind[i]];
    let cruise = this.cruise[i] * K.paceAll;
    if (this.riled[i] > 0) cruise = Math.max(cruise, Math.min(K.chaseMax, car.u + K.chaseFaster));
    if (this.cool[i] > 0) cruise = Math.max(cruise, v * 0.9); // lets off instead of stopping dead
    if ((this.tick + i) % 8 === 0) this.bendMax[i] = this.legal(i);
    if (this.heard[i] > 0 && this.siren) cruise *= this.yields[i] < 0 && this.lane[i] === LANES - 1 ? 1.25 - this.hurry[i] * 0.1 : this.hurry[i]; // in your way with nowhere to go: on, until there is a gap
    if (cruise > this.bendMax[i]) cruise = this.bendMax[i];
    const toWreck = this.wreckS - this.s[i];
    if (toWreck > -8 && toWreck < 80) cruise *= K.lookWreck; // everyone slows down to look
    let accel = style.accel * (1 - (v / Math.max(cruise, 1)) ** 4);

    if ((this.tick + i) % 4 === 0) this.look(i, car);
    const gap = this.seenGap[i], lead = this.seenLead[i];
    if (this.seenSlow[i] < 1e8) accel = Math.min(accel, (this.seenSlow[i] - v) * 1.4);

    if (gap < 1e8) {
      const want = K.nose + Math.max(0, v * style.gap * this.squeeze + (v * (v - lead)) / (2 * Math.sqrt(K.comfort * K.comfortBrake)));
      const q = want / Math.max(gap, 0.6);
      accel = Math.min(accel, K.comfort * (1 - (v / Math.max(cruise, 1)) ** 4 - q * q));
    }
    if (this.scare[i] > 0) accel = Math.min(accel, -K.scareBrake);
    // brake lights come on first, real slowing follows, so there is always a warning
    if (this.slip[i] > 0) accel = Math.min(accel, this.slip[i] > 0.8 ? -0.6 : -4);
    if (this.act[i] === STOMP) accel = Math.min(accel, this.actT[i] < 0.9 ? -0.5 : -4.5);
    accel = Math.max(accel, -K.hardestBrake);
    this.braking[i] = accel < -1.4 || this.slip[i] > 0 || this.act[i] === STOMP ? 1 : 0;
    this.speed[i] = Math.max(0, v + accel * dt);
    this.s[i] += this.speed[i] * dt;

    // stamping on the brakes: the wheels lock and the tail wags
    const locked = accel < -3.9 && v > 9 ? 1 : 0;
    this.skid[i] += (locked - this.skid[i]) * Math.min(1, dt * (locked ? 8 : 4));

    this.yaw[i] += this.skid[i] * K.fishtail * K.fishtailSpeed * Math.cos(this.clock * K.fishtailSpeed + this.phase[i]) * dt;

    // lane changes: blink first, then move over about two and a half seconds
    this.timer[i] -= dt;
    if (this.act[i]) this.fumble(i, dt, car);
    else if (this.moveT[i] > 0) {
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
        if (this.heard[i] > 0 ? this.squeezeIn(i, this.goal[i], car) : this.free(i, this.goal[i], car) && this.rng.next() > K.abort) { // now and then they change their mind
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
      const wall = this.road!.edge(this.s[i], this.d[i] < 0 ? -1 : 1) - this.halfWid[i] - 0.2;
      const near = clamp(laneCentre(this.lane[i]) + this.nudge[i] + (this.beside[i] ? roam * K.wanderNear : roam) + this.dodge[i], -wall, wall);
      const drift = (near - this.d[i]) * Math.min(1, dt * (Math.abs(this.dodge[i]) > 0.1 ? 2.6 : 0.8));
      this.d[i] += drift;
      this.yaw[i] += (Math.atan2(drift / dt, Math.max(v, 8)) - this.yaw[i]) * Math.min(1, dt * 6);
      if (this.timer[i] <= 0) {
        const stuck = gap < (lead < v * 0.6 ? 110 : 45) && lead < cruise - 1.5;
        this.timer[i] = this.rng.range(0.8, 2.2) * (this.kind[i] === SPEEDER ? 0.5 : 1);
        if (this.heard[i] <= 0 && (stuck || this.rng.next() < style.restless)) this.wantLane(i, car, this.rng.next() < 0.5 ? -1 : 1);
      }
    }
  }

  /** Is there room to move into this lane, without boxing in the road or the player? */
  private free(i: number, lane: number, car: Car, blind = false): boolean {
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
    if (blind && mask === 0) return true; // nobody else around: one car alone never closes the road
    if (this.bits(mask | (1 << lane) | (1 << this.lane[i])) > this.abreast) return false;
    if (blind) return true; // did not look for you
    // give the player about two seconds of warning
    const ds = car.pose.s - s;
    const reach = K.playerRoom + Math.max(0, car.u - this.speed[i]) * K.playerTime;
    return !(Math.abs(car.pose.d - laneCentre(lane)) < LANE_WIDTH * 0.8 && ds < 14 && ds > -14 - reach);
  }

  private watchPass(i: number, car: Car): void {
    let rel = this.s[i] - car.pose.s, side = this.d[i] - car.pose.d, closing = car.u - this.speed[i];
    if (this.town[i]) { if (Math.abs(rel) > 40 || Math.abs(side) > 40) { this.told[i] = 0; this.touched[i] = 0; this.side[i] = 0; return; } const a = car.pose.yaw - this.road!.at(car.pose.s, this.pt).psi, sn = Math.sin(a), cs = Math.cos(a), f = rel; rel = f * cs + side * sn; side = side * cs - f * sn; closing = car.u - this.speed[i] * Math.cos(this.yaw[i] - a); }
    const gap = Math.abs(side) - this.halfWid[i] - HALF_BODY;
    // Fire just before the cars are level, so the sound peaks as they pass.
    const lead = Math.abs(closing) * 0.07;
    const now = rel > lead ? 1 : rel < -lead ? -1 : 0;
    if (this.told[i] === 0 && this.side[i] !== 0 && now !== this.side[i] && Math.abs(closing) > 5 && gap < 5 && this.passCount < this.passes.length) {
      const p = this.passes[this.passCount++];
      p.side = side > 0 ? 1 : -1;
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
    let tyaw = p.psi + this.yaw[i], wide = this.halfWid[i];
    if (body) {
      // the height counts from its wheels, and those are on top when it lies on its roof
      const up = crash.upright[slot], tilt = Math.sqrt(Math.max(0, 1 - up * up)), tall = this.height[i], [ux, uz] = crash.roofward(slot);
      if (crash.y[slot] + Math.min(0, up) * tall - tilt * wide > 1.3) return; // flying over
      tx = crash.x[slot] + ux * tall / 2; tz = crash.z[slot] + uz * tall / 2; tyaw = crash.yaw(slot); // on its side it is as wide as it was tall
      if (Math.abs(ux * Math.cos(tyaw) + uz * Math.sin(tyaw)) > tilt * 0.7) wide = Math.abs(up) * wide + tilt * tall / 2;
    }
    const me = car.pose;
    if (!this.overlap(me.x, me.z, me.yaw, HALF_LENGTH, HALF_BODY, tx, tz, tyaw, this.halfLen[i], wide)) return;
    const h = this.hit; // normal points from the player to the other car
    const mass = this.massOf(i);
    // Forgiving hits: the player's car counts as heavier than it is, so it shoves cars aside and rolls on.
    const easy = car.forgive;
    const truck = this.bulky(i);
    const mine = car.tune.mass * (1 + (truck ? K.heavyTruck : K.heavy) * easy);
    const total = mine + mass;
    const way = this.town[i] ? tyaw : p.psi, fx = Math.sin(way), fz = -Math.cos(way), rx = Math.cos(way), rz = Math.sin(way), gx = Math.sin(p.psi), gz = -Math.cos(p.psi);
    const ovx = body ? crash.vx[slot] : fx * this.speed[i] + rx * this.across[i], ovz = body ? crash.vz[slot] : fz * this.speed[i] + rz * this.across[i];
    const ax = h.px - me.x, az = h.pz - me.z;
    const rvx = car.vx - car.yawRate * az - ovx;
    const rvz = car.vz + car.yawRate * ax - ovz;
    const into = rvx * h.nx + rvz * h.nz;
    const side = (this.town[i] ? Math.sign((tx - me.x) * rx + (tz - me.z) * rz) : Math.sign(this.d[i] - me.d)) || 1;
    this.touched[i] = 1;
    if (this.act[i]) { this.gone[i] = 2; this.signal[i] = 0; } // wakes up and goes back to its own lane
    if (this.rage[i] > 0) this.recoil[i] = this.level[i] === PSYCHO ? 0.8 : 1.2; else if (into > 0.3) this.provoke(i, 1, car);

    const back = body ? h.depth : h.depth * (mass / total);
    me.x -= h.nx * back;
    me.z -= h.nz * back;
    if (!body) {
      this.s[i] += (h.nx * gx + h.nz * gz) * (h.depth - back);
      this.d[i] += (h.nz * gx - h.nx * gz) * (h.depth - back);
    }
    const bomb = this.rage[i] > 0 && this.mode[i] === BOOM && !body && into > 6;
    if (bomb || into > K.hardHit + (truck ? K.easyHitTruck : K.easyHit) * easy) {
      // Too hard for simple physics: both cars become real 3D bodies this very step.
      car.wantsCrash = true;
      this.wake(i, road);
      if (bomb) { // somebody goes over: you, it, or both
        const who = this.chance.next(), way = Math.sign(me.d - this.d[i]) || 1;
        if (who < 0.45) crash.eager[0] = -way; if (who > 0.35) crash.eager[slot] = way;
        this.hurt[i] = Math.max(this.hurt[i], 1); this.boom = i + 1;
      } else if (easy > 0 && !truck) { // it peels off to the side instead of riding on your nose
        const push = (!this.town[i] && Math.abs(this.d[i]) > HALF_WIDTH - 2.5 ? -Math.sign(this.d[i]) : side) * mass * Math.min(into, 30) * K.shoveHard * easy;
        crash.push(slot, tx, 0.5, tz, rx * push, rz * push);
      }
      this.crashes++;
      car.registerHit(into, side);
      return;
    }
    car.scrape = Math.max(car.scrape, 0.5);
    const furious = this.rage[i] > 0 && !body, beside = h.nx * rx + h.nz * rz;
    const yours = Math.abs(beside) > 0.7 ? (car.vx * rx + car.vz * rz) * Math.sign(beside) > 0.4 : h.nx * fx + h.nz * fz > 0;
    const fresh = furious && this.shoved(i, into, yours, side);
    crash.rub(0, slot, me.x, me.z, me.yaw, h.px, 0.55, h.pz, -h.nx, -h.nz, -rvx, -rvz);
    // a loose car never rides along on your nose: the longer you push it, the harder it slews off to the open side
    if (body && !truck && Math.abs(beside) < 0.7 && (this.town[i] || this.s[i] > me.s) && car.u > 4) {
      this.rode[i] += STEP;
      const edge = this.road!.edge(this.s[i], side) - this.halfWid[i], way = Math.abs(this.d[i]) > edge - 0.6 && Math.sign(this.d[i]) === side ? -side : side;
      const aside = way * mass * Math.min(16, 6 + this.rode[i] * 35) * STEP;
      crash.push(slot, tx - fx * this.halfLen[i] * 0.35, 0.5, tz - fz * this.halfLen[i] * 0.35, rx * aside, rz * aside);
    }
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
    if (into > 1.2 || fresh) {
      const y = 0.55;
      if (into > 1.2) crash.dent(0, me.x, me.z, me.yaw, h.px, y, h.pz, -h.nx, -h.nz, j / mine, 0.6, slot, -rvx, -rvz);
      if (!furious || fresh) crash.dent(slot, tx, tz, tyaw, h.px, y, h.pz, h.nx, h.nz, fresh ? (yours ? Math.max(j / mass, 1.5) : 0.9) : j / mass, 0.6, 0, rvx, rvz);
    }
    if ((into > K.wakeAt && (yours || !furious)) || body) { // when it rams you it keeps its wheels under it
      if (!body) this.crashes++;
      this.wake(i, road);
      // and the car that was hit goes a little sideways, out of the way
      const aside = into > K.wakeAt && !truck ? (!this.town[i] && Math.abs(this.d[i]) > HALF_WIDTH - 2.5 ? -Math.sign(this.d[i]) : side) * mass * into * K.shove * easy : 0;
      crash.push(slot, h.px, 0.5, h.pz, -jx, -jz);
      if (aside) crash.push(slot, tx, 0.5, tz, rx * aside, rz * aside);
    } else {
      this.speed[i] = Math.max(0, this.speed[i] - (jx * fx + jz * fz) / mass);
      this.dodge[i] = side * 0.4;
    }
    car.registerHit(into, side);
  }

  /** a truck or box truck: heavy, tall, and nothing a car can toss around */
  bulky(i: number): boolean { return this.kind[i] === TRUCK || this.height[i] > 2.2; }

  /** a small hatchback is light, a minivan heavier than a sedan, and trucks are several times that */
  massOf(i: number): number { return this.kind[i] === TRUCK ? K.truckMass : this.bulky(i) ? K.boxMass * (this.halfLen[i] / 3.4) : (K.carMass + this.halfLen[i] * K.carMassLong) * (this.height[i] < 1.47 ? 0.92 : this.height[i] < 1.58 ? 0.7 : 1.2); }

  /** Turn a normally driving car into a 3D body, keeping its place and speed. */
  wake(i: number, road: Road): void {
    const slot = i + 1;
    if (this.crash.active[slot]) return;
    if (this.rage[i] > 0) this.turnTo(i, CHASE, 99); // a knock does not end it: once it rolls straight again it comes back
    const p = road.at(this.s[i], this.pt);
    const yaw = p.psi + this.yaw[i];
    const sh = this.shape;
    sh.halfWid = this.halfWid[i]; sh.halfLen = this.halfLen[i]; sh.height = this.height[i];
    sh.mass = this.massOf(i); sh.truck = this.bulky(i);
    const v = this.speed[i];
    this.crash.activate(slot, sh, p.x + Math.cos(p.psi) * this.d[i], p.z + Math.sin(p.psi) * this.d[i], yaw, Math.sin(yaw) * v, -Math.cos(yaw) * v, 0, this.s[i]);
    this.signal[i] = 0;
    this.moveT[i] = 0;
    this.act[i] = this.gone[i] = this.flash[i] = this.across[i] = 0;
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
    if (this.town[i]) this.speed[i] = Math.hypot(crash.vx[k], crash.vz[k]);
    if (crash.roofed(k)) { this.hurt[i] = Math.max(1, this.hurt[i]); this.hot[i] = 0; } // on its roof it is finished, and so is the sign up there
    if (this.hurt[i] >= 1) { this.wreck[i] = 3; return; }
    if (this.town[i]) { // rolls on in the nearest lane, or stays where it is
      if (crash.age[k] > 0.6 && crash.calm[k] > 0.8 && crash.upright[k] > 0.97 && Math.abs(crash.y[k]) < 0.12 && this.speed[i] < 9) { crash.release(k); if (this.hurt[i] > K.limpAt || !this.streets.adopt(i, road as Country, this.rng)) { this.wreck[i] = 3; this.timer[i] = 0; } }
      return;
    }
    const age = crash.age[k];
    const steady = crash.calm[k] > 0.6 && crash.upright[k] > 0.97 && crash.tumble[k] < 0.5 && Math.abs(this.yaw[i]) < 0.6 && Math.abs(crash.y[k]) < 0.12;
    if (age > 0.35 && steady && Math.abs(this.d[i]) < HALF_WIDTH) {
      crash.release(k);
      this.wreck[i] = this.hurt[i] > K.limpAt && this.rage[i] <= 0 ? 1 : 0;
      this.across[i] = 0; this.planD[i] = this.d[i];
      this.timer[i] = 5;
    } else if (age > 5 && this.speed[i] < 0.4) { this.wreck[i] = 3; if (this.rage[i] > 0) { this.relent(i); this.downed = i + 1; } } // sideways or on its roof: done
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
