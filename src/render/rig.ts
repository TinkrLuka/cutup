import type * as THREE from 'three/webgpu';
import type { Car, Pose } from '../sim/car.ts';
import type { CameraTune } from '../sim/params.ts';

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const smooth = (v: number, a: number, b: number): number => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** Spring solved exactly for any frame time, so it behaves the same at 60 and 120 fps. */
class Spring {
  x = 0; v = 0;
  private w: number;
  private z: number;
  constructor(hz: number, damping: number) { this.w = hz * Math.PI * 2; this.z = Math.min(0.995, damping); }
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
  private push = new Spring(1.15, 0.72); // fore-aft reaction to power and brakes
  private lean = new Spring(1.4, 0.8);
  private nudgeX = new Spring(2.6, 0.42);
  private nudgeR = new Spring(3.1, 0.38);
  private kick = new Spring(3.4, 0.4);
  private time = 0;
  private fresh = true;
  private path = 0;
  private high = 0;

  snap(): void { this.fresh = true; }

  /** a car just went by close: a small push away from it */
  nudge(side: number, amount: number): void {
    this.nudgeX.v -= side * amount * 2.4;
    this.nudgeR.v += side * amount * 0.42;
  }

  hit(amount: number, side: number): void {
    this.kick.v += amount * 3.2;
    this.nudgeX.v -= side * amount * 3;
    this.nudgeR.v += side * amount * 0.6;
  }

  update(cam: THREE.PerspectiveCamera, pose: Pose, car: Car, tune: CameraTune, x: number, z: number, dt: number, crashed = false, lift = 0): void {
    this.time += dt;
    const speed = car.speed;
    const fast = smooth(speed, 8, 92);
    const travel = car.u > 3 ? car.beta * smooth(speed, 4, 12) : 0;
    // Look between where the car points and where it is going.
    // In a crash the car may be spinning: keep watching along its path instead.
    if (crashed && speed > 3) this.path = Math.atan2(car.vx, -car.vz);
    else if (!crashed) this.path = pose.yaw;
    const wantYaw = crashed ? this.path : pose.yaw + clamp(travel, -1.2, 1.2) * tune.swing;
    this.high += ((crashed ? 0.9 + Math.max(0, lift) * 0.6 : 0) - this.high) * (1 - Math.exp(-3 * dt));
    if (this.fresh) { this.yaw = wantYaw; this.push.x = this.push.v = this.lean.x = 0; }
    this.yaw += wrap(wantYaw - this.yaw) * (1 - Math.exp(-(crashed ? 2.2 : 6.5 + 5 * fast) * dt));

    const accel = clamp(car.ax, -14, 11);
    const push = this.push.step(accel * 0.062 * tune.motion, dt);
    const lean = this.lean.step(clamp(car.ay, -15, 15), dt);
    const nx = clamp(this.nudgeX.step(0, dt), -0.5, 0.5);
    const nr = clamp(this.nudgeR.step(0, dt), -0.07, 0.07);
    const kick = clamp(this.kick.step(0, dt), -0.4, 0.4);

    const wantFov = tune.fov + tune.speedFov * Math.pow(fast, 0.9) + push * 3.2;
    this.fov = this.fresh ? wantFov : this.fov + (wantFov - this.fov) * (1 - Math.exp(-5 * dt));
    this.fresh = false;

    // Very small, smooth buzz that only shows up at speed.
    const buzz = tune.shake * smooth(speed, 38, 95);
    const t = this.time;
    const sx = buzz * 0.0011 * (Math.sin(t * 41) + 0.6 * Math.sin(t * 67.3 + 1));
    const sy = buzz * 0.0013 * (Math.sin(t * 47.7 + 2) + 0.6 * Math.sin(t * 73.1));

    const hood = this.mode === 'hood' && !crashed;
    const yaw = hood ? pose.yaw + pose.steer * 0.06 : this.yaw;
    const sn = Math.sin(yaw), cs = Math.cos(yaw);
    if (hood) {
      const f = 0.62 - push * 0.05;
      const side = nx * 0.18;
      cam.position.set(x + sn * f + cs * side, 1.13 + pose.heave + pose.pitch * 0.42 + kick * 0.12, z - cs * f + sn * side);
      cam.rotation.set(-0.035 + pose.pitch * 0.55 + sy, -yaw + sx, pose.roll * 0.45 + nr * 0.6, 'YXZ');
    } else {
      const dist = tune.distance + push + fast * 0.35 + this.high * 1.6;
      const height = tune.height + this.high * 0.8 - push * 0.13 + kick * 0.35;
      const side = nx - lean * 0.012;
      cam.position.set(x - sn * dist + cs * side, height, z + cs * dist + sn * side);
      const down = Math.atan2(tune.height - 1.0, tune.distance + 2.5);
      cam.rotation.set(-down + push * 0.02 + sy, -yaw + sx, -lean * 0.0016 + nr, 'YXZ');
    }
    if (Math.abs(cam.fov - this.fov) > 0.002) { cam.fov = this.fov; cam.updateProjectionMatrix(); }
  }
}
