// A place you can drive around in: many streets instead of one road. It is laid out on flat ground in metres east (x) and north (y).
// One field says for every spot how far it is to the edge of the road. Kerbs, railings, pavements and walls all come from that field,
// so what you see and what you hit is the same line. No three.js in here: the background worker uses it too.

export type Spot = [number, number];
export interface AreaStreet { a: number; b: number; p: Spot[]; /** half the width */ w: number; /** lanes along and against the way it is drawn */ f: number; r: number; big?: 1; n?: string }
export interface AreaHouse { p: Spot[]; h: number; /** starts this high up */ y?: number; /** stands above the street */ over?: 1; /** something special */ k?: string; /** a modelled shop fills its front: which one, corner of the front, way along it */ shop?: { k: number; at: Spot; u: Spot } }
export interface AreaMap {
  name: string; box: [number, number, number, number]; nodes: Spot[]; streets: AreaStreet[];
  gates: { node: number; to: string; name: string }[]; signals: number[]; crossings: [number, number, number, number][]; /** crossings along the way people walk */ walks: Spot[][];
  houses: AreaHouse[]; trees: Spot[]; rails: AreaLine[]; decks: AreaLine[]; water: AreaLine[]; /** outlines of ponds and moats, and of parks and woods */ ponds?: Spot[][]; greens?: Spot[][];
  /** a crossing painted all over: middle and reach */ scramble?: [number, number, number]; /** share of houses with lit signs */ signs?: number; /** how many of the places for trees have one */ green?: number; /** share of the gardens along the lanes with a tree or a tall bush at the wall */ leafy?: number;
  /** how round the corners are, where it is not ROUND: streets closer than twice this grow together */ round?: number;
  /** what kind of place: neon, fine, canal, bay (city), wood (Kyoto), post (post town), castle, suburb, retro (a small town's shopping street among family houses) */ style?: string; /** width of each water line that is open water between walls; the others lie under the streets */ canal?: number[]; /** where the signs are thickest */ busyAt?: Spot; /** metres east where the canal is brightest */ heart?: number;
  /** car parks: ground you can drive all over. islands: what stands in them. bays: middle, way the nose points in degrees, 1 for lorries */ lots?: Spot[][]; /** coin car parks: middle, way the noses point, number of bays, width */ coins?: number[][]; islands?: Spot[][]; bays?: number[][];
  /** roads on stilts above everything: east, north, height of the road */ ramps?: { p: [number, number, number][]; lanes: number }[];
  /** a quarter of old warriors' houses behind earth walls: middle and reach */ quarter?: [number, number, number];
  /** deep winter: heaps of snow along the kerbs, bare trees, falling flakes */ snow?: number; /** rails in the road */ trams?: Spot[][];
  /** open sea: its outline, and the foot of the sea wall with the line the water reaches */ sea?: Spot[]; beach?: [Spot[], Spot[]]; /** a railway on the ground beside the road, and where its station is */ track?: Spot[]; station?: Spot;
  /** the railway crosses its streets on green steel girders; a train stands on them here */ girders?: Spot; /** great landmarks: kind, place, heading in degrees, height or radius, width */ marks?: [string, number, number, number, number, number][];
}
export interface AreaLine { p: Spot[]; layer: number; lanes: number }

/** how round the corners of a junction are, metres */
export const ROUND = 5;
/** how far a way out runs on past its last corner */
export const BEYOND = 70;
const DEEP = 14; // the field is exact this far from the edge

export interface Field { x0: number; y0: number; nx: number; ny: number; v: Float32Array }
export interface Gate { /** last spot inside, and the way out from there (0 north, right positive) */ x: number; y: number; out: number; to: string; name: string; node: number }

const segsOf = (map: AreaMap): number[][] => {
  const l: number[][] = [];
  for (const s of map.streets) for (let i = 1; i < s.p.length; i++) l.push([s.p[i - 1][0], s.p[i - 1][1], s.p[i][0], s.p[i][1], s.w]);
  for (const g of gatesOf(map)) l.push([g.x, g.y, g.x + Math.sin(g.out) * BEYOND, g.y + Math.cos(g.out) * BEYOND, GATE_HALF]);
  return l;
};
/** half the width of a way out: as wide as the road that follows */
export const GATE_HALF = 6.2;

