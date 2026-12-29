import { K } from './knobs.ts';
import { Car, HALF_BODY, HALF_LENGTH, type Controls } from './car.ts';
import { CrashWorld, WALL_HIT, type Shape } from './crash.ts';
import type { CarSpec, Tune } from './params.ts';
import type { Road, RoadPoint } from './road.ts';
import { MAX_TRAFFIC, Traffic } from './traffic.ts';

/** How much of a knock to your own car counts. Slow ones do little; from about 60 mph lost at once it is all of it. */
export const counted = (jolt: number): number => { const t = Math.max(0, Math.min(1, (jolt - K.softFrom) / Math.max(1, K.softFull - K.softFrom))); return 1 - K.softHits * (1 - t * t * (3 - 2 * t)); };

/** Everything that moves, stepped together 120 times a second. */
export class Sim {
  readonly road: Road;
  readonly car: Car;
  readonly traffic: Traffic;
  readonly crash: CrashWorld;
  /** scales how fast cars break. 0 = nothing breaks for good. */
  damage = 1;
  /** 0 = raw physics. 1 = you can shove cars aside, and hits do not throw you around as much. */
  forgive = 1;
  /** speed change of the biggest hit to the player this step, m/s */
  shock = 0;
  /** biggest hit of the crash going on now */
  private worst = 0;
  private jolt: Float64Array; private pt: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 };
  private shape: Shape = { halfWid: HALF_BODY, halfLen: HALF_LENGTH, height: 1.42, mass: 0, truck: false };

  static async create(road: Road, spec: CarSpec, tune: Tune, seed = 11): Promise<Sim> {
    return new Sim(road, new Car(spec, tune), await CrashWorld.create(MAX_TRAFFIC), seed);
  }

  private constructor(road: Road, car: Car, crash: CrashWorld, seed: number) {
    this.road = road; this.car = car; this.crash = crash;
    this.traffic = new Traffic(crash, seed);
    this.traffic.road = road;
    this.jolt = new Float64Array(crash.slots);
    car.canCrash = true;
  }

  get tumbling(): boolean { return this.crash.active[0] === 1; }

  reset(speed: number): void {
    this.crash.release(0);
    this.jolt[0] = 0;
    this.car.repair();
    this.car.wantsCrash = false;
    this.traffic.clearNear(this.car.pose.s);
    this.car.place(this.road, this.car.pose.s, 0, speed);
  }

  step(input: Controls): void {
    const { car, crash, road, traffic } = this;
    crash.begin();
    car.forgive = crash.forgive = this.forgive;
    this.shock = 0;
    if (crash.active[0]) this.tumble(input); else car.step(input, road);
    const w = car.wallDent;
    if (w.strength > 0) crash.dent(0, car.pose.x, car.pose.z, car.pose.yaw, w.x, 0.55, w.z, w.nx, w.nz, w.strength, 0.8, WALL_HIT, -car.vx, -car.vz);
    if (car.scrape > 0 && !crash.active[0]) this.alongWall();
    traffic.damage = this.damage;
    traffic.step(road, car);
    if (car.wantsCrash) {
      car.wantsCrash = false;
      this.shape.mass = car.tune.mass;
      crash.activate(0, this.shape, car.pose.x, car.pose.z, car.pose.yaw, car.vx, car.vz, car.yawRate, car.pose.s);
    }
    crash.canRight = car.hurt < 1 && !car.dead;
    crash.step(road, car.pose.s);
    traffic.spread(road);
    this.hurt();
    if (!crash.active[0]) this.worst = 0;
    this.worst = Math.max(this.worst, this.shock);
  }

  /** The side nearest the wall rubs along it. */
  private alongWall(): void {
    const { car, crash } = this, p = car.pose, sn = Math.sin(p.yaw), cs = Math.cos(p.yaw), side = Math.sign(p.d) || 1;
    const lean = Math.atan2(Math.sin(p.yaw - this.road.at(p.s, this.pt).psi), 1) * side, on = Math.max(-1, Math.min(1, lean * 12)) * HALF_LENGTH * 0.86; // nose or tail first
    crash.rub(0, WALL_HIT, p.x, p.z, p.yaw, p.x + sn * on + cs * side * HALF_BODY, 0.5, p.z - cs * on + sn * side * HALF_BODY, -Math.cos(this.pt.psi) * side, -Math.sin(this.pt.psi) * side, -car.vx, -car.vz);
  }

  private tumble(input: Controls): void {
    const { car, crash } = this;
    car.fromBody(crash.x[0], crash.z[0], crash.yaw(0), crash.vx[0], crash.vz[0], crash.yawRate[0], this.road);
    const age = crash.age[0];
    // your brake pedal still works while the crash plays out
    crash.brake[0] = Math.max(crash.brake[0], input.brake);
    const straight = car.speed < 6 || Math.abs(Math.atan2(car.v, car.u)) < K.backSlide;
    if (K.selfRight < 0.5 && crash.roofed(0)) car.dead = true; // on its top: finished, even if it rolls on
    const wheelsDown = crash.upright[0] > 0.96 && Math.abs(crash.y[0]) < 0.12;
    if (!car.dead && age > K.backAge - K.backEase * this.forgive && crash.calm[0] > K.backCalm - K.backCalmEase * this.forgive && wheelsDown && straight && crash.tumble[0] < K.backSpin) { crash.release(0); car.steady = K.hitHelpTime; if (this.worst > K.slowAt * 0.6) car.loose = K.afterTime; }
    else if (age > K.roofDead && (K.selfRight < 0.5 || car.hurt >= 1) && crash.upright[0] < 0.5 && crash.tumble[0] < 0.4) car.dead = true; // on its roof or side
  }

  /** Add up damage. Several small knocks in a row count as one bigger hit. */
  private hurt(): void {
    const { car, crash, traffic, jolt } = this;
    for (let i = 0; i < jolt.length; i++) jolt[i] *= K.joltFade;
    for (let n = 0; n < crash.impactCount; n++) {
      const h = crash.impacts[n];
      const old = jolt[h.slot];
      jolt[h.slot] += h.strength;
      const limit = h.slot ? K.lifeNpc : K.lifeYou * (1 + K.lifeEase * this.forgive);
      const eased = (v: number): number => h.slot ? v : v * counted(v);
      h.counts = h.slot ? 1 : counted(jolt[0]);
      const add = ((eased(jolt[h.slot]) / limit) ** K.hurtCurve - (eased(old) / limit) ** K.hurtCurve) * this.damage;
      if (h.slot === 0) {
        car.hurt += add;
        this.shock = Math.max(this.shock, h.strength);
        if (h.z < -1) car.pull = Math.max(-1, Math.min(1, car.pull + h.dx * h.strength * h.counts * K.bentWheel * this.damage));
        if (car.hurt >= 1) car.dead = true;
      } else traffic.hurt[h.slot - 1] += add * (traffic.rage[h.slot - 1] > 0 && h.by <= 0 ? 1 + 0.6 * K.rageWeak : 1); // angry cars break sooner, by you and by walls
    }
  }
}
