import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Part } from '../src/sim/endless.ts';
import { Rng } from '../src/sim/rng.ts';
import { SHIBUYA } from '../src/sim/shibuyaPlan.ts';
import type { Lot } from '../src/world/cityShape.ts';
import { Shape } from '../src/world/shape.ts';
import { shibuyaShape, shibuyaTown } from '../src/world/shibuyaShape.ts';
import { streetFloor, taken } from '../src/world/streetShape.ts';

const visit = (seed: number, lean = 0): Part => new Part(SHIBUYA.make(new Rng(seed), lean)), pt = { x: 0, z: 0, psi: 0, k: 0 };
/** how far two boxes reach into each other */
const into = (a: Lot, b: Lot): number => {
  let least = 1e9;
  for (const p of [a, b]) for (const [x, z] of [[Math.cos(p.a), Math.sin(p.a)], [-Math.sin(p.a), Math.cos(p.a)]]) {
    const half = (o: Lot): number => Math.abs(x * Math.cos(o.a) + z * Math.sin(o.a)) * o.w / 2 + Math.abs(-x * Math.sin(o.a) + z * Math.cos(o.a)) * o.l / 2;
    least = Math.min(least, half(a) + half(b) - Math.abs((b.x - a.x) * x + (b.z - a.z) * z));
  }
  return least;
};

test('shibuya: 300 layouts are level, end on course and keep their crossings apart', (t) => {
  let long = 0, short = 1e9; const kinds = new Set<string>();
  for (let seed = 1; seed <= 300; seed++) for (const lean of [0, seed % 2 ? 0.6 : -0.6]) {
    const p = visit(seed, lean), [a, b] = p.street!, { crossings, corners } = p.plan.street!; long = Math.max(long, p.length); short = Math.min(short, p.length); kinds.add(p.plan.pieces.map((q) => `${Math.round(q.len)}/${Math.round(q.turn)}`).join());
    assert.ok(Math.abs(lean + p.turned) < 0.76, `seed ${seed}: heading ${(lean + p.turned).toFixed(2)}`); assert.equal(p.length % 34, 0); assert.equal(corners!.length, 2);
    for (let s = a; s < b; s += 5) assert.ok(Math.abs(p.height(s)) < 0.02 && Math.abs(p.bank(s)) < 0.004, `seed ${seed} not level at ${s}`);
    let end = a; for (const c of crossings) {
      const half = c.kind === 'scramble' ? 20 : c.side + 5.5; assert.ok(Math.abs(c.at / 34 - Math.round(c.at / 34)) < 1e-6, `seed ${seed}: crossing at ${c.at}`); assert.ok(c.at - half - 24 >= end - 0.01, `seed ${seed}: crossings too close at ${c.at}`); end = c.at + half;
      if (c.side) for (let s = c.at - c.side; s <= c.at + c.side; s++) assert.ok(Math.abs(p.at(s, pt).k) < 1e-6, `seed ${seed}: side street in a bend`);
    }
  }
  assert.ok(kinds.size > 290, `${kinds.size}`); t.diagnostic(`${short} to ${long} m long, ${kinds.size} different roads`);
});

test('shibuya: no house stands on the road or in another house', () => {
  for (let seed = 1; seed <= 80; seed++) {
    const p = visit(seed), lots = taken(p, shibuyaTown(p));
    for (let i = 0; i < lots.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(lots[i].x - lots[j].x, lots[i].z - lots[j].z) < 80) {
      const [a, b] = [lots[i], lots[j]]; if (Math.sign(a.d) === Math.sign(b.d) && Math.abs(a.s - b.s) < (a.l + b.l) / 2 + 3 && Math.abs(Math.abs(a.d) - Math.abs(b.d)) < 9) continue; // neighbours in a bend share a wedge
      const deep = into(a, b); assert.ok(deep < 0.75, `seed ${seed}: ${JSON.stringify([lots[i], lots[j]].map((o) => [o.s | 0, o.d | 0, o.w | 0, o.l | 0]))} by ${deep.toFixed(1)} m`); }
    for (let s = 0; s < p.length; s += 4) { p.at(s, pt); const me: Lot = { x: pt.x, z: pt.z, a: pt.psi, w: 19, l: 3, h: 1, kind: 0, seed: 0, s, d: 0 }; for (const o of lots) if (Math.hypot(o.x - pt.x, o.z - pt.z) < 45 && (o.s > -100 || Math.abs(o.d) > 1)) if (into(me, o) > 0.3) assert.fail(`seed ${seed}: house at ${o.s | 0}, ${o.d | 0} on the road at ${s}`); }
  }
});

