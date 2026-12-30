import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Discard, Fn, If, attribute, cameraPosition, cubeTexture, dot, float, frontFacing, instancedBufferAttribute, max, mix, mx_noise_float, mx_worley_noise_vec2, normalWorld, normalize, positionWorld, reflect, smoothstep, step, positionLocal, texture, uniform, uniformArray, varying, vec2, vec3, vec4 } from 'three/tsl';
import { carLight, grime, hazed, lampLight, map4, night, type N } from './night.ts';
import { PLATES, type Dress, type Model } from './models.ts';

// Everyday cars for the Tokyo map: made-up shapes in real sizes. A body is a skin over cross-sections along the
// car; doors, windows, lamps and plates are drawn on it in side, rear and front view. The same pieces are used
// for the crowd and for the copies that bend in a crash. Metres while drawing, then scaled to 1 x 1 x 1.

type P2 = [number, number];
/** z: 0 is the nose, positive toward the tail */
export interface Kind {
  name: string; long: number; wide: number; high: number;
  /** outline seen from the side: top edge, nose to tail */
  top: P2[]; /** window line */ belt: P2[]; /** half width at the widest, seen from above */ plan: P2[];
  roof: number; under: number; wheels: number[]; r: number;
  draw: (v: View, k: Kind) => void; paints: number[][];
}
interface View { side: Pen; rear: Pen; front: Pen }
const CELL = 512, SIDE = 1024, ROWS = 5, W = SIDE + CELL * 2, H = CELL * ROWS;

const along = (line: P2[], z: number): number => {
  if (z <= line[0][0]) return line[0][1];
  for (let i = 1; i < line.length; i++) if (z <= line[i][0]) { const [a, b] = [line[i - 1], line[i]], t = (z - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; }
  return line[line.length - 1][1];
};

/** Draws into colour, mask and glow pictures at once, in metres. */
class Pen {
  private c: CanvasRenderingContext2D[];
  constructor(c: CanvasRenderingContext2D[]) { this.c = c; }
  /** what: paint, glass, plain colour, or lamp (tail lamps brighten when braking) */
  fill(pts: P2[], what: 'paint' | 'glass' | 'plain' | 'tail' | 'lamp', colour = '#fff', glow = '#000', soft = 0): void {
    const mask = { paint: '#f00', glass: '#0f0', plain: '#000', tail: '#00f', lamp: '#000' }[what];
    [colour, mask, glow].forEach((f, i) => { const g = this.c[i]; g.fillStyle = f; g.beginPath(); this.path(g, pts, soft); g.fill(); });
  }
  private path(g: CanvasRenderingContext2D, p: P2[], r: number): void {
    if (!r) { p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); return; }
    const n = p.length; g.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2);
    for (let i = 0; i < n; i++) g.arcTo(p[i][0], p[i][1], p[(i + 1) % n][0], p[(i + 1) % n][1], r);
    g.closePath();
  }
  line(pts: P2[], wide: number, colour: string): void { const g = this.c[0]; g.strokeStyle = colour; g.lineWidth = wide; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
  disc(x: number, y: number, r: number, what: 'plain' | 'tail' | 'lamp', colour: string, glow = '#000'): void { const p: P2[] = []; for (let i = 0; i < 28; i++) p.push([x + Math.cos(i / 28 * 6.2832) * r, y + Math.sin(i / 28 * 6.2832) * r]); this.fill(p, what, colour, glow); }
  box(x: number, y: number, w: number, h: number, what: 'paint' | 'glass' | 'plain' | 'tail' | 'lamp', colour = '#fff', glow = '#000', soft = 0): void { this.fill([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], what, colour, glow, soft); }
  both(x: number, y: number, w: number, h: number, what: 'glass' | 'plain' | 'tail' | 'lamp', colour: string, glow = '#000', soft = 0): void { this.box(x, y, w, h, what, colour, glow, soft); this.box(-x - w, y, w, h, what, colour, glow, soft); }
  plate(y: number, green = false): void {
    this.box(-0.19, y, 0.38, 0.19, 'plain', green ? '#1d6b3c' : '#d9d9d2', green ? '#010402' : '#0b0a09', 0.015);
    const g = this.c[0]; g.save(); g.translate(0, y + 0.075); g.scale(0.001, -0.001); g.fillStyle = green ? '#eee' : '#1c4a34'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 104px "Helvetica Neue", Arial'; g.fillText('・4 17', 12, 8); g.font = '500 44px "Hiragino Sans", sans-serif'; g.fillText('品川 300', 0, -72); g.restore();
  }
}

const COMMON = [[0.62, 0.62, 0.6], [0.62, 0.62, 0.6], [0.3, 0.31, 0.32], [0.3, 0.31, 0.32], [0.012, 0.012, 0.014], [0.012, 0.012, 0.014], [0.07, 0.075, 0.08], [0.015, 0.03, 0.09], [0.25, 0.02, 0.02], [0.32, 0.27, 0.2]];
const RUBBER = '#0b0b0b', TRIM = '#101112', SEAM = 'rgba(0,0,0,.75)';
const wheelsAndSills = (p: Pen, k: Kind, arch = 0.07): void => {
  p.fill([[0.1, 0], [k.long - 0.1, 0], [k.long - 0.12, k.under + 0.1], [0.12, k.under + 0.1]], 'plain', TRIM);
  for (const z of k.wheels) { const pts: P2[] = []; for (let i = 0; i <= 20; i++) { const a = Math.PI * i / 20; pts.push([z - Math.cos(a) * (k.r + arch), k.r + Math.sin(a) * (k.r + arch)]); } pts.push([z + k.r + arch, 0], [z - k.r - arch, 0]); p.fill(pts, 'plain', '#040404'); }
};
const RED = '#7a0c0a', REDGLOW = '#a01208', HEAD = '#e8ecf0', HEADGLOW = '#fff4dc';

