import type { Pile } from './areaShape.ts';
import { BOARDS, boxOf, canopy, MACHIYA, placer, THATCH, TIN, turned, type At, type Box, type Ground } from './homesShape.ts';
import type { Spot } from '../sim/area.ts';

// The farmhouses of Shirakawa-go: a wooden ground floor under a thatched roof as steep as hands in prayer, three floors of paper
// windows in the gable, and a metre of snow on everything.

type V = [number, number, number];
const wave = (x: number, y: number): number => 0.5 + 0.25 * Math.sin(x * 1.1 + 1.3 * Math.sin(y * 0.7)) + 0.25 * Math.sin(y * 1.7 + 1.1 * Math.sin(x * 0.9 + 2));

/** a soft sheet of snow over a grid of places, smooth from corner to corner */
function sheet(snow: Pile, x: number, y: number, rows: V[][]): void {
  snow.at(x, y); const n = rows.length, m = rows[0].length, ids = rows.map((r, i) => r.map((p, k) => {
    const a = rows[Math.max(0, i - 1)][k], b = rows[Math.min(n - 1, i + 1)][k], c = r[Math.max(0, k - 1)], d = r[Math.min(m - 1, k + 1)], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], q: V = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...q) * (q[2] < 0 ? -1 : 1) || 1;
    return snow.corner(p, [q[0] / l, q[1] / l, q[2] / l], i, p[2] + 2, []); }));
  for (let i = 1; i < n; i++) for (let k = 1; k < m; k++) { snow.tri(ids[i - 1][k - 1], ids[i][k - 1], ids[i][k]); snow.tri(ids[i - 1][k - 1], ids[i][k], ids[i - 1][k]); }
}
/** what has slid off a roof: a long heap beside the wall */
export function drift(snow: Pile, P: At, side: number, from: number, long: number, out: number, high: number): void {
  const n = Math.max(3, Math.round(long / 0.9)), rows: V[][] = []; for (let i = 0; i <= n; i++) { const t = i / n, v = (t - 0.5) * long, end = Math.min(1, Math.sin(t * Math.PI) * 2.6), row: V[] = []; for (const [o, h] of [[0, 0.72], [0.28, 1], [0.55, 0.72], [0.8, 0.3], [1, -0.03]]) { const q = P(side * (from + o * out * (0.75 + 0.35 * end)), v, 0); row.push([q[0], q[1], Math.max(-0.03, h * high * end * (0.6 + 0.65 * wave(q[0], q[1])))]); } rows.push(row); }
  const m = P(side * from, 0, 0); sheet(snow, m[0], m[1], rows);
}

