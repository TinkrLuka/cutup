import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { DamageModel } from '../src/damage/damage.ts';
import { Loose, type Block, type Spot } from '../src/damage/loose.ts';
import { FRONT, LEFT, Marks, REAR, RIGHT, SCRATCH, SCUFF } from '../src/damage/marks.ts';
import { lab } from '../tools/crashlab.ts';
import { Sim } from '../src/sim/sim.ts';
import { Road } from '../src/sim/road.ts';
import { DEFAULT_TUNE, SPECS } from '../src/sim/params.ts';

const road = (x: number): Spot => ({ d: x, left: 6, right: 6, psi: 0, open: true });
const bar = (w: number, h: number, l: number, x: number, y: number, z: number, turn = 0): THREE.Mesh => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l, 6, 2, 2)); m.position.set(x, y, z); m.rotation.z = turn; return m; };
const go = (b: Loose, seconds: number, cars: Block[] = [], each: () => void = () => {}): number => { let t = 0; for (; t < seconds && !b.asleep; t += 1 / 60) { b.update(1 / 60, road, cars, cars.length); each(); } return t; };

test('a bumper that came off falls, slides with friction, lies down flat and stays behind', (t) => {
  for (const [vx, vy, spin] of [[0, 0, 0], [1.5, 1, 3], [-2, 0.5, -6]]) {
    const b = new Loose();
    b.take(bar(1.8, 0.34, 0.3, 0, 0.45, 0), new THREE.Quaternion(), 0, 0, vx, vy, -30);
    b.w.z = spin; b.w.y = spin / 2;
    let high = 0, energy = 1e9;
    const time = go(b, 12, [], () => {
      high = Math.max(high, b.p.y);
      const e = 0.5 * b.mass * (b.v.x ** 2 + b.v.y ** 2 + b.v.z ** 2) + b.mass * 9.81 * b.p.y;
      assert.ok(e < energy + b.mass * 4, 'never gains speed'); energy = Math.min(energy, e);
      assert.ok(b.low > -0.06, `sinks into the road: ${b.low}`);
    });
    t.diagnostic(`rests after ${time.toFixed(1)} s and ${(-b.p.z).toFixed(0)} m, ${(b.low * 1000).toFixed(0)} mm above the road, middle at ${b.p.y.toFixed(2)} m, highest ${high.toFixed(2)} m`);
    assert.ok(b.asleep, 'comes to rest');
    assert.ok(Math.abs(b.low) < 0.02, 'touches the road');
    assert.ok(b.p.y < 0.24, 'lies flat, not on its end');
    assert.ok(high < 1.5 && -b.p.z < 60 && -b.p.z > 8);
  }
});

test('a part standing on its end falls over instead of staying in the air', () => {
  const b = new Loose();
  b.take(bar(1.8, 0.3, 0.3, 0, 0.98, 0, Math.PI / 2 - 0.03), new THREE.Quaternion(), 0, 0, 0, 0, 0);
  go(b, 8);
  assert.ok(b.asleep && b.p.y < 0.25, `middle still ${b.p.y.toFixed(2)} m up`);
});

test('parts stay between the walls, and a car that drives into one kicks it away', () => {
  const b = new Loose();
  b.take(bar(1.3, 0.06, 1, 4, 0.8, 0), new THREE.Quaternion(), 0, 0, 14, 1, -20);
  go(b, 10);
  assert.ok(b.asleep && b.p.x < 6.2, `ended ${b.p.x.toFixed(1)} m across`);
  const from = b.p.z, car: Block = { x: b.p.x, z: b.p.z + 6, yaw: 0, halfWid: 0.95, halfLen: 2.3, high: 1.2, vx: 0, vz: -25, id: 3 };
  for (let i = 0; i < 60; i++) { car.z += car.vz / 60; b.update(1 / 60, road, [car], 1); }
  assert.ok(from - b.p.z > 1, 'was pushed along');
});

function boxCar(): DamageModel {
  const car = new THREE.Group(), add = (name: string, g: THREE.BufferGeometry, x: number, y: number, z: number): void => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial()); m.name = name; m.position.set(x, y, z); car.add(m); };
  add('body', new THREE.BoxGeometry(1.8, 0.7, 4, 8, 4, 16), 0, 0.7, 0);
  add('bumper_front', new THREE.BoxGeometry(1.8, 0.35, 0.3, 12, 3, 3), 0, 0.4, -2.1); add('bumper_rear', new THREE.BoxGeometry(1.8, 0.35, 0.3, 12, 3, 3), 0, 0.4, 2.1);
  add('hood', new THREE.BoxGeometry(1.4, 0.04, 1.1, 8, 1, 8), 0, 1.07, -1.4);
  for (const x of [-0.8, 0.8]) for (const z of [-1.3, 1.3]) add('wheel', new THREE.CylinderGeometry(0.3, 0.3, 0.2), x, 0.3, z);
  return new DamageModel(car, { shrug: 4, hold: 1.7, carve: false, dings: true });
}

