import type { Pile } from './areaShape.ts';
import type { AreaMap, Spot } from '../sim/area.ts';
import { ISLE, placer, SAND, TIN, type Ground } from './homesShape.ts';
import { STATION, type Cell } from './shibuyaSheet.ts';
import type { Rng } from '../sim/rng.ts';

// The coast road at Kamakura: open sea below a sea wall, a beach with waves running up it, and beside the road the single track of
// an old electric railway with its fence, wires, level crossings and a small station where a green train waits.

type V = [number, number, number];
type Name = (at: Spot, n: Spot, w: number, y0: number, c: Cell, o: number, bright: number) => void;
/** metres the water lies below the road, and the sand at the foot of the wall */
const SEA = -3.2, SHORE = -1.7;
/** kinds of ground of area-paint */
const TRAM = 7, BALLAST = 8;
const FENCE = [0.4, 0.44, 0.35, 0.1], DARK = [0.05, 0.052, 0.056, 0.45], STEEL = [0.3, 0.29, 0.28, 0.6], YELLOW = [0.5, 0.34, 0.02, 0.2], BLACK = [0.02, 0.02, 0.022, 0.2], BROWN = [0.11, 0.06, 0.045, 0.1], CONC: number[] = [];

interface Point { x: number; y: number; /** along the line */ ux: number; uy: number; s: number }
/** a line cut into equal steps */
function steps(p: Spot[], by: number): Point[] {
  const out: Point[] = []; let next = 0, run = 0; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) continue; for (; next < l; next += by) out.push({ x: a[0] + (b[0] - a[0]) * next / l, y: a[1] + (b[1] - a[1]) * next / l, ux: (b[0] - a[0]) / l, uy: (b[1] - a[1]) / l, s: run + next }); next -= l; run += l; }
  // the line bends in corners, the rails must not
  return out.map((q, i) => { let x = 0, y = 0, n = 0; for (let k = -4; k <= 4; k++) { const o = out[i + k]; if (o) { x += o.x; y += o.y; n++; } } const m = i < 4 || i > out.length - 5 ? q : { ...q, x: x / n, y: y / n }; return m; }).map((q, i, l) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], w = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { ...q, ux: (b.x - a.x) / w, uy: (b.y - a.y) / w }; });
}

/** Water, beach and sea wall. */
export function shoreline(g: Ground, water: Pile, concrete: Pile, map: AreaMap, ears: (p: Spot[]) => [number, number, number][]): void {
  const { home } = g, sea = map.sea!, [wall, tide] = map.beach!, flat = (p: Spot, far: number, h = SEA): number => water.corner([p[0], p[1], h], [0, 0, 1], p[0], p[1], [far]);
  water.at(0, 0); for (const [i, j, k] of ears(sea)) water.tri(flat(sea[i], 99), flat(sea[j], 99), flat(sea[k], 99));
  // the wall: from below the water up to the hand of someone who leans on it
  sea.forEach((a, i) => { const b = sea[(i + 1) % sea.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 5)); if (l < 0.3) return; for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; if (x < map.box[0] - 170 || x > map.box[2] + 260 || y < map.box[1] - 280) continue; const A = Math.atan2(b[0] - a[0], b[1] - a[1]); concrete.box(x, y, SEA - 0.6, A, 0.38, l / n + 0.12, 0.72 - SEA + 0.6, CONC, true); concrete.box(x, y, 0.72, A, 0.52, l / n + 0.12, 0.1, CONC, true); } });
  // sand from the foot of the wall to a little below the water line, and the strip of water where the waves break
  const W = steps(wall, 6), T = steps(tide, 3), near = (x: number, y: number): Point => T.reduce((m, q) => (q.x - x) ** 2 + (q.y - y) ** 2 < (m.x - x) ** 2 + (m.y - y) ** 2 ? q : m, T[0]);
  let last: V[] = []; for (const q of W) { const e = near(q.x, q.y), dx = e.x - q.x, dy = e.y - q.y, l = Math.max(7, Math.hypot(dx, dy)), nx = q.uy, ny = -q.ux, row: V[] = [0, 0.3, 0.6, 0.85, 1.05, 1.5].map((t) => [q.x + nx * l * t, q.y + ny * l * t, t < 1 ? SHORE + (SEA + 0.12 - SHORE) * t : SEA + 0.12 - (t - 1) * 1.6]); home.at(q.x, q.y); water.at(q.x, q.y);
    if (last.length) for (let k = 1; k < row.length; k++) { home.quad(last[k - 1], last[k], row[k], row[k - 1], [0, 0, 1], [last[k - 1][0], last[k - 1][1], row[k][0], row[k][1]], [SAND, 0, k / 5, 1]); }
    last = row; }
  let before: V[] = []; for (const q of W) { const e = near(q.x, q.y), l = Math.max(7, Math.hypot(e.x - q.x, e.y - q.y)), row: V[] = [-3, 0, 4, 9, 16, 26, 40].map((o) => [q.x + q.uy * (l + o), q.y - q.ux * (l + o), SEA + 0.1]); water.at(q.x, q.y); const ids = row.map((p, k) => water.corner(p, [0, 0, 1], p[0], p[1], [[-3, 0, 4, 9, 16, 26, 40][k] + 3])), old = before.map((p, k) => water.corner(p, [0, 0, 1], p[0], p[1], [[-3, 0, 4, 9, 16, 26, 40][k] + 3])); if (old.length) for (let k = 1; k < ids.length; k++) { water.tri(old[k - 1], old[k], ids[k]); water.tri(old[k - 1], ids[k], ids[k - 1]); } before = row; }
}

