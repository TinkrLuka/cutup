import type { AreaMap, Spot } from '../sim/area.ts';
import { type Pile, type TownLamp } from './areaShape.ts';
import { placer, TIN, type At, type Ground } from './homesShape.ts';
import type { Cell } from './shibuyaSheet.ts';

// The parking area under the ramps, where people show their cars: roads on stilts one above the other, painted bays with their
// blocks, the glass tower, the rest house with its row of drinks machines, and the warehouses around it.

type V = [number, number, number];
const CREAM = [0.5, 0.48, 0.42], STEEL = [0.3, 0.31, 0.32, 0.4], WHITE = [0.62, 0.62, 0.6, -0.3], BLACK = [0.02, 0.021, 0.024, 0.9], SODIUM = [1, 0.66, 0.32], COLD = [0.95, 1, 0.96];

/** Roads on stilts: a steel box under a wide slab, walls and a wire fence along both edges, round legs, lamps. depth: metres to the edge of the ground you can drive on. */
export function stilts(g: Ground, trifle: Pile, ramps: NonNullable<AreaMap['ramps']>, depth: (x: number, y: number) => number): void {
  const { metal, glow, halo, sources } = g; let lampAt = 14, legAt = 9;
  for (const { p, lanes } of ramps) {
    const W = (lanes === 1 ? 7 : lanes * 3.6 + 2.2) / 2, out = p.map((_, i): Spot => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
    // the outline across: how far out, how high above the road, and which way the piece that starts there looks
    const line: [number, number][] = [[W - 0.24, 0], [W - 0.24, 1.05], [W, 1.05], [W, -0.5], [W * 0.62, -0.85], [W * 0.55, -2.5], [-W * 0.55, -2.5], [-W * 0.62, -0.85], [-W, -0.5], [-W, 1.05], [-W + 0.24, 1.05], [-W + 0.24, 0], [W - 0.24, 0]];
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.3) continue; const n = out[i - 1], m = out[i], mid = (a[2] + b[2]) / 2, x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, road = depth(x, y) > -W - 1;
      if (road && mid < 7) continue; // too low to drive under
      metal.at(x, y); for (let k = 1; k < line.length; k++) {
        const [u0, z0] = line[k - 1], [u1, z1] = line[k], l = Math.hypot(u1 - u0, z1 - z0), nu = -(z1 - z0) / l, nz = (u1 - u0) / l, sg = -1, at = (q: V | [number, number, number], o: Spot, u: number, z: number): V => [q[0] + o[0] * u, q[1] + o[1] * u, Math.max(0, q[2] + z)];
        // lit by the lamps of the car park from below: the belly brightest, the side walls by what the road above throws back
        const under = k === 6, belly = k >= 4 && k <= 8, glowing = under ? 0.3 : belly ? 0.36 : k === 3 || k === 9 ? 0.27 : 0.16, c = [...CREAM.map((v) => v * (k === 12 ? 0.25 : 1)), -glowing];
        metal.quad(at(a, n, u0, z0), at(b, m, u0, z0), at(b, m, u1, z1), at(a, n, u1, z1), [n[0] * nu * sg, n[1] * nu * sg, nz * sg], [0, 0, L, l], c);
      }
      if (mid < 7.2) metal.box(x, y, 0, Math.atan2(b[0] - a[0], b[1] - a[1]), W * 1.5, L + 0.8, Math.max(0.2, mid - 0.7), [...CREAM.map((v) => v * 0.8), -0.17]); // the last metres are a dam between walls
      const A = Math.atan2(b[0] - a[0], b[1] - a[1]); for (const k of [-1, 1]) { const u = k * (W - 0.12), X = x + (n[0] + m[0]) / 2 * u, Y = y + (n[1] + m[1]) / 2 * u; trifle.at(X, Y); for (const z of [1.4, 2.05]) trifle.box(X, Y, mid + z, A, 0.04, L + 0.05, 0.04, WHITE); for (let t = 0; t < L; t += 2.4) { const f = t / L, z = a[2] + (b[2] - a[2]) * f; trifle.box(a[0] + (b[0] - a[0]) * f + n[0] * u, a[1] + (b[1] - a[1]) * f + n[1] * u, z + 1.05, A, 0.05, 0.05, 1.05, WHITE); } }
      legAt -= L; if (legAt <= 0) { const wide = lanes === 1 ? 0.95 : 1.3; if (mid > 6 && depth(x, y) < -wide - 1.2) { legAt = 34; metal.pipe([x, y, 0], [x, y, mid - 3.6], wide, 24, [...CREAM.map((v) => v * 0.86), -0.2]); metal.box(x, y, mid - 3.7, A, W * 1.35, 2.1, 1.25, [...CREAM.map((v) => v * 0.9), -0.26], true); sources.push({ x: x + 3, y, h: 6, c: SODIUM, power: 0.4 }); } else legAt = 3; }
      lampAt -= L; if (lampAt <= 0) { lampAt = 38; const X = x + n[0] * (W - 0.1), Y = y + n[1] * (W - 0.1), z = mid + 1; metal.pipe([X, Y, z], [X, Y, z + 7], 0.07, 8, STEEL, 0.05); metal.pipe([X, Y, z + 7], [X - n[0] * 1.6, Y - n[1] * 1.6, z + 7.5], 0.045, 6, STEEL); glow.box(X - n[0] * 1.8, Y - n[1] * 1.8, z + 7.42, A, 0.26, 0.6, 0.05, [...SODIUM, 34], true); halo.push([X - n[0] * 1.8, Y - n[1] * 1.8, z + 7.4, ...SODIUM, 3.2]); }
    }
  }
}

