// For each bend radius: the highest speed at which a driver who only has keys (left, right, nothing) still holds the
// lane. node tools/bends.ts
import { STEP } from '../src/sim/car.ts';
import type { PresetId } from '../src/sim/params.ts';
import { Road, type RoadPoint } from '../src/sim/road.ts';
import { MPH, idle, setup } from '../tests/helpers.ts';

/** 150 m straight, then a bend that tightens over 40 m and goes on for half a turn at most */
export class Bend extends Road {
  readonly r: number; private xs: number[] = []; private zs: number[] = []; private ps: number[] = [];
  constructor(r: number) { super(1, true); this.r = r; let x = 0, z = 0, p = 0; for (let s = 0; s < 1600; s += 0.5) { this.xs.push(x); this.zs.push(z); this.ps.push(p); const k = this.curve(s); p += k * 0.5; x += Math.sin(p) * 0.5; z -= Math.cos(p) * 0.5; } }
  private curve(s: number): number { const long = Math.min(260, this.r * Math.PI), a = Math.min(1, Math.max(0, (s - 150) / 40)), b = Math.min(1, Math.max(0, (190 + long - s) / 40)), t = Math.min(a, b); return (t * t * (3 - 2 * t)) / this.r; }
  override ensure(): void { /* all there */ }
  override at(s: number, out: RoadPoint): RoadPoint {
    if (!this.xs) return super.at(s, out);
    const f = Math.min(this.xs.length - 1.01, Math.max(0, s / 0.5)), i = Math.floor(f), t = f - i, m = (a: number[]): number => a[i] + (a[i + 1] - a[i]) * t;
    out.x = m(this.xs); out.z = m(this.zs); out.psi = m(this.ps); out.k = this.curve(s); return out;
  }
}
/** Widest drift from the middle lane. `brake`: seconds of braking just before the bend. */
export function drive(id: PresetId, r: number, mph: number, o: { brake?: number; gas?: number } = {}): { wide: number; s: number; mph: number; beta: number } {
  const road = new Bend(r), car = setup(id, mph, null), input = idle(), seen: number[] = [], p = { x: 0, z: 0, psi: 0, k: 0 }, long = 190 + Math.min(260, r * Math.PI);
  car.place(road, 60, 0, mph / MPH); let wide = 0, beta = 0, slowest = mph;
  for (let i = 0; i < 40 / STEP && car.pose.s < long; i++) {
    // where the car ends up in half a second if nothing changes, seen a tenth of a second late as a person does
    const v = Math.max(car.speed, 5), T = 0.5; road.at(car.pose.s, p);
    const head = Math.atan2(car.vx, -car.vz) - p.psi, h = Math.atan2(Math.sin(head), Math.cos(head)); road.at(car.pose.s + v * T * 0.6, p);
    seen.push(car.pose.d + h * v * T + 0.5 * (car.yawRate - p.k * v) * v * T * T); const e = seen[Math.max(0, seen.length - Math.round(0.1 / STEP))];
    input.steer = Math.abs(e) < 0.45 ? 0 : e > 0 ? -1 : 1;
    input.brake = o.brake && car.pose.s > 150 - v * 0.9 * o.brake && car.speed > 16 && car.pose.s < 150 ? 1 : 0;
    input.throttle = input.brake ? 0 : o.gas ?? (car.speed < mph / MPH ? 0.7 : 0.1);
    car.step(input, road); wide = Math.max(wide, Math.abs(car.pose.d)); beta = Math.max(beta, Math.abs(car.beta)); slowest = Math.min(slowest, car.speed * MPH);
    if (Math.abs(car.pose.d) > 5) break;
  }
  return { wide, s: car.pose.s, mph: slowest, beta: beta * 57.3 };
}
export const best = (id: PresetId, r: number, o = {}): number => { let top = 0; for (let v = 20; v <= 170; v += 5) { if (drive(id, r, v, o).wide > 2.6) break; top = v; } return top; };
if (process.argv[1]?.endsWith('bends.ts')) for (const id of ['grip', 'drift'] as const) {
  console.log(id); for (const r of [13, 34, 52, 90, 140, 170, 210, 250, 300, 1e6]) { const n = drive(id, r, 100); console.log(`  ${String(r).padStart(3)} m: holds ${best(id, r)} mph, on full gas ${best(id, r, { gas: 1 })}, braking 1 s first ${best(id, r, { brake: 1 })} | at 100 mph: ${n.wide.toFixed(1)} m off the middle, slip ${n.beta.toFixed(0)}`); }
}