/** Enoshima out in the bay: a wooded rock with a lit tower, houses along its foot and a bridge to the shore. */
export function island(g: Ground, x: number, y: number, size: number): void {
  const { home, halo } = g, n = 40, far = Math.hypot(x, y), rx = -y / far, ry = x / far, top = (t: number): number => { const e = Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 4)); return size * e * (0.095 + 0.035 * Math.sin(t * 5.2 + 0.6) + 0.012 * Math.sin(t * 17) + 0.007 * Math.sin(t * 41 + 1) + 0.004 * Math.sin(t * 90)); }, P = (t: number, h: number): V => [x + rx * (t - 0.5) * size, y + ry * (t - 0.5) * size, SEA + h], N: V = [-x / far, -y / far, 0]; home.at(x, y);
  const both = (a: V, b: V, c: V, d: V, uv: [number, number, number, number], k: number[]): void => { home.quad(a, b, c, d, N, uv, k); home.quad(b, a, d, c, N, [uv[2], uv[1], uv[0], uv[3]], k); };
  for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; both(P(a, -1), P(b, -1), P(b, top(b)), P(a, top(a)), [a * 8, 0, b * 8, 1], [ISLE, 0.2, 0, 1]); }
  // the tower with its turning light
  const m = 0.42, h = top(m), w = size * 0.0045, tall = size * 0.105; both(P(m - w / size, h - 2), P(m + w / size, h - 2), P(m + w * 0.8 / size, h + tall), P(m - w * 0.8 / size, h + tall), [0, 0, 1, 1], [ISLE, 0.2, 1, 1]); both(P(m - w * 2.4 / size, h + tall * 0.8), P(m + w * 2.4 / size, h + tall * 0.8), P(m + w * 2.4 / size, h + tall * 0.93), P(m - w * 2.4 / size, h + tall * 0.93), [0, 0, 1, 1], [ISLE, 0.2, 2, 1]);
  const tip = P(m, h + tall); halo.push([tip[0], tip[1], tip[2], 1, 0.95, 0.85, 26]);
  // lamps along the foot and over the long bridge
  const dot = (p: V, r: number, k: number): void => both([p[0] - rx * r, p[1] - ry * r, p[2] - r], [p[0] + rx * r, p[1] + ry * r, p[2] - r], [p[0] + rx * r, p[1] + ry * r, p[2] + r], [p[0] - rx * r, p[1] - ry * r, p[2] + r], [0, 0, 1, 1], [ISLE, 0.2, k, 1]);
  for (let i = 0; i < 44; i++) { const t = 0.05 + 0.9 * ((i * 0.618) % 1), hi = 2 + ((i * 0.37) % 1) ** 2 * top(t) * 0.55; dot(P(t, hi), 0.8, i % 5 ? 3 : 2); }
  for (let i = 0; i < 26; i++) dot([x + rx * size * 0.5 + (i + 1) * 13 * (rx * 0.72 - N[0] * -0.35), y + ry * size * 0.5 + (i + 1) * 13 * (ry * 0.72 + N[1] * 0.35), SEA + 7], 0.62, 3);
}

