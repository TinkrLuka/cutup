import { contour, depth, netOf, onLane, rimOf, type AreaHouse, type AreaMap, type Field, type Lane, type Spot } from '../sim/area.ts';
import { Rng } from '../sim/rng.ts';
import { raw, split, type Raw } from './raw.ts';
import { BOARDS, NAMES, SMALL, TALL, VENDING, type Cell } from './shibuyaSheet.ts';

// The shapes of a town, worked out from its street plan: road, kerbs, paint, lights, houses with shops, signs, railways.
// Metres east (x), north (y) and up. Only numbers in here: no materials and no page, so it runs in the background worker.

type V = [number, number, number];
/** height of the kerb stones, and of the ground floor */
const KERB = 0.16, TILE = 150;
const WHITE = [0.5, 0.5, 0.48, 0.5], DARK = [0.05, 0.052, 0.056, 0.45], POLE = [0.2, 0.21, 0.2, 0.4];
/** kinds of ground, as the material reads them from data.x */
export const ROAD = 0, PAINT = 2, YELLOW = 3, STONE = 4;

/** Collects pieces for one material, sorted into squares of the town so that what is out of sight can be left out. */
class Pile {
  private tiles = new Map<string, { pos: number[]; nor: number[]; uv: number[]; place: number[]; lean: number[]; data: number[]; index: number[] }>();
  private t!: { pos: number[]; nor: number[]; uv: number[]; place: number[]; lean: number[]; data: number[]; index: number[] };
  readonly stuff: string; readonly order: number;
  constructor(stuff: string, order: number) { this.stuff = stuff; this.order = order; }
  at(x: number, y: number): this { const k = `${Math.floor(x / TILE)},${Math.floor(y / TILE)}`; let t = this.tiles.get(k); if (!t) this.tiles.set(k, t = { pos: [], nor: [], uv: [], place: [], lean: [], data: [], index: [] }); this.t = t; return this; }
  corner(p: V, n: V, u: number, v: number, d: number[]): number { const { t } = this; t.pos.push(p[0], p[2], -p[1]); t.nor.push(n[0], n[2], -n[1]); t.uv.push(u, v); t.place.push(p[1], p[0], p[2]); t.lean.push(n[1], n[0], n[2]); t.data.push(d[0] ?? 0, d[1] ?? 0, d[2] ?? 0, d[3] ?? 0); return t.pos.length / 3 - 1; }
  /** four corners, anticlockwise as you look at it */
  quad(a: V, b: V, c: V, d: V, n: V, uv: [number, number, number, number], data: number[]): void { const i = this.corner(a, n, uv[0], uv[1], data), j = this.corner(b, n, uv[2], uv[1], data), k = this.corner(c, n, uv[2], uv[3], data), l = this.corner(d, n, uv[0], uv[3], data); this.t.index.push(i, j, k, i, k, l); }
  tri(a: number, b: number, c: number): void { this.t.index.push(a, b, c); }
  /** a flat strip on the ground along a line, w wide */
  strip(p: Spot, q: Spot, w: number, h: number, data: number[]): void { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, nx = dy / l * w / 2, ny = -dx / l * w / 2; this.at(p[0], p[1]).quad([p[0] - nx, p[1] - ny, h], [p[0] + nx, p[1] + ny, h], [q[0] + nx, q[1] + ny, h], [q[0] - nx, q[1] - ny, h], [0, 0, 1], [0, 0, w, l], data); }
  /** a box standing on its middle, turned by a (0 north, right positive): across, along, up */
  box(x: number, y: number, h: number, a: number, wide: number, long: number, high: number, data: number[], under = false): void {
    const c = Math.cos(a), s = Math.sin(a), P = (u: number, v: number, z: number): V => [x + u * c + v * s, y - u * s + v * c, h + z], [w, l] = [wide / 2, long / 2]; this.at(x, y);
    this.quad(P(-w, -l, high), P(w, -l, high), P(w, l, high), P(-w, l, high), [0, 0, 1], [0, 0, 1, 1], data);
    if (under) this.quad(P(-w, l, 0), P(w, l, 0), P(w, -l, 0), P(-w, -l, 0), [0, 0, -1], [0, 0, 1, 1], data);
    this.quad(P(-w, -l, 0), P(w, -l, 0), P(w, -l, high), P(-w, -l, high), [-s, -c, 0], [0, 0, 1, 1], data); this.quad(P(w, l, 0), P(-w, l, 0), P(-w, l, high), P(w, l, high), [s, c, 0], [0, 0, 1, 1], data);
    this.quad(P(w, -l, 0), P(w, l, 0), P(w, l, high), P(w, -l, high), [c, -s, 0], [0, 0, 1, 1], data); this.quad(P(-w, l, 0), P(-w, -l, 0), P(-w, -l, high), P(-w, l, high), [-c, s, 0], [0, 0, 1, 1], data);
  }
  pipe(a: V, b: V, r: number, sides: number, data: number[], r1 = r): void {
    const cross = (p: V, q: V): V => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], unit = (p: V): V => { const l = Math.hypot(...p) || 1; return [p[0] / l, p[1] / l, p[2] / l]; };
    const ax = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), f = unit(cross(ax, Math.abs(ax[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1])), g = cross(ax, f); this.at(a[0], a[1]); let last: number[] = [];
    for (let i = 0; i <= sides; i++) { const t = i / sides * Math.PI * 2, n: V = [f[0] * Math.cos(t) + g[0] * Math.sin(t), f[1] * Math.cos(t) + g[1] * Math.sin(t), f[2] * Math.cos(t) + g[2] * Math.sin(t)]; const now = [this.corner([a[0] + n[0] * r, a[1] + n[1] * r, a[2] + n[2] * r], n, i / sides, 0, data), this.corner([b[0] + n[0] * r1, b[1] + n[1] * r1, b[2] + n[2] * r1], n, i / sides, 1, data)]; if (i) { this.tri(last[0], now[0], now[1]); this.tri(last[0], now[1], last[1]); } last = now; }
  }
  raws(): Raw[] { return [...this.tiles.values()].filter((t) => t.index.length).flatMap((t) => split(raw(this.stuff, this.order, t.index, { position: [t.pos, 3], normal: [t.nor, 3], uv: [t.uv, 2], place: [t.place, 3], lean: [t.lean, 3], data: [t.data, 4] }))); }
}

