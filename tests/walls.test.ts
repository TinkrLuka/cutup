import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CrashWorld, type Shape } from '../src/sim/crash.ts';
import { DEFAULT_TUNE, SPECS } from '../src/sim/params.ts';
import { HALF_WIDTH, LANES, LANE_WIDTH, Road, SHOULDER, useLanes } from '../src/sim/road.ts';
import { Route } from '../src/sim/route.ts';
import { Sim } from '../src/sim/sim.ts';

const SEDAN: Shape = { halfWid: 0.93, halfLen: 2.3, height: 1.5, mass: 1574, truck: false };
const VAN: Shape = { halfWid: 0.87, halfLen: 2.35, height: 1.86, mass: 1900, truck: false };
const TRUCK: Shape = { halfWid: 1.22, halfLen: 4.6, height: 3.4, mass: 9000, truck: true };
const pt = { x: 0, z: 0, psi: 0, k: 0 }, pos = { s: 0, d: 0 };

/** How far the worst corner of a box on the road is past the wall, m. Below zero is clear of it. */
function past(road: Road, x: number, z: number, corner: (n: number) => [number, number], s: number): number {
  let most = -9;
  for (let n = 0; n < 8; n++) {
    const [cx, cz] = corner(n);
    road.project(x + cx, z + cz, s, pos);
    most = Math.max(most, Math.abs(pos.d) - road.edge(pos.s, Math.sign(pos.d)));
  }
  return most;
}
const bodyPast = (road: Road, w: CrashWorld, i: number, sh: Shape, s: number): number => {
  const o = i * 4, x = w.q[o], y = w.q[o + 1], z = w.q[o + 2], q = w.q[o + 3];
  return past(road, w.x[i], w.z[i], (n) => {
    const a = (n & 1 ? 1 : -1) * sh.halfWid, b = n & 2 ? sh.height : 0.22, c = (n & 4 ? 1 : -1) * sh.halfLen;
    return [(1 - 2 * (y * y + z * z)) * a + 2 * (x * y - q * z) * b + 2 * (x * z + q * y) * c, 2 * (x * z - q * y) * a + 2 * (y * z + q * x) * b + (1 - 2 * (x * x + y * y)) * c];
  }, s);
};

const highway = new Road(5);
const tightest = (road: Road, from: number, to: number): number => { let best = from; for (let s = from; s < to; s += 5) if (Math.abs(road.at(s, pt).k) > Math.abs(road.at(best, { x: 0, z: 0, psi: 0, k: 0 }).k)) best = s; return best; };

test('no push sends a car into or through a wall, straight or in a bend', async (t) => {
  const route = new Route(), crash = await CrashWorld.create(1);
  const city = route.parts.city[0];
  const places: [string, Road, number][] = [
    ['straight', new Road(1, true), 500], ['highway bend', highway, tightest(highway, 300, 2500)], ['spiral', route, route.parts.spiral[0] + 200],
    ['hairpin', route, route.parts.turn[0] + 60], ['street corner', route, city + 12], ['raised bend', route, route.parts.highway[0] + 160],
  ];
  let n = 0, most = -9, during = -9;
  for (const [name, road, s] of places) for (const speed of [8, 30, 60]) for (const angle of [6, 40, 90, 150]) for (const side of [-1, 1]) for (const shape of [SEDAN, TRUCK]) {
    crash.release(0); crash.release(1);
    road.at(s, pt);
    const way = pt.psi + (side * angle) / 57.3, d = side * (road.edge(s, side) - 5.2 < 0 ? 0 : road.edge(s, side) - 5.2);
    crash.activate(1, shape, pt.x + Math.cos(pt.psi) * d, pt.z + Math.sin(pt.psi) * d, angle > 90 ? pt.psi : way, Math.sin(way) * speed, -Math.cos(way) * speed, angle > 60 ? 3 : 0);
    let at = s;
    for (let k = 0; k < 120 * 4; k++) {
      crash.begin(); crash.step(road, s);
      road.project(crash.x[1], crash.z[1], at, pos); at = pos.s;
      if (k % 6 === 0) during = Math.max(during, bodyPast(road, crash, 1, shape, at));
      if (Math.hypot(crash.vx[1], crash.vz[1]) < 0.05 && crash.tumble[1] < 0.05 && k > 60) break;
    }
    const p = bodyPast(road, crash, 1, shape, at);
    n++; most = Math.max(most, p);
    assert.ok(p < 0.05, `${name}, ${speed} m/s at ${angle} deg, side ${side}, ${shape.truck ? 'truck' : 'car'}: ${p.toFixed(2)} m into the wall`);
  }
  t.diagnostic(`${n} pushes: at rest at most ${(most * 100).toFixed(1)} cm past the wall, on the way ${(during * 100).toFixed(1)} cm`);
});

