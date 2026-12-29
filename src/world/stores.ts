import * as THREE from 'three/webgpu';
import { Fn, attribute, dot, select, texture, uv, varying, vec2, vec3 } from 'three/tsl';
import { hazed, type N } from './night.ts';
import { lightOn } from './homes.ts';
import { MODELS } from './storeList.ts';
import type { Made } from './storeWorker.ts';

// Houses that were modelled one by one after real ones, with the light of their own lamps already worked out (made outside the game).
// The light of the street and of the houses around falls on them here. Up close each has everything that hangs and stands on it, further
// away only what can still be seen. All share one look and two stacks of pictures; a town brings only the houses that stand in it.

/** pictures in a stack: the two sheets with the goods of all shops, then one for each part of a house (a town may use 32 parts) */
export const LAYERS = 34;
const SHEETS = 2, NEAR = 75, FAR = 700, MOST = 40, TOWN = -6000, WIDE = 2048, LIGHT = 1024, BRIGHT = 64;
interface Shape { geo: THREE.InstancedBufferGeometry; mesh: THREE.Mesh; stand: THREE.InstancedBufferAttribute; layer: THREE.InstancedBufferAttribute; n: number; changed: boolean }
interface Part { name: string; layer: number; state: 'asked' | 'pouring' | 'ready' | 'missing'; near: Shape | null; far: Shape | null; done: (() => void)[] }
interface Spot { k: number; stand: number[]; mid: THREE.Vector3; round: number }

/* eslint-disable @typescript-eslint/no-explicit-any */
export class Stores {
  readonly group = new THREE.Group();
  private parts = new Map<string, Part>(); private sheets: Part[] = []; private spots: Spot[] = []; private free: number[] = []; private helpers: Worker[] = []; private asks: { id: number; part: Part }[] = []; private id = 0;
  private device: any = null; private colours: any = null; private light: any = null; private look: THREE.MeshBasicNodeMaterial | null = null; private packed = false; private jobs: (() => void)[] = []; private warming = false; private early: Parameters<Stores['place']> | null = null;
  private frustum = new THREE.Frustum(); private view = new THREE.Matrix4(); private ball = new THREE.Sphere();
  constructor() { this.group.matrixAutoUpdate = false; }

