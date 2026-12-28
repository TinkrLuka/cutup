import test from 'node:test';
import assert from 'node:assert/strict';
import { MPH, idle, run, setup } from './helpers.ts';
import { HALF_BODY } from '../src/sim/car.ts';
import { MAX_TRAFFIC, Traffic } from '../src/sim/traffic.ts';
import { HALF_WIDTH, LANES, Road, laneCentre } from '../src/sim/road.ts';

/** Widest open gap across the road in the 14 m around s. */
function widestGap(tr: Traffic, s: number): number {
  const cars: [number, number][] = [];
  for (let i = 0; i < MAX_TRAFFIC; i++) {
    if (tr.live[i] && Math.abs(tr.s[i] - s) < 7 + tr.halfLen[i]) cars.push([tr.d[i] - tr.halfWid[i], tr.d[i] + tr.halfWid[i]]);
  }
  cars.sort((a, b) => a[0] - b[0]);
  let edge = -HALF_WIDTH, best = 0;
  for (const [l, r] of cars) { best = Math.max(best, l - edge); edge = Math.max(edge, r); }
  return Math.max(best, HALF_WIDTH - edge);
}

for (const density of [0.65, 1]) {
  test(`traffic at density ${density}: never a wall, keeps distance, blinks first`, (t) => {
    const road = new Road(4);
    const car = setup('grip', 110, road);
    const tr = new Traffic(3);
    tr.density = density;
    car.pose.s = 1500;
    tr.setEnabled(true, car);
    // A ghost player: moves along at changing speed without touching anything.
    let narrow = 99, bump = 0, changes = 0, silent = 0, count = 0, samples = 0;
    const moving = new Uint8Array(MAX_TRAFFIC);
    for (let n = 0; n < 120 * 420; n++) {
      const time = n / 120;
      const v = 45 + 25 * Math.sin(time * 0.05);
      car.u = car.speed = v;
      car.pose.s += v / 120;
      car.pose.d = 40; // off to the side, so only traffic is measured
      road.ensure(car.pose.s + 1500);
      tr.step(road, car);
      for (let i = 0; i < MAX_TRAFFIC; i++) {
        const now = Math.abs(tr.yaw[i]) > 0.004 ? 1 : 0;
        if (tr.live[i] && now && !moving[i]) { changes++; if (!tr.signal[i]) silent++; }
        moving[i] = now;
      }
      if (n % 30 === 0) {
        for (let i = 0; i < MAX_TRAFFIC; i++) {
          if (!tr.live[i]) continue;
          count++;
          narrow = Math.min(narrow, widestGap(tr, tr.s[i]));
          for (let j = 0; j < i; j++) {
            if (tr.live[j] && Math.abs(tr.s[i] - tr.s[j]) < tr.halfLen[i] + tr.halfLen[j] && Math.abs(tr.d[i] - tr.d[j]) < tr.halfWid[i] + tr.halfWid[j]) bump++;
          }
        }
        samples++;
      }
    }
    t.diagnostic(`7 min: ${(count / samples).toFixed(0)} cars on average, narrowest best gap ${narrow.toFixed(2)} m (car is ${(HALF_BODY * 2).toFixed(1)} m), ${changes} lane changes, ${silent} without blinker, ${bump} overlaps`);
    assert.ok(narrow > 3.3);
    assert.equal(bump, 0);
    assert.equal(silent, 0);
    assert.ok(changes > 15);
    assert.ok(count / samples > MAX_TRAFFIC * density * 0.8);
  });
}

test('near miss fires once per close pass', () => {
  const road = new Road(1, true);
  const car = setup('grip', 130, road);
  const tr = new Traffic(1);
  tr.density = 0;
  tr.setEnabled(true, car);
  tr.live.fill(0);
  tr.live[0] = 1; tr.s[0] = tr.ps[0] = car.pose.s + 80; tr.d[0] = tr.pd[0] = 2.5; tr.lane[0] = tr.goal[0] = 3;
  tr.halfLen[0] = 2.3; tr.halfWid[0] = 0.92; tr.speed[0] = tr.cruise[0] = 28; tr.timer0();
  const input = idle(); input.throttle = 0.6;
  let events = 0;
  run(car, road, 4, input, () => { tr.step(road, car); tr.d[0] = 2.5; for (let i = 0; i < tr.passCount; i++) if (tr.passes[i].near) events++; });
  assert.equal(events, 1);
  assert.equal(tr.crashes, 0);
});

test('collisions: a side rub slows a little, a square rear hit spins and slows a lot', (t) => {
  const go = (offset: number, angle: number, mph: number, ahead = 30): { lost: number; turned: number; faults: number } => {
    const road = new Road(1, true);
    const car = setup('grip', mph, road);
    const tr = new Traffic(1);
    tr.setEnabled(true, car);
    tr.live.fill(0);
    tr.live[0] = 1; tr.s[0] = tr.ps[0] = car.pose.s + ahead; tr.d[0] = tr.pd[0] = offset; tr.lane[0] = tr.goal[0] = offset > 3 ? 3 : 2;
    tr.halfLen[0] = 2.3; tr.halfWid[0] = 0.92; tr.speed[0] = tr.cruise[0] = 28; tr.timer0();
    car.pose.yaw = angle;
    car.vx = Math.sin(angle) * mph / MPH; car.vz = -Math.cos(angle) * mph / MPH;
    let turned = 0;
    run(car, road, 2.5, idle(), () => { tr.step(road, car); for (let i = 1; i < MAX_TRAFFIC; i++) tr.live[i] = 0; turned = Math.max(turned, Math.abs(car.pose.yaw)); });
    return { lost: mph - car.speed * MPH, turned: turned * 57.3, faults: car.faults };
  };
  const coast = go(12, 0, 90).lost;
  const rub = go(2.2, 0.08, 90, 3);
  const square = go(0.9, 0, 130);
  t.diagnostic(`rub: -${(rub.lost - coast).toFixed(0)} mph, turned ${rub.turned.toFixed(0)} deg; hit at 130: -${square.lost.toFixed(0)} mph, turned ${square.turned.toFixed(0)} deg`);
  assert.ok(rub.lost - coast < 20 && rub.turned < 15);
  assert.ok(square.lost > 30 && square.turned > 45);
  assert.equal(rub.faults + square.faults, 0);
  assert.ok(LANES === 5);
});

test('traffic step cost at full density', (t) => {
  const road = new Road(4);
  const car = setup('grip', 100, road);
  const tr = new Traffic(3);
  tr.density = 1;
  tr.setEnabled(true, car);
  for (let i = 0; i < 2000; i++) tr.step(road, car);
  const a = performance.now();
  for (let i = 0; i < 6000; i++) tr.step(road, car);
  t.diagnostic(`${(((performance.now() - a) / 6000) * 1000).toFixed(0)} microseconds per step`);
});
