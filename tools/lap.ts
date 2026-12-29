// How fast does a driver who only has keys get through a winding place without leaving the lanes?
// node tools/lap.ts loop 1 2 3      node tools/lap.ts pass 1 2 3
import { STEP } from '../src/sim/car.ts';
import { Part } from '../src/sim/endless.ts';
import { useLanes } from '../src/sim/road.ts';
import { loopPlan, passPlan } from '../src/sim/winding.ts';
import { MPH, idle, setup } from '../tests/helpers.ts';

useLanes(3, 3.4, 1.1);
const [what = 'loop', ...seeds] = process.argv.slice(2);
for (const seed of seeds.length ? seeds.map(Number) : [1, 2, 3]) for (const [hard, top] of [[7, 100], [10, 100], [14, 120]]) {
  const road = new Part(what === 'pass' ? passPlan(seed) : loopPlan(seed)), car = setup('grip', 60, null), p = { x: 0, z: 0, psi: 0, k: 0 }, seen: number[] = [], input = idle(); car.place(road, 20, 0, 60 / MPH);
  let wide = 0, slowest = 999, time = 0, touched = 0;
  for (; time < 200 && car.pose.s < road.length - 60; time += STEP) {
    const v = Math.max(car.speed, 5), T = 0.5; road.at(car.pose.s, p); const head = Math.atan2(car.vx, -car.vz) - p.psi, h = Math.atan2(Math.sin(head), Math.cos(head));
    let want = top / MPH; for (let a = 0; a < 110; a += 5) { const k = Math.abs(road.at(car.pose.s + a, p).k); if (k > 0.002) want = Math.min(want, Math.sqrt(hard / k + 2 * 7 * a)); }
    road.at(car.pose.s + v * T * 0.6, p); seen.push(car.pose.d + h * v * T + 0.5 * (car.yawRate - p.k * v) * v * T * T); const e = seen[Math.max(0, seen.length - Math.round(0.1 / STEP))];
    input.steer = Math.abs(e) < 0.45 ? 0 : e > 0 ? -1 : 1; input.brake = car.speed > want + 1 ? 1 : 0; input.throttle = input.brake ? 0 : car.speed < want ? 1 : 0.2;
    car.step(input, road); wide = Math.max(wide, Math.abs(car.pose.d)); slowest = Math.min(slowest, car.speed); if (Math.abs(car.pose.d) > 5.2) touched += STEP;
  }
  console.log(`${what} ${seed}, corners at up to ${hard} m/s2: mean ${((road.length - 80) / time * MPH).toFixed(0)} mph, slowest ${(slowest * MPH).toFixed(0)}, widest ${wide.toFixed(1)} m of 6.2, at a wall ${touched.toFixed(1)} s, whole place in ${time.toFixed(0)} s`);
}
