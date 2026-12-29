import * as THREE from 'three/webgpu';
import { abs, float, floor, max, min, mix, mod, step, texture, vec2, vec3 } from 'three/tsl';
import { FRONTS } from './fronts.ts';
import type { N } from './night.ts';

// Photographed surfaces (CC0: ambientCG and Poly Haven, see README). Each set is a stack of pictures of one size.
export const SIDE = 1024;
/** wood, stone, grey tin, rusty tin, paving slabs, small setts, asphalt */
export const SURFACE = { wood: 0, stone: 1, tin: 2, rust: 3, pavers: 4, setts: 5, asphalt: 6, grass: 7 };
const SURFACES = ['wood', 'stone', 'tin-grey', 'tin', 'pavers', 'sidewalk', 'asphalt', 'grass'];

const stack = (n: number): THREE.DataArrayTexture => { const t = new THREE.DataArrayTexture(new Uint8Array(SIDE * SIDE * 4 * n), SIDE, SIDE, n); t.colorSpace = THREE.SRGBColorSpace; t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; return t; };
export const surfaces = stack(SURFACES.length), fronts = stack(FRONTS.length);
const fetched = async (name: string): Promise<Uint8ClampedArray> => { const b = await createImageBitmap(await (await fetch(`${import.meta.env.BASE_URL}town/${name}.webp`)).blob()), c = new OffscreenCanvas(SIDE, SIDE), g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(b, 0, 0, SIDE, SIDE); b.close(); return g.getImageData(0, 0, SIDE, SIDE).data; };
/** twigs of street trees: zelkova, ginkgo, cherry, pine */
export const leaves = new THREE.Texture(); leaves.colorSpace = THREE.SRGBColorSpace; leaves.flipY = false; leaves.generateMipmaps = true; leaves.minFilter = THREE.LinearMipmapLinearFilter; leaves.anisotropy = 4;
/** rooms behind shop windows, four by four, drawn for this game. Each shows a room 6 m wide, 3 m high and 5 m deep, seen from 6 m before the glass */
export const rooms = new THREE.Texture(); rooms.colorSpace = THREE.SRGBColorSpace; rooms.flipY = false; rooms.generateMipmaps = true; rooms.minFilter = THREE.LinearMipmapLinearFilter; rooms.anisotropy = 8;
/** rooms behind upper windows, two by two, drawn for this game: an office, a meeting room, a living room, a small flat. As big as the shops */
export const inside = new THREE.Texture(); inside.colorSpace = THREE.SRGBColorSpace; inside.flipY = false; inside.generateMipmaps = true; inside.minFilter = THREE.LinearMipmapLinearFilter; inside.anisotropy = 8;
/** What one sees of such a room through a window. spot: metres from its left wall (0 to 6) and from its floor, high: to its ceiling, dir: way of the look, metres sideways and up for each metre into the room, flow: the same spot without jumps from room to room, which: 0 to 3 */
export const indoors = (spot: N, high: N, dir: N, flow: N, which: N): N => {
  const deep = 5, tx: N = dir.x.greaterThan(0).select(float(6).sub(spot.x), spot.x).div(max(abs(dir.x), 1e-3)), ty: N = dir.y.greaterThan(0).select(high.sub(spot.y), spot.y).div(max(abs(dir.y), 1e-3)), t: N = min(min(tx, ty), deep), hit: N = spot.add(dir.mul(t)), near: N = float(6).div(t.add(6));
  const q: N = vec2(hit.x.div(6).sub(0.5).mul(near).add(0.5), hit.y.div(high).sub(0.5).mul(near).negate().add(0.5)).clamp(0.005, 0.995), ground: N = step(ty, min(tx, deep)).mul(step(dir.y, 0)), soft: N = near.mul(ground.mul(11).add(1)).div(2), g: N = flow.div(vec2(6, high));
  return (texture(inside, vec2(mod(which, 2), floor(which.div(2))).add(q).div(2)) as N).grad(g.dFdx().mul(soft), g.dFdy().mul(soft)).rgb;
};
/** photographed adverts of made-up shops: sixteen wide ones above, sixteen tall ones below */
export const ads = new THREE.Texture(); ads.colorSpace = THREE.SRGBColorSpace; ads.flipY = false; ads.generateMipmaps = true; ads.minFilter = THREE.LinearMipmapLinearFilter; ads.anisotropy = 16;
/** paper windows of old houses, four by two on the left; two drinks machines on the right. Drawn for this game */
export const street = new THREE.Texture(); street.colorSpace = THREE.SRGBColorSpace; street.flipY = false; street.generateMipmaps = true; street.minFilter = THREE.LinearMipmapLinearFilter; street.anisotropy = 16;
/** a picture that does not arrive must not stop the game: its surface stays dark */
const into = (t: THREE.Texture, name: string): Promise<void> => new THREE.TextureLoader().loadAsync(`${import.meta.env.BASE_URL}town/${name}.webp`).then((l) => { t.image = l.image; t.needsUpdate = true; }, () => { console.warn(`picture ${name} is missing`); });
let loading: Promise<unknown> | null = null;
export const loadPhotos = (): Promise<unknown> => loading ??= Promise.all([
  into(rooms, 'rooms'),
  into(inside, 'inside'),
  into(leaves, 'leaves'),
  into(ads, 'ads'),
  into(street, 'street'),
  Promise.all(SURFACES.map(async (n, i) => (surfaces.image.data as Uint8Array).set(await fetched(n), i * SIDE * SIDE * 4))).then(() => { surfaces.needsUpdate = true; }),
  // the fourth channel of a front says where glass is
  Promise.all(FRONTS.map(async (_, i) => { const [p, m] = await Promise.all([fetched(`facade-${i}`), fetched(`mask-${i}`)]); for (let k = 0; k < p.length; k += 4) p[k + 3] = m[k]; (fronts.image.data as Uint8Array).set(p, i * SIDE * SIDE * 4); })).then(() => { fronts.needsUpdate = true; }),
]);
/** p: metres, wide: metres one picture shows */
export const surface = (layer: number, p: N, wide: number): N => (texture(surfaces, vec2(p.x, p.y.negate()).div(wide)) as N).depth(layer).rgb;
/** lawn: the photograph has fallen leaves in it, which turn orange under street lamps. This keeps its blades and takes the brown out */
export const turf = (p: N, wide: number, dead: N | number = 0.3): N => { const c: N = surface(SURFACE.grass, p, wide), l: N = c.r.mul(0.3).add(c.g.mul(0.6)).add(c.b.mul(0.1)); return mix(l.mul(vec3(0.74, 0.96, 0.46)), c, dead); };
