// Not part of the game: builds the cars in the light of a real spot of the road, for tools/cars/export.mjs. It hands out the finished
// shader of every car material, every number in it, and pictures of the cars to hold the Godot version against.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { useLanes } from './sim/road.ts';
import { Endless } from './sim/endless.ts';
import { Traffic } from './sim/traffic.ts';
import * as light from './world/night.ts';
import * as surface from './world/surface.ts';
import { Tokyo } from './world/tokyo.ts';
import * as coat from './render/rx7Coat.ts';
import { paint } from './render/rx7Paint.ts';
import { loadRx7 } from './render/rx7.ts';
import { COP } from './render/copCar.ts';
import type { CarModel } from './render/carMesh.ts';
import { TrafficMesh } from './render/trafficMesh.ts';
import { Effects, crackedGlassMaterial } from './render/effects.ts';
import { setCrackedGlass } from './damage/damage.ts';
import { Skids } from './render/skids.ts';
import { Flame } from './render/flame.ts';
import * as fleet from './world/fleet.ts';
import { pieces } from './pieces.ts';
import { night } from './world/night.ts';
import { Beacon } from './render/beacon.ts';
import type { Spot } from './twin.ts';

type Named = { setName(n: string): void };
const call = (u: unknown, n: string): void => (u as Named).setName(n);
for (const [n, u] of Object.entries(light.night)) call(u, 'n_' + n);
call(light.partStart, 'n_partStart'); call(surface.wet, 'n_wet');
for (const [n, u] of Object.entries(coat.street)) call(u, 's_' + n);
call(coat.caught, 's_caught'); call(coat.caughtSoft, 's_caughtSoft'); call(coat.streetSize, 's_streetSize'); call(coat.glareMost, 's_glareMost'); call(coat.daylight, 's_daylight');
for (const k of ['night', 'shade', 'sun', 'mirror', 'gloss'] as const) call(paint[k], 'p_' + k);

// numbers that belong to a material carry its property's name, so the converter knows what they are
{ const kind = (THREE as unknown as { MaterialReferenceNode: { prototype: { property: string; node: { setName?(n: string): void; isTextureNode?: boolean }; setNodeType(t: string): void } } }).MaterialReferenceNode.prototype, was = kind.setNodeType;
  kind.setNodeType = function (t) { was.call(this, t); if (!this.node.isTextureNode) this.node.setName?.('m_' + this.property.replace('.', '_')); }; }
call(TSL.materialEnvIntensity, 'm_envMapIntensity'); call(TSL.modelNormalMatrix, 'modelNormalMatrix');

interface State { bindings: { bindings: { name: string; texture?: THREE.Texture; textureNode?: { value: THREE.Texture }; uniforms?: { name: string; nodeUniform: { name: string; type: string; value: unknown } }[]; nodeUniform?: { name: string; value: unknown } }[] }[] }
const states = new Map<THREE.Material, State>(), pictures = new Map<THREE.Texture, string>();
const plain = (v: unknown): unknown => v && typeof v === 'object' ? ('toArray' in v ? (v as THREE.Vector3).toArray() : Array.isArray(v) ? v.map(plain) : ArrayBuffer.isView(v) ? 'buffer' : (v as object).constructor.name) : v;
const about = (x: THREE.Texture): unknown => { let id = pictures.get(x); if (!id) pictures.set(x, id = `t${pictures.size}`); const i = x.image as { src?: string; width: number; height: number; depth?: number; data?: ArrayBufferView }; return { id, kind: x.constructor.name, src: i?.src?.replace(/^.*?\/\/[^/]*/, ''), size: [i?.width, i?.height, i?.depth], data: i?.data?.constructor.name, format: x.format, type: x.type, flipY: x.flipY, wrap: [x.wrapS, x.wrapT], min: x.minFilter, mag: x.magFilter, space: x.colorSpace, matrix: x.matrix.elements, repeat: x.repeat.toArray() }; };
function told(m: THREE.Material): unknown {
  const s = states.get(m), out: Record<string, unknown> = {}; if (!s) return null;
  const lists = new Map<unknown, string>([[coat.caught.array, 's_caught'], [coat.caughtSoft.array, 's_caughtSoft'], [light.night.cars.array, 'n_cars'], [light.night.sizes.array, 'n_sizes'], [light.night.tones.array, 'n_tones']]);
  for (const g of s.bindings) for (const b of g.bindings) {
    if (b.uniforms) for (const u of b.uniforms) { const n = u.nodeUniform?.name ?? u.name, own = n.startsWith('m_') ? (m as unknown as Record<string, unknown>)[n.slice(2)] : undefined; out[n] = plain(own ?? u.nodeUniform?.value); }
    else if (b.textureNode || b.texture) out[b.name] = about((b.textureNode?.value ?? b.texture)!);
    else { const a = (b.nodeUniform as unknown as { array?: unknown[] } | undefined)?.array; out[b.name] = lists.get(a) ?? { list: plain(a) }; }
  }
  return out;
}

