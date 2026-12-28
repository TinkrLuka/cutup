import test from 'node:test';
import assert from 'node:assert/strict';
import { MPH, idle, run, setup } from './helpers.ts';
import { HALF_BODY } from '../src/sim/car.ts';
import { COMMUTER, DISTRACTED, MAX_TRAFFIC, NERVOUS, SPEEDER, TRUCK, Traffic } from '../src/sim/traffic.ts';
import { HALF_WIDTH, LANES, Road } from '../src/sim/road.ts';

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
    const lane = new Int8Array(MAX_TRAFFIC), blink = new Float64Array(MAX_TRAFFIC), was = new Float64Array(MAX_TRAFFIC);
    const kinds = new Set<number>();
    for (let n = 0; n < 120 * 420; n++) {
      const time = n / 120;
      const v = 45 + 25 * Math.sin(time * 0.05);
      car.u = car.speed = v;
      car.pose.s += v / 120;
      car.pose.d = 40; // off to the side, so only traffic is measured
      road.ensure(car.pose.s + 1500);
      tr.step(road, car);
      for (let i = 0; i < MAX_TRAFFIC; i++) {
        // same car as last step, now in another lane: it must have been blinking for a while
        if (tr.live[i] && Math.abs(tr.s[i] - was[i]) < 2 && tr.lane[i] !== lane[i]) { changes++; if (blink[i] < 0.6) silent++; }
        blink[i] = tr.signal[i] ? blink[i] + 1 / 120 : 0;
        lane[i] = tr.lane[i]; was[i] = tr.s[i];
        if (tr.live[i]) kinds.add(tr.kind[i]);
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
    assert.equal(kinds.size, 5, 'every driver type shows up');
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

function lone(kind: number, ahead: number, d: number, lane: number, speed: number, tr = new Traffic(5)): { road: Road; car: ReturnType<typeof setup>; tr: Traffic } {
  const road = new Road(1, true);
  const car = setup('grip', 90, road);
  tr.density = 0;
  tr.setEnabled(true, car);
  tr.live.fill(0);
  tr.live[0] = 1; tr.kind[0] = kind; tr.lane[0] = tr.goal[0] = lane;
  tr.s[0] = tr.ps[0] = car.pose.s + ahead; tr.d[0] = tr.pd[0] = d; tr.speed[0] = tr.cruise[0] = speed;
  tr.halfLen[0] = 2.3; tr.halfWid[0] = 0.92; tr.timer0();
  return { road, car, tr };
}

test('drivers react to a close pass in their own way', (t) => {
  const names = ['commuter', 'truck', 'speeder', 'nervous', 'distracted'];
  for (const kind of [COMMUTER, TRUCK, SPEEDER, NERVOUS, DISTRACTED]) {
    let honks = 0, moved = 0, slowest = 99, fastest = 0, fault = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const { road, car, tr } = lone(kind, 25, 3.7, 3, 28, new Traffic(seed));
      car.place(road, 100, 0.95, 90 / MPH);
      const input = { ...idle(), throttle: 0.5 };
      run(car, road, 6, input, () => {
        tr.step(road, car);
        for (let i = 1; i < MAX_TRAFFIC; i++) tr.live[i] = 0;
        honks += tr.honkCount;
        if (tr.nearMisses) { moved = Math.max(moved, tr.d[0] - 3.7); slowest = Math.min(slowest, tr.speed[0]); fastest = Math.max(fastest, tr.speed[0]); }
      });
      fault += tr.crashes;
    }
    t.diagnostic(`${names[kind]}: ${honks}/12 honk, moves up to ${moved.toFixed(2)} m, speed ${(slowest * MPH).toFixed(0)}-${(fastest * MPH).toFixed(0)} mph`);
    assert.equal(fault, 0);
    if (kind === SPEEDER) assert.ok(fastest > 34, 'speeder gives chase');
    if (kind === NERVOUS) assert.ok(slowest < 25, 'nervous driver brakes');
    if (kind !== DISTRACTED) assert.ok(honks > 0);
  }
});

test('tailgating a commuter makes them signal and move over', () => {
  const { road, car, tr } = lone(COMMUTER, 13, 0, 2, 30);
  let signalled = false;
  const input = idle();
  run(car, road, 12, input, () => {
    // hold station right behind
    input.throttle = car.u < tr.speed[0] ? 0.6 : 0;
    input.brake = car.u > tr.speed[0] + 1 ? 0.4 : 0;
    tr.step(road, car);
    for (let i = 1; i < MAX_TRAFFIC; i++) tr.live[i] = 0;
    if (tr.signal[0]) signalled = true;
  });
  assert.ok(signalled && tr.lane[0] !== 2);
});

test('crashes spread, broken cars clear the lanes, and the road never blocks', (t) => {
  let piled = 0, parked = 0, narrow = 99, longest = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const road = new Road(4);
    const car = setup('grip', 110, road);
    const tr = new Traffic(seed);
    tr.density = 1;
    car.pose.s = 1500;
    tr.setEnabled(true, car);
    let gone = 0;
    for (let n = 0; n < 120 * 40; n++) {
      car.pose.s += 30 / 120; car.u = car.speed = 30; car.pose.d = 40;
      road.ensure(car.pose.s + 1500);
      if (n === 240) {
        // knock a mid-pack car sideways, as a hard hit would
        let hit = 0;
        for (let i = 0; i < MAX_TRAFFIC; i++) if (tr.live[i] && Math.abs(tr.s[i] - car.pose.s - 320) < Math.abs(tr.s[hit] - car.pose.s - 320)) hit = i;
        tr.knocked[hit] = 3; tr.wreck[hit] = 1;
      }
      tr.step(road, car);
      let limping = false;
      for (let i = 0; i < MAX_TRAFFIC; i++) {
        assert.ok(Number.isFinite(tr.s[i] + tr.d[i] + tr.yaw[i] + tr.speed[i]));
        if (tr.live[i] && tr.wreck[i] === 1) limping = true;
        if (tr.live[i] && n % 30 === 0) narrow = Math.min(narrow, widestGap(tr, tr.s[i]));
      }
      if (limping) gone += 1 / 120;
    }
    longest = Math.max(longest, gone);
    piled += tr.crashes;
    parked += tr.wreck.reduce((a, w, i) => a + (w === 2 && tr.live[i] ? 1 : 0), 0);
  }
  t.diagnostic(`10 crashes: ${piled} other cars caught up, ${parked} still parked on the shoulder in range, longest in lanes ${longest.toFixed(1)}s, narrowest best gap ${narrow.toFixed(2)} m`);
  assert.ok(narrow > 2.6);
  assert.ok(longest < 20);
});

