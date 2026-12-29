import test from 'node:test';
import assert from 'node:assert/strict';
import { K } from '../src/sim/knobs.ts';
import { Road } from '../src/sim/road.ts';
import { drive } from '../tools/bends.ts';
import { DEG, MPH, idle, presets, run, setup } from './helpers.ts';

test('corners: key driver holds 170 m and wider at 100 mph, on steady or full gas', (t) => {
  for (const id of presets) {
    const seen: string[] = [];
    for (const r of [170, 210, 250, 300]) for (const gas of [undefined, 1]) {
      const n = drive(id, r, 100, { gas }); seen.push(`${r}${gas ? ' full gas' : ''}: ${n.wide.toFixed(1)}`);
      assert.ok(n.wide < 2.2 && n.beta < 10, `${id} ${r} m, gas ${gas}: ${n.wide.toFixed(1)} m off, slip ${n.beta.toFixed(0)}`);
    }
    t.diagnostic(`${id}, metres off the middle: ${seen.join(', ')}`);
  }
});

test('corners: tighter bends work after a short brake', () => {
  for (const id of presets) for (const [r, mph] of [[140, 110], [90, 100], [52, 80]]) { const n = drive(id, r, mph, { brake: 1 }); assert.ok(n.wide < 2.6, `${id} ${r} m from ${mph}: ${n.wide.toFixed(1)}`); }
});

test('corners: far too fast still runs wide, and straights drive exactly as before', () => {
  for (const id of presets) assert.ok(drive(id, 34, 140).wide > 4, 'a hairpin at 140 mph is not possible');
  const was = [K.bendGrip, K.bendSlow, K.bendBite];
  const weave = (): number => { const car = setup('grip', 130), road = new Road(1, true), i = { ...idle(), throttle: 1 }; run(car, road, 6, i, (s) => { i.steer = Math.floor(s / 0.4) % 3 - 1; }); return car.pose.d + car.speed * 100; };
  const now = weave(); K.bendGrip = K.bendSlow = K.bendBite = 0; const before = weave(); [K.bendGrip, K.bendSlow, K.bendBite] = was;
  assert.equal(now, before);
});

test('Shift drift: swings out, holds, gas deepens it, straightens without a snap', (t) => {
  for (const id of presets) for (const mph of [45, 70, 100, 130]) {
    const angle: number[] = [];
    for (const gas of [1, 0.3]) for (const side of [1, -1]) {
      const car = setup(id, mph, null), i = { ...idle(), drift: 0 }; let low = 99, high = 0, back = 0, over = 0, sum = 0, k = 0;
      run(car, null, 7, i, (s) => {
        i.drift = s > 0.2 && s < 4 ? 1 : 0; i.steer = s < 4 ? side : 0; i.throttle = s < 4 ? gas : 0.4;
        const b = car.beta * DEG * -side; if (s > 1.6 && s < 4) { low = Math.min(low, b); high = Math.max(high, b); sum += b; k++; }
        if (s > 4 && !back && b < 4) back = s - 4; if (s > 4) over = Math.max(over, -b);
      });
      assert.ok(low > 15 && high < 45 && high - low < 12, `${id} ${mph} gas ${gas}: ${low.toFixed(0)}..${high.toFixed(0)}`);
      assert.ok(back > 0.2 && back < 1.4 && over < 5, `${id} ${mph}: straight after ${back.toFixed(2)} s, ${over.toFixed(1)} the other way`);
      angle.push(sum / k); assert.ok(gas < 1 || car.speed * MPH > mph * 0.8);
    }
    assert.ok(angle[0] > angle[2] + 3); if (mph === 70) t.diagnostic(`${id} at 70 mph: ${angle[0].toFixed(0)} degrees on full gas, ${angle[2].toFixed(0)} on a little`);
  }
  // Shift alone, going straight, does nothing
  const car = setup('grip', 80), i = { ...idle(), throttle: 1, drift: 1 }; run(car, new Road(1, true), 3, i, () => {}); assert.ok(Math.abs(car.beta) * DEG < 0.5 && Math.abs(car.pose.d) < 0.2);
});