async function go(): Promise<void> {
  const ask = new URLSearchParams(location.search), at = Number(ask.get('at') ?? 420), part = ask.get('part') ?? 'highway';
  useLanes(3, 3.4, 1.1);
  const renderer = new THREE.WebGPURenderer({ canvas: document.getElementById('view') as HTMLCanvasElement, antialias: true, forceWebGL: true });
  renderer.setPixelRatio(1); renderer.setSize(1280, 720); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; await renderer.init();
  const nodes = (renderer as unknown as { _nodes: { getForRender(o: { material: THREE.Material }): State } })._nodes, was = nodes.getForRender.bind(nodes);
  nodes.getForRender = (o, ...r: []) => { const s = was(o, ...r); states.set(o.material, s); return s; };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.12, 2600), road = new Endless(3, part);
  road.ensure(4000);
  const tokyo = new Tokyo(road, scene), flat = new THREE.Group(); scene.add(flat);
  coat.live.cube = tokyo.cube.texture; coat.daylight.value = 0.1;
  setCrackedGlass(crackedGlassMaterial());
  const cars: Record<string, CarModel> = {};
  for (const [id, sort] of [['rx7', null], ['cop', COP]] as const) {
    const model = cars[id] = await loadRx7(tokyo.lights, () => {}, sort);
    model.root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !m.transparent) o.renderOrder = -7; });
    model.brakeLamp.emissive.setRGB(1, 0.12, 0.05); model.brakeLamp.emissiveIntensity = 13;
    flat.add(model.root); model.root.visible = false; if (model.glass) { flat.add(model.glass.group); model.glass.group.visible = false; }
  }
  const traffic = new TrafficMesh(tokyo.cube.texture), effects = new Effects(), skids = new Skids(), flame = new Flame(new THREE.Vector3(0.6, 0.27, 2.12), 1);
  flat.add(traffic.group, skids.mesh, effects.group, flame.mesh); traffic.group.visible = effects.group.visible = skids.mesh.visible = flame.mesh.visible = false;
  await Promise.all([tokyo.ready(), traffic.load(tokyo.cube.texture)]);

  // stand on the road like the game does
  const view = { x: 0, z: 0, yaw: 0, pitch: 0, roll: 0, heave: 0, steer: 0, s: at, d: 0, spin: new Float64Array(4) }, p = road.at(at, { x: 0, z: 0, psi: 0, k: 0 });
  view.x = p.x; view.z = p.z; view.yaw = p.psi; flat.position.set(0, 0, 0);
  for (const m of Object.values(cars)) { m.root.position.set(p.x, 0, p.z); m.root.rotation.set(0, -p.psi, 0); }
  coat.street.car.value.set(p.x, p.z); coat.street.ahead.value.set(Math.sin(p.psi), -Math.cos(p.psi)); coat.street.at.value.set(0, at % 1200); coat.street.floor.value = road.height(at);
  tokyo.frame(flat, view, p.x, p.z);
  const none = { live: [], s: [], d: [], yaw: [], halfLen: [], halfWid: [], height: [], town: [], braking: [], flash: [], streets: { clock: 0, bay: [] } } as unknown as Traffic;
  camera.position.fromArray(tokyo.spot([at - 6, 0, 2])); camera.lookAt(new THREE.Vector3().fromArray(tokyo.spot([at, 0, 0.8]))); camera.updateMatrixWorld();
  for (let i = 0; i < 90; i++) tokyo.update(view, none, false, 0);
  const hide = [cars.rx7.root, cars.cop.root, traffic.group, effects.group];
  for (let i = 0; i < 16; i++) tokyo.render(renderer, scene, camera, hide); // the picture the paint mirrors, all six sides and their soft copies

  for (const c of Object.values(cars)) for (const q of c.damage.panes) { const l = q.look as unknown as { hits: unknown[]; fallen: unknown; slump: unknown; up: unknown }; call(l.hits[0], 'g_hit0'); call(l.hits[1], 'g_hit1'); call(l.fallen, 'g_fallen'); call(l.slump, 'g_slump'); call(l.up, 'g_up'); }
  { const f = flame as unknown as { on: unknown; t: unknown }; call(f.on, 'f_on'); call(f.t, 'f_t'); }

  // ---- what the shapes are made of
  const b64 = (a: ArrayBufferView): string => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(t); };
  const names = new Map<THREE.Material, string>();
  type Lists = Record<string, string>;
  /** numbers of a mesh as they are, plain floats */
  const raw = (g: THREE.BufferGeometry): Lists => { const out: Lists = {}; for (const [k, a] of Object.entries(g.attributes)) { const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j); out[k] = b64(f); } if (g.index) out.index = b64(new Uint32Array(g.index.array)); return out; };
  /** everything of one car that bends: its pieces in the car's own metres, which part and window each belongs to, how parts hang */
  const bends = (d: CarModel['damage']): unknown => ({
    bounds: [(d as unknown as { bounds: THREE.Box3 }).bounds.min.toArray(), (d as unknown as { bounds: THREE.Box3 }).bounds.max.toArray()], fold: (d as unknown as { fold: number }).fold,
    skins: d.skins.map((s) => {
      const o = s.mesh, g = o.geometry, more: Lists = {}; for (const k of ['uv', '_ao', 'color', 'paneAt', 'position']) { const a = g.getAttribute(k); if (a) more[k] = raw({ attributes: { a } } as unknown as THREE.BufferGeometry).a; }
      const chain: string[] = []; for (let q: THREE.Object3D | null = o; q && q !== d.root; q = q.parent) chain.push(q.name);
      return { name: o.name, chain, material: names.get(o.material as THREE.Material) ?? '', order: o.renderOrder, transparent: (o.material as THREE.Material).transparent, count: s.count, groups: s.groups, glass: s.glass, lining: s.lining, worn: !!g.getAttribute('rest'), box: [s.box.min.toArray(), s.box.max.toArray()],
        rest: b64(s.rest), normal: b64(s.normal0), group: b64(s.group), index: s.index ? b64(s.index) : '', ...more };
    }),
    panes: d.panes.map((q) => ({ skins: q.skins.map((s) => d.skins.indexOf(s)), box: [q.box.min.toArray(), q.box.max.toArray()], centre: q.centre.toArray() })),
    parts: d.parts.map((q) => { const l: number[] = []; q.object.traverse((o) => { const i = d.skins.findIndex((s) => s.mesh === o); if (i >= 0) l.push(i); }); return { name: q.object.name, skins: l, limit: q.limit, centre: q.centre.toArray(), box: [q.box.min.toArray(), q.box.max.toArray()], hinge: q.hinge ?? '', size: q.size }; }),
    wheels: d.wheels.map((w) => ({ centre: w.centre.toArray() })),
  });
  /** the four wheels: what rolls and what only steers, every mesh in metres seen from the hub */
  const rolls = (c: CarModel): unknown => c.wheels.map((w, i) => { const list: unknown[] = []; w.updateMatrixWorld(true); const back = w.matrixWorld.clone().invert();
    w.traverse((o) => { if (!(o instanceof THREE.Mesh) || o.layers.mask === 0) return; const g = o.geometry.clone(); let spins = false; for (let q: THREE.Object3D | null = o; q; q = q.parent) if (q === c.spinners[i]) spins = true; g.setAttribute('own', g.getAttribute('position').clone()); g.applyMatrix4(back.clone().multiply(o.matrixWorld)); list.push({ name: o.name, material: names.get(o.material as THREE.Material) ?? '', order: o.renderOrder, spins, ...raw(g) }); });
    return { at: w.position.toArray(), list }; });
  /** a picture as numbers: six sides and their softer copies, 16 bit floats */
  const sides = async (cube: THREE.CubeTexture, size: number, levels: number): Promise<string[]> => {
    const ways = [[(u: number, v: number) => [1, -v, -u]], [(u: number, v: number) => [-1, -v, u]], [(u: number, v: number) => [u, 1, v]], [(u: number, v: number) => [u, -1, -v]], [(u: number, v: number) => [u, -v, 1]], [(u: number, v: number) => [-u, -v, -1]]].map((x) => x[0]), out: string[] = [];
    const flatCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    for (let f = 0; f < 6; f++) for (let l = 0; l < levels; l++) {
      const n = size >> l, target = new THREE.RenderTarget(n, n, { type: THREE.FloatType, depthBuffer: false }), m = new THREE.MeshBasicNodeMaterial(), g = new THREE.PlaneGeometry(2, 2), at2 = g.getAttribute('position'), w = new Float32Array(12);
      // rows are read back from the bottom up; v counts from the top of the side
      for (let i = 0; i < 4; i++) w.set(ways[f](at2.getX(i), at2.getY(i)), i * 3);
      g.setAttribute('way', new THREE.BufferAttribute(w, 3)); m.colorNode = (TSL.cubeTexture(cube, TSL.attribute('way', 'vec3')) as unknown as { level(n: unknown): THREE.Node<'color'> }).level(TSL.float(l)); m.toneMapped = false;
      const q = new THREE.Scene(); q.add(new THREE.Mesh(g, m)); renderer.setRenderTarget(target); renderer.render(q, flatCamera); renderer.setRenderTarget(null);
      const got = await renderer.readRenderTargetPixelsAsync(target, 0, 0, n, n) as Float32Array, half = new Uint16Array(n * n * 4); for (let i = 0; i < n * n * 4; i++) half[i] = THREE.DataUtils.toHalfFloat(Math.min(60000, got[i])); out.push(b64(half)); target.dispose();
    }
    return out;
  };
  Object.assign(window, { b64, raw, bends, rolls, sides, names, fleet, Beacon });
  Object.assign(window, { THREE, renderer, scene, camera, tokyo, road, flat, cars, traffic, effects, skids, flame, view, coat, light, paint, told, states, pictures, about, none, Traffic, ready: true });
}
/** Your car standing where a picture of the native game was taken (tools/cars/twin.mjs): real road, live mirror in the paint, wet road, glow. */
async function twin(q: Spot, letters: Record<string, string>): Promise<void> {
  useLanes(3, 3.4, 1.1); const canvas = document.getElementById('view') as HTMLCanvasElement, renderer = new THREE.WebGPURenderer({ canvas, antialias: false });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.setPixelRatio(1); renderer.setSize(q.size[0], q.size[1]); await renderer.init();
  const all = pieces(), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(q.fov, q.size[0] / q.size[1], 0.12, 2600), road = new Endless(3, undefined, false);
  for (let i = 0; i < q.chain.length; i += 5) road.chain.push({ part: all[q.chain[i]].part, s0: q.chain[i + 1], x: q.chain[i + 2], z: q.chain[i + 3], psi: q.chain[i + 4] });
  const tokyo = new Tokyo(road, scene); tokyo.begin(renderer); await tokyo.ready(); tokyo.plain = q.raw; coat.live.cube = tokyo.cube.texture; coat.daylight.value = 0.1; scene.add(new THREE.HemisphereLight(0x8c93a8, 0x4a3a2c, 0.12));
  const model = await loadRx7(tokyo.lights), flat = new THREE.Group(); scene.add(flat); flat.add(model.root); model.root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !m.transparent) o.renderOrder = -7; });
  model.brakeLamp.emissive.setRGB(1, 0.12, 0.05); model.brakeLamp.emissiveIntensity = 13;
  { const b = new THREE.Box3(), one = new THREE.Box3(); model.root.updateMatrixWorld(true); model.root.traverse((o) => { if (o instanceof THREE.Mesh && o.material === model.brakeLamp) { one.setFromObject(o); if (one.min.x > 0) b.union(one); } }); const at = b.getCenter(new THREE.Vector3()); coat.street.tail.value.set(at.x, at.y, b.max.z, 0.022); for (const k of [-1, 1]) { const s = tokyo.flare([1, 0.06, 0.03]); s.position.set(k * at.x, at.y, b.max.z + 0.12); s.scale.setScalar(0.75); model.body.add(s); } }
  const seen = new Set<THREE.Texture>(), wait: Promise<void>[] = []; model.root.traverse((o) => { const m = (o as THREE.Mesh).material as unknown as Record<string, unknown> | undefined; if (m) for (const v of Object.values(m)) { const x = v as THREE.Texture | null; if (!x?.isTexture || seen.has(x)) continue; seen.add(x); const k = /\/tex\/(\w+)\.webp/.exec((x.image as HTMLImageElement)?.src ?? '')?.[1]; if (!k || !letters[k]) continue; const i = new Image(); i.src = letters[k]; wait.push(i.decode().then(() => { x.image = i; x.needsUpdate = true; })); } }); await Promise.all(wait);
  model.root.position.set(q.x, 0, q.z); model.root.rotation.set(0, -q.yaw, 0);
  camera.matrixAutoUpdate = false; camera.matrix.fromArray(q.eye); camera.matrix.decompose(camera.position, camera.quaternion, camera.scale); camera.matrixAutoUpdate = true; camera.updateMatrixWorld(true);
  const view = { x: q.x, z: q.z, yaw: q.yaw, pitch: 0, roll: 0, heave: 0, steer: 0, s: q.s, d: q.d, spin: new Float64Array(4) }, p = road.at(q.s, { x: 0, z: 0, psi: 0, k: 0 }), nobody = { live: [], s: [], d: [], streets: { clock: 0, bay: [] } } as never;
  coat.street.car.value.set(q.x, q.z); coat.street.ahead.value.set(Math.sin(p.psi), -Math.cos(p.psi)); coat.street.at.value.set(q.d, q.s % 1200); coat.street.floor.value = road.height(q.s);
  for (let i = 0; i < 90; i++) { tokyo.frame(flat, view, q.x, q.z); tokyo.update(view, nobody, false, q.time); if (i < 60) continue; night.travel.value = 0; tokyo.render(renderer, scene, camera, [model.root]); await new Promise((ok) => requestAnimationFrame(ok)); }
}
if (location.search === '?twin') Object.assign(window, { twin, ready: true }); else go().catch((e: unknown) => { Object.assign(window, { ready: true, failed: String((e as Error).stack ?? e) }); });
