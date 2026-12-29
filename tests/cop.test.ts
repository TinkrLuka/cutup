import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCar, measure } from '../src/garage/build.ts';
import { STOCK } from '../src/garage/stock.ts';
import { SPECS, type PresetId } from '../src/sim/params.ts';
import { Road } from '../src/sim/road.ts';
import { Car } from '../src/sim/car.ts';
import { idle, run } from './helpers.ts';

const make = (id: PresetId, mph: number): Car => { const b = buildCar(SPECS[id], STOCK[id], {}), c = new Car(b.spec, b.tune); c.place(new Road(1, true), 100, 0, mph / 2.237); return c; };

test('the police car is another car: heavier, stops shorter, quicker away, slower at the top', (t) => {
  const rx = measure(buildCar(SPECS.grip, STOCK.grip, {})), cop = measure(buildCar(SPECS.cop, STOCK.cop, {}));
  t.diagnostic(`RX-7 ${JSON.stringify(rx)}`); t.diagnostic(`police ${JSON.stringify(cop)}`);
  assert.ok(cop.weight > rx.weight + 150); assert.ok(cop.stop < rx.stop); assert.ok(cop.sixty < rx.sixty); assert.ok(cop.top < rx.top); assert.ok(cop.drift < rx.drift + 0.01);
});

test('it turns in later than the RX-7, holds more, and does not spin', (t) => {
  const go = (id: PresetId, secs: number): { yaw: number; beta: number } => { const c = make(id, 80), i = { ...idle(), steer: 1, throttle: 0.6 }; let beta = 0; run(c, new Road(1, true), secs, i, () => { beta = Math.max(beta, Math.abs(c.beta)); }); return { yaw: Math.abs(c.pose.yaw), beta }; };
  const a = go('grip', 0.35), b = go('cop', 0.35); t.diagnostic(`turned after 0.35 s: RX-7 ${a.yaw.toFixed(3)}, police ${b.yaw.toFixed(3)} rad`);
  assert.ok(b.yaw < a.yaw * 0.95);
  const c = go('cop', 1.1).beta, r = go('grip', 1.1).beta; t.diagnostic(`widest slide before the wall: RX-7 ${r.toFixed(2)}, police ${c.toFixed(2)} rad`);
  assert.ok(c < r);
});
