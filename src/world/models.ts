import * as THREE from 'three/webgpu';
import type { Kind, Sheet } from './fleet.ts';

// The detailed everyday cars: a taxi, a small box car and a saloon. Made by tools/cars.mjs, without any maker's mark.
type P2 = [number, number];
type Parts = Record<string, [firstVertex: number, vertices: number, firstCorner: number, corners: number]>;
export interface Model { kind: Kind; near: { geometry: THREE.BufferGeometry; parts: Parts; sheet: Sheet }; far: { geometry: THREE.BufferGeometry; sheet: Sheet }; looks: Look[]; /** rows of the plate sheet it may wear */ plates: [number, number] }
/** three colours, linear; a taxi also has a pattern and a firm's lettering */
export interface Look { colours: number[][]; pattern: number; firm: number; share: number; two?: boolean }

const rgb = (h: string): number[] => new THREE.Color(h).toArray();
const look = (share: number, a: string, b = a, c = a, pattern = 0, firm = -1): Look => ({ share, colours: [rgb(a), rgb(b), rgb(c)], pattern, firm });
/** patterns: none, belt, checker, bars, spine, triple, lower, roof, hood, line. firms: hoshizora, kazemaru, minamo, hidamari, tsukikage, nagisa, komorebi, tomoshibi */
const TAXI = [
  look(3, '#c9a406', '#e9d44a', '#c3200f', 1, 0), look(2, '#dc1c04', '#e6ddc0', '#8f9390', 2, 1), look(1, '#c21408', '#e8e8e2', '#77797b', 2, 1), look(3, '#0b5a2a', '#e8e4d0', '#e8920c', 3, 2), look(2, '#ffa60a', '#d8420d', '#d8420d', 4, 3),
  look(3, '#08090b', '#c9a04a', '#c9a04a', 9, 4), look(3, '#0a0d18', '#aaaaaa', '#aaaaaa', 0, 7), look(2, '#e9eae8', '#2436a0', '#1fa04c', 5, 5), look(2, '#e9eae8', '#0f6a3a', '#c5281c', 9, 6),
  look(1, '#dfe2e0', '#2c8cc4', '#184a86', 6, 5), look(1, '#dfe2e0', '#0f6a3a', '#0b4727', 7, 6), look(1, '#ece4c8', '#a02418', '#641810', 6, 6), look(1, '#a9adb0', '#a9adb0', '#a9adb0', 0, 6),
];
const BOX = [look(7, '#e9e9e4'), look(4, '#0b0b0e'), look(3, '#a4a8ab'), look(2, '#ddd6c2'), look(1.4, '#dfa69b'), look(2, '#7fa3b8'), look(1.5, '#3a2822'), look(1.2, '#12389a'), look(1.2, '#16302a'), look(1, '#d79a0c'), { ...look(0.8, '#ddd6c2', '#5d4436'), two: true }, { ...look(0.7, '#dfa69b', '#e9e9e4'), two: true }, { ...look(0.7, '#3a2822', '#e9e9e4'), two: true }];
const SALOON = [look(6, '#e6e7e5'), look(2, '#e9e6dd'), look(6, '#a3a7aa'), look(3.5, '#0b0b0e'), look(2.5, '#54585c'), look(0.9, '#1c3560'), look(0.7, '#8299a8'), look(0.6, '#a39a88'), look(0.5, '#6e0f18')];

