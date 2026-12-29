import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { test } from 'node:test';
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { assembleRx7 } from '../src/render/rx7.ts';
import { rx7Glass } from '../src/render/rx7Glass.ts';
import { HALF_BODY, HALF_LENGTH } from '../src/sim/car.ts';

async function build(): Promise<ReturnType<typeof assembleRx7>> {
  const file = gunzipSync(readFileSync(new URL('../public/rx7/car.glb.packed', import.meta.url)));
  const gltf = await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer, '');
  const mats: Record<string, THREE.Material> = {};
  gltf.scene.traverse((o) => { if (o instanceof THREE.Mesh) { const n = o.material.name; mats[n] ??= Object.assign(new THREE.MeshPhysicalNodeMaterial(), { name: n, transparent: /glass|decal|lens|smoke|lampclear/.test(n) }); } });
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
  assert.equal(names.length, 15, 'every part once');
  assert.equal(d.panes.length, 9, 'windshield, two side, two rear, four lamp covers');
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

test('RX-7 glass: windshield cracks and stays, side and rear burst into cubes, the blow decides where', async (t) => {
  const car = await build(), d = car.damage, glass = rx7Glass(d, new THREE.Texture(), new THREE.Texture(), null);
  const of = (kind: string): number[] => glass.panes.flatMap((p, i) => (p.kind === kind ? [i] : []));
  assert.deepEqual([of('laminated').length, of('tempered').length, of('cover').length], [1, 4, 4]);
  const ws = of('laminated')[0], run = (s: number): void => { while (d.busy) d.update(50); for (let k = 0; k < s * 60; k++) glass.update(1 / 60); };
  const clean = d.panes.map((p) => p.skins.map((s) => s.mesh.material));
  const blow = (x: number, y: number, z: number, dx: number, dz: number, strength: number, wait = 1.5): void => { d.repair(); d.hit(x, y, z, dx, 0, dz, strength, 0.2); run(wait); };

  blow(-0.4, 1, -0.4, 0, 1, 3.2);
  const left = { ...glass.panes[ws].report };
  assert.equal(d.panes[ws].state, 1);
  blow(0.4, 1, -0.4, 0, 1, 3.2);
  const right = { ...glass.panes[ws].report };
  assert.ok(Math.abs(left.x - right.x) > 0.4, `cracks start where it was hit: ${left.x.toFixed(2)} and ${right.x.toFixed(2)}`);
  blow(0.4, 1, -0.4, 0, 1, 16);
  const hard = { ...glass.panes[ws].report };
  t.diagnostic(`windshield cracks reach ${(right.cracks * 100).toFixed(0)} cm after a light hit, ${(hard.cracks * 100).toFixed(0)} cm after a hard one`);
  assert.ok(hard.cracks > right.cracks * 3);
  assert.equal(d.panes[ws].state, 1, 'stays in its frame');
  assert.equal(hard.gone, 0);
  assert.ok(d.panes[ws].skins.every((s) => s.mesh.visible));

  const side = of('tempered').find((i) => d.panes[i].centre.x < 0 && d.panes[i].centre.z < 0.6)!;
  blow(-0.8, 1, 0.2, 1, 0, 4);
  assert.equal(d.panes[side].state, 0, 'tempered glass takes a small knock');
  blow(-0.8, 1, 0.2, 1, 0, 8, 0.15);
  const some = glass.panes[side].report.gone;
  run(2.5);
  const later = glass.panes[side].report.gone;
  blow(-0.8, 1, 0.2, 1, 0, 20);
  const most = glass.panes[side].report.gone;
  t.diagnostic(`side window: ${(some * 100).toFixed(0)}% of the cubes fall at once after a medium hit, ${(later * 100).toFixed(0)}% within seconds, ${(most * 100).toFixed(0)}% after a hard one, the rest stays at the edge`);
  assert.ok(some > 0.02 && some < 0.6 && later > some && later < 1 && most > 0.8 && most < 1);

  d.repair();
  assert.ok(glass.panes.every((p) => p.report.cracks === 0 && p.report.gone === 0));
  assert.deepEqual(d.panes.map((p) => p.skins.map((s) => s.mesh.material)), clean, 'clean glass is back');
});

test('RX-7: something real sits behind every bumper, hidden until it comes off, and bumpers give way in steps', async (t) => {
  const car = await build(), d = car.damage;
  const part = (n: string) => d.parts.find((p) => p.object.name === n)!;
  const front = part('bumper_front').box, rear = part('bumper_rear').box;
  const frame = car.root.getObjectByName('frame')!; car.root.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(frame, true);
  t.diagnostic(`frame from ${b.min.z.toFixed(2)} to ${b.max.z.toFixed(2)} m, bumpers end at ${front.min.z.toFixed(2)} and ${rear.max.z.toFixed(2)}`);
  assert.ok(b.min.z > front.min.z + 0.1 && b.max.z < rear.max.z - 0.1 && b.max.x < front.max.x, 'inside the skin');
  assert.ok(b.min.z < front.min.z + 0.35 && b.max.z > rear.max.z - 0.45, 'right behind the bumpers');
  // nothing of the body is left standing in the air ahead of it
  let ahead = 0;
  for (const s of d.skins) { let p: THREE.Object3D | null = s.mesh, loose = false; for (; p; p = p.parent) if (/bumper|light|hood|fender/.test(p.name)) loose = true; if (!loose && s.index) for (const v of s.index) ahead = Math.min(ahead, s.rest[v * 3 + 2] - b.min.z); }
  assert.ok(ahead > -0.12, `${ahead}`);
  const hit = (x: number, v: number): void => { d.hit(x, 0.5, -2.3, 0, 0, 1, v, 1); while (d.busy) d.update(50); };
  hit(-0.7, 3); assert.equal(part('bumper_front').state, 0, 'a knock only dents');
  hit(-0.7, 9); assert.equal(part('bumper_front').state, 1, 'then it hangs'); assert.equal(part('bumper_front').side, -1); assert.ok(!part('bumper_front').droops);
  hit(-0.7, 9); assert.equal(part('bumper_front').state, 2, 'then it is off');
  d.repair(); hit(0, 9); assert.ok(part('bumper_front').state === 1 && part('bumper_front').droops, 'hit in the middle it hangs from its top edge');
  d.repair(); assert.equal(d.deepest, 0);
});