export function gatesOf(map: AreaMap): Gate[] {
  return map.gates.map((g) => {
    const s = map.streets.find((q) => q.a === g.node || q.b === g.node)!, [x, y] = map.nodes[g.node], line = s.a === g.node ? s.p : [...s.p].reverse();
    let i = 1; while (i < line.length - 1 && Math.hypot(line[i][0] - x, line[i][1] - y) < 12) i++;
    return { x, y, out: Math.atan2(x - line[i][0], y - line[i][1]), to: g.to, name: g.name, node: g.node };
  });
}

/** squares of a grid with the short lines that pass near each */
class Near {
  private cells = new Map<number, number[]>(); private size: number;
  constructor(size: number) { this.size = size; }
  private key(i: number, j: number): number { return (i + 4096) * 16384 + j + 4096; }
  add(id: number, x0: number, y0: number, x1: number, y1: number, reach: number): void {
    const q = this.size; for (let i = Math.floor((Math.min(x0, x1) - reach) / q); i <= Math.floor((Math.max(x0, x1) + reach) / q); i++) for (let j = Math.floor((Math.min(y0, y1) - reach) / q); j <= Math.floor((Math.max(y0, y1) + reach) / q); j++) { const k = this.key(i, j), l = this.cells.get(k); if (l) l.push(id); else this.cells.set(k, [id]); }
  }
  at(x: number, y: number): number[] { return this.cells.get(this.key(Math.floor(x / this.size), Math.floor(y / this.size))) ?? NONE; }
}
const NONE: number[] = [];
const toLine = (x: number, y: number, a: number, b: number, c: number, d: number): number => { const dx = c - a, dy = d - b, l = dx * dx + dy * dy || 1e-9, t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / l)); return Math.hypot(x - a - dx * t, y - b - dy * t); };

/** Corner points where the value of a grid crosses a level, as short lines with the higher side on their left. */
export function contour(f: Field, level: number, put: (x0: number, y0: number, x1: number, y1: number) => void): void {
  const { nx, ny, v, x0, y0 } = f;
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const k = j * nx + i, a = v[k] - level, b = v[k + 1] - level, c = v[k + nx + 1] - level, d = v[k + nx] - level, m = (a > 0 ? 1 : 0) | (b > 0 ? 2 : 0) | (c > 0 ? 4 : 0) | (d > 0 ? 8 : 0);
    if (m === 0 || m === 15) continue;
    const X = x0 + i, Y = y0 + j, S: Spot = [X + a / (a - b), Y], E: Spot = [X + 1, Y + b / (b - c)], N: Spot = [X + d / (d - c), Y + 1], W: Spot = [X, Y + a / (a - d)], l = (p: Spot, q: Spot): void => { if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 1e-6) put(p[0], p[1], q[0], q[1]); };
    switch (m) {
      case 1: l(S, W); break; case 2: l(E, S); break; case 3: l(E, W); break; case 4: l(N, E); break; case 5: l(S, E); l(N, W); break; case 6: l(N, S); break; case 7: l(N, W); break;
      case 8: l(W, N); break; case 9: l(S, N); break; case 10: l(E, N); l(W, S); break; case 11: l(E, N); break; case 12: l(W, E); break; case 13: l(S, E); break; case 14: l(W, S); break;
    }
  }
}