const shape = (name: string, long: number, wide: number, high: number, roof: number, wheels: number[], r: number, top: P2[], belt: P2[], plan: P2[]): Kind => ({ name, long, wide, high, roof, under: 0.2, wheels, r, top, belt, plan, paints: [], draw: () => {} });
/** outlines a little inside the real skin: what is behind the panels when they tear */
const KINDS3 = [
  shape('taxi', 4.695, 1.695, 1.525, 0.55, [0.8, 3.58], 0.32, [[0, 0.7], [0.1, 0.78], [1.25, 0.93], [1.95, 1.38], [2.3, 1.44], [3.2, 1.42], [3.75, 1.0], [4.6, 0.95], [4.695, 0.85]], [[0, 0.68], [1.25, 0.88], [3.9, 0.93], [4.695, 0.84]], [[0, 0.72], [0.2, 0.8], [0.8, 0.84], [4.2, 0.84], [4.695, 0.74]]),
  shape('box', 3.395, 1.475, 1.79, 0.58, [0.53, 3.05], 0.28, [[0, 0.8], [0.1, 0.98], [0.55, 1.1], [1.15, 1.66], [1.4, 1.74], [3.1, 1.73], [3.36, 1.1], [3.395, 0.8]], [[0, 0.78], [0.55, 1.04], [3.395, 1.1]], [[0, 0.62], [0.2, 0.7], [3.2, 0.73], [3.395, 0.64]]),
  shape('saloon', 4.36, 1.695, 1.46, 0.56, [0.83, 3.43], 0.3, [[0, 0.6], [0.15, 0.76], [1.1, 0.95], [1.9, 1.38], [2.3, 1.42], [3.1, 1.36], [3.8, 1.04], [4.3, 0.98], [4.36, 0.85]], [[0, 0.58], [1.1, 0.9], [3.9, 0.97], [4.36, 0.84]], [[0, 0.62], [0.2, 0.76], [0.8, 0.84], [3.7, 0.83], [4.36, 0.66]]),
];
/** where the bumpers end, front and rear, clear of lamps and plates */
export const SEAMS3: [number, number][] = [[0.56, 0.56], [0.6, 0.5], [0.58, 0.52]];

const base = `${import.meta.env?.BASE_URL ?? '/'}cars/`;
const picture = async (name: string, srgb: boolean): Promise<THREE.Texture> => { const t = new THREE.Texture(await createImageBitmap(await (await fetch(`${base}${name}.webp`)).blob())); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
const sheetOf = async (name: string): Promise<Sheet> => { const [colour, mask, glow] = await Promise.all([picture(`${name}-colour`, true), picture(`${name}-mask`, false), picture(`${name}-glow`, true)]); return { colour, mask, glow }; };

async function shapeOf(name: string, k: Kind): Promise<{ geometry: THREE.BufferGeometry; parts: Parts }> {
  const b = await (await fetch(`${base}${name}.bin`)).arrayBuffer(), v = new DataView(b), corners = v.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, 1020))) as { count: number; parts: Parts }, n = head.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), W = new Float32Array(n * 3);
  for (let i = 0, o = 1024; i < n; i++, o += 28) {
    P[i * 3] = v.getFloat32(o, true) / k.wide; P[i * 3 + 1] = v.getFloat32(o + 4, true) / k.high; P[i * 3 + 2] = v.getFloat32(o + 8, true) / k.long;
    for (let a = 0; a < 3; a++) N[i * 3 + a] = v.getInt8(o + 12 + a) / 127;
    U[i * 2] = v.getUint16(o + 16, true) / 65535; U[i * 2 + 1] = v.getUint16(o + 18, true) / 65535; W[i * 3] = v.getUint16(o + 20, true) / 65535; W[i * 3 + 1] = v.getUint16(o + 22, true) / 65535; W[i * 3 + 2] = v.getInt8(o + 24);
  }
  // the second picture place and the kind of part travel as a colour: cutting and refining a panel keeps those
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(W, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.slice(1024 + n * 28, 1024 + n * 28 + corners * 2)), 1));
  return { geometry: g, parts: head.parts };
}
/** one part of a car on its own, in metres */
export function part(m: Model, name: string): THREE.BufferGeometry {
  const { geometry: g, parts } = m.near, [v0, vn, i0, n] = parts[name], out = new THREE.BufferGeometry();
  for (const key of ['position', 'normal', 'uv', 'color']) { const a = g.getAttribute(key); out.setAttribute(key, new THREE.BufferAttribute((a.array as Float32Array).slice(v0 * a.itemSize, (v0 + vn) * a.itemSize), a.itemSize)); }
  out.setIndex(new THREE.BufferAttribute((g.index!.array as Uint16Array).slice(i0, i0 + n).map((i) => i - v0), 1));
  return out.scale(m.kind.wide, m.kind.high, m.kind.long);
}

