import type { Spot } from '../sim/area.ts';
import { KAWARA, KEEP, placer, type Ground } from './homesShape.ts';
import { sheet } from './temple.ts';

// The great keep of Himeji and the small ones beside it, after photographs: white plaster up to the eaves, roofs that hang in a curve with
// their corners bent up, pointed and rounded gables that look out of them, windows in pairs behind white bars, a fish at both ends of the ridge.

type V = [number, number, number];
type Side = 0 | 1 | 2 | 3; // south, east, north, west
const WHITE = [KEEP, 0.5, 99, 3.6], DARK = [0.03, 0.028, 0.03, 0.9], BAR = [0.62, 0.6, 0.54, -1.9], GREY = [0.2, 0.205, 0.215, -1.3], LACQUER = [0.05, 0.05, 0.056, -1.1];

export class Keep {
  private g: Ground; private P: (u: number, v: number, z: number) => V; private a: number;
  get heading(): number { return this.a; }
  constructor(g: Ground, x: number, y: number, a: number) { this.g = g; this.a = a; this.P = placer({ x, y, a }); }

  /** a place on one side: how far to the right seen from outside, how far out from the middle, how high */
  private on(s: Side, across: number, out: number, z: number): V { return s === 0 ? this.P(across, -out, z) : s === 1 ? this.P(out, across, z) : s === 2 ? this.P(-across, out, z) : this.P(-out, -across, z); }
  private face(s: Side): V { const m = this.P(0, 0, 0), o = this.on(s, 0, 1, 0); return [o[0] - m[0], o[1] - m[1], 0]; }

  walls(w: number, l: number, z: number, h: number): void {
    for (const s of [0, 1, 2, 3] as Side[]) { const half = s % 2 ? l : w, out = s % 2 ? w : l, a = this.on(s, -half, out, z), b = this.on(s, half, out, z), c = this.on(s, half, out, z + h), d = this.on(s, -half, out, z + h); this.g.home.at(a[0], a[1]).quad(a, b, c, d, this.face(s), [0, 0, 2 * half, h], [KEEP, 0.3, 2 * half, Math.max(3.55, Math.min(h, 3.8))]); }
  }
  /** black lacquered boards in front of the lower part of the walls, each row over the one below, thin laths across them */
  boards(w: number, l: number, z: number, h: number): void {
    const { metal } = this.g, rows = Math.max(3, Math.round(h / 0.42)), side = h / rows;
    for (const s of [0, 1, 2, 3] as Side[]) { const half = (s % 2 ? l : w) + 0.1, out = s % 2 ? w : l, n = this.face(s), a = this.a + (s % 2 ? Math.PI / 2 : 0); metal.at(...(this.on(s, 0, out, z).slice(0, 2) as [number, number]));
      for (let i = 0; i < rows; i++) { const y0 = z + i * side, y1 = y0 + side; metal.quad(this.on(s, -half, out + 0.13, y0), this.on(s, half, out + 0.13, y0), this.on(s, half, out + 0.07, y1), this.on(s, -half, out + 0.07, y1), [n[0], n[1], 0.12], [0, 0, 1, 1], i % 2 ? LACQUER : [0.04, 0.04, 0.046, -1.1]); }
      const m = Math.max(2, Math.round(half * 2 / 0.95)); for (let i = 0; i <= m; i++) { const p = this.on(s, (i / m * 2 - 1) * half, out + 0.12, z); metal.box(p[0], p[1], z, a, 0.07, 0.09, h, [0.03, 0.03, 0.035, -0.9]); } const t = this.on(s, 0, out + 0.12, z + h); metal.box(t[0], t[1], z + h, a, 2 * half + 0.1, 0.16, 0.12, LACQUER, true); }
  }
  /** an opening with upright white bars */
  window(s: Side, across: number, out: number, z: number, w: number, h: number, bars = 2, black = false): void {
    const a = this.a + (s % 2 ? Math.PI / 2 : 0), q = this.on(s, across, out + 0.02, z); this.g.metal.box(q[0], q[1], z, a, w, 0.06, h, DARK);
    for (let i = 0; i < bars; i++) { const p = this.on(s, across - w / 2 + (i + 1) * w / (bars + 1), out + 0.07, z); this.g.metal.box(p[0], p[1], z, a, Math.min(0.17, w / bars / 1.9), 0.09, h, black ? LACQUER : BAR); }
  }
  pairs(s: Side, list: number[], out: number, z: number): void { for (const c of list) for (const k of [-0.62, 0.62]) this.window(s, c + k, out, z, 0.86, 1.5); }

