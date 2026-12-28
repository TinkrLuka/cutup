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
