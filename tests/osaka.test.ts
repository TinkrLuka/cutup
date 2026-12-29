import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DECK, Endless, Part } from '../src/sim/endless.ts';
import { OSAKA } from '../src/sim/osakaPlan.ts';
import { DEFAULT_TUNE, SPECS } from '../src/sim/params.ts';
import { Rng } from '../src/sim/rng.ts';
import { useLanes } from '../src/sim/road.ts';
import { Sim } from '../src/sim/sim.ts';
import { osakaHouses, osakaShape } from '../src/world/osakaShape.ts';
import { Shape } from '../src/world/shape.ts';

const visit = (seed: number, lean = 0): Part => new Part(OSAKA.make(new Rng(seed), lean));
interface Raw { place: number[]; pos: number[]; index: number[] }
const shapes = (part: Part): { name: string; raw: Raw }[] => {
  const all = ['concrete', 'metal', 'lamps'].map((name) => ({ name, shape: new Shape(part) })); osakaShape(part, osakaHouses(part), all[0].shape, all[1].shape, all[2].shape, (shape, name) => all.push({ name, shape }));
  return all.map(({ name, shape }) => ({ name, raw: shape as unknown as Raw }));
};

test('osaka: every layout starts and ends right, and no two are alike', () => {
  const seen = new Set<string>();
  for (let seed = 1; seed <= 300; seed++) for (const lean of [-0.7, 0, 0.7]) {
    const p = visit(seed, lean), o = p.plan.osaka!, end = { x: 0, z: 0, psi: 0, k: 0 }, tell = `seed ${seed}, lean ${lean}`;
    assert.equal(p.length % 34, 0, tell); assert.ok(p.length > 750 && p.length < 1500, `${tell}: ${p.length} m`);
    for (const s of [0, p.length]) { assert.ok(Math.abs(p.height(s) - DECK) < 0.01 && Math.abs(p.slope(s)) < 0.002, tell); p.at(s, end); assert.ok(Math.abs(end.k) < 1e-6, tell); }
    assert.ok(Math.abs(lean + p.turned) <= 0.75, `${tell}: ends at ${(lean + p.turned).toFixed(2)}`);
    assert.ok(p.street![0] <= o.from + 2 && p.street![1] >= o.to - 2, `${tell}: street ${p.street}, houses ${o.from} to ${o.to}`);
    assert.ok(o.figures.length >= 3 && o.arcades.length + o.dragons.length > 0, tell);
    // nothing stands in something else
    const holes = [...o.arcades, ...o.canals.flatMap((c) => c.cross)]; for (const s of [...o.bridges, ...o.figures.map((f) => f.s), ...p.plan.street!.crossings.map((c) => c.at)]) assert.ok(!holes.some(([a, b]) => s > a - 8 && s < b + 8), `${tell}: something at ${s}`);
    for (const c of o.canals) for (const [a, b] of c.cross) { p.at(a, end); assert.ok(Math.abs(end.k) < 1e-6, tell); p.at(b, end); assert.ok(Math.abs(end.k) < 1e-6, `${tell}: crossing on a bend`); }
    if (!lean) seen.add(JSON.stringify([p.plan.pieces, o]));
  }
  assert.equal(seen.size, 300);
});

test('osaka: nothing hangs or stands in the way of the cars, on any layout', () => {
  let most = 0, longest = 0; visit(1);
  for (let seed = 1; seed <= 24; seed++) {
    const t = performance.now(), part = visit(seed), all = shapes(part); longest = Math.max(longest, performance.now() - t);
    let corners = 0; for (const { name, raw: { place, pos, index } } of all) {
      corners += place.length / 3; for (const v of pos) if (!Number.isFinite(v)) assert.fail(`seed ${seed}: broken corner in ${name}`);
      if (name === 'osaka-air') continue;
      // corners and middles of every triangle against the space above the road
      for (let i = 0; i < index.length; i += 3) {
        const v = [0, 1, 2].map((j) => [0, 1, 2].map((x) => place[index[i + j] * 3 + x])); for (const [a, b, c] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [1 / 3, 1 / 3, 1 / 3]]) {
          const d = v[0][1] * a + v[1][1] * b + v[2][1] * c, h = v[0][2] * a + v[1][2] * b + v[2][2] * c; if (Math.abs(d) < 6.2 && h > 0.01 && h < 4.7) assert.fail(`seed ${seed}: ${name} at ${(v[0][0]).toFixed(1)} m, ${d.toFixed(1)} across, ${h.toFixed(1)} up`);
        }
      }
    }
    most = Math.max(most, corners);
  }
  console.log(`up to ${most} corners, slowest build ${longest.toFixed(0)} ms`); assert.ok(most < 235000, `${most} corners`);
});

test('osaka: traffic drives through the whole part without getting stuck', async () => {
  useLanes(3, 3.4, 1.1);
  const road = new Endless(3, 'osaka canal'), part = road.lib.find((p) => p.plan.name === 'osaka canal')!, sim = await Sim.create(road, SPECS.grip, { ...DEFAULT_TUNE.grip }), { car, traffic } = sim;
  car.place(road, 60, 0, 20); traffic.setEnabled(true, car);
  const still = new Map<number, number>(); let seen = 0, passed = 0, longest = 0;
  // the player rolls along like everyone else, held in the middle lane
  for (let i = 0; i < 120 * 90 && car.pose.s < part.length; i++) {
    const p = road.at(car.pose.s + 12, { x: 0, z: 0, psi: 0, k: 0 }), e = Math.atan2(p.x - car.pose.x, -(p.z - car.pose.z)) - car.pose.yaw;
    let gap = 1e9; for (let j = 0; j < traffic.live.length; j++) if (traffic.live[j] && Math.abs(traffic.d[j] - car.pose.d) < 2.4 && traffic.s[j] > car.pose.s) gap = Math.min(gap, traffic.s[j] - car.pose.s);
    const want = Math.min(24, Math.max(0, gap - 10) * 0.7);
    road.ensure(car.pose.s + 2400); sim.step({ steer: Math.max(-1, Math.min(1, Math.atan2(Math.sin(e), Math.cos(e)) * 3)), throttle: car.speed < want ? 0.7 : 0, brake: car.speed > want + 2 ? 0.6 : 0, handbrake: 0, analog: true });
    if (i % 12) continue;
    for (let j = 0; j < traffic.live.length; j++) {
      if (!traffic.live[j] || traffic.s[j] < 0 || traffic.s[j] > part.length) { still.delete(j); continue; }
      seen++; if (traffic.s[j] > part.street![0] && traffic.s[j] < part.street![1]) passed++;
      const t = traffic.speed[j] < 1 ? (still.get(j) ?? 0) + 1 : 0; still.set(j, t); longest = Math.max(longest, t);
    }
  }
  assert.ok(car.pose.s >= part.length, `the player got through, stopped at ${car.pose.s.toFixed(0)}`);
  assert.ok(seen > 500 && passed > 300, `cars on the street: ${passed} of ${seen}`);
  assert.ok(longest < 80, `a car stood still for ${longest / 10} s`);
});