/** metres to the rim of a closed outline, above 0 inside */
function within(p: Spot[], x: number, y: number): number {
  let on = false, near = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) on = !on; near = Math.min(near, toLine(x, y, a[0], a[1], b[0], b[1])); }
  return on ? near : -near;
}
/** Metres to the edge of the road for every square metre: above 0 on the road, below 0 beside it. */
export function fieldOf(map: AreaMap): Field {
  const M = BEYOND + 20, x0 = Math.floor(map.box[0]) - M, y0 = Math.floor(map.box[1]) - M, nx = Math.ceil(map.box[2]) + M - x0, ny = Math.ceil(map.box[3]) + M - y0;
  const segs = segsOf(map), near = new Near(8), first: Field = { x0, y0, nx, ny, v: new Float32Array(nx * ny).fill(-DEEP) };
  segs.forEach((s, i) => near.add(i, s[0], s[1], s[2], s[3], s[4] + DEEP));
  const each = (fn: (k: number, x: number, y: number) => void): void => { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) fn(j * nx + i, x0 + i, y0 + j); };
  each((k, x, y) => { let v = -DEEP; for (const i of near.at(x, y)) { const s = segs[i]; v = Math.max(v, s[4] - toLine(x, y, s[0], s[1], s[2], s[3])); } first.v[k] = v; });
  const over = (p: Spot[], more: number, fn: (k: number, d: number) => void): void => { const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); for (let j = Math.max(0, Math.floor(Math.min(...ys) - more - y0)); j < Math.min(ny, Math.max(...ys) + more - y0); j++) for (let i = Math.max(0, Math.floor(Math.min(...xs) - more - x0)); i < Math.min(nx, Math.max(...xs) + more - x0); i++) fn(j * nx + i, within(p, x0 + i, y0 + j)); };
  for (const p of map.lots ?? []) over(p, DEEP, (k, d) => { first.v[k] = Math.max(first.v[k], d); });
  // grow the road by ROUND and shrink it back: only the corners between two streets fill up
  const rim: number[][] = [], by = new Near(4), wide = map.round ?? ROUND, far = wide + 9; contour(first, -wide, (a, b, c, d) => { by.add(rim.length, a, b, c, d, far); rim.push([a, b, c, d]); });
  const out = new Float32Array(nx * ny);
  each((k, x, y) => { const v = first.v[k]; if (v <= -wide) { out[k] = v; return; } let e = far; for (const i of by.at(x, y)) { const s = rim[i]; e = Math.min(e, toLine(x, y, s[0], s[1], s[2], s[3])); } out[k] = e - wide; });
  for (const p of map.islands ?? []) over(p, 9, (k, d) => { out[k] = Math.min(out[k], -d); });
  return { x0, y0, nx, ny, v: out };
}
export const depth = (f: Field, x: number, y: number): number => {
  const u = Math.max(0, Math.min(f.nx - 1.001, x - f.x0)), w = Math.max(0, Math.min(f.ny - 1.001, y - f.y0)), i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, k = j * f.nx + i, { v } = f;
  return (v[k] * (1 - a) + v[k + 1] * a) * (1 - b) + (v[k + f.nx] * (1 - a) + v[k + f.nx + 1] * a) * b;
};

/** Takes the small wobble of the grid out of a line and sets one more corner between every two, so that a bend looks round. */
function soften(l: Spot[]): void {
  const n = l.length - 1, closed = Math.hypot(l[0][0] - l[n][0], l[0][1] - l[n][1]) < 1e-3, at = (p: Spot[], i: number): Spot => closed ? p[((i % n) + n) % n] : p[Math.max(0, Math.min(n, i))];
  // even steps first: the grid leaves long and very short pieces side by side
  let p: Spot[] = l.map((q) => [q[0], q[1]]);
  for (let k = 0; k < 8; k++) { const w = k % 2 ? -0.53 : 0.5; p = p.map((q, i): Spot => { if (!closed && (i === 0 || i === n)) return q; const a = at(p, i - 1), b = at(p, i + 1), la = Math.hypot(q[0] - a[0], q[1] - a[1]) + 1e-3, lb = Math.hypot(b[0] - q[0], b[1] - q[1]) + 1e-3, s = la + lb; return [q[0] + ((a[0] * lb + b[0] * la) / s - q[0]) * w, q[1] + ((a[1] * lb + b[1] * la) / s - q[1]) * w]; }); }
  l.length = 0;
  for (let i = 0; i < n; i++) { const a = at(p, i - 1), b = at(p, i), c = at(p, i + 1), d = at(p, i + 2); l.push(b, [(b[0] + c[0]) * 0.5625 - (a[0] + d[0]) * 0.0625, (b[1] + c[1]) * 0.5625 - (a[1] + d[1]) * 0.0625]); }
  l.push(closed ? l[0] : p[n]);
}
/** The edge of the road as closed lines of few corners, the road on their left. */
export function rimOf(f: Field, fine = 0.05, round = false): Spot[][] {
  const next = new Map<string, Spot[]>(), key = (x: number, y: number): string => `${x.toFixed(3)},${y.toFixed(3)}`, out: Spot[][] = [];
  contour(f, 0, (a, b, c, d) => { const k = key(a, b), l = next.get(k); if (l) l.push([c, d]); else next.set(k, [[c, d]]); });
  for (const [k0, l0] of next) while (l0.length) {
    const loop: Spot[] = [k0.split(',').map(Number) as Spot]; let q: Spot | undefined = l0.pop();
    while (q) { loop.push(q); const k = key(q[0], q[1]); if (k === k0) break; q = next.get(k)?.pop(); }
    if (round && loop.length > 12) soften(loop);
    // leave out corners that lie on a line
    const keep = new Uint8Array(loop.length); keep[0] = keep[loop.length - 1] = 1; const half = loop.length >> 1; keep[half] = 1; const todo = [[0, half], [half, loop.length - 1]];
    while (todo.length) { const [a, b] = todo.pop()!; let far = fine, at = -1; for (let i = a + 1; i < b; i++) { const d = toLine(loop[i][0], loop[i][1], loop[a][0], loop[a][1], loop[b][0], loop[b][1]); if (d > far) { far = d; at = i; } } if (at > 0) { keep[at] = 1; todo.push([a, at], [at, b]); } }
    const l = loop.filter((_, i) => keep[i]); if (l.length > 3) out.push(l);
  }
  return out;
}

