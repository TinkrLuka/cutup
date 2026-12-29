import test from 'node:test';
import assert from 'node:assert/strict';
import { DEG, MPH, idle, presets, run, setup } from './helpers.ts';
import { STEP } from '../src/sim/car.ts';
import { Road, HALF_WIDTH, LANE_WIDTH, laneCentre } from '../src/sim/road.ts';
import { Rng } from '../src/sim/rng.ts';

const note = (t: { diagnostic(m: string): void }, m: string): void => t.diagnostic(m);
const bounds = {
  // the real car: 5.0 to 5.5 s, 155 to 157 mph
  grip: { t60: [5, 5.7], top: [152, 160], b60: 42, lateral: 1.15 },
  drift: { t60: [5, 6], top: [152, 160], b60: 44, lateral: 1.0 },
} as const;

for (const id of presets) {
  const lim = bounds[id];

  test(`${id}: 0-60 and top speed`, (t) => {
    const road = new Road(1, true);
    const car = setup(id, 0, road);
    const input = idle();
    input.throttle = 1;
    let t60 = 0, t100 = 0, t150 = 0;
    run(car, road, 100, input, (time) => {
      const mph = car.speed * MPH;
      if (!t60 && mph >= 60) t60 = time;
      if (!t100 && mph >= 100) t100 = time;
      if (!t150 && mph >= 150) t150 = time;
    });
    const top = car.speed * MPH;
    note(t, `0-60 ${t60.toFixed(2)}s, 0-100 ${t100.toFixed(2)}s, 0-150 ${t150.toFixed(2)}s, top ${top.toFixed(0)} mph`);
    assert.ok(t60 > lim.t60[0] && t60 < lim.t60[1]);
    assert.ok(top > lim.top[0] && top < lim.top[1]);
    assert.ok(Math.abs(car.pose.d) < 0.2, 'runs straight');
  });

  test(`${id}: braking distance`, (t) => {
    for (const mph of [60, 150]) {
      const road = new Road(1, true);
      const car = setup(id, mph, road);
      const input = idle();
      input.brake = 1;
      const from = car.pose.s;
      const time = run(car, road, 15, input, () => car.speed < 0.3);
      const dist = car.pose.s - from;
      note(t, `${mph}-0 in ${dist.toFixed(1)} m (${(dist * 3.281).toFixed(0)} ft), ${time.toFixed(2)}s`);
      if (mph === 60) assert.ok(dist < lim.b60);
      assert.ok(Math.abs(car.beta) < 0.05);
    }
  });

  test(`${id}: cornering grip`, (t) => {
    const car = setup(id, 80, null);
    const input = { ...idle(), steer: 1, throttle: 0.25, analog: true };
    let peak = 0;
    run(car, null, 2, input, () => { peak = Math.max(peak, Math.abs(car.ay)); });
    note(t, `${(peak / 9.81).toFixed(2)} g at 80 mph`);
    assert.ok(peak / 9.81 > lim.lateral);
  });

  test(`${id}: key lane change at 150 mph`, (t) => {
    const road = new Road(1, true);
    const car = setup(id, 150, road, 1);
    const input = idle();
    input.throttle = 0.6;
    const from = car.pose.d;
    let reached = 0, beta = 0, furthest = 0;
    // one 0.33s press, then nothing
    run(car, road, 4, input, (time) => {
      input.steer = time < 0.33 ? 1 : 0;
      const moved = car.pose.d - from;
      furthest = Math.max(furthest, moved);
      beta = Math.max(beta, Math.abs(car.beta));
      if (!reached && moved > 2.4) reached = time;
    });
    const moved = car.pose.d - from;
    note(t, `one 0.33s press moves ${moved.toFixed(2)} m, clear of the lane in ${reached.toFixed(2)}s, body slip ${(beta * DEG).toFixed(1)} deg, overshoot ${(furthest - moved).toFixed(2)} m`);
    assert.ok(moved > 2.4 && moved < 7 * (LANE_WIDTH / 3.7));
    assert.ok(beta * DEG < 6);
    assert.ok(furthest - moved < 0.3);
    assert.ok(Math.abs(car.yawRate) < 0.02, 'settles');
  });

  test(`${id}: tiny taps at 150 mph stay tiny`, (t) => {
    const road = new Road(1, true);
    const car = setup(id, 150, road);
    const input = idle();
    input.throttle = 0.6;
    run(car, road, 2.5, input, (time) => { input.steer = time < 0.08 ? 1 : 0; });
    note(t, `80 ms tap moves ${car.pose.d.toFixed(2)} m`);
    assert.ok(car.pose.d > 0.03 && car.pose.d < 0.6);
  });

  test(`${id}: fast slalom at 140 mph stays in control`, (t) => {
    const road = new Road(1, true);
    const car = setup(id, 140, road);
    const input = idle();
    input.throttle = 1;
    let beta = 0;
    run(car, road, 10, input, (time) => {
      input.steer = time < 9 ? (Math.floor(time / 0.45 + 0.5) % 2 ? -1 : 1) : 0;
      beta = Math.max(beta, Math.abs(car.beta));
    });
    note(t, `max body slip ${(beta * DEG).toFixed(1)} deg, wall hits ${car.wallHits}`);
    assert.ok(beta * DEG < 14);
  });
}