/** The outside of the houses: walls that know their windows (city.ts reads info: seed, kind, floor height, width). */
class Walls {
  private tiles = new Map<string, { pos: number[]; nor: number[]; uv: number[]; place: number[]; lean: number[]; info: number[]; tint: number[]; index: number[] }>();
  private t!: { pos: number[]; nor: number[]; uv: number[]; place: number[]; lean: number[]; info: number[]; tint: number[]; index: number[] };
  at(x: number, y: number): this { const k = `${Math.floor(x / TILE)},${Math.floor(y / TILE)}`; let t = this.tiles.get(k); if (!t) this.tiles.set(k, t = { pos: [], nor: [], uv: [], place: [], lean: [], info: [], tint: [], index: [] }); this.t = t; return this; }
  corner(p: V, n: V, u: number, v: number, info: number[], tint: number[]): number { const { t } = this; t.pos.push(p[0], p[2], -p[1]); t.nor.push(n[0], n[2], -n[1]); t.uv.push(u, v); t.place.push(p[1], p[0], p[2]); t.lean.push(n[1], n[0], n[2]); t.info.push(...info); t.tint.push(...tint); return t.pos.length / 3 - 1; }
  wall(a: Spot, b: Spot, h0: number, h1: number, info: number[], tint: number[], u0 = 0): void { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: V = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0]; this.at(a[0], a[1]); const i = this.corner([a[0], a[1], h0], n, u0, h0, info, tint), j = this.corner([b[0], b[1], h0], n, u0 + l, h0, info, tint), k = this.corner([b[0], b[1], h1], n, u0 + l, h1, info, tint), m = this.corner([a[0], a[1], h1], n, u0, h1, info, tint); this.t.index.push(i, j, k, i, k, m); }
  flat(p: Spot[], h: number, info: number[], tint: number[], down = false): void { this.at(p[0][0], p[0][1]); const n: V = [0, 0, down ? -1 : 1], id = p.map((q) => this.corner([q[0], q[1], h], n, q[0], q[1], info, tint)); for (const [a, b, c] of ears(p)) if (down) this.t.index.push(id[a], id[c], id[b]); else this.t.index.push(id[a], id[b], id[c]); }
  box(x: number, y: number, h: number, a: number, wide: number, long: number, high: number, info: number[], tint: number[]): void { const c = Math.cos(a), s = Math.sin(a), P = (u: number, v: number): Spot => [x + u * c + v * s, y - u * s + v * c], q = [P(-wide / 2, -long / 2), P(wide / 2, -long / 2), P(wide / 2, long / 2), P(-wide / 2, long / 2)]; for (let i = 0; i < 4; i++) this.wall(q[i], q[(i + 1) % 4], h, h + high, info, tint); this.flat(q, h + high, [info[0], 9, 3, 1], tint); }
  raws(): Raw[] { return [...this.tiles.values()].filter((t) => t.index.length).flatMap((t) => split(raw('street-wall', -4, t.index, { position: [t.pos, 3], normal: [t.nor, 3], uv: [t.uv, 2], place: [t.place, 3], lean: [t.lean, 3], info: [t.info, 4], tint: [t.tint, 3] }))); }
}
/** A flat shape cut into triangles. Corners go anticlockwise. */
export function ears(p: Spot[]): [number, number, number][] {
  const out: [number, number, number][] = [], l = p.map((_, i) => i), side = (a: Spot, b: Spot, c: Spot): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let guard = 0; l.length > 3 && guard < 400; guard++) {
    let cut = false;
    for (let i = 0; i < l.length; i++) { const a = l[(i + l.length - 1) % l.length], b = l[i], c = l[(i + 1) % l.length]; if (side(p[a], p[b], p[c]) <= 1e-6) continue; if (l.some((q) => q !== a && q !== b && q !== c && side(p[a], p[b], p[q]) >= 0 && side(p[b], p[c], p[q]) >= 0 && side(p[c], p[a], p[q]) >= 0)) continue; out.push([a, b, c]); l.splice(i, 1); cut = true; break; }
    if (!cut) { l.splice(0, 1); }
  }
  if (l.length === 3) out.push([l[0], l[1], l[2]]); return out;
}

/** One lamp of the town: place, height, colour, how strong. */
export interface TownLamp { x: number; y: number; h: number; c: number[]; power: number }
export interface TownMade { meshes: Raw[]; /** light that reaches the ground, red green blue per square, two metres each */ light: Uint16Array; wide: number; high: number; lamps: Float32Array }

const TINTS = [[0.42, 0.4, 0.37], [0.34, 0.33, 0.32], [0.5, 0.48, 0.44], [0.36, 0.3, 0.25], [0.28, 0.28, 0.3], [0.46, 0.4, 0.33], [0.22, 0.22, 0.24], [0.44, 0.44, 0.45], [0.33, 0.22, 0.17], [0.52, 0.5, 0.47]];
const inside = (p: Spot[], x: number, y: number): boolean => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) on = !on; return on; };

