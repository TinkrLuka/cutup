import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import { Rig } from '../src/render/rig.ts';
import type { Car, Pose } from '../src/sim/car.ts';
import { DEFAULT_CAMERA } from '../src/sim/params.ts';
import { Endless } from '../src/sim/endless.ts';
import type { Road } from '../src/sim/road.ts';
import { Route } from '../src/sim/route.ts';

const loop = new Route(), road = loop, DT = 1 / 60;
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** a camera behind a car standing at metre s, d across */
function setup(s: number, d = 0, speed = 0, road: Road = loop) {
  const rig = new Rig(), cam = new THREE.PerspectiveCamera(58, 1.7, 0.1, 100), p = { x: 0, z: 0, psi: 0, k: 0 }, pose = { yaw: 0, pitch: 0, roll: 0, heave: 0, steer: 0, spin: new Float64Array(4) } as Pose;
  const car = { speed, u: speed, beta: 0, ax: 0, ay: 0, vx: 0, vz: 0 } as Car, state = { crashed: false, ms: 0, s };
  rig.follow(road);
  const step = (): void => {
    state.s += car.speed * DT; road.at(state.s, p);
    Object.assign(pose, { s: state.s, d, x: p.x + Math.cos(p.psi) * d, z: p.z + Math.sin(p.psi) * d, yaw: p.psi });
    rig.update(cam, pose, car, { ...DEFAULT_CAMERA, shake: 0 }, pose.x, pose.z, DT, state.crashed); state.ms += DT * 1000;
  };
  for (let i = 0; i < 60; i++) step();
  return { rig, cam, pose, car, state, step, across: () => road.project(cam.position.x, cam.position.z, pose.s, { s: 0, d: 0 }) };
}
type Test = ReturnType<typeof setup>;
/** a swipe as a Mac sends it: uneven while the fingers move, then an even roll-on that dies away */
function swipe(t: Test, dx: number, dy: number, frames: number, roll = true, each?: () => void): number {
  for (let i = 0; i < frames; i++) { const k = 0.85 + 0.3 * ((i * 7) % 5) / 4; t.rig.look(Math.round(dx * k), Math.round(dy * k), t.state.ms); t.step(); each?.(); }
  let n = 0;
  if (roll) for (let k = 1; Math.hypot(dx, dy) * k > 0.5; k *= 0.95) { t.rig.look(Math.round(dx * k), Math.round(dy * k), t.state.ms); t.step(); each?.(); n++; }
  return n;
}

test('look: sideways follows the fingers, comes back alone and quickly although the trackpad rolls on', () => {
  for (const push of [-12, 12, -45, 45]) {
    const t = setup(1590); let far = 0;
    swipe(t, push, 0, 14, false); far = t.rig.turnX;
    assert.equal(Math.sign(far), -Math.sign(push));
    let frames = 0; for (let k = 1; frames < 300 && Math.abs(t.rig.turnX) > 0.03; k *= 0.95, frames++) { if (Math.abs(push * k) > 0.5) t.rig.look(Math.round(push * k), 0, t.state.ms); t.step(); }
    assert.ok(frames < 100, `push ${push}: ${frames} pictures until back`);
    for (let i = 0; i < 90; i++) t.step();
    assert.equal(t.rig.turnX, 0);
  }
});

test('look: a thin roll-on with gaps does not keep the view away', () => {
  const t = setup(1590); swipe(t, -40, 0, 14, true);
  for (let i = 0; i < 90; i++) { if (i % 17 === 0) t.rig.look(-1, 0, t.state.ms); t.step(); }
  assert.ok(Math.abs(t.rig.turnX) < 0.02, `${t.rig.turnX}`);
});

test('look: a held view waits, slow steady fingers keep turning', () => {
  const t = setup(1590);
  for (let i = 0; i < 90; i++) { t.rig.look(-4, 0, t.state.ms); t.step(); }
  assert.ok(t.rig.turnX > 1.3, `${t.rig.turnX}`);
});

test('look: full circle, no jump anywhere, and home by the shorter way', () => {
  const t = setup(1590); let was = t.rig.turnX, sum = 0, most = 0, last = t.cam.rotation.y, jerk = 0;
  const watch = (): void => { const by = wrap(t.rig.turnX - was); sum += by; most = Math.max(most, Math.abs(by)); was = t.rig.turnX; jerk = Math.max(jerk, Math.abs(wrap(t.cam.rotation.y - last))); last = t.cam.rotation.y; };
  swipe(t, -30, 0, 60, false, watch);
  assert.ok(sum > Math.PI * 2, `turned ${sum}`);
  assert.ok(most < 0.2 && jerk < 0.4, `${most} ${jerk}`);
  const at = t.rig.turnX, before = sum;
  for (let i = 0; i < 150; i++) { t.step(); watch(); }
  assert.equal(t.rig.turnX, 0);
  assert.ok(Math.abs(sum - before) <= Math.PI + 0.3, `from ${at} went ${sum - before}`);
  assert.ok(most < 0.25);
});

