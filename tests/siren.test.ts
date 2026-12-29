import test from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './helpers.ts';
import { HALF_BODY, HALF_LENGTH, STEP } from '../src/sim/car.ts';
import { CrashWorld } from '../src/sim/crash.ts';
import { K, K_START } from '../src/sim/knobs.ts';
import { MAX_TRAFFIC, Traffic } from '../src/sim/traffic.ts';
import { Road, laneCentre, useLanes } from '../src/sim/road.ts';

const crash = await CrashWorld.create(MAX_TRAFFIC);
/** Drive up behind traffic in the right lane for a while, brake for whoever stays. */
function run(seed: number, siren: boolean): { right: number; seen: number; went: [number, number]; cut: number; metres: number; touch: number } {
  Object.assign(K, K_START, { rageMany: 0, dumbMany: 0 }); useLanes(3, 3.4, 1.1); for (let i = 0; i <= MAX_TRAFFIC; i++) crash.release(i);
  const road = new Road(seed, true), car = setup('grip', 90, road, 1), t = new Traffic(crash, seed), d = laneCentre(2), was = new Map<string, number>(), went: [number, number] = [0, 0]; let right = 0, seen = 0, cut = 0, v = 34, touch = 0; const from = car.pose.s = 1500;
  t.density = 0.8; t.setEnabled(true, car); t.siren = siren;
  for (let n = 0; n < 120 * 40; n++) {
    let need = 0; for (let i = 0; i < MAX_TRAFFIC; i++) if (t.live[i]) { const ds = t.s[i] - car.pose.s, close = v - t.speed[i]; if (ds > 0 && close > -2 && Math.abs(t.d[i] - d) < t.halfWid[i] + HALF_BODY + (t.goal[i] === 2 || t.lane[i] === 2 ? 1.5 : 0.1)) need = Math.max(need, (Math.max(0, close) ** 2 / 2 + 1) / Math.max(0.5, ds - t.halfLen[i] - HALF_LENGTH - 5), ds - t.halfLen[i] - HALF_LENGTH < 5 ? 4 : 0); }
    v = Math.max(0, Math.min(38, v + (need > 3 ? -Math.min(9, need * 1.4) : need > 1 ? 0 : 3) * STEP));
    const p = car.pose; car.u = car.speed = v; p.s += v * STEP; p.d = d; road.ensure(p.s + 1500); const at = road.at(p.s, { x: 0, z: 0, psi: 0, k: 0 }); p.x = at.x + Math.cos(at.psi) * d; p.z = at.z + Math.sin(at.psi) * d; p.yaw = at.psi; car.vx = Math.sin(at.psi) * v; car.vz = -Math.cos(at.psi) * v;
    crash.begin(); t.step(road, car); crash.step(road, p.s); t.spread(road);
    for (let i = 0; i < MAX_TRAFFIC; i++) if (t.live[i]) {
      const ds = t.s[i] - p.s, key = `${i}/${t.born[i]}`;
      if (n % 30 === 0 && ds > 10 && ds < 60) { seen++; if (Math.abs(t.d[i] - d) < 1.9) right++; }
      if (t.moveT[i] > 0 && !was.has(key)) { was.set(key, 1); if (ds > 0 && ds < 150) went[t.goal[i] > t.lane[i] ? 1 : 0]++; }
      if (Math.abs(ds) < t.halfLen[i] + HALF_LENGTH && Math.abs(t.d[i] - d) < t.halfWid[i] + HALF_BODY - 0.05) { touch++; }
      for (let j = 0; j < i; j++) if (t.live[j] && Math.abs(t.s[i] - t.s[j]) < t.halfLen[i] + t.halfLen[j] - 0.1 && Math.abs(t.d[i] - t.d[j]) < t.halfWid[i] + t.halfWid[j] - 0.05) cut++;
    }
  }
  return { right, seen, went, cut, metres: car.pose.s - from, touch };
}

test('siren: most make room to the left, a few go the wrong way, nobody drives into anybody', (o) => {
  const sum = (siren: boolean): ReturnType<typeof run> => { const a = { right: 0, seen: 0, went: [0, 0] as [number, number], cut: 0, metres: 0, touch: 0 }; for (let seed = 1; seed <= 12; seed++) { const r = run(seed, siren); a.right += r.right; a.seen += r.seen; a.went[0] += r.went[0]; a.went[1] += r.went[1]; a.cut += r.cut; a.metres += r.metres; a.touch += r.touch; } return a; };
  const off = sum(false), on = sum(true);
  for (const [name, r] of [['quiet', off], ['siren', on]] as const) o.diagnostic(`${name}: ${(100 * r.right / r.seen).toFixed(0)}% of the cars ahead are in your way, ${r.went[0]} went left, ${r.went[1]} right, ${(r.metres / 12 / 40 * 2.237).toFixed(0)} mph on average, ${r.touch} touches, ${r.cut} overlaps`);
  assert.ok(on.right / on.seen < off.right / off.seen * 0.6, 'the right lane clears');
  assert.ok(on.went[1] > 4 && on.went[1] < on.went[0] * 0.5, `${on.went}`);
  assert.equal(on.cut, 0); assert.equal(on.touch, 0);
});