const sedan: Kind = {
  name: 'sedan', long: 4.55, wide: 1.76, high: 1.46, roof: 0.6, under: 0.2, wheels: [0.86, 3.55], r: 0.315, paints: COMMON,
  top: [[0, 0.62], [0.1, 0.74], [0.5, 0.85], [1.25, 0.96], [2.0, 1.4], [2.4, 1.46], [2.95, 1.45], [3.35, 1.36], [4.0, 1.06], [4.4, 1.03], [4.55, 0.92]],
  belt: [[0, 0.6], [0.5, 0.82], [1.25, 0.9], [3.9, 0.98], [4.55, 0.9]],
  plan: [[0, 0.66], [0.12, 0.76], [0.6, 0.86], [1.2, 0.88], [3.4, 0.88], [4.2, 0.84], [4.45, 0.76], [4.55, 0.68]],
  draw: ({ side: s, rear: r, front: f }, k) => {
    wheelsAndSills(s, k);
    s.fill([[1.52, 0.96], [2.06, 1.35], [2.42, 1.4], [2.58, 1.4], [2.58, 0.965]], 'glass', '#0a0c0e', '#000', 0.03);
    s.fill([[2.66, 0.965], [2.66, 1.4], [2.95, 1.39], [3.3, 1.31], [3.66, 1.0]], 'glass', '#0a0c0e', '#000', 0.03);
    s.line([[1.45, 0.94], [3.72, 0.985]], 0.018, '#6b6d70');
    s.line([[1.42, 0.92], [1.36, 0.6], [1.44, 0.3], [2.6, 0.27], [2.62, 1.4]], 0.009, SEAM); s.line([[2.62, 0.27], [3.18, 0.3], [3.3, 0.62], [3.7, 0.97]], 0.009, SEAM);
    s.box(2.28, 0.82, 0.18, 0.026, 'plain', '#7d7f82', '#000', 0.01); s.box(3.32, 0.84, 0.18, 0.026, 'plain', '#7d7f82', '#000', 0.01);
    s.fill([[0.02, 0.62], [0.42, 0.73], [0.5, 0.8], [0.2, 0.76], [0.02, 0.7]], 'lamp', HEAD, '#8a8372'); s.fill([[4.2, 0.78], [4.6, 0.76], [4.6, 0.93], [4.28, 0.93]], 'tail', RED, REDGLOW, 0.02);
    s.line([[0.1, 0.36], [0.5, 0.36]], 0.01, SEAM); s.box(1.42, 0.98, 0.2, 0.12, 'plain', '#1a1b1c', '#000', 0.04);
    r.fill([[-0.56, 1.06], [-0.47, 1.36], [0.47, 1.36], [0.56, 1.06]], 'glass', '#08090b', '#000', 0.05);
    r.both(0.42, 0.75, 0.46, 0.18, 'tail', RED, REDGLOW, 0.03); r.both(0.45, 0.76, 0.13, 0.06, 'plain', '#b9b6ae', '#141210', 0.01);
    r.line([[-0.62, 0.58], [-0.6, 1.0], [0.6, 1.0], [0.62, 0.58], [-0.62, 0.58]], 0.009, SEAM); r.plate(0.66); r.box(-0.2, 0.86, 0.4, 0.03, 'plain', '#8b8d90');
    r.box(-0.9, 0, 1.8, 0.3, 'plain', TRIM); r.both(0.55, 0.36, 0.2, 0.05, 'plain', '#4c0a08', '#000', 0.01); r.disc(0.52, 0.24, 0.035, 'plain', '#050505'); r.line([[-0.85, 0.52], [0.85, 0.52]], 0.007, SEAM);
    f.fill([[-0.66, 0.97], [-0.55, 1.39], [0.55, 1.39], [0.66, 0.97]], 'glass', '#090b0d', '#000', 0.04);
    f.both(0.42, 0.62, 0.42, 0.14, 'lamp', HEAD, HEADGLOW, 0.04); f.box(-0.4, 0.56, 0.8, 0.17, 'plain', '#0c0d0e', '#000', 0.03); for (let i = 0; i < 4; i++) f.box(-0.38, 0.58 + i * 0.04, 0.76, 0.008, 'plain', '#707376');
    f.box(-0.55, 0.24, 1.1, 0.16, 'plain', '#090909', '#000', 0.04); f.plate(0.36); f.box(-0.9, 0, 1.8, 0.2, 'plain', TRIM);
  },
};
const hatch: Kind = {
  name: 'hatch', long: 4.0, wide: 1.7, high: 1.53, roof: 0.62, under: 0.19, wheels: [0.76, 3.28], r: 0.305, paints: COMMON,
  top: [[0, 0.62], [0.08, 0.76], [0.45, 0.92], [0.95, 1.04], [1.7, 1.48], [2.1, 1.53], [3.2, 1.49], [3.6, 1.42], [3.85, 1.12], [3.95, 1.0], [4.0, 0.8]],
  belt: [[0, 0.6], [0.45, 0.86], [0.95, 0.94], [3.4, 1.05], [4.0, 0.98]],
  plan: [[0, 0.62], [0.1, 0.73], [0.5, 0.83], [1, 0.85], [3.3, 0.85], [3.8, 0.79], [4.0, 0.7]],
  draw: ({ side: s, rear: r, front: f }, k) => {
    wheelsAndSills(s, k);
    s.fill([[1.22, 1.03], [1.74, 1.41], [2.2, 1.46], [2.24, 1.46], [2.24, 1.03]], 'glass', '#0a0c0e', '#000', 0.03);
    s.fill([[2.32, 1.03], [2.32, 1.46], [3.0, 1.43], [3.18, 1.09]], 'glass', '#0a0c0e', '#000', 0.03); s.fill([[3.27, 1.1], [3.1, 1.42], [3.32, 1.38], [3.45, 1.14]], 'glass', '#0a0c0e', '#000', 0.02);
    s.line([[1.15, 0.98], [1.1, 0.6], [1.2, 0.29], [2.26, 0.27], [2.28, 1.46]], 0.009, SEAM); s.line([[2.28, 0.27], [2.85, 0.3], [3.0, 0.66], [3.22, 1.05]], 0.009, SEAM);
    s.box(1.95, 0.86, 0.17, 0.026, 'plain', '#33363a', '#000', 0.01); s.box(2.98, 0.9, 0.16, 0.026, 'plain', '#33363a', '#000', 0.01);
    s.fill([[0.02, 0.62], [0.4, 0.78], [0.55, 0.9], [0.2, 0.84], [0.02, 0.74]], 'lamp', HEAD, '#8a8372'); s.fill([[3.72, 0.9], [4.05, 0.86], [4.0, 1.12], [3.82, 1.16]], 'tail', RED, REDGLOW, 0.02); s.box(1.12, 1.03, 0.19, 0.13, 'plain', '#1a1b1c', '#000', 0.04);
    r.fill([[-0.6, 1.1], [-0.53, 1.38], [0.53, 1.38], [0.6, 1.1]], 'glass', '#08090b', '#000', 0.05); r.box(-0.16, 1.41, 0.32, 0.025, 'tail', RED, '#100');
    r.both(0.5, 0.86, 0.28, 0.27, 'tail', RED, REDGLOW, 0.05); r.both(0.54, 0.87, 0.16, 0.06, 'plain', '#b9b6ae', '#141210', 0.01);
    r.line([[-0.55, 0.52], [-0.62, 1.05], [-0.56, 1.42], [0.56, 1.42], [0.62, 1.05], [0.55, 0.52], [-0.55, 0.52]], 0.009, SEAM); r.plate(0.66);
    r.box(-0.86, 0, 1.72, 0.32, 'plain', TRIM); r.both(0.55, 0.38, 0.14, 0.05, 'plain', '#4c0a08'); r.line([[-0.1, 1.12], [0.42, 1.14]], 0.012, '#000');
    f.fill([[-0.66, 1.05], [-0.56, 1.46], [0.56, 1.46], [0.66, 1.05]], 'glass', '#090b0d', '#000', 0.04); f.both(0.4, 0.66, 0.36, 0.17, 'lamp', HEAD, HEADGLOW, 0.05);
    f.box(-0.38, 0.66, 0.76, 0.07, 'plain', '#0c0d0e', '#000', 0.02); f.box(-0.6, 0.26, 1.2, 0.2, 'plain', '#090909', '#000', 0.05); f.plate(0.42); f.box(-0.9, 0, 1.8, 0.2, 'plain', TRIM);
  },
};
const minivan: Kind = {
  name: 'minivan', long: 4.7, wide: 1.74, high: 1.86, roof: 0.71, under: 0.19, wheels: [0.86, 3.75], r: 0.32, paints: COMMON,
  top: [[0, 0.76], [0.06, 0.92], [0.4, 1.06], [0.85, 1.16], [1.6, 1.76], [2.0, 1.85], [3.8, 1.86], [4.45, 1.82], [4.62, 1.4], [4.68, 1.0], [4.7, 0.8]],
  belt: [[0, 0.74], [0.4, 0.98], [0.85, 1.02], [4.4, 1.12], [4.7, 1.0]],
  plan: [[0, 0.7], [0.08, 0.8], [0.4, 0.86], [4.3, 0.87], [4.6, 0.83], [4.7, 0.76]],
  draw: ({ side: s, rear: r, front: f }, k) => {
    wheelsAndSills(s, k);
    s.fill([[1.18, 1.12], [1.66, 1.62], [1.98, 1.7], [2.02, 1.7], [2.02, 1.12]], 'glass', '#0a0c0e', '#000', 0.03); s.box(2.1, 1.12, 1.08, 0.6, 'glass', '#060708', '#000', 0.05); s.fill([[3.27, 1.13], [3.27, 1.72], [4.25, 1.7], [4.42, 1.18]], 'glass', '#060708', '#000', 0.05);
    s.line([[1.05, 1.08], [1.12, 0.3], [2.04, 0.27], [2.06, 1.74]], 0.01, SEAM); s.line([[2.06, 0.27], [3.18, 0.3], [3.22, 1.75]], 0.01, SEAM); s.line([[2.4, 0.98], [4.3, 1.02]], 0.022, 'rgba(0,0,0,.8)');
    s.box(1.76, 0.94, 0.18, 0.03, 'plain', '#7d7f82', '#000', 0.01); s.box(2.14, 0.94, 0.18, 0.03, 'plain', '#7d7f82', '#000', 0.01); s.fill([[0, 0.76], [0.4, 0.84], [0.5, 0.96], [0, 0.92]], 'lamp', HEAD, '#8a8372');
    s.fill([[4.38, 0.8], [4.75, 0.74], [4.75, 0.98], [4.42, 0.98]], 'tail', RED, REDGLOW, 0.02); s.box(1.0, 1.13, 0.17, 0.2, 'plain', '#1a1b1c', '#000', 0.04);
    r.fill([[-0.68, 1.16], [-0.63, 1.7], [0.63, 1.7], [0.68, 1.16]], 'glass', '#07080a', '#000', 0.07); r.box(-0.2, 1.74, 0.4, 0.025, 'tail', RED, '#100');
    r.both(0.46, 0.74, 0.44, 0.24, 'tail', RED, REDGLOW, 0.02); r.both(0.48, 0.76, 0.15, 0.07, 'plain', '#b9b6ae', '#141210', 0.01); r.line([[-0.66, 0.44], [-0.69, 1.72], [0.69, 1.72], [0.66, 0.44], [-0.66, 0.44]], 0.01, SEAM);
    r.box(-0.34, 0.99, 0.68, 0.05, 'plain', '#85888b', '#000', 0.01); r.plate(0.74); r.box(-0.9, 0, 1.8, 0.3, 'plain', TRIM); r.both(0.58, 0.38, 0.16, 0.05, 'plain', '#4c0a08'); r.line([[0.0, 1.2], [0.5, 1.24]], 0.014, '#000');
    f.fill([[-0.7, 1.16], [-0.6, 1.72], [0.6, 1.72], [0.7, 1.16]], 'glass', '#090b0d', '#000', 0.04); f.both(0.46, 0.78, 0.36, 0.14, 'lamp', HEAD, HEADGLOW, 0.03);
    f.box(-0.5, 0.5, 1.0, 0.4, 'plain', '#0d0e0f', '#000', 0.04); for (let i = 0; i < 6; i++) f.box(-0.48, 0.55 + i * 0.055, 0.96, 0.014, 'plain', '#8e9194'); f.box(-0.62, 0.22, 1.24, 0.17, 'plain', '#090909', '#000', 0.04); f.plate(0.4); f.box(-0.9, 0, 1.8, 0.18, 'plain', TRIM);
  },
};
const cargo = (name: string, long: number, wide: number, high: number, cabHigh: number, cab: number, wheels: number[], r: number, floor: number): Kind => ({
  name, long, wide, high, roof: wide / 2 - 0.03, under: r * 0.9, wheels, r, paints: [[0.6, 0.6, 0.58], [0.6, 0.6, 0.58], [0.6, 0.6, 0.58], [0.05, 0.13, 0.3], [0.32, 0.33, 0.33]],
  top: [[0, cabHigh * 0.52], [0.03, cabHigh * 0.56], [0.24, cabHigh * 0.94], [0.45, cabHigh], [cab, cabHigh], [cab + 0.02, cabHigh * 0.9], [cab + 0.12, cabHigh * 0.9], [cab + 0.14, high], [long, high]],
  belt: [[0, cabHigh * 0.5], [cab + 0.12, cabHigh * 0.56], [cab + 0.14, high - 0.06], [long, high - 0.06]],
  plan: [[0, wide / 2 - 0.1], [0.12, wide / 2 - 0.03], [cab, wide / 2 - 0.03], [cab + 0.13, wide / 2 - 0.05], [cab + 0.14, wide / 2], [long, wide / 2]],
  draw: ({ side: s, rear: q, front: f }, k) => {
    // everything below the cargo floor is dark frame
    s.fill([[cab, 0], [k.long, 0], [k.long, floor], [cab, floor]], 'plain', '#0a0a0b'); wheelsAndSills(s, k, 0.06);
    s.fill([[0.2, cabHigh * 0.56], [0.36, cabHigh * 0.88], [cab - 0.2, cabHigh * 0.88], [cab - 0.2, cabHigh * 0.55]], 'glass', '#0a0c0e', '#000', 0.04); s.line([[0.12, cabHigh * 0.52], [0.16, k.under + 0.1], [cab - 0.12, k.under + 0.1], [cab - 0.12, cabHigh * 0.92]], 0.012, SEAM);
    s.box(cab + 0.16, floor, k.long - cab - 0.16, 0.05, 'plain', '#8a8c8e'); s.box(cab + 0.16, high - 0.09, k.long - cab - 0.16, 0.05, 'plain', '#8a8c8e');
    for (let z = cab + 0.6; z < k.long - 0.2; z += 0.6) s.line([[z, floor + 0.05], [z, high - 0.09]], 0.008, 'rgba(0,0,0,.28)');
    for (let z = cab + 0.7; z < k.long; z += 1.3) s.box(z, floor - 0.09, 0.09, 0.05, 'plain', '#c06a10', '#5a2c04', 0.01);
    s.box(cab + 0.5, 0.32, Math.max(0.3, wheels[1] - r - cab - 0.9), 0.16, 'plain', '#55585a');
    const w = k.wide / 2; q.box(-w, 0, 2 * w, floor, 'plain', '#080808'); q.box(-w + 0.02, floor, 2 * w - 0.04, 0.09, 'plain', '#6d7072'); q.line([[0, floor + 0.1], [0, high - 0.06]], 0.016, SEAM);
    for (const x of [-w * 0.55, -w * 0.12, w * 0.12, w * 0.55]) { q.line([[x, floor + 0.05], [x, high - 0.08]], 0.028, '#75787a'); q.box(x - 0.05, floor + 0.45, 0.1, 0.05, 'plain', '#3a3c3e'); }
    for (const y of [0.2, 0.5, 0.82]) q.both(w - 0.09, floor + (high - floor) * y, 0.07, 0.13, 'plain', '#3b3d3f'); q.both(w - 0.5, floor - 0.24, 0.42, 0.13, 'tail', RED, REDGLOW, 0.01); q.both(w - 0.6, floor - 0.24, 0.1, 0.13, 'plain', '#8b5a10', '#1a0c00'); q.plate(floor - 0.44, true);
    q.box(-w + 0.1, 0.42, 2 * w - 0.2, 0.1, 'plain', '#b9b9b4'); for (let x = -w + 0.1; x < w - 0.2; x += 0.3) q.fill([[x, 0.42], [x + 0.15, 0.42], [x + 0.25, 0.52], [x + 0.1, 0.52]], 'plain', '#a31616'); q.both(w - 0.18, high - 0.13, 0.1, 0.035, 'plain', '#501', '#a00c06');
    f.fill([[-w + 0.12, cabHigh * 0.54], [-w + 0.16, cabHigh * 0.9], [w - 0.16, cabHigh * 0.9], [w - 0.12, cabHigh * 0.54]], 'glass', '#090b0d', '#000', 0.05); f.both(w - 0.48, cabHigh * 0.24, 0.34, 0.17, 'lamp', HEAD, HEADGLOW, 0.03); f.box(-w + 0.55, cabHigh * 0.38, 2 * w - 1.1, 0.12, 'plain', '#141516', '#000', 0.02); f.box(-w, 0, 2 * w, cabHigh * 0.2, 'plain', '#1b1c1d'); f.plate(cabHigh * 0.12, true); f.both(w - 0.26, high - 0.12, 0.12, 0.04, 'plain', '#c06a10', '#b05a08');
  },
});
/** Where the bumpers of each kind end, front and rear, metres up: along the drawn seams and never through a number plate. */
export const SEAMS: [front: number, rear: number][] = [[0.56, 0.52], [0.635, 0.52], [0.6, 0.44], [0.48, 0.95], [0.64, 1.18]];
export const KINDS: Kind[] = [sedan, hatch, minivan, cargo('box truck', 6.4, 2.12, 2.9, 2.05, 1.65, [0.85, 4.7], 0.37, 0.95), cargo('truck', 9.2, 2.46, 3.5, 2.75, 2.0, [1.2, 6.6, 7.85], 0.48, 1.18)];