test('panels hold in small hits, a bumper first hangs from one end, drags, and only then drops', (t) => {
  const d = boxCar(), lost: string[] = [];
  let drags = 0;
  d.onDetach = (o) => { lost.push(o.name); }; d.onDrag = () => { drags++; };
  const rear = d.parts.find((p) => p.object.name === 'bumper_rear')!;
  for (let i = 0; i < 12; i++) d.hit(0.4, 0.5, 2.25, 0, 0, -1, 3.5, 0.8); // a dozen bumps of 8 mph
  while (d.busy) d.update(50);
  assert.equal(rear.state, 0, 'bumps add up to nothing');
  let hits = 0;
  while (rear.state === 0 && hits < 20) { d.hit(0.6, 0.5, 2.25, 0, 0, -1, 9, 0.8); hits++; }
  assert.equal(rear.state, 1, 'hangs before it falls'); assert.equal(lost.length, 0); assert.ok(d.hangs);
  const end = new THREE.Vector3(), before = rear.object.localToWorld(end.set(0.9, -0.17, 0)).y;
  for (let i = 0; i < 40; i++) d.swing(1 / 60, 25);
  rear.object.updateMatrixWorld(true);
  const after = rear.object.localToWorld(end.set(0.9, -0.17, 0)).y, other = rear.object.localToWorld(new THREE.Vector3(-0.9, -0.17, 0)).y;
  t.diagnostic(`after ${hits} hits of 20 mph the hit end hangs ${(before * 100).toFixed(0)} -> ${(after * 100).toFixed(0)} cm over the road, the other end ${(other * 100).toFixed(0)} cm`);
  assert.ok(after < 0.07 && after > -0.03 && other > 0.15 && drags > 3);
  let time = 0; while (!lost.length && time < 20) { d.swing(1 / 60, 25); time += 1 / 60; }
  assert.deepEqual(lost, ['bumper_rear']); assert.ok(time > 0.5 && !d.hangs);
  d.repair();
  rear.object.updateMatrixWorld(true);
  assert.ok(rear.state === 0 && Math.abs(rear.object.position.y - 0.4) < 1e-6);
});

test('scratches run the way things slid, on the side that was touched, in the colour of the other car, and go away', () => {
  const m = new Marks(), red = [0.4, 0.02, 0.02];
  const touch = { x: 0.95, y: 0.5, z: 0.3, dx: -1, dy: 0, dz: 0, sx: 0, sy: 0, sz: 12 };
  m.hit(touch, 4, 0.6, red);
  assert.ok(m.strokes.length > 6 && m.strokes.every((s) => s.side === RIGHT));
  for (const s of m.strokes) if (s.kind === SCRATCH) assert.ok(Math.abs(Math.sin(s.angle)) < 0.2, 'along the car');
  assert.ok(m.strokes.some((s) => s.kind === SCUFF && s.r === red[0]));
  const n = m.total;
  for (let i = 0; i < 120; i++) m.rub({ ...touch, x: -0.95, dx: 1, z: 1.9 }, 1 / 120, red);
  assert.ok(m.total > n + 20 && m.total < n + 110, `one second of rubbing: ${m.total - n} marks`);
  assert.ok(m.strokes.some((s) => s.side === LEFT) && m.strokes.some((s) => s.side === REAR), 'the corner seen from behind too');
  m.hit({ x: 0, y: 0.5, z: -2.3, dx: 0, dy: 0, dz: 1, sx: 0, sy: 0, sz: 14 }, 9, 1.2, red);
  assert.ok(m.strokes.some((s) => s.side === FRONT));
  m.repair();
  assert.ok(m.wipe && m.strokes.length === 0 && m.total === 0);
});

test('the crash tells what touched the car and how it slid', async () => {
  const straight = new Road(1, true), sim = await Sim.create(straight, SPECS.grip, { ...DEFAULT_TUNE.grip }), { car, crash } = sim;
  const input = { steer: 0, throttle: 0, brake: 0, handbrake: 0, analog: false };
  car.place(straight, 200, straight.edge(200, 1) - 1.05, 30); car.pose.yaw = car.prev.yaw = 0.06; car.vx = Math.sin(0.06) * 30; car.vz = -Math.cos(0.06) * 30; car.refresh();
  let rubs = 0, along = 0, right = 0;
  for (let i = 0; i < 120; i++) { sim.step(input); for (let k = 0; k < crash.rubCount; k++) { const r = crash.rubs[k]; if (r.slot === 0 && r.by === -1) { rubs++; along += r.sz; right += r.x; } } }
  assert.ok(rubs > 5, 'rubbing along the wall is reported'); assert.ok(along / rubs > 20, 'the wall slides backwards past the car'); assert.ok(right / rubs > 0.8, 'on the right side');
  const r = await lab({ mph: 85, npc: { mph: 40 }, offset: 0.3 });
  assert.ok(r.told > 1);
});
