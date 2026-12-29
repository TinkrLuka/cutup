import test from 'node:test';
import assert from 'node:assert/strict';
import { STEP } from '../src/sim/car.ts';
import { K } from '../src/sim/knobs.ts';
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
