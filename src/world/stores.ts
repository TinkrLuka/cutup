import * as THREE from 'three/webgpu';
import { Fn, attribute, dot, texture, uv, varying, vec2, vec3 } from 'three/tsl';
import { hazed, type N } from './night.ts';
import { lightOn } from './homes.ts';
import { MODELS } from './storeList.ts';

// Shops that were modelled one by one after real ones, with the light of their own lamps already worked out (made outside the game).
// Up close each has everything that hangs and stands on it, further away only what can still be seen.

interface Kind { near: THREE.InstancedMesh; far: THREE.InstancedMesh }
interface Spot { k: number; at: THREE.Matrix4; stand: number[]; x: number; z: number }
const NEAR = 75, FAR = 700, MOST = 40, TOWN = -6000;

export class Stores {
  readonly group = new THREE.Group();
  /** the parts of each shop */
  private kinds: Kind[][] = []; private spots: Spot[] = []; private seen = new THREE.Vector3(1e9, 0, 0);

  /** a shop that does not arrive leaves a dark front, and the game goes on */
  load(): Promise<unknown> { return Promise.all(MODELS.map(async (m, i) => { const all = await Promise.all(m.parts.map((p) => this.kind(p).catch(() => { console.warn(`shop ${p} is missing`); return null; }))); this.kinds[i] = all.filter((k) => k !== null); })); }
  private async kind(name: string): Promise<Kind> {
    const base = `${import.meta.env.BASE_URL}stores/${name}`, pic = async (tag: string, space: string): Promise<THREE.Texture> => { const t = await new THREE.TextureLoader().loadAsync(`${base}-${tag}.webp`); t.colorSpace = space; t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 16; return t; };
    const [b, colours, lamps, open] = await Promise.all([fetch(`${base}.bin`).then((r) => { if (!r.ok) throw new Error(name); return r.arrayBuffer(); }), pic('a', THREE.SRGBColorSpace), pic('l', THREE.NoColorSpace), pic('s', THREE.NoColorSpace)]);
    // 256 letters about it, then 20 bytes a corner (place, way it faces, spot in the picture), then the triangles: near only, both, far only
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 0, 256))) as { corners: number; near: number; far: number; bright: number; root?: number }, n = head.corners, v = new DataView(b, 256), P = new Float32Array(n * 3), U = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { for (let a = 0; a < 3; a++) P[i * 3 + a] = v.getFloat32(i * 20 + a * 4, true); U[i * 2] = v.getUint16(i * 20 + 16, true) / 65535; U[i * 2 + 1] = v.getUint16(i * 20 + 18, true) / 65535; }
    const index = new THREE.BufferAttribute(new Uint32Array(b.slice(256 + n * 20)), 1), at = new THREE.BufferAttribute(P, 3), spot = new THREE.BufferAttribute(U, 2);
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), stand: N = attribute('stand', 'vec4'), u: N = stand.zw, out: N = vec2(u.y, u.x.negate());
    // place in the town, three metres out into the street: from there comes what the lamps, signs and windows around it throw onto the front
    const ground: N = stand.xy.add(u.mul(attribute('position', 'vec3').x)).add(out.mul(3)), here: N = varying(vec3(ground.y.add(TOWN), ground.x, attribute('position', 'vec3').y)), way: N = varying(vec3(out.y, out.x, 0));
    m.colorNode = Fn(() => {
      const q: N = uv(), root: N = (texture(lamps, q) as N).rgb, own: N = root.pow(head.root ?? 2).mul(head.bright), c: N = (texture(colours, q) as N).rgb.toVar(), lit: N = c.mul(own).toVar();
      // its own lamps are far brighter than its walls: like an eye used to a bright street, lift the dark and hold the lamps back, without changing any colour
      const bright: N = dot(lit, vec3(0.3, 0.55, 0.15));
      return hazed(lit.mul(2.7).div(bright.mul(2.1).add(1)).add(c.mul((texture(open, q) as N).g).mul(lightOn(here, way))));
    })() as N;
    const mesh = (from: number, many: number): THREE.InstancedMesh => { const g = new THREE.BufferGeometry(); g.setAttribute('position', at); g.setAttribute('uv', spot); g.setAttribute('stand', new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(index); g.setDrawRange(from, many); const q = new THREE.InstancedMesh(g, m, MOST); q.count = 0; q.visible = false; q.frustumCulled = false; q.matrixAutoUpdate = false; q.userData.town = true; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.group.add(q); return q; };
    return { near: mesh(0, head.near), far: mesh(index.count - head.far, head.far) };
  }
  /** list: which shop, x, y, the way its front runs. The town lies at x, z turned by psi */
  place(list: Float32Array, x: number, z: number, psi: number): void {
    this.spots.length = 0; const town = new THREE.Matrix4().makeRotationY(-psi).setPosition(x, 0, z);
    for (let i = 0; i < list.length; i += 4) { const a = list[i + 3], at = new THREE.Matrix4().makeRotationY(a).setPosition(list[i + 1], 0, -list[i + 2]).premultiply(town); this.spots.push({ k: list[i], at, stand: [list[i + 1], list[i + 2], Math.cos(a), Math.sin(a)], x: at.elements[12], z: at.elements[14] }); }
    this.seen.set(1e9, 0, 0);
  }
  update(eye: THREE.Vector3): void {
    if (Math.hypot(eye.x - this.seen.x, eye.z - this.seen.z) < 6) return; this.seen.copy(eye); const all = this.kinds.flat().flatMap((k) => [k.near, k.far]);
    for (const q of all) q.count = 0;
    for (const s of this.spots) { const d = Math.hypot(s.x - eye.x, s.z - eye.z); if (d < FAR) for (const k of this.kinds[s.k] ?? []) { const q = d < NEAR ? k.near : k.far; if (q.count < MOST) { q.setMatrixAt(q.count, s.at); (q.geometry.attributes.stand as THREE.InstancedBufferAttribute).setXYZW(q.count++, s.stand[0], s.stand[1], s.stand[2], s.stand[3]); } } }
    for (const q of all) { q.visible = q.count > 0; if (q.count) { q.instanceMatrix.needsUpdate = true; q.geometry.attributes.stand.needsUpdate = true; } }
  }
}