/** A car of the train, 12.4 m long, standing on its middle. ends: what its two faces are, 1 the head of the train, -1 its tail, 0 joined to the next */
function carriage(g: Ground, x: number, y: number, a: number, ends: [number, number], rnd: Rng): void {
  const { metal, glow } = g, P = placer({ x, y, a }), GREEN = [0.03, 0.15, 0.075, 0.7], CREAM = [0.55, 0.5, 0.36, 0.5], L = 12.4, W = 2.46, B = (u: number, v: number, z: number, w: number, l: number, h: number, c: number[]): void => { const p = P(u, v, 0); metal.box(p[0], p[1], z, a, w, l, h, c, true); }, G = (u: number, v: number, z: number, w: number, l: number, h: number, c: number[]): void => { const p = P(u, v, 0); glow.box(p[0], p[1], z, a, w, l, h, c); };
  B(0, 0, 0.62, 2.1, L - 0.6, 0.42, DARK); for (const v of [-3.9, 3.9]) { B(0, v, 0.28, 1.9, 2.5, 0.4, DARK); for (const o of [-0.85, 0.85]) for (const u of [-0.6, 0.6]) { const p = P(u - 0.05, v + o, 0.55), q = P(u + 0.05, v + o, 0.55); metal.pipe(p, q, 0.4, 14, [0.2, 0.19, 0.18, 0.6]); } }
  B(0, 0, 1.0, W, L, 0.92, GREEN); B(0, 0, 1.88, W + 0.03, L + 0.02, 0.07, [0.6, 0.5, 0.16, 0.6]); B(0, 0, 2.86, W, L, 0.42, CREAM); B(0, 0, 3.28, W - 0.14, L - 0.1, 0.14, [0.2, 0.21, 0.2, 0.3]); B(0, 0, 3.42, W - 0.6, L - 0.5, 0.12, [0.2, 0.21, 0.2, 0.3]);
  for (const v of [-3.4, 0.6, 3.8]) B(0, v, 3.54, 1.3, 1.5, 0.24, [0.3, 0.31, 0.3, 0.3]);
  // light falls out of the windows; pillars and doors stand before it
  G(0, 0, 1.95, W - 0.12, L - 0.5, 0.91, [1, 0.9, 0.72, 0.85]); G(0, 0, 2.78, W - 0.08, L - 0.6, 0.05, [1, 0.97, 0.9, 3]); const doors = [-3.6, 3.6]; for (let v = -L / 2 + 0.12; v < L / 2; v += 1.22) if (!doors.some((d) => Math.abs(d - v) < 0.7)) B(0, v, 1.92, W, 0.16, 0.96, CREAM);
  for (const d of doors) for (const e of [-0.62, 0.62]) { B(0, d + e, 1.0, W + 0.04, 0.12, 1.9, [0.42, 0.42, 0.38, 0.5]); B(0, d + e * 0.5, 1.0, W + 0.02, 0.6, 0.8, CREAM); }
  // passengers and seats, dark against the light
  for (let i = 0; i < 9; i++) { const v = rnd.range(-5.2, 5.2), u = rnd.next() < 0.5 ? -1 : 1; B(u * 1.17, v, 1.9, 0.05, 0.42, 0.34, [0.05, 0.04, 0.045, 0]); B(u * 1.17, v, 2.22, 0.05, 0.2, 0.25, [0.06, 0.045, 0.04, 0]); }
  ends.forEach((k, i) => { const e = i ? 1 : -1, v = e * (L / 2); if (!k) { B(0, v + e * 0.25, 1.1, 1.1, 0.5, 2, BLACK); return; }
    B(0, v + e * 0.08, 1.0, W - 0.2, 0.2, 0.95, GREEN); B(0, v + e * 0.08, 2.86, W - 0.2, 0.2, 0.4, CREAM); for (const u of [-1.05, -0.36, 0.36, 1.05]) B(u, v + e * 0.08, 1.9, 0.14, 0.2, 1, CREAM); for (const u of [-0.7, 0, 0.7]) G(u, v + e * 0.05, 1.95, 0.6, 0.1, 0.9, [0.9, 0.85, 0.7, 0.32]);
    G(0, v + e * 0.17, 2.93, 0.95, 0.05, 0.22, [1, 0.62, 0.15, 1.7]); const lamp = k > 0 ? [1, 0.93, 0.76, 26] : [1, 0.03, 0.02, 9]; for (const u of k > 0 ? [0] : [-0.8, 0.8]) { const p = P(u, v + e * 0.18, k > 0 ? 3.42 : 1.45), q = P(u, v + e * 0.26, k > 0 ? 3.42 : 1.45); glow.pipe(p, q, 0.13, 14, lamp); const f = P(u, v + e * 0.255, k > 0 ? 3.42 : 1.45); glow.box(f[0], f[1], f[2] - 0.09, a, 0.18, 0.02, 0.18, lamp, true); g.halo.push([f[0], f[1], f[2], lamp[0], lamp[1], lamp[2], k > 0 ? 2.6 : 0.8]); }
    B(0, v + e * 0.3, 0.72, 1.9, 0.12, 0.2, DARK); });
  { const z = 3.62, p = (u: number, v: number, h: number): V => P(u, v, h); for (const u of [-0.55, 0.55]) { metal.pipe(p(u, -1.5, z), p(u, -0.75, z + 0.62), 0.025, 5, DARK); metal.pipe(p(u, -0.75, z + 0.62), p(u, -1.5, z + 1.18), 0.025, 5, DARK); } metal.pipe(p(-0.8, -1.5, z + 1.2), p(0.8, -1.5, z + 1.2), 0.035, 6, STEEL); }
  for (const u of [-1, 1]) for (const v of [-3.5, 3.5]) { const q = P(u * 2, v, 0); g.sources.push({ x: q[0], y: q[1], h: 2.4, c: [1, 0.86, 0.62], power: 0.14 }); }
}