test('drift car: handbrake drift holds on plain keys and recovers', (t) => {
  for (const mph of [70, 100]) {
    const car = setup('drift', mph, null);
    const input = idle();
    let low = 99, high = 0, recovered = 0;
    run(car, null, 14, input, (time) => {
      input.steer = time < 8 ? 1 : 0;
      input.throttle = time < 8 ? 1 : 0.4;
      input.handbrake = time > 0.15 && time < 0.5 ? 1 : 0;
      const b = Math.abs(car.beta) * DEG;
      if (time > 2 && time < 8) { low = Math.min(low, b); high = Math.max(high, b); }
      if (time > 8 && !recovered && b < 3) recovered = time - 8;
    });
    note(t, `from ${mph} mph: held ${low.toFixed(0)}-${high.toFixed(0)} deg for 6s, straight again ${recovered.toFixed(2)}s after letting go`);
    assert.ok(low > 15 && high < 60);
    assert.ok(recovered > 0 && recovered < 2);
  }
});

test('drift car: throttle alone can start a slide, grip car stays planted', (t) => {
  const slip = presets.map((id) => {
    const car = setup(id, 60, null);
    const input = { ...idle(), throttle: 1, steer: 1 };
    let max = 0;
    run(car, null, 3, input, () => { max = Math.max(max, Math.abs(car.beta) * DEG); });
    return max;
  });
  note(t, `full key steer and throttle at 60 mph: grip ${slip[0].toFixed(1)} deg, drift ${slip[1].toFixed(1)} deg`);
  assert.ok(slip[0] < 8 && slip[1] > 18);
});

test('spinning out is still possible', (t) => {
  for (const id of presets) {
    const car = setup(id, 90, null);
    const input = { ...idle(), steer: 1, handbrake: 1 };
    let turned = 0;
    run(car, null, 3, input, () => { turned = Math.max(turned, Math.abs(Math.atan2(car.v, car.u)) * DEG); });
    note(t, `${id}: handbrake held at 90 mph reaches ${turned.toFixed(0)} deg`);
    assert.ok(turned > 80);
  }
});

test('barriers: light touch scrubs speed, square hit is rough', (t) => {
  const go = (angle: number): { lost: number; spin: number } => {
    const road = new Road(1, true);
    const car = setup('grip', 120, road, 4);
    car.pose.yaw = angle;
    const v = 120 / MPH;
    car.vx = Math.sin(angle) * v; car.vz = -Math.cos(angle) * v;
    let spin = 0;
    run(car, road, 2, idle(), () => { spin = Math.max(spin, Math.abs(car.yawRate)); assert.ok(Math.abs(car.pose.d) < HALF_WIDTH + 0.5); });
    return { lost: 120 - car.speed * MPH, spin };
  };
  const soft = go(0.05), hard = go(0.6);
  note(t, `3 deg scrape: -${soft.lost.toFixed(0)} mph, 34 deg hit: -${hard.lost.toFixed(0)} mph, spin ${hard.spin.toFixed(1)} rad/s`);
  assert.ok(soft.lost < 30 && soft.spin < 1.2);
  assert.ok(hard.lost > 40 && hard.spin > 1.2 && hard.spin < 6);
});

test('reverse works and the car rests still', () => {
  const road = new Road(1, true);
  const car = setup('grip', 0, road);
  const input = idle();
  run(car, road, 2, input, () => {});
  assert.ok(car.speed < 0.02);
  input.brake = 1;
  run(car, road, 2, input, () => {});
  assert.ok(car.u < -1.5);
  input.brake = 0; input.throttle = 1;
  run(car, road, 3, input, () => {});
  assert.ok(car.u > 5);
});

test('30 minutes of rough driving: no NaN, no runaway numbers', (t) => {
  for (const id of presets) {
    const road = new Road(21);
    const car = setup(id, 60, road);
    const rng = new Rng(5);
    const input = idle();
    const p = { x: 0, z: 0, psi: 0, k: 0 };
    let next = 0, top = 0, resets = 0, slow = 0, stuck = 0;
    run(car, road, 900, input, (time) => {
      if (time >= next) {
        next = time + rng.range(0.03, 1.2);
        // turned right around: a player would press R here
        if (Math.cos(car.pose.yaw - road.at(car.pose.s, p).psi) < -0.5 && car.speed < 25) { car.place(road, car.pose.s, 0, 0); resets++; }
        input.steer = Math.sign(Math.round(rng.range(-1.49, 1.49) - car.pose.d * 0.09 - Math.sin(car.pose.yaw + car.beta - road.at(car.pose.s, p).psi) * 3));
        input.throttle = rng.next() < 0.75 ? 1 : 0;
        input.brake = rng.next() < 0.12 ? 1 : 0;
        input.handbrake = rng.next() < 0.1 ? 1 : 0;
      }
      top = Math.max(top, car.speed * MPH);
      slow = car.speed < 2 && input.throttle && !input.handbrake && !input.brake ? slow + STEP : 0;
      stuck = Math.max(stuck, slow);
      if (Math.abs(car.pose.d) > HALF_WIDTH + 1 || Math.abs(car.yawRate) > 12) throw new Error(`left the road at ${time}`);
    });
    note(t, `${id}: ${(car.pose.s / 1609).toFixed(1)} miles, ${car.wallHits} wall touches, top ${top.toFixed(0)} mph, resets ${resets}, longest stuck under power ${stuck.toFixed(1)}s, faults ${car.faults}`);
    assert.equal(car.faults, 0);
    assert.ok(top < 230);
    assert.ok(stuck < 3, 'never gets stuck on a wall');
  }
});