// ---- where the others drive

/** One lane of a street, or the way across a junction from one lane to another. */
export interface Lane {
  x: Float64Array; y: Float64Array; /** metres from its start */ at: Float64Array; long: number;
  next: number[]; /** the junction at its end, or the one it crosses */ node: number; turn: boolean;
  /** left -1, straight 0, right 1 */ way: number;
  /** ways across the same junction that cut this one */ meets: number[];
  /** which set of lights holds it at its end, and which of the two directions it belongs to; -1 none */ light: number; phase: number;
  /** how fast people drive here, m/s */ fast: number; big: boolean; /** ends at a way out / starts at one */ leaves: number; enters: number;
  /** the lanes beside it that go the same way */ left: number; right: number;
  /** where cars wait: before the crossing people walk on */ stop: number;
}
export interface Lights { x: number; y: number; nodes: number[]; axis: number; late: number }
export interface Net { lanes: Lane[]; lights: Lights[] }
/** seconds of green, yellow and red for everyone */
export const GREEN = 13, YELLOW = 3, RED = 2.2, ROUNDTRIP = 2 * (GREEN + YELLOW + RED);
/** 0 red, 1 yellow, 2 green */
export function lightAt(l: Lights, phase: number, clock: number): number {
  const t = (((clock + l.late - phase * ROUNDTRIP / 2) % ROUNDTRIP) + ROUNDTRIP) % ROUNDTRIP; return t < GREEN ? 2 : t < GREEN + YELLOW ? 1 : 0;
}
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const line = (pts: Spot[]): Pick<Lane, 'x' | 'y' | 'at' | 'long'> => { const n = pts.length, x = new Float64Array(n), y = new Float64Array(n), at = new Float64Array(n); for (let i = 0; i < n; i++) { x[i] = pts[i][0]; y[i] = pts[i][1]; if (i) at[i] = at[i - 1] + Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]); } return { x, y, at, long: at[n - 1] }; };
export interface LaneSpot { x: number; y: number; psi: number }
/** Place and heading on a lane, the heading turned smoothly from one short piece to the next. */
export function onLane(l: Lane, s: number, out: LaneSpot): LaneSpot {
  const n = l.at.length; let i = 1; while (i < n - 1 && l.at[i] < s) i++;
  const a = l.at[i - 1], b = l.at[i], t = (s - a) / (b - a || 1), h = (k: number): number => Math.atan2(l.x[k] - l.x[k - 1], l.y[k] - l.y[k - 1]), own = h(i);
  out.x = l.x[i - 1] + (l.x[i] - l.x[i - 1]) * t; out.y = l.y[i - 1] + (l.y[i] - l.y[i - 1]) * t;
  const m = Math.min(4, (b - a) / 2), start = s - a, end = b - s; let turn = 0;
  if (start < m && i > 1) turn = wrap(h(i - 1) - own) * 0.5 * (1 - start / m); else if (end < m && i < n - 1) turn = wrap(h(i + 1) - own) * 0.5 * (1 - end / m);
  out.psi = own + turn; return out;
}