export interface Skin { role: 'body' | 'wheel' | 'glass'; name: string; geometry: THREE.BufferGeometry }

/** Pieces of one car, scaled to 1 x 1 x 1: nose at z = -0.5, wheels on y = 0. */
export function pieces(k: Kind, row: number): Skin[] {
  const L = k.long, fine: number[] = [], out: Skin[] = [];
  const marks = [...k.top, ...k.belt, ...k.plan].map((p) => p[0]);
  for (const z of [...new Set(marks)].sort((a, b) => a - b)) { const was = fine[fine.length - 1] ?? 0, n = Math.ceil((z - was) / 0.22); for (let i = 1; i <= n; i++) fine.push(was + (z - was) * i / n); if (!fine.length) fine.push(z); }
  const M = 25, ring = (z: number): P2[] => {
    const w = along(k.plan, z), top = along(k.top, z), belt = Math.min(along(k.belt, z), top - 0.02), low = k.under + 0.12 * Math.max(0, 1 - Math.min(z, L - z) / 0.4);
    const cabin = Math.min(1, Math.max(0, (top - belt) / 0.42)), wr = w - 0.05 - (w - 0.05 - Math.min(k.roof, w - 0.05)) * cabin, mid = low + (belt - low) * 0.5;
    const half: P2[] = [[0, low], [w * 0.7, low], [w - 0.09, low], [w - 0.03, low + 0.05], [w - 0.008, low + 0.16], [w, mid], [w - 0.006, belt - 0.12], [w - 0.03, belt - 0.02], [w - 0.055, belt], [w - 0.055 + (wr - w + 0.055) * 0.85, belt + (top - belt) * 0.82], [wr - 0.035, top - 0.045 * cabin - 0.006], [wr - 0.13, top - 0.004], [0, top + 0.012 * cabin]];
    return [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y] as P2), half[0]];
  };
  const pos: number[] = [], nor: number[] = [], uv: number[] = [];
  const rows = fine.map((z) => ring(z).map(([x, y]) => new THREE.Vector3(x, y, z - L / 2)));
  // smooth normals over the skin, but not across the window line of trucks
  const N1 = rows.map((r) => r.map(() => new THREE.Vector3()));
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const faces: [number, number][][] = [];
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < M; j++) for (const t of [[[i, j], [i, j + 1], [i + 1, j + 1]], [[i, j], [i + 1, j + 1], [i + 1, j]]] as [number, number][][]) {
    const [p, q, r] = t.map(([u, v]) => rows[u][v]); a.subVectors(q, p); b.subVectors(r, p); c.crossVectors(a, b);
    if (c.lengthSq() < 1e-12) continue; faces.push(t); for (const [u, v] of t) N1[u][v].add(c);
  }
  for (const r of N1) { r[0].add(r[M - 1]); r[M - 1].copy(r[0]); for (const n of r) n.normalize(); }
  const look = (p: THREE.Vector3, n: THREE.Vector3): P2 => {
    const y0 = row * CELL, z = p.z + L / 2, sy = (CELL - 4) / (k.high + 0.06), Y = y0 + CELL - 2 - Math.max(0, p.y) * sy;
    if (Math.abs(n.x) > 0.62 || (Math.abs(n.z) < 0.3 && n.y < 0.72)) return [2 + z * (SIDE - 4) / L, Y];
    if (Math.abs(n.z) >= 0.3) return [SIDE + (n.z > 0 ? 0 : CELL) + CELL / 2 + (n.z > 0 ? p.x : -p.x) * (CELL - 8) / k.wide, Y];
    return [SIDE - 6, y0 + 6]; // roof and hood: bare paint
  };
  const emit = (P: THREE.Vector3[], n: THREE.Vector3[], f: THREE.Vector3): void => P.forEach((p, i) => { pos.push(p.x / k.wide, p.y / k.high, p.z / L); nor.push(n[i].x, n[i].y, n[i].z); const [u, v] = look(p, f); uv.push(u / W, v / H); });
  const windows: [number[], number[], number[]] = [[], [], []], cabEnd = k.name.includes('truck') ? k.top[4][0] : 1e9;
  for (const t of faces) { const P = t.map(([u, v]) => rows[u][v]), f = c.crossVectors(a.subVectors(P[1], P[0]), b.subVectors(P[2], P[0])).normalize().clone(); const n = t.map(([u, v]) => { const m = N1[u][v]; return m.dot(f) > 0.72 ? m : f; });
    // the window band and the sloping front and rear screens are their own piece, so they can crack
    const z = (P[0].z + P[1].z + P[2].z) / 3 + L / 2, y = (P[0].y + P[1].y + P[2].y) / 3, tall = along(k.top, z) - along(k.belt, z), over = y > along(k.belt, z) - 0.01;
    const band = t.every(([, v]) => (v >= 8 && v <= 10) || (v >= 14 && v <= 16));
    if (z < cabEnd && over && tall > 0.12 && (band || Math.abs(f.z) > 0.35)) { const keep = [pos.length, uv.length]; emit(P, n, f); windows[0].push(...pos.splice(keep[0])); windows[1].push(...nor.splice(keep[0])); windows[2].push(...uv.splice(keep[1])); }
    else emit(P, n, f); }
  for (const [i, s] of [[0, -1], [rows.length - 1, 1]]) { const r = rows[i], f = new THREE.Vector3(0, 0, s), mid = new THREE.Vector3(0, (r[0].y + r[12].y) / 2, r[0].z); for (let j = 0; j + 1 < M; j++) emit(s > 0 ? [mid, r[j], r[j + 1]] : [mid, r[j + 1], r[j]], [f, f, f], f); }
  const g = new THREE.BufferGeometry();
  const wrap = (P: number[], n: number[], u: number[]): THREE.BufferGeometry => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return q; };
  void g;
  out.push({ role: 'body', name: 'body', geometry: wrap(pos, nor, uv) }, { role: 'glass', name: 'glass', geometry: wrap(...windows) });
  // wheels: tyre and a drawn rim, from the last cell row corner of the sheet
  for (const z of k.wheels) for (const s of [-1, 1]) {
    const P: number[] = [], n: number[] = [], u: number[] = [], wide = k.r * 0.68, x1 = s * (k.wide / 2 - 0.015), x0 = x1 - s * wide, R = k.r, S = 20;
    const cell = (y: number, zz: number): P2 => [(SIDE + CELL * 1.5 + zz / R * 58) / W, (ROWS * CELL - 66 + y / R * 58) / H];
    const v = (x: number, y: number, zz: number, nn: number[], tex: P2): void => { P.push(x / k.wide, (y + R) / k.high, (zz + z - L / 2) / L); n.push(...nn); u.push(...tex); };
    for (let i = 0; i < S; i++) { const p = i / S * 6.2832, q = (i + 1) / S * 6.2832, A: P2 = [Math.sin(p) * R, Math.cos(p) * R], B: P2 = [Math.sin(q) * R, Math.cos(q) * R], black: P2 = [(SIDE + CELL * 1.5 + 56) / W, (ROWS * CELL - 66) / H];
      const tri = (e: [number, P2, number[], P2][]): void => { for (const o of s > 0 ? e : [e[0], e[2], e[1]]) v(o[0], o[1][0], o[1][1], o[2], o[3]); };
      const na = [0, A[0] / R, A[1] / R], nb = [0, B[0] / R, B[1] / R], face = [s, 0, 0];
      tri([[x1 - s * 0.02, [0, 0], face, cell(0, 0)], [x1, B, face, cell(B[0], B[1])], [x1, A, face, cell(A[0], A[1])]]); tri([[x0, A, na, black], [x1, A, na, black], [x1, B, nb, black]]); tri([[x0, A, na, black], [x1, B, nb, black], [x0, B, nb, black]]); }
    out.push({ role: 'wheel', name: 'wheel', geometry: wrap(P, n, u) });
  }
  return out;
}

