import { contour, depth, netOf, onLane, rimOf, type AreaHouse, type AreaMap, type Field, type Lane, type Spot } from '../sim/area.ts';
import { Rng } from '../sim/rng.ts';
import { raw, split, type Raw } from './raw.ts';
import { island, railway, shoreline } from './coast.ts';
import { BLOCKS, canopy, castle, HILL, houseWall, MACHIYA, PALACE, PAVE, STONEWALL, oldHouse, steelTower, wheel, type Ground as Homes } from './homesShape.ts';
import { FRONTS } from './fronts.ts';
import { greatHall, pagoda, shopLanterns, skyTower, thunderGate, treasureGate } from './temple.ts';
import { arcades, bronzeGate, mountFuji } from './fujiTown.ts';
import { noticeBoard, waterWheel } from './oldStreet.ts';
import { bays, depot, glassTower, mast, restHouse, stilts } from './daikoku.ts';
import { streetSigns } from './roadSignShape.ts';
import { clockTower, crab, glassBridge, mintGate, redGate } from './landmarks.ts';
import { earthWall, gate } from './samurai.ts';
import { gassho } from './gassho.ts';
import { susukino } from './susukinoShape.ts';
import { shopThings } from './pavement.ts';
import { ADS, BOARDS, ELECTRIC, LANTERNS, PLACES, PLAQUE, POSTERS, SHOPS, SMALL, TALL, UPRIGHT, VENDING, type Cell } from './shibuyaSheet.ts';

// The shapes of a town, worked out from its street plan: road, kerbs, paint, lights, houses with shops, signs, railways.
// Metres east (x), north (y) and up. Only numbers in here: no materials and no page, so it runs in the background worker.

type V = [number, number, number];
/** height of the kerb stones, and of the ground floor */
const KERB = 0.16, TILE = 200;
const WHITE = [0.5, 0.5, 0.48, 0.5], DARK = [0.05, 0.052, 0.056, 0.45], STEEL = [0.3, 0.46, 0.39, -0.5], WEB = [0.15, 0.26, 0.21, -0.5], POLE = [0.2, 0.21, 0.2, 0.4];
/** kinds of ground, as the material reads them from data.x */
export const ROAD = 0, PAINT = 2, YELLOW = 3, STONE = 4, LID = 4, REPAIR = 5, WORDS = 6, TRAM = 7;

/** Collects pieces for one material, sorted into squares of the town so that what is out of sight can be left out. */
export class Pile {
  private tiles = new Map<string, { pos: number[]; nor: number[]; uv: number[]; place: number[]; lean: number[]; data: number[]; index: number[] }>();
  private t!: { pos: number[]; nor: number[]; uv: number[]; place: number[]; lean: number[]; data: number[]; index: number[] };
  readonly stuff: string; readonly order: number; readonly tile: number;
  constructor(stuff: string, order: number, tile = TILE) { this.stuff = stuff; this.order = order; this.tile = tile; }
  at(x: number, y: number): this { const k = `${Math.floor(x / this.tile)},${Math.floor(y / this.tile)}`; let t = this.tiles.get(k); if (!t) this.tiles.set(k, t = { pos: [], nor: [], uv: [], place: [], lean: [], data: [], index: [] }); this.t = t; return this; }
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
export interface TownMade { meshes: Raw[]; /** metres to the edge of the road, per square metre, as half floats */ deep: Uint16Array; /** light that reaches the ground, red green blue per square, two metres each */ light: Uint16Array; wide: number; high: number; lamps: Float32Array }

const TINTS = [[0.42, 0.4, 0.37], [0.34, 0.33, 0.32], [0.5, 0.48, 0.44], [0.36, 0.3, 0.25], [0.28, 0.28, 0.3], [0.46, 0.4, 0.33], [0.22, 0.22, 0.24], [0.44, 0.44, 0.45], [0.33, 0.22, 0.17], [0.52, 0.5, 0.47]];
const inside = (p: Spot[], x: number, y: number): boolean => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) on = !on; return on; };

