import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DECK, Endless } from '../src/sim/endless.ts';

test('endless road: parts fit without a step, and the road never crosses itself', () => {
  for (const seed of [1, 2, 3, 4]) {
    const road = new Endless(seed), a = { x: 0, z: 0, psi: 0, k: 0 }, b = { ...a }, trail: number[][] = [], names = new Set<string>(); let plain = 0;
    for (let s = 0; s < 20000; s += 1) {
      road.ensure(s + 2400);
      road.at(s, a); road.at(s + 1, b);
      assert.ok(Math.abs(Math.hypot(b.x - a.x, b.z - a.z) - 1) < 0.03, `gap at ${s}`);
      assert.ok(Math.abs(b.psi - a.psi) < 0.02 && Math.abs(b.k - a.k) < 0.002, `kink at ${s}`);
      assert.ok(Math.abs(road.height(s + 1) - road.height(s)) < 0.12 && Math.abs(road.bank(s + 1) - road.bank(s)) < 0.006, `step at ${s}`);
      names.add(road.on(s).part.plan.name);
      if (road.on(s).part.plan.joiner) plain++;
      if (s % 20 === 0) { for (const [x, z] of trail.slice(0, -12)) assert.ok(Math.hypot(x - a.x, z - a.z) > 60, `meets itself at ${s}`); trail.push([a.x, a.z]); }
    }
    assert.ok(plain / 20000 < 0.3, `too much plain highway: ${plain} m`);
    assert.equal(names.size, road.lib.length, 'every part comes up');
    for (const p of road.lib) { assert.ok(Math.abs(p.height(0) - DECK) < 0.01 && Math.abs(p.height(p.length) - DECK) < 0.01, p.plan.name); assert.equal(p.length % 34, 0); }
  }
});

test('streets: level ground between the ramps, crossings where the lamps leave room', () => {
  for (const part of new Endless(1).lib) {
    const { street, plan } = part; if (plan.look !== 'street') { assert.equal(street, null); continue; }
    const [a, b] = street!, p = { x: 0, z: 0, psi: 0, k: 0 };
    assert.ok(b - a >= 500 && b - a <= 1300, `${plan.name}: ${b - a} m of street`);
    for (let s = a; s <= b; s++) assert.ok(Math.abs(part.height(s)) < 0.02 && Math.abs(part.bank(s)) < 0.004, `${plan.name} not level at ${s}`);
    for (const c of plan.street!.crossings) {
      assert.equal(c.at % 34, 0, `${plan.name}: crossing at ${c.at}`); assert.ok(c.at - 30 > a && c.at + 30 < b);
      if (c.side) for (let s = c.at - c.side; s <= c.at + c.side; s++) assert.ok(Math.abs(part.at(s, p).k) < 0.002, `${plan.name}: side street in a bend at ${s}`);
    }
  }
});