export interface Sheet { colour: THREE.Texture; mask: THREE.Texture; glow: THREE.Texture }
export function drawSheet(): Sheet {
  const c = [0, 1, 2].map(() => { const e = document.createElement('canvas'); e.width = W; e.height = H; const g = e.getContext('2d')!; return g; });
  c[0].fillStyle = '#fff'; c[1].fillStyle = '#f00'; c[2].fillStyle = '#000'; for (const g of c) g.fillRect(0, 0, W, H);
  KINDS.forEach((k, row) => {
    const sy = (CELL - 4) / (k.high + 0.06), view = (x0: number, w: number, sx: number, at: number, f: (p: Pen) => void): void => { for (const g of c) { g.save(); g.beginPath(); g.rect(x0, row * CELL, w, CELL); g.clip(); g.translate(at, (row + 1) * CELL - 2); g.scale(sx, -sy); } f(new Pen(c)); for (const g of c) g.restore(); };
    const got: Partial<View> = {}, sx = (CELL - 8) / k.wide;
    for (const [n, x0, w, s, at] of [['side', 0, SIDE, (SIDE - 4) / k.long, 2], ['rear', SIDE, CELL, sx, SIDE + CELL / 2], ['front', SIDE + CELL, CELL, sx, SIDE + CELL * 1.5]] as const)
      view(x0, w, s, at, (p) => { const none = new Pen([0, 1, 2].map(() => { const q = document.createElement('canvas').getContext('2d')!; return q; })); got.side = got.rear = got.front = none; got[n] = p; k.draw(got as View, k); });
    // keep the roof corner bare
    c[0].fillStyle = '#fff'; c[1].fillStyle = '#f00'; c[2].fillStyle = '#000'; for (const g of c) g.fillRect(SIDE - 14, row * CELL, 14, 14);
  });
  // rim, low in the last front cell where no truck part is seen
  const x = SIDE + CELL * 1.5, y = H - 66;
  for (const [i, f] of [[1, '#000'], [2, '#000']] as const) { c[i].fillStyle = f; c[i].fillRect(x - 66, y - 66, 132, 132); }
  const g = c[0]; g.fillStyle = RUBBER; g.fillRect(x - 66, y - 66, 132, 132); g.fillStyle = '#6f7274'; g.beginPath(); g.arc(x, y, 39, 0, 7); g.fill(); g.fillStyle = '#0c0c0d';
  for (let i = 0; i < 7; i++) { g.save(); g.translate(x, y); g.rotate(i / 7 * 6.2832); g.beginPath(); g.ellipse(0, -23, 6.5, 11, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#8b8e90'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill();
  const tex = (i: number, srgb: boolean): THREE.Texture => { const t = new THREE.CanvasTexture(c[i].canvas); t.flipY = false; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { colour: tex(0, true), mask: tex(1, false), glow: tex(2, true) };
}
export const whole = (p: Skin[]): THREE.BufferGeometry => mergeGeometries(p.map((s) => s.geometry))!;

/** ride: metres along, across, heading of the car on the map, brake 0 to 1. spot: its place in the world and which turn signal is lit (-1 left, 1 right, 2 both), tint its paint. */
/** What sits behind the panels: a closed dark shell a hand's width inside the skin, up to the window line, with seats and window posts. */
export function core(k: Kind, seats = true): THREE.BufferGeometry {
  const L = k.long, P: number[] = [], zs: number[] = [], cab = (z: number): boolean => along(k.top, z) - along(k.belt, z) > 0.12, truck = k.name.includes('truck');
  const quad = (a: number[], b: number[], c: number[], d: number[]): void => { P.push(...a, ...b, ...c, ...a, ...c, ...d); };
  for (let z = 0.09; z < L - 0.09; z += 0.2) zs.push(z); zs.push(L - 0.09);
  const ring = (z: number): number[][] => { const w = along(k.plan, z) - 0.075, y0 = k.under + 0.12, y1 = Math.max(y0 + 0.1, (cab(z) ? along(k.belt, z) : along(k.top, z)) - 0.08); return [[-w, y0, z], [-w, y1 - 0.06, z], [-w + 0.07, y1, z], [w - 0.07, y1, z], [w, y1 - 0.06, z], [w, y0, z]]; };
  const rows = zs.map(ring);
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < 6; j++) quad(rows[i][j], rows[i][(j + 1) % 6], rows[i + 1][(j + 1) % 6], rows[i + 1][j]);
  for (const r of [rows[0], rows[rows.length - 1]]) { quad(r[0], r[1], r[4], r[5]); quad(r[1], r[2], r[3], r[4]); }
  const block = (x: number, y: number, z: number, w: number, h: number, l: number, lean = 0): void => {
    const c = (i: number, j: number, m: number): number[] => [x + i * w / 2, y + j * h, z + m * l / 2 + j * lean];
    quad(c(-1, 0, -1), c(-1, 1, -1), c(1, 1, -1), c(1, 0, -1)); quad(c(-1, 0, 1), c(1, 0, 1), c(1, 1, 1), c(-1, 1, 1)); quad(c(-1, 0, -1), c(-1, 0, 1), c(-1, 1, 1), c(-1, 1, -1)); quad(c(1, 0, -1), c(1, 1, -1), c(1, 1, 1), c(1, 0, 1)); quad(c(-1, 1, -1), c(-1, 1, 1), c(1, 1, 1), c(1, 1, -1));
  };
  // the cabin: first and last place where there is a window, and where the roof is up
  const all = Array.from({ length: Math.floor(L * 50) }, (_, i) => i / 50), win = all.filter((z) => cab(z) && (!truck || z < k.top[4][0])), tall = Math.max(...win.map((z) => along(k.top, z) - along(k.belt, z))), roof = win.filter((z) => along(k.top, z) - along(k.belt, z) > tall * 0.82);
  if (seats && win.length && roof.length) {
    const a = win[0], b = win[win.length - 1], c = roof[0], d = roof[roof.length - 1], mid = (c + d) / 2, at = (t: number): number => along(k.belt, t) - 0.09;
    for (const s of [-1, 1]) {
      for (const [z0, z1] of [[a, c], [mid, mid], [b, d]]) { // window posts lean with the glass
        const x0 = s * (along(k.plan, z0) - 0.1), x1 = s * (Math.min(k.roof, along(k.plan, z1)) - 0.06), y0 = at(z0), y1 = along(k.top, z1) - 0.03, w = 0.035;
        for (const [ux, uz] of [[w, w], [w, -w]]) quad([x0 - ux, y0, z0 - uz], [x1 - ux, y1, z1 - uz], [x1 + ux, y1, z1 + uz], [x0 + ux, y0, z0 + uz]);
      }
      const seat = Math.min(c + 0.75, b - 0.4); block(s * 0.36, at(seat) - 0.02, seat, 0.46, tall * 0.62, 0.14, 0.09); block(s * 0.36, at(seat) + tall * 0.64, seat + 0.1, 0.24, 0.13, 0.09);
    }
    if (d - c > 1) block(0, at(d - 0.25), d - 0.15, k.wide * 0.68, tall * 0.5, 0.14, 0.08);
  }
  for (let i = 0; i < P.length; i += 3) P[i + 2] -= L / 2;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  return g;
}
let dark: THREE.MeshBasicNodeMaterial | null = null;
export function coreLook(): THREE.MeshBasicNodeMaterial {
  if (!dark) { dark = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); dark.colorNode = hazed(vec3(0.012, 0.0115, 0.011).mul(normalWorld.y.abs().mul(0.9).add(0.5))) as N; }
  return dark;
}

export interface Ride { ride: N; spot: N; /** paint */ tint: N; /** width of a car that is not scaled to 1 */ wide?: number; /** has a separate amber glass, so the red part stays red */ amber?: boolean }
export const instancedRide = (n: number): Ride & { data: THREE.InstancedBufferAttribute[] } => { const data = [4, 4, 4].map((s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); return a; }); return { ride: instancedBufferAttribute(data[0]), spot: instancedBufferAttribute(data[1]), tint: instancedBufferAttribute(data[2]), data }; };
export const singleRide = (): Ride & { values: [THREE.Vector4, THREE.Vector4, THREE.Vector4] } => { const v: [THREE.Vector4, THREE.Vector4, THREE.Vector4] = [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(0.5, 0.5, 0.5, 0)]; return { ride: uniform(v[0]), spot: uniform(v[1]), tint: uniform(v[2]), values: v }; };