test('extreme slider settings stay stable', () => {
  for (const id of presets) {
    for (const [grip, mass, power, softness] of [[2, 800, 1400, 2.5], [0.7, 2800, 1400, 0.2], [2, 800, 150, 0.2]]) {
      const road = new Road(3);
      const car = setup(id, 100, road);
      Object.assign(car.tune, { grip, mass, power, softness });
      car.setSpec(car.spec, car.tune);
      const input = idle();
      run(car, road, 60, input, (time) => {
        input.throttle = 1;
        input.steer = Math.sin(time * 2.2) > 0.3 ? 1 : Math.sin(time * 1.7) < -0.4 ? -1 : 0;
        input.handbrake = Math.sin(time * 0.9) > 0.9 ? 1 : 0;
      });
      assert.equal(car.faults, 0);
    }
  }
});

test('road: smooth, never crosses itself, same far from the start', (t) => {
  const road = new Road(9);
  const p = { x: 0, z: 0, psi: 0, k: 0 }, q = { x: 0, z: 0, psi: 0, k: 0 };
  let jump = 0, tight = 0, sweep = 0, turn = 0, len = 0;
  road.at(0, p);
  for (let s = 2; s < 200000; s += 2) {
    road.ensure(s + 100);
    road.at(s, q);
    jump = Math.max(jump, Math.abs(q.k - p.k));
    turn = Math.max(turn, Math.abs(q.psi));
    assert.ok(q.z < p.z, 'always moves forward');
    if (Math.abs(q.k) > 1 / 350) tight += 2; else if (Math.abs(q.k) > 1 / 1600) sweep += 2;
    len += 2;
    Object.assign(p, q);
  }
  note(t, `200 km: ${((100 * tight) / len).toFixed(0)}% tight, ${((100 * sweep) / len).toFixed(0)}% sweeping, max heading ${(turn * DEG).toFixed(0)} deg`);
  assert.ok(jump < 0.0004 && turn < 1.3);
  const pos = { s: 0, d: 0 };
  road.at(199900, p);
  road.project(p.x + Math.cos(p.psi) * 3, p.z + Math.sin(p.psi) * 3, 199895, pos);
  assert.ok(Math.abs(pos.s - 199900) < 0.01 && Math.abs(pos.d - 3) < 0.01);
});

test('physics cost', (t) => {
  const road = new Road(2);
  const car = setup('drift', 80, road);
  const input = { ...idle(), throttle: 1, steer: 0.1 };
  run(car, road, 20, input, () => {});
  const a = performance.now();
  run(car, road, 100, input, () => {});
  const per = (performance.now() - a) / (100 / STEP);
  note(t, `${(per * 1000).toFixed(1)} microseconds per 120 Hz step`);
  assert.ok(per < 0.5);
  assert.ok(laneCentre(2) === 0);
});

test('RX-7 numbers: five gears, 8,000 rpm, rear drive, turbos hand over near 4,500 rpm', (t) => {
  for (const id of presets) {
    const car = setup(id, 20), input = { ...idle(), throttle: 1 }, road = new Road(1, true);
    const ratios = car.spec.gears.map((g) => g / 4.1);
    [3.483, 2.015, 1.391, 1, 0.719].forEach((g, i) => assert.ok(Math.abs(ratios[i] - g) < 0.005));
    assert.ok(car.spec.gears.length === 5 && car.spec.redline === 8000 && car.spec.frontDrive === 0);
    let before = 0, dip = 1, after = 0;
    run(car, road, 40, input, () => {});
    const shifts = car.upshifts;
    // the whole pressure curve shows in a long pull in one gear on three-quarter gas
    const slow = setup(id, 62), steady = { ...idle(), throttle: 0.8, analog: true };
    slow.gear = 4; slow.rpm = 3500;
    run(slow, new Road(1, true), 25, steady, () => {
      const car = slow; if (car.gear !== 4 || car.shifting > 0) return;
      if (car.rpm > 3300 && car.rpm < 4100) before = Math.max(before, car.boost);
      if (car.rpm > 4300 && car.rpm < 4900) dip = Math.min(dip, car.boost);
      if (car.rpm > 6000) after = Math.max(after, car.boost);
    });
    note(t, `${id}: ${shifts} upshifts, pressure ${before.toFixed(2)}, at the handover ${dip.toFixed(2)}, after it ${after.toFixed(2)}`);
    assert.ok(shifts === 4 && dip < before - 0.03 && after > dip + 0.03);
  }
});
