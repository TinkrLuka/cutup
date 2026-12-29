import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_TUNE, SPECS } from '../src/sim/params.ts';
import { Road } from '../src/sim/road.ts';
import { Sim } from '../src/sim/sim.ts';

test('a car on its wheels, its side or its roof is solid: you never drive through it', async () => {
  for (const roll of [0, Math.PI / 2, Math.PI]) for (const v of [8, 20, 40]) for (const kind of [0, 1, 2, 3]) {
    const road = new Road(1, true); road.ensure(3000);
    const sim = await Sim.create(road, SPECS.grip, { ...DEFAULT_TUNE.grip }), { car, traffic, crash } = sim, input = { steer: 0, throttle: 0, brake: 0, handbrake: 0, analog: true };
    traffic.density = 0.2; car.place(road, 100, 0, 0); traffic.setEnabled(true, car);
    const all = [...traffic.live.keys()].filter((k) => traffic.live[k]), i = all.find((k) => traffic.kind[k] === kind) ?? all[0];
    for (const k of all) if (k !== i) { traffic.live[k] = 0; crash.release(k + 1); }
    traffic.limit = 0; traffic.s[i] = 160; traffic.d[i] = 0; traffic.speed[i] = 0; traffic.wake(i, road); traffic.hurt[i] = 1.2;
    const body = (crash as unknown as { bodies: { translation(): { x: number; y: number; z: number }; rotation(): { y: number; w: number }; setRotation(q: object, w: boolean): void; setTranslation(p: object, w: boolean): void }[] }).bodies[i + 1], q = body.rotation(), p = body.translation(), sn = Math.sin(roll / 2), cs = Math.cos(roll / 2);
    body.setRotation({ x: -q.y * sn, y: q.y * cs, z: q.w * sn, w: q.w * cs }, true); body.setTranslation({ x: p.x, y: p.y + (roll ? 1 : 0), z: p.z }, true);
    for (let n = 0; n < 240; n++) sim.step(input);
    car.place(road, 130, traffic.d[i], v); input.throttle = 1;
    const from = traffic.s[i]; let lost = 0;
    for (let n = 0; n < 240; n++) { const was = car.speed; sim.step(input); lost = Math.max(lost, was - car.speed); }
    assert.ok(lost > v * 0.3 && traffic.s[i] > from, `rolled ${(roll * 57.3).toFixed(0)} degrees, kind ${kind}, ${v} m/s: lost ${lost.toFixed(1)} m/s`);
  }
});