test('shibuya: nothing to hit on the road, and what one visit costs to build', (t) => {
  const times: number[] = []; let most = 0;
  for (let seed = 1; seed <= 16; seed++) {
    const p = visit(seed), t0 = performance.now(), c = new Shape(p), m = new Shape(p), l = new Shape(p), floor = new Shape(p), all: [string, Shape][] = [['concrete', c], ['metal', m], ['lamps', l]]; let n = 0;
    streetFloor(p, floor); shibuyaShape(p, shibuyaTown(p), c, m, l, (x, name) => { if (x instanceof Shape) all.push([name, x]); else n += x.pos.length / 3; }); times.push(performance.now() - t0);
    n += floor.count + all.reduce((q, x) => q + x[1].count, 0); most = Math.max(most, n);
    // closed streets count their metres elsewhere: look at where their things really stand
    const path: number[][] = []; for (const x of p.plan.street!.corners!) for (let s = x.from; s < x.to + 40; s += 0.8) { p.at(s, pt); path.push([pt.x, pt.z, s]); }
    for (const [name, x] of all) { const { place, pos } = x as unknown as { place: number[]; pos: number[] }; for (let i = 0; i < place.length; i += 3) if (place[i] < -1000 && place[i + 2] > 0.05 && place[i + 2] < 4.7) for (const q of path) if (Math.abs(q[0] - pos[i]) < 5.9 && Math.hypot(q[0] - pos[i], q[1] - pos[i + 2]) < 5.9) assert.fail(`seed ${seed}: ${name} of a closed street on the road at ${q[2].toFixed(0)}, ${place.slice(i, i + 3).map((v) => v.toFixed(1))}`); }
    for (const [name, x] of all) if (name !== 'shibuya-train') { const place = (x as unknown as { place: number[] }).place; for (let i = 0; i < place.length; i += 3) if (place[i] > 0 && place[i + 2] > 0.05 && place[i + 2] < 4.7 && Math.abs(place[i + 1]) < p.edge(place[i]) - 0.3) assert.fail(`seed ${seed}: ${name} at ${place.slice(i, i + 3).map((v) => v.toFixed(1))}`); }
  }
  times.sort((a, b) => a - b); t.diagnostic(`${times[8].toFixed(0)} ms usual, ${times[15].toFixed(0)} ms worst, up to ${Math.round(most / 1000)} thousand corners`);
});

test('shibuya: nobody has to stand still, even with the road full', async (t) => {
  const { useLanes } = await import('../src/sim/road.ts'); useLanes(3, 3.4, 1.1);
  const { Endless } = await import('../src/sim/endless.ts'), { setup } = await import('./helpers.ts'), { CrashWorld } = await import('../src/sim/crash.ts'), { MAX_TRAFFIC, Traffic } = await import('../src/sim/traffic.ts');
  let slow = 0, n = 0;
  for (const seed of [1, 3, 6]) { // these three jammed for good before the others took the corners faster
    const crash = await CrashWorld.create(MAX_TRAFFIC), road = new Endless(seed, 'shibuya'), car = setup('grip', 40, road), tr = new Traffic(crash, 3), v = 18, len = road.chain[0].part.length;
    tr.density = 1; car.pose.s = 60; tr.setEnabled(true, car);
    for (let i = 0; car.pose.s < len - 60; i++) {
      car.u = car.speed = v; car.pose.s += v / 120; car.pose.d = 40; road.ensure(car.pose.s + 1500);
      crash.begin(); tr.step(road, car); crash.step(road, car.pose.s); tr.spread(road);
      if (i % 30 === 0) for (let k = 0; k < MAX_TRAFFIC; k++) if (tr.live[k] && tr.s[k] < len) { n++; if (tr.speed[k] < 5) slow++; assert.ok(Math.abs(tr.d[k]) + tr.halfWid[k] < road.edge(tr.s[k]) + 0.01, `seed ${seed}: over the kerb at ${tr.s[k]}`); }
    }
    assert.equal(tr.crashes, 0);
  }
  t.diagnostic(`${slow} of ${n} slower than 11 mph`); assert.ok(slow < n * 0.02, `${slow} of ${n}`);
});
