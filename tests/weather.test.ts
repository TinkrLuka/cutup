import test from 'node:test';
import assert from 'node:assert/strict';
import { DAMP, SOAKED, Weather } from '../src/sim/weather.ts';

test('rain comes and goes, and it is dry most of the time', (t) => {
  let rainy = 0, all = 0, showers = 0;
  for (let seed = 1; seed < 9; seed++) {
    const w = new Weather(seed); let was = false, first = 0;
    for (let k = 0; k < 3600 * 10; k++) { w.step(0.1); all++; const on = w.rain > 0.05; if (on) { rainy++; first ||= k / 10; } if (on && !was) showers++; was = on; assert.ok(w.rain >= 0 && w.rain <= 1 && w.wet >= DAMP - 1e-9 && w.wet <= SOAKED + 1e-9); }
    assert.ok(first > 45 && first < 110, `first shower after ${first} s`);
  }
  t.diagnostic(`${((rainy / all) * 100).toFixed(0)}% of the time, ${(showers / 8).toFixed(0)} showers an hour`);
  assert.ok(rainy / all > 0.15 && rainy / all < 0.4);
});

test('rain can be held on or off, and it never snaps', () => {
  const w = new Weather(2); w.mode = 'on'; let was = 0;
  for (let k = 0; k < 600; k++) { w.step(1 / 60); assert.ok(Math.abs(w.rain - was) < 0.01); was = w.rain; }
  assert.equal(w.rain, 1); w.mode = 'off'; for (let k = 0; k < 60 * 400; k++) w.step(1 / 60); assert.equal(w.rain, 0);
});
