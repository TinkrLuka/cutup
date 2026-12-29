import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Endless } from '../src/sim/endless.ts';
import { DEFAULT_TUNE, SPECS } from '../src/sim/params.ts';
import { useLanes } from '../src/sim/road.ts';
import { Sim } from '../src/sim/sim.ts';

test('osaka: traffic drives through the whole part without getting stuck', async () => {
  useLanes(3, 3.4, 1.1);
  const road = new Endless(3, 'osaka canal'), part = road.lib.find((p) => p.plan.name === 'osaka canal')!, sim = await Sim.create(road, SPECS.grip, { ...DEFAULT_TUNE.grip }), { car, traffic } = sim;
  assert.ok(part.street && part.street[0] < 300 && part.street[1] > 840, 'street level found');
  car.place(road, 60, 0, 20); traffic.setEnabled(true, car);
  const still = new Map<number, number>(); let seen = 0, passed = 0, longest = 0;
  // the player rolls along like everyone else, held in the middle lane
  for (let i = 0; i < 120 * 60 && car.pose.s < part.length; i++) {
    const p = road.at(car.pose.s + 12, { x: 0, z: 0, psi: 0, k: 0 }), e = Math.atan2(p.x - car.pose.x, -(p.z - car.pose.z)) - car.pose.yaw;
    let gap = 1e9; for (let j = 0; j < traffic.live.length; j++) if (traffic.live[j] && Math.abs(traffic.d[j] - car.pose.d) < 2.4 && traffic.s[j] > car.pose.s) gap = Math.min(gap, traffic.s[j] - car.pose.s);
    const want = Math.min(24, Math.max(0, gap - 10) * 0.7);
    road.ensure(car.pose.s + 2400); sim.step({ steer: Math.max(-1, Math.min(1, Math.atan2(Math.sin(e), Math.cos(e)) * 3)), throttle: car.speed < want ? 0.7 : 0, brake: car.speed > want + 2 ? 0.6 : 0, handbrake: 0, analog: true });
    if (i % 12) continue;
    for (let j = 0; j < traffic.live.length; j++) {
      if (!traffic.live[j] || traffic.s[j] < 0 || traffic.s[j] > part.length) { still.delete(j); continue; }
      seen++; if (traffic.s[j] > part.street[0] && traffic.s[j] < part.street[1]) passed++;
      const t = traffic.speed[j] < 1 ? (still.get(j) ?? 0) + 1 : 0; still.set(j, t); longest = Math.max(longest, t);
    }
  }
  assert.ok(car.pose.s >= part.length, `the player got through, stopped at ${car.pose.s.toFixed(0)}`);
  assert.ok(seen > 500 && passed > 300, `cars on the street: ${passed} of ${seen}`);
  assert.ok(longest < 80, `a car stood still for ${longest / 10} s`);
});
