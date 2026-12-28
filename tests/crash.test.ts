import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CrashWorld, type Shape } from '../src/sim/crash.ts';
import { K, K_START } from '../src/sim/knobs.ts';
import { Sim } from '../src/sim/sim.ts';
import { HALF_BODY, HALF_LENGTH } from '../src/sim/car.ts';
import { DEFAULT_TUNE, SPECS } from '../src/sim/params.ts';
import { LANE_WIDTH, Road } from '../src/sim/road.ts';
import { lab } from '../tools/crashlab.ts';
import { MPH, idle, presets, run, setup } from './helpers.ts';

// The first tests run with forgiveness off and compare the crash with textbook formulas.
// The later ones run with it on, the way the game is played.

/** The formulas know nothing about flips, so the raw tests run with them switched off. */
const flips = (on: boolean): void => { K.flipAt = on ? K_START.flipAt : 1e9; K.flipAtNpc = on ? K_START.flipAtNpc : 1e9; };

const near = (got: number, want: number, off: number, what: string): void =>
  assert.ok(Math.abs(got - want) <= off, `${what}: got ${got.toFixed(3)}, formula ${want.toFixed(3)}, allowed ${off.toFixed(3)}`);

test('real physics: two cars crumple together at the shared speed (m1 v1 + m2 v2) / (m1 + m2)', async (t) => {
  flips(false);
  let worst = 0;
  for (const preset of presets) for (const [mph, npc] of [[80, 55], [100, 55], [135, 55], [60, 0], [100, 0]]) {
    const r = await lab({ preset, mph, offset: 0, npc: { mph: npc } });
    const m1 = DEFAULT_TUNE[preset].mass, m2 = 700 + 2.3 * 380;
    const shared = (m1 * mph + m2 * npc) / (m1 + m2) / MPH;
    const off = Math.abs(mph / MPH - r.dv - shared) / (mph / MPH);
    worst = Math.max(worst, off);
    near(mph / MPH - r.dv, shared, (0.08 * mph) / MPH, `${preset} ${mph} into ${npc}`);
    near(r.momentum, 1, 0.04, 'momentum kept');
  }
  t.diagnostic(`worst miss ${(worst * 100).toFixed(1)}% of the speed`);
});

test('real physics: off-centre hits keep the total spin (angular momentum) of the two cars', async (t) => {
  flips(false);
  const crash = await CrashWorld.create(1);
  const road = new Road(1, true);
  const a: Shape = { halfWid: HALF_BODY, halfLen: HALF_LENGTH, height: 1.42, mass: 2050, truck: false };
  const b: Shape = { halfWid: 0.92, halfLen: 2.3, height: 1.5, mass: 1574, truck: false };
  const inertia = (s: Shape): number => (s.mass * (s.halfLen ** 2 * 4 + s.halfWid ** 2 * 4)) / 12 / K.twist;
  let turnedMost = 0, worst = 0;
  for (const offset of [-1.4, -0.8, 0, 0.5, 1.1]) for (const closing of [10, 20, 35]) {
    crash.release(0); crash.release(1);
    const z = -200;
    crash.activate(0, a, offset, z, 0, 0, -closing - 10, 0);
    crash.activate(1, b, 0, z - HALF_LENGTH - 2.3 - 0.02, 0, 0, -10, 0);
    // spin about the up axis of both cars together, around a fixed point: impacts cannot change it
    const spin = (): number => {
      let sum = 0;
      for (const [i, s] of [[0, a], [1, b]] as const) sum += -inertia(s) * crash.yawRate[i] + s.mass * ((crash.z[i] - z) * crash.vx[i] - crash.x[i] * crash.vz[i]);
      return sum;
    };
    const L0 = spin();
    let J = 0;
    for (let n = 0; n < 4; n++) { const v = crash.vz[0]; crash.begin(); crash.step(road, 200); J = Math.max(J, a.mass * Math.abs(crash.vz[0] - v)); }
    const scale = a.mass * closing * 1.5;
    worst = Math.max(worst, Math.abs(spin() - L0) / scale);
    near(spin(), L0, 0.12 * scale, `offset ${offset} closing ${closing}`);
    assert.ok(J > 0, 'they touched');
    if (Math.abs(offset) < 0.01) assert.ok(Math.abs(crash.yawRate[0]) < 0.05, 'a square hit does not turn the car');
    // it can never turn more than the whole push at the far corner of the nose would give
    const most = (J * Math.hypot(HALF_LENGTH * 0.3, HALF_BODY)) / inertia(a);
    assert.ok(Math.abs(crash.yawRate[0]) <= most, `turned ${crash.yawRate[0]}, limit ${most}`);
    turnedMost = Math.max(turnedMost, Math.abs(crash.yawRate[0]));
  }
  t.diagnostic(`worst miss ${(worst * 100).toFixed(1)}%, fastest spin ${(turnedMost * 57.3).toFixed(0)} deg/s`);
});