test('a van shoved rear corner first into the wall of a bend stays on the road', async (t) => {
  const route = new Route(), crash = await CrashWorld.create(1), [from, to] = route.parts.highway, s = tightest(route, from + 60, to - 200);
  let most = -9;
  for (const side of [-1, 1]) for (const speed of [6, 14, 25, 40]) for (const nose of [20, 35, 60]) for (const spin of [0, 3]) {
    crash.release(0); crash.release(1);
    route.at(s, pt); const yaw = pt.psi - (side * nose) / 57.3, d = side * (route.edge(s) - 2.4), way = pt.psi + side * 0.9;
    crash.activate(1, VAN, pt.x + Math.cos(pt.psi) * d, pt.z + Math.sin(pt.psi) * d, yaw, Math.sin(way) * speed, -Math.cos(way) * speed, side * spin, s);
    let at = s;
    for (let k = 0; k < 120 * 4; k++) { crash.begin(); crash.step(route, s); route.project(crash.x[1], crash.z[1], at, pos); at = pos.s; }
    const p = bodyPast(route, crash, 1, VAN, at); most = Math.max(most, p);
    assert.ok(p < 0.05, `side ${side}, ${speed} m/s, nose ${nose} deg off, spin ${spin}: ${p.toFixed(2)} m into the wall`);
  }
  t.diagnostic(`van at rest at most ${(most * 100).toFixed(1)} cm past the wall`);
});

test('walls hold cars that are far away from you too', async () => {
  const road = new Road(1, true), crash = await CrashWorld.create(1);
  for (const off of [-160, 260, 420]) {
    crash.release(1);
    road.at(1000 + off, pt);
    crash.activate(1, SEDAN, pt.x, pt.z, 1.2, 40, -8, 0);
    for (let k = 0; k < 480; k++) { crash.begin(); crash.step(road, 1000); }
    assert.ok(bodyPast(road, crash, 1, SEDAN, 1000 + off) < 0.05, `${off} m from you`);
  }
});

test('Tokyo: broken cars park beside the wall, not in it, and drivers keep off them', async (t) => {
  const was = [LANES, LANE_WIDTH, SHOULDER] as const;
  useLanes(3, 3.4, 1.1);
  try {
    // three evenings, because one car stuck half inside another for a moment is luck
    let most = -9, parked = 0, met = 0;
    for (const density of [0.5, 0.6, 0.7]) {
    const road = new Route(), sim = await Sim.create(road, SPECS.grip, { ...DEFAULT_TUNE.grip }), { car, traffic: tr } = sim;
    car.canCrash = false; tr.density = density;
    car.place(road, road.parts.highway[0], 0, 0);
    tr.setEnabled(true, car);
    for (let n = 0; n < 120 * 40; n++) {
      car.pose.s = road.parts.highway[0] + n * 0.05; car.pose.d = 60; car.pose.x = 1e5; car.u = 6;
      if (n % 240 === 0) for (let i = 0; i < tr.live.length; i++) if (tr.live[i] && !tr.wreck[i] && tr.moveT[i] === 0) { tr.wreck[i] = 1; break; }
      if (n % 400 === 200) for (let i = 0; i < tr.live.length; i++) if (tr.live[i]) { tr.d[i] += n % 800 === 200 ? 3 : -3; break; } // a shove
      tr.step(road, car);
      for (let i = 0; i < tr.live.length; i++) {
        if (!tr.live[i]) continue;
        const p = road.at(tr.s[i], pt), yaw = p.psi + tr.yaw[i], sn = Math.sin(yaw), cs = Math.cos(yaw);
        if (n % 12 === 0) most = Math.max(most, past(road, p.x + Math.cos(p.psi) * tr.d[i], p.z + Math.sin(p.psi) * tr.d[i], (k) => { const a = (k & 1 ? 1 : -1) * tr.halfWid[i], c = (k & 2 ? 1 : -1) * tr.halfLen[i]; return [cs * a - sn * c, sn * a + cs * c]; }, tr.s[i]));
        if (tr.wreck[i] !== 2) continue;
        parked++;
        for (let j = 0; j < tr.live.length; j++) if (j !== i && tr.live[j] && !tr.wreck[j] && Math.abs(tr.s[i] - tr.s[j]) < tr.halfLen[i] + tr.halfLen[j] - 0.3 && Math.abs(tr.d[i] - tr.d[j]) < tr.halfWid[i] + tr.halfWid[j] - 0.1) met++;
      }
    }
    }
    t.diagnostic(`worst corner ${(most * 100).toFixed(1)} cm past the wall, ${met} of ${parked} looks at a parked car found someone driving through it`);
    assert.ok(parked > 0, 'some cars parked');
    assert.ok(most < 0.05, `${most.toFixed(2)} m into the wall`);
    assert.ok(met / parked < 0.002, `${met} of ${parked}`);
  } finally { useLanes(was[0], was[1], was[2]); }
  assert.ok(HALF_WIDTH > 13);
});