/** The railway: where it lies beside the road, over the streets, past its station. */
export function railway(g: Ground, paint: Pile, concrete: Pile, map: AreaMap, name: Name, f: (x: number, y: number) => number, gone: (x: number, y: number) => boolean, rnd: Rng): void {
  const { metal, glow, sources, halo, home } = g, line = steps(map.track!, 2), road = line.map((q) => f(q.x, q.y) > -0.5), off = (q: Point, o: number, z: number): V => [q.x + q.uy * o, q.y - q.ux * o, z], live = (q: Point): boolean => !gone(q.x, q.y);
  // which side the big road is on: there runs the fence, on the other side stand the poles
  const south = line.map((q) => Math.max(...[4, 7, 10].map((o) => f(q.x + q.uy * o, q.y - q.ux * o))) > Math.max(...[4, 7, 10].map((o) => f(q.x - q.uy * o, q.y + q.ux * o))) ? 1 : -1);
  const st = map.station!, stop = line.reduce((m, q, i) => Math.hypot(q.x - st[0], q.y - st[1]) < Math.hypot(line[m].x - st[0], line[m].y - st[1]) ? i : m, 0), half = 14;
  const sway = line.map((_, i) => { let s = 0; for (let k = -6; k <= 6; k++) s += south[Math.max(0, Math.min(line.length - 1, i + k))]; return s >= 0 ? 1 : -1; });
  let pole = 3, held: V | null = null, low: V | null = null; for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i]; if (!live(a) || !live(b)) { held = low = null; continue; } const over = road[i] || road[i - 1], A = Math.atan2(b.x - a.x, b.y - a.y), l = Math.hypot(b.x - a.x, b.y - a.y) + 0.02, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, w = over ? 1.25 : 1.75, h = over ? 0.012 : 0.1;
    paint.at(a.x, a.y).quad(off(a, -w, h), off(a, w, h), off(b, w, h), off(b, -w, h), [0, 0, 1], [-w, a.s, w, b.s], [over ? TRAM : BALLAST]); if (!over) { metal.at(mx, my); for (const o of [-0.534, 0.534]) metal.box(mx + a.uy * o, my - a.ux * o, 0.1, A, 0.068, l, 0.14, [0.28, 0.25, 0.23, 0.9]); }
    // a low fence of concrete posts and two rails towards the road
    const e = sway[i], F = 2.35 * e; if (!over && f(b.x + b.uy * F * 1.3, b.y - b.ux * F * 1.3) < -0.45 && f(b.x + b.uy * e * 9, b.y - b.ux * e * 9) > -6) { const p = off(b, F, 0), q = off(a, F, 0); metal.box(p[0], p[1], 0, A, 0.13, 0.15, 0.98, FENCE); if (!road[i - 1] && !(i > 1 && road[i - 2])) for (const z of [0.42, 0.8]) metal.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z, A, 0.07, l, 0.13, FENCE, true); }
    // poles with an arm over the track, the wire the train takes its power from, and more wires above
    if (--pole <= 0 && !over) { const o = -2.45 * e, p = off(b, o, 0); if (f(p[0], p[1]) < -0.7) { pole = 15; concrete.pipe(p, [p[0], p[1], 9.2], 0.16, 12, CONC, 0.12); const tip = off(b, 0.55 * e, 5.95); metal.pipe([p[0], p[1], 5.95], tip, 0.035, 6, STEEL); metal.pipe([p[0], p[1], 7.1], off(b, -0.6 * e, 6), 0.02, 5, STEEL); metal.pipe(off(b, -0.3 * e, 5.9), off(b, 0, 4.86), 0.018, 5, DARK); for (const z of [8.2, 8.8]) metal.box(p[0], p[1], z, A, 1.5, 0.09, 0.09, DARK);
      const wire = off(b, 0, 4.84), top = off(b, 0, 5.95); if (held && low) { metal.pipe(held, wire, 0.012, 4, BLACK); const m: V = [(low[0] + top[0]) / 2, (low[1] + top[1]) / 2, 5.45]; metal.pipe(low, m, 0.012, 4, BLACK); metal.pipe(m, top, 0.012, 4, BLACK); } held = wire; low = top; } }
  }
  // level crossings: striped posts with a cross, two red lamps and a bar that stands open
  for (let i = 1; i < line.length; i++) { if (!road[i] || road[i - 1]) continue; let j = i; while (j < line.length && road[j]) j++; const m = line[(i + j - 1) >> 1]; if (!live(m) || j - i > 14) { i = j; continue; }
    // the way of the street here: across the line there is road for longest
    let best = 0, vx = m.uy, vy = -m.ux; for (let k = -6; k <= 6; k++) { const t = Math.atan2(m.uy, -m.ux) + k * 0.12, x = Math.sin(t), y = Math.cos(t); let s = 0; for (const o of [-9, -7, -5, 5, 7, 9]) s += Math.min(1.5, f(m.x + x * o, m.y + y * o)); if (s > best) { best = s; vx = x; vy = y; } }
    for (const s of [-1, 1]) { const wx = vy * s, wy = -vx * s; let o = 0; const cx = m.x + vx * s * 3.3, cy = m.y + vy * s * 3.3; while (o < 9 && f(cx + wx * o, cy + wy * o) > -0.55) o += 0.2; if (o >= 9 || gone(cx, cy)) continue; const x = cx + wx * (o + 0.15), y = cy + wy * (o + 0.15), A = Math.atan2(vx * s, vy * s), at = (u: number, v: number, z: number): V => [x + Math.cos(A) * u + Math.sin(A) * v, y - Math.sin(A) * u + Math.cos(A) * v, z]; metal.at(x, y);
      for (let k = 0; k < 8; k++) metal.pipe([x, y, k * 0.42], [x, y, k * 0.42 + 0.42], 0.075, 8, k % 2 ? BLACK : YELLOW); for (const q of [-1, 1]) for (let k = 0; k < 4; k++) { const t0 = -0.62 + k * 0.31, t1 = t0 + 0.31; metal.pipe(at(t0 * 0.9, 0.1, 3.05 + t0 * 0.55 * q), at(t1 * 0.9, 0.1, 3.05 + t1 * 0.55 * q), 0.07, 6, k % 2 ? BLACK : YELLOW); }
      metal.box(x, y, 2.18, A, 1.1, 0.06, 0.34, BLACK, true); for (const u of [-0.36, 0.36]) for (const v of [-0.1, 0.1]) { glow.pipe(at(u, v * 0.4, 2.35), at(u, v, 2.35), 0.13, 12, u < 0 ? [1, 0.035, 0.02, 7] : [0.3, 0.01, 0.01, 0.6]); const q = at(u, v, 2.23); glow.box(q[0], q[1], q[2], A, 0.18, 0.02, 0.24, u < 0 ? [1, 0.05, 0.03, 9] : [0.3, 0.01, 0.01, 0.5], true); } halo.push([...at(-0.36, 0.15, 2.35), 1, 0.05, 0.03, 0.9]);
      // the bar, upright, and the box that lifts it
      const b = at(0.55, 0, 0); metal.box(b[0], b[1], 0, A, 0.34, 0.42, 1.05, [0.5, 0.36, 0.05, 0.1]); for (let k = 0; k < 9; k++) metal.pipe(at(0.55 - k * 0.03, 0, 1.05 + k * 0.5), at(0.55 - (k + 1) * 0.03, 0, 1.55 + k * 0.5), 0.04, 6, k % 2 ? BLACK : YELLOW); } i = j; }
  // ---- the station: one platform against the slope, a roof on brown posts, benches, its name
  const q = line[stop], e = -sway[stop], A = Math.atan2(q.ux, q.uy); for (let i = stop - half; i < stop + half; i++) { const a = line[i], b = line[i + 1]; if (!a || !b) continue; const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, t = Math.atan2(b.x - a.x, b.y - a.y), P = (o: number): V => [mx + a.uy * o * e, my - a.ux * o * e, 0], c = P(2.95), y1 = P(2.02), edge = P(1.72); concrete.box(c[0], c[1], 0, t, 2.7, 2.06, 0.92, CONC); metal.box(y1[0], y1[1], 0.92, t, 0.32, 2.06, 0.012, [0.55, 0.4, 0.03, 0]); metal.box(edge[0], edge[1], 0.92, t, 0.16, 2.06, 0.01, [0.5, 0.5, 0.48, 0]);
    const roofed = Math.abs(i - stop) < 9; if (roofed) { const r = P(3.05); home.box(r[0], r[1], 3.9, t, 3.3, 2.06, 0.1, [TIN, 0.3, 1, 1], true); if (i % 2 === 0) { const s = P(3.9); metal.box(s[0], s[1], 0.92, t, 0.13, 0.13, 3, BROWN); metal.box(r[0], r[1], 3.78, t, 3.1, 0.1, 0.13, BROWN, true); const lamp = P(2.7); glow.box(lamp[0], lamp[1], 3.72, t, 0.12, 1.2, 0.05, [0.94, 1, 0.97, 11], true); sources.push({ x: lamp[0], y: lamp[1], h: 3.6, c: [0.92, 1, 0.96], power: 0.3 }); } const back = P(4.25); home.box(back[0], back[1], 0.92, t, 0.08, 2.06, 2.95, [TIN, 0.7, 1, 1]); if (i % 4 === 1) { const s = P(3.75); metal.box(s[0], s[1], 1.32, t, 0.42, 1.7, 0.06, [0.05, 0.13, 0.22, 0.2]); metal.box(s[0] + a.uy * e * 0.22, s[1] - a.ux * e * 0.22, 1.42, t, 0.05, 1.7, 0.4, [0.05, 0.13, 0.22, 0.2]); } } }
  const n: Spot = [-q.uy * e, q.ux * e], out = (o: number, v: number): Spot => [q.x + q.uy * o * e + q.ux * v, q.y - q.ux * o * e + q.uy * v]; for (const v of [-9, 10]) { name(out(4.1, v), n, 2.6, 2.15, STATION, 0.05, 0.95); } const board = out(1.6, 0); metal.box(board[0], board[1], 4.05, A, 0.1, 4.3, 1.1, BROWN); name(board, n, 4, 4.1, STATION, 0.08, 0.95);
  // the train that waits there, with its light over the crossing
  for (const [k, ends] of [[-1, [-1, 0]], [1, [0, 1]]] as [number, [number, number]][]) { const c = line[Math.max(0, Math.min(line.length - 1, stop + Math.round(k * 3.25)))]; carriage(g, c.x, c.y, Math.atan2(c.ux, c.uy), ends, rnd); }
}
