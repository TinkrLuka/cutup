import { KAWARA, LITSTONE, type Ground } from './homesShape.ts';
import { Keep } from './keep.ts';

// The black castle of Matsumoto, after photographs and its outline on the map: five roofs over black lacquered boards and bands of white
// plaster, a small keep to the north-west, the room for looking at the moon to the south-east, a foot of field stones in the moat.

type V = [number, number, number];
type Side = 0 | 1 | 2 | 3;
const ALL = [0, 1, 2, 3] as Side[], RED = [0.36, 0.035, 0.018, -0.75];

/** a block of field stones with leaning walls */
function foot({ home }: Ground, x0: number, y0: number, x1: number, y1: number, low: number, high: number, lean: number): void {
  const out: V[] = [[x0 - lean, y0 - lean, low], [x1 + lean, y0 - lean, low], [x1 + lean, y1 + lean, low], [x0 - lean, y1 + lean, low]], top: V[] = [[x0, y0, high], [x1, y0, high], [x1, y1, high], [x0, y1, high]], N: V[] = [[0, -1, 0.3], [1, 0, 0.3], [0, 1, 0.3], [-1, 0, 0.3]];
  home.at((x0 + x1) / 2, (y0 + y1) / 2); for (const i of [0, 1, 2, 3]) { const j = (i + 1) % 4, l = i % 2 ? y1 - y0 : x1 - x0; home.quad(out[i], out[j], top[j], top[i], N[i], [i * 31, low, i * 31 + l, high], [LITSTONE, 0.3, l, high - low]); }
  home.quad(top[0], top[1], top[2], top[3], [0, 0, 1], [0, 0, x1 - x0, y1 - y0], [LITSTONE, 0.3, 9, 9]);
}
/** one floor: black boards below, white plaster above, small windows in the boards */
function floor(K: Keep, w: number, l: number, z: number, h: number, black: number, holes = 3): void {
  K.walls(w, l, z, h); K.boards(w, l, z, black); for (const s of ALL) { const half = s % 2 ? l : w, n = Math.max(1, Math.round(half / 7 * holes)); for (let i = 0; i < n; i++) K.window(s, ((i + 0.5) / n * 2 - 1) * half, (s % 2 ? w : l) + 0.12, z + black * 0.42, 1.25, Math.min(1.05, black * 0.45), 4, true); }
}

export function crowCastle(g: Ground, x: number, y: number, low: number): void {
  const { home, metal, sources, glow } = g, at = (u: number, v: number): [number, number] => [x + u, y + v];
  // (x, y): middle of the great keep. The moat washes the south and west side of the stones
  foot(g, x - 9.9, y - 9.5, x + 9.9, y + 9.8, low, 4.2, 2.5); foot(g, x - 8.9, y + 8, x + 3.4, y + 24.6, low, 3.9, 2.3); foot(g, x + 7, y - 13.4, x + 22.2, y - 1.6, low, 3.5, 2.1);
  // the great keep; its ridge runs from south to north
  const K = new Keep(g, x, y, Math.PI / 2); let z = 4.2;
  floor(K, 9.2, 9.6, z, 3.7, 2.1); K.skirt(9.2, 9.6, 9.1, 9.5, z + 3.7, 1.35, 0.75, 0.45); z += 4.35;
  floor(K, 9.1, 9.5, z, 4.1, 2.5, 4); K.skirt(9.1, 9.5, 7.2, 7.5, z + 4.1, 1.75, 2.2, 0.6); for (const s of [1, 3] as Side[]) K.gable(s, 0, 9.9, 7, z + 4.2, 10.4, 4.3, false, 0); z += 6.15;
  floor(K, 7.2, 7.5, z, 3, 1.7); K.skirt(7.2, 7.5, 5.8, 6, z + 3, 1.65, 1.7, 0.6); for (const s of [0, 2] as Side[]) K.gable(s, 0, 8.2, 5.8, z + 3.1, 7.2, 3.3, false, 0); for (const s of [1, 3] as Side[]) K.gable(s, 0, 7.9, 5.6, z + 3.1, 6.6, 1.7, true, 3); z += 4.55;
  floor(K, 5.8, 6, z, 2.7, 1.4); K.skirt(5.8, 6, 4.9, 5, z + 2.7, 1.55, 1.25, 0.6); z += 3.8;
  floor(K, 4.9, 5, z, 3.5, 2.1); K.crown(4.9, 5, z + 3.5, 1.7, 4.9, 1.05);
  // the small keep at the other end of the covered way
  const [nx, ny] = at(-3, 19.2), S = new Keep(g, nx, ny, 0); z = 3.9; floor(S, 4.9, 4.9, z, 3, 1.8); S.skirt(4.9, 4.9, 4.8, 4.8, z + 3, 1.2, 0.7, 0.4); z += 3.6; floor(S, 4.8, 4.8, z, 3.3, 2); S.skirt(4.8, 4.8, 3.7, 3.7, z + 3.3, 1.4, 1.5, 0.5); z += 4.7; floor(S, 3.7, 3.7, z, 2.9, 1.6, 2); S.crown(3.7, 3.7, z + 2.9, 1.4, 3.7, 0.8);
  const [wx, wy] = at(-3, 12), W = new Keep(g, wx, wy, 0); floor(W, 4.6, 4, 3.9, 3, 1.8, 2); W.skirt(4.6, 4, 4.5, 4, 6.9, 1.2, 0.7, 0.3); floor(W, 4.5, 4, 7.5, 2.6, 1.5, 2); W.skirt(4.5, 4, 0.2, 3.8, 10.1, 1.3, 2.4, 0.3);
  // the tower to the south-east, and the open room beside it with its red gallery
  const [ex, ey] = at(11.8, -7.6), T = new Keep(g, ex, ey, 0); z = 3.5; floor(T, 4.4, 4.5, z, 3.2, 1.9); T.skirt(4.4, 4.5, 4.3, 4.4, z + 3.2, 1.25, 0.7, 0.4); z += 3.8; floor(T, 4.3, 4.4, z, 2.9, 1.7); T.crown(4.3, 4.4, z + 2.9, 1.45, 3.6, 0.8);
  const [mx, my] = at(18.6, -7.9), M = new Keep(g, mx, my, 0); M.walls(3.2, 3.6, 3.5, 1.9); for (const u of [-3.1, 0, 3.1]) for (const v of [-3.5, 0, 3.5]) if (u || v) metal.box(mx + u, my + v, 5.4, 0, 0.2, 0.2, 2.5, [0.06, 0.035, 0.022, -0.5]); glow.box(mx, my, 7.7, 0, 4.4, 5, 0.06, [1, 0.72, 0.42, 1.3], true); metal.box(mx, my, 5.4, 0, 2.2, 2.6, 2.3, [0.2, 0.13, 0.07, -0.7]);
  metal.box(mx, my, 5.3, 0, 8.2, 9, 0.16, RED, true); for (const h of [0.45, 0.95]) { for (const k of [-1, 1]) { metal.box(mx, my + k * 4.4, 5.4 + h, 0, 8.2, 0.09, 0.09, RED, true); metal.box(mx + k * 4, my, 5.4 + h, 0, 0.09, 8.8, 0.09, RED, true); } } for (let t = -4; t <= 4.01; t += 1) for (const k of [-1, 1]) { metal.box(mx + t, my + k * 4.4, 5.4, 0, 0.09, 0.09, 1.08, RED); metal.box(mx + k * 4, my + t * 1.1, 5.4, 0, 0.09, 0.09, 1.08, RED); }
  M.skirt(3.2, 3.6, 0.2, 1.4, 7.95, 1.5, 2.3, 0.4);
  for (const [u, v] of [[-14, -14], [0, -16], [14, -18], [-15, 0], [-15, 14], [22, 0], [12, 16]]) sources.push({ x: x + u, y: y + v, h: 4, c: [1, 0.9, 0.62], power: 0.4 }); void home; void KAWARA;
}

