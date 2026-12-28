import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { assembleRx7 } from '../src/render/rx7.ts';
import { HALF_BODY, HALF_LENGTH } from '../src/sim/car.ts';

async function build(): Promise<ReturnType<typeof assembleRx7>> {
  const file = readFileSync(new URL('../public/rx7/car.glb', import.meta.url));
  const gltf = await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer, '');
  const mats: Record<string, THREE.Material> = {};
  gltf.scene.traverse((o) => { if (o instanceof THREE.Mesh) { const n = o.material.name; mats[n] ??= Object.assign(new THREE.MeshStandardMaterial(), { name: n, transparent: /glass|decal|lens|smoke|lampclear/.test(n) }); } });
  return assembleRx7(gltf.scene, mats);
}
const box = (o: THREE.Object3D): THREE.Box3 => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o, true); };

test('RX-7: fits the driving model, sits on the road, wheels where they belong', async (t) => {
  const car = await build();
  const b = box(car.root);
  t.diagnostic(`${(b.max.z - b.min.z).toFixed(2)} m long, ${(b.max.x - b.min.x).toFixed(2)} wide, ${b.max.y.toFixed(2)} tall, lowest ${(b.min.y * 1000).toFixed(1)} mm; wheels at ${car.wheels.map((w) => `${w.position.x.toFixed(2)},${w.position.z.toFixed(2)}`).join('  ')}`);
  assert.ok(Math.abs(b.min.y) < 0.005);
  assert.ok(Math.abs(b.max.z - HALF_LENGTH) < 0.08 && Math.abs(-b.min.z - HALF_LENGTH) < 0.08);
  assert.ok(Math.abs(b.max.x - HALF_BODY) < 0.1 && Math.abs(b.min.x + HALF_BODY) < 0.1);
  car.wheels.forEach((w, i) => {
    assert.equal(Math.sign(w.position.x), i & 1 ? 1 : -1);
    assert.equal(Math.sign(w.position.z), i < 2 ? -1 : 1);
    // turning and spinning must not move the tire off its axle
    const before = box(car.spinners[i]);
    car.spinners[i].rotation.x = 1;
    const after = box(car.spinners[i]);
    assert.ok(Math.abs(before.min.y - after.min.y) < 0.006 && Math.abs(before.max.z - after.max.z) < 0.006, `wheel ${i} wobbles`);
    car.spinners[i].rotation.x = 0;
  });
});

test('RX-7: dents, breaks glass, drops parts and repairs', async (t) => {
  const car = await build(), d = car.damage;
  const lost: string[] = [];
  d.onDetach = (o) => { lost.push(o.name); new THREE.Group().attach(o); };
  const names = d.parts.map((p) => p.object.name).sort();
  t.diagnostic(`${d.vertices} vertices, ${d.panes.length} windows, parts: ${names.join(' ')}`);
  for (const n of ['bumper_front', 'bumper_rear', 'hood', 'trunk', 'spoiler', 'door_L', 'door_R', 'mirror_L', 'mirror_R', 'fender_L', 'fender_R']) assert.ok(names.includes(n), n);
  assert.equal(new Set(names).size, names.length, 'every part once');
  assert.equal(d.panes.length, 5);
  assert.equal(d.wheels.length, 4);
  const look = (): string => { car.root.updateMatrixWorld(true); const b = box(car.root); return [...b.min.toArray(), ...b.max.toArray()].map((v) => v.toFixed(4)).join(); };
  const fresh = look();
  d.hit(0.2, 0.5, -2.3, 0, 0, 1, 3, 1);
  while (d.busy) d.update(50);
  const small = d.deepest;
  assert.ok(small > 0.02 && small < 0.12 && lost.length === 0, `small knock ${small}`);
  d.hit(0.2, 0.5, -2.3, 0, 0, 1, 24, 1.4);
  let longest = 0, slices = 0;
  while (d.busy) { const at = performance.now(); d.update(2); longest = Math.max(longest, performance.now() - at); slices++; }
  t.diagnostic(`big hit bends ${(d.deepest * 100).toFixed(0)} cm in ${slices} slices, longest ${longest.toFixed(1)} ms, lost ${lost.join(' ')}, windows ${d.panes.map((p) => p.state).join('')}`);
  assert.ok(d.deepest > 0.3 && lost.includes('bumper_front') && lost.includes('hood') && !lost.includes('trunk'));
  assert.ok(d.panes.every((p) => p.state === 2));
  d.repair();
  assert.equal(d.deepest, 0);
  assert.equal(look(), fresh, 'same shape as before');
  assert.ok(d.panes.every((p) => p.skins.every((s) => s.mesh.visible)));
});