const layers = async (name: string, wide: number, high: number, srgb: boolean): Promise<THREE.DataArrayTexture> => {
  const p = await createImageBitmap(await (await fetch(`${base}${name}.webp`)).blob()), n = Math.round(p.height / high), c = new OffscreenCanvas(wide, high * n), g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(p, 0, 0);
  const d = new Uint8Array(g.getImageData(0, 0, wide, high * n).data.buffer); for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) d[i + k] = d[i + k] * d[i + 3] / 255; // times how solid it is, so letters get no dark rim
  const t = new THREE.DataArrayTexture(d, wide, high, n); t.format = THREE.RGBAFormat; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
};
export const PLATES: [number, number] = [8, 4];
/** Number plates: two rows of white ones for private cars, one of green ones for taxis, one of yellow ones for small cars. */
function plates(): THREE.CanvasTexture {
  const c = document.createElement('canvas'), w = 256, h = 128; c.width = w * PLATES[0]; c.height = h * PLATES[1]; const g = c.getContext('2d')!, towns = ['品川', '横浜', '練馬', '足立', '多摩', '川崎', '千葉', '湘南', '大宮', '富士山', '沼津', '京都', 'なにわ', '神戸', '姫路', '名古屋'], kana = 'さすせそたちつてとなにぬねのはひ';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < PLATES[0] * PLATES[1]; i++) {
    const row = Math.floor(i / PLATES[0]), x = i % PLATES[0] * w, y = row * h, [bg, ink] = row < 2 ? ['#e9ebe6', '#174a2f'] : row === 2 ? ['#14532f', '#eef2ec'] : ['#eebf1c', '#111'], num = (i * 7919 + 1234) % 9000 + 1000;
    g.fillStyle = bg; g.fillRect(x, y, w, h); g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(x + 4, y + 4, w - 8, h - 8); g.fillStyle = ink;
    g.font = '600 32px "Hiragino Sans", "Noto Sans JP", sans-serif'; g.fillText(`${towns[(i * 5 + row) % towns.length]} ${row === 2 ? 500 + i % 3 : row === 3 ? 580 + i % 4 : 300 + i * 13 % 40}`, x + w / 2, y + 28); g.font = '600 26px "Hiragino Sans", "Noto Sans JP", sans-serif'; g.fillText(row === 2 ? 'あいうえかきくけ'[i % 8] : kana[i % kana.length], x + 24, y + 84);
    g.font = '700 70px "Helvetica Neue", Arial, sans-serif'; g.fillText(`${String(num).slice(0, 2)}-${String(num).slice(2)}`, x + w / 2 + 16, y + 86, 190);
  }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
export interface Dress { patterns: THREE.DataArrayTexture; letters: THREE.DataArrayTexture; plates: THREE.Texture }
export async function loadModels(): Promise<{ models: Model[]; dress: Dress }> {
  const [patterns, letters] = await Promise.all([layers('taxi-patterns', 512, 512, false), layers('taxi-letters', 1024, 512, true)]);
  const models = await Promise.all(KINDS3.map(async (kind, i): Promise<Model> => { const [a, b, sa, sb] = await Promise.all([shapeOf(`${kind.name}-near`, kind), shapeOf(`${kind.name}-far`, kind), sheetOf(`${kind.name}-near`), sheetOf(`${kind.name}-far`)]); return { kind, near: { ...a, sheet: sa }, far: { geometry: b.geometry, sheet: sb }, looks: [TAXI, BOX, SALOON][i], plates: [[16, 24], [24, 32], [0, 16]][i] as [number, number] }; }));
  return { models, dress: { patterns, letters, plates: plates() } };
}
/** What one car wears, from its own number between 0 and 1: which look, and look, plate and roof sign in one number for the shader. */
export function wears(m: Model, v: number): { look: Look; code: number } {
  let t = v * m.looks.reduce((n, l) => n + l.share, 0), i = 0; while (i < m.looks.length - 1 && t > m.looks[i].share) t -= m.looks[i++].share;
  const [a, b] = m.plates, plate = a + Math.floor((v * 977.3) % 1 * (b - a)), sign = Math.floor((v * 331.7) % 1 * 3);
  return { look: m.looks[i], code: plate + 32 * (i + 32 * sign) };
}
