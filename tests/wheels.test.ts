import test from 'node:test';
import assert from 'node:assert/strict';
import { GONE } from '../src/sim/car.ts';
import { idle, run, setup } from './helpers.ts';

/** drives flat out (or lets go) with one broken wheel; no walls, so only the wheel decides */
const go = (wheel: number, bust: number, mph: number, secs: number, gas: number, steer = 0): { mph: number; yaw: number; turns: number; faults: number } => {
  const c = setup('grip', mph, null), i = { ...idle(), throttle: gas, steer }; c.repair(); if (wheel >= 0) c.bust[wheel] = bust;
  run(c, null, secs, i, () => {}); return { mph: c.speed * 2.237, yaw: (c.pose.yaw * 180) / Math.PI, turns: Math.abs(c.wheelW[Math.max(0, wheel)]), faults: c.faults };
};
const say = (t: { diagnostic(s: string): void }, n: string, r: ReturnType<typeof go>): void => t.diagnostic(`${n}: ${r.mph.toFixed(0)} mph, turned ${r.yaw.toFixed(1)} deg, wheel ${r.turns.toFixed(0)} rad/s`);

test('a whole car is untouched by all this', () => { const r = go(-1, 0, 60, 3, 1); assert.ok(Math.abs(r.yaw) < 0.5); assert.ok(r.mph > 75); });

test('a bent wheel still turns but tugs the car to its side and slows it', (t) => {
  const ok = go(-1, 0, 60, 3, 1), left = go(0, 0.5, 60, 3, 1), right = go(1, 0.5, 60, 3, 1); say(t, 'whole', ok); say(t, 'front left bent', left); say(t, 'front right bent', right);
  assert.ok(left.turns > 20); assert.ok(left.yaw < -1 && right.yaw > 1, 'pulls toward the bent side'); assert.ok(left.mph < ok.mph);
});

test('a jammed or missing wheel does not turn, drags, and the car can still limp away', (t) => {
  for (const w of [0, 1, 2, 3]) for (const b of [0.9, GONE]) {
    const roll = go(w, b, 60, 2, 0), whole = go(-1, 0, 60, 2, 0), away = go(w, b, 0, 5, 1); say(t, `wheel ${w} ${b === GONE ? 'gone' : 'jammed'}, coasting`, roll); say(t, `   from a stop`, away);
    assert.ok(roll.turns < 0.5); assert.ok(roll.mph < whole.mph - 1.5); assert.ok(away.mph > 6, 'still moves'); assert.equal(roll.faults + away.faults, 0);
  }
});

test('you can hold a car with one jammed front wheel straight with the steering, and turn both ways', (t) => {
  const l = go(0, 0.9, 40, 1.5, 0.5, -1), r = go(0, 0.9, 40, 1.5, 0.5, 1); say(t, 'steer left', l); say(t, 'steer right', r); assert.ok(l.yaw < -8 && r.yaw > 8);
});

test('the more a car is damaged, the worse it goes, stops and corners', (t) => {
  let before = { sixty: 0, stop: 0, side: 99 };
  for (const hurt of [0, 0.05, 0.4, 0.8]) {
    const c = setup('grip', 0, null); c.repair(); c.hurt = hurt; c.torn = hurt / 2; let sixty = 30; run(c, null, 30, { ...idle(), throttle: 1 }, (time) => { if (c.speed * 2.237 > 60 && sixty === 30) sixty = time; });
    const b = setup('grip', 80, null); b.repair(); b.hurt = hurt; let stop = 0; run(b, null, 8, { ...idle(), brake: 1 }, () => { if (b.gear > 0 && b.speed > 0.5) stop += b.speed / 120; });
    const s = setup('grip', 60, null); s.repair(); s.hurt = hurt; let side = 0; run(s, null, 2, { ...idle(), throttle: 0.4, steer: 1 }, () => { side = Math.max(side, Math.abs(s.ay)); });
    t.diagnostic(`damage ${Math.round(hurt * 100)}%: 0-60 in ${sixty.toFixed(1)} s, top ${(c.speed * 2.237).toFixed(0)} mph, stops from 80 in ${stop.toFixed(0)} m, corners at ${(side / 9.81).toFixed(2)} g`);
    if (hurt === 0.05) { assert.ok(Math.abs(sixty - before.sixty) < 0.5 && Math.abs(stop - before.stop) < 2, 'small bumps are nearly free'); }
    if (hurt >= 0.4) assert.ok(sixty > before.sixty && stop > before.stop && side < before.side);
    before = { sixty, stop, side };
  }
});

test('however broken the wheels are, the car goes the way you steer, from a stop too', (t) => {
  for (const [name, bust] of [['front left', [0.9, 0, 0, 0]], ['front left gone', [GONE, 0, 0, 0]], ['both left', [0.9, 0, 0.9, 0]]] as const) for (const side of [1, -1]) {
    const c = setup('grip', 0, null); c.repair(); bust.forEach((b, i) => { c.bust[side > 0 ? i : i ^ 1] = b; }); c.pull = -side; run(c, null, 3, { ...idle(), throttle: 0.6, steer: side }, () => {}); const yaw = c.pose.yaw * 180 / Math.PI * side;
    t.diagnostic(`${name}, steering away from it: ${yaw.toFixed(0)} deg in 3 s`); assert.ok(yaw > (name === 'both left' ? 30 : 90));
  }
});
