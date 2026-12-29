// Does holding the steer key always turn the car? For each speed and pedal: how fast the nose turns after 0.25 s and
// 1 s (degrees a second), how far the car has moved sideways after 1 s, and the sideways pull it settles at (g).
import { Car, STEP } from '../src/sim/car.ts';
import { DEFAULT_TUNE, SPECS, type PresetId } from '../src/sim/params.ts';
const MPH = 2.236936, DEG = 180 / Math.PI;
export function turn(id: PresetId, mph: number, throttle: number, brake: number, before = 1): { early: number; rate: number; moved: number; g: number; least: number; beta: number; mph: number } {
  const car = new Car(SPECS[id], { ...DEFAULT_TUNE[id] }); car.place(null, 0, 0, mph / MPH); const i = { steer: 0, throttle, brake, handbrake: 0, analog: false };
  for (let t = 0; t < before; t += STEP) { car.step(i, null); if (brake || throttle) { const k = mph / MPH / Math.max(0.1, car.speed); car.vx *= k; car.vz *= k; for (let w = 0; w < 4; w++) car.wheelW[w] *= k; car.refresh(); } }
  const x = car.pose.x; i.steer = 1; let early = 0, least = 99, g = 0, n = 0, beta = 0; const steps = Math.round(1 / STEP);
  let moved = 0, rate = 0;
  for (let k = 0; k < steps * 2; k++) { if (car.speed < 3) break; car.step(i, null); const t = k * STEP, r = car.yawRate * DEG; if (k === Math.round(steps / 4)) early = r; if (k === steps - 1) { rate = r; moved = car.pose.x - x; } if (t > 0.4) { least = Math.min(least, r); g += car.ay / 9.81; n++; } beta = Math.max(beta, Math.abs(car.beta) * DEG); }
  return { early, rate, moved, g: g / Math.max(1, n), least, beta, mph: car.speed * MPH };
}
if (process.argv[1]?.endsWith('turn.ts')) for (const id of ['grip', 'drift'] as const) { console.log(id); for (const [name, th, br] of [['coast', 0, 0], ['gas', 1, 0], ['brake', 0, 1], ['both', 1, 1]] as const) console.log(name.padEnd(6), [15, 30, 50, 70, 100, 130, 170].map((m) => { const r = turn(id, m, th, br); return `${m}: ${r.early.toFixed(0)}/${r.rate.toFixed(0)} deg/s ${r.moved.toFixed(1)}m ${r.g.toFixed(2)}g`; }).join(' | ')); }
