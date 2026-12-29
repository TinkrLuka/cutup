import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { DamageModel } from '../src/damage/damage.ts';
import { buildCar } from '../src/render/carMesh.ts';

function settle(d: DamageModel): number { const a = performance.now(); let n = 0; while (d.busy) { d.update(2); n++; } assert.ok(n < 400); return performance.now() - a; }

test('my car: a front hit bends the front, not the back, and repairs fully', (t) => {
  const { damage } = buildCar();
  const names = damage.parts.map((p) => p.object.name);
  t.diagnostic(`${damage.vertices} vertices, parts found: ${names.join(', ')}; ${damage.panes.length} windows, ${damage.wheels.length} wheels`);
  assert.ok(names.includes('bumper front') && names.includes('hood') && damage.panes.length >= 4 && damage.wheels.length === 4);
  let glass = 0, lost = 0;
  damage.onShatter = () => { glass++; };
  damage.onDetach = () => { lost++; };
  damage.hit(0, 0.5, -2.3, 0, 0, 1, 3);
  settle(damage);
  const small = damage.deepest;
  assert.equal(glass + lost, 0);
  damage.hit(0.3, 0.5, -2.3, 0, 0, 1, 20, 1.2);
  const ms = settle(damage);
  t.diagnostic(`3 m/s knock ${(small * 100).toFixed(0)} cm, 20 m/s hit ${(damage.deepest * 100).toFixed(0)} cm, ${glass} windows broken, ${lost} parts off, ${ms.toFixed(1)} ms of work`);
  assert.ok(small > 0.02 && small < 0.12);
  assert.ok(damage.deepest > 0.3 && damage.deepest < 0.8);
  assert.ok(lost >= 1 && glass >= 1);
  damage.repair();
  assert.equal(damage.deepest, 0);
  assert.ok(damage.panes.every((p) => p.state === 0 && p.skins.every((s) => s.mesh.visible)));
});

test('works on any model: named parts, indexed geometry, scaled and nested groups', (t) => {
  const car = new THREE.Group();
  const inner = new THREE.Group();
  inner.scale.setScalar(0.01); // modelled in centimetres
  inner.rotation.y = Math.PI; // and facing the other way
  car.add(inner);
  const paint = new THREE.MeshPhysicalMaterial({ clearcoat: 1 });
  const add = (name: string, g: THREE.BufferGeometry, x: number, y: number, z: number, m: THREE.Material = paint): THREE.Mesh => {
    const o = new THREE.Mesh(g, m); o.name = name; o.position.set(x, y, z); inner.add(o); return o;
  };
  add('Body', new THREE.SphereGeometry(90, 64, 40).scale(1, 0.4, 2.3), 0, 60, 0);
  add('Front_Bumper', new THREE.BoxGeometry(170, 25, 20, 12, 3, 2), 0, 40, 215);
  add('Hood_01', new THREE.PlaneGeometry(140, 90, 12, 12).rotateX(-Math.PI / 2), 0, 96, 120);
  add('Windshield', new THREE.PlaneGeometry(130, 50, 8, 4), 0, 115, 60, new THREE.MeshPhysicalMaterial({ transmission: 1 }));
  for (const [x, z] of [[-80, 130], [80, 130], [-80, -130], [80, -130]]) add('Wheel', new THREE.CylinderGeometry(32, 32, 20, 24).rotateZ(Math.PI / 2), x, 32, z);
  const d = new DamageModel(car);
  t.diagnostic(`parts ${d.parts.map((p) => p.object.name).join(', ')}; ${d.panes.length} window, ${d.wheels.length} wheels, ${d.vertices} vertices`);
  assert.deepEqual([d.parts.length, d.panes.length, d.wheels.length], [2, 1, 4]);
  // front is -z in car space, wherever it was in the file
  d.hit(0, 0.5, -2.25, 0, 0, 1, 18, 1);
  settle(d);
  assert.ok(d.deepest > 0.2 && d.deepest < 0.8, `${d.deepest}`);
  assert.ok(d.front > 0 && d.rear === 0);
  assert.ok(d.parts[0].gone);
  car.traverse((o) => { if (o instanceof THREE.Mesh) for (const v of o.geometry.getAttribute('position').array) assert.ok(Number.isFinite(v)); });
});

test('a detailed 200k vertex model still bends in small slices', (t) => {
  const car = new THREE.Group();
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 500, 400).scale(0.95, 0.7, 2.3), new THREE.MeshStandardMaterial());
  m.name = 'body';
  car.add(m);
  const d = new DamageModel(car, { carve: false });
  d.hit(0, 0, -2.3, 0, 0, 1, 15);
  let worst = 0, n = 0;
  while (d.busy) { const a = performance.now(); d.update(2); worst = Math.max(worst, performance.now() - a); n++; }
  t.diagnostic(`${d.vertices} vertices: ${n} slices, longest ${worst.toFixed(1)} ms`);
  assert.ok(n > 5 && worst < 25);
  assert.ok(d.deepest > 0.15);
});

test('bumpers and hood of a one-piece car end in straight lines, and nothing goes missing', () => {
  const area = (g: THREE.BufferGeometry): number => { const p = g.getAttribute('position'), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let n = 0; for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); n += b.cross(c).length() / 2; } return n; };
  const car = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 4.6, 5, 4, 9).translate(0, 0.8, 0).toNonIndexed(), new THREE.MeshStandardMaterial());
  body.name = 'body'; car.add(body);
  const whole = area(body.geometry);
  const d = new DamageModel(car, { maxEdge: 0.2, seams: [0.56, 0.47] });
  let sum = 0; for (const s of d.skins) sum += area(s.mesh.geometry);
  assert.ok(Math.abs(sum - whole) < 0.01, `area ${sum} of ${whole}`);
  for (const [name, top, front] of [['bumper front', 0.56, true], ['bumper rear', 0.47, false]] as const) {
    const s = d.skins.find((x) => x.mesh.name === name)!, edge = front ? -2.3 + 4.6 * 0.075 : -2.3 + 4.6 * 0.93;
    assert.ok(Math.abs(s.box.max.y - top) < 0.011, `${name} ends at ${s.box.max.y}`);
    assert.ok(Math.abs((front ? s.box.max.z : s.box.min.z) - edge) < 0.011);
    // every face of the panel's rim reaches the line: no teeth
    let teeth = 0; const other = d.skins.find((x) => x.mesh.name === 'body')!;
    for (let i = 0; i < other.count; i += 3) { const z = [0, 1, 2].map((k) => other.rest[(i + k) * 3 + 2]), y = [0, 1, 2].map((k) => other.rest[(i + k) * 3 + 1]); if ((front ? Math.max(...z) < edge - 0.02 : Math.min(...z) > edge + 0.02) && Math.min(...y) < top - 0.02) teeth++; }
    assert.equal(teeth, 0);
  }
});