test('real physics: a crash never creates energy, and damage equals the real change of speed', async (t) => {
  flips(false);
  let n = 0, gain = 0, miss = 0;
  for (const preset of presets) {
    for (const mph of [60, 90, 135]) for (const offset of [-1.4, 0, 0.8]) for (const truck of [false, true]) for (const angle of [-8, 8]) {
      const r = await lab({ preset, mph, offset, angle, npc: { mph: 55, truck }, seconds: 1.2 });
      if (r.control === -2) continue;
      n++; gain = Math.max(gain, r.gain); miss = Math.max(miss, Math.abs(r.told - r.dv) / Math.max(5, r.dv));
    }
    for (const mph of [40, 80, 140]) for (const angle of [5, 20, 45, 90]) {
      const r = await lab({ preset, mph, angle, seconds: 3 });
      n++; gain = Math.max(gain, r.gain);
      assert.ok(r.dv <= (mph / MPH) * 1.25, `wall ${mph} at ${angle}: speed change ${r.dv}`);
      if (angle === 90) assert.ok(r.mph < 0.2 * mph, `straight into a wall stops you, ${r.mph}`);
    }
  }
  t.diagnostic(`${n} crashes, most energy gained ${(gain * 100).toFixed(2)}%, damage off by at most ${(miss * 100).toFixed(0)}%`);
  assert.ok(gain < 0.01, `energy rose ${gain}`);
  assert.ok(miss < 0.3, `damage off by ${miss}`);
});

test('real physics: braking and cornering match v^2 / (2 mu g) and v^2 / r', (t) => {
  for (const id of presets) {
    const car = setup(id, 60);
    const from = car.pose.s, input = idle();
    input.brake = 1;
    run(car, new Road(1, true), 6, input, () => car.speed < 0.3);
    const mu = car.tune.grip, dist = car.pose.s - from, best = (60 / MPH) ** 2 / (2 * mu * 9.81);
    assert.ok(dist > best * 0.9 && dist < best * 1.45, `${id} stops in ${dist.toFixed(1)} m, perfect is ${best.toFixed(1)}`);
    const c = setup(id, 70, null);
    const turn = idle();
    turn.steer = 1; turn.throttle = 0.45;
    let ay = 0, vr = 0, k = 0;
    run(c, null, 2.5, turn, (time) => { if (time > 1.5) { ay += Math.abs(c.ay); vr += Math.abs(c.yawRate) * c.speed; k++; } });
    near(vr / k, ay / k, 0.1 * (ay / k), `${id} yaw rate x speed = sideways pull`);
    t.diagnostic(`${id}: 60-0 in ${dist.toFixed(1)} m (perfect tires ${best.toFixed(1)} m), corners at ${(ay / k / 9.81).toFixed(2)} g`);
  }
});

test('small bumps do not spin anyone', async (t) => {
  flips(true);
  for (const forgive of [0, 1]) {
    let mine = 0, other = 0, hurt = 0, n = 0;
    for (const preset of presets) for (const faster of [4, 10, 16]) for (const base of [40, 70, 100]) for (const offset of [-1.6, -0.7, 0, 1.2]) for (const angle of [-6, 0, 6]) for (const throttle of [0, 1]) {
      const r = await lab({ preset, mph: base + faster, offset, angle, throttle, forgive, npc: { mph: base }, seconds: 2.5 });
      if (r.control === -2) continue;
      n++; mine = Math.max(mine, r.turned); other = Math.max(other, r.npcTurned); hurt = Math.max(hurt, r.hurt);
    }
    t.diagnostic(`forgive ${forgive}: ${n} bumps, mine turned at most ${mine.toFixed(0)} deg, other ${other.toFixed(0)}, damage ${hurt.toFixed(2)}`);
    assert.ok(mine < (forgive ? 25 : 45) && other < 45 && hurt < 0.15);
  }
});