/** Bays: between two cars a pair of white lines that meet in a bow, a block for the rear wheels at the back. */
export function bays(g: Ground, paint: Pile, concrete: Pile, list: number[][], white: number): void {
  const seen = new Set<string>(), once = (x: number, y: number): boolean => { const k = `${Math.round(x / 0.7)},${Math.round(y / 0.7)}`; if (seen.has(k)) return false; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) seen.add(`${Math.round(x / 0.7) + i},${Math.round(y / 0.7) + j}`); return true; };
  for (const [x, y, deg, lorry] of list) {
    const a = deg * Math.PI / 180, P = placer({ x, y, a }), w = lorry ? 1.85 : 1.325, l = lorry ? 6 : 2.5, line = (u0: number, v0: number, u1: number, v1: number): void => { const p = P(u0, v0, 0), q = P(u1, v1, 0); paint.strip([p[0], p[1]], [q[0], q[1]], 0.1, 0.0085, [white]); };
    for (const k of [-1, 1]) { const m = P(k * w, 0, 0); if (!once(m[0], m[1])) continue; const r = 0.19; for (const j of [-1, 1]) line(k * w + j * r, -l, k * w + j * r, l - 0.35); for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI, t1 = (i + 1) / 6 * Math.PI; line(k * w + Math.cos(t) * r, l - 0.37 + Math.sin(t) * r, k * w + Math.cos(t1) * r, l - 0.37 + Math.sin(t1) * r); } }
    line(-w, -l, w, -l); if (!lorry) { const q = P(0, -l + 0.42, 0); concrete.box(q[0], q[1], 0, a, 1.7, 0.16, 0.11, []); }
  } void g;
}

/** Lamps on tall black posts, four heads each. */
export function mast(g: Ground, lamps: TownLamp[], x: number, y: number, a: number): void {
  const { metal, glow, halo } = g, P = placer({ x, y, a }), H = 11.5; metal.box(x, y, 0, a, 0.7, 0.7, 0.6, [0.4, 0.39, 0.37, 0]); metal.pipe([x, y, 0.6], [x, y, H], 0.13, 10, BLACK, 0.09);
  for (const k of [-1, 1]) { const e = P(k * 1.3, 0, H - 0.1); metal.pipe([x, y, H - 0.25], e, 0.05, 6, BLACK); metal.box(e[0], e[1], H - 0.12, a, 0.75, 0.5, 0.14, BLACK, true); glow.box(e[0], e[1], H - 0.16, a, 0.62, 0.38, 0.04, [...COLD, 60], true); halo.push([e[0], e[1], H - 0.15, ...COLD, 3.6]); }
  lamps.push({ x, y, h: H, c: COLD, power: 3.2 });
}