test('look: never under the road, never over the top, never outside the walls', (c) => {
  let turned = 0;
  for (const s of [60, 95, 200, 320, 560, 700, 900, 1100, 1300, 1590, 2050, 2380, 2500]) for (const side of [-1, 0, 1]) {
    const t = setup(s, side * (road.edge(s) - 1.4)); let y = t.cam.position.y, yaw = t.cam.rotation.y;
    const watch = (): void => {
      const o = t.across(), w = road.edge(o.s);
      assert.ok(Math.abs(o.d) < w - 0.2, `at ${s}: ${o.d.toFixed(2)} of ${w.toFixed(2)}`);
      assert.ok(t.cam.position.y > 0.7 && t.cam.position.y < 7.5, `height ${t.cam.position.y}`);
      assert.ok(Math.abs(t.cam.position.y - y) < 1.1, `at ${s}: jumped ${t.cam.position.y - y}`); y = t.cam.position.y;
      turned = Math.max(turned, Math.abs(wrap(t.cam.rotation.y - yaw))); yaw = t.cam.rotation.y;
      assert.ok(Math.hypot(t.cam.position.x - t.pose.x, t.cam.position.y - 0.8, t.cam.position.z - t.pose.z) > 2, `at ${s}: in the car`);
    };
    swipe(t, -20, 0, 80, false, watch); swipe(t, 10, 60, 20, false, watch); swipe(t, -20, 0, 80, false, watch); swipe(t, 10, -60, 30, false, watch); swipe(t, 20, 0, 80, true, watch);
  }
  c.diagnostic(`fastest turn in one picture ${turned.toFixed(2)}`); assert.ok(turned < 0.5);
});

test('look: stays under the deck above in the spiral, and sinks smoothly on the way in', () => {
  const [a, b] = road.parts.spiral, t = setup(a - 60, 0, 40); let y = 0, step = 0, low = 99;
  for (let i = 0; i < 60 * 14 && t.state.s < b; i++) {
    t.rig.look(0, -30, t.state.ms); t.step();
    const h = t.cam.position.y; if (i > 40) step = Math.max(step, Math.abs(h - y)); y = h; low = Math.min(low, h);
    for (let s = t.state.s + 60; s < b + 40; s += 4) { const q = road.at(s, { x: 0, z: 0, psi: 0, k: 0 }), up = road.height(s) - road.height(t.state.s); if (Math.hypot(q.x - t.pose.x, q.z - t.pose.z) < 8 && up > 5) assert.ok(h < up - 3.9, `${t.state.s}: ${h} under ${up}`); }
  }
  assert.ok(step < 0.15, `${step}`); assert.ok(low > 2.4, `${low}`);
});

test('look: works at speed and in a crash, reset and the hood view behave', () => {
  const t = setup(1500, 0, 60); swipe(t, -25, 0, 15, false);
  assert.ok(t.rig.turnX > 1); t.state.crashed = true;
  swipe(t, -25, 0, 10, false); assert.ok(Math.abs(t.rig.turnX) > 1.5);
  for (let i = 0; i < 150; i++) t.step();
  assert.equal(t.rig.turnX, 0);
  swipe(t, -25, 10, 10, false); t.rig.snap(); t.step(); assert.equal(t.rig.turnX, 0);
  t.state.crashed = false; t.rig.mode = 'hood'; swipe(t, -60, 0, 60, false); assert.ok(t.rig.turnX <= 1.7);
});

test('look: stays under the tunnel ceiling', () => {
  const endless = new Endless(3, 'yellow tunnel'), t = setup(400, 0, 40, endless), [a, b] = endless.tunnel(400);
  for (let i = 0; i < 300; i++) { t.rig.look(i % 90 < 45 ? -20 : 0, -30, t.state.ms); t.step(); assert.ok(t.state.s > a && t.state.s < b); if (i > 60) assert.ok(t.cam.position.y < 4.3, `${t.cam.position.y}`); }
});

test('look behind: at once while held, back at once when let go, between the walls and under the ceiling', () => {
  for (const mode of ['chase', 'hood'] as const) for (const d of [-5, 0, 5]) {
    const t = setup(1590, d, 40); t.rig.mode = mode;
    for (let i = 0; i < 30; i++) t.step();
    const ahead = (): number => { const f = new THREE.Vector3(); t.cam.getWorldDirection(f); return f.x * Math.sin(t.pose.yaw) - f.z * Math.cos(t.pose.yaw); };
    const place = (): number => (t.cam.position.x - t.pose.x) * Math.sin(t.pose.yaw) - (t.cam.position.z - t.pose.z) * Math.cos(t.pose.yaw);
    assert.ok(ahead() > 0.9 && (mode === 'hood' || place() < -2));
    t.rig.behind = true; t.step();
    assert.ok(ahead() < -0.9, `${mode} at ${d}: ${ahead()}`); assert.ok(mode === 'hood' ? place() < -1.9 : place() > 2);
    for (let i = 0; i < 120; i++) { t.step(); const a = t.across(); assert.ok(Math.abs(a.d) < loop.edge(a.s), `outside the wall at ${a.d}`); assert.ok(ahead() < -0.85); }
    t.rig.behind = false; t.step(); assert.ok(ahead() > 0.85);
  }
});
