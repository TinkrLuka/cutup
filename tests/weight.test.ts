import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_TUNE, SPECS } from '../src/sim/params.ts';
import { Road } from '../src/sim/road.ts';
import { Sim } from '../src/sim/sim.ts';

/** half length, half width, height, kind (1 is a truck) */
const KINDS = { hatch: [2, 0.85, 1.5, 0], sedan: [2.3, 0.9, 1.45, 0], minivan: [2.35, 0.92, 1.68, 0], box: [3.2, 1.08, 2.8, 0], truck: [4.6, 1.22, 3.5, 1] } as const;
type Kind = keyof typeof KINDS;

test('weight counts: small cars fly, vans less, a box truck hardly moves and stops you, whoever crashed before', async (o) => {
  const road = new Road(1, true); road.ensure(3000);
  const sim = await Sim.create(road, SPECS.grip, { ...DEFAULT_TUNE.grip }), { car, traffic: t, crash } = sim;
  const hit = (kind: Kind, mph: number): { it: number; me: number; high: number } => {
    const [l, w, h, k] = KINDS[kind];
    for (let i = 0; i < crash.slots; i++) crash.release(i);
    car.repair(); car.dead = false; car.wantsCrash = false; t.setEnabled(false, car); t.density = 0; car.place(road, 600, 0, mph / 2.237); t.setEnabled(true, car); t.live.fill(0); t.limit = 0;
    t.live[0] = 1; t.kind[0] = k; t.s[0] = t.ps[0] = 605.3 + l; t.d[0] = t.pd[0] = 0.4; t.speed[0] = 0; t.cruise[0] = 0.01; t.halfLen[0] = l; t.halfWid[0] = w; t.height[0] = h; t.yaw[0] = t.hurt[0] = t.wreck[0] = t.rage[0] = t.hot[0] = 0; t.timer0();
    const out = { it: 0, me: mph, high: 0 };
    for (let n = 0; n < 240; n++) { sim.step({ steer: 0, throttle: 0, brake: 0, handbrake: 0, analog: true }); for (let i = 1; i < t.live.length; i++) t.live[i] = 0; out.it = Math.max(out.it, t.speed[0] * 2.237); if (n < 90) out.me = Math.min(out.me, car.speed * 2.237); if (crash.active[1]) out.high = Math.max(out.high, crash.y[1]); }
    return out;
  };
  const kinds = Object.keys(KINDS) as Kind[];
  for (const mph of [25, 45, 70, 100, 140]) {
    const got = kinds.map((k) => hit(k, mph)); o.diagnostic(`${mph} mph: ${kinds.map((k, i) => `${k} ${got[i].it.toFixed(0)} (you ${got[i].me.toFixed(0)})`).join(', ')}`);
    for (let i = 1; i < 5; i++) assert.ok(got[i].it < got[i - 1].it + 2, `${mph}: ${kinds[i]} flies further than ${kinds[i - 1]}`);
    for (const g of got) assert.ok(g.it < mph, 'nobody leaves faster than you came');
    for (const g of got.slice(3)) assert.ok(g.it < mph * 0.4 && g.high < 0.6, `a truck was tossed: ${g.it.toFixed(0)} mph, ${g.high.toFixed(1)} m up`);
    // the same hit right after any other kind of car
    for (const before of kinds) { hit(before, 100); const again = hit('box', mph); assert.ok(Math.abs(again.it - got[3].it) < Math.max(3, mph * 0.05), `after a ${before} the box truck leaves at ${again.it.toFixed(0)}, not ${got[3].it.toFixed(0)}`); }
  }
});