/** The tower of black glass on its splayed foot of brown stone, a lantern of white light on top. */
export function glassTower(g: Ground, x: number, y: number, a: number, high: number): void {
  const { metal, glow, halo, sources } = g, P = placer({ x, y, a }), foot = 7.6, stone = [0.33, 0.235, 0.2, -0.34], dark = [0.35, 0.27, 0.23, -0.2], w = 2.7; metal.at(x, y);
  const turn = (u: number, v: number, k: number): [number, number] => k === 0 ? [u, v] : k === 1 ? [v, -u] : k === 2 ? [-u, -v] : [-v, u];
  for (let k = 0; k < 4; k++) {
    const p = (u: number, v: number, z: number): V => { const [s, t] = turn(u, v, k); return P(s, t, z); }, o = p(0, 1, 0), n: V = [o[0] - x, o[1] - y, 0];
    // four wings of the foot lean against the shaft, a way in with a steel gate between them
    for (const s of [-1, 1]) { const q: V[] = [p(s * foot / 2, foot / 2, 0), p(s * 1.05, foot / 2, 0), p(s * 1.05, w + 0.25, foot), p(s * (w + 0.3), w + 0.25, foot)]; if (s > 0) q.reverse(); metal.quad(q[0], q[1], q[2], q[3], [n[0] * 0.92, n[1] * 0.92, 0.38], [0, 0, 1, 1], stone); const e: V[] = [p(s * 1.05, foot / 2, 0), p(s * 1.05, w, 0), p(s * 1.05, w, foot), p(s * 1.05, w + 0.25, foot)]; metal.quad(e[0], e[1], e[2], e[3], [n[1], -n[0], 0], [0, 0, 1, 1], dark); metal.quad(e[3], e[2], e[1], e[0], [n[1], -n[0], 0], [0, 0, 1, 1], dark); }
    metal.quad(p(1.05, w + 0.06, 0), p(-1.05, w + 0.06, 0), p(-1.05, w + 0.06, foot), p(1.05, w + 0.06, foot), n, [0, 0, 1, 1], [0.05, 0.035, 0.015, 0.4]); for (let i = -5; i <= 5; i++) { const q = p(i * 0.19, w + 0.14, 0); metal.box(q[0], q[1], 0, a, 0.03, 0.03, 3.2, BLACK); }
    // the shaft: dark panes, pale bars
    metal.quad(p(w, w, 0), p(-w, w, 0), p(-w, w, high), p(w, w, high), n, [0, 0, 1, 1], [0.012, 0.017, 0.02, 1]);
    for (let i = 0; i <= 4; i++) { const u = -w + i * w / 2, q = p(u, w + 0.03, 0); metal.box(q[0], q[1], foot, a, 0.09, 0.09, high - foot, STEEL); } const tilt = a + k * Math.PI / 2; for (let z = foot; z < high; z += 1.32) { const q = p(0, w + 0.04, 0); metal.box(q[0], q[1], z, tilt, w * 2, 0.07, 0.07, STEEL); }
    const q = p(0, foot / 2 + 1.1, 0); glow.box(q[0], q[1], 0.05, tilt, 0.5, 0.3, 0.2, [1, 0.78, 0.4, 9]); sources.push({ x: q[0], y: q[1], h: 2.5, c: [1, 0.8, 0.48], power: 0.4 });
  }
  metal.box(x, y, high, a, w * 2 + 0.3, w * 2 + 0.3, 0.3, STEEL, true); glow.box(x, y, high - 2.1, a, w * 2 + 0.06, w * 2 + 0.06, 1.9, [0.92, 1, 0.97, 3.4], true); halo.push([x, y, high - 1, 0.92, 1, 0.97, 13]); sources.push({ x, y, h: high * 0.5, c: COLD, power: 0.8 });
}

