import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './helpers.ts';
import { STEP } from '../src/sim/car.ts';
import { CrashWorld } from '../src/sim/crash.ts';
import { K, K_START } from '../src/sim/knobs.ts';
import { MAX_TRAFFIC, Traffic } from '../src/sim/traffic.ts';
import { useLanes } from '../src/sim/road.ts';
import { Part } from '../src/sim/endless.ts';
import { loopPlan, passPlan, sound } from '../src/sim/winding.ts';

useLanes(3, 3.4, 1.1);

test('loop highway: a hundred layouts, all of them sound, short enough and full of bends', (o) => {
  const long: number[] = [], bends: number[] = [], shapes = new Set<string>();
  for (let seed = 1; seed <= 100; seed++) {
    const plan = loopPlan(seed), part = new Part(plan), p = { x: 0, z: 0, psi: 0, k: 0 }; let sharp = 0, was = 0, count = 0;
    assert.ok(sound(part), `seed ${seed} runs into itself`);
    for (let s = 0; s < part.length; s++) {
      part.at(s, p); sharp = Math.max(sharp, Math.abs(p.k)); const side = Math.abs(p.k) > 1 / 200 ? Math.sign(p.k) : 0; if (side && side !== was) count++; if (side) was = side;
      assert.ok(Math.abs(part.slope(s)) < 0.075 && part.height(s) > 3 && part.height(s) < 34, `seed ${seed} at ${s}: height ${part.height(s)}, slope ${part.slope(s)}`);
    }
    assert.ok(sharp < 1 / 59 && part.length > 1500 && part.length < 2850 && count >= 5, `seed ${seed}: radius ${1 / sharp}, ${part.length} m, ${count} bends`);
    long.push(part.length); bends.push(count); shapes.add(plan.pieces.map((q) => Math.sign(q.turn)).join());
  }
  o.diagnostic(`${Math.min(...long)} to ${Math.max(...long)} m, ${Math.min(...bends)} to ${Math.max(...bends)} bends, ${shapes.size} different orders of bends`);
  assert.deepEqual(loopPlan(7), loopPlan(7));
});

test('mountain pass: a hundred layouts that fit, with real hairpins and everything on solid ground', (o) => {
  const long: number[] = [], tops: number[] = [];
  for (let seed = 1; seed <= 100; seed++) {
    const plan = passPlan(seed), part = new Part(plan), p = { x: 0, z: 0, psi: 0, k: 0 }; let sharp = 0, top = 0;
    assert.ok(sound(part, 99, 44), `seed ${seed} runs into itself`);
    for (let s = 0; s < part.length; s++) { part.at(s, p); sharp = Math.max(sharp, Math.abs(p.k)); top = Math.max(top, part.height(s)); assert.ok(Math.abs(part.slope(s)) < 0.085 && part.height(s) > 11.9, `seed ${seed} at ${s}`); }
    assert.ok(sharp > 1 / 36 && sharp < 1 / 28.5 && top > 40 && part.length < 3200, `seed ${seed}: radius ${1 / sharp}, top ${top}`);
    const spans = [plan.holes![0], plan.gorge, plan.cherry]; for (const a of spans) { assert.ok(a[1] - a[0] > 40 && a[0] > 100 && a[1] < part.length - 100, `seed ${seed}: ${a}`); for (const b of spans) assert.ok(a === b || a[1] <= b[0] || b[1] <= a[0], `seed ${seed}: ${a} and ${b}`); }
    long.push(part.length); tops.push(Math.round(top));
  }
  o.diagnostic(`${Math.min(...long)} to ${Math.max(...long)} m, top ${Math.min(...tops)} to ${Math.max(...tops)} m`);
  assert.deepEqual(passPlan(7), passPlan(7));
});

const crash = await CrashWorld.create(MAX_TRAFFIC);
export function flow(part: Part, seed: number, seconds: number, pace = 21): { wall: number; overlaps: number; slow: number; through: number; mph: number } {
  Object.assign(K, K_START); for (let i = 0; i <= MAX_TRAFFIC; i++) crash.release(i);
  const car = setup('grip', 60, part, 1), t = new Traffic(crash, seed), row = { wall: 99, overlaps: 0, slow: 0, through: 0, mph: 0 }; car.pose.s = 150; t.density = 0.9; t.setEnabled(true, car);
  const still = new Float64Array(MAX_TRAFFIC); let sum = 0, looks = 0;
  for (let n = 0; n < seconds / STEP; n++) {
    // the player drives beside the road, at the speed of the others, so they are on their own
    car.u = car.speed = pace; car.pose.s += pace * STEP; car.pose.d = 40; if (car.pose.s > part.length - 300) { car.pose.s = 150; t.setEnabled(true, car); still.fill(0); row.through++; }
    crash.begin(); t.step(part, car); crash.step(part, car.pose.s); t.spread(part);
    if (n % 20) continue;
    for (let i = 0; i < MAX_TRAFFIC; i++) if (t.live[i]) {
      if (t.s[i] < 60 || t.s[i] > part.length - 60) continue;
      row.wall = Math.min(row.wall, part.edge(t.s[i]) - Math.abs(t.d[i]) - t.halfWid[i]); sum += t.speed[i]; looks++;
      still[i] = t.speed[i] < 1.5 ? still[i] + 20 * STEP : 0; if (t.speed[i] < 3) row.slow++; assert.ok(still[i] < 8, `stuck at ${t.s[i]}`);
      for (let j = 0; j < i; j++) if (t.live[j] && Math.abs(t.s[i] - t.s[j]) < t.halfLen[i] + t.halfLen[j] && Math.abs(t.d[i] - t.d[j]) < t.halfWid[i] + t.halfWid[j]) row.overlaps++;
    }
  }
  row.mph = (sum / looks) * 2.237; row.slow /= looks; return row;
}
for (const seed of [1, 2, 3]) test(`loop highway, layout ${seed}: full traffic gets through every bend`, (o) => {
  const r = flow(new Part(loopPlan(seed)), seed, 130);
  o.diagnostic(`nearest to a wall ${r.wall.toFixed(2)} m, ${r.overlaps} overlaps, mean ${r.mph.toFixed(0)} mph, crawling ${(r.slow * 100).toFixed(1)}% of looks`);
  assert.ok(r.wall > 0 && r.slow < 0.04 && r.mph > 34); assert.equal(r.overlaps, 0);
});
for (const seed of [1, 2, 3]) test(`mountain pass, layout ${seed}: full traffic gets through every hairpin`, (o) => {
  const r = flow(new Part(passPlan(seed)), seed, 130, 16);
  o.diagnostic(`nearest to a wall ${r.wall.toFixed(2)} m, ${r.overlaps} overlaps, mean ${r.mph.toFixed(0)} mph, crawling ${(r.slow * 100).toFixed(1)}% of looks`);
  assert.ok(r.wall > 0 && r.slow < 0.04 && r.mph > 24); assert.equal(r.overlaps, 0);
});

test('winding places can be worked out in a worker: no page, no drawing code of our own in plans and shapes', async () => {
  const { readFile } = await import('node:fs/promises');
  for (const f of ['sim/winding', 'world/loopShape', 'world/passShape', 'world/windingBoards']) { const text = await readFile(new URL(`../src/${f}.ts`, import.meta.url), 'utf8'); assert.ok(!/from '(three|\.\/night|\.\/surface)|document\.|window\./.test(text), f); }
});
