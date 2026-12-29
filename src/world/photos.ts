import * as THREE from 'three/webgpu';
import { texture, vec2 } from 'three/tsl';
import { FRONTS } from './fronts.ts';
import type { N } from './night.ts';

// Photographed surfaces (CC0: ambientCG and Poly Haven, see README). Each set is a stack of pictures of one size.
export const SIDE = 1024;
/** wood, stone, grey tin, rusty tin, paving slabs, small setts, asphalt */
export const SURFACE = { wood: 0, stone: 1, tin: 2, rust: 3, pavers: 4, setts: 5, asphalt: 6 };
const SURFACES = ['wood', 'stone', 'tin-grey', 'tin', 'pavers', 'sidewalk', 'asphalt'];

const stack = (n: number): THREE.DataArrayTexture => { const t = new THREE.DataArrayTexture(new Uint8Array(SIDE * SIDE * 4 * n), SIDE, SIDE, n); t.colorSpace = THREE.SRGBColorSpace; t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; return t; };
export const surfaces = stack(SURFACES.length), fronts = stack(FRONTS.length);
const fetched = async (name: string): Promise<Uint8ClampedArray> => { const b = await createImageBitmap(await (await fetch(`${import.meta.env.BASE_URL}town/${name}.webp`)).blob()), c = new OffscreenCanvas(SIDE, SIDE), g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(b, 0, 0, SIDE, SIDE); b.close(); return g.getImageData(0, 0, SIDE, SIDE).data; };
/** twigs of street trees: zelkova, ginkgo, cherry, pine */
export const leaves = new THREE.Texture(); leaves.colorSpace = THREE.SRGBColorSpace; leaves.flipY = false; leaves.generateMipmaps = true; leaves.minFilter = THREE.LinearMipmapLinearFilter; leaves.anisotropy = 4;
/** rooms behind shop windows, four by four, drawn for this game. Each shows a room 6 m wide, 3 m high and 5 m deep, seen from 6 m before the glass */
export const rooms = new THREE.Texture(); rooms.colorSpace = THREE.SRGBColorSpace; rooms.flipY = false; rooms.generateMipmaps = true; rooms.minFilter = THREE.LinearMipmapLinearFilter; rooms.anisotropy = 8;
/** photographed adverts of made-up shops: sixteen wide ones above, sixteen tall ones below */
export const ads = new THREE.Texture(); ads.colorSpace = THREE.SRGBColorSpace; ads.flipY = false; ads.generateMipmaps = true; ads.minFilter = THREE.LinearMipmapLinearFilter; ads.anisotropy = 16;
let loading: Promise<unknown> | null = null;
export const loadPhotos = (): Promise<unknown> => loading ??= Promise.all([
  new THREE.TextureLoader().loadAsync(`${import.meta.env.BASE_URL}town/rooms.webp`).then((l) => { rooms.image = l.image; rooms.needsUpdate = true; }),
  new THREE.TextureLoader().loadAsync(`${import.meta.env.BASE_URL}town/leaves.webp`).then((l) => { leaves.image = l.image; leaves.needsUpdate = true; }),
  new THREE.TextureLoader().loadAsync(`${import.meta.env.BASE_URL}town/ads.webp`).then((l) => { ads.image = l.image; ads.needsUpdate = true; }),
  Promise.all(SURFACES.map(async (n, i) => (surfaces.image.data as Uint8Array).set(await fetched(n), i * SIDE * SIDE * 4))).then(() => { surfaces.needsUpdate = true; }),
  // the fourth channel of a front says where glass is
  Promise.all(FRONTS.map(async (_, i) => { const [p, m] = await Promise.all([fetched(`facade-${i}`), fetched(`mask-${i}`)]); for (let k = 0; k < p.length; k += 4) p[k + 3] = m[k]; (fronts.image.data as Uint8Array).set(p, i * SIDE * SIDE * 4); })).then(() => { fronts.needsUpdate = true; }),
]);
/** p: metres, wide: metres one picture shows */
export const surface = (layer: number, p: N, wide: number): N => (texture(surfaces, vec2(p.x, p.y.negate()).div(wide)) as N).depth(layer).rgb;
