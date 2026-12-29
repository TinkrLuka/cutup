import test from 'node:test';
import assert from 'node:assert/strict';
import { STEP } from '../src/sim/car.ts';
import { K } from '../src/sim/knobs.ts';
import { buildCar } from '../src/garage/build.ts';
import { DEFAULT_TUNE, SPECS } from '../src/sim/params.ts';
import { MPH, idle, presets, run, setup } from './helpers.ts';

test('nitro pushes hard, runs empty, does not stutter at the bottom and fills up again', (t) => {
  for (const id of presets) {
    const pull = (nitro: number): number => { const c = setup(id, 60), i = { ...idle(), throttle: 1, nitro }; run(c, null, 3, i, () => {}); return c.speed * MPH; };
    const plain = pull(0), fast = pull(1); t.diagnostic(`${id}: 60 mph, 3 s later ${plain.toFixed(0)} mph, with nitro ${fast.toFixed(0)} mph`);
    assert.ok(fast > plain + 7);
    const c = setup(id, 60), i = { ...idle(), throttle: 1, nitro: 1 }; let starts = 0, was = false;
    for (let k = 0; k < (K.nosTime + 20) / STEP; k++) { c.step(i, null); const on = c.nitro > 0.5; if (on && !was) starts++; was = on; }
    assert.equal(starts, 1); assert.ok(c.nitro === 0);
    i.nitro = 0; for (let k = 0; k < K.nosFill / STEP; k++) c.step(i, null);
    assert.ok(c.bottle === 1);
  }
});

test('nitro needs gas and a running engine', () => {
  const c = setup('grip', 60), i = { ...idle(), throttle: 0, nitro: 1 }; run(c, null, 1, i, () => {}); assert.equal(c.nitro, 0);
  i.throttle = 1; c.dead = true; run(c, null, 1, i, () => {}); assert.equal(c.nitro, 0);
});

test('nitro parts last longer and push harder, and come off without a trace', (t) => {
  const go = (part?: string): { speed: number; lasts: number } => {
    const c = setup('grip', 60), f = buildCar(SPECS.grip, DEFAULT_TUNE.grip, part ? { nitro: part } : {}); c.setSpec(f.spec, f.tune);
    const i = { ...idle(), throttle: 1, nitro: 1 }; let lasts = 0, speed = 0;
    for (let k = 0; k < 12 / STEP; k++) { c.step(i, null); if (c.nitro > 0.5) lasts += STEP; if (k * STEP < 5) speed = c.speed * MPH; }
    return { speed, lasts };
  };
  const free = go(), big = go('nitro1'), race = go('nitro2');
  t.diagnostic(`free ${free.lasts.toFixed(1)} s, ${free.speed.toFixed(0)} mph; bigger bottle ${big.lasts.toFixed(1)} s; race ${race.lasts.toFixed(1)} s, ${race.speed.toFixed(0)} mph after 5 s from 60`);
  assert.ok(big.lasts > free.lasts + 2.5 && race.speed > free.speed + 2);
  assert.deepEqual(go(), free);
});
