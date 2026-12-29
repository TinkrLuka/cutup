import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DECK, Endless, Part, THEMES, type Placed } from '../src/sim/endless.ts';
import { Rng } from '../src/sim/rng.ts';
import { buildPart } from '../src/world/build.ts';
import { paperSheet } from '../src/world/measures.ts';
import { need, pick, type Room } from '../src/world/room.ts';
import rooms from '../src/world/rooms.json' with { type: 'json' };

/** metres: long enough for every kind of place to come up */
const LONG = 40000;

test('endless road: parts fit without a step, and the road never crosses itself', () => {
  for (const seed of [1, 2, 3, 4]) {
    const road = new Endless(seed), a = { x: 0, z: 0, psi: 0, k: 0 }, b = { ...a }, trail: [number, number, number, Part][] = [], names = new Set<string>(); let plain = 0;
    for (let s = 0; s < LONG; s += 1) {
      road.ensure(s + 2400);
      road.at(s, a); road.at(s + 1, b);
      assert.ok(Math.abs(Math.hypot(b.x - a.x, b.z - a.z) - 1) < 0.03, `gap at ${s}`);
      assert.ok(Math.abs(b.psi - a.psi) < 0.036 && Math.abs(b.k - a.k) < 0.002, `kink at ${s}`);
      assert.ok(Math.abs(road.height(s + 1) - road.height(s)) < 0.12 && Math.abs(road.bank(s + 1) - road.bank(s)) < 0.006, `step at ${s}`);
      names.add(road.on(s).part.plan.name);
      if (road.on(s).part.plan.joiner) plain++;
      if (s % 20 === 0) { const { part } = road.on(s), y = road.height(s); for (const [x, z, h, of] of trail.slice(0, -12)) assert.ok(Math.hypot(x - a.x, z - a.z) > (of === part ? 18 : 60) || (of === part && Math.abs(h - y) > 11.9), `meets itself at ${s}`); trail.push([a.x, a.z, y, part]); }
    }
    assert.ok(plain / LONG < 0.3, `too much plain highway: ${plain} m`);
    assert.equal(names.size, THEMES.length, 'every kind of place comes up');
    for (const p of THEMES.map((t) => new Part(t.make(new Rng(seed), 0)))) { assert.ok(Math.abs(p.height(0) - DECK) < 0.01 && Math.abs(p.height(p.length) - DECK) < 0.01, p.plan.name); assert.equal(p.length % 34, 0); }
  }
});

test('half an hour flat out: no piece of road comes back, and kinds of places take turns', () => {
  for (const seed of [5, 6]) {
    const road = new Endless(seed), all: Placed[] = [...road.chain]; road.onPlace = (p) => all.push(p);
    for (let s = 0; s < 85000; s += 50) road.ensure(s + 2400); // 105 mph on average for half an hour
    const layouts = new Set(all.map((p) => p.part.plan.pieces.map((q) => `${q.len.toFixed(0)}/${q.turn.toFixed(0)}/${q.to.toFixed(1)}`).join(' '))), houses = new Set(all.map((p) => p.part.plan.seed));
    assert.equal(layouts.size, all.length, 'every layout is new'); assert.equal(houses.size, all.length, 'other houses every time');
    const places = all.filter((p) => !p.part.plan.joiner).map((p) => p.part.plan.name);
    places.forEach((n, i) => assert.ok(!places.slice(Math.max(0, i - 3), i).includes(n), `${n} comes back too soon`));
    assert.ok(places.length > 35, `${places.length} places`);
    const a = { x: 0, z: 0, psi: 0, k: 0 }, cells = new Map<string, [number, Part]>();
    for (const p of all) for (let s = 0; s < p.part.length; s += 20) { p.part.at(s, a); const c = Math.cos(p.psi), n = Math.sin(p.psi), x = p.x + a.x * c - a.z * n, z = p.z + a.x * n + a.z * c, key = `${Math.round(x / 60)},${Math.round(z / 60)}`, was = cells.get(key); assert.ok(was === undefined || was[1] === p.part || p.s0 + s - was[0] < 260, `meets itself at ${p.s0 + s}`); cells.set(key, [p.s0 + s, p.part]); }
  }
});

test('the next part is known at least 200 m before it is needed, and two games are not the same', () => {
  const road = new Endless(8), asked = new Map<Part, number>(); let now = 0; asked.set(road.coming, 0); road.onPlan = (p) => asked.set(p, now);
  road.onPlace = (p) => assert.ok(now === 0 || now - asked.get(p.part)! >= 200, `only ${now - (asked.get(p.part) ?? NaN)} m ahead`);
  for (; now < 30000; now += 5) road.ensure(now + 2400);
  const list = (seed: number): string => { const r = new Endless(seed); for (let s = 0; s < 9000; s += 50) r.ensure(s + 2400); return r.chain.map((p) => p.part.plan.seed).join(); };
  assert.notEqual(list(1), list(2)); assert.equal(list(4), list(4));
});

test('new road always finds a mesh to be poured into (if not: node tools/room.mjs)', () => {
  const all = (rooms as unknown as Room[]).map((room) => ({ room, busy: false, of: null as Part | null })), road = new Endless(909); let poured = 0, short = 0, slowest = 0; const misses: Record<string, number> = {};
  const pour = (p: Placed): void => {
    for (const q of all) if (q.busy && !road.chain.some((c) => c.part === q.of)) q.busy = false;
    const t = performance.now(), made = buildPart(p.part, paperSheet()); slowest = Math.max(slowest, performance.now() - t);
    for (const r of made) { const q = pick(all, need(r)); poured++; if (q) { q.busy = true; q.of = p.part; } else { short++; misses[r.stuff + r.order] = (misses[r.stuff + r.order] ?? 0) + 1; } }
  };
  road.chain.forEach(pour); road.onPlace = pour;
  for (let s = 0; s < 30000; s += 50) road.ensure(s + 2400);
  console.log(`${poured} meshes poured, ${short} did not fit ${JSON.stringify(misses)}, slowest part ${slowest.toFixed(0)} ms`);
  assert.ok(short / poured < 0.01, `${short} of ${poured} did not fit`);
});
