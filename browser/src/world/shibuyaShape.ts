import type { Part } from '../sim/endless.ts';
import type { Road } from '../sim/road.ts';
import { Rng } from '../sim/rng.ts';
import { Boxes } from './cityShape.ts';
import { Shape } from './shape.ts';
import { BOARDS, CLOSED, GATE, NAMES, SMALL, TALL, VENDING, type Cell } from './shibuyaSheet.ts';
import { ENDS, KERB, SHOP, aheads, ball, beside, block, buildTown, front, streetShape, town, type Keep, type StreetStuff, type Town } from './streetShape.ts';

// The shapes of one visit to Shibuya at night, worked out from its plan: houses under signs from the pavement to the roof, moving screens,
// the great scramble crossing, a railway across the road and shopping streets under strings of round lamps. Only numbers in here: no
// materials, no page, so it can run in a background worker. Road metres: along, across, up. All names are made up.

export type ShibuyaStuff = 'shibuya-sign' | 'shibuya-screen' | 'shibuya-train';
type P = [number, number];
const DARK = [0.045, 0.047, 0.052, 0.4], STEEL = [0.24, 0.25, 0.26, 0.5];
const NEON = [[1, 0.1, 0.5], [0.08, 0.75, 1], [1, 0.32, 0.05], [0.55, 0.16, 1], [0.1, 1, 0.55], [1, 0.75, 0.15]];
/** the railway: half width, height of the rails, metres to each side */
export const RAIL = { half: 4.6, high: 7.4, reach: 66 };

/** One picture on a wall. a and b: its left and right end as seen from the front. */
function panel(sh: Shape, a: P, b: P, y0: number, y1: number, nor: [number, number, number], c: Cell, data: number[]): void {
  const q = ([[a, y0, c.u, c.v + c.h], [b, y0, c.u + c.w, c.v + c.h], [b, y1, c.u + c.w, c.v], [a, y1, c.u, c.v]] as [P, number, number, number][]).map(([o, y, u, v]) => sh.corner(o[0], o[1], y, nor, u, v, data)); sh.face(q[0], q[1], q[2], q[3]);
}
const metres = (w: number, h: number): Cell => ({ u: 0, v: h, w, h: -h, wide: w / h, at: [0, 0, 0, 0] });

/** The houses of this place: those of the street base, with the far corners of a scramble and the sharp corner at every bend made tall. */
export function shibuyaTown(part: Part): Town {
  const t = town(part, [17, 40]);
  for (const x of part.plan.street!.crossings) if (x.kind === 'scramble') for (const h of t.rows[0].houses) {
    const after = Math.abs(h.from - x.at - x.side) < 0.2; if (!after && Math.abs(h.to - x.at + x.side) > 0.2) continue;
    h.high = after ? (h.side > 0 ? 44 : 50) : 34; h.kind = 1; if (after && h.side > 0) h.from += ROUND; // makes room for the round corner
  }
  for (const x of aheads(part)) for (const h of t.rows[0].houses) if (h.side === -x.corner.side && h.from === x.tip) { h.high = 42; h.kind = 1; }
  return t;
}
const ROUND = 7;

