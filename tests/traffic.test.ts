import test from 'node:test';
import assert from 'node:assert/strict';
import { MPH, idle, run, setup } from './helpers.ts';
import { HALF_BODY, type Car } from '../src/sim/car.ts';
import { CrashWorld } from '../src/sim/crash.ts';
import { Sim } from '../src/sim/sim.ts';
import { DEFAULT_TUNE, SPECS } from '../src/sim/params.ts';
import { COMMUTER, DISTRACTED, MAX_TRAFFIC, NERVOUS, SPEEDER, TRUCK, Traffic } from '../src/sim/traffic.ts';
import { HALF_WIDTH, Road, laneCentre } from '../src/sim/road.ts';

const crash = await CrashWorld.create(MAX_TRAFFIC);
function fresh(seed: number): Traffic {
  for (let i = 0; i <= MAX_TRAFFIC; i++) crash.release(i);
  return new Traffic(crash, seed);
}
/** one full step of traffic plus crash physics, without a player car */
function tick(tr: Traffic, road: Road, car: Car): void {
  crash.begin();
  tr.step(road, car);
  crash.step(road, car.pose.s);
  tr.spread(road);
}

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

for (const density of [0.5, 1]) {
  test(`traffic at density ${density}: never a wall, keeps distance, blinks first`, (t) => {
    const road = new Road(4);
    const car = setup('grip', 110, road);
    const tr = fresh(3);
    tr.density = density;
    car.pose.s = 1500;
    tr.setEnabled(true, car);
    // A ghost player: moves along at changing speed without touching anything.
    let pace = 0, narrow = 99, bump = 0, changes = 0, silent = 0, count = 0, samples = 0;
    const lane = new Int8Array(MAX_TRAFFIC), blink = new Float64Array(MAX_TRAFFIC), born = new Uint32Array(MAX_TRAFFIC);
    const kinds = new Set<number>();
    for (let n = 0; n < 120 * 420; n++) {
      const time = n / 120;
      const v = 45 + 25 * Math.sin(time * 0.05);
      car.u = car.speed = v;
      car.pose.s += v / 120;
      car.pose.d = 40; // off to the side, so only traffic is measured
      road.ensure(car.pose.s + 1500);
      tick(tr, road, car);
      for (let i = 0; i < MAX_TRAFFIC; i++) {
        // same car as last step, now in another lane: it must have been blinking for a while
        if (tr.live[i] && tr.born[i] === born[i] && tr.lane[i] !== lane[i]) { changes++; if (blink[i] < 0.6) silent++; }
        blink[i] = tr.signal[i] ? blink[i] + 1 / 120 : 0;
        lane[i] = tr.lane[i]; born[i] = tr.born[i];
        if (tr.live[i]) kinds.add(tr.kind[i]);
      }
      if (n % 30 === 0) {
        for (let i = 0; i < MAX_TRAFFIC; i++) {
          if (!tr.live[i]) continue;
          count++;
          pace += tr.speed[i];
          narrow = Math.min(narrow, widestGap(tr, tr.s[i]));
          for (let j = 0; j < i; j++) {
            if (tr.live[j] && Math.abs(tr.s[i] - tr.s[j]) < tr.halfLen[i] + tr.halfLen[j] && Math.abs(tr.d[i] - tr.d[j]) < tr.halfWid[i] + tr.halfWid[j]) bump++;
          }
        }
        samples++;
      }
    }
    t.diagnostic(`7 min: ${(count / samples).toFixed(0)} cars on average, narrowest best gap ${narrow.toFixed(2)} m (car is ${(HALF_BODY * 2).toFixed(1)} m), ${changes} lane changes, ${silent} without blinker, ${bump} overlaps, average ${((pace / count) * MPH).toFixed(0)} mph`);
    assert.ok(narrow > 2.6);
    assert.equal(bump, 0);
    assert.equal(silent, 0);
    assert.equal(kinds.size, 5, 'every driver type shows up');
    assert.ok(changes > 15);
    assert.ok(count / samples > MAX_TRAFFIC * density * 0.7);
  });
}