export interface House { shop: Pile; /** a photographed front: 0 dark glass, 2 brick */ wall: (a: Spot, b: Spot, y0: number, y1: number, look: number) => void; board: (m: Spot, n: Spot, w: number, y0: number, h: number, c: Cell, o: number, bright: number) => void; name: (room: number) => Cell; plate: Cell; machines: Cell[] }
/** The rest house: brown brick on both sides, glass in the middle, shops below, a roof on white posts before them, outside stairs up to the restaurants. x, y: middle of its front; a: which way that looks */
export function restHouse(g: Ground, h: House, x: number, y: number, a: number, wide: number, deep: number): void {
  const { metal, glow, sources, halo } = g, P = placer({ x, y, a }), W = wide / 2, spot = (p: V): Spot => [p[0], p[1]], F = P(0, 1, 0), n: Spot = [F[0] - x, F[1] - y];
  // across: from, to, height; 0 brick, 1 glass
  for (const [u0, u1, tall, glassy] of [[-W, -W * 0.34, 12.4, 0], [-W * 0.34, W * 0.5, 10.8, 1], [W * 0.5, W, 12.4, 0]] as const) {
    const A = spot(P(u1, 0, 0)), B = spot(P(u0, 0, 0)), C = spot(P(u0, -deep, 0)), D = spot(P(u1, -deep, 0)), l = u1 - u0;
    h.wall(A, B, 4.3, tall, glassy ? 0 : 2); h.wall(B, C, 0, tall, 2); h.wall(C, D, 0, tall, 2); h.wall(D, A, 0, tall, 2);
   
    const m = P((u0 + u1) / 2, -deep / 2, 0); metal.box(m[0], m[1], tall, a, l + 0.5, deep + 0.6, 0.45, [0.5, 0.45, 0.36, -0.3], true); metal.box(m[0], m[1], tall + 0.4, a, l * 0.6, deep * 0.5, 1.6, [0.3, 0.3, 0.3, -0.1]);
  }
  // shops along the ground floor
  const rooms = [0, 3, 5, 14, 2, 4, 1, 0, 9, 3], k = rooms.length, step = wide / k;
  rooms.forEach((room, i) => { const u1 = W - i * step, A = P(u1, 0.02, 0), B = P(u1 - step, 0.02, 0), M = spot(P(u1 - step / 2, 0, 0)), c = h.name(room); h.shop.at(A[0], A[1]).quad(A, B, [B[0], B[1], 3.3], [A[0], A[1], 3.3], [n[0], n[1], 0], [0, 0, step, 3.3], [(i * 0.37) % 1, step, 3.3, room]); metal.box(...([P(u1 - step / 2, 0, 0)[0], P(u1 - step / 2, 0, 0)[1]] as Spot), 3.3, a, step, 0.12, 1, [0.2, 0.13, 0.1, -0.25]); h.board(M, n, Math.min(step - 0.6, 0.62 * c.wide), 3.45, 0.62, c, 0.09, 0.9); const q = P(u1 - step / 2, 2, 0); sources.push({ x: q[0], y: q[1], h: 2.4, c: [1, 0.93, 0.82], power: 0.3 }); });
  // the roof over the pavement
  const r = P(0, 3.4, 0); metal.box(r[0], r[1], 4.5, a, wide + 1, 5.2, 0.22, [0.55, 0.56, 0.56, -0.42], true); for (let u = -W + 1; u <= W; u += (wide - 2) / 12) { const q = P(u, 5.4, 0); metal.pipe([q[0], q[1], 0], [q[0], q[1], 4.5], 0.09, 12, WHITE); const e = P(u + 1.5, 3, 0); glow.box(e[0], e[1], 4.44, a, 1.3, 0.16, 0.04, [1, 0.97, 0.9, 11], true); }
  // name on the roof
  for (const [u, w] of [[-W * 0.02, 17]] as const) { const m = P(u, -0.2, 0); metal.box(m[0], m[1], 11, a, w + 0.3, 0.3, w / 4 + 0.3, BLACK, true); h.board(spot(m), n, w, 11.15, w / 4, h.plate, 0.17, 1); const s = P(u, 8, 0); sources.push({ x: s[0], y: s[1], h: 9, c: [0.75, 0.86, 1], power: 0.7 }); }
  // drinks machines side by side
  for (let i = 0; i < 12; i++) { const q = P(-W * 0.86 + i * 1.09, 0.75, 0); metal.box(q[0], q[1], 0, a, 1.02, 0.72, 1.86, [0.6, 0.6, 0.61, -0.6]); h.board(spot(q), n, 1, 0.03, 1.83, h.machines[i % 2], 0.375, 1); if (i % 3 === 1) { const e = P(-W * 0.86 + i * 1.09, 2.2, 0); sources.push({ x: e[0], y: e[1], h: 1.4, c: [0.86, 0.95, 1], power: 0.22 }); } }
  // stairs from the car park up to the first floor, rails of glass and steel
  const S: At = (u, v, z) => P(W * 0.1 + u, 6.8 + v, z); for (let i = 0; i < 30; i++) { const q = S(i * 0.31, 0, 0); metal.box(q[0], q[1], i * 0.17 - 0.12, a, 0.33, 2.2, 0.16, [0.42, 0.42, 0.42, -0.4], true); } for (const e of [-1, 1]) { const p = S(0, e * 1.12, 0), q = S(9.3, e * 1.12, 5.1); metal.pipe([p[0], p[1], 1], [q[0], q[1], 6.1], 0.045, 8, WHITE); metal.pipe([p[0], p[1], 0.05], [q[0], q[1], 5.1], 0.13, 8, WHITE); for (let i = 0; i <= 9; i++) { const t = S(i * 1.03, e * 1.12, 0); metal.pipe([t[0], t[1], i * 0.566], [t[0], t[1], i * 0.566 + 1], 0.025, 6, WHITE); } }
  const L = S(10.8, -3, 0); metal.box(L[0], L[1], 4.95, a, 3.2, 8, 0.2, [0.5, 0.5, 0.49, -0.4], true); void halo;
}

