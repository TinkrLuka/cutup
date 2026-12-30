import type { AreaLine, Spot } from '../sim/area.ts';
import type { Pile } from './areaShape.ts';
import { BOARDS, boxOf, canopy, hipRoof, KAWARA, PLASTER, placer, roof, turned, type Ground } from './homesShape.ts';
import { cloth } from './oldStreet.ts';
import { LAMPSIGNS } from './shibuyaSheet.ts';

// The hot spring street of Ginzan: timber inns of three and four floors shoulder to shoulder along a small river, every floor a band of lit
// windows behind a balcony, small lamps under the eaves, gas lamps along the water, bridges with red rails.

type V = [number, number, number];
const OAK = [0.055, 0.035, 0.024, -0.35], IRON = [0.03, 0.03, 0.032, 0.35];

/** One inn. near: is this spot on a street or over the river? */
export function inn(g: Ground, p: Spot[], floors: number, seed: number, near: (x: number, y: number) => boolean, sign?: Pile): void {
  const { home, metal, glow, sources, halo } = g, FIRST = 3.3, EACH = 2.85, eaves = FIRST + EACH * (floors - 1), dark = [BOARDS, seed, 1, 1]; let shown = 0;
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.3) return; const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, n: Spot = [uy, -ux], A = Math.atan2(ux, uy), at = (t: number, o: number): Spot => [a[0] + ux * t + n[0] * o, a[1] + uy * t + n[1] * o];
    const wall = (z0: number, z1: number, kind: number, o = 0): void => { const q = at(0, o), r = at(l, o); home.at(a[0], a[1]).quad([q[0], q[1], z0], [r[0], r[1], z0], [r[0], r[1], z1], [q[0], q[1], z1], [n[0], n[1], 0], [0, z0, l, z1], [kind, seed, l, z1 - z0]); };
    const beam = (t: number, o: number, z: number, along: number, out: number, high: number): void => { const q = at(t, o); home.box(q[0], q[1], z, A, out, along, high, dark, true); };
    const face = l > 2.6 && [2.2, 4.5, 7].some((o) => [0.25, 0.5, 0.75].some((t) => { const q = at(l * t, o); return near(q[0], q[1]); }));
    wall(0, FIRST, BOARDS); wall(FIRST, eaves, PLASTER); for (let k = 1; k < floors; k++) { beam(l / 2, 0.05, FIRST + EACH * (k - 1) - 0.08, l, 0.12, 0.2); } beam(l / 2, 0.06, eaves - 0.22, l, 0.14, 0.22); for (const t of [0.08, l - 0.08]) beam(t, 0.04, 0, 0.18, 0.14, eaves);
    if (!face) { for (let k = 0; k < floors; k++) for (let t = 1.6; t < l - 1; t += 2.9) { const z = k ? FIRST + EACH * (k - 1) + 1 : 1.3, on = (seed * 91 + t * 3.7 + k * 5.3) % 1 < 0.42, q = at(t, 0.05); if (on) glow.box(q[0], q[1], z, A, 0.03, 0.95, 0.9, [1, 0.56, 0.2, 0.42]); else metal.box(q[0], q[1], z, A, 0.03, 0.95, 0.9, [0.02, 0.022, 0.028, 0.9]); beam(t, 0.08, z + 0.4, 0.95, 0.03, 0.05); for (const e of [-0.52, 0, 0.52]) beam(t + e, 0.08, z - 0.05, 0.06, 0.05, 1); } return; }
    shown++; const bays = Math.max(2, Math.round(l / 1.35)), w = l / bays, warm = (k: number, j: number): number[] => { const h = Math.sin(seed * 431 + k * 17.3 + j * 7.9) * 0.5 + 0.5; return h < 0.14 ? [0.1, 0.07, 0.05, 0.4] : [1, 0.5 + 0.12 * h, 0.14 + 0.12 * h, 0.34 + 0.34 * h]; };
    // ground floor: doors and windows between posts, a pent roof over them
    for (let j = 0; j < bays; j++) { const t = (j + 0.5) * w, door = j === Math.floor(bays * 0.55), q = at(t, 0.05), c = warm(0, j); if ((j + i) % 4 === 3 && !door) { beam(t, 0.08, 0.1, w - 0.16, 0.05, 2.5); continue; } const z = door ? 0.08 : 0.95, h = door ? 2.25 : 1.35; glow.box(q[0], q[1], z, A, 0.04, w - 0.2, h, door ? [1, 0.6, 0.24, 0.8] : c); for (let e = 1; e < 4; e++) beam(t - w / 2 + 0.1 + (w - 0.2) * e / 4, 0.09, z, 0.045, 0.03, h); for (const v of door ? [0.75, 1.5] : [0.45, 0.9]) beam(t, 0.09, z + v, w - 0.2, 0.03, 0.04); }
    for (let j = 0; j <= bays; j++) beam(j * w, 0.08, 0, 0.13, 0.14, FIRST); beam(l / 2, 0.09, 2.45, l, 0.1, 0.16); canopy(home, a, b, n, FIRST + 0.02, 1.05, seed, KAWARA);
    // upper floors: lit windows from post to post; a balcony on some, small eaves over the others
    for (let k = 1; k < floors; k++) { const z = FIRST + EACH * (k - 1), balcony = (seed * 7.7 + k * 0.41) % 1 < 0.62 || k === floors - 1, lo = z + 0.62, hi = z + 2.12;
      for (let j = 0; j < bays; j++) { const t = (j + 0.5) * w, q = at(t, 0.05); glow.box(q[0], q[1], lo, A, 0.04, w - 0.12, hi - lo, warm(k, j)); for (let e = 1; e < 4; e++) beam(t - w / 2 + 0.06 + (w - 0.12) * e / 4, 0.085, lo, e === 2 ? 0.07 : 0.03, 0.03, hi - lo); for (const v of [0.5, 1]) beam(t, 0.085, lo + v, w - 0.12, 0.025, 0.03); }
      for (let j = 0; j <= bays; j++) beam(j * w, 0.07, z, 0.12, 0.12, EACH); for (const v of [lo - 0.12, hi]) beam(l / 2, 0.08, v, l, 0.12, 0.12);
      if (balcony) { const D = 0.72; beam(l / 2, D / 2, z - 0.06, l + 0.1, D, 0.12); for (const v of [0.34, 0.58, 0.86]) beam(l / 2, D - 0.04, z + v, l + 0.1, v > 0.8 ? 0.1 : 0.05, v > 0.8 ? 0.07 : 0.05); for (let j = 0; j <= bays; j++) beam(j * w, D - 0.04, z, 0.09, 0.09, 1.02); for (let j = 0; j <= bays; j += 2) beam(j * w, D / 2, z - 0.26, 0.1, D, 0.2); }
      else canopy(home, a, b, n, z + EACH - 0.12, 0.6, seed, KAWARA);
      // small round lamps under the eaves
      for (let j = k % 2; j < bays; j += 3) { const q = at((j + 0.5) * w, 0.4); glow.pipe([q[0], q[1], hi + 0.2], [q[0], q[1], hi + 0.38], 0.09, 8, [1, 0.78, 0.46, 5.5], 0.05); halo.push([q[0], q[1], hi + 0.26, 1, 0.68, 0.36, 0.75]); } }
    for (let t = 1.5; t < l; t += 3.4) { const q = at(t, 1.5); sources.push({ x: q[0], y: q[1], h: 3, c: [1, 0.7, 0.4], power: 0.075 }); }
    if (l > 5 && sign && (seed * 13 + i) % 1 < 0.75) { // the lit name of the house in a carved frame, on its corner
      const c = LAMPSIGNS[Math.floor(seed * 97 + i) % 3], t = seed > 0.5 ? 0.9 : l - 0.9, z = FIRST + 0.7, q = at(t, 1.02), W = 0.86, H = W / c.wide; home.box(q[0], q[1], z - 0.12, A, 0.42, W + 0.22, H + 0.24, dark, true); home.box(q[0], q[1], z + H + 0.12, A, 0.72, W + 0.55, 0.1, [KAWARA, seed, -1, 1], true); const e0 = at(t - W / 2, 1.24), e1 = at(t + W / 2, 1.24); cloth(sign, e0, e1, n, z, z + H, c, 1.15);
      for (const s of [-1, 1]) { glow.box(...at(t + s * (W / 2 + 0.115), 1.02), z, A, 0.3, 0.01, H, [1, 0.86, 0.62, 0.9]); } sources.push({ x: at(t, 2)[0], y: at(t, 2)[1], h: 4, c: [1, 0.8, 0.55], power: 0.06 }); }
  });
  let b = boxOf(p); if (seed * 5.3 % 1 < 0.5 && b.l < b.w * 1.7) b = turned(b); const rise = Math.min(3.6, b.w / 2 * 0.52);
  if (b.fill < 0.86) hipRoof(home, p, b.w > b.l ? turned(b) : b, eaves, Math.min(b.w, b.l) * 0.24 + 0.3, 1, seed); else roof(home, b, eaves, rise, 1, 0, seed, KAWARA, PLASTER);
  // a lookout on the roof of the proudest houses
  if (shown && floors > 3 && b.w > 5) { const P = placer(b), q = P(0, b.l * 0.18, 0), z = eaves + rise - 0.7, s = 2.9; home.box(q[0], q[1], z, b.a, s, s, 2.5, [PLASTER, seed, s, 2.5]); glow.box(q[0], q[1], z + 1, b.a, s + 0.06, s + 0.06, 1, [1, 0.56, 0.2, 0.5]); for (const u of [-1, -0.33, 0.33, 1]) for (const v of [-1, 1]) for (const f of [0, 1]) { const [c, e] = f ? [u, v] : [v, u], r = [q[0] + (c * Math.cos(b.a) + e * Math.sin(b.a)) * s / 2, q[1] + (-c * Math.sin(b.a) + e * Math.cos(b.a)) * s / 2]; home.box(r[0], r[1], z, b.a, 0.13, 0.13, 2.5, dark); } roof(home, { x: q[0], y: q[1], a: b.a, w: s, l: s, fill: 1 }, z + 2.5, 0.95, 0.6, s / 2, seed); }
}

