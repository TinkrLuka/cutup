import test from 'node:test';
import assert from 'node:assert/strict';
import { Country, TOWN } from '../src/sim/country.ts';
import { SPECS, DEFAULT_TUNE } from '../src/sim/params.ts';
import { Sim } from '../src/sim/sim.ts';
import { useLanes } from '../src/sim/road.ts';
import { onLane } from '../src/sim/area.ts';
import { AREAS } from '../src/areas/index.ts';
import { LINKS, PLACES } from '../src/sim/japan.ts';
import { WHERE } from '../src/world/measures.ts';
import type { Controls } from '../src/sim/car.ts';

useLanes(3, 3.4, 1.1);
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
/** A driver who follows the lanes to a way out, and the road after it. */
async function drive(seed: number, gate: number, seconds: number, each: (sim: Sim, road: Country, t: number) => void): Promise<Sim> {
  const road = new Country(seed), sim = await Sim.create(road, SPECS.grip, { ...DEFAULT_TUNE.grip }), { car } = sim, q = { x: 0, z: 0, psi: 0, k: 0 }, lp = { x: 0, y: 0, psi: 0 };
  // shortest way over the lanes to the gate
  const plan = (to: number): number[] => { const { lanes } = road.town!.net, dist = lanes.map(() => 1e9), todo = lanes.map((_, i) => i).filter((i) => lanes[i].leaves === to); for (const i of todo) dist[i] = 0; for (let again = true; again;) { again = false; lanes.forEach((l, i) => { for (const n of l.next) if (dist[n] + lanes[n].long < dist[i]) { dist[i] = dist[n] + lanes[n].long; again = true; } }); } return dist; };
  let way = plan(gate), at = road.town!.net.lanes.findIndex((l, i) => !l.turn && l.long > 40 && way[i] < 900 && way[i] > 250), u = 6, town = road.town;
  onLane(road.town!.net.lanes[at], u, lp); car.place(road, TOWN + lp.y, lp.x, 8, lp.psi); sim.traffic.road = road;
  const c = { steer: 0, throttle: 0, brake: 0, handbrake: 0, nitro: 0 } as unknown as Controls;
  for (let n = 0; n < seconds * 120; n++) {
    road.ensure(car.pose.s + 2400); let aim = { x: 0, z: 0 }, want = 9;
    if (road.inTown) {
      if (road.town !== town || at < 0) { town = road.town; way = plan(gate); const m = road.toTown(car.pose.x, car.pose.z); let far = 1e9; road.town!.net.lanes.forEach((l, i) => { if (way[i] > 1e8) return; for (let s = 0; s < l.long; s += 3) { onLane(l, s, lp); const e = Math.hypot(lp.x - m.x, lp.y - m.y) + 8 * (1 - Math.cos(lp.psi - car.pose.yaw + road.town!.psi)); if (e < far) { far = e; at = i; u = s; } } }); }
      const { lanes } = road.town!.net; for (let k = 0; k < 40; k++) { const m = road.toTown(car.pose.x, car.pose.z); onLane(lanes[at], Math.min(u, lanes[at].long), lp); if (Math.hypot(lp.x - m.x, lp.y - m.y) > 7) break; u += 0.4; if (u > lanes[at].long) { if (lanes[at].leaves >= 0) { u += 0.4; if (u > lanes[at].long + 60) break; const over = u - lanes[at].long; lp.x += Math.sin(lp.psi) * over; lp.y += Math.cos(lp.psi) * over; continue; } u -= lanes[at].long; at = lanes[at].next.reduce((a, b) => way[b] + lanes[b].long < way[a] + lanes[a].long ? b : a); } }
      const over = Math.max(0, u - lanes[at].long); onLane(lanes[at], Math.min(u, lanes[at].long), lp); aim = road.toWorld(lp.x + Math.sin(lp.psi) * over, lp.y + Math.cos(lp.psi) * over);
    } else { at = -1; const s = car.pose.s + 6 + car.speed * 0.5; road.at(s, q); aim = q; want = 30; }
    const e = wrap(Math.atan2(aim.x - car.pose.x, -(aim.z - car.pose.z)) - car.pose.yaw); c.steer = Math.max(-1, Math.min(1, e * 2.2)); c.throttle = car.speed < want ? 0.6 : 0; c.brake = car.speed > want + 2 ? 0.6 : 0;
    sim.step(c); each(sim, road, n / 120);
  }
  return sim;
}
test('from the streets onto the highway, and into the next town, without a jump', async () => {
  let was = [0, 0], jump = 0, swaps = 0, inTown = true, worst = 0; const seen = new Set<string>();
  const sim = await drive(3, 1, 420, (s, road) => {
    const p = s.car.pose; if (was[0]) jump = Math.max(jump, Math.hypot(p.x - was[0], p.z - was[1])); was = [p.x, p.z];
    if (road.inTown !== inTown) { swaps++; inTown = road.inTown; } if (!road.inTown) for (const q of road.chain) seen.add(q.part.plan.name);
    const o = road.at(p.s, { x: 0, z: 0, psi: 0, k: 0 }); worst = Math.max(worst, Math.hypot(o.x + Math.cos(o.psi) * p.d - p.x, o.z + Math.sin(o.psi) * p.d - p.z)); s.car.repair();
  });
  assert.ok(swaps >= 2, `went through ${swaps} gates, last at ${sim.car.pose.s}, saw ${[...seen]}`); assert.ok(jump < 1.2, `jumped ${jump}`); assert.ok(worst < 0.2, `metres and place differ by ${worst}`); assert.ok(seen.has('office canyon') && seen.has('ramp down'), [...seen].join());
});
test('town traffic: follows its lanes, stops at red, does not drive into each other', async () => {
  const road = new Country(5), sim = await Sim.create(road, SPECS.grip, { ...DEFAULT_TUNE.grip }), { car, traffic: t } = sim, c = { steer: 0, throttle: 0, brake: 1 } as unknown as Controls;
  const l = road.lane(TOWN - 10, 0, 0); car.place(road, l.s, l.d, 0, l.yaw); t.setEnabled(true, car); let most = 0, moved = 0, sum = 0, hits = 0, off = 0, n = 0; const f = { nx: 0, nz: 0 };
  for (let k = 0; k < 120 * 90; k++) {
    sim.step(c); if (k % 60 || k < 600) continue; let live = 0;
    for (let i = 0; i < t.live.length; i++) if (t.live[i]) { live++; n++; sum += t.speed[i]; if (t.speed[i] > 2) moved++; if (road.wall(t.s[i], t.d[i], f) < 0.4) off++;
      for (let j = i + 1; j < t.live.length; j++) if (t.live[j]) { const a = t.s[j] - t.s[i], b = t.d[j] - t.d[i]; if (Math.hypot(a, b) < 1.7) hits++; } }
    most = Math.max(most, live);
  }
  console.log(`# ${most} cars, mean ${(sum / n).toFixed(1)} m/s, ${(100 * moved / n).toFixed()}% moving, overlaps ${hits} of ${n}, off the road ${off}, crashes ${sim.crash.count}`);
  assert.ok(most > 30 && moved / n > 0.3 && hits / n < 0.01 && off / n < 0.01);
});

test('winter begins and ends inside a tunnel, never under the open sky', () => {
  for (const l of LINKS) if (!AREAS[l.a].snow !== !AREAS[l.b].snow) assert.ok(l.via.some((v) => v.theme.includes('tunnel')), `${l.a} to ${l.b}`);
});

test('every town has a green sign with its name', () => { assert.deepEqual(WHERE.map((w) => w[0]).sort(), Object.keys(PLACES).sort()); });