test('near miss fires once per close pass', () => {
  const road = new Road(1, true);
  const car = setup('grip', 130, road);
  const tr = fresh(1);
  tr.density = 0;
  tr.setEnabled(true, car);
  tr.live.fill(0);
  tr.live[0] = 1; tr.s[0] = tr.ps[0] = car.pose.s + 80; tr.d[0] = tr.pd[0] = 2.5; tr.lane[0] = tr.goal[0] = 3;
  tr.halfLen[0] = 2.3; tr.halfWid[0] = 0.92; tr.speed[0] = tr.cruise[0] = 28; tr.timer0();
  const input = idle(); input.throttle = 0.6;
  let events = 0;
  run(car, road, 4, input, () => { tick(tr, road, car); tr.d[0] = 2.5; for (let i = 0; i < tr.passCount; i++) if (tr.passes[i].near) events++; });
  assert.equal(events, 1);
  assert.equal(tr.crashes, 0);
});

test('traffic step cost at full density', (t) => {
  const road = new Road(4);
  const car = setup('grip', 100, road);
  const tr = fresh(3);
  tr.density = 1;
  tr.setEnabled(true, car);
  for (let i = 0; i < 2000; i++) tick(tr, road, car);
  const a = performance.now();
  for (let i = 0; i < 6000; i++) tick(tr, road, car);
  t.diagnostic(`${(((performance.now() - a) / 6000) * 1000).toFixed(0)} microseconds per step`);
});

function lone(kind: number, ahead: number, d: number, lane: number, speed: number, tr = fresh(5)): { road: Road; car: ReturnType<typeof setup>; tr: Traffic } {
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
      const { road, car, tr } = lone(kind, 25, laneCentre(3), 3, 28, fresh(seed));
      car.place(road, 100, laneCentre(3) - 2.75, 90 / MPH);
      const input = { ...idle(), throttle: 0.5 };
      run(car, road, 6, input, () => {
        tick(tr, road, car);
        for (let i = 1; i < MAX_TRAFFIC; i++) tr.live[i] = 0;
        honks += tr.honkCount;
        if (tr.nearMisses) { moved = Math.max(moved, tr.d[0] - laneCentre(3)); slowest = Math.min(slowest, tr.speed[0]); fastest = Math.max(fastest, tr.speed[0]); }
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
    tick(tr, road, car);
    for (let i = 1; i < MAX_TRAFFIC; i++) tr.live[i] = 0;
    if (tr.signal[0]) signalled = true;
  });
  assert.ok(signalled && tr.lane[0] !== 2);
});

interface Scene { mph: number; d?: number; angle?: number; npc?: { d: number; ahead: number; v: number; kind?: number }; seconds?: number }
async function crashScene(o: Scene): Promise<{ sim: Sim; topY: number; flipped: boolean; hits: number }> {
  const road = new Road(1, true);
  const sim = await Sim.create(road, SPECS.grip, { ...DEFAULT_TUNE.grip });
  const { car, traffic: t } = sim;
  t.density = 0;
  t.setEnabled(true, car);
  t.live.fill(0);
  const v = o.mph / MPH, a = o.angle ?? 0;
  car.place(road, 200, o.d ?? 0, v);
  car.pose.yaw = a; car.vx = Math.sin(a) * v; car.vz = -Math.cos(a) * v;
  const n = o.npc;
  if (n) {
    const truck = n.kind === TRUCK;
    t.live[0] = 1; t.kind[0] = n.kind ?? COMMUTER; t.s[0] = t.ps[0] = 200 + n.ahead; t.d[0] = t.pd[0] = n.d; t.lane[0] = t.goal[0] = 2;
    t.speed[0] = t.cruise[0] = n.v; t.halfLen[0] = truck ? 4.6 : 2.3; t.halfWid[0] = truck ? 1.22 : 0.92; t.height[0] = truck ? 3.4 : 1.5; t.timer0();
  }
  let topY = 0, flipped = false, hits = 0;
  for (let i = 0; i < 120 * (o.seconds ?? 6); i++) {
    sim.step(idle());
    for (let k = 1; k < MAX_TRAFFIC; k++) if (t.live[k]) { t.live[k] = 0; sim.crash.release(k + 1); }
    hits += sim.crash.impactCount;
    for (let k = 0; k < 2; k++) if (sim.crash.active[k]) { topY = Math.max(topY, sim.crash.y[k]); if (sim.crash.upright[k] < 0) flipped = true; }
  }
  return { sim, topY, flipped, hits };
}

