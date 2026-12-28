import { Car, HALF_BODY, HALF_LENGTH, type Controls } from './car.ts';
import { CrashWorld, type Shape } from './crash.ts';
import type { CarSpec, Tune } from './params.ts';
import type { Road } from './road.ts';
import { MAX_TRAFFIC, Traffic } from './traffic.ts';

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
  private jolt: Float64Array;
  private shape: Shape = { halfWid: HALF_BODY, halfLen: HALF_LENGTH, height: 1.42, mass: 0, truck: false };

  static async create(road: Road, spec: CarSpec, tune: Tune, seed = 11): Promise<Sim> {
    return new Sim(road, new Car(spec, tune), await CrashWorld.create(MAX_TRAFFIC), seed);
  }

  private constructor(road: Road, car: Car, crash: CrashWorld, seed: number) {
    this.road = road; this.car = car; this.crash = crash;
    this.traffic = new Traffic(crash, seed);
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
    if (w.strength > 0) crash.dent(0, car.pose.x, car.pose.z, car.pose.yaw, w.x, 0.55, w.z, w.nx, w.nz, w.strength, 0.8);
    traffic.step(road, car);
    if (car.wantsCrash) {
      car.wantsCrash = false;
      this.shape.mass = car.tune.mass;
      crash.activate(0, this.shape, car.pose.x, car.pose.z, car.pose.yaw, car.vx, car.vz, car.yawRate);
    }
    crash.step(road, car.pose.s);
    traffic.spread(road);
    this.hurt();
  }

  private tumble(input: Controls): void {
    const { car, crash } = this;
    car.fromBody(crash.x[0], crash.z[0], crash.yaw(0), crash.vx[0], crash.vz[0], crash.yawRate[0], this.road);
    const age = crash.age[0];
    // your brake pedal still works while the crash plays out
    crash.brake[0] = Math.max(crash.brake[0], input.brake);
    const straight = car.speed < 6 || Math.abs(Math.atan2(car.v, car.u)) < 0.6;
    const wheelsDown = crash.upright[0] > 0.96 && Math.abs(crash.y[0]) < 0.12;
    if (!car.dead && age > 0.45 - 0.2 * this.forgive && crash.calm[0] > 0.3 - 0.15 * this.forgive && wheelsDown && straight && crash.tumble[0] < 1.2) { crash.release(0); car.steady = 1.3; }
    else if (age > 2.5 && crash.upright[0] < 0.5 && crash.tumble[0] < 0.4) car.dead = true; // on its roof or side
  }

  /** Add up damage. Several small knocks in a row count as one bigger hit. */
  private hurt(): void {
    const { car, crash, traffic, jolt } = this;
    for (let i = 0; i < jolt.length; i++) jolt[i] *= 0.955;
    for (let n = 0; n < crash.impactCount; n++) {
      const h = crash.impacts[n];
      const old = jolt[h.slot];
      jolt[h.slot] += h.strength;
      const limit = h.slot ? 15 : 21 * (1 + 0.3 * this.forgive);
      const add = ((jolt[h.slot] / limit) ** 1.7 - (old / limit) ** 1.7) * this.damage;
      if (h.slot === 0) {
        car.hurt += add;
        this.shock = Math.max(this.shock, h.strength);
        if (h.z < -1) car.pull = Math.max(-1, Math.min(1, car.pull + h.dx * h.strength * 0.05 * this.damage));
        if (car.hurt >= 1) car.dead = true;
      } else traffic.hurt[h.slot - 1] += add;
    }
  }
}