  /** A roof around the walls: from its eaves up to the walls of the next floor. w, l: half the walls below, tw, tl: half the walls above. */
  skirt(w: number, l: number, tw: number, tl: number, z: number, out: number, rise: number, lift = 0.75): void {
    const { home } = this.g, EDGE = 0.34;
    for (const s of [0, 1, 2, 3] as Side[]) {
      const half = (s % 2 ? l : w) + out, off = (s % 2 ? w : l) + out, half1 = s % 2 ? tl : tw, off1 = s % 2 ? tw : tl, bend = (u: number): number => lift * Math.abs(u * 2 - 1) ** 5, side = this.face(s), run = Math.hypot(off - off1, rise), inner = off - out, innerHalf = half - out;
      const top = (u: number, t: number): V => this.on(s, (u * 2 - 1) * (half + (half1 - half) * t), off + (off1 - off) * t, z + rise * (0.66 * t + 0.34 * t * t) + bend(u) * (1 - t) ** 2);
      sheet(home, top, 14, 5, [side[0], side[1], 1.4], (u, t) => [u * 2 * half, t * run], [KAWARA, 0.3, 2 * half, run]);
      sheet(home, (u, t) => { const p = top(u, 0); return [p[0], p[1], p[2] - EDGE * (1 - t)]; }, 14, 1, side, (u, t) => [u * 2 * half, t * EDGE], WHITE);
      sheet(home, (u, t) => this.on(s, (u * 2 - 1) * (half + (innerHalf - half) * t), off + (inner - off) * t, z - EDGE + bend(u) * (1 - t) ** 2 - 0.12 * t), 14, 2, [side[0] * 0.2, side[1] * 0.2, -1], (u, t) => [u * 2 * half, 1.6 + t], WHITE);
      for (let i = 0; i < 6; i++) { const e = (t: number): V => { const p = top(1, t); return [p[0], p[1], p[2] + 0.1]; }; home.pipe(e(i / 6), e((i + 1) / 6), 0.2, 6, [KAWARA, 0.3, -1, 1]); } // tiles over the corner
      const tip = top(1, 0); home.pipe([tip[0], tip[1], tip[2]], [tip[0] + (tip[0] - top(1, 0.1)[0]) * 0.3, tip[1] + (tip[1] - top(1, 0.1)[1]) * 0.3, tip[2] + 0.55], 0.2, 6, [KAWARA, 0.3, -1, 1], 0.06);
    }
  }
  /** A gable that looks out of a roof. round: the wavy kind. front, back: how far from the middle of the tower */
  gable(s: Side, across: number, front: number, back: number, z: number, w: number, h: number, round = false, holes = 2): void {
    const { home } = this.g, form = (q: number): number => round ? h * (0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, Math.abs(q) * 1.02))) ** 0.85 : h * (0.72 * (1 - Math.abs(q)) + 0.28 * (1 - Math.abs(q)) ** 2), side = this.face(s), N = round ? 9 : 5;
    for (const k of [-1, 1]) {
      const n0 = this.on(s, k, 0, 0), m = this.P(0, 0, 0), up: V = [(n0[0] - m[0]) * 0.8, (n0[1] - m[1]) * 0.8, 1], line = (t: number, out: number, d = 0): V => this.on(s, across + k * t * w / 2, out, z + form(t) + d);
      sheet(home, (u, t) => line(1 - t, back + (front - back) * u), 2, N, up, (u, t) => [u * (front - back), t * w * 0.6], [KAWARA, 0.3, front - back, w * 0.6]);
      sheet(home, (u, t) => line(1 - u, front, -0.42 * (1 - t)), N, 1, side, (u, t) => [u * w, t], WHITE); // the white board along the edge
      sheet(home, (u, t) => line(1 - u, front - 0.75 * t, -0.42), N, 1, [0, 0, -1], (u, t) => [u * w, 1.6 + t], WHITE);
      sheet(home, (u, t) => this.on(s, across + k * (1 - u) * w / 2, front - 0.7, z - 0.4 + (form(1 - u) + 0.1) * t), N, 2, side, (u, t) => [u * w / 2, 1.2 + t], WHITE);
    }
    const a = this.on(s, across, front + 0.1, z + h + 0.12), b = this.on(s, across, back, z + h + 0.12); home.pipe(a, b, 0.24, 6, [KAWARA, 0.3, -1, 1]); this.g.metal.pipe([a[0], a[1], a[2] - 0.1], [a[0], a[1], a[2] + 0.75], 0.2, 6, GREY, 0.08);
    for (let i = 0; i < holes; i++) this.window(s, across + (i - (holes - 1) / 2) * 1.0, front - 0.7, z + h * 0.16, 0.7, Math.min(1.1, h * 0.34)); const c = this.on(s, across, front - 0.62, z + h * 0.72); this.g.metal.box(c[0], c[1], c[2], this.a + (s % 2 ? Math.PI / 2 : 0), 0.5, 0.1, 0.5, GREY);
  }
  /** the top roof: hipped below, a gable at both ends above, its ridge across */
  crown(w: number, l: number, z: number, out: number, rise: number, fish: number): void {
    const { home, metal } = this.g, tw = w * 0.92, tl = l * 0.52, low = rise * 0.42; this.skirt(w, l, tw, tl, z, out, low);
    for (const s of [1, 3] as Side[]) this.gable(s, 0, tw + 0.55, 0, z + low - 0.05, 2 * tl + 0.5, rise - low, false, 0);
    const q = this.P(0, 0, 0); home.box(q[0], q[1], z + rise - 0.1, this.a, 2 * tw + 1.1, 0.62, 0.7, [KAWARA, 0.3, -1, 1]);
    for (const k of [-1, 1]) { let p: V = this.P(k * (tw + 0.1), 0, z + rise + 0.5), r = 0.34 * fish; for (const [du, dz] of [[0.25, 0.45], [0.12, 0.5], [-0.12, 0.45], [-0.3, 0.35]]) { const n = this.P(0, 0, 0), d = this.P(k * du * fish, 0, 0), e: V = [p[0] + d[0] - n[0], p[1] + d[1] - n[1], p[2] + dz * fish]; metal.pipe(p, e, r, 8, GREY, r * 0.72); p = e; r *= 0.72; } }
  }
}

