// Not part of the game: builds the three roads and prints the finished shader of every material, for tools/export.mjs.
import * as THREE from 'three/webgpu';
import { useLanes } from './sim/road.ts';
import { Endless } from './sim/endless.ts';
import * as light from './world/night.ts';
import * as surface from './world/surface.ts';
import { Tokyo } from './world/tokyo.ts';

const { night } = light;
type Named = { setName(n: string): void };
for (const [n, u] of Object.entries(night)) (u as Named).setName('n_' + n);
(light.partStart as unknown as Named).setName('n_partStart'); (surface.wet as unknown as Named).setName('n_wet');

// what every uniform and picture of a material holds
interface State { bindings: { bindings: { name: string; texture?: THREE.Texture; textureNode?: { value: THREE.Texture }; uniforms?: { name: string; nodeUniform: { name: string; type: string; value: unknown } }[]; nodeUniform?: { name: string; value: unknown }; buffer?: unknown }[] }[] }
const states = new Map<THREE.Material, State>(), pictures = new Map<THREE.Texture, string>();
const plain = (v: unknown): unknown => v && typeof v === 'object' ? ('toArray' in v ? (v as THREE.Vector3).toArray() : Array.isArray(v) ? v.map(plain) : ArrayBuffer.isView(v) ? 'buffer' : (v as object).constructor.name) : v;
const about = (x: THREE.Texture): unknown => { let id = pictures.get(x); if (!id) pictures.set(x, id = `t${pictures.size}`); const i = x.image as { src?: string; width: number; height: number; depth?: number; data?: ArrayBufferView }; return { id, kind: x.constructor.name, src: i?.src, size: [i?.width, i?.height, i?.depth], data: i?.data?.constructor.name, format: x.format, type: x.type, flipY: x.flipY, wrap: [x.wrapS, x.wrapT], min: x.minFilter, mag: x.magFilter, space: x.colorSpace, name: x.name, mips: x.generateMipmaps }; };
function told(m: THREE.Material): unknown {
  const s = states.get(m), out: Record<string, unknown> = {}; if (!s) return null;
  for (const g of s.bindings) for (const b of g.bindings) {
    if (b.uniforms) for (const u of b.uniforms) out[u.nodeUniform?.name ?? u.name] = plain(u.nodeUniform?.value);
    else if (b.textureNode || b.texture) out[b.name] = about((b.textureNode?.value ?? b.texture)!);
    else out[b.name] = 'list ' + (b.nodeUniform?.name ?? '');
  }
  return out;
}

async function go(): Promise<void> {
  useLanes(3, 3.4, 1.1);
  const renderer = new THREE.WebGPURenderer({ canvas: document.getElementById('view') as HTMLCanvasElement, antialias: true, forceWebGL: true });
  renderer.setSize(640, 360); await renderer.init();
  const nodes = (renderer as unknown as { _nodes: { getForRender(o: { material: THREE.Material }): State } })._nodes, was = nodes.getForRender.bind(nodes);
  nodes.getForRender = (o, ...r: []) => { const s = was(o, ...r); states.set(o.material, s); return s; };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.12, 2600), road = new Endless(3, 'yellow tunnel');
  road.ensure(4000);
  const tokyo = new Tokyo(road, scene); await tokyo.ready();
  camera.position.set(0, 14, 0); camera.updateMatrixWorld();
  const found: Record<string, unknown> = {};
  const seen = new Set<THREE.Material>();
  const objects: THREE.Object3D[] = []; scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material; if (m && !seen.has(m)) { seen.add(m); objects.push(o); } });
  const stuff = (tokyo as unknown as { stuff: Record<string, THREE.Material> }).stuff;
  scene.updateMatrixWorld(true);
  for (const o of objects) {
    const m = (o as THREE.Mesh).material as THREE.Material, name = Object.keys(stuff).find((k) => stuff[k] === m) ?? (m.name || `other${objects.indexOf(o)}`);
    try {
      const s = await renderer.debug.getShaderAsync(scene, camera, o);
      found[name] = { ...s, uniforms: told(m), attributes: Object.keys((o as THREE.Mesh).geometry.attributes), order: o.renderOrder, side: m.side, blending: m.blending, transparent: m.transparent, depthWrite: m.depthWrite, offset: [m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits] };
    } catch (e) { found[name] = { error: String(e) }; }
  }
  // things that are not part of one piece of road: towers on the horizon, the far shore, the signs, the photographs of walls
  const flatten = (g: THREE.BufferGeometry): unknown => { const attrs: Record<string, unknown> = {}; for (const [k, a] of Object.entries(g.attributes)) { const out: number[] = []; for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) out.push(Math.fround((a as THREE.BufferAttribute).getComponent(i, c))); attrs[k] = { a: out, n: a.itemSize }; } const ix = g.index!, n = Math.min(ix.count, g.drawRange.count); return { attrs, index: Array.from(ix.array.slice(0, n)) }; };
  const inside = tokyo as unknown as { sky: THREE.Group; shore: { group: THREE.Group }; sheet: { texture: THREE.CanvasTexture } }, far: unknown[] = [];
  inside.sky.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.visible) far.push({ what: 'sky', stuff: Object.keys(stuff).find((k) => stuff[k] === m.material), sprite: false, ...(flatten(m.geometry) as object) }); else if ((o as THREE.Sprite).isSprite) far.push({ what: 'skipped sprite' }); });
  inside.shore.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) far.push({ what: 'shore', stuff: `other${objects.indexOf(m)}`, ...(flatten(m.geometry) as object) }); });
  const photos: Record<string, string> = {};
  for (const [t, id] of pictures) { const d = t.image as { data?: Uint8Array; width: number; height: number; depth: number }; void id; if (!(t as THREE.DataArrayTexture).isDataArrayTexture) continue;
    const c = document.createElement('canvas'); c.width = d.width; c.height = d.height; for (let i = 0; i < d.depth; i++) { const x = c.getContext('2d')!, px = new Uint8ClampedArray(d.data!.slice(i * d.width * d.height * 4, (i + 1) * d.width * d.height * 4)); const glass = px.slice(); for (let k = 3; k < px.length; k += 4) { glass[k - 3] = glass[k - 2] = glass[k - 1] = px[k]; glass[k] = px[k] = 255; } // where the glass is goes into a picture of its own: a canvas would spoil the colours under it
      for (const [end, list] of [['', px], ['-glass', glass]] as const) { x.putImageData(new ImageData(list, d.width, d.height), 0, 0); photos[`photos${d.depth}-${i}${end}`] = c.toDataURL('image/png'); } } }
  photos.signs = (inside.sheet.texture.image as HTMLCanvasElement).toDataURL('image/png');
  const { wide, tall, green } = (tokyo as unknown as { sheet: { wide: unknown; tall: unknown; green: unknown } }).sheet;
  Object.assign(window, { sheet: { wide, tall, green }, far, photos, found, tokyo, road, renderer, scene, camera });
}
go().catch((e: unknown) => { Object.assign(window, { found: { error: String((e as Error).stack ?? e) } }); });
