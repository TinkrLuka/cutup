import { Country } from './country.ts';
import { K } from './knobs.ts';
import type { CarNumbers, CarSpec, Tune } from './params.ts';
import { type Road, type RoadPoint, type RoadPos } from './road.ts';

export const STEP = 1 / 120;
const SUB = 4;
const RPM = 60 / (2 * Math.PI);
export const HALF_LENGTH = 2.32;
export const HALF_BODY = 0.95;

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const smooth = (v: number, a: number, b: number): number => {
  const t = clamp((v - a) / Math.max(1e-6, b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

export interface Controls {
  steer: number;
  throttle: number;
  brake: number;
  handbrake: number;
  /** Shift: swing the tail out and hold it there */
  drift?: number;
  /** E: open the nitrous bottle */
  nitro?: number;
  /** true when steering comes from a stick, which needs no key shaping */
  analog: boolean;
}

/** The part of the car that gets drawn. Kept twice so frames can blend between steps. */
export interface Pose {
  x: number; z: number; yaw: number;
  pitch: number; roll: number; heave: number;
  steer: number;
  s: number; d: number;
  spin: Float64Array;
}

const newPose = (): Pose => ({
  x: 0, z: 0, yaw: 0, pitch: 0, roll: 0, heave: 0, steer: 0, s: 0, d: 0, spin: new Float64Array(4),
});

function copyPose(from: Pose, to: Pose): void {
  to.x = from.x; to.z = from.z; to.yaw = from.yaw;
  to.pitch = from.pitch; to.roll = from.roll; to.heave = from.heave;
  to.steer = from.steer; to.s = from.s; to.d = from.d;
  to.spin.set(from.spin);
}

/** Extra tire grip while you hold the steer key: this share at any speed, and that much more when fast. The car's own numbers stay real. */
const STEER_HELP = 0.38, STEER_HELP_FAST = 0.22;
/** share of front braking given up for turning */
const BRAKE_TURN = 0.2;

/** how bent a wheel must be before it no longer turns, and the number for one that is not there any more */
export const JAMMED = 0.7, GONE = 2;
const BENT_TOE = 0.09;

export class Car {
  readonly pose = newPose();
  readonly prev = newPose();

  vx = 0; vz = 0; yawRate = 0;
  /** body-frame speeds, refreshed every step */
  u = 0; v = 0;
  /** body slip: angle between where the car points and where it travels */
  beta = 0;
  speed = 0;
  ax = 0; ay = 0;

  gear = 1; // -1 = reverse
  rpm = 900;
  load = 0; // engine load for sound, 0..1
  shifting = 0;
  limiter = 0;
  /** counts up on each upshift / downshift so sound and camera can notice */
  upshifts = 0;
  /** Shift drift, 0..1, and seconds of help left to straighten out after it */
  drift = 0; private back = 0;
  /** how much this bend asks of the tires while you steer into it, 0..1, and how far over the limit you are */
  private hold = 0; private bend = 0; private over = 0; private ease = 0;
  /** turbo pressure, 1 = full (10 psi). Two turbos take turns: the first builds early, the second joins near 4,500 rpm */
  boost = 0;
  downshifts = 0;
  /** nitrous flowing, 0..1; the sound, the flames and the camera follow it */
  nitro = 0;
  /** what is left in the bottle, 0..1. Fills up by itself, faster in a held drift. */
  bottle = 1; private spent = false;
  /** handbrake as pulled right now, 0..1 */
  lever = 0;

  steerInput = 0;
  throttle = 0;
  brake = 0;

  readonly wheelW = new Float64Array(4);
  readonly wheelLoad = new Float64Array(4);
  /** how much of its grip the road gives: 1 dry or wet, less on snow */
  slick = 1;
  /** combined slip per wheel, 1 = peak grip */
  readonly wheelSlip = new Float64Array(4);
  readonly wheelX = new Float64Array(4);
  readonly wheelZ = new Float64Array(4);

  /** seconds of reduced help after a hard hit, so big crashes really spin */
  dazed = 0;
  scrape = 0; // 0..1 this step
  hit = 0; // closing speed of a new impact this step
  hitSide = 0;
  wallHits = 0;
  /** set for one step when a hit is too hard for this simple model */
  wantsCrash = false;
  /** true when a crash world is there to take over */
  canCrash = false;
  /** 0 = raw physics, 1 = the car helps you stay straight after a hit */
  forgive = 0;
  /** seconds of that help left */
  steady = 0;
  /** seconds the tail stays loose after a big crash */
  loose = 0;
  /** damage, 1 = finished */
  hurt = 0;
  /** each wheel, front left to rear right: 0 straight, up to JAMMED bent and wobbling, from there on stuck against the car, GONE = torn off */
  readonly bust = new Float32Array(4);
  /** panels that came off: the wind gets into the holes, 0..1 */
  torn = 0;
  /** bent wheels pull to one side */
  pull = 0;
  dead = false;
  /** last hard touch with the barrier: world point and push direction, strength 0 when none */
  readonly wallDent = { x: 0, z: 0, nx: 0, nz: 0, strength: 0 };
  faults = 0;

  spec: CarSpec;
  tune: Tune;

  // suspension: lagged acceleration states
  private sx = 0; private sxv = 0;
  private sy = 0; private syv = 0;
  private sh = 0; private shv = 0;
  private released = 0;
  private gearHold = 0;
  private stopped = 0;
  private limitCut = 0;
  private pressed = 0; // time since the wall was touched
  private torquePeak = 1;
  private pt: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 };
  private pos: RoadPos = { s: 0, d: 0 };

  constructor(spec: CarSpec, tune: Tune) {
    this.spec = spec;
    this.tune = tune;
    this.setSpec(spec, tune);
  }

  /** Drive on these numbers from now on. Call it again after changing any of them. */
  use(numbers: CarNumbers): void { this.setSpec(numbers, numbers); }

  setSpec(spec: CarSpec, tune: Tune): void {
    this.spec = spec;
    this.tune = tune;
    let peak = 0;
    for (let i = 1; i <= 100; i++) {
      const p = this.torqueShape((i / 100) * spec.redline) * (i / 100) * (spec.redline / RPM);
      if (p > peak) peak = p;
    }
    this.torquePeak = 745.7 / peak; // Nm per hp
    const wheel = this.speed / spec.wheelRadius;
    for (let i = 0; i < 4; i++) this.wheelW[i] = wheel;
    if (this.gear > spec.gears.length) this.gear = spec.gears.length;
    if (this.gear > 0) this.gear = this.gearFor(this.speed);
  }

  private torqueShape(rpm: number): number {
    const t = this.spec.torque;
    const f = clamp(rpm / this.spec.redline, 0, 1) * (t.length - 1);
    const i = Math.min(Math.floor(f), t.length - 2);
    return t[i] + (t[i + 1] - t[i]) * (f - i);
  }

  private gearFor(speed: number): number {
    const { gears, wheelRadius, redline } = this.spec;
    const w = (speed / wheelRadius) * RPM;
    let g = 1;
    while (g < gears.length && w * gears[g - 1] > redline * 0.9) g++;
    return g;
  }

  /** Put the car on the road, rolling at the given speed. */
  place(road: Road | null, s: number, d: number, speed = 0, turn = 0): void {
    this.nitro = 0; this.bottle = 1; this.spent = false;
    const p = this.pose;
    if (road) {
      road.at(s, this.pt);
      p.yaw = this.pt.psi + turn;
      p.x = this.pt.x + Math.cos(this.pt.psi) * d;
      p.z = this.pt.z + Math.sin(this.pt.psi) * d;
    } else { p.x = 0; p.z = 0; p.yaw = 0; }
    p.s = s; p.d = d;
    p.pitch = p.roll = p.heave = p.steer = 0;
    this.vx = Math.sin(p.yaw) * speed;
    this.vz = -Math.cos(p.yaw) * speed;
    this.yawRate = this.beta = this.v = this.ax = this.ay = 0;
    this.u = this.speed = speed;
    this.sx = this.sxv = this.sy = this.syv = this.sh = this.shv = 0;
    this.steerInput = this.throttle = this.brake = 0;
    this.loose = this.steady = this.pressed = this.dazed = this.scrape = this.hit = this.shifting = this.stopped = 0;
    this.wheelSlip.fill(0);
    this.wheelW.fill(speed / this.spec.wheelRadius);
    this.gear = this.gearFor(speed);
    this.rpm = this.spec.idle;
    copyPose(p, this.prev);
  }

  step(input: Controls, road: Road | null): void {
    const dt = STEP;
    const { spec, tune, pose } = this;
    copyPose(pose, this.prev);
    this.hit = 0;
    this.scrape = 0;
    this.wallDent.strength = 0;
    if (this.dazed > 0) this.dazed = Math.max(0, this.dazed - dt);
    if (this.steady > 0) this.steady = Math.max(0, this.steady - dt);

    const L = spec.a + spec.b;
    const mass = tune.mass;
    const inertia = mass * spec.yawRadius * spec.yawRadius;
    const speedU = Math.max(Math.abs(this.u), 1);
    const forward = this.u > 3;
    const beta = forward ? Math.atan2(this.v, this.u) : 0;
    this.beta = beta; this.lever = input.handbrake;
    const slide = forward ? smooth(Math.abs(beta), K.slideFrom, K.slideFull) : 0;
    const awake = this.dazed > 0 ? 0.12 : 1;
    const worn = smooth(this.hurt, 0.2, 1); // scratches and dents are free, real damage is felt everywhere

    // ---- pedals: quick ramps that start on the very step the key is read
    const reverse = this.gear < 0;
    const wantGo = this.dead ? 0 : reverse ? input.brake : input.throttle;
    const wantStop = reverse ? input.throttle : input.brake;
    this.nitrous(input.nitro ?? 0, wantGo, dt);
    this.throttle += clamp(wantGo - this.throttle, -K.gasOff * dt, K.gasOn * dt);
    this.brake += clamp(wantStop - this.brake, -K.brakeOff * dt, K.brakeOn * dt);

    // ---- Shift drift: only while steering, comes in quickly, leaves gently
    const wantDrift = input.drift && forward && this.speed > K.shiftFrom && awake === 1 && (Math.abs(this.steerInput) > 0.15 || slide > 0.3) ? 1 : 0;
    if (wantDrift) this.back = K.shiftBack; else if (this.back > 0) this.back -= dt;
    this.drift += clamp(wantDrift - this.drift, -4 * dt, 6 * dt);
    const drift = this.drift, home = wantDrift ? 0 : clamp(this.back / K.shiftBack, 0, 1);

    // ---- steering
    const fast = smooth(speedU, K.fastFrom, K.fastTo);
    if (input.analog) {
      this.steerInput += clamp(input.steer - this.steerInput, -K.stickRate * dt, K.stickRate * dt);
    } else {
      const target = input.steer;
      const away = target !== 0 && target * this.steerInput >= 0;
      const rate = (away ? K.keyRate - K.keyRateFast * fast : K.backRate - K.backRateFast * fast) * tune.steerSpeed;
      this.steerInput += clamp(target - this.steerInput, -rate * dt, rate * dt);
    }
    const si = this.steerInput;
    const shaped = si * (K.smallSteer + (1 - K.smallSteer) * Math.abs(si)); // small inputs stay small

    const press = 0.5 * K.airDensity * spec.liftArea * speedU * speedU; // downforce, N
    // Bends: the tires bite harder the more the road turns, and more still when you lift or brake. Straights stay as they are.
    let bendK = 0;
    if (road && forward) {
      road.at(pose.s, this.pt); bendK = this.pt.k; road.at(pose.s + this.speed * 0.45, this.pt); if (Math.abs(this.pt.k) > Math.abs(bendK)) bendK = this.pt.k;
    }
    const need = speedU * speedU * Math.abs(bendK), into = clamp(this.steerInput * Math.sign(bendK) * 2.5, 0, 1) * (1 - slide);
    this.bend += (smooth(need / K.gravity, 0.15, 0.7) * into - this.bend) * (1 - Math.exp(-(into > this.bend ? 14 : 4) * dt));
    // Holding the steer key always turns the car: the tires get help for as long as you hold it, more at speed.
    const held = Math.abs(this.steerInput); this.hold += (held - this.hold) * (1 - Math.exp(-(held > this.hold ? 25 : 5) * dt));
    const aid = STEER_HELP + STEER_HELP_FAST * smooth(speedU, 20, 75), helped = 1 + aid * this.hold, bite = K.bendGrip + K.bendBite * Math.max(this.brake, 1 - this.throttle);
    const agile = this.slick * helped * (1 + K.fastGrip * fast + this.bend * bite); // a little extra bite at speed, so lane changes stay quick
    const cap = ((tune.grip * agile) / helped) * (1 + aid) * (K.gravity + press / mass); // rough cornering limit, m/s^2
    // faster than the bend allows: the car eases off by itself instead of ploughing into the wall
    const most = this.slick * tune.grip * (1 + aid) * (1 + K.fastGrip * fast + K.bendGrip) * (K.gravity + press / mass) * K.bendEdge;
    const past = bendK && !this.drift && !input.handbrake && slide < 0.5 ? clamp((need / most - 1) * 4 + 0.7, 0, 1) : 0; // the gas goes first, on its own
    this.ease += (past - this.ease) * (1 - Math.exp(-10 * dt));
    this.over = this.ease * Math.min(1, this.bend * 2.5); // real slowing only while you steer into it
    const under = (spec.alphaFront - spec.alphaRear) / cap; // extra steer per m/s^2
    const perAccel = L / (speedU * speedU) + under;
    const normalRange = Math.min(cap * perAccel * (K.lockUse + K.lockUseFast * fast) + 0.004, spec.maxLock) * tune.steerAmount;
    // Sliding: plenty of lock to catch it, only a little more to push it further.
    const catching = shaped * beta > 0;
    const range = normalRange + (Math.min(spec.maxLock, normalRange + (catching ? K.catchLock : K.pushLock)) - normalRange) * slide;
    // bent wheels tug at a hand that is off the wheel; whoever steers against them wins
    let steer = shaped * range + this.pull * normalRange * K.bentPull * (shaped * this.pull < 0 ? 1 - Math.min(1, Math.abs(shaped) * 2) : 1);

    // Gentle straightening: with the wheel released, settle parallel to the road.
    let settle = 0;
    this.released = Math.abs(input.steer) < 0.04 ? Math.min(1, this.released + dt / K.releaseTime) : 0;
    if (road && this.released > 0 && speedU > K.alignFrom && slide < 0.05 && awake === 1) {
      road.at(pose.s, this.pt);
      const err = wrap(this.pt.psi - (pose.yaw + beta));
      settle = clamp(err * K.alignGain * speedU, -K.alignMax, K.alignMax) * tune.straighten * this.released * smooth(speedU, K.alignFrom, K.alignFull);
      steer += settle * perAccel;
    }

    // Reference yaw rate from what the driver asked for, before slide help is added.
    const askAy = clamp(steer / perAccel, -cap, cap);
    const yawRef = (forward ? askAy : steer * this.u * Math.abs(this.u) / L) / speedU;

    if (forward) {
      const travel = Math.atan2(this.v + spec.a * this.yawRate, this.u);
      steer += travel * tune.counterSteer * slide * awake;
    }
    steer = clamp(steer, -spec.maxLock, spec.maxLock);
    pose.steer += clamp(steer - pose.steer, -K.wheelTurn * dt, K.wheelTurn * dt);

    // ---- help moments. Limited on purpose: they can be overpowered.
    let help = 0;
    if (forward) {
      const calm = (1 - slide) * (1 - drift) * (1 - K.brakeLoosens * input.handbrake);
      help += clamp((yawRef - this.yawRate) * K.yawGain, -K.yawMax, K.yawMax) * (tune.stability + K.fastSteady * smooth(speedU, K.fastSteadyFrom, K.fastSteadyTo) * Math.min(1, tune.stability * 2)) * calm;
      if (slide > 0) {
        // In a slide, steering picks the drift angle and throttle keeps it alive.
        const hold = K.driftIdle + (1 - K.driftIdle) * this.throttle;
        const want = -shaped * spec.slideAngle * hold;
        const pathRate = this.ay / Math.max(this.speed, 6);
        const pull = (beta - want) * K.driftGain - (this.yawRate - pathRate) * K.driftDamp;
        help += clamp(pull, -K.driftMax, K.driftMax) * tune.driftHelp * slide * (1 - drift) * (1 - home) * (1 - K.driftBrake * input.handbrake);
      }
      if (drift > 0 || home > 0) {
        // Shift held: steering picks the angle, gas deepens it. Let go: the angle melts away along the way you travel.
        const want = -clamp(this.steerInput, -1, 1) * K.shiftAngle * (K.shiftOff + (1 - K.shiftOff) * this.throttle) * drift, pathRate = this.ay / Math.max(this.speed, 6);
        const pull = (beta - want) * K.driftGain * 1.6 - (this.yawRate - pathRate) * K.driftDamp * 1.5;
        help += clamp(pull, -K.driftMax * 1.6, K.driftMax * 1.6) * K.shiftHelp * Math.max(drift, home * smooth(Math.abs(beta), 0.01, 0.08));
      }
      if (this.steady > 0) {
        // Just been hit: like a road car's stability control, pull the nose back to where the car is going.
        const back = beta * K.hitAlign - (this.yawRate - yawRef) * K.hitCalm;
        help += clamp(back, -K.hitHelpMax, K.hitHelpMax) * this.forgive * Math.min(1, this.steady * 2) * (this.loose > 0 ? 1 - K.afterSlide : 1) * (1 - 0.8 * input.handbrake);
      }
      help *= smooth(this.speed, K.helpFrom, K.helpFull) * awake;
    }

    // ---- wheel loads from the leaning body
    const h = spec.cgHeight;
    const total = mass * K.gravity;
    const shiftX = (mass * this.sx * h) / L;
    const shiftY = (mass * this.sy * h) / spec.track;
    const frontAxle = Math.max(0, (total * spec.b) / L + press * K.aeroFront - shiftX);
    const rearAxle = Math.max(0, (total * spec.a) / L + press * (1 - K.aeroFront) + shiftX);
    const load = this.wheelLoad;
    const df = clamp(shiftY * spec.rollFront, -frontAxle / 2, frontAxle / 2);
    const dr = clamp(shiftY * (1 - spec.rollFront), -rearAxle / 2, rearAxle / 2);
    load[0] = frontAxle / 2 + df; load[1] = frontAxle / 2 - df;
    load[2] = rearAxle / 2 + dr; load[3] = rearAxle / 2 - dr;

    const worst = Math.max(this.bust[0], this.bust[1], this.bust[2], this.bust[3]);
    if (worst > 0) {
      help *= 1 - 0.55 * Math.min(1, worst); // no computer drives a car straight on a broken axle
      for (let i = 0; i < 4; i++) {
        const b = this.bust[i];
        if (b >= GONE) { load[i] *= 0.8; if (this.speed > 3) this.scrape = Math.max(this.scrape, 0.55); } // that corner slides on bare metal
        else if (b > 0 && b < JAMMED) { const hop = Math.sin(pose.spin[i]) * b; load[i] *= 1 + hop * 0.7; this.shv += hop * Math.min(1, this.speed / 25) * 1.1 * dt * 60 * 0.03; } // hops once a turn
      }
    }
    this.drivetrain(input, slide, dt);

    // ---- tires, at 480 Hz
    const H = dt / SUB;
    const R = spec.wheelRadius;
    const w = this.wheelW;
    const nominal = total / 4;
    const ratio = this.gear < 0 ? -spec.gears[0] * 0.95 : spec.gears[this.gear - 1];
    const clutch = this.shifting > 0 || input.handbrake > 0.5 ? 0 : 1;
    const engineT = clutch ? this.engineTorque() * ratio * K.driveLoss * (1 - this.ease) : 0;
    const engineI = clutch * spec.engineInertia * ratio * ratio;
    const brakeForce = this.brake * mass * spec.brakeDecel * K.brakeForce * tune.brakes * (1 - 0.3 * worn);
    const cs = Math.cos(pose.steer);
    const sn = Math.sin(pose.steer);
    const half = spec.track / 2;
    if (this.loose > 0) this.loose = Math.max(0, this.loose - dt);
    const tail = (this.loose > 0 ? 1 - 0.3 * K.afterSlide * Math.min(1, this.loose * 2) : 1) * (1 - K.shiftLoose * drift); // tail still loose after a crash, or let go on purpose
    const loosen = 1 - (1 - 1 / helped) * input.handbrake; // the handbrake is for sliding: no steering help for the rear then
    let sumX = 0;
    let sumY = 0;

    for (let n = 0; n < SUB; n++) {
      const sy = Math.sin(pose.yaw);
      const cy = Math.cos(pose.yaw);
      const u = this.vx * sy - this.vz * cy;
      const v = this.vx * cy + this.vz * sy;
      let fx = 0;
      let fy = 0;
      let mz = help * inertia;

      for (let i = 0; i < 4; i++) {
        const front = i < 2;
        const ox = front ? spec.a : -spec.b;
        const oy = i & 1 ? half : -half;
        const cl = u - this.yawRate * oy;
        const ct = v + this.yawRate * ox;
        const wl = front ? cl * cs + ct * sn : cl;
        // a bent wheel points outward a little: it rubs sideways and tugs the car to its side
        const bad = this.bust[i], stuck = bad >= JAMMED, toe = bad > 0 && !stuck ? (i & 1 ? 1 : -1) * bad * BENT_TOE : 0;
        const wt = (front ? -cl * sn + ct * cs : ct) - wl * toe;
        const Fz = load[i];
        const vref = Math.max(Math.abs(wl), 3);
        const mu = (1 - 0.16 * worn) * tune.grip * agile * (front ? 1 : tune.rearGrip * tail * loosen)
          * (1 - spec.loadSensitivity * clamp(Fz / nominal - 1, -1, 1.5)) * (bad >= GONE ? 0.5 : stuck ? 0.6 : 1 - 0.4 * bad);
        const peak = mu * Fz;
        const ap = front ? spec.alphaFront : spec.alphaRear;
        const kx = 1 / (vref * spec.slipPeak);
        const ky = 1 / (vref * ap);
        const ny = -wt * ky;
        let nx = (w[i] * R - wl) * kx;
        let gain = (peak * this.curve(nx, ny)) * kx; // N per m/s of slip speed

        // torque on this wheel
        const share = front ? spec.frontDrive : 1 - spec.frontDrive;
        const latUse = Math.min(1, Math.abs(ny));
        const spare = Math.max(K.minSide, Math.sqrt(1 - latUse * latUse));
        let drive = stuck ? 0 : engineT * share * 0.5;
        if (drive * ratio > 0) {
          const plain = spec.tractionStraight + (spec.tractionSlide - spec.tractionStraight) * slide;
          const tc = plain - Math.max(0, plain - 0.99) * this.nitro * (1 - slide); // nitro is let in only as fast as the tires can take it
          const lim = peak * R * tc * (tc > 1.1 ? 1 : spare);
          drive = clamp(drive, -lim, lim);
        }
        const I = spec.wheelInertia + (share > 0 ? engineI * share * 0.5 : 0);
        let stop = brakeForce * (front ? spec.brakeFront : 1 - spec.brakeFront) * 0.5 * R;
        stop = Math.min(stop, peak * R * K.abs * spare * (front ? 1 - BRAKE_TURN * this.hold : 1)); // ABS, and it leaves the front tires room to steer
        if (bad > 0) stop += stuck ? 1e6 : bad * bad * peak * R * 0.35; // rubs on the arch, or does not turn at all
        if (!front) stop += input.handbrake * tune.handbrake * mass * K.handbrakeForce * R;

        // Solve wheel speed implicitly so stiff tires can never blow up.
        const den = I + H * gain * R * R;
        let next = (I * w[i] + H * (drive + gain * wl * R)) / den;
        const maxStop = (H * stop) / den;
        next = Math.abs(next) <= maxStop ? 0 : next - Math.sign(next) * maxStop;
        w[i] = next;

        nx = (next * R - wl) * kx;
        gain = peak * this.curve(nx, ny);
        // a broken corner drags, but it must never take the steering away: it still holds sideways, and it turns the car less the more you steer
        const broken = stuck || bad >= GONE, Fl = gain * nx * (broken ? (0.8 - 0.4 * Math.min(1, Math.abs(shaped))) * (0.4 + 0.6 * smooth(this.speed, 2, 11)) : 1);
        const Ft = broken ? Math.max(gain, peak * this.curve(0, ny) * 0.85) * ny : gain * ny;
        const X = front ? Fl * cs - Ft * sn : Fl;
        const Y = front ? Fl * sn + Ft * cs : Ft;
        fx += X;
        fy += Y;
        mz += ox * Y - oy * X * (bad > 0 ? 1 - 0.85 * Math.min(1, Math.abs(shaped) * 1.5) : 1);
        if (n === SUB - 1) this.wheelSlip[i] = Math.sqrt(nx * nx + ny * ny) * Math.min(1, this.speed / 3 + Math.abs(next * R) / 6);
      }

      // differentials
      if (input.handbrake < 0.5) {
        this.lock(2, 3, spec.diffLock);
        if (spec.frontDrive > 0) {
          this.lock(0, 1, spec.diffLock * 0.5);
          const c = spec.centreLock * 0.5;
          const gap = (w[0] + w[1] - w[2] - w[3]) * 0.5;
          w[0] -= gap * c; w[1] -= gap * c; w[2] += gap * c; w[3] += gap * c;
        }
      }

      const drag = 0.5 * K.airDensity * spec.dragArea * tune.drag * (1 + 0.25 * worn + 0.7 * this.torn) * this.speed;
      const roll = K.rollingDrag * total / Math.max(this.speed, 2);
      // eased off by itself in a bend, or pushed along by the gas in a held drift: along the way it travels, not the nose
      const along = (mass * (-K.bendSlow * this.over + 9 * K.shiftKeep * drift * this.throttle * Math.min(1, Math.abs(beta) * 2.5))) / Math.max(this.speed, 4);
      fx += along * u; fy += along * v;
      fx -= (drag + roll) * u;
      fy -= (drag * K.sideDrag + roll) * v;
      const axb = fx / mass;
      const ayb = fy / mass;
      sumX += axb;
      sumY += ayb;
      this.vx += (axb * sy + ayb * cy) * H;
      this.vz += (-axb * cy + ayb * sy) * H;
      this.yawRate += (mz / inertia) * H;
      pose.x += this.vx * H;
      pose.z += this.vz * H;
      pose.yaw += this.yawRate * H;
      this.speed = Math.hypot(this.vx, this.vz);
    }
    this.ax = sumX / SUB;
    this.ay = sumY / SUB;

    for (let i = 0; i < 4; i++) {
      pose.spin[i] += w[i] * dt;
      const ox = i < 2 ? spec.a : -spec.b;
      const oy = i & 1 ? half : -half;
      this.wheelX[i] = pose.x + Math.sin(pose.yaw) * ox + Math.cos(pose.yaw) * oy;
      this.wheelZ[i] = pose.z - Math.cos(pose.yaw) * ox + Math.sin(pose.yaw) * oy;
    }

    if (road) {
      // Nose against the wall at low speed: throttle swings the car back down the road.
      if (this.pressed > 0) {
        this.pressed -= dt;
        if (this.speed < 22 && this.dazed <= 0 && (this.throttle > 0.2 || this.speed > 5) && this.gear > 0) {
          road.at(pose.s, this.pt);
          const turnTo = clamp(wrap(this.pt.psi - pose.yaw) * 3, -2, 2);
          this.yawRate += (turnTo - this.yawRate) * Math.min(1, K.unstick * dt);
        }
      }
      this.barriers(road, inertia);
    }
    this.refresh();
    this.suspension(dt);

    if (!Number.isFinite(pose.x + pose.z + pose.yaw + this.yawRate + this.speed + this.rpm + this.sx + this.sy)) {
      this.faults++;
      this.place(road, Number.isFinite(this.prev.s) ? this.prev.s : 100, 0, 20);
    }
  }

  /** Recompute body-frame speeds after anything changes the velocity. */
  refresh(): void {
    const sy = Math.sin(this.pose.yaw);
    const cy = Math.cos(this.pose.yaw);
    this.u = this.vx * sy - this.vz * cy;
    this.v = this.vx * cy + this.vz * sy;
    this.speed = Math.hypot(this.vx, this.vz);
  }

  /**
   * Tire force curve divided by slip: rises smoothly, peaks at 1, then falls
   * softly to the "grip while sliding" value. One circle covers braking,
   * power and cornering together.
   */
  private curve(nx: number, ny: number): number {
    const q = nx * nx + ny * ny;
    const bell = 2 / (1 + q); // equals 2p/(1+p^2) divided by p
    if (q <= 1) return bell;
    const tail = this.tune.slideGrip;
    return tail / Math.sqrt(q) + (1 - tail) * bell;
  }

  private lock(i: number, j: number, amount: number): void {
    const w = this.wheelW;
    if (this.bust[i] >= JAMMED || this.bust[j] >= JAMMED) return; // the shaft to that wheel is broken
    const half = (w[i] - w[j]) * 0.5 * amount;
    w[i] -= half;
    w[j] += half;
  }

  /** An empty bottle has to fill to a fifth and the key be let go before it flows again: no stutter at the bottom. */
  private nitrous(key: number, gas: number, dt: number): void {
    if (this.bottle <= 0) this.spent = true;
    if (!key && this.bottle > 0.2) this.spent = false;
    const flows = key > 0 && gas > 0.3 && this.gear > 0 && !this.dead && !this.spent;
    this.nitro += ((flows ? 1 : 0) - this.nitro) * (1 - Math.exp(-(flows ? 9 : 14) * dt)); if (!flows && this.nitro < 0.01) this.nitro = 0;
    this.bottle = clamp(this.bottle + (flows ? -1 / (K.nosTime * this.spec.bottleTime) : (1 + (K.nosDrift - 1) * this.drift) / (K.nosFill * this.spec.bottleFill)) * dt, 0, 1);
  }

  private engineTorque(): number {
    const { spec, tune } = this;
    if (this.limitCut > 0) return 0;
    const full = this.torqueShape(this.rpm) * this.torquePeak * tune.power * (1 + K.nosPower * spec.bottlePower * this.nitro) * (1 - K.hurtPower * Math.max(0, Math.min(1, (this.hurt - 0.12) / 0.88)));
    if (this.hurt > 0.55 && Math.sin(this.pose.spin[2] * 0.37) + Math.sin(this.pose.spin[2] * 0.113) > 2.6 - this.hurt * 1.6) return 0; // coughs
    const drag = K.engineBrake * this.torquePeak * tune.power * (this.rpm / spec.redline);
    if (this.rpm <= spec.idle * 1.05 && this.throttle < 0.02) return 0;
    return full * (1 - spec.boostHelp * (1 - this.boost)) * this.throttle - drag * (1 - this.throttle);
  }

  /** The FD's two turbos: pressure up from 1,800 rpm, a dip while the second one is let in, then full again. */
  private turbos(dt: number): void {
    const r = (this.rpm / this.spec.redline) * 8000, first = clamp((r - 1400) / 1400, 0, 1), dip = 0.2 * Math.max(0, 1 - Math.abs(r - 4500) / 380);
    const want = this.dead ? 0 : first * (1 - dip) * clamp(this.throttle * 1.15 - 0.1, 0, 1);
    // builds in about a quarter second, blown off much faster. A shift only loses a little.
    const speed = want > this.boost ? 6.5 : this.shifting > 0 ? 1.5 : 14;
    this.boost += (want - this.boost) * (1 - Math.exp(-speed * dt));
  }

  private drivetrain(input: Controls, slide: number, dt: number): void {
    const { spec } = this;
    const w = this.wheelW;
    const n = spec.gears.length;
    const f = spec.frontDrive;
    const driven = Math.abs((w[0] + w[1]) * 0.5 * f + (w[2] + w[3]) * 0.5 * (1 - f)) * RPM;
    const ground = (this.speed / spec.wheelRadius) * RPM;

    // reverse: hold brake at a standstill
    if (this.gear > 0 && this.speed < 0.6 && input.brake > 0.4 && input.throttle < 0.1) {
      this.stopped += dt;
      if (this.stopped > 0.25) { this.gear = -1; this.stopped = 0; this.throttle = 0; this.brake = 0; }
    } else if (this.gear < 0 && input.throttle > 0.1 && this.u > -0.8) {
      this.gear = 1; this.throttle = 0; this.brake = 0;
    } else this.stopped = 0;

    const ratio = this.gear < 0 ? spec.gears[0] : spec.gears[this.gear - 1];
    const wheelRpm = driven * ratio;
    if (this.shifting > 0) this.shifting = Math.max(0, this.shifting - dt);
    if (this.limitCut > 0) this.limitCut -= dt;
    if (this.gearHold > 0) this.gearHold -= dt;

    // The engine spins freely when the clutch is open, else follows the wheels.
    const open = input.handbrake > 0.5;
    const slip = this.gear === 1 || this.gear === -1 || open
      ? spec.idle + (spec.launchRpm - spec.idle) * this.throttle * (open ? 1.6 : 1) : spec.idle;
    const target = open ? Math.max(slip, Math.min(wheelRpm, spec.redline)) : Math.max(wheelRpm, slip);
    const follow = this.shifting > 0 ? K.revShift : open ? 9 : K.revFollow;
    this.rpm += (Math.min(target, spec.redline * 1.03) - this.rpm) * (1 - Math.exp(-follow * dt));
    this.limiter = Math.max(0, this.limiter - dt * 6);
    if (this.rpm > spec.redline && this.throttle > 0.2 && this.limitCut <= 0) {
      this.limitCut = K.limiterCut;
      this.limiter = 1;
    }
    const cut = this.shifting > 0 || this.limitCut > 0;
    this.load = cut ? 0 : this.throttle;
    this.turbos(dt);

    if (this.gear > 0 && this.shifting <= 0 && this.gearHold <= 0 && !open) {
      const groundRpm = ground * ratio;
      const spinning = wheelRpm > groundRpm * 1.22 + 250;
      // Hold gears through slides so revs stay up and power stays smooth.
      const upAt = spec.redline * (Math.min(0.99, K.upBase + K.upGas * this.throttle));
      const useful = this.gear < n ? ground * spec.gears[this.gear] : 0;
      const canUp = slide > 0.3 || spinning
        ? wheelRpm > spec.redline * 0.985 && useful > spec.redline * 0.5
        : wheelRpm > upAt;
      if (this.gear < n && canUp) {
        this.gear++;
        this.shifting = spec.shiftTime;
        this.gearHold = K.holdUp;
        this.upshifts++;
      } else if (this.gear > 1) {
        const lower = ground * spec.gears[this.gear - 2];
        const downAt = spec.redline * (this.throttle > 0.8 ? K.kickDown : K.downBase + K.downBrake * this.brake);
        if (lower < downAt) {
          this.gear--;
          this.shifting = spec.shiftTime * 0.8;
          this.gearHold = K.holdDown;
          this.downshifts++;
        }
      }
    }
  }

  private suspension(dt: number): void {
    const { spec, tune, pose } = this;
    const soft = Math.sqrt(tune.softness);
    const wp = (2 * Math.PI * spec.pitchHz) / soft;
    const wr = (2 * Math.PI * spec.rollHz) / soft;
    const z = spec.damping;
    this.sxv += (wp * wp * (this.ax - this.sx) - 2 * z * wp * this.sxv) * dt;
    this.sx += this.sxv * dt;
    this.syv += (wr * wr * (this.ay - this.sy) - 2 * z * wr * this.syv) * dt;
    this.sy += this.syv * dt;
    const squash = -K.squash * Math.min(1.6, (this.speed / 70) ** 2) * tune.softness;
    this.shv += (wp * wp * (squash - this.sh) - 2 * z * wp * this.shv) * dt;
    this.sh += this.shv * dt;
    pose.pitch = clamp(this.sx * K.pitchLook * tune.softness, -K.pitchMax, K.pitchMax); // nose up under power
    pose.roll = clamp(this.sy * K.rollLook * tune.softness, -K.rollMax, K.rollMax); // leans out of the turn
    pose.heave = clamp(this.sh, -0.07, 0.07);
  }

  /** Copy the state of the car's 3D body while a crash plays out. */
  fromBody(x: number, z: number, yaw: number, vx: number, vz: number, yawRate: number, road: Road): void {
    const { pose } = this;
    copyPose(pose, this.prev);
    this.hit = this.scrape = 0;
    this.wallDent.strength = 0;
    pose.x = x; pose.z = z;
    pose.yaw += wrap(yaw - pose.yaw);
    this.vx = vx; this.vz = vz; this.yawRate = yawRate;
    this.ax = this.ay = 0;
    this.refresh();
    this.beta = this.u > 3 ? Math.atan2(this.v, this.u) : 0;
    road.project(x, z, pose.s, this.pos);
    pose.s = this.pos.s; pose.d = this.pos.d;
    pose.steer *= 0.97;
    pose.pitch = pose.roll = pose.heave = 0;
    this.sx = this.sxv = this.sy = this.syv = 0;
    this.throttle = this.load = this.steerInput = this.boost = 0;
    this.rpm += ((this.dead ? 0 : this.spec.idle) - this.rpm) * 0.02;
    for (let i = 0; i < 4; i++) { this.wheelW[i] = this.u / this.spec.wheelRadius; pose.spin[i] += this.wheelW[i] * STEP; }
    this.wheelSlip.fill(Math.min(3, Math.abs(this.v) * 0.4));
  }

  repair(): void { this.bust.fill(0); this.torn = 0; this.hurt = this.pull = 0; this.dead = false; }

  /** Push the car with a hit at a world point. Returns nothing; velocities change. */
  impulse(px: number, pz: number, jx: number, jz: number, turn: number): void {
    const { pose, tune, spec } = this;
    this.vx += jx / tune.mass;
    this.vz += jz / tune.mass;
    const rx = px - pose.x;
    const rz = pz - pose.z;
    this.yawRate += ((rx * jz - rz * jx) / (tune.mass * spec.yawRadius * spec.yawRadius)) * turn;
    this.yawRate = clamp(this.yawRate, -7, 7);
  }

  private face = { nx: 0, nz: 0 };
  private barriers(road: Road, inertia: number): void {
    const { pose, tune } = this;
    road.project(pose.x, pose.z, pose.s + this.speed * STEP * 0.9, this.pos);
    pose.s = this.pos.s;
    pose.d = this.pos.d;
    const town = road instanceof Country && road.inTown ? road : null, face = this.face;
    let half = 0;
    if (town) { half = town.wall(pose.s, pose.d, face); if (half > 2.6) return; } // metres to the wall, whichever way it lies
    else { half = road.edge(pose.s, pose.d < 0 ? -1 : 1); if (Math.abs(pose.d) < half - 2.6) return; }
    road.at(pose.s, this.pt);
    if (town) { this.pt.psi = Math.atan2(face.nz, face.nx); this.pt.k = 0; } // along the wall, with the wall on the right
    let nx = Math.cos(this.pt.psi), nz = Math.sin(this.pt.psi);
    const sy = Math.sin(pose.yaw);
    const cy = Math.cos(pose.yaw);
    let deepest = 0;
    let px = 0;
    let pz = 0;
    const side = town ? 1 : Math.sign(pose.d);
    for (let i = 0; i < 4; i++) {
      const lx = (i < 2 ? 1 : -1) * HALF_LENGTH;
      const ly = (i & 1 ? 1 : -1) * HALF_BODY;
      const ox = sy * lx + cy * ly;
      const oz = -cy * lx + sy * ly;
      const along = ox * nz - oz * nx; // distance along the road from the car centre
      let over = 0;
      if (town) { town.project(pose.x + ox, pose.z + oz, pose.s, this.pos); over = -town.wall(this.pos.s, this.pos.d, face); if (over > deepest) { nx = face.nx; nz = face.nz; } }
      else over = (pose.d + ox * nx + oz * nz + 0.5 * this.pt.k * along * along * -1) * side - half;
      if (over > deepest) { deepest = over; px = pose.x + ox; pz = pose.z + oz; }
    }
    if (deepest <= 0) return;
    // move out, then bounce the touching corner
    pose.x -= nx * side * deepest;
    pose.z -= nz * side * deepest;
    if (town) { this.pt.psi = Math.atan2(nz, nx); town.project(pose.x, pose.z, pose.s, this.pos); pose.s = this.pos.s; pose.d = this.pos.d; } else pose.d -= side * deepest;
    const rx = px - pose.x;
    const rz = pz - pose.z;
    const cvx = this.vx - this.yawRate * rz;
    const cvz = this.vz + this.yawRate * rx;
    const into = (cvx * nx + cvz * nz) * side;
    this.scrape = clamp(this.speed / 40, 0.15, 1);
    // Rubbing along costs speed, and the wall turns the nose back down the road.
    const rub = Math.max(0, 1 - (K.wallRub * STEP) / Math.max(this.speed, 5));
    this.vx *= rub;
    this.vz *= rub;
    let off = wrap(this.pt.psi - pose.yaw);
    if (town) { if (Math.abs(off) > Math.PI / 2) off = wrap(off + Math.PI); if (Math.abs(off) > 1.1) off = 0; } // either way along it; head-on it does not turn you
    if (this.dazed <= 0) this.yawRate += clamp(off * K.wallSteer - this.yawRate * K.wallCalm, -5, 5) * STEP * K.wallPull;
    this.pressed = 0.2;
    if (into <= 0) return;
    if (this.canCrash && into > K.wallHard + K.wallEasy * this.forgive) { this.wantsCrash = true; this.registerHit(into, side); return; }
    const arm = rx * nz - rz * nx;
    const e = into > 3 ? K.wallSpring : K.wallSpringSoft;
    const hard = smooth(into, 7, 15);
    const turn = (K.wallTurn + K.wallTurnHard * hard) * (1 - 0.5 * this.forgive);
    const j = ((1 + e) * into) / (1 / tune.mass + (arm * arm * turn) / inertia);
    const tx = Math.sin(this.pt.psi);
    const tz = -Math.cos(this.pt.psi);
    const slip = cvx * tx + cvz * tz;
    const jt = -Math.sign(slip) * Math.min(K.wallScrape * j, Math.abs(slip) * tune.mass * 0.4);
    this.impulse(px, pz, -nx * side * j + tx * jt, -nz * side * j + tz * jt, turn);
    this.registerHit(into, side);
    if (into > 1.5) { const w = this.wallDent; w.x = px; w.z = pz; w.nx = -nx * side; w.nz = -nz * side; w.strength = into; }
    this.wallHits++;
  }

  registerHit(closing: number, side: number): void {
    if (closing > 0.8) this.steady = K.hitHelpTime;
    if (closing > 1.2 && closing > this.hit) { this.hit = closing; this.hitSide = side; }
    if (closing > 9 && !this.canCrash) this.dazed = Math.max(this.dazed, Math.min(1.6, closing * 0.09));
  }
}