export function buildTown(map: AreaMap, field: Field): TownMade {
  const net = netOf(map), rim = rimOf(field, 0.04), rnd = new Rng(map.houses.length * 31 + 7), f = (x: number, y: number): number => depth(field, x, y);
  const floor = new Pile('area-floor', -3), paint = new Pile('area-paint', -2), metal = new Pile('metal', -4), stone = new Pile('area-kerb', -4), glow = new Pile('glow', -4), shop = new Pile('street-shop', -4), sign = new Pile('shibuya-sign', -3), screen = new Pile('shibuya-screen', -3), signal = new Pile('area-signal', -3), concrete = new Pile('concrete', -4), walls = new Walls();
  const lamps: TownLamp[] = [], halo: number[][] = [], sources: TownLamp[] = [];
  const cx = field.x0 + field.nx / 2, cy = field.y0 + field.ny / 2; void cx; void cy;
  const gates = map.gates.map((g) => { const [x, y] = map.nodes[g.node], s = map.streets.find((q) => q.a === g.node || q.b === g.node)!, l = s.a === g.node ? s.p : [...s.p].reverse(); let i = 1; while (i < l.length - 1 && Math.hypot(l[i][0] - x, l[i][1] - y) < 12) i++; return { x, y, a: Math.atan2(x - l[i][0], y - l[i][1]) }; });
  /** beyond a gate the road that leads away takes over */
  const gone = (x: number, y: number, more = 0): boolean => gates.some((g) => { const dx = x - g.x, dy = y - g.y, on = dx * Math.sin(g.a) + dy * Math.cos(g.a); return on > more && on < 130 && Math.abs(dx * Math.cos(g.a) - dy * Math.sin(g.a)) < 16 + Math.max(0, on) * 0.4; });

  // ---- ground: the material finds road and pavement by itself; here only big flat squares
  const Q = 25; for (let x = field.x0; x < field.x0 + field.nx - Q; x += Q) for (let y = field.y0; y < field.y0 + field.ny - Q; y += Q) {
    if (gone(x + Q / 2, y + Q / 2, 18)) continue;
    const whole = !gates.some((g) => Math.hypot(g.x - x - Q / 2, g.y - y - Q / 2) < 45), step = whole ? Q : Q / 10;
    for (let i = x; i < x + Q - 0.01; i += step) for (let j = y; j < y + Q - 0.01; j += step) { if (!whole && gone(i + step / 2, j + step / 2, 0.5)) continue; floor.at(x, y).quad([i, j, 0], [i + step, j, 0], [i + step, j + step, 0], [i, j + step, 0], [0, 0, 1], [i, j, i + step, j + step], [ROAD]); }
  }

  // ---- kerbs and railings along the edge of every road
  const zebra = map.crossings.map((c) => ({ x: c[0], y: c[1], a: c[2], w: c[3] })), stops = net.lanes.filter((l) => l.light >= 0 && !l.turn);
  const crossing = (x: number, y: number, r: number): boolean => zebra.some((c) => Math.hypot(c.x - x, c.y - y) < c.w + r);
  const widest = (x: number, y: number): number => { let w = 0; for (const s of map.streets) for (let i = 1; i < s.p.length; i++) { const [a, b] = [s.p[i - 1], s.p[i]], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) < s.w + 2.5) w = Math.max(w, s.w); } return w; };
  for (const loop of rim) {
    let since = 9, lampAt = 12, poleAt = 6;
    for (let i = 1; i < loop.length; i++) {
      const a = loop[i - 1], b = loop[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 0.02) continue; const ux = dx / l, uy = dy / l, ox = uy, oy = -ux; // out, away from the road
      if (gone((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.5)) continue;
      const P = (p: Spot, o: number, h: number): V => [p[0] + ox * o, p[1] + oy * o, h]; stone.at(a[0], a[1]);
      stone.quad(P(b, 0, 0), P(a, 0, 0), P(a, 0.03, KERB), P(b, 0.03, KERB), [-ox * 0.97, -oy * 0.97, 0.2], [0, 0, l, KERB], [STONE]); stone.quad(P(b, 0.03, KERB), P(a, 0.03, KERB), P(a, 0.24, KERB), P(b, 0.24, KERB), [0, 0, 1], [0, 0, l, 0.2], [STONE]); stone.quad(P(a, 0.24, 0), P(b, 0.24, 0), P(b, 0.24, KERB), P(a, 0.24, KERB), [ox, oy, 0], [0, 0, l, KERB], [STONE]);
      for (let t = 0; t < l;) {
        const step = Math.min(since, lampAt, poleAt, l - t + 1e-6); t += step; since -= step; lampAt -= step; poleAt -= step; if (t >= l) break;
        const x = a[0] + ux * t, y = a[1] + uy * t, w = widest(x, y), a1 = Math.atan2(ux, uy);
        if (since <= 0) { // white pipe railing along the big streets, open at crossings
          since = 2.5; if (w > 5 && !crossing(x, y, 3) && !gone(x, y, -6)) { const o = 0.42, e = Math.min(2.5, l - t); metal.pipe([x + ox * o, y + oy * o, 0], [x + ox * o, y + oy * o, 0.82], 0.035, 6, WHITE); if (e > 0.5) for (const h of [0.45, 0.8]) metal.pipe([x + ox * o, y + oy * o, h], [x + ux * e + ox * o, y + uy * e + oy * o, h], 0.026, 6, WHITE); }
        }
        if (lampAt <= 0) { // street lamps: tall ones with an arm on the big streets
          lampAt = w > 5 ? 27 : 24; if (w < 2 || gone(x, y, -4)) continue; const big = w > 5, o = big ? 0.75 : 0.5, h = big ? 8.6 : 5.6, r = big ? 2.2 : 0.9, px = x + ox * o, py = y + oy * o, c = big ? [1, 0.95, 0.86] : [0.9, 1, 0.96];
          metal.pipe([px, py, 0], [px, py, h - 0.5], big ? 0.085 : 0.06, 8, POLE, big ? 0.06 : 0.045); metal.pipe([px, py, h - 0.5], [px - ox * r, py - oy * r, h], 0.04, 6, POLE); metal.box(px - ox * r, py - oy * r, h - 0.02, a1, 0.62, 0.26, 0.09, DARK, true);
          glow.box(px - ox * r, py - oy * r, h - 0.045, a1, 0.52, 0.2, 0.025, [...c, 60], true); const q = { x: px - ox * r, y: py - oy * r, h, c, power: big ? 1 : 0.42 }; lamps.push(q); halo.push([q.x, q.y, h - 0.05, ...c, big ? 4.6 : 3]);
        }
        if (poleAt <= 0) { poleAt = 31; }
      }
    }
  }
  // edge line, half a metre from the kerb
  const seen: number[][] = []; contour(field, 0.5, (a, b, c, d) => { seen.push([a, b, c, d]); });
  { const f2: Field = { ...field, v: field.v.map((v) => v - 0.5) }; for (const loop of rimOf(f2, 0.03)) for (let i = 1; i < loop.length; i++) { const p = loop[i - 1], q = loop[i], x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2; if (!gone(x, y, 0) && !crossing(x, y, -1)) paint.strip(p, q, 0.13, 0.008, [PAINT]); } }
  void seen;

  // ---- paint: lane lines, stop lines, crossings, arrows
  const along = (l: Lane, off: number, from: number, to: number, dash: number, gap: number, w: number, kind: number): void => {
    const p = { x: 0, y: 0, psi: 0 }; for (let s = from; s < to; s += dash + gap) { const e = Math.min(to, s + dash); let last: Spot | null = null; for (let u = s; ; u = Math.min(e, u + 4)) { onLane(l, u, p); const q: Spot = [p.x + Math.cos(p.psi) * off, p.y - Math.sin(p.psi) * off]; if (last && !crossing(q[0], q[1], -0.5)) paint.strip(last, q, w, 0.008, [kind]); last = q; if (u >= e) break; } }
  };
  net.lanes.forEach((l, i) => {
    if (l.turn || l.long < 5) return; const wide = l.right >= 0 ? gapTo(l, net.lanes[l.right]) : l.left >= 0 ? gapTo(net.lanes[l.left], l) : 3.2, s = l.leaves >= 0 || l.enters >= 0;
    if (l.right >= 0) along(l, wide / 2, 0, l.long - (l.light >= 0 ? 14 : 0), 5, 5, 0.13, PAINT), l.light >= 0 && along(l, wide / 2, Math.max(0, l.long - 14), l.long, 14, 1, 0.13, PAINT);
    else { // the middle of a two-way street, painted once
      const p = onLane(l, l.long / 2, { x: 0, y: 0, psi: 0 }), other = net.lanes.findIndex((q, k) => k > i && !q.turn && q.right < 0 && q.long > 5 && Math.abs(q.long - l.long) < 25 && (() => { const m = onLane(q, q.long / 2, { x: 0, y: 0, psi: 0 }); return Math.hypot(m.x - p.x, m.y - p.y) < wide + 3 && Math.cos(m.psi - p.psi) < -0.8; })());
      if (other >= 0) along(l, wide / 2, 0, l.long, l.big ? 200 : 3, l.big ? 1 : 3, 0.14, l.big ? YELLOW : PAINT);
    }
    if (l.light >= 0) { const p = onLane(l, l.long - 0.6, { x: 0, y: 0, psi: 0 }), c = Math.cos(p.psi), n = Math.sin(p.psi), h = wide / 2 - 0.05; paint.strip([p.x - c * h, p.y + n * h], [p.x + c * h, p.y - n * h], 0.42, 0.009, [PAINT]);
      const ways = new Set(l.next.map((k) => net.lanes[k].way)); if (l.long > 26 && !s) arrow(paint, onLane(l, l.long - 13, { x: 0, y: 0, psi: 0 }), ways); }
  });
  for (const c of zebra) { // bars along the way of the cars
    const n = Math.floor((c.w * 2 - 0.6) / 0.9), s = Math.sin(c.a), k = Math.cos(c.a); if (map.scramble && Math.hypot(c.x - map.scramble[0], c.y - map.scramble[1]) < map.scramble[2]) continue;
    for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 0.9, x = c.x + k * o, y = c.y - s * o; paint.strip([x - s * 1.9, y - k * 1.9], [x + s * 1.9, y + k * 1.9], 0.45, 0.01, [PAINT]); }
  }
  if (map.scramble) scramble(map.scramble, f, paint);

  // ---- traffic lights: a post at the left kerb, an arm over the lanes, lamps side by side
  const posts = new Set<string>();
  for (const l of stops) {
    if (l.left >= 0 || l.long < 9) continue; const p = onLane(l, l.long, { x: 0, y: 0, psi: 0 }), c = Math.cos(p.psi), n = Math.sin(p.psi);
    // across the junction, on the left, where drivers look
    let on = 2; while (on < 34 && f(p.x + n * on - c * 1.5, p.y + c * on + n * 1.5) > 0.2) on += 0.5; let far = Math.max(3, on < 34 ? 3 : 6), x = 0, y = 0, d = 0; for (const start of [far, 1, -1]) { d = 0; far = start; do { d += 0.25; x = p.x + n * far - c * d; y = p.y + c * far + n * d; } while (d < 12 && f(x, y) > -0.6); if (d < 9) break; }
    const key = `${Math.round(x / 3)},${Math.round(y / 3)},${l.phase}`; if (posts.has(key) || d >= 12) continue; posts.add(key);
    const reach = Math.min(d + 1.4, 6.5), hx = x + c * reach, hy = y - n * reach; metal.pipe([x, y, 0], [x, y, 6.1], 0.1, 10, POLE, 0.075); metal.pipe([x, y, 5.75], [hx, hy, 5.95], 0.055, 8, POLE);
    const wide = 1.25; metal.box(hx, hy, 5.35, p.psi, wide, 0.2, 0.42, DARK, true); // lamps look back at the drivers
    [2, 1, 0].forEach((lamp, i) => { const q = (i - 1) * 0.39, X = hx + c * q, Y = hy - n * q, r = 0.15, F: V = [X - n * 0.115, Y - c * 0.115, 5.56], N: V = [-n, -c, 0]; signal.at(X, Y).quad([F[0] - c * r, F[1] + n * r, F[2] - r], [F[0] + c * r, F[1] - n * r, F[2] - r], [F[0] + c * r, F[1] - n * r, F[2] + r], [F[0] - c * r, F[1] + n * r, F[2] + r], N, [0, 0, 1, 1], [lamp, net.lights[l.light].late, l.phase, 0]); metal.box(X - n * 0.2, Y - c * 0.2, 5.73, p.psi, 0.34, 0.2, 0.02, DARK, true); });
  }

  // ---- houses
  const cells = new Map<string, AreaHouse[]>(), C = 24; for (const h of map.houses) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of h.p) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } for (let i = Math.floor(a / C); i <= Math.floor(c / C); i++) for (let j = Math.floor(b / C); j <= Math.floor(d / C); j++) { const k = `${i},${j}`, l = cells.get(k); if (l) l.push(h); else cells.set(k, [h]); } }
  const houseAt = (x: number, y: number, not: AreaHouse): AreaHouse | undefined => (cells.get(`${Math.floor(x / C)},${Math.floor(y / C)}`) ?? []).find((h) => h !== not && !h.over && inside(h.p, x, y));
  for (const [no, h] of map.houses.entries()) {
    const mx = h.p.reduce((a, p) => a + p[0], 0) / h.p.length, my = h.p.reduce((a, p) => a + p[1], 0) / h.p.length; if (gone(mx, my, -8)) continue;
    let p = h.p, base = h.y ?? 0; const deep = (q: Spot[]): number => { let m = -99; q.forEach((a, i) => { const b = q[(i + 1) % q.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3); for (let k = 0; k < n; k++) m = Math.max(m, f(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)); }); return m; };
    // real walls stand behind the kerb. Where the street was made a little wider, the house steps back
    if (deep(p) > -1.3) { if (h.over || f(mx, my) > 1) base = Math.max(base, 6.4); else { p = p.map((q): Spot => { let [x, y] = q; for (let k = 0; k < 24 && f(x, y) > -1.4; k++) { const gx = f(x + 1, y) - f(x - 1, y), gy = f(x, y + 1) - f(x, y - 1), l = Math.hypot(gx, gy); if (l < 0.05) break; x -= gx / l * 0.35; y -= gy / l * 0.35; } return [x, y]; }); if (deep(p) > 0.4) continue; } }
    if (h.h - base < 2.6) { if (base > 6) base = h.h - 2.6; else continue; }
    const seed = (no * 0.6180339) % 1, tall = h.h, tower = tall > 60, flats = !tower && tall < 34 && seed * 7 % 1 < 0.28, kind = tower ? 1 : flats ? 0 : tall > 24 || seed * 13 % 1 < 0.45 ? 1 : 2, tint = TINTS[Math.floor(seed * 97) % TINTS.length], fh = kind === 1 ? 3.9 : 3.3, first = base > 0 ? base : Math.min(4.3, tall - 0.4), info = (l: number): number[] => [Math.floor(seed * 4096) / 4096, kind, fh, l];
    let front: { a: Spot; b: Spot; l: number; n: Spot; w: number } | null = null;
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.3) return; const nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, X = (a[0] + b[0]) / 2, Y = (a[1] + b[1]) / 2, next = l < 60 ? houseAt(X + nx * 0.9, Y + ny * 0.9, h) : undefined;
      const from = next ? Math.max(first, Math.min(tall, next.h)) : first; if (from < tall - 0.2) walls.wall(a, b, from, tall, info(l), tint);
      if (next && next.h >= first) return; if (base > 0) return;
      const near = f(X + nx * 1.5, Y + ny * 1.5), faces = near > -9 && l > 2.6; // looks onto a street
      if (!faces) { walls.wall(a, b, 0, first, [info(l)[0], 8, fh, l], tint); return; }
      const n = Math.max(1, Math.round(l / 6.5)), long = l / n, lit = tower ? 0.8 : 1;
      for (let k = 0; k < n; k++) {
        const A: Spot = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], B: Spot = [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n], s = rnd.next(), style = s < 0.45 ? rnd.next() * 0.44 : s < 0.62 ? 0.46 + rnd.next() * 0.25 : s < 0.86 ? 0.73 + rnd.next() * 0.19 : 0.95, high = first - 0.75, own = [Math.floor(rnd.next() * 1000) / 1000, long, high, style];
        shop.at(A[0], A[1]).quad([A[0], A[1], 0], [B[0], B[1], 0], [B[0], B[1], high], [A[0], A[1], high], [nx, ny, 0], [0, 0, long, high], own);
        const shut = style > 0.93, c = style < 0.45 ? [0.95, 0.98, 1] : [1, 0.82, 0.6]; if (!shut) sources.push({ x: (A[0] + B[0]) / 2 + nx * 1.6, y: (A[1] + B[1]) / 2 + ny * 1.6, h: 2.2, c, power: 0.16 * lit * Math.min(1.4, long / 5) });
        // name of the shop above its window
        const put = NAMES[Math.floor(rnd.next() * NAMES.length)], w = Math.min(long - 0.3, 0.62 * put.wide), M: Spot = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; walls.wall(A, B, high, first, [info(l)[0], 8, fh, long], shut ? [0.08, 0.08, 0.085] : tint);
        if (!shut && w > 2) board(sign, M, [nx, ny], w, high + 0.06, 0.6, put, 0.09, 0.85);
      }
      if (!front || near + Math.min(l, 14) * 0.2 > front.w) front = { a, b, l, n: [nx, ny], w: near + Math.min(l, 14) * 0.2 };
    });
    walls.flat(p, tall, [seed, 9, 3, 1], tint); if (base > 0) walls.flat(p, base, [seed, 8, 3, 1], tint, true);
    // machines on the roof, seen from the highway and against the sky
    for (let k = 0; k < Math.min(4, 1 + tall / 14); k++) { const x = mx + rnd.range(-4, 4), y = my + rnd.range(-4, 4); if (inside(p, x, y) && inside(p, x + 2, y + 2) && inside(p, x - 2, y - 2)) walls.box(x, y, tall, seed * 6, rnd.range(1.6, 3.2), rnd.range(1.4, 2.6), rnd.range(1.2, 3), [seed, 7, 3, 2], [0.3, 0.3, 0.3]); }
    const s = front as { a: Spot; b: Spot; l: number; n: Spot; w: number } | null; if (!s || base > 0) continue;
    // signs: on some houses many, on most none
    const busy = widest(s.a[0] + s.n[0] * 6, s.a[1] + s.n[1] * 6), lively = (map.signs ?? 0.4) * (busy > 5 ? 1.2 : 0.9), pick = rnd.next(), M: Spot = [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2], ux = (s.b[0] - s.a[0]) / s.l, uy = (s.b[1] - s.a[1]) / s.l;
    if (pick < lively && tall > 11 && !tower) { // a column of small lit boxes, one for each floor, at one end of the front
      const e = rnd.next() < 0.5 ? 0.55 : s.l - 0.55, x = s.a[0] + ux * e, y = s.a[1] + uy * e, floors = Math.min(7, Math.floor((tall - 5) / fh)); let used = 5;
      if (rnd.next() < 0.45) for (let k = 0; k < floors; k++) { if (rnd.next() < 0.2) continue; blade(sign, metal, [x, y], s.n, 0.95, 5 + k * fh * 0.36, 0.95, SMALL[Math.floor(rnd.next() * SMALL.length)]); used = 5 + k * fh * 0.36 + 1; }
      else { const high = Math.min(tall - 6, rnd.range(4.2, 6.2)); blade(sign, metal, [x, y], s.n, high * 160 / 768 * 1.15, 5, high, TALL[Math.floor(rnd.next() * TALL.length)]); used = 5 + high; }
      sources.push({ x: x + s.n[0] * 1.4, y: y + s.n[1] * 1.4, h: 6, c: [1, 0.75, 0.6], power: 0.14 }); void used;
    }
    if (rnd.next() < lively * 0.32 && s.l > 6 && tall > 14 && tall < 60) { const c = BOARDS[Math.floor(rnd.next() * BOARDS.length)], w = Math.min(s.l * 0.85, 9), hh = w / c.wide; board(sign, M, s.n, w, tall - hh - 0.8, hh, c, 0.25, 0.8); sources.push({ x: M[0] + s.n[0] * 3, y: M[1] + s.n[1] * 3, h: Math.min(12, tall), c: [1, 0.9, 0.8], power: 0.1 }); }
    // the houses around the big crossing carry screens
    const q = map.scramble; if (q && s.l > 8 && tall > 16) { const far = Math.hypot(M[0] - q[0], M[1] - q[1]), dx = (q[0] - M[0]) / far, dy = (q[1] - M[1]) / far; if (far < 78 && dx * s.n[0] + dy * s.n[1] > 0.3) { const w = Math.min(s.l * 0.8, 17), hh = Math.min(w * 0.6, tall * 0.42), y0 = Math.min(tall - hh - 1.5, 9 + rnd.next() * 6), o = 0.35; face(screen, M, s.n, w, y0, hh, o, [rnd.next(), w, hh, no % 3 === 1 ? 3 : 0]); metal.box(M[0] + s.n[0] * 0.14, M[1] + s.n[1] * 0.14, y0 - 0.25, Math.atan2(s.n[0], s.n[1]), w + 0.5, 0.3, hh + 0.5, DARK); sources.push({ x: M[0] + s.n[0] * 7, y: M[1] + s.n[1] * 7, h: 9, c: [0.75, 0.85, 1], power: 0.55 }); } }
    if (rnd.next() < 0.2 && busy < 5) { const e = rnd.range(0.2, 0.8) * s.l, x = s.a[0] + ux * e + s.n[0] * 0.45, y = s.a[1] + uy * e + s.n[1] * 0.45; if (f(x, y) < -0.8) { metal.box(x, y, 0, Math.atan2(s.n[0], s.n[1]), 1.02, 0.72, 1.86, [0.5, 0.5, 0.52, 0.5]); board(sign, [x, y], s.n, 0.94, 0.1, 1.7, VENDING, 0.375, 1); sources.push({ x: x + s.n[0], y: y + s.n[1], h: 1.4, c: [0.9, 0.96, 1], power: 0.06 }); } }
  }

  // ---- railways and city highways above the streets
  const span = (l: { p: Spot[] }, h: number, wide: number, thick: number, rail: boolean): void => {
    let next = 8; for (let i = 1; i < l.p.length; i++) {
      const a = l.p[i - 1], b = l.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.2) continue; const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, t = Math.atan2(b[0] - a[0], b[1] - a[1]); if (gone(x, y, -30)) continue;
      concrete.box(x, y, h - thick, t, wide, L + 0.4, thick, [], true); for (const k of [-1, 1]) concrete.box(x + Math.cos(t) * k * (wide / 2 - 0.12), y - Math.sin(t) * k * (wide / 2 - 0.12), h, t, 0.24, L + 0.4, rail ? 1.1 : 1, []);
      for (; next < L; next += rail ? 14 : 26) { const px = a[0] + Math.sin(t) * next, py = a[1] + Math.cos(t) * next, d = f(px, py); if (d > -0.9) continue; concrete.box(px, py, 0, t, rail ? 1.1 : 2.2, rail ? 1.1 : 2, h - thick, []); if (!rail) concrete.box(px, py, h - thick - 1.4, t, wide * 0.92, 2, 1.4, [], true); } next -= L;
      if (!rail) for (let s = 6; s < L; s += 24) { const px = a[0] + Math.sin(t) * s, py = a[1] + Math.cos(t) * s; glow.box(px, py, h - thick - 0.06, t, 0.22, 1.2, 0.05, [1, 0.9, 0.72, 16], true); sources.push({ x: px, y: py, h: 8, c: [1, 0.88, 0.7], power: 0.35 }); }
    }
  };
  for (const r of map.rails) if (r.layer > 0) span(r, 7.6 + (r.layer - 1) * 5, 4.4, 1.1, true); for (const d of map.decks) if (d.layer > 0) span(d, 7 + d.layer * 3.2, (d.lanes || 1) * 3.4 + 2.6, 1.9, false);
  // rows of windows of a train that waits above the street
  for (const r of map.rails) if (r.layer > 0 && r.p.length > 1 && rnd.next() < 0.5) { const i = Math.max(1, r.p.length >> 1), a = r.p[i - 1], b = r.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[0] - a[0], b[1] - a[1]); for (let s = 10; s + 10 < Math.min(L, 90); s += 20) walls.box(a[0] + Math.sin(t) * s, a[1] + Math.cos(t) * s, 8.1 + (r.layer - 1) * 5, t, 2.9, 19.4, 2.7, [0.3, 1, 2.7, 19], [0.5, 0.52, 0.52]); }

  // ---- light on the ground
  for (const l of lamps) sources.push(l);
  const W = Math.ceil(field.nx / 2), H = Math.ceil(field.ny / 2), sum = new Float32Array(W * H * 3);
  for (const s of sources) { const r = s.h > 5 ? 34 : 20, u = (s.x - field.x0) / 2, v = (s.y - field.y0) / 2; for (let j = Math.max(0, Math.floor(v - r / 2)); j <= Math.min(H - 1, v + r / 2); j++) for (let i = Math.max(0, Math.floor(u - r / 2)); i <= Math.min(W - 1, u + r / 2); i++) { const dx = (i - u) * 2, dy = (j - v) * 2, q = dx * dx + dy * dy, e = s.power * 52 * s.h / Math.pow(q + s.h * s.h, 1.5) * s.h ** 0.35 * Math.max(0, 1 - q / (r * r)); const k = (j * W + i) * 3; sum[k] += e * s.c[0]; sum[k + 1] += e * s.c[1]; sum[k + 2] += e * s.c[2]; } }
  const light = new Uint16Array(W * H * 4); for (let i = 0; i < W * H; i++) { for (let c = 0; c < 3; c++) light[i * 4 + c] = halfOf(sum[i * 3 + c]); light[i * 4 + 3] = 15360; }
  const haloRaw = raw('halo', 3, [0, 1, 2, 0, 2, 3], { position: [[-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3], uv: [[0, 0, 1, 0, 1, 1, 0, 1], 2], spot: [halo.flatMap((h) => [h[0], h[2], -h[1]]), 3], glow: [halo.flatMap((h) => h.slice(3, 6)), 3], wide: [halo.map((h) => h[6]), 1] }); haloRaw.many = halo.length;
  return { meshes: [...[floor, paint, metal, stone, glow, shop, sign, screen, signal, concrete].flatMap((q) => q.raws()), ...walls.raws(), haloRaw], light, wide: W, high: H, lamps: new Float32Array(lamps.flatMap((l) => [l.x, l.y, l.h, ...l.c, l.power])) };
}
const gapTo = (a: Lane, b: Lane): number => { const p = onLane(a, a.long / 2, { x: 0, y: 0, psi: 0 }); let d = 9; for (let i = 0; i < b.x.length; i++) d = Math.min(d, Math.hypot(b.x[i] - p.x, b.y[i] - p.y)); const q = onLane(b, b.long / 2, { x: 0, y: 0, psi: 0 }); return Math.min(4.4, Math.max(2.6, Math.min(d, Math.abs((q.x - p.x) * Math.cos(p.psi) - (q.y - p.y) * Math.sin(p.psi))))); };
const buf = new Float32Array(1), bits = new Uint32Array(buf.buffer);
const halfOf = (v: number): number => { buf[0] = Math.min(60000, v); const x = bits[0], e = ((x >> 23) & 255) - 112; return e <= 0 ? 0 : (e << 10) | ((x >> 13) & 1023); };

