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
interface Shape { geo: THREE.InstancedBufferGeometry; mesh: THREE.Mesh; stand: THREE.InstancedInterleavedBuffer; n: number; changed: boolean }
interface Part { name: string; layer: number; state: 'asked' | 'pouring' | 'ready' | 'missing'; made: Made | null; done: (() => void)[] }
/** a house: all its parts joined, so that it is drawn in one go */
interface House { parts: Part[]; near: Shape; far: Shape }
interface Spot { k: number; stand: number[]; mid: THREE.Vector3; round: number }

/* eslint-disable @typescript-eslint/no-explicit-any */
export class Stores {
  readonly group = new THREE.Group();
  private parts = new Map<string, Part>(); private houses = new Map<number, House>(); private sheets: Part[] = []; private spots: Spot[] = []; private free: number[] = []; private helpers: Worker[] = []; private asks: { id: number; part: Part }[] = []; private id = 0;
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
    const ground: N = stand.xy.add(u.mul(p.x)).add(out.mul(3)), here: N = varying(vec3(ground.y.add(TOWN), ground.x, p.y)), way: N = varying(vec3(out.y, out.x, 0)), mark: N = attribute('sheet', 'vec2'), pair: N = attribute('layers', 'vec2'), layer: N = varying(select(mark.y.greaterThan(0.5), pair.y, pair.x)), goods: N = varying(attribute('goods', 'vec2') as N), sheet: N = varying(mark.x);
    m.colorNode = Fn(() => {
      const q: N = uv(), which: N = layer.add(0.5).floor().toInt(), print: N = sheet.add(0.5).floor().toInt(), on: N = print.greaterThan(0), s: N = (texture(l, q) as N).depth(which).toVar(), root: N = s.rgb.mul(s.rgb), own: N = root.mul(root).mul(BRIGHT), c: N = (texture(a, select(on, goods, q)) as N).depth(select(on, print.sub(1), which)).rgb.toVar(), all: N = c.mul(own.mul(2.7).add(s.a.mul(lightOn(here, way)))).toVar();
      // its own lamps are far brighter than its walls, and the street shines on it too: like an eye used to a bright street, lift the dark and hold all light together back, without changing any colour
      return hazed(all.div(dot(all, vec3(0.3, 0.55, 0.15)).mul(0.95).add(1)));
    })() as N;
    for (let i = 0; i < 2; i++) { const w = new Worker(new URL('./storeWorker.ts', import.meta.url), { type: 'module' }); w.onmessage = ({ data }: MessageEvent<Made & { wrong?: string }>) => { const at = this.asks.findIndex((q) => q.id === data.id); if (at < 0) return; const { part } = this.asks.splice(at, 1)[0]; if (data.wrong) { console.warn(`house ${part.name} is missing`); part.state = 'missing'; this.join(part.name); part.done.splice(0).forEach((f) => f()); } else this.pour(part, data); }; this.helpers.push(w); }
    for (let i = 0; i < SHEETS; i++) { const part: Part = { name: `goods${i}`, layer: i, state: 'asked', made: null, done: [] }, id = ++this.id; this.sheets.push(part); this.asks.push({ id, part }); this.helpers[i % 2].postMessage({ id, base: new URL(`${import.meta.env.BASE_URL}stores/goods${i}`, location.href).href, pack: this.packed, sheet: true }); }
    if (this.early) this.place(...this.early); this.early = null;
  }
  /** gives one part to the graphics chip in small pieces, one piece for each picture */
  private pour(part: Part, made: Made): void {
    part.state = 'pouring'; const { queue } = this.device, put = (t: any, d: Uint8Array<ArrayBuffer>, size: number, level: number, block: number, bytes: number): void => { const rows = size / block, step = Math.max(1, Math.ceil(rows / Math.max(1, Math.ceil(d.byteLength / 1.1e6))));
      for (let y = 0; y < rows; y += step) { const h = Math.min(step, rows - y); this.jobs.push(() => { if (part.layer >= 0) queue.writeTexture({ texture: t, mipLevel: level, origin: [0, y * block, part.layer] }, d, { offset: y * rows * bytes, bytesPerRow: rows * bytes, rowsPerImage: h }, [size, h * block, 1]); }); } };
    made.colours.forEach((d, i) => put(this.colours, d, (this.packed ? WIDE : WIDE / 2) >> i, i, this.packed ? 4 : 1, this.packed ? 8 : 4)); made.light.forEach((d, i) => put(this.light, d, LIGHT >> i, i, 1, 4));
    this.jobs.push(() => { if (part.layer < 0) return; part.state = 'ready'; if (part.layer >= SHEETS) { part.made = made; this.join(part.name); } part.done.splice(0).forEach((f) => f()); });
  }
  /** once the last part of a house is there: all in one shape. First what is only seen close by, then what is always seen, then what is only seen from afar */
  private join(name: string): void {
    const k = MODELS.findIndex((m) => m.parts.includes(name)), parts = MODELS[k].parts.map((p) => this.parts.get(p)); if (this.houses.has(k) || parts.some((p) => p && p.state !== 'ready' && p.state !== 'missing')) return;
    const own = parts.filter((p): p is Part => !!p?.made), all = own.map((p) => p.made!); if (!own.length) return; const sum = (f: (m: Made) => number): number => all.reduce((a, m) => a + f(m), 0), n = sum((m) => m.corners.length / 3);
    // nine numbers a corner, side by side: place, spot in the house's own picture, spot on a sheet with goods, which sheet, which half of the house
    const corners = new Float32Array(n * 9), index = new Uint32Array(sum((m) => m.index.length)), first: number[] = []; let at = 0;
    all.forEach((m, i) => { first.push(at); const { corners: c, spots: s, goods: g, sheet } = m; for (let q = 0, o = at * 9; q < c.length / 3; q++, o += 9) { corners[o] = c[q * 3]; corners[o + 1] = c[q * 3 + 1]; corners[o + 2] = c[q * 3 + 2]; corners[o + 3] = s[q * 2] / 65535; corners[o + 4] = s[q * 2 + 1] / 65535; corners[o + 5] = g[q * 2] / 65535; corners[o + 6] = g[q * 2 + 1] / 65535; corners[o + 7] = sheet[q * 4]; corners[o + 8] = i; } at += c.length / 3; });
    let to = 0; for (const range of [(m: Made): number[] => [0, m.index.length - m.far], (m: Made): number[] => [m.index.length - m.far, m.near], (m: Made): number[] => [m.near, m.index.length]]) all.forEach((m, i) => { const [a, b] = range(m); for (let q = a; q < b; q++) index[to++] = m.index[q] + first[i]; });
    const thread = new THREE.InterleavedBuffer(corners, 9), order = new THREE.BufferAttribute(index, 1), a = own[0].layer, b = (own[1] ?? own[0]).layer;
    const shape = (from: number, many: number): Shape => { const geo = new THREE.InstancedBufferGeometry(), stand = new THREE.InstancedInterleavedBuffer(Float32Array.from({ length: MOST * 6 }, (_, i) => i % 6 === 4 ? a : i % 6 === 5 ? b : 0), 6).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedInterleavedBuffer; for (const [name, wide, at] of [['position', 3, 0], ['uv', 2, 3], ['goods', 2, 5], ['sheet', 2, 7]] as const) geo.setAttribute(name, new THREE.InterleavedBufferAttribute(thread, wide, at)); geo.setAttribute('stand', new THREE.InterleavedBufferAttribute(stand, 4, 0)); geo.setAttribute('layers', new THREE.InterleavedBufferAttribute(stand, 2, 4)); geo.setIndex(order); geo.setDrawRange(from, many); geo.instanceCount = 1; geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);
      const mesh = new THREE.Mesh(geo, this.look!); mesh.visible = false; mesh.matrixAutoUpdate = false; mesh.userData.town = true; mesh.userData.stamp = 1; this.group.add(mesh); mesh.updateMatrixWorld(true); return { geo, mesh, stand, n: 0, changed: false }; };
    const far = sum((m) => m.far); this.houses.set(k, { parts: own, near: shape(0, sum((m) => m.near)), far: shape(index.length - far, far) }); for (const p of own) p.made = null;
  }
  private drop(p: Part): void { for (const [k, h] of this.houses) if (h.parts.includes(p)) { for (const s of [h.near, h.far]) { this.group.remove(s.mesh); s.geo.dispose(); } this.houses.delete(k); } p.made = null; if (p.layer >= 0) this.free.push(p.layer); p.layer = -1; this.parts.delete(p.name); }
  /** list: which house, x, y, the way its front runs. The town lies at x, z turned by psi */
  place(list: Float32Array, x: number, z: number, psi: number): void {
    if (!this.device) this.early = [list, x, z, psi]; this.spots.length = 0; this.group.matrix.makeRotationY(-psi).setPosition(x, 0, z); this.group.matrixWorldNeedsUpdate = true; const need = new Set<string>();
    for (let i = 0; i < list.length; i += 4) { const k = list[i], m = MODELS[k], a = list[i + 3], c = Math.cos(a), s = Math.sin(a); this.spots.push({ k, stand: [list[i + 1], list[i + 2], c, s], mid: new THREE.Vector3(list[i + 1] + c * m.wide / 2, m.high / 2, -(list[i + 2] + s * m.wide / 2)).applyMatrix4(this.group.matrix), round: Math.hypot(m.wide / 2 + 1, m.high / 2 + 2, 5) }); for (const p of m.parts) need.add(p); }
    if (!this.device) return; for (const p of [...this.parts.values()]) if (!need.has(p.name)) this.drop(p);
    for (const name of need) if (!this.parts.has(name)) { const layer = this.free.pop(); if (layer === undefined) { console.warn(`no room for house ${name}`); continue; } const part: Part = { name, layer, state: 'asked', made: null, done: [] }, id = ++this.id; this.parts.set(name, part); this.asks.push({ id, part }); this.helpers[id % this.helpers.length].postMessage({ id, base: new URL(`${import.meta.env.BASE_URL}stores/${name}`, location.href).href, pack: this.packed }); }
  }
  /** everything the town at hand needs is there */
  async all(): Promise<void> { const wait = [...this.sheets, ...this.parts.values()].filter((p) => p.state === 'asked' || p.state === 'pouring').map((p) => new Promise<void>((ok) => p.done.push(ok))); let open = wait.length > 0; const end = Promise.all(wait).then(() => { open = false; }); while (open) { for (const j of this.jobs.splice(0)) j(); await new Promise((ok) => setTimeout(ok, 15)); } await end; }
  /** while loading each is drawn once, so that nothing is made ready in the middle of a drive */
  warm(on: boolean): void { this.warming = on; }
  update(camera: THREE.PerspectiveCamera): void {
    this.jobs.shift()?.(); if (!this.spots.length) return;
    const eye = camera.position, shapes: Shape[] = []; for (const h of this.houses.values()) for (const s of [h.near, h.far]) { s.n = 0; s.changed = false; shapes.push(s); }
    this.frustum.setFromProjectionMatrix(this.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem);
    for (const s of this.spots) { const d = Math.hypot(s.mid.x - eye.x, s.mid.z - eye.z); if (d > FAR && !this.warming) continue; this.ball.set(s.mid, s.round); if (d > 45 && !this.warming && !this.frustum.intersectsSphere(this.ball)) continue; // close by it may still show in wet road and paint
      const h = this.houses.get(s.k); if (h) { for (const q of this.warming ? [h.near, h.far] : [d < NEAR ? h.near : h.far]) { if (q.n >= MOST) continue; const a = q.stand.array, i = q.n++ * 6; if (a[i] !== s.stand[0] || a[i + 1] !== s.stand[1] || a[i + 2] !== s.stand[2] || a[i + 3] !== s.stand[3]) { for (let c = 0; c < 4; c++) a[i + c] = s.stand[c]; q.changed = true; } } } }
    for (const s of shapes) { s.mesh.visible = s.n > 0; if (s.n) s.geo.instanceCount = s.n; if (s.changed) { s.stand.needsUpdate = true; s.mesh.userData.stamp++; } }
  }
}
