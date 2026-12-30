// Not part of the game: shows a spot the way the browser game draws it, with the camera of a picture from the native game (tools/twin.mjs).
import * as THREE from 'three/webgpu';
import { useLanes } from './sim/road.ts';
import { Endless } from './sim/endless.ts';
import { night } from './world/night.ts';
import { Tokyo } from './world/tokyo.ts';
import { pieces } from './pieces.ts';
export interface Spot { size: [number, number]; chain: number[]; eye: number[]; fov: number; s: number; d: number; yaw: number; x: number; z: number; time: number; raw: boolean }
useLanes(3, 3.4, 1.1);
const all = pieces();
async function show(q: Spot): Promise<string> {
  const canvas = document.getElementById('view') as HTMLCanvasElement, renderer = new THREE.WebGPURenderer({ canvas, antialias: false });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.setPixelRatio(1); renderer.setSize(q.size[0], q.size[1]); await renderer.init();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(q.fov, q.size[0] / q.size[1], 0.12, 2600), road = new Endless(3, undefined, false);
  for (let i = 0; i < q.chain.length; i += 5) road.chain.push({ part: all[q.chain[i]].part, s0: q.chain[i + 1], x: q.chain[i + 2], z: q.chain[i + 3], psi: q.chain[i + 4] });
  const tokyo = new Tokyo(road, scene); tokyo.begin(renderer); await tokyo.ready(); tokyo.plain = q.raw;
  camera.matrixAutoUpdate = false; camera.matrix.fromArray(q.eye); camera.matrix.decompose(camera.position, camera.quaternion, camera.scale); camera.matrixAutoUpdate = true; camera.updateMatrixWorld(true);
  const flat = new THREE.Group(), car = new THREE.Group(); scene.add(flat); flat.add(car);
  const view = { x: q.x, z: q.z, yaw: q.yaw, pitch: 0, roll: 0, heave: 0, steer: 0, s: q.s, d: q.d, spin: new Float64Array(4) };
  const nobody = { live: [], s: [], d: [], streets: { clock: 0, bay: [] } } as never;
  for (let i = 0; i < 10; i++) { tokyo.frame(flat, view, q.x, q.z); tokyo.update(view, nobody, false, q.time); night.travel.value = 0; tokyo.render(renderer, scene, camera, [car]); await new Promise((ok) => requestAnimationFrame(ok)); }
  return 'done';
}
Object.assign(window, { show });