/** A flat picture on a wall, w wide, from y0 up, o in front of it. */
function face(s: Pile, m: Spot, n: Spot, w: number, y0: number, h: number, o: number, data: number[], c?: Cell): void {
  const rx = -n[1], ry = n[0], X = m[0] + n[0] * o, Y = m[1] + n[1] * o, L: V = [X - rx * w / 2, Y - ry * w / 2, y0], R: V = [X + rx * w / 2, Y + ry * w / 2, y0], up = (p: V): V => [p[0], p[1], y0 + h];
  s.at(m[0], m[1]).quad(L, R, up(R), up(L), [n[0], n[1], 0], c ? [c.u, c.v + c.h, c.u + c.w, c.v] : [0, 0, w, h], data);
}
const board = (s: Pile, m: Spot, n: Spot, w: number, y0: number, h: number, c: Cell, o: number, bright: number): void => face(s, m, n, w, y0, h, o, [bright, 0], c);
/** A sign that stands out from the wall, readable from both ways along the street. */
function blade(s: Pile, frame: Pile, m: Spot, n: Spot, w: number, y0: number, h: number, c: Cell): void {
  const X = m[0] + n[0] * (0.3 + w / 2), Y = m[1] + n[1] * (0.3 + w / 2), t: Spot = [-n[1], n[0]]; face(s, [X, Y], t, w, y0, h, 0.13, [0.85, 0], c); face(s, [X, Y], [-t[0], -t[1]], w, y0, h, 0.13, [0.85, 0], c); frame.box(X, Y, y0 - 0.04, Math.atan2(n[0], n[1]), 0.22, w + 0.08, h + 0.08, DARK, true);
}
/** Arrows on the lane: which ways it leads. */
function arrow(s: Pile, p: { x: number; y: number; psi: number }, ways: Set<number>): void {
  const c = Math.cos(p.psi), n = Math.sin(p.psi), at = (u: number, v: number): Spot => [p.x + c * u + n * v, p.y - n * u + c * v], head = (u: number, v: number, a: number): void => { const k = (x: number, y: number): V => { const q = at(u + x * Math.cos(a) + y * Math.sin(a), v - x * Math.sin(a) + y * Math.cos(a)); return [q[0], q[1], 0.009]; }; s.at(p.x, p.y).quad(k(-0.36, 0), k(0.36, 0), k(0.02, 1.3), k(-0.02, 1.3), [0, 0, 1], [0, 0, 0.7, 1.3], [PAINT]); };
  s.strip(at(0, -2), at(0, ways.has(0) ? 1.4 : 0.6), 0.16, 0.009, [PAINT]); if (ways.has(0)) head(0, 1.4, 0); for (const k of [-1, 1]) if (ways.has(k)) { s.strip(at(0, 0.5), at(k * 0.62, 0.9), 0.16, 0.009, [PAINT]); head(k * 0.6, 0.9, k * Math.PI / 2); }
}
/** The great crossing: a wide band along every side and both ways straight across the middle. */
function scramble(m: number[], f: (x: number, y: number) => number, s: Pile): void {
  const [x, y, r] = m, arms: { a: number; d: number }[] = [], corners: { a: number; d: number }[] = []; // distance to the kerb all around: far where a street opens, near at a corner
  const far: number[] = []; for (let i = 0; i < 180; i++) { const a = i * Math.PI / 90; let d = 4; while (d < r + 22 && f(x + Math.sin(a) * d, y + Math.cos(a) * d) > 0) d += 0.5; far.push(d); }
  for (let i = 0; i < 180; i++) { const w = [-8, -6, -4, -2, 2, 4, 6, 8].map((k) => far[(i + k + 180) % 180]); if (w.every((q) => far[i] < q + 1e-6) && far[i] < r + 8 && !corners.some((c) => Math.abs(c.a - i * Math.PI / 90) < 0.35)) corners.push({ a: i * Math.PI / 90, d: far[i] }); } void arms;
  const P = (c: { a: number; d: number }, more = 0): Spot => [x + Math.sin(c.a) * (c.d + more), y + Math.cos(c.a) * (c.d + more)];
  const band = (p: Spot, q: Spot, w: number): void => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l; for (let t = 0.7; t < l - 0.4; t += 0.95) { const X = p[0] + ux * t, Y = p[1] + uy * t; for (let k = -w / 2; k < w / 2 - 0.01; k += w / 6) { const m1 = k + w / 12; if (f(X - uy * m1, Y + ux * m1) > 0.25) s.strip([X - uy * k, Y + ux * k], [X - uy * (k + w / 6), Y + ux * (k + w / 6)], 0.47, 0.0105, [PAINT]); } } };
  corners.sort((a, b) => a.a - b.a); const n = corners.length;
  for (let i = 0; i < n; i++) { const a = corners[i], b = corners[(i + 1) % n]; band(P(a, 1.5), P(b, 1.5), 5.2); } // around
  if (n >= 4) { const pairs: [number, number, number][] = []; for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; const t = Math.abs(Math.atan2(Math.sin(corners[i].a - corners[j].a), Math.cos(corners[i].a - corners[j].a))); pairs.push([t, i, j]); } pairs.sort((a, b) => b[0] - a[0]); for (const [, i, j] of pairs.slice(0, 2)) band(P(corners[i], -2.5), P(corners[j], -2.5), 6); }
}
