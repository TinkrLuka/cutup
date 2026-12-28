import type * as THREE from 'three/webgpu';
import type { Car, Pose } from '../sim/car.ts';
import { K } from '../sim/knobs.ts';
import type { CameraTune } from '../sim/params.ts';

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const smooth = (v: number, a: number, b: number): number => { const t = clamp((v - a) / Math.max(1e-6, b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** Spring solved exactly for any frame time, so it behaves the same at 60 and 120 fps. */
class Spring {
  x = 0; v = 0;
  private w = 1;
  private z = 0.5;
  set(hz: number, damping: number): void { this.w = Math.max(0.05, hz) * Math.PI * 2; this.z = Math.min(0.995, damping); }
  step(target: number, dt: number): number {
    const { w, z } = this;
    const e = Math.exp(-z * w * dt);
    const wd = w * Math.sqrt(1 - z * z);
    const c = Math.cos(wd * dt), s = Math.sin(wd * dt);
    const x0 = this.x - target;
    const b = (this.v + z * w * x0) / wd;
    this.x = target + e * (x0 * c + b * s);
    this.v = e * (this.v * c - ((w * w * x0 + z * w * this.v) / wd) * s);
    return this.x;
  }
}

/** Chase and hood cameras. Positions are tied to the blended car pose, so nothing can jitter against it. */
export class Rig {
  mode: 'chase' | 'hood' = 'chase';
  private yaw = 0;
  private fov = 60;
  private push = new Spring(); // fore-aft reaction to power and brakes
  private lean = new Spring();
  private nudgeX = new Spring();
  private nudgeR = new Spring();
  private kick = new Spring();
  private time = 0;
  private fresh = true;
  private shown = 60;
  private path = 0;
  private high = 0;

  snap(): void { this.fresh = true; }

  /** a car just went by close: a small push away from it */
  nudge(side: number, amount: number): void {
    this.nudgeX.v -= side * amount * K.camNudge;
    this.nudgeR.v += side * amount * K.camNudgeTilt;
  }

  hit(amount: number, side: number): void {
    this.kick.v += amount * K.camHit;
    this.nudgeX.v -= side * amount * K.camHitSide;
    this.nudgeR.v += side * amount * K.camHitTilt;
  }

  update(cam: THREE.PerspectiveCamera, pose: Pose, car: Car, tune: CameraTune, x: number, z: number, dt: number, crashed = false, lift = 0): void {
    this.time += dt;
    this.push.set(K.camPushHz, K.camPushDamp); this.lean.set(K.camLeanHz, K.camLeanDamp);
    this.nudgeX.set(K.camNudgeHz, K.camNudgeDamp); this.nudgeR.set(K.camNudgeHz * 1.2, K.camNudgeDamp * 0.9); this.kick.set(K.camHitHz, K.camHitDamp);
    const speed = car.speed;
    const fast = smooth(speed, 8, 92);
    const travel = car.u > 3 ? car.beta * smooth(speed, 4, 12) : 0;
    // Look between where the car points and where it is going.
    // In a crash the car may be spinning: keep watching along its path instead.
    if (crashed && speed > 3) this.path = Math.atan2(car.vx, -car.vz);
    else if (!crashed) this.path = pose.yaw;
    const wantYaw = crashed ? this.path : pose.yaw + clamp(travel, -K.camSwingMax, K.camSwingMax) * tune.swing;
    this.high += ((crashed ? K.crashUp + Math.max(0, lift) * K.crashUpAir : 0) - this.high) * (1 - Math.exp(-3 * dt));
    if (this.fresh) { this.yaw = wantYaw; this.push.x = this.push.v = this.lean.x = 0; }
    this.yaw += wrap(wantYaw - this.yaw) * (1 - Math.exp(-(crashed ? K.camTurnCrash : K.camTurn + K.camTurnFast * fast) * dt));

    const accel = clamp(car.ax, -14, 11);
    const push = this.push.step(accel * K.camPush * tune.motion, dt);
    const lean = this.lean.step(clamp(car.ay, -15, 15), dt);
    const nx = clamp(this.nudgeX.step(0, dt), -K.camNudgeMax, K.camNudgeMax);
    const nr = clamp(this.nudgeR.step(0, dt), -0.07, 0.07);
    const kick = clamp(this.kick.step(0, dt), -0.4, 0.4);

    const wantFov = tune.fov + tune.speedFov * Math.pow(fast, 0.9) + push * K.camFovPush;
    this.fov = this.fresh ? wantFov : this.fov + (wantFov - this.fov) * (1 - Math.exp(-K.camFovSpeed * dt));
    this.fresh = false;

    // Very small, smooth buzz that only shows up at speed.
    const buzz = tune.shake * smooth(speed, K.shakeFrom, K.shakeFull);
    const t = this.time;
    const sx = buzz * K.shakeSide * (Math.sin(t * 41) + 0.6 * Math.sin(t * 67.3 + 1));
    const sy = buzz * K.shakeUp * (Math.sin(t * 47.7 + 2) + 0.6 * Math.sin(t * 73.1));

    const hood = this.mode === 'hood' && !crashed;
    const yaw = hood ? pose.yaw + pose.steer * 0.06 : this.yaw;
    const sn = Math.sin(yaw), cs = Math.cos(yaw);
    if (hood) {
      const f = K.hoodX - push * 0.05;
      const side = nx * 0.18;
      cam.position.set(x + sn * f + cs * side, K.hoodY + pose.heave + pose.pitch * 0.42 + kick * 0.12, z - cs * f + sn * side);
      cam.rotation.set(-K.hoodDown + pose.pitch * 0.55 + sy, -yaw + sx, pose.roll * 0.45 + nr * 0.6, 'YXZ');
    } else {
      const dist = tune.distance + push + fast * K.camSpeedBack + this.high * K.crashBack;
      const height = tune.height + this.high * 0.8 - push * 0.13 + kick * 0.35;
      const side = nx - lean * K.camLean;
      cam.position.set(x - sn * dist + cs * side, height, z + cs * dist + sn * side);
      const down = Math.atan2(tune.height - K.camLookAt, tune.distance + K.camLookFar);
      const low = cam.aspect < 1 ? 0.12 : 0; // upright phone: lift the car above the pedals
      cam.rotation.set(-down - low + push * 0.02 + sy, -yaw + sx, -lean * K.camTilt + nr, 'YXZ');
    }
    // a tall narrow screen would only show one lane: open the view until the road fits
    if (cam.aspect < 1.2) this.shown = (Math.atan(Math.max(Math.tan((this.fov * Math.PI) / 360), 0.5 / cam.aspect)) * 360) / Math.PI; else this.shown = this.fov;
    if (Math.abs(cam.fov - this.shown) > 0.002) { cam.fov = this.shown; cam.updateProjectionMatrix(); }
  }
}