/** All of it on its stone foot. z: where the walls of the great keep begin */
export function keeps(g: Ground, x: number, y: number, a: number, z: number): void {
  const K = new Keep(g, x, y, a), at = placer({ x, y, a }), all = [0, 1, 2, 3] as Side[]; let h = z;
  // first floor, and a narrow roof
  K.walls(13.4, 10.2, h, 4.4); for (const s of [0, 2] as Side[]) K.pairs(s, [-10.6, -6.4, -2.1, 2.1, 6.4, 10.6], 10.2, h + 1.7); for (const s of [1, 3] as Side[]) K.pairs(s, [-7.4, -2.6, 2.6, 7.4], 13.4, h + 1.7); K.skirt(13.4, 10.2, 13, 9.8, h + 4.4, 1.9, 1.15); h += 5.4;
  // second floor: the wide window behind bars under a rounded gable, great pointed ones on the short sides
  K.walls(13, 9.8, h, 4.4); for (const s of [0, 2] as Side[]) { K.pairs(s, [-10.8, -7, 7, 10.8], 9.8, h + 1.5); K.window(s, 0, 9.8, h + 1.1, 7.6, 2.5, 17); } for (const s of [1, 3] as Side[]) K.pairs(s, [-7, -2.4, 2.4, 7], 13, h + 1.5);
  K.skirt(13, 9.8, 10.9, 7.7, h + 4.4, 2, 2.3); for (const s of [0, 2] as Side[]) K.gable(s, 0, 11.95, 7.6, h + 4.35, 11, 2.1, true, 0); for (const s of [1, 3] as Side[]) K.gable(s, 0, 14.4, 9, h + 4.6, 15.4, 5.6, false, 4); h += 6.5;
  // third floor under twin gables
  K.walls(10.9, 7.7, h, 3.9); for (const s of [0, 2] as Side[]) K.pairs(s, [-8.6, -3.1, 3.1, 8.6], 7.7, h + 1.3); K.skirt(10.9, 7.7, 9.3, 6.2, h + 3.9, 1.9, 2.1); for (const s of [0, 2] as Side[]) for (const c of [-5.6, 5.6]) K.gable(s, c, 9.1, 6, h + 4.05, 7.6, 3.5, false, 2); for (const s of [1, 3] as Side[]) K.gable(s, 0, 12.2, 9, h + 4, 6, 1.7, true, 0); h += 5.8;
  // fourth floor, one gable in the middle
  K.walls(9.3, 6.2, h, 3); for (const s of [0, 2] as Side[]) K.pairs(s, [-3.4, 3.4], 6.2, h + 0.9); for (const s of [1, 3] as Side[]) K.pairs(s, [-2.6, 2.6], 9.3, h + 0.9); K.skirt(9.3, 6.2, 7, 4.9, h + 3, 1.9, 1.9); for (const s of [0, 2] as Side[]) K.gable(s, 0, 7.4, 4.8, h + 3.1, 7.4, 3.1, false, 2); for (const s of [1, 3] as Side[]) K.gable(s, 0, 10.4, 6.8, h + 3.1, 5.4, 2.4, false, 2); h += 4.7;
  // the room at the top: five openings to the south, a small wave in its eaves
  K.walls(7, 4.9, h, 4.2); for (const s of all) { const n = s % 2 ? 3 : 5; for (let i = 0; i < n; i++) K.window(s, (i - (n - 1) / 2) * 1.75, s % 2 ? 7 : 4.9, h + 1.4, 0.95, 1.6, 0); } K.crown(7, 4.9, h + 4.2, 2, 5.2, 1.15); for (const s of [0, 2] as Side[]) K.gable(s, 0, 6.85, 3.6, h + 4.15, 6.4, 1.15, true, 0);
  // three small keeps, and the covered ways between them
  const small = (u: number, v: number, w: number, l: number, low: number, k: number): void => { const [X, Y] = at(u, v, 0), T = new Keep(g, X, Y, a); let q = z + low; T.walls(w, l, q, 3.6); for (const s of all) T.pairs(s, s % 2 ? [-l / 2, l / 2] : [-w / 2, w / 2], s % 2 ? w : l, q + 1.2); T.skirt(w, l, w - 0.3, l - 0.3, q + 3.6, 1.3, 0.8, 0.5); q += 4.3; T.walls(w - 0.3, l - 0.3, q, 3.1); for (const s of all) T.pairs(s, [0], s % 2 ? w - 0.3 : l - 0.3, q + 0.9);
    T.skirt(w - 0.3, l - 0.3, w - 1.5, l - 1.4, q + 3.1, 1.3, 1.3, 0.5); for (const s of [0, 2] as Side[]) T.gable(s, 0, l + 0.7, l - 1.5, q + 3.05, w * 1.15, 1.4 * k, true, 0); for (const s of [1, 3] as Side[]) T.gable(s, 0, w + 0.6, w - 1.6, q + 3.1, l * 1.1, 1.9 * k, false, 0); q += 4.3; T.walls(w - 1.5, l - 1.4, q, 3); for (const s of all) for (const e of [-1, 1]) T.window(s, e * 1.1, s % 2 ? w - 1.5 : l - 1.4, q + 0.9, 0.8, 1.3, 0); T.crown(w - 1.5, l - 1.4, q + 3, 1.3, 3.1, 0.7); };
  const way = (u: number, v: number, w: number, l: number, low: number): void => { const [X, Y] = at(u, v, 0), T = new Keep(g, X, Y, a), q = z + low; T.walls(w, l, q, 4.6); for (const s of all) { const half = s % 2 ? l : w, n = Math.max(1, Math.floor(half / 2.2)); if (half > 2.5) T.pairs(s, Array.from({ length: n }, (_, i) => (i + 0.5) / n * 2 * half - half), s % 2 ? w : l, q + 2); } T.skirt(w, l, w > l ? w - 0.6 : 0.15, w > l ? 0.15 : l - 0.6, q + 4.6, 1.1, 1.9, 0.3); };
  // watch towers of two floors on the corners of the hill
  const watch = (u: number, v: number, w: number, l: number, up: number): void => { const [X, Y] = at(u - 12, v - 14, 0), T = new Keep(g, X, Y, a); let q = up; T.walls(w, l, q, 3.8); for (const s of all) T.pairs(s, w > 6 && s % 2 === 0 ? [-w / 2, 0, w / 2] : [0], s % 2 ? w : l, q + 1.4); T.skirt(w, l, w * 0.74, l * 0.74, q + 3.8, 1.2, 1.2, 0.4); q += 4.8; T.walls(w * 0.74, l * 0.74, q, 2.9); for (const s of all) T.pairs(s, [0], (s % 2 ? w : l) * 0.74, q + 0.8); T.crown(w * 0.74, l * 0.74, q + 2.9, 1.2, 2.7, 0.55); };
  for (const [u, v, w, l, up] of [[-72, -57, 7, 4.6, 21], [80, -57, 5.4, 4.4, 21], [-72, 70, 5.4, 4.4, 21], [-40, -32.4, 7.4, 4.8, 34], [54, -32.4, 5.2, 4.4, 34], [54, 48, 5.2, 4.4, 34], [-6, -32.4, 5, 3.9, 34]]) watch(u, v, w, l, up);
  small(-25, -3, 5.6, 5, -4, 1); small(-26, 19, 5.2, 4.8, -4, 0.9); small(-3, 21, 5, 4.8, -3, 0.9); way(-17, -2, 4, 2.6, -4); way(-26, 8, 2.6, 7, -4); way(-14, 20, 7.4, 2.5, -4);
}

/** Where trees stand on the castle hill: spots on its steps, seen from the middle, with the height of the ground there. */
export function hillWoods(pick: () => number): { at: Spot; z: number; size: number }[] {
  const out: { at: Spot; z: number; size: number }[] = [];
  for (const [w, l, iw, il, z, n, cu, cv] of [[108, 88, 88, 73, 9, 210, 0, 0], [80, 65, 59, 51, 21, 130, 6, 8]]) for (let i = 0; i < n; i++) { const s = Math.floor(pick() * 4), t = pick() * 2 - 1, d = 0.12 + pick() * 0.7, u = s % 2 ? (s === 1 ? 1 : -1) * (iw + (w - iw) * d) : t * w, v = s % 2 ? t * l : (s ? 1 : -1) * (il + (l - il) * d); if (Math.abs(u) < iw + 1 && Math.abs(v) < il + 1) continue; out.push({ at: [cu * (1 - d) + u, cv * (1 - d) + v], z, size: 0.75 + pick() * 0.55 }); }
  return out;
}
