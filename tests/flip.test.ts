import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flip } from '../tools/fliplab.ts';
import { K, K_START } from '../src/sim/knobs.ts';
import { DEFAULT_TUNE, SPECS } from '../src/sim/params.ts';
import { Road, laneCentre } from '../src/sim/road.ts';
import { Sim } from '../src/sim/sim.ts';
import { NERVOUS } from '../src/sim/traffic.ts';
import { idle } from './helpers.ts';

test('cars flip in the worst crashes, sometimes more than once, and not in small ones', async (t) => {
  let small = 0, big = 0, others = 0, more = 0, n = 0;
  for (const offset of [-1.4, -0.8, 0.8, 1.4]) for (const angle of [-8, 0, 8]) {
    const a = await flip({ mph: 80, offset, angle, npc: { mph: 55 }, seconds: 3 });
    small += (a.mine > 0.4 ? 1 : 0) + (a.other > 0.4 ? 1 : 0);
    const b = await flip({ mph: 165, offset, angle, npc: { mph: 55 }, seconds: 6 });
    n++; if (b.mine > 0.7) big++; if (b.other > 0.7) others++; if (Math.max(b.other, b.mine) > 1.6) more++;
  }
  t.diagnostic(`${n} hits at 165: you flip in ${big}, the other car in ${others}, more than one turn in ${more}; at 80: ${small}`);
  assert.equal(small, 0);
  assert.ok(others >= 4 && more >= 2 && big >= 1 && big < n);
});

test('a car that lands on its roof is finished, and nothing lifts it back up', async (t) => {
  // easy flips, unbreakable car: every one of these goes over
  Object.assign(K, { flipAt: 6, flipRoll: 2.5, flipSide: 0, lifeYou: 1e6 });
  let over = 0, dead = 0;
  for (const offset of [-1.3, -0.7, 0.7, 1.3]) for (const mph of [110, 140]) {
    const r = await flip({ mph, offset, npc: { mph: 55 }, seconds: 12 });
    if (r.mine > 0.6) { over++; if (r.dead) dead++; }
  }
  Object.assign(K, K_START);
  t.diagnostic(`${over} went over, ${dead} finished`);
  assert.ok(over >= 4 && dead >= over * 0.6); // the rest turned right over in the air and came down on their wheels
  // put down on its side or roof without a scratch: it stays there
  const road = new Road(1, true); road.ensure(2000); const sim = await Sim.create(road, SPECS.grip, { ...DEFAULT_TUNE.grip }), { car, crash, traffic } = sim; traffic.setEnabled(false, car);
  for (const roll of [100, 140, 180, -120]) {
    crash.release(0); car.repair(); car.dead = false; car.place(road, 200, 0, 3); car.wantsCrash = true; sim.step(idle());
    const body = (crash as unknown as { bodies: { translation(): { x: number; y: number; z: number }; setRotation(q: object, w: boolean): void; setTranslation(p: object, w: boolean): void }[] }).bodies[0], p = body.translation(), a = roll / 114.6;
    body.setRotation({ x: 0, y: 0, z: Math.sin(a), w: Math.cos(a) }, true); body.setTranslation({ x: p.x, y: p.y + 1, z: p.z }, true);
    for (let i = 0; i < 120 * 8; i++) sim.step(idle());
    assert.ok(car.dead && crash.upright[0] < 0.5, `${roll} degrees: dead ${car.dead}, upright ${crash.upright[0].toFixed(2)}`);
  }
});

test('a scared driver can lose it, skid and usually drive on', async (t) => {
  const road = new Road(1, true);
  let lost = 0, skidded = 0, turned = 0, on = 0, flipped = 0;
  K.loseControl = 1;
  for (let seed = 1; seed <= 8; seed++) {
    const sim = await Sim.create(road, SPECS.grip, { ...DEFAULT_TUNE.grip }, seed);
    const { car, traffic: tr, crash } = sim;
    tr.density = 0; tr.setEnabled(true, car); tr.live.fill(0);
    car.place(road, 200, laneCentre(2) + 1.65, 45);
    tr.live[0] = 1; tr.kind[0] = NERVOUS; tr.s[0] = tr.ps[0] = 225; tr.d[0] = tr.pd[0] = laneCentre(3); tr.lane[0] = tr.goal[0] = 3;
    tr.speed[0] = tr.cruise[0] = 27; tr.halfLen[0] = 2.3; tr.halfWid[0] = 0.92; tr.height[0] = 1.5; tr.timer0();
    let was = false, slid = 0;
    for (let i = 0; i < 120 * 7; i++) {
      road.ensure(car.pose.s + 1500);
      sim.step({ ...idle(), throttle: 0.4 });
      for (let k = 1; k < tr.live.length; k++) if (tr.live[k]) { tr.live[k] = 0; crash.release(k + 1); }
      if (crash.active[1]) { was = true; slid = Math.max(slid, crash.slide[6]); turned = Math.max(turned, Math.abs(tr.yaw[0]) * 57.3); if (crash.upright[1] < 0.3) flipped++; }
    }
    if (was) lost++;
    if (slid > 3) skidded++;
    if (was && !crash.active[1] && tr.wreck[0] === 0 && tr.speed[0] > 10) on++;
  }
  Object.assign(K, K_START);
  t.diagnostic(`${lost}/8 lost it, ${skidded} left marks, turned up to ${turned.toFixed(0)} deg, ${on} drove on`);
  assert.ok(lost >= 6 && skidded >= 6 && on >= 3 && flipped === 0);
});
