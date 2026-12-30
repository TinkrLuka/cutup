import type * as THREE from 'three/webgpu';
import { HALF_LENGTH, type Car, type Pose } from '../sim/car.ts';
import { K } from '../sim/knobs.ts';
import type { CameraTune } from '../sim/params.ts';
import { Country } from '../sim/country.ts';
import type { Road } from '../sim/road.ts';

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

/** highest the camera goes, metres above the road */
const TOP = 7;
const HERE = { x: 0, z: 0, psi: 0, k: 0 };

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
  private jolt = 0;
  /** looking around: turned sideways and up or down from the usual place, and seconds until it glides back */
  turnX = 0; turnY = 0; private held = 0; private ease = 0;
  /** swiped but not turned yet, so uneven swipe events do not show; and how long the swipe has only been slowing down */
  private dueX = 0; private dueY = 0; private rolling = 0; private size = 0; private peak = 0; private swiped = 0;
  /** looking back for as long as this is on: at once, no swing around the car */
  behind = false;
  /** the camera stays between the walls of this road */
  private road: Road | null = null; private roofs: Float32Array | null = null; private spot = { s: 0, d: 0 };

  /** Learns the walls of a road, and how high the camera may go where the road passes under itself. */
  follow(road: Road): void {
    this.road = road; this.roofs = null;
    if (!Number.isFinite(road.finish)) return;
    const n = Math.ceil(road.finish / 4) + 1, at = Array.from({ length: n }, (_, i) => ({ ...road.at(i * 4, HERE), y: road.height(i * 4), w: road.edge(i * 4, 1) }));
    const free = at.map((a) => at.reduce((low, b) => b.y - a.y > 5 && Math.hypot(a.x - b.x, a.z - b.z) < a.w + b.w ? Math.min(low, b.y - a.y) : low, 99));
    // the beams under a deck reach 3.9 m down. Known 12 m ahead and eased in, so the view sinks instead of jumping
    const low = free.map((_, i) => Math.min(TOP, ...free.slice(Math.max(0, i - 6), i + 7).map((f) => f - 4.3)));
    this.roofs = Float32Array.from(low, (_, i) => { const near = low.slice(Math.max(0, i - 3), i + 4); return near.reduce((a, b) => a + b, 0) / near.length; });
  }
  private roof(s: number): number { const [a, b] = (this.road as { tunnel?: (s: number) => [number, number] } | null)?.tunnel?.(s) ?? [0, 0]; if (s > a - 12 && s < b + 12) return 4.1 + 2.9 * clamp(Math.max(a - s, s - b) / 12, 0, 1); const r = this.roofs; if (!r) return TOP; const f = clamp(s / 4, 0, r.length - 1.001), i = Math.floor(f); return r[i] + (r[i + 1] - r[i]) * (f - i); }

  snap(): void { this.fresh = true; this.turnX = this.turnY = this.dueX = this.dueY = this.jolt = this.held = this.rolling = 0; }

  /** two fingers on the trackpad, in pixels; `ms` is when */
  look(dx: number, dy: number, ms: number): void {
    // A Mac keeps sending a swipe for a second or more after the fingers left, each step smaller than the last.
    // Fingers are never that even: many steps in a row without a bigger one means nobody is touching any more.
    const size = Math.hypot(dx, dy), paused = ms - this.swiped > 250 && size > 2; // the very end of a roll-on comes in single dots with gaps
    this.swiped = ms;
    if (paused || size > this.size * 1.04 + 0.6) { this.rolling = 0; this.peak = size; } else this.rolling++;
    this.size = size;
    const alone = this.rolling > 7 && (size < this.peak * 0.8 || size < 2);
    const part = alone ? Math.pow(0.72, this.rolling - 7) : 1; // fades out instead of stopping dead
    if (!alone) { this.held = 0.2; this.ease = 0; }
    this.dueX -= dx * 0.0042 * K.lookSpeed * part;
    this.dueY -= dy * 0.0028 * K.lookSpeed * part;
  }

  /** Between the walls, also in bends. Squeezed against one it climbs instead of sliding into the car. */
  /** how close the houses let the camera be, 1 as far as it likes */
  private town = 1;
  private inside(cam: THREE.PerspectiveCamera, pose: Pose, x: number, z: number): void {
    const { road, spot } = this;
    if (!road) return;
    if (road instanceof Country && road.inTown) { // over the pavement at most, never into a house
      const q = cam.position, wx = pose.x - x, wz = pose.z - z, side = { nx: 0, nz: 0 }; let t = 1;
      for (; t > 0.3; t -= 0.06) { road.project(x + (q.x - x) * t + wx, z + (q.z - z) * t + wz, 0, spot); if (road.wall(spot.s, spot.d, side) > -0.95) break; }
      this.town += (t - this.town) * (t < this.town ? 0.35 : 0.05); if (this.town < 0.995) { q.x = x + (q.x - x) * this.town; q.z = z + (q.z - z) * this.town; } return;
    }
    const ox = pose.x - x, oz = pose.z - z, p = cam.position, bx = x - p.x, bz = z - p.z, was = Math.hypot(bx, bz);
    road.project(p.x + ox, p.z + oz, pose.s - was * Math.cos(this.turnX) * (this.behind ? -1 : 1), spot);
    const most = Math.max(0.5, road.edge(spot.s, Math.sign(spot.d) || 1) - 0.35), over = clamp(spot.d, -most, most) - spot.d;
    if (!over) return;
    const at = road.at(spot.s, HERE); // project leaves s at the camera's own metre
    p.x += Math.cos(at.psi) * over; p.z += Math.sin(at.psi) * over;
    const nx = x - p.x, nz = z - p.z, now = Math.hypot(nx, nz), up = p.y - 0.8;
    if (now >= was) return;
    const far = Math.hypot(was, up), near = Math.min(far, Math.max(3.6, far * (0.5 + 0.5 * now / was))), high = Math.max(up, Math.min(this.roof(pose.s) - 0.8, Math.sqrt(Math.max(0, near * near - now * now))));
    p.y = 0.8 + high;
    cam.rotation.x -= Math.atan2(high, Math.max(0.4, now)) - Math.atan2(up, was);
    cam.rotation.y -= wrap(Math.atan2(nx, -nz) - Math.atan2(bx, -bz)) * smooth(now, 0.8, 4.5);
  }

  /** a car just went by close: a small push away from it */
  nudge(side: number, amount: number): void {
    this.nudgeX.v -= side * amount * K.camNudge;
    this.nudgeR.v += side * amount * K.camNudgeTilt;
  }

  hit(amount: number, side: number): void {
    this.kick.v += amount * K.camHit; this.jolt = Math.min(1.6, Math.max(this.jolt, amount));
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

    const wantFov = tune.fov + tune.speedFov * Math.pow(fast, 0.9) + push * K.camFovPush + car.nitro * K.nosView;
    this.fov = this.fresh ? wantFov : this.fov + (wantFov - this.fov) * (1 - Math.exp(-K.camFovSpeed * dt));
    this.fresh = false;

    // Very small, smooth buzz that only shows up at speed.
    const buzz = tune.shake * smooth(speed, K.shakeFrom, K.shakeFull);
    const t = this.time;
    this.jolt *= Math.exp(-7 * dt);
    this.held -= dt;
    const take = 1 - Math.exp(-32 * dt), moveX = this.dueX * take, moveY = this.dueY * take;
    this.dueX -= moveX; this.dueY -= moveY;
    this.turnX = wrap(this.turnX + moveX);
    this.turnY += moveY;
    if (this.held <= 0 && (this.turnX || this.turnY)) {
      this.ease = Math.min(1, this.ease + dt * 3);
      const k = Math.exp(-K.lookBack * this.ease * dt);
      this.turnX *= k; this.turnY *= k;
      if (Math.abs(this.turnX) + Math.abs(this.turnY) < 0.0005) this.turnX = this.turnY = 0;
    }
    const sx = buzz * K.shakeSide * (Math.sin(t * 41) + 0.6 * Math.sin(t * 67.3 + 1)) + this.jolt * 0.011 * K.camHitTilt * Math.sin(t * 83 + 2 * Math.sin(t * 31));
    const sy = buzz * K.shakeUp * (Math.sin(t * 47.7 + 2) + 0.6 * Math.sin(t * 73.1)) + this.jolt * 0.016 * K.camHitTilt * Math.sin(t * 97 + 2 * Math.sin(t * 37));

    const hood = this.mode === 'hood' && !crashed;
    if (hood) { this.turnX = clamp(this.turnX, -1.7, 1.7); this.turnY = clamp(this.turnY, -0.45, 0.45); } // a head turns, it does not circle the car
    const back = this.behind ? Math.PI : 0;
    const yaw = (hood ? pose.yaw + (back ? 0 : pose.steer * 0.06) : this.yaw) + this.turnX + back;
    const sn = Math.sin(yaw), cs = Math.cos(yaw);
    if (hood) {
      const f = back ? HALF_LENGTH + 0.05 : K.hoodX - push * 0.05; // looking back it sits on the boot lid's edge
      const side = nx * 0.18;
      cam.position.set(x + sn * f + cs * side, K.hoodY + pose.heave + pose.pitch * 0.42 + kick * 0.12, z - cs * f + sn * side);
      cam.rotation.set(-K.hoodDown - this.turnY + pose.pitch * (back ? -0.55 : 0.55) + sy, -yaw + sx, pose.roll * (back ? -0.45 : 0.45) + nr * 0.6, 'YXZ');
    } else {
      const dist = tune.distance + push + fast * K.camSpeedBack + this.high * K.crashBack;
      const height = tune.height + this.high * 0.8 - push * 0.13 + kick * 0.35;
      const side = nx - lean * K.camLean;
      // looked at from higher or lower: swing around the car at the same distance
      const base = Math.atan2(height - 0.8, dist);
      this.turnY = clamp(this.turnY, Math.min(0, 0.02 - base), Math.max(0, Math.min(1.1, Math.asin(clamp((this.roof(pose.s) - 0.8) / Math.hypot(height - 0.8, dist), 0, 1))) - base)); // from bumper height to almost straight above
      const up = base + this.turnY, far = Math.hypot(height - 0.8, dist), away = this.turnY ? Math.cos(up) * far : dist;
      cam.position.set(x - sn * away + cs * side, this.turnY ? 0.8 + Math.sin(up) * far : height, z + cs * away + sn * side);
      const down = Math.atan2(tune.height - K.camLookAt, tune.distance + K.camLookFar);
      const low = cam.aspect < 1 ? 0.12 : 0; // upright phone: lift the car above the pedals
      cam.rotation.set(-down - low - (this.turnY ? up - base : 0) + push * 0.02 + sy, -yaw + sx, -lean * K.camTilt + nr, 'YXZ');
      this.inside(cam, pose, x, z);
    }
    // a tall narrow screen would only show one lane: open the view until the road fits
    if (cam.aspect < 1.2) this.shown = (Math.atan(Math.max(Math.tan((this.fov * Math.PI) / 360), 0.5 / cam.aspect)) * 360) / Math.PI; else this.shown = this.fov;
    if (Math.abs(cam.fov - this.shown) > 0.002) { cam.fov = this.shown; cam.updateProjectionMatrix(); }
  }
}