  /** makes the two empty stacks of pictures and the one look all houses have */
  start(renderer: THREE.WebGPURenderer): void {
    const device = (renderer as any).backend?.device; if (!device?.queue) return; this.device = device; this.packed = device.features.has('texture-compression-bc'); const wide = this.packed ? WIDE : WIDE / 2, use = 4 | 2; // read by shaders, written to
    const stack = (size: number, format: string): any => device.createTexture({ size: [size, size, LAYERS], format, usage: use, mipLevelCount: Math.log2(size) - 1 });
    this.colours = stack(wide, this.packed ? 'bc1-rgba-unorm-srgb' : 'rgba8unorm-srgb'); this.light = stack(LIGHT, 'rgba8unorm'); for (let i = LAYERS - 1; i >= SHEETS; i--) this.free.push(i);
    const given = (t: any): THREE.Texture => { const q = new THREE.ExternalTexture(t) as THREE.ExternalTexture & { isArrayTexture: boolean }; q.isArrayTexture = true; q.minFilter = THREE.LinearMipmapLinearFilter; q.magFilter = THREE.LinearFilter; q.anisotropy = 16; q.generateMipmaps = false; return q; };
    const a = given(this.colours), l = given(this.light), m = this.look = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), stand: N = attribute('stand', 'vec4'), p: N = attribute('position', 'vec3'), u: N = stand.zw, out: N = vec2(u.y, u.x.negate());
    const spot: N = stand.xy.add(u.mul(p.x)).add(out.mul(p.z)); m.positionNode = vec3(spot.x, p.y, spot.y.negate());
    // three metres out into the street: from there comes what the lamps, signs and windows around it throw onto the front
    const ground: N = stand.xy.add(u.mul(p.x)).add(out.mul(3)), here: N = varying(vec3(ground.y.add(TOWN), ground.x, p.y)), way: N = varying(vec3(out.y, out.x, 0)), layer: N = varying(attribute('layer', 'float') as N), goods: N = varying(attribute('goods', 'vec2') as N), sheet: N = varying((attribute('sheet', 'vec4') as N).x.mul(255));
    m.colorNode = Fn(() => {
      const q: N = uv(), which: N = layer.add(0.5).floor().toInt(), print: N = sheet.add(0.5).floor().toInt(), on: N = print.greaterThan(0), s: N = (texture(l, q) as N).depth(which).toVar(), root: N = s.rgb.mul(s.rgb), own: N = root.mul(root).mul(BRIGHT), c: N = (texture(a, select(on, goods, q)) as N).depth(select(on, print.sub(1), which)).rgb.toVar(), all: N = c.mul(own.mul(2.7).add(s.a.mul(lightOn(here, way)))).toVar();
      // its own lamps are far brighter than its walls, and the street shines on it too: like an eye used to a bright street, lift the dark and hold all light together back, without changing any colour
      return hazed(all.div(dot(all, vec3(0.3, 0.55, 0.15)).mul(0.95).add(1)));
    })() as N;
    for (let i = 0; i < 2; i++) { const w = new Worker(new URL('./storeWorker.ts', import.meta.url), { type: 'module' }); w.onmessage = ({ data }: MessageEvent<Made & { wrong?: string }>) => { const at = this.asks.findIndex((q) => q.id === data.id); if (at < 0) return; const { part } = this.asks.splice(at, 1)[0]; if (data.wrong) { console.warn(`house ${part.name} is missing`); part.state = 'missing'; part.done.splice(0).forEach((f) => f()); } else this.pour(part, data); }; this.helpers.push(w); }
    for (let i = 0; i < SHEETS; i++) { const part: Part = { name: `goods${i}`, layer: i, state: 'asked', near: null, far: null, done: [] }, id = ++this.id; this.sheets.push(part); this.asks.push({ id, part }); this.helpers[i % 2].postMessage({ id, base: new URL(`${import.meta.env.BASE_URL}stores/goods${i}`, location.href).href, pack: this.packed, sheet: true }); }
    if (this.early) this.place(...this.early); this.early = null;
  }
  /** gives one part to the graphics chip in small pieces, one piece for each picture */
  private pour(part: Part, made: Made): void {
    part.state = 'pouring'; const { queue } = this.device, put = (t: any, d: Uint8Array<ArrayBuffer>, size: number, level: number, block: number, bytes: number): void => { const rows = size / block, step = Math.max(1, Math.ceil(rows / Math.max(1, Math.ceil(d.byteLength / 1.1e6))));
      for (let y = 0; y < rows; y += step) { const h = Math.min(step, rows - y); this.jobs.push(() => { if (part.layer >= 0) queue.writeTexture({ texture: t, mipLevel: level, origin: [0, y * block, part.layer] }, d, { offset: y * rows * bytes, bytesPerRow: rows * bytes, rowsPerImage: h }, [size, h * block, 1]); }); } };
    made.colours.forEach((d, i) => put(this.colours, d, (this.packed ? WIDE : WIDE / 2) >> i, i, this.packed ? 4 : 1, this.packed ? 8 : 4)); made.light.forEach((d, i) => put(this.light, d, LIGHT >> i, i, 1, 4));
    this.jobs.push(() => { if (part.layer < 0) return; if (part.layer < SHEETS) { part.state = 'ready'; part.done.splice(0).forEach((f) => f()); return; }
      const at = new THREE.BufferAttribute(made.corners, 3), spot = new THREE.BufferAttribute(made.spots, 2, true), goods = new THREE.BufferAttribute(made.goods, 2, true), sheet = new THREE.BufferAttribute(made.sheet, 4, true), index = new THREE.BufferAttribute(made.index, 1);
      const shape = (from: number, many: number): Shape => { const geo = new THREE.InstancedBufferGeometry(), stand = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute, layer = new THREE.InstancedBufferAttribute(new Float32Array(MOST).fill(part.layer), 1); geo.setAttribute('position', at); geo.setAttribute('uv', spot); geo.setAttribute('goods', goods); geo.setAttribute('sheet', sheet); geo.setAttribute('stand', stand); geo.setAttribute('layer', layer); geo.setIndex(index); geo.setDrawRange(from, many); geo.instanceCount = 1; geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);
        const mesh = new THREE.Mesh(geo, this.look!); mesh.visible = false; mesh.matrixAutoUpdate = false; mesh.userData.town = true; mesh.userData.stamp = 1; this.group.add(mesh); mesh.updateMatrixWorld(true); return { geo, mesh, stand, layer, n: 0, changed: false }; };
      part.near = shape(0, made.near); part.far = shape(made.index.length - made.far, made.far); part.state = 'ready'; part.done.splice(0).forEach((f) => f()); });
  }
  private drop(p: Part): void { for (const s of [p.near, p.far]) if (s) { this.group.remove(s.mesh); s.geo.dispose(); } p.near = p.far = null; if (p.layer >= 0) this.free.push(p.layer); p.layer = -1; this.parts.delete(p.name); }
  /** list: which house, x, y, the way its front runs. The town lies at x, z turned by psi */
  place(list: Float32Array, x: number, z: number, psi: number): void {
    if (!this.device) this.early = [list, x, z, psi]; this.spots.length = 0; this.group.matrix.makeRotationY(-psi).setPosition(x, 0, z); this.group.matrixWorldNeedsUpdate = true; const need = new Set<string>();
    for (let i = 0; i < list.length; i += 4) { const k = list[i], m = MODELS[k], a = list[i + 3], c = Math.cos(a), s = Math.sin(a); this.spots.push({ k, stand: [list[i + 1], list[i + 2], c, s], mid: new THREE.Vector3(list[i + 1] + c * m.wide / 2, m.high / 2, -(list[i + 2] + s * m.wide / 2)).applyMatrix4(this.group.matrix), round: Math.hypot(m.wide / 2 + 1, m.high / 2 + 2, 5) }); for (const p of m.parts) need.add(p); }
    if (!this.device) return; for (const p of [...this.parts.values()]) if (!need.has(p.name)) this.drop(p);
    for (const name of need) if (!this.parts.has(name)) { const layer = this.free.pop(); if (layer === undefined) { console.warn(`no room for house ${name}`); continue; } const part: Part = { name, layer, state: 'asked', near: null, far: null, done: [] }, id = ++this.id; this.parts.set(name, part); this.asks.push({ id, part }); this.helpers[id % this.helpers.length].postMessage({ id, base: new URL(`${import.meta.env.BASE_URL}stores/${name}`, location.href).href, pack: this.packed }); }
  }
  /** everything the town at hand needs is there */
  async all(): Promise<void> { const wait = [...this.sheets, ...this.parts.values()].filter((p) => p.state === 'asked' || p.state === 'pouring').map((p) => new Promise<void>((ok) => p.done.push(ok))); let open = wait.length > 0; const end = Promise.all(wait).then(() => { open = false; }); while (open) { for (const j of this.jobs.splice(0)) j(); await new Promise((ok) => setTimeout(ok, 15)); } await end; }
  /** while loading each is drawn once, so that nothing is made ready in the middle of a drive */
  warm(on: boolean): void { this.warming = on; }
  update(camera: THREE.PerspectiveCamera): void {
    this.jobs.shift()?.(); if (!this.spots.length) return;
    const eye = camera.position, shapes: Shape[] = []; for (const p of this.parts.values()) for (const s of [p.near, p.far]) if (s) { s.n = 0; s.changed = false; shapes.push(s); }
    this.frustum.setFromProjectionMatrix(this.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem);
    for (const s of this.spots) { const d = Math.hypot(s.mid.x - eye.x, s.mid.z - eye.z); if (d > FAR && !this.warming) continue; this.ball.set(s.mid, s.round); if (d > 45 && !this.warming && !this.frustum.intersectsSphere(this.ball)) continue; // close by it may still show in wet road and paint
      for (const name of MODELS[s.k].parts) { const p = this.parts.get(name); if (p?.state !== 'ready') continue; for (const q of this.warming ? [p.near!, p.far!] : [d < NEAR ? p.near! : p.far!]) { if (q.n >= MOST) continue; const a = q.stand.array, i = q.n++ * 4; if (a[i] !== s.stand[0] || a[i + 1] !== s.stand[1] || a[i + 2] !== s.stand[2] || a[i + 3] !== s.stand[3]) { for (let c = 0; c < 4; c++) a[i + c] = s.stand[c]; q.changed = true; } } } }
    for (const s of shapes) { s.mesh.visible = s.n > 0; if (s.n) s.geo.instanceCount = s.n; if (s.changed) { s.stand.needsUpdate = true; s.mesh.userData.stamp++; } }
  }
}