/** One visit: everything on top of the plain street. c concrete, m metal, l lamps; the rest goes to `keep`. */
export function shibuyaShape(part: Part, t: Town, c: Shape, m: Shape, l: Shape, keep: Keep<StreetStuff | ShibuyaStuff>): void {
  const S = new Shape(part), V = new Shape(part), T = new Shape(part), rnd = new Rng(part.plan.seed + 4), any = <X>(a: X[]): X => a[Math.floor(rnd.next() * a.length)], walls = new Boxes(), shops = new Shape(part);
  const { scrambles, rails, lanes } = part.plan.shibuya!, [, to] = part.street!, go = (way: unknown): void => { for (const s of [S, V, c, m, l]) s.use(way as Road); };
  let last = -1; const next = (cells: Cell[]): Cell => { let i = Math.floor(rnd.next() * cells.length); if (i === last) i = (i + 1) % cells.length; last = i; return cells[i]; };

  /** hangs out over the pavement, lit on both faces */
  const hang = (side: number, s: number, d: number, y: number, w: number, h: number, cell: Cell, light = 1.35): void => {
    const lo = side > 0 ? d - w : -d, hi = side > 0 ? d : -d + w; m.box(s, (lo + hi) / 2, y - 0.05, 0.3, w + 0.1, h + 0.1, DARK);
    panel(S, [s - 0.17, lo], [s - 0.17, hi], y, y + h, [-1, 0, 0], cell, [light]); panel(S, [s + 0.17, hi], [s + 0.17, lo], y, y + h, [1, 0, 0], cell, [light]);
    for (const o of h > 3 ? [0.2, 0.8] : [0.5]) m.box(s, side * (d + 0.12), y + h * o, 0.08, 0.3, 0.08, STEEL);
  };
  /** flat on the front of a house */
  const flat = (side: number, s: number, d: number, w: number, y: number, h: number, sh: Shape, cell: Cell, data: number[]): void => {
    m.box(s, side * (d - 0.14), y - 0.08, w + 0.16, 0.26, h + 0.16, DARK); const o = side * (d - 0.29);
    if (side > 0) panel(sh, [s + w / 2, o], [s - w / 2, o], y, y + h, [0, -1, 0], cell, data); else panel(sh, [s - w / 2, o], [s + w / 2, o], y, y + h, [0, 1, 0], cell, data);
  };
  /** looks back at the driver, on the end wall of a house or on a roof */
  const facing = (s: number, d: number, w: number, y: number, h: number, sh: Shape, cell: Cell, data: number[]): void => { m.box(s + 0.16, d, y - 0.12, 0.3, w + 0.24, h + 0.24, DARK); panel(sh, [s, d - w / 2], [s, d + w / 2], y, y + h, [-1, 0, 0], cell, data); };
  const film = (w: number, h: number, kind: number): [Shape, Cell, number[]] => [V, metres(w, h), [rnd.next(), w, h, kind]];

  for (const { way, houses } of t.rows) { go(way); for (const h of houses) {
    const k = h.side, long = h.to - h.from, mid = (h.from + h.to) / 2, top = h.high, cosy = way === part && lanes.some(([a, b]) => mid > a && mid < b);
    if (way === part && h.from > to - 6) continue;
    // name above each shop, and an awning in the shopping street
    const n = Math.max(1, Math.round(long / 8)), w = long / n;
    for (let i = 0; i < n; i++) {
      const s = h.from + (i + 0.5) * w, cell = next(NAMES); flat(k, s, h.d, w - 0.5, SHOP + KERB + 0.12, 1, S, { ...cell, v: cell.v, h: cell.h }, [1.25]);
      if (cosy && rnd.next() < 0.8) { // cloth on a frame, one colour each
        const col = [...any([[0.5, 0.05, 0.05], [0.05, 0.28, 0.16], [0.07, 0.12, 0.4], [0.55, 0.36, 0.08], [0.42, 0.4, 0.36]]), 0.15], a = s - w / 2 + 0.4, b = s + w / 2 - 0.4, o = (q: number, y: number): P => [k * (h.d - q), y];
        for (let q = a, e = a; q < b - 0.1; q = e) { e = Math.min(b, q + 2); m.sweep(q, e, 2, () => { const z = [o(0.3, 3.3), o(1.75, 2.72), o(1.78, 2.42)]; return k > 0 ? z.reverse() : z; }, Math.round((q - a) / 2) % 2 ? col : [0.5, 0.48, 0.44, 0.15]); }
        for (const q of [a, b]) m.pipe([q, k * (h.d - 1.75), 2.72], [q, k * (h.d - 0.1), 2.5], 0.02, undefined, 5, STEEL);
      }
    }
    // towers of hanging signs, one near each end
    const columns = long > 13 ? [h.from + 1, mid, h.to - 1] : [h.from + 1.2, h.to - 1.2];
    for (const s of columns) {
      if (rnd.next() < 0.12) continue; const wide = rnd.range(1.15, 1.95) * (cosy ? 0.9 : 1), out = h.d - 0.2; let y = 4.9 + rnd.range(0, 1.2);
      if (rnd.next() < 0.3) for (let i = 0; i < 9 && y + 1.3 < top; i++) { hang(k, s, out, y, 1.25, 1.25, next(SMALL)); y += 1.36; }
      else while (y + wide * 4.8 < top + 1.5) { hang(k, s, out, y, wide, wide * 4.8, next(TALL), rnd.range(1.15, 1.6)); y += wide * 4.8 + rnd.range(0.25, 1.6); if (rnd.next() < 0.2) break; }
    }
    // the front itself
    const kind = rnd.next(), low = 5.1;
    if (kind < 0.42) { // boards from the first floor to the roof
      const cols = Math.max(1, Math.floor((long - 1.6) / 5.6)), bw = Math.min(7.6, (long - 1.8) / cols - 0.3), bh = bw / 2;
      for (let y = low; y + bh < top - 0.3; y += bh + (rnd.next() < 0.35 ? 2.2 : 0.35)) for (let i = 0; i < cols; i++) if (rnd.next() < 0.86) flat(k, mid + (i - (cols - 1) / 2) * (bw + 0.35), h.d, bw, y, bh, S, next(BOARDS), [rnd.range(1, 1.45)]);
    } else if (kind < 0.62 && long > 8) { // a screen, boards above
      const sw = long - 2.4, sh = Math.min(sw * 0.56, 8), y = low + 1.4; flat(k, mid, h.d, sw, y, sh, ...film(sw, sh, any([0, 0, 1, 3])));
      const bw = Math.min(sw, 9); for (let q = y + sh + 0.8; q + bw / 2 < top; q += bw / 2 + 0.6) flat(k, mid, h.d, bw, q, bw / 2, S, next(BOARDS), [1.2]);
    } else { // lines of light around the floors, a board or two between
      const tone = any(NEON); for (let y = low + 0.4; y < top - 1; y += 3.5) l.box(mid, k * (h.d - 0.12), y, long - 0.6, 0.12, 0.13, [...tone, 2.2]);
      const bw = Math.min(long - 2.4, 9); for (let y = low + 0.8; y + bw / 2 < top; y += 7 + bw / 2) flat(k, mid, h.d, bw, y, bw / 2, S, next(BOARDS), [1.3]);
    }
    if (rnd.next() < 0.5) { const tone = any(NEON); for (const s of [h.from + 0.2, h.to - 0.2]) l.box(s, k * (h.d - 0.08), low, 0.14, 0.14, top - low, [...tone, 2.6]); l.box(mid, k * (h.d - 0.08), top + 0.9, long - 0.3, 0.14, 0.14, [...tone, 2.6]); }
    // a board on the roof that looks at the driver, on steel legs, with lamps along its foot
    if (rnd.next() < 0.6) {
      const w = rnd.range(9, 12), s = h.from + 1.2, d = k * (h.d + w / 2 - 0.4), y = top + 1.5; if (rnd.next() < 0.3) facing(s, d, w, y, w * 0.5, ...film(w, w * 0.5, any([0, 1, 3]))); else facing(s, d, w, y, w / 2, S, next(BOARDS), [1.35]);
      for (const o of [-0.4, 0, 0.4]) { m.box(s + 0.4, d + o * w, top, 0.2, 0.2, 1.5 + w / 2, STEEL); m.pipe([s + 0.4, d + o * w, y + w / 3], [s + 4, d + o * w, top], 0.07, undefined, 6, STEEL); }
      for (let i = 0; i < 4; i++) { const e = d + (i - 1.5) * w / 4; m.pipe([s, e, y - 0.1], [s - 1, e, y - 0.3], 0.03, undefined, 5, STEEL); l.box(s - 1, e, y - 0.32, 0.18, 0.5, 0.1, [1, 0.95, 0.85, 8]); }
    }
    // drinks machines against the wall between the shops
    if (rnd.next() < 0.45) for (let i = 0; i < 2; i++) { const s = h.to - 1 - i * 1.15, d = k * (h.d - 0.45); m.box(s, d, KERB, 1.02, 0.72, 1.9, [0.5, 0.52, 0.55, 0.5]); const o = d - k * 0.37, v = VENDING[i]; if (k > 0) panel(S, [s + 0.48, o], [s - 0.48, o], KERB + 0.08, KERB + 1.84, [0, -1, 0], v, [1.5]); else panel(S, [s - 0.48, o], [s + 0.48, o], KERB + 0.08, KERB + 1.84, [0, 1, 0], v, [1.5]); }
  } }
  go(part);

  // ---- the scramble: end walls that look at you as you arrive
  for (const big of part.plan.street!.crossings) { if (!scrambles.includes(big.at)) continue;
  const at = big.at + big.side, near = front(part, big.at) + 0.2, R = near + ROUND, own = rnd.next(), ad = (i: number): Cell => BOARDS[(i + Math.floor(own * 16)) % 16], name = (i: number): Cell => NAMES[(i + Math.floor(own * 12)) % 12], sign = (i: number): Cell => TALL[(i + Math.floor(own * 25)) % 25];
  { // left: a wall of three screens one above the other
    const w = 13.2, d = -(near + 0.4 + w / 2), s = at - 0.35; facing(s, d, w, 5, 7.4, V, metres(w, 7.4), [own, w, 7.4, 0]); facing(s, d, w, 13.6, 13.2, ...film(w, 13.2, 1)); facing(s, d, w, 28, 7.4, V, metres(w, 7.4), [own + 0.32, w, 7.4, 0]);
    facing(s, d, w, 36.4, 1.5, ...film(w, 1.5, 2)); facing(s, d, w, 39, 6.6, S, ad(2), [1.4]);
    for (const e of [-0.52, 0.52]) l.box(s, d + e * w, 4.6, 0.16, 0.16, 45, [0.1, 0.8, 1, 3]);
  }
  // right: the round corner, floors of glass between ribbons of light, a screen bent around it, news running below the roof
  const HIGH = 44, bend = (r: number, t: number): P => [at + ROUND - Math.cos(t) * r, R - Math.sin(t) * r], arc = ROUND * Math.PI / 2, parts = 14;
  const curve = (sh: Shape, r: number, y0: number, y1: number, data: number[], cell: Cell): void => { for (let i = 0; i < parts; i++) { // seen from outside, left to right: from the road front around to the end wall
    const a = 1 - i / parts, b = 1 - (i + 1) / parts, row = ([[a, y0], [b, y0], [b, y1], [a, y1]] as P[]).map(([t, y]) => { const q = t * Math.PI / 2, o = bend(r, q); return sh.corner(o[0], o[1], y, [-Math.cos(q), -Math.sin(q), 0], cell.u + (1 - t) * cell.w, y === y0 ? cell.v + cell.h : cell.v, data); }); sh.face(row[3], row[2], row[1], row[0]); sh.face(row[0], row[1], row[2], row[3]); } };
  {
    // straight pieces behind the curve, then the curve itself with windows
    block(walls, part, at, at + ROUND + 0.1, R, near + 13.8, 0, HIGH, 1, 0.37, [0.2, 0.21, 0.23]);
    for (let i = 0; i < parts; i++) {
      const p = [i, i + 1].map((j) => bend(ROUND, (j / parts) * Math.PI / 2)), w = p.map((o) => S.world(o[0], o[1], 0)), t = ((i + 0.5) / parts) * Math.PI / 2, psi = part.at(at, { x: 0, z: 0, psi: 0, k: 0 }).psi, n = [-Math.cos(t), -Math.sin(t)];
      const nor = [Math.sin(psi) * n[0] + Math.cos(psi) * n[1], 0, -Math.cos(psi) * n[0] + Math.sin(psi) * n[1]], u = [arc * (1 - i / parts), arc * (1 - (i + 1) / parts)];
      // left end first, seen from outside
      const L = 1, Q = 0; walls.wall([[w[L][0], 0, w[L][2]], [w[Q][0], 0, w[Q][2]], [w[Q][0], HIGH, w[Q][2]], [w[L][0], HIGH, w[L][2]]], nor, [[u[1], 0], [u[0], 0], [u[0], HIGH], [u[1], HIGH]], [0.61, 1, 3.5, arc], [0.3, 0.31, 0.33], [[...p[1], 0], [...p[0], 0], [...p[0], HIGH], [...p[1], HIGH]], psi);
      c.pipe([...bend(ROUND, (i / parts) * Math.PI / 2), HIGH] as [number, number, number], [...bend(ROUND, ((i + 1) / parts) * Math.PI / 2), HIGH] as [number, number, number], 0.4, undefined, 6);
    }
    curve(S, ROUND + 0.25, 0.5, 4.6, [1.3], ad(8)); curve(V, ROUND + 0.35, 15.6, 22, [own + 0.61, arc, 6.4, 0], metres(arc, 6.4)); curve(V, ROUND + 0.4, 36.5, 38, [0.2, arc, 1.5, 2], metres(arc, 1.5)); curve(S, ROUND + 0.35, 38.6, 43.4, [1.5], ad(0));
    for (const [y, i] of [[5.4, 4], [8.9, 0], [12.4, 9], [23, 2], [26.5, 5], [30, 8], [33.4, 11]]) { curve(S, ROUND + 0.22, y, y + 1.35, [1.35], name(i)); }
  }
  { const w = 6, s = at - 0.35, d = R + w / 2 + 0.4; facing(s, d, w, 6, 12, ...film(w, 12, 3)); hang(1, at + ROUND + 0.4, near - 0.1, 5.4, 2.1, 10, sign(3), 1.5); hang(1, at + ROUND + 0.4, near - 0.1, 16.4, 2.1, 10, sign(22), 1.5); facing(s, d, w, 19.4, 3, S, ad(5), [1.3]); facing(s, d, w, 23.4, 3, S, ad(7), [1.3]); facing(s, d, w, 27.4, 3, S, ad(1), [1.3]); facing(s, d, w, 31.4, 3, S, ad(10), [1.3]); }
  }
  // down every side street: a lit end, and signs on both sides
  for (const x of part.plan.street!.crossings) if (x.side) for (const k of [-1, 1]) {
    const end = part.edge(x.at) + 62.6, w = Math.min(16, x.side * 1.9); flat(k, x.at, end + 0.3, w, 6, w * 0.56, ...film(w, w * 0.56, any([0, 1]))); flat(k, x.at, end + 0.3, w, 7 + w * 0.56, w / 2, S, next(BOARDS), [1.3]);
    for (const q of [-1, 1]) for (let d = part.edge(x.at) + part.plan.street!.walk + 2; d < end - 5; d += 5.4) { const s = x.at + q * (x.side - 0.75), y = rnd.range(4.6, 6), t = next(TALL), hgt = rnd.range(4.6, 6.4), wd = hgt / 4.8, e = k * d; if (rails.includes(x.at)) break; if (x.kind === 'scramble' && q > 0 && d < part.edge(x.at) + 20) continue; m.box(s, e, y - 0.05, wd + 0.1, 0.3, hgt + 0.1, DARK); if (k > 0) panel(S, [s + wd / 2, e - 0.17], [s - wd / 2, e - 0.17], y, y + hgt, [0, -1, 0], t, [1.3]); else panel(S, [s - wd / 2, e + 0.17], [s + wd / 2, e + 0.17], y, y + hgt, [0, 1, 0], t, [1.3]); }
  }

  // ---- the railway over the road: green steel girders on round columns, two tracks, two trains
  for (const s of rails) {
    const green = [0.09, 0.2, 0.15, 0.4], { half, high, reach } = RAIL, e = part.edge(s), psi = part.at(s, { x: 0, z: 0, psi: 0, k: 0 }).psi;
    c.box(s, 0, high - 0.62, half * 2 - 0.4, reach * 2, 0.4);
    for (const o of [-half, half]) { m.box(s + o, 0, high - 1.15, 0.35, reach * 2, 1.9, green); for (const y of [high - 1.2, high + 0.72]) m.box(s + o, 0, y, 0.6, reach * 2, 0.1, green); for (let d = -reach + 1; d < reach; d += 2.4) m.box(s + o, d, high - 1.1, 0.5, 0.1, 1.8, green); }
    for (let d = -reach + 1.2; d < reach; d += 4.8) m.box(s, d, high - 1.05, half * 2, 0.35, 0.5, green);
    for (const k of [-1, 1]) for (const o of [-half + 0.5, half - 0.5]) for (const d of [e + 1.3, e + 16, e + 34]) m.pipe([s + o, k * d, 0], [s + o, k * d, high - 1], 0.34, undefined, 16, green);
    // height board with stripes, and a bright sign on the girder
    for (let i = 0; i < 13; i++) m.box(s - half - 0.2, -e + 0.5 + i * (e * 2 - 1) / 12, high - 1.17, 0.06, (e * 2 - 1) / 12, 0.36, i % 2 ? [0.6, 0.42, 0.03, 0.3] : DARK);
    const w = 11; panel(S, [s - half - 0.24, -w / 2], [s - half - 0.24, w / 2], high - 0.72, high + 0.66, [-1, 0, 0], next(NAMES), [1.25]);
    for (const track of [-1, 1]) for (let i = 0; i < 4; i++) {
      const s0 = s + track * 2.05 - 1.4, s1 = s0 + 2.8, a = i * 19.6 - 39.2, b = a + 19.3, y0 = high + 0.5, y1 = y0 + 2.7;
      for (const [sx, n] of [[s0, -1], [s1, 1]] as P[]) { const L = n < 0 ? a : b, Q = n < 0 ? b : a, q = ([[L, y0, 0.2, 0], [Q, y0, 19.5, 0], [Q, y1, 19.5, 2.7], [L, y1, 0.2, 2.7]] as [number, number, number, number][]).map(([d, y, u, v]) => T.corner(sx, d, y, [n, 0, 0], u, v, [d, track, 0, psi])); T.face(q[0], q[1], q[2], q[3]); }
      const r = ([[s0, a], [s0, b], [s1, b], [s1, a]] as P[]).map(([x, d]) => T.corner(x, d, y1, [0, 0, 1], 0, 0, [d, track, 1, psi])); T.face(r[0], r[1], r[2], r[3]);
      for (const [d, k] of [[a, -1], [b, 1]] as P[]) { const f = ([[k < 0 ? s0 : s1, y0], [k < 0 ? s1 : s0, y0], [k < 0 ? s1 : s0, y1], [k < 0 ? s0 : s1, y1]] as P[]).map(([x, y]) => T.corner(x, d, y, [0, k, 0], 0.5, 0.3, [d, track, 0.6, psi])); T.face(f[3], f[2], f[1], f[0]); T.face(f[0], f[1], f[2], f[3]); }
    }
  }

  // ---- the shopping street: a gate at each end, strings of round lamps in between
  for (const gates of lanes) {
  gates.forEach((s, n) => {
    const e = part.edge(s) + 0.75, tone = NEON[n ? 1 : 0];
    for (const k of [-1, 1]) { m.box(s, k * e, 0, 0.7, 0.7, 6.2, [0.1, 0.1, 0.13, 0.7]); for (const o of [-0.36, 0.36]) l.box(s - 0.36, k * e + o, 0.4, 0.05, 0.06, 5.8, [...tone, 3]); ball(l, s, k * e, 9.1, 0.42, [1, 0.88, 0.66, 4]); m.box(s, k * e, 6.2, 0.3, 0.3, 2.6, [0.1, 0.1, 0.13, 0.7]); }
    m.box(s, 0, 6.15, 0.42, e * 2 + 0.6, 1.5, [0.1, 0.1, 0.13, 0.7]); const w = 14.4;
    panel(S, [s - 0.23, -w / 2], [s - 0.23, w / 2], 6.3, 7.5, [-1, 0, 0], GATE, [1.5]); panel(S, [s + 0.23, w / 2], [s + 0.23, -w / 2], 6.3, 7.5, [1, 0, 0], GATE, [1.5]);
    // three arches of light above it
    for (let a = 0; a < 3; a++) for (let i = 0; i < 20; i++) { const p = (j: number): [number, number, number] => { const t = j / 20 * Math.PI; return [s - 0.1, -Math.cos(t) * (e - a * 0.5), 7.75 + Math.sin(t) * (2.6 - a * 0.5)]; }; l.pipe(p(i), p(i + 1), 0.055, undefined, 6, [...NEON[(a * 2 + n) % 6], 4]); }
  });
  for (let s = gates[0] + 13, n = 0; s < gates[1] - 6; s += 17, n++) {
    const e = front(part, s) - 0.3, sag = (d: number): number => 6.9 + 1.7 * (d / e) ** 2; let was: [number, number, number] | null = null;
    for (let i = 0; i <= 14; i++) { const d = -e + (i / 14) * e * 2, p: [number, number, number] = [s, d, sag(d) + 0.32]; if (was) m.pipe(was, p, 0.022, undefined, 5, DARK); was = p; if (i % 2) ball(l, s, d, sag(d), 0.27, [1, i % 4 === 1 ? 0.84 : 0.7, i % 4 === 1 ? 0.62 : 0.4, 3.2]); }
  }
  }

  // ---- corners: the sharp house where the closed street leaves, and the end of that street
  for (const x of aheads(part)) {
    const h = t.rows[0].houses.find((o) => o.side === -x.corner.side && o.from === x.tip);
    if (h) {
      const w = h.deep - 0.5, s = h.from - 0.35, d = h.side * (h.d + h.deep / 2); let y = 5; facing(s, d, w, y, w * 1.5, ...film(w, w * 1.5, any([1, 3]))); y += w * 1.5 + 0.7;
      facing(s, d, w, y, 1, ...film(w, 1, 2)); y += 1.7; for (; y + w / 2 < h.high; y += w / 2 + 0.5) facing(s, d, w, y, w / 2, S, next(BOARDS), [1.35]);
      for (const e of [-0.5, 0.5]) l.box(s, d + e * (w + 0.4), 4.6, 0.16, 0.16, h.high - 4, [...any(NEON), 3]);
    }
    go(x); const e = x.along(ENDS) - 0.2; facing(e, 0, 17, 6, 9.5, ...film(17, 9.5, any([0, 1]))); facing(e, -4.6, 8.4, 17, 4.2, S, next(BOARDS), [1.3]); facing(e, 4.6, 8.4, 17, 4.2, S, next(BOARDS), [1.3]); facing(e, 0, 17.6, 22.4, 8.8, S, next(BOARDS), [1.35]);
    const [u, mid] = beside(x, 5), q = x.along(u + 0.5); for (const o of [-1.7, 1.7]) m.box(q + 0.1, mid + o, 0, 0.09, 0.09, 2.4, STEEL); facing(q, mid, 4, 1.5, 1, S, CLOSED, [1.15]);
    go(part);
  }

  streetShape(part, c, m, l); buildTown(part, t, walls, shops);
  keep(shops, 'street-shop', -1); keep(walls, 'street-wall', -1); keep(S, 'shibuya-sign', -2); keep(V, 'shibuya-screen', -2); if (T.count) keep(T, 'shibuya-train', -2);
}