export function bodywork(sheet: Sheet, cube: THREE.CubeTexture, r: Ride, both = false, windows: 'whole' | 'cracked' | 'open' = 'whole', model?: Model, dress?: Dress): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: both ? THREE.DoubleSide : THREE.FrontSide });
  const extra: N = model ? attribute('color', 'vec3') : null;
  const code: N = model ? r.tint.w : null, plate: N = model ? code.mod(32) : null, worn: N = model ? code.div(32).floor().mod(32) : null, sign: N = model ? code.div(1024).floor() : null;
  // a taxi wears one of three roof signs: the other two shrink to nothing
  if (model && model.kind.name === 'taxi') m.positionNode = Fn(() => { const p: N = positionLocal, k: N = extra.z; return k.greaterThan(-0.5).and(k.lessThan(2.5)).and(k.sub(sign).abs().greaterThan(0.5)).select(vec3(0, 0.5, 0), p); })();
  m.colorNode = Fn(() => {
    const u: N = attribute('uv', 'vec2'), pic: N = (texture(sheet.colour, u) as N).rgb.toVar(), mask: N = (texture(sheet.mask, u) as N).rgb.toVar(), shine: N = (texture(sheet.glow, u) as N).rgb.toVar(), metal: N = float(0).toVar(), tint: N = r.tint.xyz.toVar();
    if (model && dress) {
      // these sheets keep metal in the third channel; what glows red is a tail lamp
      metal.assign(mask.b); shine.mulAssign(mix(float(0.42), float(1), smoothstep(0.02, 0.08, shine.r).mul(step(shine.g, shine.r.mul(0.35))))); mask.z.assign(smoothstep(0.02, 0.08, shine.r).mul(step(shine.g, shine.r.mul(0.35))));
      const kind: N = (varying(extra.z) as N).toVar(), at2: N = extra.xy, B = uniformArray(model.looks.map((l) => new THREE.Color().fromArray(l.colours[1])), 'color') as N, C = uniformArray(model.looks.map((l) => new THREE.Color().fromArray(l.colours[2])), 'color') as N, li: N = worn.toInt();
      const isPlate: N = step(5.5, kind).mul(step(kind, 6.5)), isGlass: N = step(6.5, kind).mul(step(kind, 7.5)), wheel: N = step(4.5, kind).mul(step(kind, 5.5));
      if (model.kind.name === 'taxi') {
        const which = uniformArray(model.looks.map((l) => new THREE.Vector2(l.pattern, l.firm)), 'vec2').element(li) as N, two: N = smoothstep(0.35, 0.65, (texture(dress.patterns, u) as N).depth(which.x.add(0.5).toInt()).rg), ink: N = (texture(dress.letters, at2) as N).depth(which.y.add(0.5).toInt()).mul(float(1).sub(isPlate)).toVar();
        tint.assign(mix(mix(tint, B.element(li), two.r), C.element(li), two.g)); tint.assign(tint.mul(float(1).sub(ink.a)).add(ink.rgb)); shine.mulAssign(mix(vec3(1), tint, mask.r)); shine.mulAssign(float(1).sub(step(-0.5, kind).mul(step(kind, 2.5)).mul(0.86)));
      } else if (model.kind.name === 'box') { const twoTone = uniformArray(model.looks.map((l) => new THREE.Vector2(l.two ? 1 : 0, 0)), 'vec2').element(li) as N; tint.assign(mix(tint, B.element(li), smoothstep(1.555, 1.565, varying(attribute('position', 'vec3').y).mul(both ? 1 : model.kind.high)).mul(twoTone.x))); }
      const cell: N = vec2(plate.mod(PLATES[0]), plate.div(PLATES[0]).floor()).add(at2.mul(0.97).add(0.015)).div(vec2(...PLATES)), number: N = (texture(dress.plates, cell) as N).rgb;
      pic.assign(mix(mix(pic, number, isPlate), vec3(0.0022, 0.0028, 0.003), isGlass)); mask.assign(mix(mix(mask, vec3(0, 0.25, 0), isPlate), vec3(0, 1, 0), isGlass)); shine.assign(mix(mix(shine, number.mul(0.012), isPlate), vec3(0), isGlass)); metal.mulAssign(float(1).sub(isPlate.max(isGlass))); mask.y.mulAssign(float(1).sub(wheel.mul(0.7)));
    }
    const n0: N = normalize(normalWorld), eye: N = normalize(positionWorld.sub(cameraPosition)), n: N = dot(n0, eye).greaterThan(0).select(n0.negate(), n0);
    const psi: N = r.ride.z, fwd: N = vec3(psi.sin(), 0, psi.cos().negate()), side: N = vec3(psi.cos(), 0, psi.sin()), off: N = positionWorld.sub(r.spot.xyz);
    const at: N = vec3(r.ride.x.add(dot(off, fwd)), r.ride.y.add(dot(off, side)), off.y).toVar(), nr: N = vec3(dot(n, fwd), dot(n, side), n.y).toVar();
    // road film: grey-brown dust low down and on the tail
    const w: N = map4(grime.wear, at.xz.add(r.spot.xz).div(3)), dirt: N = smoothstep(0.75, 0.15, off.y).mul(0.5).add(0.1).mul(w.w.mul(0.7).add(0.4));
    if (windows === 'open') Discard(model ? extra.z.greaterThan(6.5) : mask.g.greaterThan(0.5)); // the frame around it stays
    let base: N = mix(pic, pic.mul(tint), mask.r);
    if (windows === 'cracked') {
      // long cracks that stay whole lines, finer ones only from close by: far away they would turn into white dots
      const p: N = attribute('position', 'vec3'), away: N = positionWorld.sub(cameraPosition).length(), big: N = mx_worley_noise_vec2(p.mul(4.5).add(mx_noise_float(p.mul(9)).mul(0.12))), small: N = mx_worley_noise_vec2(p.mul(17));
      const wide: N = away.mul(0.0035).add(0.02), line: N = smoothstep(wide, 0, big.y.sub(big.x)).mul(smoothstep(45, 12, away).mul(0.6).add(0.15)).max(smoothstep(wide.mul(2), 0, small.y.sub(small.x)).mul(0.22).mul(smoothstep(9, 3, away)));
      base = mix(base, vec3(0.42, 0.47, 0.47), line.add(0.05).mul(mask.g)); mask.y.assign(mask.g.mul(float(1).sub(line.mul(0.6))));
    }
    if (both) {
      // where the metal is folded the paint flakes off in streaks, and a pushed-in lamp is a dead lamp
      const h: N = attribute('hurt', 'float'), p: N = attribute('position', 'vec3'), painted: N = base.toVar();
      If(h.greaterThan(0.02), () => {
        // scratches run up and down where the noses slid over each other; cracks follow the folds
        const line: N = mx_noise_float(p.mul(vec3(190, 7, 24))), patch: N = mx_noise_float(p.mul(3.1)).add(mx_noise_float(p.mul(17)).mul(0.5)), fold: N = float(1).sub(mx_noise_float(p.mul(vec3(4, 7, 5))).abs().mul(26)), s: N = line.mul(0.55).add(patch.mul(0.45)).max(fold.mul(0.4).add(patch.mul(0.4)).sub(0.16)).add(h.min(0.7).mul(0.42)).sub(0.4).mul(smoothstep(0.03, 0.2, h)), bare: N = smoothstep(0.02, 0.12, s).mul(mask.r).mul(0.8);
        painted.assign(mix(painted, mix(vec3(0.1, 0.1, 0.105), vec3(0.24, 0.24, 0.25), smoothstep(0.1, 0.3, s)), bare).mul(float(1).sub(h.mul(0.35))));
        shine.mulAssign(float(1).sub(smoothstep(0.3, 0.75, h.add(mx_noise_float(p.mul(9)).mul(0.2)))));
        mask.mulAssign(float(1).sub(bare.mul(0.8)));
      });
      base = painted;
    }
    // turn signals: the outer end of the car's own lamps goes amber. A lamp that was smashed stays dark
    const px: N = attribute('position', 'vec3').x.div(both ? r.wide! : 1), sig: N = r.spot.w, lens: N = max(r.amber ? float(0) : mask.b, smoothstep(0.03, 0.2, shine.r).mul(r.amber ? float(1).sub(mask.b) : 1)).mul(smoothstep(0.36, 0.38, px.abs())).toVar();
    // trucks have an amber glass of their own
    lens.assign(lens.max(step(0.23, pic.r).mul(step(0.06, pic.g)).mul(step(pic.g, 0.25)).mul(step(pic.b, 0.03)).mul(float(1).sub(mask.r))));
    const amber: N = lens.mul(sig.greaterThan(1.5).or(sig.mul(px).greaterThan(0.01)).select(1, 0)).toVar();
    shine.assign(mix(shine, vec3(1, 0.36, 0.02).mul(0.55), amber)); mask.mulAssign(vec3(1, 1, float(1).sub(amber)));
    base = mix(base, vec3(0.07, 0.062, 0.052), dirt.mul(float(1).sub(mask.g.mul(0.7))));
    const gutter: N = smoothstep(0.02, 0.5, off.y).mul(0.75).add(0.25);
    const light: N = lampLight(at, nr).mul(0.9).add(carLight(at, nr).xyz.mul(0.8)).add(vec3(0.035, 0.03, 0.03).mul(nr.z.mul(0.5).add(0.6)));
    const f: N = float(1).sub(max(dot(n, eye.negate()), 0)).pow(5), gloss: N = max(mask.r, mask.g), ray: N = reflect(eye, n);
    const mirror: N = (cubeTexture(cube, ray) as N).level(mix(float(2.6), float(1.4), mask.g)).rgb.min(6);
    // straight highlight of the nearest lamps, so far cars still catch the light
    const coat: N = f.mul(0.9).add(mix(float(0.045), float(0.07), mask.g)).mul(gloss).mul(gutter).mul(float(1).sub(dirt));
    // parked, engine off: -1. Its lamps only catch what light there is
    const brake: N = r.ride.w, off1: N = step(brake, -0.5), on: N = mix(float(1), brake.mul(5).add(0.75), mask.b).mul(float(1).sub(off1)).add(off1.mul(0.004));
    const face: N = hazed(base.mul(light).mul(gutter).mul(mix(float(1), float(0.25), mask.g)).add(mirror.mul(coat)).add(model ? mirror.mul(pic).mul(metal).mul(gutter).mul(float(1).sub(dirt)).mul(0.55) : vec3(0)).add(shine.mul(on).mul(mix(float(16), float(5), mask.b)).mul(night.mirrored.mul(3).add(1))));
    // the back of a torn or bent panel is bare dark metal, never the paint again
    return both ? mix(vec3(0.011, 0.0105, 0.01), face, float(frontFacing as N)) : face;
  })() as N;
  void vec4;
  return m;
}
