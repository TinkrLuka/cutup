import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Settings } from '../src/settings.ts';
import { Rng } from '../src/sim/rng.ts';
import { Road } from '../src/sim/road.ts';
import { SPECS } from '../src/sim/params.ts';
import { Sim } from '../src/sim/sim.ts';
import { idle } from './helpers.ts';

test('sliders: unique names, sane ranges, save and load, reset', (t) => {
  const s = new Settings();
  t.diagnostic(`${s.sliders.length} sliders`);
  assert.ok(s.sliders.length > 380);
  assert.equal(new Set(s.sliders.map((x) => x.id)).size, s.sliders.length);
  for (const x of s.sliders) for (const p of ['grip', 'drift'] as const) {
    const v = x.get(p);
    if (Number.isNaN(v)) continue;
    assert.ok(x.min < x.max && v >= x.min && v <= x.max, `${x.id} ${p} starts at ${v}, range ${x.min}..${x.max}`);
    assert.equal(v, x.start(p), x.id);
  }
  assert.deepEqual(s.changes(), {});
  for (const x of s.sliders) for (const p of ['grip', 'drift'] as const) if (!Number.isNaN(x.get(p))) x.set(p, (x.min + 2 * x.max) / 3);
  const saved = s.changes();
  s.reset('all');
  assert.deepEqual(s.changes(), {});
  s.load(JSON.parse(JSON.stringify(saved)));
  assert.deepEqual(s.changes(), saved);
  s.reset('all');
});

// Half the runs push every slider somewhere random, half push single groups to their ends.
test('any slider position: the game keeps running', async (t) => {
  const s = new Settings(), rng = new Rng(77);
  const road = new Road(3);
  const sim = await Sim.create(road, SPECS.grip, s.tunes.grip);
  const { car, traffic, crash } = sim;
  const groups = [...new Set(s.sliders.map((x) => x.group))];
  let worst = 0, faults = 0, runs = 0;
  for (let run = 0; run < groups.length * 2 + 30; run++) {
    s.reset('all');
    const p = run % 2 ? 'drift' : 'grip';
    for (const x of s.sliders) {
      const v = run < groups.length * 2 ? (x.group === groups[run >> 1] ? (run % 4 < 2 ? x.min : x.max) : NaN) : x.min + rng.next() * (x.max - x.min);
      if (Number.isFinite(v) && Number.isFinite(x.get(p))) x.set(p, v);
    }
    crash.retune();
    for (let i = 0; i < crash.slots; i++) crash.release(i);
    car.setSpec(SPECS[p], s.tunes[p]);
    traffic.density = s.density; sim.damage = s.damage; sim.forgive = s.forgive;
    traffic.setEnabled(false, car); traffic.setEnabled(true, car);
    sim.reset(50);
    const input = idle();
    for (let i = 0; i < 120 * 5; i++) {
      if (i % 40 === 0) { input.steer = Math.round(rng.range(-1.4, 1.4)); input.throttle = rng.next() < 0.8 ? 1 : 0; input.brake = rng.next() < 0.15 ? 1 : 0; input.handbrake = rng.next() < 0.15 ? 1 : 0; }
      road.ensure(car.pose.s + 2400);
      const at = performance.now();
      sim.step(input);
      worst = Math.max(worst, performance.now() - at);
      if (car.dead) sim.reset(40);
      const c = car.pose;
      assert.ok(Number.isFinite(c.x + c.z + c.yaw + c.steer + car.speed + car.rpm + car.hurt), `run ${run}: numbers broke, ${run < groups.length * 2 ? groups[run >> 1] : 'random'}`);
    }
    faults += car.faults; car.faults = 0; runs++;
  }
  s.reset('all');
  t.diagnostic(`${runs} settings, ${faults} times the car had to be put back, slowest step ${worst.toFixed(1)} ms`);
  assert.equal(faults, 0);
});
