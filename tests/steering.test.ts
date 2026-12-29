import test from 'node:test';
import assert from 'node:assert/strict';
import { Car, STEP } from '../src/sim/car.ts';
import { CARS, type CarNumbers } from '../src/sim/params.ts';
import { Road } from '../src/sim/road.ts';
import { turn } from '../tools/turn.ts';
import { DEG, MPH, idle, presets, run, setup } from './helpers.ts';

test('holding the steer key always turns the car: any speed, on the gas, on the brake, on both', (t) => {
  for (const id of presets) for (const [name, gas, brake] of [['rolling', 0, 0], ['gas', 1, 0], ['brake', 0, 1], ['gas and brake', 1, 1]] as const) {
    const seen: string[] = [];
    for (const mph of [30, 50, 70, 100, 130, 155]) {
      const r = turn(id, mph, gas, brake); seen.push(`${mph} mph ${r.moved.toFixed(1)} m`);
      assert.ok(r.early > 15 && r.moved > 3.2, `${id} ${name} ${mph}: ${r.early.toFixed(0)} deg/s after a quarter second, ${r.moved.toFixed(1)} m in a second`);
      if (mph >= 50) assert.ok(r.g > 1.05 && r.least > 8, `${id} ${name} ${mph}: ${r.g.toFixed(2)} g, never below ${r.least.toFixed(0)} deg/s`);
    }
    t.diagnostic(`${id}, ${name}, sideways in one second: ${seen.join(', ')}`);
  }
});

test('changing direction, and coming off a wall, never feels stuck', () => {
  for (const id of presets) for (const mph of [40, 70, 100, 140]) {
    const car = setup(id, mph, null), i = { ...idle(), throttle: 1 }; let back = 0;
    run(car, null, 3, i, (s) => { i.steer = s < 1 ? 1 : -1; if (s > 1 && !back && car.yawRate * DEG < -5) back = s - 1; }); assert.ok(back > 0 && back < 0.6, `${id} ${mph}: turns the other way after ${back.toFixed(2)} s`);
    const road = new Road(1, true), c = setup(id, mph, road), e = road.edge(100, 1), j = { ...idle(), throttle: 0.6 }; c.place(road, 100, e - 0.9, mph / MPH); let t0 = 0, d0 = 0, off = 0;
    run(c, road, 5, j, (s) => { if (!t0) { j.steer = 1; if (c.scrape > 0) t0 = s; } else if (s < t0 + 0.3) d0 = c.pose.d; else { j.steer = -1; if (!off && c.pose.d < d0 - 1) off = s - t0 - 0.3; } }); assert.ok(off > 0 && off < 1, `${id} ${mph}: a metre off the wall after ${off.toFixed(2)} s`);
  }
});

test('the car is the real one: weight, power, size; the grip help needs the steer key', (t) => {
  for (const id of presets) {
    const c = CARS[id]; assert.ok(c.mass === 1270 && c.power === 276 && Math.abs(c.a + c.b - 2.425) < 1e-9);
    // the tires without help: braking straight never sees it
    const car = setup(id, 60), i = { ...idle(), brake: 1 }; let most = 0; run(car, new Road(1, true), 2, i, () => { most = Math.max(most, -car.ax / 9.81); }); t.diagnostic(`${id}: brakes at ${most.toFixed(2)} g without help`); assert.ok(most > 0.8 && most < 1.1);
  }
});

test('parts can change any number while driving', () => {
  const pull = (n: CarNumbers): number => { const car = new Car(n, n); car.place(null, 0, 0, 20); const i = { ...idle(), throttle: 1 }; for (let k = 0; k < 4 / STEP; k++) car.step(i, null); return car.speed; };
  const stock = CARS.grip, light = { ...stock, mass: 1100 }, strong = { ...stock, power: 400 }; assert.ok(pull(light) > pull(stock) + 0.5 && pull(strong) > pull(stock) + 1);
  const car = new Car({ ...stock }, { ...stock }); car.place(null, 0, 0, 30); const i = { ...idle(), throttle: 1 }; for (let k = 0; k < 120; k++) car.step(i, null); const was = car.speed; car.use({ ...stock, power: 500, mass: 1000, grip: 1.2, gears: [14, 9, 6.5, 5, 4, 3.2] }); car.step(i, null); assert.ok(Math.abs(car.speed - was) < 0.3 && car.faults === 0); for (let k = 0; k < 240; k++) car.step(i, null); assert.ok(car.speed > was + 5);
  assert.equal(stock.mass, 1270);
});