/** Gas lamps with two arms, and a fence of short posts with a chain, along both banks. land: may something stand here? */
export function banks(g: Ground, river: AreaLine, wide: number, box: [number, number, number, number] | number[], land: (x: number, y: number) => boolean): void {
  const { home, metal, glow, sources, halo } = g; for (const k of [-1, 1]) { let next = 0, m = 0, last: number[] | null = null;
    for (let i = 1; i < river.p.length; i++) { const [a, b] = [river.p[i - 1], river.p[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.01) continue; const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
      for (; next < l; next += 1.7, m++) { const o = wide / 2 + 0.24, x = a[0] + ux * next + uy * k * o, y = a[1] + uy * next - ux * k * o; if (x < box[0] || x > box[2] || y < box[1] || y > box[3] || !land(x, y)) { last = null; continue; }
        metal.box(x, y, 0, Math.atan2(ux, uy), 0.16, 0.16, 0.82, OAK); metal.box(x, y, 0.82, Math.atan2(ux, uy), 0.21, 0.21, 0.09, [0.3, 0.3, 0.32, 0.3], true); if (last && Math.hypot(last[0] - x, last[1] - y) < 2.4) { const [p, q] = [last, [x, y, uy * k, -ux * k]], P = (r: number[], d: number, z: number): V => [r[0] + r[2] * d, r[1] + r[3] * d, z], e = Math.hypot(x - p[0], y - p[1]), side = (d: number, up: V, z0: number, z1: number, d1 = d): void => { const c = [P(p, d, z0), P(q, d, z0), P(q, d1, z1), P(p, d1, z1)] as const; if (d1 === d ? d * k > 0 : k < 0) home.quad(c[0], c[1], c[2], c[3], up, [0, 0, e, 0.4], [PLASTER, 0.3, e, 0.4]); else home.quad(c[1], c[0], c[3], c[2], up, [0, 0, e, 0.4], [PLASTER, 0.3, e, 0.4]); }; home.at(x, y); side(-0.5, [0, 0, 1], 0.08, 0.08, 0.36); side(-0.5, [-q[2], -q[3], 0], -0.32, 0.08); side(0.36, [q[2], q[3], 0], -0.1, 0.08); const c: V = [(x + last[0]) / 2, (y + last[1]) / 2, 0.46]; metal.pipe([last[0], last[1], 0.66], c, 0.018, 4, IRON); metal.pipe(c, [x, y, 0.66], 0.018, 4, IRON); } last = [x, y, uy * k, -ux * k];
        if (m % 8 === (k > 0 ? 1 : 5)) { // black iron, two lanterns of yellow glass
          const X = x, Y = y; metal.pipe([X, Y, 0], [X, Y, 0.7], 0.11, 8, IRON, 0.07); metal.pipe([X, Y, 0.7], [X, Y, 3.5], 0.05, 8, IRON, 0.04); metal.pipe([X - ux * 0.5, Y - uy * 0.5, 3.15], [X + ux * 0.5, Y + uy * 0.5, 3.15], 0.028, 6, IRON);
          for (const s of [-1, 1]) { const u = X + ux * s * 0.5, v = Y + uy * s * 0.5; metal.pipe([u, v, 3.12], [u, v, 3.28], 0.03, 6, IRON, 0.11); glow.pipe([u, v, 3.28], [u, v, 3.62], 0.105, 6, [1, 0.6, 0.24, 2.6], 0.155); metal.pipe([u, v, 3.62], [u, v, 3.84], 0.19, 6, IRON, 0.03); halo.push([u, v, 3.45, 1, 0.62, 0.28, 1.5]); } sources.push({ x: X, y: Y, h: 3.5, c: [1, 0.72, 0.4], power: 0.3 }); } } next -= l; } }
}
