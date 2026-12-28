import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Route } from '../src/sim/route.ts';

const road = new Route();
const at = (s: number) => { const p = road.at(s, { x: 0, z: 0, psi: 0, k: 0 }); return { ...p, y: road.height(s), w: road.edge(s) }; };

test('the Tokyo route is about 2 km and never runs into itself', () => {
  assert.ok(road.length > 1900 && road.length < 2800, `length ${road.length}`);
  for (let a = 0; a < road.length; a += 5) for (let b = a + 60; b < road.length; b += 5) {
    const p = at(a), q = at(b);
    if (Math.hypot(p.x - q.x, p.z - q.z) < p.w + q.w + 2) assert.ok(Math.abs(p.y - q.y) > 6, `${a} and ${b} meet, heights ${p.y.toFixed(1)} ${q.y.toFixed(1)}`);
  }
});

test('slopes stay below 8 percent and heading has no jumps', () => {
  let was = at(0).psi;
  for (let s = 0; s < road.length; s++) { assert.ok(Math.abs(road.slope(s)) < 0.085, `slope ${road.slope(s)} at ${s}`); const p = at(s).psi; assert.ok(Math.abs(p - was) < 0.13, `at ${s}`); was = p; }
});

test('a place on the road finds its way back to its metre', () => {
  for (let s = 5; s < road.length - 5; s += 7) for (const d of [-2, 0, 2]) {
    const p = at(s), o = road.project(p.x + Math.cos(p.psi) * d, p.z + Math.sin(p.psi) * d, s + 1.5, { s: 0, d: 0 });
    assert.ok(Math.abs(o.s - s) < 0.1 && Math.abs(o.d - d) < 0.1, `${s} ${d} -> ${o.s} ${o.d}`);
  }
});