/** how far the ground of a temple reaches around its buildings, metres */
const GROUNDS: Record<string, number> = { thunder: 13, treasure: 44, hall: 48, pagoda: 20 };
export function buildTown(map: AreaMap, field: Field): TownMade {
  const net = netOf(map), rim = rimOf(field, 0.03, true), rnd = new Rng(map.houses.length * 31 + 7), f = (x: number, y: number): number => depth(field, x, y);
  const floor = new Pile('area-floor', -3), paint = new Pile('area-paint', -2), metal = new Pile('metal', -4), stone = new Pile('area-kerb', -4), glow = new Pile('glow', -4), shop = new Pile('area-shop', -4), sign = new Pile('shibuya-sign', -3), screen = new Pile('shibuya-screen', -3), signal = new Pile('area-signal', -3), concrete = new Pile('concrete', -4), glass = new Pile('area-glass', -4), snow = new Pile('area-snow', -4), ads = new Pile('area-ads', -3), walls = new Walls(), home = new Pile('area-home', -4), front1 = new Pile('area-wall', -4), retro = map.style === 'retro', style = retro ? 'suburb' : map.style ?? 'neon', quiet = style === 'wood' || style === 'post' || style === 'suburb';
  const lamps: TownLamp[] = [], halo: number[][] = [], sources: TownLamp[] = [];
  const homes: Homes = { front1, home, metal, glow, sources, halo, rnd, sign, pots: [] };
  const gates = map.gates.map((g) => { const [x, y] = map.nodes[g.node], s = map.streets.find((q) => q.a === g.node || q.b === g.node)!, l = s.a === g.node ? s.p : [...s.p].reverse(); let i = 1; while (i < l.length - 1 && Math.hypot(l[i][0] - x, l[i][1] - y) < 12) i++; return { x, y, a: Math.atan2(x - l[i][0], y - l[i][1]) }; });
  /** beyond a gate the road that leads away takes over */
  const gone = (x: number, y: number, more = 0): boolean => gates.some((g) => { const dx = x - g.x, dy = y - g.y, on = dx * Math.sin(g.a) + dy * Math.cos(g.a); return on > more && on < 130 && Math.abs(dx * Math.cos(g.a) - dy * Math.sin(g.a)) < 16 + Math.max(0, on) * 0.4; });

  /** the grounds of a temple and the street of stalls before it: stone slabs from wall to wall, no kerbs, no lines, no poles */
  const holy = (x: number, y: number): boolean => precinct.some((m) => Math.hypot(x - m[1], y - m[2]) < GROUNDS[m[0]]) || stalls.some((s) => s.p.some((b, i) => { if (!i) return false; const a = s.p[i - 1], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) < 6; }));
  const precinct = (map.marks ?? []).filter((m) => GROUNDS[m[0]]), stalls = precinct.length ? map.streets.filter((s) => s.n === 'Nakamise Street' && s.p.every((q) => q[1] > -206 || q === s.p[0])) : [];
  /** on the open ground of a car park nobody paints lanes */
  const parking = (x: number, y: number): boolean => (map.lots ?? []).some((p) => inside(p, x, y));
  /** the quarter of the warriors */
  const old1 = map.quarter, noble = (x: number, y: number): boolean => !!old1 && Math.hypot(x - old1[0], y - old1[1]) < old1[2];
  // which streets are narrow lanes, two metres to a square: there is no kerb, and the paving is another
  const NW = Math.ceil(field.nx / 2), NH = Math.ceil(field.ny / 2), lanes = new Uint8Array(NW * NH), stamp = (s: AreaMap['streets'][number], more: number, v: number): void => { for (let i = 1; i < s.p.length; i++) { const a = s.p[i - 1], b = s.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), r = s.w + more; for (let t = 0; t <= l; t += 2) { const x = a[0] + (b[0] - a[0]) * t / (l || 1), y = a[1] + (b[1] - a[1]) * t / (l || 1), u = (x - field.x0) / 2, w = (y - field.y0) / 2; for (let j = Math.max(0, Math.floor(w - r / 2)); j <= Math.min(NH - 1, w + r / 2); j++) for (let k = Math.max(0, Math.floor(u - r / 2)); k <= Math.min(NW - 1, u + r / 2); k++) if ((k - u) ** 2 + (j - w) ** 2 < r * r / 4) lanes[j * NW + k] = v; } } };
  /** in a post town only the street between the old houses has its stones; the others are plain roads through the woods */
  const old = (s: AreaMap['streets'][number]): boolean => { if (style !== 'post') return s.w < 4.6 && !((retro || map.sea) && s.big); let n = 0, k = 0; for (let i = 0; i < s.p.length; i++) { const [x, y] = s.p[i]; n++; for (const h of map.houses) if (Math.hypot(h.p[0][0] - x, h.p[0][1] - y) < 17) { k++; if (k > n * 1.5) break; } } return s.w < 4.6 && k > n * 1.4; };
  if (quiet) { for (const s of map.streets) if (old(s)) stamp(s, style === 'post' ? 4.2 : 9, 255); for (const s of map.streets) if (s.w >= 4.6 || ((retro || map.sea) && s.big)) stamp(s, 3, 0); /* 1: paved up to the shops */ if (retro) for (const s of map.streets) if (s.n?.includes('139')) stamp(s, 13, 1); }
  // in the cities the same picture says where lawns are: parks, woods, and the ground under groups of trees
  if (!quiet) { const near = new Set<string>(); if (style === 'castle') for (const [x, y] of map.trees) near.add(`${Math.floor(x / 9)},${Math.floor(y / 9)}`); const parks = (map.greens ?? []).map((p) => ({ p, x0: Math.min(...p.map((q) => q[0])), x1: Math.max(...p.map((q) => q[0])), y0: Math.min(...p.map((q) => q[1])), y1: Math.max(...p.map((q) => q[1])) })), keep = map.marks?.find((m) => m[0] === 'castle');
    for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const x = field.x0 + i * 2, y = field.y0 + j * 2, d = f(x, y); if (d > -4.2) continue; let g = parks.some((q) => x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1 && inside(q.p, x, y)); if (!g && near.size && d < -5.5) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) g ||= near.has(`${Math.floor(x / 9) + a},${Math.floor(y / 9) + b}`); if (!g && keep) g = Math.hypot(x - keep[1], y - keep[2]) < 260 && d < -5.5; if (g) lanes[j * NW + i] = 255; } }
  if (precinct.length) for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) if (holy(field.x0 + i * 2, field.y0 + j * 2)) lanes[j * NW + i] = 128;
  const lane = (x: number, y: number): boolean => lanes[Math.round((y - field.y0) / 2) * NW + Math.round((x - field.x0) / 2)] > 1;

  // ---- ground: the material finds road and pavement by itself; here only big flat squares
  // open water: where it runs the ground stops, except under streets, which cross it as bridges
  const ponds = [...(map.ponds ?? []), ...(map.sea ? [map.sea] : [])].map((p) => ({ p, x0: Math.min(...p.map((q) => q[0])), x1: Math.max(...p.map((q) => q[0])), y0: Math.min(...p.map((q) => q[1])), y1: Math.max(...p.map((q) => q[1])) }));
  const canals = map.water.flatMap((l, i) => { const w = map.canal?.[i] ?? 0; return w ? [{ p: l.p, w }] : []; }), wet = (x: number, y: number): number => { let m = 99; for (const c of canals) for (let i = 1; i < c.p.length; i++) { const [a, b] = [c.p[i - 1], c.p[i]], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) - c.w / 2); } for (const p of ponds) if (x > p.x0 - 30 && x < p.x1 + 30 && y > p.y0 - 30 && y < p.y1 + 30) { let e = 99; for (let i = 0; i < p.p.length; i++) { const a = p.p[i], b = p.p[(i + 1) % p.p.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); e = Math.min(e, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)); } m = Math.min(m, inside(p.p, x, y) ? -e : e); } return m; }, SIDEWALK = -3.4, open = canals.length + ponds.length > 0;
  const water = new Pile('area-water', -3), seaPile = new Pile('area-sea', -3, 4000), quay = new Pile('area-quay', -4), tiles = (x: number, y: number, q: number): void => { const c = wet(x + q / 2, y + q / 2), r = q * 0.71; if (c > r) { floor.quad([x, y, 0], [x + q, y, 0], [x + q, y + q, 0], [x, y + q, 0], [0, 0, 1], [x, y, x + q, y + q], [ROAD]); return; } if (q > 0.6) { for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) tiles(x + i * q / 2, y + j * q / 2, q / 2); return; } if (c > 0 || f(x + q / 2, y + q / 2) > SIDEWALK) floor.quad([x, y, 0], [x + q, y, 0], [x + q, y + q, 0], [x, y + q, 0], [0, 0, 1], [x, y, x + q, y + q], [ROAD]); };
  for (const c of canals) for (let i = 1; i < c.p.length; i++) {
    const [a, b] = [c.p[i - 1], c.p[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.1) continue; const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; if (Math.max(Math.abs((a[0] + b[0]) / 2 - (map.box[0] + map.box[2]) / 2) - l / 2, 0) > (map.box[2] - map.box[0]) / 2 + 90 || Math.max(Math.abs((a[1] + b[1]) / 2 - (map.box[1] + map.box[3]) / 2) - l / 2, 0) > (map.box[3] - map.box[1]) / 2 + 90) continue;
    const big = c.w > 12, low = big ? -3.1 : -1.5, walk = big ? 3.4 : 0, P = (t: number, o: number, z: number): V => [a[0] + ux * t + uy * o, a[1] + uy * t - ux * o, z];
    water.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).quad(P(-1, c.w / 2 - walk, low), P(l + 1, c.w / 2 - walk, low), P(l + 1, walk - c.w / 2, low), P(-1, walk - c.w / 2, low), [0, 0, 1], [0, 0, l, c.w], []);
    for (const k of [-1, 1]) for (let t = 0; t < l; t += 6) { const e = Math.min(l, t + 6), M = P((t + e) / 2, k * c.w / 2, 0), dry = f(M[0], M[1]) < SIDEWALK + 0.3, A = Math.atan2(ux, uy), W: V = [-uy * k, ux * k, 0], wall = (o: number, z0: number, z1: number): void => { const p = P(k > 0 ? t : e, k * o, z0), q = P(k > 0 ? e : t, k * o, z0); quay.at(p[0], p[1]).quad(q, p, [p[0], p[1], z1], [q[0], q[1], z1], W, [t, z0, e, z1], [STONEWALL, 0.4, 6, 3]); };
      wall(c.w / 2, low, 0.02); if (big) { wall(c.w / 2 - walk, low, -1.7); const q = [P(t, k * (c.w / 2 - walk), -1.7), P(e, k * (c.w / 2 - walk), -1.7), P(e, k * c.w / 2, -1.7), P(t, k * c.w / 2, -1.7)]; if (k > 0) q.reverse(); quay.quad(q[0], q[1], q[2], q[3], [0, 0, 1], [t, 0, e, walk], [PAVE, 0.4, 6, 3]); const R = P((t + e) / 2, k * (c.w / 2 - walk + 0.15), -1.7); for (const h of [0.5, 1.02]) metal.box(R[0], R[1], -1.7 + h, A, 0.05, e - t, 0.05, [0.32, 0.33, 0.34, 0.4]); metal.box(R[0], R[1], -1.7, A, 0.07, 0.07, 1.05, [0.32, 0.33, 0.34, 0.4]); const L = P((t + e) / 2, k * (c.w / 2 - 0.04), -1.15); glow.box(L[0], L[1], -1.2, A, 0.06, 0.5, 0.1, [1, 0.72, 0.38, 3]); if (k < 0 && M[0] < -115 && M[0] > -330 && style === 'canal') { // west of the bridges: square arches of light over the path, blue strings on its rail
          const O = c.w / 2 - walk / 2, p0 = P((t + e) / 2, k * (O - 1.45), -1.7), p1 = P((t + e) / 2, k * (O + 1.45), -1.7), arch = [0.96, 0.98, 1, 2.6]; for (const p of [p0, p1]) glow.box(p[0], p[1], -1.7, A, 0.07, 0.07, 2.7, arch); const top = P((t + e) / 2, k * O, 0); glow.box(top[0], top[1], 1, A, 2.97, 0.07, 0.07, arch, true); for (const z of [0.3, 0.75]) glow.box(R[0], R[1], -1.7 + z, A, 0.03, e - t, 0.03, [0.06, 0.12, 1, 3.2]); sources.push({ x: top[0], y: top[1], h: 1.5, c: [0.8, 0.88, 1], power: 0.12 }); } }
      if (dry) { const R = P((t + e) / 2, k * (c.w / 2 + 0.3), 0); concrete.box(R[0], R[1], 0, A, 0.4, e - t, 0.24, []); for (const h of [0.62, 1]) metal.box(R[0], R[1], h, A, 0.05, e - t, 0.05, [0.3, 0.31, 0.32, 0.4]); metal.box(R[0], R[1], 0.2, A, 0.08, 0.08, 0.85, [0.3, 0.31, 0.32, 0.4]); if (big && Math.round(t / 6) % 3 === 0) sources.push({ x: R[0] - uy * k * 4, y: R[1] + ux * k * 4, h: 4, c: [1, 0.8, 0.66], power: 0.35 }); } }
  }
  // moats and ponds: water low between walls of rough stone, a low wall or grass above
  if (map.sea) { shoreline(homes, seaPile, concrete, map, ears); railway(homes, paint, concrete, map, (at, n, w, y0, c, o, bright) => board(sign, at, n, w, y0, w / 4, c, o, bright), f, (x, y) => gone(x, y, -3), new Rng(5)); const m = map.marks?.find((q) => q[0] === 'island'); if (m) island(homes, m[1], m[2], m[4]); }
  for (const { p } of ponds) { if (p === map.sea) continue; const low = style === 'castle' ? -3.4 : -1.1; for (const [i, j, k] of ears(p)) { const [a, b, c] = [p[i], p[j], p[k]], corner = (q: Spot): number => water.corner([q[0], q[1], low], [0, 0, 1], q[0], q[1], []); water.at(a[0], a[1]); water.tri(corner(a), corner(b), corner(c)); }
    p.forEach((a, i) => { const b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 6)), nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L; for (let k = 0; k < n; k++) { const A: Spot = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], B: Spot = [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n], X = (A[0] + B[0]) / 2, Y = (A[1] + B[1]) / 2; if (f(X, Y) > SIDEWALK + 0.4 || X < field.x0 + 4 || Y < field.y0 + 4 || X > field.x0 + field.nx - 4 || Y > field.y0 + field.ny - 4) continue; const top = style === 'castle' ? 0.55 : 0.2, lean = 0.5, l = L / n, t = k * l; if (k % 4 === 1 && style === 'castle') { const c = [1, 0.8, 0.52]; sources.push({ x: X - nx * 3, y: Y - ny * 3, h: 3, c, power: 0.3 }, { x: X + nx * 3, y: Y + ny * 3, h: 3, c, power: 0.2 }); metal.at(X, Y); metal.box(X + nx * 1.5, Y + ny * 1.5, 0, 0, 0.34, 0.34, 0.95, [0.32, 0.31, 0.29, 0]); glow.box(X + nx * 1.5, Y + ny * 1.5, 0.95, 0, 0.3, 0.3, 0.32, [1, 0.74, 0.42, 3.4], true); metal.box(X + nx * 1.5, Y + ny * 1.5, 1.27, 0, 0.52, 0.52, 0.12, [0.32, 0.31, 0.29, 0]); }
      quay.at(A[0], A[1]).quad([B[0] - nx * lean, B[1] - ny * lean, low], [A[0] - nx * lean, A[1] - ny * lean, low], [A[0], A[1], top], [B[0], B[1], top], [-nx, -ny, 0.12], [t, low, t + l, top], [STONEWALL, 0.4, 6, 3]); quay.quad([A[0] + nx * 0.7, A[1] + ny * 0.7, 0], [B[0] + nx * 0.7, B[1] + ny * 0.7, 0], [B[0] + nx * 0.7, B[1] + ny * 0.7, top], [A[0] + nx * 0.7, A[1] + ny * 0.7, top], [nx, ny, 0], [t, 0, t + l, top], [STONEWALL, 0.4, 6, 3]); quay.quad([B[0], B[1], top], [A[0], A[1], top], [A[0] + nx * 0.7, A[1] + ny * 0.7, top], [B[0] + nx * 0.7, B[1] + ny * 0.7, top], [0, 0, 1], [t, 0, t + l, 0.7], [STONEWALL, 0.4, 6, 3]); } }); }
  if (open) contour(field, SIDEWALK, (x0, y0, x1, y1) => { const x = (x0 + x1) / 2, y = (y0 + y1) / 2; if (map.sea) return; const l = Math.hypot(x1 - x0, y1 - y0); if (l < 0.02 || wet(x, y) > 0.4) return; const a = Math.atan2(x1 - x0, y1 - y0); concrete.box(x, y, -1.1, a, 0.34, l + 0.1, 2.05, [], true); });

  const Q = 25; for (let x = field.x0; x < field.x0 + field.nx - Q; x += Q) for (let y = field.y0; y < field.y0 + field.ny - Q; y += Q) {
    if (gone(x + Q / 2, y + Q / 2, 18)) continue;
    if (open && wet(x + Q / 2, y + Q / 2) < Q * 0.75) { floor.at(x, y); tiles(x, y, Q); continue; }
    const whole = !gates.some((g) => Math.hypot(g.x - x - Q / 2, g.y - y - Q / 2) < 45), step = whole ? Q : Q / 10;
    for (let i = x; i < x + Q - 0.01; i += step) for (let j = y; j < y + Q - 0.01; j += step) { if (!whole && gone(i + step / 2, j + step / 2, 0.5)) continue; floor.at(x, y).quad([i, j, 0], [i + step, j, 0], [i + step, j + step, 0], [i, j + step, 0], [0, 0, 1], [i, j, i + step, j + step], [ROAD]); }
  }

  // houses, sorted into squares of the town
  const cells = new Map<string, AreaHouse[]>(), C = 24; for (const h of map.houses) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of h.p) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } for (let i = Math.floor(a / C); i <= Math.floor(c / C); i++) for (let j = Math.floor(b / C); j <= Math.floor(d / C); j++) { const k = `${i},${j}`, l = cells.get(k); if (l) l.push(h); else cells.set(k, [h]); } }
  const houseAt = (x: number, y: number, not: AreaHouse): AreaHouse | undefined => (cells.get(`${Math.floor(x / C)},${Math.floor(y / C)}`) ?? []).find((h) => h !== not && !h.over && inside(h.p, x, y));

  // Wide bare ground in a city is a park: lawn with winding paths. `parks` marks it, two metres to a square
  const parks = new Uint8Array(NW * NH), curl = (x: number, y: number): number => Math.sin(x * 0.034 + 1.1) + Math.cos(y * 0.041 + x * 0.013) * 0.9 + 0.35 * Math.sin(y * 0.09), inPark = (x: number, y: number): boolean => parks[Math.round((y - field.y0) / 2) * NW + Math.round((x - field.x0) / 2)] > 1;
  if (!quiet) { const built = new Uint8Array(NW * NH); for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const x = field.x0 + i * 2, y = field.y0 + j * 2; if (f(x, y) < -1 && (houseAt(x, y, map.houses[0]) || (map.houses[0] && inside(map.houses[0].p, x, y)))) built[j * NW + i] = 1; }
    const R = 4, near = (i: number, j: number): boolean => { for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) if (built[(j + b) * NW + i + a]) return true; return false; };
    for (let j = R; j < NH - R; j++) for (let i = R; i < NW - R; i++) { const x = field.x0 + i * 2, y = field.y0 + j * 2; if (f(x, y) > -6.5 || lanes[j * NW + i] || (map.scramble && Math.hypot(x - map.scramble[0], y - map.scramble[1]) < 130) || near(i, j)) continue; parks[j * NW + i] = 1; }
    // a patch on a traffic island is no park
    const done = new Uint8Array(NW * NH); for (let k0 = 0; k0 < parks.length; k0++) { if (!parks[k0] || done[k0]) continue; const patch = [k0]; done[k0] = 1; for (let n = 0; n < patch.length; n++) for (const q of [patch[n] - 1, patch[n] + 1, patch[n] - NW, patch[n] + NW]) if (parks[q] && !done[q]) { done[q] = 1; patch.push(q); } if (patch.length < 110) for (const q of patch) parks[q] = 0; }
    for (let k = 0; k < parks.length; k++) if (parks[k] && Math.abs(curl(field.x0 + (k % NW) * 2, field.y0 + Math.floor(k / NW) * 2)) > 0.16) lanes[k] = 255; }

  // ---- kerbs and railings along the edge of every road
  const zebra = map.walks.map((w) => ({ a: w[0], b: w[w.length - 1] })), stops = net.lanes.filter((l) => l.light >= 0 && !l.turn);
  const crossing = (x: number, y: number, r: number): boolean => zebra.some((c) => { const dx = c.b[0] - c.a[0], dy = c.b[1] - c.a[1], q = Math.max(0, Math.min(1, ((x - c.a[0]) * dx + (y - c.a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - c.a[0] - dx * q, y - c.a[1] - dy * q) < 2.2 + r; });
  const widest = (x: number, y: number): number => { let w = 0; for (const s of map.streets) for (let i = 1; i < s.p.length; i++) { const [a, b] = [s.p[i - 1], s.p[i]], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) < s.w + 2.5) w = Math.max(w, s.w); } return w; };
  /** not every corner has one */
  const lit = (x: number, y: number): boolean => Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1 < 0.7;
  const hedges: number[][] = [];
  for (const loop of rim) {
    let since = 9, lampAt = 12, poleAt = 17, run = 0, gateAt = 11;
    for (let i = 1; i < loop.length; i++) {
      const a = loop[i - 1], b = loop[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 0.02) continue; const ux = dx / l, uy = dy / l, ox = uy, oy = -ux, r0 = run; run += l; // out, away from the road
      if (gone((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.5)) continue;
      const P = (p: Spot, o: number, h: number): V => [p[0] + ox * o, p[1] + oy * o, h]; stone.at(a[0], a[1]); const bare = precinct.length > 0 && holy(a[0], a[1]), small = bare || (quiet && lane(a[0] + ox, a[1] + oy));
      if (!small) { stone.quad(P(b, 0, 0), P(a, 0, 0), P(a, 0.03, KERB), P(b, 0.03, KERB), [-ox * 0.97, -oy * 0.97, 0.2], [run, 0, r0, KERB], [STONE]); stone.quad(P(b, 0.03, KERB), P(a, 0.03, KERB), P(a, 0.24, KERB), P(b, 0.24, KERB), [0, 0, 1], [run, KERB, r0, KERB + 0.21], [STONE]); stone.quad(P(a, 0.24, 0), P(b, 0.24, 0), P(b, 0.24, KERB), P(a, 0.24, KERB), [ox, oy, 0], [r0, 0, run, KERB], [STONE]); }
      else if (noble(a[0], a[1])) { if (l > 0.05 && f(a[0] + ox * 1.3, a[1] + oy * 1.3) < -1 && f(b[0] + ox * 1.3, b[1] + oy * 1.3) < -1 && wet(a[0] + ox, a[1] + oy) > 0.9 && wet(b[0] + ox, b[1] + oy) > 0.9) earthWall(homes, a, b, ox, oy, l, r0, (loop.length * 0.6180339) % 1); }
      else if (style === 'suburb' && l > 0.3) { // garden walls along the lane, with gaps for doors and cars
        const k = Math.floor((a[0] + 900) / 8) * 31 + Math.floor((a[1] + 900) / 8) * 17, own = (k * 0.6180339) % 1, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, A = Math.atan2(ux, uy), W = (o: number, z: number, wide: number, high: number): void => home.box(mx + ox * o, my + oy * o, z, A, wide, l + 0.05, high, [BLOCKS, own, l, 1.4]);
        if (own < 0.6 && f(a[0] + ox * 1.1, a[1] + oy * 1.1) < -0.85 && f(b[0] + ox * 1.1, b[1] + oy * 1.1) < -0.85) {
          if (own < 0.17) { W(1.05, 0, 0.13, 1.15 + own * 2.6); W(1.05, 1.15 + own * 2.6, 0.19, 0.06); } // blocks with a cap
          else if (own < 0.36) { W(1.05, 0, 0.14, 0.42); hedges.push([a[0] + ox * 1.62, a[1] + oy * 1.62, l]); } // a hedge behind a low edge
          else { // a fence on a low wall: slats, or thin bars
            const low = 0.5 + (own * 7 % 1) * 0.35, c = own < 0.45 ? [0.12, 0.075, 0.045, 0.2] : own < 0.53 ? [0.3, 0.31, 0.31, 0.5] : [0.05, 0.05, 0.052, 0.4], X = mx + ox * 1.05, Y = my + oy * 1.05; W(1.05, 0, 0.13, low); metal.at(X, Y);
            if (own < 0.45) for (let z = low + 0.06; z < 1.5; z += 0.16) metal.box(X, Y, z, A, 0.025, l + 0.03, 0.115, c); else { for (const z of [low + 0.05, 1.32]) metal.box(X, Y, z, A, 0.035, l + 0.03, 0.045, c); const n = Math.max(1, Math.round(l / 0.13)); for (let i = 0; i < n; i++) metal.box(a[0] + ux * l * (i + 0.5) / n + ox * 1.05, a[1] + uy * l * (i + 0.5) / n + oy * 1.05, low, A, 0.018, 0.022, 0.86, c); }
          } } }
      if (small && old1) for (gateAt -= l; gateAt < 0; gateAt += 23 + (run * 7.31) % 15) { const x = b[0] + ux * gateAt, y = b[1] + uy * gateAt; if (l > 0.4 && noble(x, y) && wet(x + ox, y + oy) > 2.6 && [-2, 0, 2].every((k) => { const d = f(x + ux * k + ox * 1.4, y + uy * k + oy * 1.4); return d < -1.15 && d > -1.7; }) && !gone(x, y, -8)) gate(homes, x, y, ox, oy, (run * 0.618) % 1); }
      for (let t = 0; t < l;) {
        const step = Math.min(since, lampAt, poleAt, l - t + 1e-6); t += step; since -= step; lampAt -= step; poleAt -= step; if (t >= l) break;
        const x = a[0] + ux * t, y = a[1] + uy * t, w = widest(x, y), a1 = Math.atan2(ux, uy);
        if (since <= 0) { // white pipe railing along the big streets, open at crossings
          since = 2.5; if (w > 5 && !crossing(x, y, 0.6) && !gone(x, y, -6)) { const o = 0.42, e = Math.min(2.5, l - t); metal.pipe([x + ox * o, y + oy * o, 0], [x + ox * o, y + oy * o, 0.82], 0.035, 6, WHITE); if (e > 0.5) for (const h of [0.45, 0.8]) metal.pipe([x + ox * o, y + oy * o, h], [x + ux * e + ox * o, y + uy * e + oy * o, h], 0.026, 6, WHITE); }
        }
        if (bare) { since = Math.max(since, 1); lampAt = Math.max(lampAt, 1); poleAt = Math.max(poleAt, 1); }
        if (lampAt <= 0) { // street lamps: tall ones with an arm on the big streets
          lampAt = w > 5 ? 27 : quiet ? 21 : 24; if (w < 2 || gone(x, y, -4)) continue;
          if (small && (style !== 'suburb' || noble(x, y))) { // a dark post with a paper light on top
            const px = x + ox * 0.45, py = y + oy * 0.45, c = [1, 0.74, 0.45]; if (style === 'post' && rnd.next() < 0.4) continue; metal.box(px, py, 0, a1, 0.22, 0.22, 0.3, [0.4, 0.39, 0.37, 0]); metal.box(px, py, 0.3, a1, 0.11, 0.11, 2.3, [0.03, 0.022, 0.018, 0.2]); glow.box(px, py, 2.62, a1, 0.26, 0.26, 0.62, [1, 0.8, 0.55, 1.9], true); metal.box(px, py, 3.24, a1, 0.36, 0.36, 0.06, [0.03, 0.022, 0.018, 0.2], true);
            const q = { x: px, y: py, h: 3, c, power: 0.5 }; lamps.push(q); halo.push([px, py, 2.95, ...c, 1.5]); continue; } const big = w > 5, o = big ? 0.75 : 0.5, h = big ? 8.6 : 5.6, r = big ? 2.2 : 0.9, px = x + ox * o, py = y + oy * o, c = big ? [1, 0.95, 0.86] : [0.9, 1, 0.96];
          metal.pipe([px, py, 0], [px, py, h - 0.5], big ? 0.085 : 0.06, 8, POLE, big ? 0.06 : 0.045); metal.pipe([px, py, h - 0.5], [px - ox * r, py - oy * r, h], 0.04, 6, POLE); metal.box(px - ox * r, py - oy * r, h - 0.02, a1, 0.62, 0.26, 0.09, DARK, true);
          glow.box(px - ox * r, py - oy * r, h - 0.045, a1, 0.52, 0.2, 0.025, [...c, 60], true); const q = { x: px - ox * r, y: py - oy * r, h, c, power: big ? 1 : 0.42 }; lamps.push(q); halo.push([q.x, q.y, h - 0.05, ...c, big ? 4.6 : 3]);
        }
        if (poleAt <= 0) { // lit poster boxes on the pavements of the big streets, a picture on either side
          poleAt = 38; const o = 1.55, px = x + ox * o, py = y + oy * o; if (quiet || style === 'castle' || w < 6 || !lit(px, py) || crossing(x, y, 5) || gone(x, y, -6) || f(px + ox, py + oy) > -2.3 || houseAt(px + ox * 1.4, py + oy * 1.4, map.houses[0])) continue;
          metal.box(px, py, 0.12, a1, 1.34, 0.2, 2.62, [0.07, 0.072, 0.078, 0.5], true); metal.box(px, py, 0, a1, 0.7, 0.16, 0.14, DARK); const c = POSTERS[Math.floor(rnd.next() * 16)], c2 = POSTERS[Math.floor(rnd.next() * 16)]; board(sign, [px, py], [ux, uy], 1.18, 0.28, 2.36, c, 0.11, 1); board(sign, [px, py], [-ux, -uy], 1.18, 0.28, 2.36, c2, 0.11, 1); for (const k of [-1, 1]) sources.push({ x: px + ux * k * 1.1, y: py + uy * k * 1.1, h: 1.4, c: [1, 0.95, 0.9], power: 0.09 });
        }
      }
    }
  }
  // ---- winter: what the plough left along the kerbs. Open at crossings, thinner here and there
  if (map.snow) for (const loop of rim) {
    const P: Spot[] = []; { let next = 0; for (let i = 1; i < loop.length; i++) { const a = loop[i - 1], b = loop[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; next < l; next += 0.55) P.push([a[0] + (b[0] - a[0]) * next / l, a[1] + (b[1] - a[1]) * next / l]); next -= l; } } const n = P.length; if (n < 8) continue;
    const wave1 = (x: number, y: number, k: number): number => 0.5 + 0.5 * Math.sin(x * 0.61 * k + 1.7 * Math.sin(y * 0.37 * k + 0.6)) * Math.cos(y * 0.53 * k + 1.3 * Math.sin(x * 0.29 * k)), ACROSS = [-0.32, -0.1, 0.2, 0.55, 0.95, 1.35], RISE = [0, 0.42, 0.85, 1, 0.62, 0];
    const high = P.map(([x, y]) => gone(x, y, -8) || crossing(x, y, 0.5) || parking(x, y) ? 0 : Math.max(0, 0.12 + (quiet ? 0.3 : 0) + wave1(x, y, 0.33) * 0.5 + wave1(y, x, 0.9) * 0.3 - (wave1(x + 40, y, 0.13) > 0.78 ? 0.7 : 0))), soft = high.map((h, i) => { if (!h) return 0; let s = 0; for (let k = -3; k <= 3; k++) s += high[(i + k + n) % n]; return s / 7; });
    const rows = P.map((p, i) => { const a = P[(i + n - 2) % n], b = P[(i + 2) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ox = (b[1] - a[1]) / l, oy = -(b[0] - a[0]) / l, H = soft[i], room = Math.min(1, Math.max(0.35, -f(p[0] + ox * 1.3, p[1] + oy * 1.3) / 1.2)); return ACROSS.map((o, k): V => { const w = o > 0 ? o * room * (0.75 + H * 0.5) : o * Math.min(1, H * 2), x = p[0] + ox * w, y = p[1] + oy * w; return [x, y, k % 5 ? H * RISE[k] * (0.72 + 0.5 * wave1(x + k * 3, y - k * 5, 2.6)) : -0.02]; }); });
    const up = rows.map((r, i) => r.map((_, k): V => { const a = rows[(i + n - 1) % n][k], b = rows[(i + 1) % n][k], c = r[Math.max(0, k - 1)], d = r[Math.min(5, k + 1)], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], m: V = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) * (m[2] < 0 ? -1 : 1) || 1; return [m[0] / l, m[1] / l, m[2] / l]; }));
    const closed = Math.hypot(P[0][0] - P[n - 1][0], P[0][1] - P[n - 1][1]) < 1.2;
    for (let i = 0; i < n - (closed ? 0 : 1); i++) { const j = (i + 1) % n; if (soft[i] + soft[j] < 0.05) continue; snow.at(P[i][0], P[i][1]); const A = rows[i].map((p, k) => snow.corner(p, up[i][k], i * 0.55, p[2], [])), B = rows[j].map((p, k) => snow.corner(p, up[j][k], i * 0.55 + 0.55, p[2], [])); for (let k = 0; k < 5; k++) { snow.tri(A[k], B[k + 1], B[k]); snow.tri(A[k], A[k + 1], B[k + 1]); } }
  }
  // tramways, drawn first: lines and crossings lie on them
  for (const l of map.trams ?? []) { let run = 0; const side = l.map((_p, i): Spot => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], w = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / w, -(b[0] - a[0]) / w]; }); for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.01) continue; const steps = Math.max(1, Math.ceil(L / 6)), at = (t: number, k: number): V => [a[0] + (b[0] - a[0]) * t + (side[i - 1][0] * (1 - t) + side[i][0] * t) * k, a[1] + (b[1] - a[1]) * t + (side[i - 1][1] * (1 - t) + side[i][1] * t) * k, 0.006]; for (let s = 0; s < steps; s++) { const u = s / steps, v = (s + 1) / steps, q = at((u + v) / 2, 0); if (f(q[0], q[1]) < 0.2 || gone(q[0], q[1], 0)) continue; paint.at(a[0], a[1]).quad(at(u, -1.25), at(u, 1.25), at(v, 1.25), at(v, -1.25), [0, 0, 1], [-1.25, run + u * L, 1.25, run + v * L], [TRAM]); } run += L; } }
  // edge line, half a metre from the kerb
  const seen: number[][] = []; contour(field, 0.5, (a, b, c, d) => { seen.push([a, b, c, d]); });
  { const f2: Field = { ...field, v: field.v.map((v) => v - 0.5) }; for (const loop of rimOf(f2, 0.02, true)) for (let i = 1; i < loop.length; i++) { const p = loop[i - 1], q = loop[i], x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2; if (!gone(x, y, 0) && !crossing(x, y, -1) && !(quiet && lane(x, y)) && !(precinct.length && holy(x, y)) && !parking(x, y)) paint.strip(p, q, 0.13, 0.008, [PAINT]); } }
  void seen;

  // ---- paint: lane lines, stop lines, crossings, arrows
  const along = (l: Lane, off: number, from: number, to: number, dash: number, gap: number, w: number, kind: number): void => {
    const p = { x: 0, y: 0, psi: 0 }; for (let s = from; s < to; s += dash + gap) { const e = Math.min(to, s + dash); let last: Spot | null = null; for (let u = s; ; u = Math.min(e, u + 2.5)) { const m = Math.min(4, u, l.long - u), q: Spot = [0, 0]; for (const k of [-1, -0.5, 0, 0.5, 1]) { onLane(l, u + k * m, p); q[0] += (p.x + Math.cos(p.psi) * off) / 5; q[1] += (p.y - Math.sin(p.psi) * off) / 5; } // drawn as a soft bend, not from corner to corner
      if (last && !parking(q[0], q[1]) && !(precinct.length && holy(q[0], q[1])) && !crossing(q[0], q[1], 0.9) && !(map.scramble && Math.hypot(q[0] - map.scramble[0], q[1] - map.scramble[1]) < map.scramble[2])) paint.strip(last, q, w, 0.008, [kind]); last = q; if (u >= e) break; } }
  };
  net.lanes.forEach((l, i) => {
    if (l.turn || l.long < 5) return; if (quiet) { const p = onLane(l, l.long / 2, { x: 0, y: 0, psi: 0 }); if (lane(p.x, p.y)) return; } const wide = l.right >= 0 ? gapTo(l, net.lanes[l.right]) : l.left >= 0 ? gapTo(net.lanes[l.left], l) : 3.2, s = l.leaves >= 0 || l.enters >= 0;
    if (l.right >= 0) along(l, wide / 2, 0, l.long - (l.light >= 0 ? 14 : 0), 5, 5, 0.13, PAINT), l.light >= 0 && along(l, wide / 2, Math.max(0, l.long - 14), l.long, 14, 1, 0.13, PAINT);
    else { // the middle of a two-way street, painted once
      const p = onLane(l, l.long / 2, { x: 0, y: 0, psi: 0 }), other = net.lanes.findIndex((q, k) => k > i && !q.turn && q.right < 0 && q.long > 5 && Math.abs(q.long - l.long) < 25 && (() => { const m = onLane(q, q.long / 2, { x: 0, y: 0, psi: 0 }); return Math.hypot(m.x - p.x, m.y - p.y) < wide + 3 && Math.cos(m.psi - p.psi) < -0.8; })());
      if (other >= 0) along(l, wide / 2, 0, l.long, l.big ? 200 : 3, l.big ? 1 : 3, 0.14, l.big ? YELLOW : PAINT);
    }
    if (l.light >= 0) { const p = onLane(l, l.stop - 0.5, { x: 0, y: 0, psi: 0 }), c = Math.cos(p.psi), n = Math.sin(p.psi), h = wide / 2 - 0.05; paint.strip([p.x - c * h, p.y + n * h], [p.x + c * h, p.y - n * h], 0.42, 0.009, [PAINT]);
      const ways = new Set(l.next.map((k) => net.lanes[k].way)); if (l.stop > 24 && !s) arrow(paint, onLane(l, l.stop - 12, { x: 0, y: 0, psi: 0 }), ways); }
  });
  // lids, repairs and writing. One thing after the other along each lane, so that nothing lies on something else
  const stones = style === 'wood' || style === 'post' && quiet;
  const halts: number[] = [];
  net.lanes.forEach((l, i) => {
    if (l.turn || l.long < 16) return; let q = i * 0.7548; const luck = (): number => { q = (Math.sin(q * 91.7 + 3.1) * 4751.3) % 1; if (q < 0) q += 1; return q; }, p = { x: 0, y: 0, psi: 0 };
    const spot = (s: number, off: number): Spot => { onLane(l, s, p); return [p.x + Math.cos(p.psi) * off, p.y - Math.sin(p.psi) * off]; }, free = (s: number, off: number, r: number): boolean => { const [x, y] = spot(s, off); return !gone(x, y, 0) && !crossing(x, y, r) && f(x, y) > r + 0.25 && !(precinct.length && holy(x, y)) && !(stones && lane(x, y)) && !parking(x, y); };
    const lay = (s: number, off: number, wide: number, long: number, uv: [number, number, number, number], data: number[]): void => { onLane(l, s, p); const c = Math.cos(p.psi), n = Math.sin(p.psi), at = (u: number, v: number): V => [p.x + c * (off + u) + n * v, p.y - n * (off + u) + c * v, 0.0075]; paint.at(p.x, p.y).quad(at(-wide / 2, -long / 2), at(wide / 2, -long / 2), at(wide / 2, long / 2), at(-wide / 2, long / 2), [0, 0, 1], uv, data); };
    const node = net.lanes.filter((m) => !m.turn && m.node === l.node && m !== l), major = node.some((m) => m.big), end = onLane(l, l.long - 1, { x: 0, y: 0, psi: 0 }), halt = l.light < 0 && l.leaves < 0 && !l.big && l.next.length > 1 && (major || Math.abs(Math.cos(end.psi)) < 0.7) && l.long > 22;
    let last = l.long - (l.light >= 0 ? 22 : 4);
    if (halt && free(l.long - 0.9, 0, 0.4)) { halts.push(i); const h = Math.min(1.35, Math.max(0.8, f(...spot(l.long - 0.9, 0)) - 0.4)), a = spot(l.long - 0.9, -h), b = spot(l.long - 0.9, h); paint.strip(a, b, 0.4, 0.008, [PAINT]); if (free(l.long - 5.2, 0, 0.8)) { lay(l.long - 5.2, 0, 1.5, 5, [0, 1, 1, 0], [WORDS, 0]); last = l.long - 9; } }
    const limit = quiet && !l.big ? 1 : l.big ? 3 : 2, say = l.long > 70 && luck() < 0.6 ? 12 + luck() * (l.long * 0.4) : -1;
    if (say > 0 && free(say, 0, 0.9)) lay(say, 0, 1.35, 4.6, [0, 1, 1, 0], [WORDS, limit]);
    for (let s = 3 + luck() * 12; s < last;) {
      const what = luck(), room = Math.min(2.3, 2 * (f(...spot(s, 0)) - 0.6)); let long = 1;
      if (what < 0.5) { const off = (luck() - 0.5) * 1.3; if (Math.abs(s - say) > 4 && free(s, off, 0.45)) lay(s, off, 0.68, 0.68, [-1, -1, 1, 1], [LID]); }
      else { long = 2.2 + luck() * (what > 0.85 ? 13 : 5); const w = what > 0.85 ? 0.75 : 1 + luck() * Math.max(0, room - 1), off = (luck() - 0.5) * Math.max(0, room - w), m = s + long / 2, bend = Math.abs(Math.sin(onLane(l, Math.min(l.long, s + long), p).psi - onLane(l, s, p).psi)); if (room > 1 && s + long < last && bend < 0.03 && Math.abs(m - say) > long / 2 + 3.5 && free(s, off, w / 2) && free(m, off, w / 2) && free(s + long, off, w / 2)) lay(m, off, w, long, [0, 0, w, long], [REPAIR, w, long, luck()]); }
      s += long + 5 + luck() * (l.big ? 24 : 15);
    }
  });
  // bars lie along the way of the cars, so across the way of the people
  for (const w of map.walks) {
    const a = w[0], b = w[w.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 2.5) continue; const big = map.scramble && Math.hypot((a[0] + b[0]) / 2 - map.scramble[0], (a[1] + b[1]) / 2 - map.scramble[1]) < 9, wide = big ? 7 : l > 14 ? 4.4 : 3.6;
    let run = 0; for (let i = 1; i < w.length; i++) { const p = w[i - 1], q = w[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L; for (let t = run ? 0.95 - run : 0; t < L; t += 0.95) { const X = p[0] + ux * t, Y = p[1] + uy * t; if (gone(X, Y)) continue; let from = -wide / 2, to = wide / 2; while (from < to && f(X - uy * from, Y + ux * from) < 0.3) from += 0.3; while (to > from && f(X - uy * to, Y + ux * to) < 0.3) to -= 0.3; if (to - from > 0.8) paint.strip([X - uy * from, Y + ux * from], [X - uy * to, Y + ux * to], 0.46, 0.0102, [PAINT]); } run = (run + L) % 0.95; }
  }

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

  /** what stands and hangs at the back of a town house: doors with a lamp, air conditioners, pipes, meters, crates */
  const back = (a: Spot, b: Spot, l: number, n: Spot, first: number, tall: number): void => {
    const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, A = Math.atan2(n[0], n[1]), at = (t: number, o: number): Spot => [a[0] + ux * t + n[0] * o, a[1] + uy * t + n[1] * o], GREY = [0.36, 0.36, 0.34, 0.3]; metal.at(a[0], a[1]); glow.at(a[0], a[1]); let door = 0;
    for (const t of [0.35, l - 0.35]) if (rnd.next() < 0.6) { const q = at(t, 0.09); metal.pipe([q[0], q[1], 0], [q[0], q[1], tall - 0.3], 0.055, 6, GREY); }
    for (let t = 1.3; t < l - 1; t += rnd.range(1.7, 3.4)) { const k = rnd.next(), unit = (h: number): void => { const q = at(t, 0.28); metal.box(q[0], q[1], h, A, 0.86, 0.34, 0.62, [0.5, 0.5, 0.47, 0.2], true); const g = at(t - 0.1, 0.46); metal.box(g[0], g[1], h + 0.07, A, 0.48, 0.02, 0.48, [0.09, 0.09, 0.09, 0.2]); };
      if (k < 0.3 && door < 2) { door++; const q = at(t, 0.04), c = [[0.16, 0.17, 0.17, 0.4], [0.2, 0.13, 0.08, 0.3], [0.09, 0.15, 0.14, 0.4]][Math.floor(rnd.next() * 3)]; metal.box(q[0], q[1], 0, A, 1.02, 0.1, 2.14, [0.3, 0.3, 0.29, 0.4]); const d = at(t, 0.075); metal.box(d[0], d[1], 0.02, A, 0.88, 0.08, 2.04, c); const e = at(t + 0.34, 0.14); metal.box(e[0], e[1], 1, A, 0.03, 0.05, 0.16, [0.6, 0.6, 0.6, 0.8]); const m = at(t, 0.16); glow.box(m[0], m[1], 2.36, A, 0.26, 0.14, 0.13, [1, 0.9, 0.72, 9], true); const r = at(t, 1.2); sources.push({ x: r[0], y: r[1], h: 2.2, c: [1, 0.88, 0.68], power: 0.13 }); }
      else if (k < 0.55) { unit(0.12); if (rnd.next() < 0.4) unit(0.8); } else if (k < 0.72 && first > 3.4) unit(2.5);
      else if (k < 0.82) { const q = at(t, 0.12); metal.box(q[0], q[1], 1.25, A, 0.5, 0.2, 0.72, GREY); metal.pipe([q[0], q[1], 1.95], [q[0], q[1], first], 0.03, 6, GREY); }
      else if (k < 0.92) for (let i = 0; i < 3; i++) { const q = at(t + rnd.range(-0.5, 0.5), 0.35); metal.box(q[0], q[1], i > 1 ? 0.32 : 0, A + rnd.range(-0.1, 0.1), 0.52, 0.36, 0.31, [[0.42, 0.2, 0.03, 0.2], [0.03, 0.12, 0.3, 0.2], [0.35, 0.03, 0.03, 0.2]][Math.floor(rnd.next() * 3)], true); }
    }
  };

  // ---- houses
  const trifle = new Pile('trifle', -4, 75), things = new Rng(map.houses.length * 17 + 3), put = (p: Spot, n: Spot, w: number, y0: number, hh: number, c: Cell, o: number, bright: number): void => board(sign, p, n, w, y0, hh, c, o, bright), small = (q: Spot[]): boolean => { let s = 0; q.forEach((a, i) => { const b = q[(i + 1) % q.length]; s += a[0] * b[1] - b[0] * a[1]; }); return s / 2 < (style === 'post' ? 1100 : 420); };
  for (const m of map.marks ?? []) { const a = m[3] * Math.PI / 180; if (m[0] === 'castle') castle(homes, m[1], m[2], a); if (m[0] === 'tower') steelTower(homes, m[1], m[2], a, m[4], m[5]); if (m[0] === 'wheel') wheel(homes, m[1], m[2], a, m[4]);
    const name = (at: Spot, n: Spot, w: number, y0: number, c: Cell, o: number, bright: number): void => board(sign, at, n, w, y0, w / 4, c, o, bright);
    if (m[0] === 'redgate') redGate(homes, name, PLACES[0], m[1], m[2], a, m[4]); if (m[0] === 'mintgate') mintGate(homes, name, PLACES[1], m[1], m[2], a, m[4]); if (m[0] === 'clock') clockTower(homes, m[1], m[2], a, m[4]);
    const script = { lanterns: LANTERNS, plaque: PLAQUE, upright: UPRIGHT }; if (m[0] === 'thunder') thunderGate(homes, sign, script, m[1], m[2], a); if (m[0] === 'treasure') treasureGate(homes, sign, script, m[1], m[2], a); if (m[0] === 'hall') greatHall(homes, sign, script, m[1], m[2], a); if (m[0] === 'fuji') mountFuji(homes, m[1], m[2], m[4]); if (m[0] === 'torii') bronzeGate(homes, (p, n, w, z, c, o, bright) => board(sign, p, n, w, z, w / c.wide, c, o, bright), m[1], m[2], a, m[5], m[4]); if (m[0] === 'skytower') skyTower(homes, m[1], m[2], a, m[4]); if (m[0] === 'pagoda') pagoda(homes, m[1], m[2], a);
    if (m[0] === 'mansei') for (const u of [-1, 1]) for (const v of [-1, 1]) { // the four stone pillars of the bridge, a lantern of yellow glass on each
      const x = m[1] + Math.cos(a) * u * m[4] + Math.sin(a) * v * m[5] / 2, y = m[2] - Math.sin(a) * u * m[4] + Math.cos(a) * v * m[5] / 2;
      for (const [w, z, hh] of [[2.1, 0, 1.3], [1.75, 1.3, 1.9], [1.5, 3.2, 1.5], [1.75, 4.7, 0.25]]) concrete.box(x, y, z, a, w, w, hh, [], true); glow.box(x, y, 4.95, a, 0.92, 0.92, 0.95, [1, 0.6, 0.2, 2.6]); for (const i of [-1, 1]) for (const j of [-1, 1]) concrete.box(x + Math.cos(a) * i * 0.55 + Math.sin(a) * j * 0.55, y - Math.sin(a) * i * 0.55 + Math.cos(a) * j * 0.55, 4.95, a, 0.28, 0.28, 0.95, []);
      concrete.box(x, y, 5.9, a, 2, 2, 0.22, [], true); concrete.box(x, y, 6.12, a, 1.35, 1.35, 0.35, []); concrete.box(x, y, 6.47, a, 0.6, 0.6, 0.4, []); for (const i of [-1, 1]) for (const [ox, oy] of [[i * 1.05, 0], [0, i * 1.05]]) { const X = x + Math.cos(a) * ox + Math.sin(a) * oy, Y = y - Math.sin(a) * ox + Math.cos(a) * oy; metal.box(X, Y, 3.5, a, 0.36, 0.36, 0.1, DARK, true); glow.box(X, Y, 3.6, a, 0.24, 0.24, 0.7, [1, 0.62, 0.25, 1.4]); metal.box(X, Y, 4.3, a, 0.4, 0.4, 0.12, DARK, true); }
      sources.push({ x, y, h: 5, c: [1, 0.62, 0.28], power: 0.7 }); }
    if (m[0] === 'crab') crab(homes, name, PLACES[3], m[1], m[2], a); if (m[0] === 'bridge') glassBridge(homes, floor, name, PLACES[2], m[1], m[2], a, m[4], m[5]); }
  if (map.ramps) stilts(homes, trifle, map.ramps, f);
  if (map.bays) { bays(homes, paint, concrete, map.bays, PAINT); (map.islands ?? []).forEach((p) => { const x = p.reduce((s, q) => s + q[0] / p.length, 0), y = p.reduce((s, q) => s + q[1] / p.length, 0), wide = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]); if (wide > 3) return; mast(homes, lamps, x, y, Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]) * -1); }); }
  for (const m of map.marks ?? []) { const a = m[3] * Math.PI / 180; if (m[0] === 'icetower') susukino(homes, ads, [m[1], m[2]]); if (m[0] === 'glasstower') glassTower(homes, m[1], m[2], a, m[4]);
    if (m[0] === 'rest') restHouse(homes, { shop, wall: (p, q, y0, y1, look) => { const [up, over, mw, mh] = FRONTS[look], l = Math.hypot(q[0] - p[0], q[1] - p[1]); front1.at(p[0], p[1]).quad([p[0], p[1], y0], [q[0], q[1], y0], [q[0], q[1], y1], [p[0], p[1], y1], [(q[1] - p[1]) / l, -(q[0] - p[0]) / l, 0], [0, 0, Math.max(1, Math.round(l / (mw / over))), Math.max(1, Math.round((y1 - y0) / (mh / up)))], [0.37, look, over, up]); }, board: (p, n, w, y0, h, c, o, bright) => board(sign, p, n, w, y0, h, c, o, bright), name: (room) => (SHOPS.find((s) => s.room === room) ?? SHOPS[0]).name, plate: PLACES[5], machines: VENDING }, m[1], m[2], a, m[5], m[4]); }
  if (map.marks?.some((m) => m[0] === 'thunder')) shopLanterns(homes, map.streets, (x, y) => !!houseAt(x, y, map.houses[0]));
  /** the street of shops below the mountain */
  const main = retro ? map.streets.filter((s) => s.n?.includes('139') && s.w < 5) : []; if (retro) arcades(homes, main, (x, y) => f(x, y) < -0.9 && !gone(x, y, -6) && !houseAt(x, y, map.houses[0]));
  /** no shop twice within a few minutes' walk, and no two of a kind next to each other */
  const known: { k: number; x: number; y: number }[] = [], other = (k: number, x: number, y: number): (typeof SHOPS)[number] => {
    let best = k, most = -1; for (let t = 0; t < SHOPS.length && most < 1; t++) { const j = (k + t * 7) % SHOPS.length; let free = 1; for (const q of known) { const d = Math.hypot(q.x - x, q.y - y); if (q.k === j) free = Math.min(free, d / 130); else if (SHOPS[q.k].room === SHOPS[j].room) free = Math.min(free, d / 42); } if (free > most) { most = free; best = j; } }
    known.push({ k: best, x, y }); return SHOPS[best]; };
  /** the pale corner house under the clock */
  const clock = map.marks?.find((m) => m[0] === 'clock');
  for (const [no, h] of map.houses.entries()) {
    const mx = h.p.reduce((a, p) => a + p[0], 0) / h.p.length, my = h.p.reduce((a, p) => a + p[1], 0) / h.p.length; if (gone(mx, my, -8)) continue;
    let p = h.p, base = h.y ?? 0; const deep = (q: Spot[]): number => { let m = -99; q.forEach((a, i) => { const b = q[(i + 1) % q.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3); for (let k = 0; k < n; k++) m = Math.max(m, f(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)); }); return m; };
    // real walls stand behind the kerb. Where the street was made a little wider, the house steps back
    if (deep(p) > -1.3) { if (h.over || f(mx, my) > 1) { if (!h.over && h.h < 13) continue; base = Math.max(base, 6.4); } /* a small house in the middle of the road is a slip of the map */ else { p = p.map((q): Spot => { let [x, y] = q; for (let k = 0; k < 24 && f(x, y) > -1.4; k++) { const gx = f(x + 1, y) - f(x - 1, y), gy = f(x, y + 1) - f(x, y - 1), l = Math.hypot(gx, gy); if (l < 0.05) break; x -= gx / l * 0.35; y -= gy / l * 0.35; } return [x, y]; }); if (deep(p) > 0.4) continue; } }
    if (h.h - base < 2.6) { if (base > 6) base = h.h - 2.6; else continue; }
    if (style === 'port' && !base) { depot(homes, shop, p, Math.max(8, Math.min(15, h.h)), (no * 0.6180339) % 1, f); walls.flat(p, Math.max(8, Math.min(15, h.h)), [0.3, 9, 3, 1], [0.3, 0.31, 0.32]); continue; }
    const seed = (no * 0.6180339) % 1, stone1 = !!clock && inside(h.p, clock[1], clock[2]);
    if (map.marks?.some((m) => Math.hypot(mx - m[1], my - m[2]) < (m[0] === 'castle' ? 150 : m[5] * 0.6))) continue;
    const shops = retro && main.some((s) => s.p.some((b, i) => { if (!i) return false; const a = s.p[i - 1], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((mx - a[0]) * dx + (my - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(mx - a[0] - dx * t, my - a[1] - dy * t) < 19; }));
    if (!shops && quiet && !base && !h.k && (h.h < 15 || style === 'post') && small(p)) { let best: { a: Spot; b: Spot; n: Spot; l: number; w: number } | null = null; p.forEach((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 2) return; const n: Spot = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], w = f((a[0] + b[0]) / 2 + n[0], (a[1] + b[1]) / 2 + n[1]); if (!best || w > best.w) best = { a, b, n, l, w }; }); if (map.snow && style === 'post' && gassho(homes, snow, p, seed, (x, y) => f(x, y) > -9 && !houseAt(x, y, h))) continue; if (oldHouse(noble(mx, my) ? { ...homes, sign: undefined } : homes, p, Math.min(8.6, h.h), seed, noble(mx, my) ? 'post' : style, best, (x, y) => f(x, y) > -7 && !houseAt(x, y, h))) continue; }
    const tall = h.h, tower = tall > 60, flats = !tower && tall < 34 && seed * 7 % 1 < 0.28, kind = tower ? 1 : flats ? 0 : tall > 24 || seed * 13 % 1 < 0.45 ? 1 : 2, tint = TINTS[Math.floor(seed * 97) % TINTS.length], fh = kind === 1 ? 3.9 : 3.3, first = base > 0 ? base : Math.min(style === 'suburb' ? 3.1 : 4.3, tall - 0.4), info = (l: number): number[] => [Math.floor(seed * 4096) / 4096, kind, fh, l];
    const glassy = h.k === 'glass' || h.k === 'front' || (tower && seed * 29 % 1 < 0.5);
    const luck = seed * 47 % 1, photo = luck > 0.86 ? -1 : tower ? [0, 1, 4, 5][Math.floor(luck * 4.6)] : tall > 20 ? [1, 3, 4, 5, 6, 7, 2, 0][Math.floor(luck * 9.2)] : [6, 7, 2, 7, 6, 1, 3][Math.floor(luck * 8)];
    let front: { a: Spot; b: Spot; l: number; n: Spot; w: number } | null = null;
    let along0 = 0; p.forEach((a, i) => {
      const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (i) along0 += Math.hypot(a[0] - p[i - 1][0], a[1] - p[i - 1][1]); if (l < 0.3) return; const nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, X = (a[0] + b[0]) / 2, Y = (a[1] + b[1]) / 2, next = l < 60 ? houseAt(X + nx * 0.9, Y + ny * 0.9, h) : undefined;
      const from = next ? Math.max(first, Math.min(tall, quiet && next.h < 15 ? 0 : next.h)) : first; if (from < tall - 0.2) { if (stone1) { home.at(a[0], a[1]).quad([a[0], a[1], from], [b[0], b[1], from], [b[0], b[1], tall], [a[0], a[1], tall], [nx, ny, 0], [along0, 0, along0 + l, tall - from], [PALACE, 0.4, l, tall - from]); for (const z of [first, tall - 4.6, tall - 0.5]) metal.box(X + nx * 0.2, Y + ny * 0.2, z, Math.atan2(b[0] - a[0], b[1] - a[1]), 0.7, l + 0.5, 0.5, [0.6, 0.55, 0.46, -0.5], true); } else if (glassy && !next) glass.at(a[0], a[1]).quad([a[0], a[1], from], [b[0], b[1], from], [b[0], b[1], tall], [a[0], a[1], tall], [nx, ny, 0], [0, from, l, tall], [seed, h.k === 'front' ? 4 : 2, 4.1, h.k === 'front' ? 0.62 : 0.4]); else if (photo >= 0) { const [up, over, mw, mh] = FRONTS[photo], u = Math.max(1, Math.round(l / (mw / over))), v = Math.max(1, Math.round((tall - from) / (mh / up))); front1.at(a[0], a[1]).quad([a[0], a[1], from], [b[0], b[1], from], [b[0], b[1], tall], [a[0], a[1], tall], [nx, ny, 0], [0, 0, u, v], [seed, photo, over, up]); } else walls.wall(a, b, from, tall, info(l), tint); }
      if (next && next.h >= first) return; if (base > 0) return;
      const near = f(X + nx * 1.5, Y + ny * 1.5), open = !quiet && l > 4 && ![3, 7, 11].some((o) => houseAt(X + nx * o, Y + ny * o, h)), faces = (near > -8.9 && l > 1.15) || open; // looks onto a street or a square
      if (!faces) { walls.wall(a, b, 0, first, [info(l)[0], 8, fh, l], tint); if (l > 3 && !houseAt(X + nx * 1.6, Y + ny * 1.6, h)) back(a, b, l, [nx, ny], first, tall); return; }
      if (style === 'post' || (quiet && lane(X + nx * 2, Y + ny * 2))) { if (style === 'suburb') houseWall(front1, a, b, [nx, ny], 0, first, seed, [8, 12, 10, 9][Math.floor(seed * 37) % 4], i, l > 5); else home.at(a[0], a[1]).quad([a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], first], [a[0], a[1], first], [nx, ny, 0], [0, 0, l, first], [MACHIYA, seed, l, first]); if (style !== 'suburb') { canopy(home, a, b, [nx, ny], 3.05, 0.95, seed); sources.push({ x: X + nx * 1.7, y: Y + ny * 1.7, h: 2.2, c: [1, 0.66, 0.34], power: 0.13 * Math.min(1.5, l / 6) }); } if (!front || near > front.w) front = { a, b, l, n: [nx, ny], w: near }; return; }
      const n = Math.max(1, Math.round(l / 6.5)), long = l / n, round = l < 2.6 ? SHOPS[Math.floor(seed * 9973) % SHOPS.length] : null, lit = tower ? 0.8 : 1;
      for (let k = 0; k < n; k++) {
        const A: Spot = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], B: Spot = [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n], trade = round ?? other(Math.floor(rnd.next() * SHOPS.length), (A[0] + B[0]) / 2, (A[1] + B[1]) / 2), shut = rnd.next() < 0.1 + (1 - lit) * 0.3, high = first - 0.75, own = [Math.floor(rnd.next() * 1000) / 1000, long, high, shut ? -1 : trade.room];
        shop.at(A[0], A[1]).quad([A[0], A[1], 0], [B[0], B[1], 0], [B[0], B[1], high], [A[0], A[1], high], [nx, ny, 0], [0, 0, long, high], own);
        const c = [3, 4, 5, 7, 14].includes(trade.room) ? [1, 0.8, 0.56] : [0.97, 0.97, 0.95]; if (!shut) sources.push({ x: (A[0] + B[0]) / 2 + nx * 1.6, y: (A[1] + B[1]) / 2 + ny * 1.6, h: 2.2, c, power: 0.2 * lit * Math.min(1.4, long / 5) });
        // name of the shop above its window
        const name = trade.name, w = Math.min(long - 0.3, 0.62 * name.wide), M: Spot = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; walls.wall(A, B, high, first, [info(l)[0], 8, fh, long], shut ? [0.08, 0.08, 0.085] : tint);
        if (!shut && w > 2) board(sign, M, [nx, ny], w, high + 0.06, 0.6, name, 0.09, 0.85);
        if (!shut && near > -9.5) shopThings({ ...homes, metal: trifle, rnd: things }, trifle, put, A, B, [nx, ny], long, high, trade.room, -f(M[0], M[1]));
      }
      if (!front || near + Math.min(l, 14) * 0.2 > front.w) front = { a, b, l, n: [nx, ny], w: near + Math.min(l, 14) * 0.2 };
    });
    walls.flat(p, tall, [seed, 9, 3, 1], tint); if (base > 0) walls.flat(p, base, [seed, 8, 3, 1], tint, true);
    // machines on the roof, seen from the highway and against the sky
    for (let k = 0; k < Math.min(4, 1 + tall / 14); k++) { const x = mx + rnd.range(-4, 4), y = my + rnd.range(-4, 4); if (inside(p, x, y) && inside(p, x + 2, y + 2) && inside(p, x - 2, y - 2)) walls.box(x, y, tall, seed * 6, rnd.range(1.6, 3.2), rnd.range(1.4, 2.6), rnd.range(1.2, 3), [seed, 7, 3, 2], [0.3, 0.3, 0.3]); }
    // houses at the canal turn their boards to the water
    if (canals.length && map.style === 'canal' && !base && tall > 9) p.forEach((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 4) return; const n: Spot = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], X = (a[0] + b[0]) / 2, Y = (a[1] + b[1]) / 2, d = wet(X + n[0] * 4, Y + n[1] * 4), d0 = wet(X, Y); if (d0 > 13 || d > d0 - 3) return; const far = Math.abs(X - (map.heart ?? 0)); if (far > 190 || rnd.next() < far / 260) return;
      const c = advert(rnd), w = Math.min(l * 0.92, (tall - 4) * c.wide, 22), hh = w / c.wide, y0 = Math.max(3.4, tall - hh - rnd.range(0.4, 2)); board(sign, [X, Y], n, w, y0, hh, c, 0.3, 0.85); if (y0 > 9) { const c2 = advert(rnd), w2 = Math.min(w, (y0 - 4) * c2.wide); board(sign, [X, Y], n, w2, 3.8, w2 / c2.wide, c2, 0.3, 0.8); } sources.push({ x: X + n[0] * 5, y: Y + n[1] * 5, h: 9, c: [1, 0.85, 0.75], power: 0.5 }); });
    const s = front as { a: Spot; b: Spot; l: number; n: Spot; w: number } | null; if (!s || base > 0) continue;
    // signs: near the great crossing on most houses, further off on few
    const M: Spot = [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2], q = map.scramble, away = q ? Math.hypot(M[0] - q[0], M[1] - q[1]) : 200, busy = widest(s.a[0] + s.n[0] * 6, s.a[1] + s.n[1] * 6), share = map.signs ?? 0.4, busyAt = map.busyAt, lively = busyAt && Math.hypot(M[0] - busyAt[0], (M[1] - busyAt[1]) * 3) < 150 ? 0.85 : q ? Math.max(share * 0.35, Math.min(1, 1.12 - away / 260)) : share, ux = (s.b[0] - s.a[0]) / s.l, uy = (s.b[1] - s.a[1]) / s.l;
    const lit = (w: number, y0: number, hh: number): void => { sources.push({ x: M[0] + s.n[0] * 5, y: M[1] + s.n[1] * 5, h: Math.min(11, y0 + hh / 2), c: [1, 0.92, 0.86], power: Math.min(0.5, w * hh * 0.004) }); };
    if (rnd.next() < lively && tall > 10 && !tower && !glassy) { // lit boxes stacked at one end of the front, as high as the house goes
      const e = rnd.next() < 0.5 ? 0.6 : s.l - 0.6, x = s.a[0] + ux * e, y = s.a[1] + uy * e, w = rnd.range(0.95, 1.45), end = Math.min(tall - 1.2, away < 170 ? 24 : 13); let at = rnd.range(4.6, 5.6), n = 0;
      while (at < end - 0.8 && n < 9) { if (rnd.next() < 0.3 && end - at > w * 4.8) { const hh = w * 768 / 160; blade(sign, metal, [x, y], s.n, w, at, hh, TALL[Math.floor(rnd.next() * TALL.length)]); at += hh + 0.12; } else { blade(sign, metal, [x, y], s.n, w, at, w, SMALL[Math.floor(rnd.next() * SMALL.length)]); at += w + 0.08; } n++; if (rnd.next() < 0.12) break; }
      sources.push({ x: x + s.n[0] * 1.6, y: y + s.n[1] * 1.6, h: 5, c: [1, 0.72, 0.6], power: 0.2 + n * 0.03 });
    }
    const roofAd = (w: number, hh: number): void => { const c = map.girders && rnd.next() < 0.7 ? ELECTRIC[Math.floor(rnd.next() * 16)] : advert(rnd, 0.9), y0 = tall + 0.9, a = Math.atan2(s.n[0], s.n[1]), X = M[0] - s.n[0] * 0.7, Y = M[1] - s.n[1] * 0.7; metal.box(X, Y, y0 - 0.1, a, w + 0.3, 0.7, hh + 0.2, DARK, true); board(sign, [X, Y], s.n, w, y0, hh, c, 0.37, 0.95); for (const k of [-1, 0, 1]) metal.box(X + ux * k * w * 0.42, Y + uy * k * w * 0.42, tall, a, 0.14, 0.5, 0.9, DARK); lit(w, 9, hh); };
    if (h.k === 'ads') { // the front is hardly to be seen for boards
      const cols = Math.max(1, Math.round(s.l / 5)), cw = s.l / cols; for (let i = 0; i < cols; i++) for (let y0 = 4.6; y0 < tall - 2;) { const c = map.girders && rnd.next() < 0.6 ? ELECTRIC[Math.floor(rnd.next() * 16)] : rnd.next() < 0.55 ? advert(rnd) : SMALL[Math.floor(rnd.next() * SMALL.length)], w = Math.min(cw - 0.3, map.girders && c.wide < 1.1 ? 2.6 : 99, (tall - y0 - 0.5) * c.wide), hh = w / c.wide; if (hh < 0.8) break; if (rnd.next() < 0.8) board(sign, [s.a[0] + ux * cw * (i + 0.5), s.a[1] + uy * cw * (i + 0.5)], s.n, w, y0, hh, c, 0.24, 0.9); y0 += hh + rnd.range(0.15, 1.3); }
      roofAd(Math.min(9, s.l * 0.95), Math.min(4.5, s.l * 0.47)); lit(s.l, 6, tall * 0.5);
    } else if (h.k === 'front' && q) { // the glass tower on the crossing: two screens one above the other, a band of light under the roof
      const dx = q[0] - mx, dy = q[1] - my, L = Math.hypot(dx, dy), n: Spot = [dx / L, dy / L]; let far = -1e9; for (const c of p) far = Math.max(far, (c[0] - mx) * n[0] + (c[1] - my) * n[1]); const C: Spot = [mx + n[0] * far, my + n[1] * far];
      for (const [w, y0, hh, kind] of [[17, 13.5, 10.2, 0], [15, 26.5, 7.4, 0], [16, tall - 4.6, 2.4, 2]]) { metal.box(C[0] - n[0] * 0.1, C[1] - n[1] * 0.1, y0 - 0.2, Math.atan2(n[0], n[1]), w + 0.4, 0.5, hh + 0.4, DARK, true); face(screen, C, n, w, y0, hh, 0.22, [rnd.next(), w, hh, kind]); }
      sources.push({ x: C[0] + n[0] * 12, y: C[1] + n[1] * 12, h: 11, c: [0.82, 0.9, 1], power: 1.5 });
    } else if (h.k === 'screens' || (q && away < 62 && s.l > 8 && tall > 15 && (q[0] - M[0]) * s.n[0] + (q[1] - M[1]) * s.n[1] > away * 0.4)) {
      const w = Math.min(s.l * 0.86, 15), hh = Math.min(w * 0.62, tall * 0.4), y0 = Math.min(tall - hh - 1.5, 9); metal.box(M[0] + s.n[0] * 0.14, M[1] + s.n[1] * 0.14, y0 - 0.25, Math.atan2(s.n[0], s.n[1]), w + 0.5, 0.3, hh + 0.5, DARK); face(screen, M, s.n, w, y0, hh, 0.35, [rnd.next(), w, hh, 0]); sources.push({ x: M[0] + s.n[0] * 8, y: M[1] + s.n[1] * 8, h: 9, c: [0.75, 0.85, 1], power: 0.8 });
      if (tall < 60) roofAd(Math.min(12, s.l * 0.9), 5);
    } else if (h.k === 'round') { for (const [w, y0, k] of [[3.4, 7, 1], [3.4, 7, 7], [3.4, 7, 13]]) { const i = k; board(sign, [s.a[0] + ux * s.l * (0.2 + (i % 5) * 0.2), s.a[1] + uy * s.l * (0.2 + (i % 5) * 0.2)], s.n, w, y0, w * 4.8, TALL[i], 0.2, 1); } roofAd(Math.min(12, s.l), 5); lit(12, 8, 16); }
    else if (tall > 12 && tall < 60 && s.l > 5) { if (rnd.next() < lively * 0.55) { const c = advert(rnd), w = Math.min(s.l * 0.85, 9), hh = w / c.wide; board(sign, M, s.n, w, tall - hh - 0.8, hh, c, 0.25, 0.8); lit(w, tall - hh, hh); } else if (rnd.next() < lively * 0.5) { const c = POSTERS[Math.floor(rnd.next() * 16)], w = Math.min(s.l * 0.5, (tall - 7) / 2.1, 6), e = (rnd.range(0.35, 0.65) - 0.5) * (s.l - w); if (w > 1.8) { const X: Spot = [M[0] + ux * e, M[1] + uy * e], y0 = Math.max(5.2, tall - w * 2 - 1.5); metal.box(X[0] + s.n[0] * 0.1, X[1] + s.n[1] * 0.1, y0 - 0.15, Math.atan2(s.n[0], s.n[1]), w + 0.3, 0.24, w * 2 + 0.3, DARK); board(sign, X, s.n, w, y0, w * 2, c, 0.25, 0.85); lit(w, y0, w * 2); } } else if (rnd.next() < lively * 0.5) roofAd(Math.min(10, s.l * 0.9), Math.min(4.6, s.l * 0.42)); }
    // every other side that looks at the great crossing carries screens, posters and boards as well
    if (q && away < 95 && tall > 12 && h.k !== 'front') p.forEach((a, i) => {
      const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 5) return; const n: Spot = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], C: Spot = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dx = q[0] - C[0], dy = q[1] - C[1], D = Math.hypot(dx, dy); if (D > 95 || (dx * n[0] + dy * n[1]) / D < 0.35 || houseAt(C[0] + n[0] * 5, C[1] + n[1] * 5, h) || (Math.hypot(C[0] - M[0], C[1] - M[1]) < 1 && (h.k || D < 62 && s.l > 8 && tall > 15))) return;
      const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, A = Math.atan2(n[0], n[1]); let y0 = 5.2, turn = Math.floor(rnd.next() * 3);
      while (y0 < Math.min(tall, 38) - 3) { const room = Math.min(tall, 38) - y0 - 0.6;
        if (turn % 3 === 0 && l > 8) { const w = Math.min(l * 0.9, 16, room * 2), hh = w / 2; metal.box(C[0] + n[0] * 0.12, C[1] + n[1] * 0.12, y0 - 0.15, A, w + 0.35, 0.28, hh + 0.3, DARK); face(screen, C, n, w, y0, hh, 0.32, [rnd.next(), w, hh, 0]); y0 += hh + 1; sources.push({ x: C[0] + n[0] * 9, y: C[1] + n[1] * 9, h: 9, c: [0.85, 0.9, 1], power: 0.6 }); }
        else if (turn % 3 === 1) { const w = Math.min(4.2, room / 2, l * 0.45), k = Math.max(1, Math.floor(l * 0.95 / (w + 0.4))); if (w < 1.6) break; for (let j = 0; j < k; j++) { const t = (j - (k - 1) / 2) * (w + 0.4); board(sign, [C[0] + ux * t, C[1] + uy * t], n, w, y0, w * 2, POSTERS[Math.floor(rnd.next() * 16)], 0.2, 0.92); } y0 += w * 2 + 0.8; }
        else { const w = Math.min(6.4, room * 2, l * 0.92), k = Math.max(1, Math.floor(l * 0.97 / (w + 0.3))); for (let j = 0; j < k; j++) { const t = (j - (k - 1) / 2) * (w + 0.3); board(sign, [C[0] + ux * t, C[1] + uy * t], n, w, y0, w / 2, advert(rnd), 0.2, 0.92); } y0 += w / 2 + 0.6; }
        turn++; if (y0 > 16 && rnd.next() < 0.3) break; }
      lit(l, 8, 12);
    });
    if (rnd.next() < 0.2 && busy < 5) { const e = rnd.range(0.2, 0.8) * s.l, x = s.a[0] + ux * e + s.n[0] * 0.45, y = s.a[1] + uy * e + s.n[1] * 0.45; if (f(x, y) < -0.8) { metal.box(x, y, 0, Math.atan2(s.n[0], s.n[1]), 1.02, 0.72, 1.86, [0.6, 0.6, 0.61, -0.6]); board(sign, [x, y], s.n, 1, 0.03, 1.83, VENDING[Math.abs(Math.round(x * 7)) % 2], 0.375, 1); sources.push({ x: x + s.n[0], y: y + s.n[1], h: 1.4, c: [0.9, 0.96, 1], power: 0.06 }); } }
  }

  /** nothing grows on the railway */
  const onRails = (x: number, y: number): boolean => !!map.track?.some((b, i) => { if (!i) return false; const a = map.track![i - 1], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) < 3.4; });
  // ---- trees along the wide streets and where the map has them; poles and wires in the narrow ones
  const sorts: Record<number, string> = {}, trees: number[][] = [], treeLight: number[][] = [], plant = (x: number, y: number, size: number): void => { if (precinct.some((m) => Math.hypot(x - m[1], y - m[2]) < GROUNDS[m[0]] * 0.75) || f(x, y) > -0.9 || (map.sea && (wet(x, y) < 9 || onRails(x, y))) || gone(x, y, -8) || houseAt(x, y, map.houses[0]) || [[2.2, 0], [-2.2, 0], [0, 2.2], [0, -2.2]].some(([a, b]) => houseAt(x + a, y + b, map.houses[0]))) return; let r = 0, g = 0, b = 0; for (const l of lamps) { const d = Math.hypot(l.x - x, l.y - y); if (d < 26) { const e = l.power * 9 / (d * d + 14); r += e * l.c[0]; g += e * l.c[1]; b += e * l.c[2]; } } trees.push([x, 0, -y, size, rnd.next() * 6.28, rnd.range(1, 1.35)]); treeLight.push([r + 0.1, g + 0.09, b + 0.07, rnd.next()]); };
  // squares: wherever paving lies far from every road and house, lamps, benches and trees in raised beds
  if (!quiet) { const beds: Spot[] = [], step = 11; let k = 0; for (let x = map.box[0]; x < map.box[2]; x += step) for (let y = map.box[1]; y < map.box[3]; y += step) { k++; if (inPark(x, y) || f(x, y) > -4.5 || lanes[Math.round((y - field.y0) / 2) * NW + Math.round((x - field.x0) / 2)] || gone(x, y, -8) || wet(x, y) < 7 || [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]].some(([a, b]) => houseAt(x + a, y + b, map.houses[0]))) continue;
    const kind = k % 3; metal.at(x, y); stone.at(x, y);
    if (kind === 0) { const c = [1, 0.86, 0.66]; metal.pipe([x, y, 0], [x, y, 3.9], 0.07, 8, DARK, 0.05); glow.pipe([x, y, 3.9], [x, y, 4.35], 0.13, 10, [...c, 7]); metal.pipe([x, y, 4.35], [x, y, 4.41], 0.24, 10, DARK); lamps.push({ x, y, h: 4.1, c, power: 0.55 }); halo.push([x, y, 4.15, ...c, 2]); }
    else if (kind === 1) { for (const [a, b, w, d] of [[0, 1.2, 2.8, 0.4], [0, -1.2, 2.8, 0.4], [1.2, 0, 0.4, 2], [-1.2, 0, 0.4, 2]]) concrete.box(x + a, y + b, 0, 0, w, d, 0.46, []); beds.push([x, y]); }
    else for (const o of [-1.1, 1.1]) { metal.box(x + o, y, 0.4, 0, 1.7, 0.42, 0.07, [0.12, 0.066, 0.035, 0.3]); for (const e of [-0.65, 0.65]) metal.box(x + o + e, y, 0, 0, 0.07, 0.36, 0.4, DARK); } }
    for (const [x, y] of beds) plant(x, y, 1); }
  for (const [x, y] of map.trees) plant(x, y, 1.25);
  if (!quiet) for (let x = map.box[0] - 30; x < map.box[2] + 30; x += 8.5) for (let y = map.box[1] - 30; y < map.box[3] + 30; y += 8.5) { const X = x + rnd.range(-3.4, 3.4), Y = y + rnd.range(-3.4, 3.4); if (!inPark(X, Y) || wet(X, Y) < 5) continue; const c = curl(X, Y);
    if (Math.abs(c) < 0.3) { if (rnd.next() < 0.5 && !gone(X, Y, -8)) { const k = [1, 0.86, 0.66]; metal.at(X, Y); metal.pipe([X, Y, 0], [X, Y, 3.7], 0.06, 8, DARK, 0.045); glow.pipe([X, Y, 3.7], [X, Y, 4.1], 0.12, 10, [...k, 7]); metal.pipe([X, Y, 4.1], [X, Y, 4.16], 0.22, 10, DARK); lamps.push({ x: X, y: Y, h: 3.9, c: k, power: 0.5 }); halo.push([X, Y, 3.95, ...k, 1.8]); } }
    else if (rnd.next() < 0.6) plant(X, Y, rnd.range(0.85, 1.5)); }
  // bushes, and a little tree in many gardens
  const bush = (x: number, y: number, size: number, look: number): void => { const n = trees.length; if (map.snow && look < 0.62) return; if (f(x, y) > -1.2 || houseAt(x, y, map.houses[0])) return; plant(x, y, size); if (trees.length > n) { trees[n][3] = size * 3.4; trees[n][1] = -0.08; sorts[n] = 'shrub'; treeLight[n][3] = look; } };
  { let run = 0; for (const [x, y, l] of hedges) { run += l; if (run < 0.95) continue; run = 0; bush(x, y, rnd.range(0.23, 0.3), rnd.next() * 0.55); } }
  for (const [x, y, size, up] of homes.pots ?? []) { const n = trees.length; trees.push([x, up - 0.02, -y, size * 3.4, rnd.next() * 6.28, rnd.range(0.9, 1.5)]); sorts[n] = 'shrub'; treeLight.push([0.5, 0.36, 0.2, rnd.next()]); }
  if (style === 'post') { let away = 40, made = 0; for (const s of map.streets) if (old(s)) for (let i = 1; i < s.p.length; i++) { const a = s.p[i - 1], b = s.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; for (let t = 2; t < l; t += 2) { away += 2; if (away < 70) continue; for (const k of [-1, 1]) { const o = s.w + 2.7, x = a[0] + ux * t + uy * k * o, y = a[1] + uy * t - ux * k * o; if ([[0, 0], [2.6, 0], [-2.6, 0], [0, 2.6], [0, -2.6]].some(([p, q]) => f(x + p, y + q) > (p || q ? 0.6 : -2) || houseAt(x + p, y + q, map.houses[0]))) continue; const A = Math.atan2(ux, uy); if (made++ % 3 === 1) noticeBoard(homes, x, y, Math.atan2(-uy * k, ux * k)); else waterWheel(homes, x, y, A); away = 0; break; } } } }
  if (style === 'suburb') for (const h of map.houses) { if (h.over || rnd.next() > 0.5) continue; const [a, b] = [h.p[0], h.p[1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = rnd.range(1.6, 2.8), t = rnd.next(), x = a[0] + (b[0] - a[0]) * t + (b[1] - a[1]) / l * o, y = a[1] + (b[1] - a[1]) * t - (b[0] - a[0]) / l * o; if (f(x, y) > -2 || f(x, y) < -30) continue; if (rnd.next() < 0.6) bush(x, y, rnd.range(0.16, 0.34), rnd.next()); else plant(x, y, rnd.range(0.42, 0.68)); }
  // a garden suburb: trees and hedges of the gardens hang over the walls
  if (map.leafy) for (const loop of rim) { let next = 6; for (let i = 1; i < loop.length; i++) { const a = loop[i - 1], b = loop[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; next < l; next += rnd.range(6, 12)) { const o = rnd.range(1.9, 2.8), x = a[0] + (b[0] - a[0]) * next / l + (b[1] - a[1]) / l * o, y = a[1] + (b[1] - a[1]) * next / l - (b[0] - a[0]) / l * o; if (!lane(x, y) || rnd.next() > map.leafy) continue; if (rnd.next() < 0.45) bush(x, y, rnd.range(0.24, 0.42), rnd.next()); else plant(x, y, rnd.range(0.7, 1.1)); } next -= l; } }
  for (const loop of rim) { let next = 9; for (let i = 1; i < loop.length; i++) { const a = loop[i - 1], b = loop[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; next < l; next += 15) { const x = a[0] + (b[0] - a[0]) * next / l + (b[1] - a[1]) / l * 1.5, y = a[1] + (b[1] - a[1]) * next / l - (b[0] - a[0]) / l * 1.5, w = widest(x, y); if (w > 6 && !crossing(x, y, 2) && rnd.next() < (map.green ?? 0.75)) plant(x, y, rnd.range(1, 1.35)); } next -= l; } }
  const wire = (a: V, b: V, sag: number): void => { let was = a; for (let i = 1; i <= 5; i++) { const t = i / 5, q: V = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - sag * 4 * t * (1 - t)]; metal.pipe(was, q, 0.018, 3, [0.02, 0.02, 0.022, 0]); was = q; } };
  if (style !== 'wood' && style !== 'post') for (const s of map.streets) if (s.w < 4.6 && !s.p.some((q) => noble(q[0], q[1]))) { let next = 7, last: V | null = null, lastX: Spot = [0, 0]; const side = (s.a + s.b) % 2 ? 1 : -1; for (let i = 1; i < s.p.length; i++) { const a = s.p[i - 1], b = s.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; for (; next < l; next += 27) {
    let o = s.w; const X = a[0] + ux * next, Y = a[1] + uy * next; while (o < s.w + 3 && f(X + uy * o * side, Y - ux * o * side) > -0.5) o += 0.2; const x = X + uy * o * side, y = Y - ux * o * side; if (o >= s.w + 3 || (precinct.length && holy(x, y)) || gone(x, y, -4) || houseAt(x, y, map.houses[0])) { last = null; continue; }
    concrete.pipe([x, y, 0], [x, y, 9.6], 0.15, 14, [], 0.11); const A = Math.atan2(ux, uy); metal.box(x, y, 8.7, A, 1.7, 0.09, 0.09, DARK); metal.box(x, y, 7.6, A, 1.2, 0.08, 0.08, DARK); if (rnd.next() < 0.5) metal.pipe([x + ux * 0.38, y + uy * 0.38, 6.3], [x + ux * 0.38, y + uy * 0.38, 7.3], 0.26, 10, [0.36, 0.37, 0.36, 0.2]); if (rnd.next() < 0.6) metal.box(x + ux * 0.2, y + uy * 0.2, 1.4, A, 0.42, 0.22, 1.5, [0.55, 0.55, 0.5, 0]);
    if (last) { for (const k of [-0.75, 0, 0.75]) wire([lastX[0] + uy * k, lastX[1] - ux * k, 8.85], [x + uy * k, y - ux * k, 8.85], 0.5); for (const k of [-0.4, 0.45]) wire([lastX[0] + uy * k, lastX[1] - ux * k, 7.7], [x + uy * k, y - ux * k, 7.7], 0.8); } last = [x, y, 8.85]; lastX = [x, y]; } next -= l; } }

  // ---- road signs
  const signs = new Pile('road-sign', -3), ends = (st: AreaMap['streets'][number]): { from: Spot; to: Spot; a: number; b: number } => { const p = st.f ? st.p : [...st.p].reverse(), n = p.length; return { from: p[0], to: p[n - 1], a: Math.atan2(p[1][0] - p[0][0], p[1][1] - p[0][1]), b: Math.atan2(p[n - 1][0] - p[n - 2][0], p[n - 1][1] - p[n - 2][1]) }; };
  if (style !== 'wood') streetSigns(homes, signs, { net, gates: map.gates.map((g) => g.name), depth: f, quiet, mirrors: style === 'suburb' || style === 'post', halts, closed: (x, y) => gone(x, y, -6) || parking(x, y) || (precinct.length > 0 && holy(x, y)) || !!houseAt(x, y, map.houses[0]), oneWay: map.streets.filter((st) => !(st.f && st.r) && Math.hypot(st.p[0][0] - st.p[st.p.length - 1][0], st.p[0][1] - st.p[st.p.length - 1][1]) > 26).map(ends), zebras: map.walks.filter((w) => w.length > 1 && !net.lights.some((l) => Math.hypot(l.x - w[0][0], l.y - w[0][1]) < 30)) });

  // ---- hills around the small towns
  if (quiet || style === 'castle') { const n = 72, mx = map.name === 'himeji' ? 0 : 0, tall = style === 'castle' ? 0.5 : style === 'suburb' ? (map.name === 'onomichi' || map.sea || old1 ? 0.6 : retro ? 0.3 : 0) : style === 'post' ? 1.5 : 1, fuji = map.marks?.find((m) => m[0] === 'fuji'), toFuji = fuji ? Math.atan2(fuji[1], fuji[2]) : 0; void mx;
    if (tall) for (const [R, H, k] of [[760, 90, 0.3], [1150, 230, 0.7]]) { let last: V[] = []; for (let i = 0; i <= n; i++) { const t = (i % n) / n * Math.PI * 2, h = H * tall * (fuji ? Math.min(1, Math.max(0.05, (Math.abs(Math.atan2(Math.sin(t - toFuji), Math.cos(t - toFuji))) - 0.75) * 2)) : 1) * (0.55 + 0.25 * Math.sin(t * 3 + k * 9) + 0.16 * Math.sin(t * 7 + k * 31) + 0.09 * Math.sin(t * 17 + k * 5) + 0.05 * Math.sin(t * 41)), x = Math.sin(t) * R, y = Math.cos(t) * R + (map.box[1] + map.box[3]) / 2, open = gates.some((g) => Math.abs(Math.atan2(Math.sin(Math.atan2(g.x, g.y - (map.box[1] + map.box[3]) / 2) - t), Math.cos(Math.atan2(g.x, g.y - (map.box[1] + map.box[3]) / 2) - t))) < 0.16) && k < 0.5 ? 0.12 : 1, now: V[] = [[x * 0.82, (y - (map.box[1] + map.box[3]) / 2) * 0.82 + (map.box[1] + map.box[3]) / 2, -4], [x, y, h * open]]; if (last.length && !(map.sea && Math.cos(t) < 0.12)) { home.at(x, y); home.quad(last[0], now[0], now[1], last[1], [-Math.sin(t) * 0.8, -Math.cos(t) * 0.8, 0.5], [i - 1, 0, i, 1], [HILL, k, 1, 1]); } last = now; } } }

  // ---- railways and city highways above the streets
  const span = (l: { p: Spot[] }, h: number, wide: number, thick: number, rail: boolean): void => {
    let next = 8; for (let i = 1; i < l.p.length; i++) {
      const a = l.p[i - 1], b = l.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.2) continue; const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, t = Math.atan2(b[0] - a[0], b[1] - a[1]); if (gone(x, y, -30) || x < map.box[0] - 60 || x > map.box[2] + 60 || y < map.box[1] - 60 || y > map.box[3] + 60) continue;
      concrete.box(x, y, h - thick, t, wide, L + 0.4, thick, [], true); for (const k of [-1, 1]) concrete.box(x + Math.cos(t) * k * (wide / 2 - 0.12), y - Math.sin(t) * k * (wide / 2 - 0.12), h, t, 0.24, L + 0.4, rail ? 1.1 : 1, []);
      if (rail && map.girders) for (let n = Math.max(1, Math.round(L / 1.6)), i2 = 0; i2 < n; i2++) { // over a street: plate girders of riveted green steel, a rib every stride
        const e = (i2 + 0.5) / n, px = a[0] + (b[0] - a[0]) * e, py = a[1] + (b[1] - a[1]) * e; if (f(px, py) < -4.5) continue; for (const k of [-1, 1]) { const X = px + Math.cos(t) * k * (wide / 2 + 0.05), Y = py - Math.sin(t) * k * (wide / 2 + 0.05), z = h - thick - 1.5; metal.box(X, Y, z, t, 0.1, L / n + 0.03, thick + 1.7, WEB); for (const y of [z - 0.05, z + thick + 1.65]) metal.box(X, Y, y, t, 0.46, L / n + 0.03, 0.07, STEEL, true); metal.box(X + Math.cos(t) * k * 0.14, Y - Math.sin(t) * k * 0.14, z, t, 0.24, 0.12, thick + 1.65, STEEL); } }
      for (; next < L; next += rail ? 14 : 26) { const px = a[0] + Math.sin(t) * next, py = a[1] + Math.cos(t) * next, d = f(px, py); if (d > -0.9) continue; concrete.box(px, py, 0, t, rail ? 1.1 : 2.2, rail ? 1.1 : 2, h - thick, []); if (!rail) concrete.box(px, py, h - thick - 1.4, t, wide * 0.92, 2, 1.4, [], true); } next -= L;
      if (!rail) for (let s = 6; s < L; s += 24) { const px = a[0] + Math.sin(t) * s, py = a[1] + Math.cos(t) * s; glow.box(px, py, h - thick - 0.06, t, 0.22, 1.2, 0.05, [1, 0.9, 0.72, 16], true); sources.push({ x: px, y: py, h: 8, c: [1, 0.88, 0.7], power: 0.35 }); }
    }
  };
  /* where the line runs on the ground, its few metres of bridge would stand alone */ const viaduct = map.rails.some((r) => r.layer > 0 && r.p.reduce((l, q, i) => i ? l + Math.hypot(q[0] - r.p[i - 1][0], q[1] - r.p[i - 1][1]) : 0, 0) > 26); if (viaduct) for (const r of map.rails) if (r.layer > 0) span(r, 7.6 + (r.layer - 1) * 5, 4.4, 1.1, true); for (const d of map.decks) if (d.layer > 0) span(d, 7 + d.layer * 3.2, (d.lanes || 1) * 3.4 + 2.6, 1.9, false);
  // rows of windows of a train that waits above the street
  if (viaduct) for (const r of map.rails) if (r.layer > 0 && r.p.length > 1 && rnd.next() < 0.5) { const i = Math.max(1, r.p.length >> 1), a = r.p[i - 1], b = r.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[0] - a[0], b[1] - a[1]); for (let s = 10; s + 10 < Math.min(L, 90); s += 20) walls.box(a[0] + Math.sin(t) * s, a[1] + Math.cos(t) * s, 8.1 + (r.layer - 1) * 5, t, 2.9, 19.4, 2.7, [0.3, 1, 2.7, 19], [0.5, 0.52, 0.52]); }

  if (map.girders) { // a train of the yellow line stands on the bridge over the widest street
    let best = 9, line: { p: Spot[]; layer: number } | null = null, mid = 0; const [X0, Y0] = map.girders; for (const r of map.rails) if (r.layer === 2) { let run = 0; for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s < L; s += 2) { const d = Math.hypot(a[0] + (b[0] - a[0]) * s / L - X0, a[1] + (b[1] - a[1]) * s / L - Y0); if (d < best) { best = d; line = r; mid = run + s; } } run += L; } }
    if (line) { const { p, layer } = line, long = p.reduce((s, q, i) => i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0), z = 8.1 + (layer - 1) * 5, on = (s: number): Spot => { for (let i = 1; i < p.length; i++) { const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (s <= L || i === p.length - 1) return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * s / L, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * s / L]; s -= L; } return p[0]; };
      for (let s = Math.max(10, mid - 90); s < Math.min(long - 10, mid + 90); s += 20) { const q = on(s - 9.7), w = on(s + 9.7), t = Math.atan2(w[0] - q[0], w[1] - q[1]), x = (q[0] + w[0]) / 2, y = (q[1] + w[1]) / 2; walls.box(x, y, z, t, 2.9, 19.4, 3.1, [0.3, 1, 3.1, 19], [0.56, 0.57, 0.57]); metal.box(x, y, z + 0.62, t, 2.96, 19.42, 0.24, [0.78, 0.6, 0.05, 0.4]); metal.box(x, y, z + 2.8, t, 2.96, 19.42, 0.12, [0.78, 0.6, 0.05, 0.4]); } } }

  // ---- light on the ground
  for (const l of lamps) sources.push(l);
  if (map.scramble) for (const [x, y] of [[0, 0], [15, 0], [-15, 0], [0, 15], [0, -15]]) sources.push({ x: map.scramble[0] + x, y: map.scramble[1] + y, h: 15, c: [0.93, 0.95, 1], power: 0.62 }); // the screens around light up the whole crossing
  const W = Math.ceil(field.nx / 2), H = Math.ceil(field.ny / 2), sum = new Float32Array(W * H * 3);
  for (const s of sources) { const r = s.h > 5 ? 34 : 20, u = (s.x - field.x0) / 2, v = (s.y - field.y0) / 2; for (let j = Math.max(0, Math.floor(v - r / 2)); j <= Math.min(H - 1, v + r / 2); j++) for (let i = Math.max(0, Math.floor(u - r / 2)); i <= Math.min(W - 1, u + r / 2); i++) { const dx = (i - u) * 2, dy = (j - v) * 2, q = dx * dx + dy * dy, e = s.power * 52 * s.h / Math.pow(q + s.h * s.h, 1.5) * s.h ** 0.35 * Math.max(0, 1 - q / (r * r)); const k = (j * W + i) * 3; sum[k] += e * s.c[0]; sum[k + 1] += e * s.c[1]; sum[k + 2] += e * s.c[2]; } }
  const light = new Uint16Array(W * H * 4); for (let i = 0; i < W * H; i++) { for (let c = 0; c < 3; c++) light[i * 4 + c] = halfOf(sum[i * 3 + c] + (quiet ? [0.05, 0.05, 0.058][c] : style === 'port' ? [0.075, 0.072, 0.066][c] : style === 'neon' || style === 'canal' ? [0.075, 0.072, 0.078][c] : [0.04, 0.039, 0.042][c])); // gardens far from every lamp are dark, not black
    light[i * 4 + 3] = lanes[i] === 128 ? 14336 : lanes[i] === 1 ? 48128 : lanes[i] ? 15360 : 0; }
  // woods: cedars around the mountain towns, broad trees in the parks of the cities. A calm wave decides where they stand close
  const wave = (x: number, y: number): number => Math.sin(x * 0.021 + 1.3) * Math.cos(y * 0.017 - 0.4) + 0.5 * Math.sin(x * 0.053 + y * 0.041), roomFor = (x: number, y: number, r: number): boolean => !gone(x, y, -10) && ![[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => houseAt(x + a, y + b, map.houses[0])) && (!open || wet(x, y) > r);
  const wild = style === 'post' || map.name === 'onomichi', CEDAR = 6.8;
  // how far every spot is from the next road, two metres to a square: deep in the woods, where nobody sees the ground, trees stand thinner
  const road = new Float32Array(wild ? NW * NH : 0).fill(999); if (wild) { for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) if (f(field.x0 + i * 2, field.y0 + j * 2) > -3) road[j * NW + i] = 0;
    const pull = (k: number, q: number, d: number): void => { if (road[q] + d < road[k]) road[k] = road[q] + d; }; for (let j = 1; j < NH; j++) for (let i = 1; i < NW - 1; i++) { const k = j * NW + i; pull(k, k - 1, 2); pull(k, k - NW, 2); pull(k, k - NW - 1, 2.83); pull(k, k - NW + 1, 2.83); } for (let j = NH - 2; j >= 0; j--) for (let i = NW - 2; i > 0; i--) { const k = j * NW + i; pull(k, k + 1, 2); pull(k, k + NW, 2); pull(k, k + NW + 1, 2.83); pull(k, k + NW - 1, 2.83); } }
  if (wild) for (let x = field.x0 + 20; x < field.x0 + field.nx - 20; x += CEDAR) for (let y = field.y0 + 20; y < field.y0 + field.ny - 20; y += CEDAR) {
    const X = x + rnd.range(-2.6, 2.6), Y = y + rnd.range(-2.6, 2.6), d = f(X, Y), out = Math.max(map.box[0] - X, X - map.box[2], map.box[1] - Y, Y - map.box[3], 0), pick = rnd.next(), off = road[Math.round((Y - field.y0) / 2) * NW + Math.round((X - field.x0) / 2)], want = ((map.snow && style === 'post' ? -0.55 + Math.max(0, Math.hypot((X + 20) / 210, (Y + 20) / 400) - 0.85) * 3 : style === 'post' ? 0.5 : 0.12) + wave(X, Y) * 0.42 + out / 60) * (off < 26 ? 1 : off < 50 ? 0.42 : off < 90 ? 0.24 : 0.12); if (d > -5.2 || pick > want || !roomFor(X, Y, 3.4)) continue;
    const near = d > -13.9, size = rnd.range(0.62, 1.15); trees.push([X, -0.4, -Y, size, rnd.next() * 6.28, rnd.range(0.85, 1.3)]); let r = 0, g = 0, b = 0; if (near) for (const l of lamps) { const e0 = Math.hypot(l.x - X, l.y - Y); if (e0 < 26) { const e = l.power * 9 / (e0 * e0 + 14); r += e * l.c[0]; g += e * l.c[1]; b += e * l.c[2]; } } treeLight.push([r + 0.03, g + 0.032, b + 0.034, rnd.next()]); sorts[trees.length - 1] = near ? 'tree' : 'grove';
  }
  if (!wild && map.greens) for (const p of map.greens) { const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); for (let x = Math.min(...xs) + 3; x < Math.max(...xs); x += 8.5) for (let y = Math.min(...ys) + 3; y < Math.max(...ys); y += 8.5) { const X = x + rnd.range(-3, 3), Y = y + rnd.range(-3, 3); if (rnd.next() > 0.62 || f(X, Y) > -3 || Math.max(map.box[0] - X, X - map.box[2], map.box[1] - Y, Y - map.box[3]) > 50 || !inside(p, X, Y) || !roomFor(X, Y, 3)) continue; plant(X, Y, rnd.range(0.85, 1.4)); } }
  // green between the houses of the old street
  if (style === 'post') for (const loop of rim) { let next = 1; for (let i = 1; i < loop.length; i++) { const a = loop[i - 1], b = loop[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; next < l; next += rnd.range(1.4, 3.4)) { const o = rnd.range(1.9, 3.6), x = a[0] + (b[0] - a[0]) * next / l + (b[1] - a[1]) / l * o, y = a[1] + (b[1] - a[1]) * next / l - (b[0] - a[0]) / l * o; if (houseAt(x + (b[1] - a[1]) / l * 1.2, y - (b[0] - a[0]) / l * 1.2, map.houses[0])) continue; const k = rnd.next(); if (k < 0.72) bush(x, y, rnd.range(0.15, 0.36), rnd.next()); else if (k < 0.86) plant(x, y, rnd.range(0.5, 0.95)); } next -= l; } }
  const crowds: Raw[] = []; { const bins = new Map<string, number[]>(); trees.forEach((q, i) => { const T = sorts[i] === 'shrub' ? 180 : 100, k = `${sorts[i] ?? 'leaf'},${Math.floor(q[0] / T)},${Math.floor(q[2] / T)}`; bins.set(k, [...(bins.get(k) ?? []), i]); });
    for (const [kind, ids] of bins) { const g = (a: number[][], n: number): { a: Float32Array<ArrayBuffer>; n: number } => ({ a: new Float32Array(a.flat()), n }), l = ids.map((i) => trees[i]), X = l.map((q) => q[0]), Z = l.map((q) => q[2]), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z); for (const stuff of kind.startsWith('leaf') ? ['leaf', 'farleaf'] : [kind.split(',')[0]]) crowds.push({ stuff, order: -1, index: new Uint32Array(0), many: l.length, attrs: { spot: g(l.map((q) => q.slice(0, 4)), 4), turn: g(l.map((q) => q.slice(4, 6)), 2), light: g(ids.map((i) => treeLight[i]), 4) }, ball: [(x0 + x1) / 2, 9, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2 + 20] }); } }
  const haloRaw = raw('halo', 3, [0, 1, 2, 0, 2, 3], { position: [[-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3], uv: [[0, 0, 1, 0, 1, 1, 0, 1], 2], spot: [halo.flatMap((h) => [h[0], h[2], -h[1]]), 3], glow: [halo.flatMap((h) => h.slice(3, 6)), 3], wide: [halo.map((h) => h[6]), 1] }); haloRaw.many = halo.length;
  return { meshes: [...[floor, paint, metal, trifle, stone, snow, ads, glow, shop, sign, signs, screen, signal, concrete, glass, home, front1, water, seaPile, quay].flatMap((q) => q.raws()), ...walls.raws(), ...crowds, haloRaw], light, wide: W, high: H, deep: Uint16Array.from(field.v, halfOf), lamps: new Float32Array(lamps.flatMap((l) => [l.x, l.y, l.h, ...l.c, l.power])) };
}
const gapTo = (a: Lane, b: Lane): number => { const p = onLane(a, a.long / 2, { x: 0, y: 0, psi: 0 }); let d = 9; for (let i = 0; i < b.x.length; i++) d = Math.min(d, Math.hypot(b.x[i] - p.x, b.y[i] - p.y)); const q = onLane(b, b.long / 2, { x: 0, y: 0, psi: 0 }); return Math.min(4.4, Math.max(2.6, Math.min(d, Math.abs((q.x - p.x) * Math.cos(p.psi) - (q.y - p.y) * Math.sin(p.psi))))); };
const buf = new Float32Array(1), bits = new Uint32Array(buf.buffer);
const halfOf = (v: number): number => { buf[0] = Math.min(60000, v); const x = bits[0], e = ((x >> 23) & 255) - 112; return e <= 0 ? 0 : ((x >>> 16) & 0x8000) | (e << 10) | ((x >> 13) & 1023); };

/** A flat picture on a wall, w wide, from y0 up, o in front of it. */
function face(s: Pile, m: Spot, n: Spot, w: number, y0: number, h: number, o: number, data: number[], c?: Cell): void {
  const rx = -n[1], ry = n[0], X = m[0] + n[0] * o, Y = m[1] + n[1] * o, L: V = [X - rx * w / 2, Y - ry * w / 2, y0], R: V = [X + rx * w / 2, Y + ry * w / 2, y0], up = (p: V): V => [p[0], p[1], y0 + h];
  s.at(m[0], m[1]).quad(L, R, up(R), up(L), [n[0], n[1], 0], c ? [c.u, c.v + c.h, c.u + c.w, c.v] : [0, 0, w, h], data);
}
/** what hangs on a board: mostly a photographed advert, now and then a painted sign */
const advert = (r: Rng, photo = 0.72): Cell => { const all = r.next() < photo ? ADS : BOARDS; return all[Math.floor(r.next() * all.length)]; };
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