/** A gate with a hall on top between two blocks of stone. The way through runs along the compass heading a. */
export function towerGate(g: Ground, x: number, y: number, a: number, half: number): void {
  const across = Math.abs(Math.cos(a)) > 0.7, put = (u: number, v: number): [number, number] => across ? [x + u, y + v] : [x + v, y + u], K = new Keep(g, x, y, across ? 0 : Math.PI / 2), WOOD = [0.05, 0.034, 0.024, -0.6];
  for (const k of [-1, 1]) { const [p, q] = [put(k * 2.9, -2.7), put(k * (half + 0.2), 2.7)]; foot(g, Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), 0, 3.9, 0.5); for (const v of [-2, 2]) { const o = put(k * 2.45, v); g.metal.box(o[0], o[1], 0, 0, 0.55, 0.55, 3.9, WOOD); } }
  const lid = put(0, 0); g.metal.box(lid[0], lid[1], 3.6, K.heading, 5.9, 5, 0.32, WOOD, true); floor(K, half, 2.9, 3.9, 3.1, 1.8); K.crown(half, 2.9, 7, 1.4, 3.3, 0.7); g.sources.push({ x, y, h: 3, c: [1, 0.78, 0.5], power: 0.35 }); g.glow.box(lid[0], lid[1], 3.4, 0, 0.4, 0.4, 0.2, [1, 0.76, 0.46, 2.4], true);
}

/** The red bridge over the moat, a shallow arch on posts. */
export function redBridge(g: Ground, a: [number, number], b: [number, number], low: number): void {
  const { metal, glow, sources } = g, l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, A = Math.atan2(ux, uy), W = 1.6, n = Math.round(l / 1.6), P = (t: number, o: number, h: number): V => [a[0] + ux * t * l + uy * o, a[1] + uy * t * l - ux * o, 0.35 + 1.5 * Math.sin(Math.PI * t) + h]; metal.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, up: V = [0, 0, 1]; metal.quad(P(t0, W, 0), P(t1, W, 0), P(t1, -W, 0), P(t0, -W, 0), up, [0, 0, 1, 1], [0.16, 0.1, 0.06, -0.4]);
    for (const k of [-W, W]) { metal.pipe(P(t0, k, -0.2), P(t1, k, -0.2), 0.2, 6, RED); for (const h of [0.55, 1.05]) metal.pipe(P(t0, k, h), P(t1, k, h), 0.06, 6, RED); const p = P(t0, k, 0); metal.box(p[0], p[1], p[2], A, 0.13, 0.13, i % 4 ? 1.05 : 1.4, RED); if (i % 4 === 0) { metal.box(p[0], p[1], low - 0.5, A, 0.26, 0.26, p[2] - low + 0.4, RED); metal.box(p[0], p[1], p[2] + 1.4, A, 0.17, 0.17, 0.16, [0.02, 0.05, 0.045, 0.6]); } }
    if (i % 4 === 2) { const p = P(t0, 0, 0); for (const k of [-W, W]) { const q = P(t0, k * 0.93, 0.12); glow.box(q[0], q[1], q[2], A, 0.05, 0.5, 0.05, [1, 0.72, 0.4, 3]); } sources.push({ x: p[0], y: p[1], h: 2, c: [1, 0.6, 0.4], power: 0.25 }); } }
}