test('crash outcomes make sense', async (t) => {
  const out = (name: string, r: Awaited<ReturnType<typeof crashScene>>): void => t.diagnostic(`${name}: my damage ${r.sim.car.hurt.toFixed(2)}${r.sim.car.dead ? ' (dead)' : ''}, ${(r.sim.car.speed * MPH).toFixed(0)} mph after, their damage ${r.sim.traffic.hurt[0].toFixed(2)}, state ${r.sim.traffic.wreck[0]}, highest ${r.topY.toFixed(1)} m, flipped ${r.flipped}`);
  const rub = await crashScene({ mph: 90, d: 1.95, angle: -0.05, npc: { d: 0, ahead: 2, v: 35 } });
  const tap = await crashScene({ mph: 72, d: 0.2, npc: { d: 0, ahead: 9, v: 27 } });
  const rear = await crashScene({ mph: 140, d: 0.9, npc: { d: 0, ahead: 15, v: 27 } });
  const truck = await crashScene({ mph: 150, d: 0.5, npc: { d: 0, ahead: 18, v: 24, kind: TRUCK } });
  const glance = await crashScene({ mph: 120, d: 8, angle: 0.06 });
  const wall = await crashScene({ mph: 120, d: 0, angle: 1.05 });
  out('side rub', rub); out('12 mph tap', tap); out('140 into 60', rear); out('truck at 150', truck); out('wall glance', glance); out('wall head on', wall);
  assert.ok(rub.sim.car.hurt < 0.1 && !rub.sim.tumbling);
  assert.ok(tap.sim.car.hurt < 0.25 && !tap.sim.car.dead);
  assert.ok(rear.sim.traffic.hurt[0] >= 1 && rear.sim.traffic.wreck[0] === 3, 'a car hit that hard does not drive on');
  assert.ok(truck.sim.car.dead);
  assert.ok(glance.sim.car.hurt < 0.35);
  assert.ok(wall.sim.car.dead && wall.sim.car.speed < 5);
  for (const r of [rub, tap, rear, truck, glance, wall]) assert.ok(r.topY < 6, 'nothing launches into the sky');
});

test('reset gives back a working car', async () => {
  const { sim } = await crashScene({ mph: 120, angle: 1.05 });
  assert.ok(sim.car.dead);
  sim.reset(20);
  assert.ok(!sim.tumbling && !sim.car.dead && sim.car.hurt === 0);
  const go = { ...idle(), throttle: 1 };
  for (let i = 0; i < 360; i++) sim.step(go);
  assert.ok(sim.car.speed > 30);
});

test('five minutes of crashing through full traffic stays sane', async (t) => {
  const road = new Road(4);
  const sim = await Sim.create(road, SPECS.grip, { ...DEFAULT_TUNE.grip });
  const { car, traffic: tr } = sim;
  tr.density = 1;
  car.place(road, 60, 0, 30);
  tr.setEnabled(true, car);
  const input = idle();
  let resets = 0, stuck = 0, most = 0, topY = 0, energy = 0, worst = 0, dead = 0;
  for (let i = 0; i < 120 * 300; i++) {
    input.throttle = 1;
    input.steer = Math.sign(Math.sin(i * 0.004) * 3 - car.pose.d * 0.25 - (car.yawRate * 2)) * (i % 30 < 14 ? 1 : 0);
    road.ensure(car.pose.s + 2400);
    const a = performance.now();
    sim.step(input);
    worst = Math.max(worst, performance.now() - a);
    stuck = car.speed < 3 ? stuck + 1 : 0;
    if (stuck > 240 || car.dead) { if (car.dead) dead++; sim.reset(30); resets++; stuck = 0; }
    most = Math.max(most, sim.crash.count);
    for (let k = 0; k < sim.crash.slots; k++) if (sim.crash.active[k]) { topY = Math.max(topY, sim.crash.y[k]); energy = Math.max(energy, Math.hypot(sim.crash.vx[k], sim.crash.vy[k], sim.crash.vz[k])); }
  }
  t.diagnostic(`${(car.pose.s / 1609).toFixed(1)} miles, ${tr.crashes} cars hit, ${dead} times wrecked, most bodies at once ${most}, highest ${topY.toFixed(1)} m, fastest wreck ${(energy * MPH).toFixed(0)} mph, slowest step ${worst.toFixed(1)} ms`);
  assert.equal(car.faults, 0);
  assert.ok(topY < 8 && energy < 100);
});

test('damage 0 keeps cars alive', async () => {
  const road = new Road(1, true);
  const sim = await Sim.create(road, SPECS.grip, { ...DEFAULT_TUNE.grip });
  sim.damage = 0;
  sim.car.place(road, 200, 6, 40);
  sim.car.pose.yaw = 0.3; sim.car.vx = Math.sin(0.3) * 40; sim.car.vz = -Math.cos(0.3) * 40;
  for (let i = 0; i < 600; i++) sim.step(idle());
  assert.equal(sim.car.hurt, 0);
});