export function netOf(map: AreaMap): Net {
  const lanes: Lane[] = [], lights: Lights[] = [], gates = gatesOf(map), deg = map.nodes.map(() => 0); for (const s of map.streets) { deg[s.a]++; deg[s.b]++; }
  // lights close together switch together
  const own = new Map<number, number>();
  for (const n of map.signals) { const [x, y] = map.nodes[n]; let k = lights.findIndex((l) => l.nodes.some((m) => Math.hypot(map.nodes[m][0] - x, map.nodes[m][1] - y) < 26)); if (k < 0) { k = lights.length; lights.push({ x: 0, y: 0, nodes: [], axis: 0, late: (k * 7.3) % ROUNDTRIP }); } lights[k].nodes.push(n); own.set(n, k); }
  for (const l of lights) { l.x = l.nodes.reduce((a, n) => a + map.nodes[n][0], 0) / l.nodes.length; l.y = l.nodes.reduce((a, n) => a + map.nodes[n][1], 0) / l.nodes.length; }
  const heads = (s: AreaStreet, end: number): number => { const p = s.p, n = p.length; return end ? Math.atan2(p[n - 1][0] - p[n - 2][0], p[n - 1][1] - p[n - 2][1]) : Math.atan2(p[0][0] - p[1][0], p[0][1] - p[1][1]); }; // towards the junction
  for (const [k, l] of lights.entries()) { let most = 0; for (const s of map.streets) for (const e of [0, 1]) { const n = e ? s.b : s.a, m = e ? s.a : s.b; if (own.get(n) !== k || own.get(m) === k) continue; if (s.w > most) { most = s.w; l.axis = heads(s, e); } } }
  const arriving = map.nodes.map((): number[] => []), leaving = map.nodes.map((): number[] => []);
  for (const s of map.streets) {
    const all = s.f + s.r, wide = (2 * s.w - 1) / all, whole = s.p.reduce((a, q, i) => i ? a + Math.hypot(q[0] - s.p[i - 1][0], q[1] - s.p[i - 1][1]) : 0, 0);
    // the lane ends before the junction opens
    const cut = (node: number): number => { if (deg[node] < 2 && !gates.some((g) => g.node === node)) return 0; if (deg[node] === 2) return Math.min(3, whole * 0.3); let w = 0; for (const q of map.streets) if (q !== s && (q.a === node || q.b === node)) w = Math.max(w, q.w); return deg[node] < 2 ? 0 : Math.min(w + 4.5, whole * 0.42); };
    for (const back of [false, true]) {
      const n = back ? s.r : s.f, group: number[] = []; if (!n) continue;
      const pts = back ? [...s.p].reverse() : s.p, from = back ? s.b : s.a, to = back ? s.a : s.b;
      for (let i = 0; i < n; i++) {
        const off = -s.w + 0.5 + wide * (i + 0.5); // they keep to the left
        const side: Spot[] = pts.map((q, j) => { const a = pts[Math.max(0, j - 1)], b = pts[Math.min(pts.length - 1, j + 1)]; let h1 = Math.atan2(q[0] - a[0], q[1] - a[1]), h2 = Math.atan2(b[0] - q[0], b[1] - q[1]); if (!j) h1 = h2; if (j === pts.length - 1) h2 = h1; const turn = wrap(h2 - h1) / 2, h = h1 + turn, k = off / Math.max(0.5, Math.cos(turn)); return [q[0] + Math.cos(h) * k, q[1] - Math.sin(h) * k]; });
        const trimmed = trim(side, cut(from), cut(to)); if (trimmed.length < 2) continue;
        const id = lanes.length, light = own.get(to) ?? -1, g = gates.findIndex((q) => q.node === to), e = gates.findIndex((q) => q.node === from), h = heads(s, back ? 0 : 1);
        lanes.push({ ...line(trimmed), next: [], node: to, turn: false, way: 0, meets: [], light: light >= 0 && own.get(from) !== light ? light : -1, phase: light >= 0 && Math.abs(Math.sin(h - lights[light].axis)) > 0.7 ? 1 : 0, fast: s.big ? 14.5 : s.w > 4.5 ? 11.5 : 7.5, big: !!s.big, leaves: g, enters: e, left: -1, right: -1, stop: 0 });
        group.push(id); arriving[to].push(id); leaving[from].push(id);
      }
      group.forEach((id, i) => { if (i) { lanes[id].left = group[i - 1]; lanes[group[i - 1]].right = id; } });
    }
  }
  // ways across every junction
  const end = (l: Lane): number => Math.atan2(l.x[l.x.length - 1] - l.x[l.x.length - 2], l.y[l.y.length - 1] - l.y[l.y.length - 2]), begin = (l: Lane): number => Math.atan2(l.x[1] - l.x[0], l.y[1] - l.y[0]);
  map.nodes.forEach((_, node) => {
    const turns: number[] = [];
    for (const i of arriving[node]) {
      const a = lanes[i], h = end(a); let any = false;
      for (const strict of [true, false]) {
        if (any) break;
        for (const o of leaving[node]) {
          const b = lanes[o], t = wrap(begin(b) - h); if (Math.abs(t) > (strict ? 2.35 : 2.75)) continue;
          const way = t < -0.6 ? -1 : t > 0.6 ? 1 : 0;
          if (strict) { if (way < 0 && (a.left >= 0 || b.left >= 0)) continue; if (way > 0 && (a.right >= 0 || b.right >= 0)) continue; if (!way) { let x = 0, y = 0, q = i; while (lanes[q].left >= 0) { q = lanes[q].left; x++; } q = o; while (lanes[q].left >= 0) { q = lanes[q].left; y++; } if (x !== y && !(b.right < 0 && x > y)) continue; } }
          const n = a.x.length - 1, d = Math.hypot(b.x[0] - a.x[n], b.y[0] - a.y[n]), k = Math.min(d * 0.42 * (1 + Math.abs(t) * 0.12), 16), p1 = [a.x[n] + Math.sin(h) * k, a.y[n] + Math.cos(h) * k], h2 = begin(b), p2 = [b.x[0] - Math.sin(h2) * k, b.y[0] - Math.cos(h2) * k], pts: Spot[] = [], many = Math.max(3, Math.min(14, Math.ceil(d / 1.8)));
          for (let q = 0; q <= many; q++) { const u = q / many, v = 1 - u, c = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u]; pts.push([c[0] * a.x[n] + c[1] * p1[0] + c[2] * p2[0] + c[3] * b.x[0], c[0] * a.y[n] + c[1] * p1[1] + c[2] * p2[1] + c[3] * b.y[0]]); }
          const id = lanes.length; lanes.push({ ...line(pts), next: [o], node, turn: true, way, meets: [], light: -1, phase: 0, fast: way ? 6.2 : Math.min(a.fast, b.fast), big: a.big, leaves: -1, enters: -1, left: -1, right: -1, stop: 0 });
          a.next.push(id); turns.push(id); any = true;
        }
      }
    }
    for (const i of turns) for (const j of turns) if (i < j && lanes[i].next[0] !== undefined) {
      const a = lanes[i], b = lanes[j]; if (a.x[0] === b.x[0] && a.y[0] === b.y[0]) continue; // from the same lane: one after the other anyway
      let hit = false; for (let p = 0; p < a.x.length && !hit; p++) for (let q = 1; q < b.x.length; q++) if (toLine(a.x[p], a.y[p], b.x[q - 1], b.y[q - 1], b.x[q], b.y[q]) < 2.1) { hit = true; break; }
      if (hit) { a.meets.push(j); b.meets.push(i); }
    }
  });
  const p: LaneSpot = { x: 0, y: 0, psi: 0 };
  for (const l of lanes) { l.stop = l.long; if (l.turn || l.light < 0) continue; for (let s = Math.max(3, l.long - 24); s < l.long; s += 0.5) { onLane(l, s, p); if ((map.walks ?? []).some((w) => w.some((q, i) => i > 0 && toLine(p.x, p.y, w[i - 1][0], w[i - 1][1], q[0], q[1]) < 2.4))) { l.stop = Math.max(2.5, s - 1); break; } } }
  // a lane that leads nowhere is no way to go
  for (let again = true; again;) { again = false; for (const l of lanes) { const on = l.next.filter((n) => lanes[n].leaves >= 0 || lanes[n].next.length > 0); if (on.length !== l.next.length) { l.next = on; again = true; } } }
  return { lanes, lights };
}
/** The same line, shorter at both ends. */
function trim(p: Spot[], a: number, b: number): Spot[] {
  const cut = (l: Spot[], by: number): Spot[] => { let left = by; const q = [...l]; while (q.length > 1) { const d = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]); if (d > left + 0.05) { const t = left / d; q[0] = [q[0][0] + (q[1][0] - q[0][0]) * t, q[0][1] + (q[1][1] - q[0][1]) * t]; return q; } left -= d; q.shift(); } return q; };
  return cut(cut(p, a).reverse(), b).reverse();
}