test('a car knocked sideways takes the one behind with it', (t) => {
  const { road, car, tr } = lone(COMMUTER, 60, 0, 2, 12);
  tr.yaw[0] = 1.3; tr.knocked[0] = 3; tr.wreck[0] = 1;
  tr.live[1] = 1; tr.kind[1] = COMMUTER; tr.lane[1] = tr.goal[1] = 2; tr.s[1] = tr.ps[1] = tr.s[0] - 7; tr.d[1] = tr.pd[1] = 0.6;
  tr.speed[1] = tr.cruise[1] = 32; tr.halfLen[1] = 2.3; tr.halfWid[1] = 0.92;
  car.pose.d = 40; car.u = car.speed = 10;
  for (let n = 0; n < 120 * 25; n++) { car.pose.s += 10 / 120; tr.step(road, car); for (let i = 2; i < MAX_TRAFFIC; i++) tr.live[i] = 0; }
  t.diagnostic(`crashes ${tr.crashes}, states ${tr.wreck[0]} ${tr.wreck[1]}, parked at ${tr.d[0].toFixed(1)} m and ${tr.d[1].toFixed(1)} m`);
  assert.ok(tr.crashes >= 1);
  assert.equal(tr.wreck[0], 2);
  assert.ok(Math.abs(tr.d[0]) > 10);
});