/** true if one was built. near: is this spot beside a street? */
export function gassho(g: Ground, snow: Pile, p: Spot[], seed: number, near: (x: number, y: number) => boolean): boolean {
  let b: Box = boxOf(p); const size = b.w * b.l; if (b.fill < 0.7 || size < 78 || size > 460 || b.l > 26 || b.w < 7) return false;
  // all ridges run along the valley, so that wind and sun reach both slopes
  if (Math.abs(Math.cos(b.a)) < 0.7) b = turned(b); if (b.w > b.l * 1.35) return false; b = { ...b, w: Math.min(b.w, 12.5), l: Math.max(8.5, b.l) };
  const { home, metal, glow, sources, rnd } = g, P = placer(b), W = b.w / 2, L = b.l / 2, eaves = 2.75, out = 0.95, foot = eaves - 0.45, steep = 1.62, top = foot + (W + out) * steep, c = Math.cos(b.a), s = Math.sin(b.a), dir = (u: number, v: number, z: number): V => { const l = Math.hypot(u, v, z) || 1; return [(u * c + v * s) / l, (-u * s + v * c) / l, z / l]; };
  // ground floor
  const ring: [number, number][] = [[-W, -L], [W, -L], [W, L], [-W, L]]; ring.forEach(([u0, v0], i) => { const [u1, v1] = ring[(i + 1) % 4], A = P(u0, v0, 0), B = P(u1, v1, 0), l = Math.hypot(u1 - u0, v1 - v0), n = dir((v1 - v0) / l, -(u1 - u0) / l, 0), mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, open = near(mx + n[0] * 3, my + n[1] * 3) || i % 2 === 0; home.at(A[0], A[1]).quad(A, B, [B[0], B[1], eaves + 0.5], [A[0], A[1], eaves + 0.5], n, [0, 0, l, eaves + 0.5], [open ? MACHIYA : BOARDS, seed, l, eaves + 0.4]);
    if (i % 2 === 0) { canopy(home, [A[0], A[1]], [B[0], B[1]], [n[0], n[1]], eaves + 0.42, 1.35, seed, TIN); const rows: V[][] = []; for (let k = 0; k <= 10; k++) { const t = k / 10, x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t; rows.push([0, 0.35, 0.8, 1.2, 1.42, 1.45].map((o, j): V => [x + n[0] * o, y + n[1] * o, eaves + 0.42 - o * 0.42 + (j > 4 ? -0.04 : [0.12, 0.3, 0.34, 0.3, 0.17][j] * (0.7 + 0.6 * wave(x + o, y)) * Math.min(1, Math.min(t, 1 - t) * 14 + 0.35))])); } sheet(snow, A[0], A[1], rows); sources.push({ x: mx + n[0] * 3.2, y: my + n[1] * 3.2, h: 3, c: [1, 0.7, 0.38], power: 0.26 }); } });
  // the thatch: two thick slopes, cut square at the gables
  const R = L + 0.85, T = 0.62, q = Math.hypot(1, steep), nu = steep / q, nz = 1 / q, run = (W + out) * q; for (const k of [-1, 1]) {
    const n = dir(k * nu, 0, nz), lo = (v: number, d: number): V => P(k * (W + out) - k * nu * d, v, foot - nz * d), hi = (v: number, d: number): V => P(0, v, top - d * q * 0.98); home.at(b.x, b.y);
    const face = (a: V, d: V, e: V, f: V, m: V, uv: [number, number, number, number], cut: number): void => { if (k > 0) home.quad(a, d, e, f, m, uv, [THATCH, seed, cut, run]); else home.quad(d, a, f, e, m, [uv[2], uv[1], uv[0], uv[3]], [THATCH, seed, cut, run]); };
    face(lo(-R, 0), lo(R, 0), hi(R, 0), hi(-R, 0), n, [0, 0, 2 * R, run], 0); face(lo(R, T), lo(-R, T), hi(-R, T), hi(R, T), [-n[0], -n[1], -n[2]], [0, 0, 2 * R, run], 1); face(lo(-R, T), lo(R, T), lo(R, 0), lo(-R, 0), dir(k * nz, 0, -nu), [0, 0, 2 * R, T], 1);
    for (const e of [-1, 1]) { const m = dir(0, e, 0), a = lo(e * R, T), d = lo(e * R, 0), h = hi(e * R, 0), f = hi(e * R, T); if (e * k > 0) home.quad(d, a, f, h, m, [0, 0, T, run], [THATCH, seed, 2, run]); else home.quad(a, d, h, f, m, [T, 0, 0, run], [THATCH, seed, 2, run]); }
    // snow lies thick on the slope; in places it has slid and the straw looks out
    const bare = rnd.range(0.12, 0.3), rows: V[][] = [], n1 = Math.max(10, Math.round(2 * R / 0.7)); for (let i = 0; i <= n1; i++) { const v = -R + 2 * R * i / n1, side = Math.min(1, Math.min(i, n1 - i) * 0.4 + 0.12), from = 0.03 + bare * Math.max(0, wave(v * 0.5 + seed * 40, k * 3) - 0.42) * 2 + 0.018 * wave(v * 3.1, seed * 50); rows.push([0, 0.03, 0.2, 0.45, 0.7, 0.92, 1].map((t, j): V => { const u = from + (1 - from) * t, d = j ? (0.16 + 0.3 * wave(v * 1.3 + seed * 9, u * 7 + k)) * side * (j === 1 ? 0.7 : 1) * (j === 6 ? 0.75 : 1) + 0.02 : 0.01, z = foot + (top - foot) * u, x = (W + out) * (1 - u); return P(k * (x + nu * d * (j === 6 ? 0.25 : 1)), v, z + nz * d + (j === 6 ? 0.2 * side : 0)); })); } if (k < 0) rows.reverse(); sheet(snow, b.x, b.y, rows);
    drift(snow, P, k, W + 0.75, 2 * L + 1.5, 2.1, 1.35);
  }
  // the gables: boards, and paper windows with a lamp behind them on every floor
  for (const e of [-1, 1]) {
    const n = dir(0, e, 0), v = e * (L - 0.05), A = Math.atan2(n[0], n[1]), base = eaves + 0.3, tall = top - T * q - base, half = tall / steep, i = home.at(b.x, b.y).corner(P(-e * -half, v, base), n, 0, 0, [BOARDS, seed, 1, 1]), j = home.corner(P(-e * half, v, base), n, 2 * half, 0, [BOARDS, seed, 1, 1]), m = home.corner(P(0, v, base + tall), n, half, tall, [BOARDS, seed, 1, 1]); home.tri(i, j, m);
    const at = (u: number, o: number, z: number): V => P(u, v + e * o, z); let row = 0; for (let z = base + 0.45; z + 1.5 < base + tall && row < 3; z += 2.35, row++) {
      const room = (base + tall - z - 1.35) / steep - 0.35, count = Math.min(3 - row, Math.floor(room * 2 / 1.5)); if (count < 1) break; const on = rnd.next() < 0.72, w = row === 0 && count > 1 ? 1.35 : 1.05;
      metal.box(...at(0, 0.06, z - 0.32), A, Math.max(1.6, 2 * room + 0.5), 0.14, 0.12, [0.035, 0.024, 0.016, 0]);
      for (let f = 0; f < count; f++) { const u = (f - (count - 1) / 2) * (w + 0.55); metal.box(...at(u, 0.04, z - 0.08), A, w + 0.16, 0.1, 1.38, [0.035, 0.024, 0.016, 0]); glow.box(...at(u, 0.08, z), A, w, 0.05, 1.22, on ? [1, 0.8, 0.52, 0.72 + rnd.next() * 0.4] : [0.42, 0.42, 0.44, 0.09]); for (let t = -1; t < 2; t++) metal.box(...at(u + t * w / 4, 0.115, z), A, 0.035, 0.03, 1.22, [0.05, 0.035, 0.024, 0]); for (const h of [0.3, 0.61, 0.92]) metal.box(...at(u, 0.115, z + h), A, w, 0.03, 0.03, [0.05, 0.035, 0.024, 0]); }
    }
    // lamps on the ground light the boards and the straw from below
    if (near(...(at(0, 9, 0).slice(0, 2) as Spot)) || rnd.next() < 0.5) { const l = at(rnd.range(-2, 2), 4.6, 0); sources.push({ x: l[0], y: l[1], h: 4.6, c: [1, 0.64, 0.3], power: 0.62 }); }
  }
  return true;
}