/** A warehouse: ribbed white metal over a foot of concrete, roller doors with a lamp above each, a gutter all around. */
export function depot(g: Ground, shutter: Pile, p: Spot[], tall: number, seed: number, near: (x: number, y: number) => number): void {
  const { home, metal, glow, sources } = g, tint = [[0.5, 0.52, 0.53], [0.44, 0.47, 0.52], [0.5, 0.47, 0.41], [0.36, 0.42, 0.43]][Math.floor(seed * 4)], blue = seed * 7 % 1 < 0.4 ? [0.05, 0.13, 0.36] : seed * 7 % 1 < 0.6 ? [0.42, 0.08, 0.05] : [0.1, 0.24, 0.2];
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.4) return; const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, n: V = [uy, -ux, 0], A = Math.atan2(ux, uy), at = (t: number, o: number, z: number): V => [a[0] + ux * t + uy * o, a[1] + uy * t - ux * o, z];
    home.at(a[0], a[1]).quad([a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], tall], [a[0], a[1], tall], n, [0, 0, l, tall], [TIN, 0.2 + seed * 0.004, l, tall]); const m = at(l / 2, 0.06, 0); metal.box(m[0], m[1], tall - 1.6, A, 0.14, l + 0.2, 1.5, [...blue, -0.3]); metal.box(m[0], m[1], tall - 0.1, A, 0.4, l + 0.5, 0.3, [...tint, -0.25], true);
    metal.box(m[0], m[1], 0, A, 0.16, l + 0.1, 0.9, [0.3, 0.29, 0.27, -0.16]); if (l < 9 || near(...(at(l / 2, 14, 0).slice(0, 2) as Spot)) < -75) return;
    const k = Math.floor(l / 9); for (let j = 0; j < k; j++) { const t = l * (j + 0.5) / k, q0 = at(t - 2.4, 0.16, 0), q1 = at(t + 2.4, 0.16, 0); shutter.at(q0[0], q0[1]).quad([q0[0], q0[1], 0.05], [q1[0], q1[1], 0.05], [q1[0], q1[1], 4.6], [q0[0], q0[1], 4.6], n, [0, 0, 4.8, 4.6], [(seed + j * 0.31) % 1, 4.8, 4.6, -1]); const e = at(t, 0.75, 0); metal.box(e[0], e[1], 4.9, A, 1.5, 5.6, 0.12, [...tint, -0.3], true); if ((j + i) % 2 === 0) { const s = at(t, 0.35, 0), f = at(t, 3, 0); glow.box(s[0], s[1], 5.5, A, 0.2, 0.5, 0.16, [1, 0.94, 0.8, 16]); sources.push({ x: f[0], y: f[1], h: 5, c: [1, 0.93, 0.8], power: 0.7 }); } }
  });
}