test('you can hit cars and keep going, but not through everything', async (t) => {
  flips(true);
  for (const preset of presets) for (const mph of [70, 90, 105]) for (const offset of [-1.2, 0, 0.7]) {
    const r = await lab({ preset, mph, offset, throttle: 1, forgive: 1, npc: { mph: 55 }, seconds: 3 });
    assert.ok(!r.dead && r.control >= 0 && r.control < 0.7 && r.mph > 55 && r.turned < 30, `${preset} ${mph} off ${offset}: ${JSON.stringify(r)}`);
  }
  const wall = await lab({ mph: 140, angle: 80, forgive: 1 });
  const parked = await lab({ mph: 150, offset: 0, forgive: 1, npc: { mph: 0 } });
  t.diagnostic(`140 into a wall: damage ${wall.hurt.toFixed(1)}; 150 into a parked car: ${parked.hurt.toFixed(1)}`);
  assert.ok(wall.dead && parked.dead);
});

test('big hits: the tail stays behind you, and below 50 mph closing speed nobody flips', async (t) => {
  flips(true);
  let n = 0, most = 0, up = 1;
  for (const preset of presets) for (const mph of [80, 105]) {
    for (const offset of [-1.3, -0.6, 0, 0.6, 1.3]) for (const angle of [-8, 0, 8]) for (const truck of [false, true]) {
      const r = await lab({ preset, mph, offset, angle, forgive: 1, npc: { mph: 55, truck }, seconds: 3 });
      if (r.control === -2) continue;
      n++; most = Math.max(most, r.turned); up = Math.min(up, r.up);
    }
  }
  t.diagnostic(`${n} hits, turned at most ${most.toFixed(0)} deg, least upright ${up.toFixed(2)}`);
  assert.ok(most < 60 && up > 0.5);
});

test('turning at speed: a lane change takes no longer at 140 than at 60', (t) => {
  for (const id of presets) {
    const took = [60, 140].map((mph) => {
      const road = new Road(1, true), car = setup(id, mph, road, 0), from = car.pose.d, input = idle();
      input.steer = 1; input.throttle = 0.5;
      return run(car, road, 3, input, () => car.pose.d - from > 3.7);
    });
    t.diagnostic(`${id}: 3.7 m sideways in ${took.map((s) => s.toFixed(2)).join(' s at 60, ')} s at 140`);
    assert.ok(took[1] <= took[0] * 1.05);
  }
});

test('gaps in heavy traffic fit the player car', async (t) => {
  const road = new Road(5);
  const sim = await Sim.create(road, SPECS.grip, { ...DEFAULT_TUNE.grip });
  const { car, traffic: tr } = sim;
  car.canCrash = false;
  tr.density = 0.9;
  car.place(road, 100, 0, 26);
  tr.setEnabled(true, car);
  let pairs = 0, fit = 0, tight = 9, rows = 0, rowFit = 0;
  for (let n = 0; n < 120 * 60; n++) {
    // ride along without touching anyone
    car.pose.s += 28 / 120; road.ensure(car.pose.s + 1500);
    const p = road.at(car.pose.s, { x: 0, z: 0, psi: 0, k: 0 });
    car.pose.x = p.x; car.pose.z = p.z; car.pose.d = 40; car.u = 28;
    tr.step(road, car);
    if (n < 600 || n % 60) continue;
    for (let i = 0; i < tr.live.length; i++) for (let j = 0; j < tr.live.length; j++) {
      if (i === j || !tr.live[i] || !tr.live[j] || tr.goal[i] !== tr.lane[i] || tr.goal[j] !== tr.lane[j] || tr.crash.active[i + 1] || tr.crash.active[j + 1]) continue;
      const ds = tr.s[j] - tr.s[i], long = tr.halfLen[i] + tr.halfLen[j];
      if (tr.lane[j] - tr.lane[i] === 1 && Math.abs(ds) < long) {
        const gap = tr.d[j] - tr.d[i] - tr.halfWid[i] - tr.halfWid[j];
        pairs++; if (gap > HALF_BODY * 2 + 0.2) fit++; tight = Math.min(tight, gap);
      } else if (tr.lane[j] === tr.lane[i] && ds > 0 && ds < 40) { rows++; if (ds - long > HALF_LENGTH * 2) rowFit++; }
    }
  }
  t.diagnostic(`side by side: ${((100 * fit) / pairs).toFixed(1)}% of ${pairs} fit, tightest ${tight.toFixed(2)} m (car ${(HALF_BODY * 2).toFixed(2)} m, lane ${LANE_WIDTH} m); nose to tail: ${((100 * rowFit) / rows).toFixed(1)}% of ${rows} fit`);
  assert.ok(pairs > 200 && fit / pairs > 0.97 && rowFit / rows > 0.97);
});
