import type { Route } from '../sim/route.ts';
import type { Part } from '../sim/endless.ts';
import type { LoopPlan, PassPlan } from '../sim/winding.ts';
import { Rng } from '../sim/rng.ts';
import { bridge } from './bridgeShape.ts';
import { Boxes, buildCity, type City, type Plot } from './cityShape.ts';
import { harbour } from './harbourShape.ts';
import { DOT, LAMP, spot, WHERE, type Sheet } from './measures.ts';
import { buildLoop, type Built } from './loopShape.ts';
import { buildPass } from './passShape.ts';
import { raw, split, type Raw } from './raw.ts';
import { osakaHouses, osakaShape, type OsakaHouse } from './osakaShape.ts';
import { shibuyaShape, shibuyaTown } from './shibuyaShape.ts';
import { plainStreet, streetFloor, streetShape, taken, town, type Town } from './streetShape.ts';
import { banks, dryOf } from './banks.ts';
import { Shape } from './shape.ts';
import { tunnel } from './tunnelShape.ts';

// Works out every mesh of one piece of road, as plain numbers. No three.js in here or in anything it uses,
// so the same code runs while loading and in the web worker that prepares new road while you drive.

const TOP = 0.98; // concrete part of the side wall
const STEEL = [0.3, 0.31, 0.31, 0.5], DARK = [0.06, 0.062, 0.065, 0.4];
/** colour of lamp k on the fixed map */
export const lampOf = (k: number): number[] => { const v = Math.floor(k / 5) * 0.618 + 0.31, g = v - Math.floor(v); return g > 0.74 ? [0.84, 1, 0.94] : g < 0.34 ? [1, 0.53, 0.19] : [1, 0.8, 0.58]; };
const dotOf = (n: number): number => { const g = (n % 8) * 0.618; return (g - Math.floor(g)) * 0.4 + 0.75; };

/** what stands where on a piece of road */
export interface Span { from: number; to: number; screens: number; share: number; streets: boolean; signs: number[]; tone: number[] | null; mouth: [number, number] | null; water: [number, number] | null; /** open water on this side */ shore?: number; seed?: number }

/** One part of the endless road. */
export function buildPart(part: Part, sheet: Sheet): Raw[] {
  const { plan, mouth, length: n } = part;
  if (plan.look === 'loop') return ready(part, buildLoop(part, plan as LoopPlan, sheet));
  if (plan.look === 'pass') return ready(part, buildPass(part, plan as PassPlan, sheet));
  if (part.street) {
    const own = plan.shibuya ? shibuyaTown(part) : plan.osaka ? null : town(part);
    return new Builder(part, sheet, { from: 0, to: n, screens: 0, share: 0, streets: false, signs: [], tone: plan.lamp, mouth: null, water: null }, {
      seed: plan.seed, rows: [[0, n]], rings: 3, far: false, fenced: true, first: plan.osaka ? osakaHouses(part) : undefined, taken: own ? taken(part, own) : undefined,
      street: { from: part.street[0], to: part.street[1], sides: plan.street!.crossings.filter((c) => c.side).map((c) => [c.at - c.side - 14, c.at + c.side + 14] as [number, number]) } }, part, own).out.flatMap((r) => split(r));
  }
  return [...heaped(part).flatMap((r) => split(r)), ...build(part, sheet, { from: 0, to: n, screens: 0, share: plan.screens ?? 0, streets: false, signs: plan.signs ?? [], tone: plan.lamp, mouth, water: plan.deck ?? null, shore: plan.shore, seed: plan.seed },
    { seed: plan.seed, rows: plan.deck ? [[0, plan.deck[0] - 70], [plan.deck[1] + 70, n]] : mouth ? [[0, mouth[0] - 6], [mouth[1] + 6, n]] : [[plan.bare?.[0] ?? 0, n - (plan.bare?.[1] ?? 0)]], rings: 3, far: false, fenced: true, mood: plan.mood, sides: plan.shore ? [-plan.shore] : undefined, town: plan.town })];
}
export const build = (route: Route, sheet: Sheet, span: Span, plot?: Plot): Raw[] => new Builder(route, sheet, span, plot).out.flatMap((r) => split(r));

/** a place that comes finished from its own file: only the road itself is added */
const ready = (route: Part, b: Built): Raw[] => [surface(route), ...heaped(route), ...b.meshes, glows(b.halo.at, b.halo.tint, b.halo.big)].flatMap((r) => split(r));
const heaped = (part: Part): Raw[] => { const dry = dryOf(part); return dry ? [banks(part, dry).raw('area-snow', -4)] : []; };
function surface(route: Route): Raw {
  const s = new Shape(route);
  s.sweep(0, route.length, 1.5, (at) => { const w = route.edge(at); return [[-w, 0], [-w / 3, 0], [w / 3, 0], [w, 0]]; });
  return s.raw('asphalt', -3);
}
/** glow in the damp air around every lamp */
function glows(at: number[], tint: number[], big: number[]): Raw {
  const glow = raw('halo', 3, [0, 1, 2, 0, 2, 3], { position: [[-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3], uv: [[0, 0, 1, 0, 1, 1, 0, 1], 2], spot: [at, 3], glow: [tint, 3], wide: [big, 1] });
  glow.many = at.length / 3; return glow;
}

class Builder {
  readonly out: Raw[] = [];
  /** lamps far from the road: place, colour, size of the glow */
  private far: number[][] = [];
  private route: Route; private sheet: Sheet; private span: Span; private city: City;
  /** a part that comes down to street level, and the houses of its street */
  private low: Part | null; private town: Town | null;
  constructor(route: Route, sheet: Sheet, span: Span, plot?: Plot, low: Part | null = null, own: Town | null = null) {
    this.low = low; this.town = own;
    this.route = route; this.sheet = sheet; this.span = span; this.city = buildCity(route, sheet, plot);
    this.out.push(...this.city.meshes);
    if (low) { const f = new Shape(low); streetFloor(low, f); this.keep(f, 'street-floor', -3); } else this.out.push(surface(route));
    this.walls(); this.lamps(); this.gantries();
  }
  keep(s: Shape | Boxes, stuff: string, order = 0): void { if (s instanceof Shape ? s.count : s.pos.length) this.out.push(s.raw(stuff, order)); }

  private walls(): void {
    const { route } = this, c = new Shape(route), m = new Shape(route), l = new Shape(route), { from, to, screens, share, streets, mouth } = this.span, { low } = this, hole: [number, number] | null = mouth ?? (low ? [low.street![0] - 10, low.street![1] + 10] : null), open: [number, number][] = hole ? [[from, hole[0]], [hole[1], to]] : [[from, to]];
    const clear = (s: number): boolean => !hole || s < hole[0] - 1 || s > hole[1] + 1;
    const w = (s: number): number => route.edge(s);
    for (const [from, to] of open) {
    c.sweep(from, to, 1.5, (s) => [[w(s), 0], [w(s) + 0.015, 0.22], [w(s) + 0.09, TOP], [w(s) + 0.33, TOP], [w(s) + 0.36, -1.1]]);
    c.sweep(from, to, 1.5, (s) => [[-w(s) - 0.36, -1.1], [-w(s) - 0.33, TOP], [-w(s) - 0.09, TOP], [-w(s) - 0.015, 0.22], [-w(s), 0]]);
    c.sweep(from, to, 3, (s) => [[w(s) + 0.36, -1.1], [w(s) - 1.8, -1.35], [w(s) - 2.4, -2.9], [-w(s) + 2.4, -2.9], [-w(s) + 1.8, -1.35], [-w(s) - 0.36, -1.1]]);
    }
    // low walls along the streets, for now
    if (streets) for (const [a, b] of [[0, from], [to, route.length]]) for (const k of [-1, 1]) c.sweep(a, b, 1.5, (s) => k > 0 ? [[w(s), 0], [w(s), 0.5], [w(s) + 0.2, 0.5]] : [[-w(s) - 0.2, 0.5], [-w(s), 0.5], [-w(s), 0]]);
    // steel handrail on top of the right wall: posts and two pipes
    for (let s = from; s < to; s += 2) {
      if (!clear(s) || !clear(s + 2)) continue;
      if (Math.round((s - from) / 2) % 2 === 0) { m.box(s, w(s) + 0.21, TOP, 0.07, 0.09, 0.36, STEEL); m.box(s, w(s) + 0.21, TOP, 0.2, 0.2, 0.015, STEEL); } // every 4 m: at 2 m they strobed
      const e = Math.min(to, s + 2);
      for (const h of [0.17, 0.34]) m.pipe([s, w(s) + 0.21, TOP + h], [e, w(e) + 0.21, TOP + h], h > 0.3 ? 0.045 : 0.03, undefined, 7, STEEL);
      // little lamps that draw the bend, as in the photo
    }
    for (let n = 0; from + (n + 0.5) * DOT < to; n++) {
      const s = from + (n + 0.5) * DOT; if (!clear(s)) continue; // none inside the tunnel
      l.box(s, w(s) + 0.075, TOP - 0.13, 0.2, 0.02, 0.06, [0.66, 0.84, 1, 11 * dotOf(n)]); m.box(s, w(s) + 0.085, TOP - 0.15, 0.2, 0.03, 0.075, DARK);
    }
    // sound wall on the left: grey steel sheets with ribs between posts, in long pieces
    for (let s = screens; s < to; s += 4) {
      if (!clear(s) || !clear(s + 4)) continue;
      const run = Math.floor(s / 68), piece = streets ? run % 3 : (run * 0.618 + share * 3.1) % 1 < share ? 1 : 0;
      const base = -w(s) - 0.21;
      if (piece !== 0) {
        m.box(s, base, TOP, 0.12, 0.16, 2.05, STEEL);
        for (let h = 0; h < 4; h++) m.sweep(s + 0.06, s + 3.94, 1.94, (at) => { const d = -w(at) - 0.21, y = TOP + 0.03 + h * 0.5; return [[d - 0.04, y + 0.5], [d + 0.045, y + 0.47], [d + 0.045, y + 0.36], [d + 0.02, y + 0.33], [d + 0.045, y + 0.3], [d + 0.045, y + 0.19], [d + 0.02, y + 0.16], [d + 0.045, y + 0.13], [d + 0.045, y + 0.02], [d, y]]; }, [0.27, 0.28, 0.285, 0.12]);
      } else {
        m.box(s, base, TOP, 0.07, 0.09, 0.36, STEEL); m.box(s + 2, base, TOP, 0.07, 0.09, 0.36, STEEL);
        for (const h of [0.17, 0.34]) m.pipe([s, base, TOP + h], [s + 4, -w(s + 4) - 0.21, TOP + h], h > 0.3 ? 0.045 : 0.03, undefined, 7, STEEL);
      }
    }
    // drains in the gutter, cable pipes and boxes on the wall, legs under the deck
    for (let s = from + 7; s < to; s += 20) for (const k of [-1, 1]) m.box(s, k * (w(s) - 0.26), 0.004, 0.6, 0.32, 0.006, [0.05, 0.05, 0.05, 0.6]);
    for (let s = from; s < to - 3; s += 6) if (clear(s) && clear(s + 6)) m.pipe([s, w(s) + 0.05, 0.6], [s + 6, w(s + 6) + 0.05, 0.6], 0.028, undefined, 6, [0.2, 0.2, 0.19, 0.2]);
    for (let s = from + 15; s < to; s += 41) {
      m.box(s, w(s) - 0.02, 0.42, 0.45, 0.16, 0.42, [0.33, 0.34, 0.33, 0.2]);
      const h = route.height(s); if (h > 5 && !this.span.water && clear(s) && !this.crossing(s, h)) { c.box(s, 0, -h, 2.2, 3.4, h - 3.6); c.box(s, 0, -3.9, 2.4, 9.5, 1.1); }
    }
    if (low) this.streets(low, c, m, l);
    if (mouth) { const t = new Shape(route), rows = new Shape(route); tunnel(route, mouth, c, t, m, l, rows); this.keep(t, 'panels', -4); this.keep(rows, 'tubes', -5); }
    if (this.span.shore) harbour(route, this.span.shore, this.span.seed ?? 1, c, l, (s, stuff, order) => this.keep(s, stuff, order), this.out, this.far);
    if (this.span.water) {
      const [a, b] = this.span.water, sea = new Shape(route), lit = new Shape(route), road = new Shape(route); bridge(route, a, b, c, l, lit, road); this.keep(road, 'tiles', 2); this.keep(lit, 'rainbow', -5);
      // level water, wide, in strips across the road; quays at both ends
      sea.sweep(a, b, 17, (s) => { const h = 0.05 - route.height(s); return [-420, -120, -30, 0, 30, 120, 420].map((d) => [d, h - route.bank(s) * d] as [number, number]); });
      this.keep(sea, 'water', -2);
      for (const s of [a, b]) c.box(s, 0, -route.height(s) - 0.5, 3, 840, 3.2);
    }
    this.keep(c, 'concrete', -4); this.keep(m, 'metal', -5); this.keep(l, 'glow', -5);
  }

  /** Everything along the stretch at ground level. */
  private streets(low: Part, c: Shape, m: Shape, l: Shape): void {
    const keep = (s: Shape | Boxes, stuff: string, order: number): void => { this.keep(s, stuff, order); };
    if (low.plan.osaka) { streetShape(low, c, m, l); osakaShape(low, this.city.lots.filter((b): b is OsakaHouse => 'first' in b), c, m, l, keep); }
    else (low.plan.shibuya ? shibuyaShape : plainStreet as typeof shibuyaShape)(low, this.town!, c, m, l, keep);
    for (const r of this.out) if (r.stuff === 'shibuya-train') r.ball = [0, 0, 0, 1e5]; // moved by the graphics chip: never left out as out of view
  }

  /** Would a leg here come down on a lower turn of the same road? */
  private crossing(s: number, h: number): boolean {
    const { route } = this, a = route.at(s, { x: 0, z: 0, psi: 0, k: 0 }), b = { ...a };
    for (let q = 0; q < route.length; q += 3) if (Math.abs(q - s) > 25 && route.height(q) < h - 3) { route.at(q, b); if (Math.hypot(a.x - b.x, a.z - b.z) < route.edge(q) + 3) return true; }
    return false;
  }

  private lamps(): void {
    const { route } = this, m = new Shape(route), l = new Shape(route), at: number[] = [], tint: number[] = [];
    for (let k = 0; (k + 1) * LAMP.gap < route.length + 0.5; k++) {
      const s = (k + 0.5) * LAMP.gap, w = route.edge(s), c = this.span.tone ?? lampOf(k), d = -w - 0.2, { mouth } = this.span;
      if (mouth && s > mouth[0] - 8 && s < mouth[1] + 8) continue;
      const low = this.low?.street; if (low && s > low[0] - 14 && s < low[1] + 14) { at.push(...m.world(s, -LAMP.reach, LAMP.high - 0.03)); tint.push(...c); continue; } // the street sets up its own there
      const pole = [0.23, 0.235, 0.23, 0.45];
      m.pipe([s, d, 0.4], [s, d, 7.6], 0.095, 0.07, 9, pole);
      m.box(s, d, 0.35, 0.34, 0.34, 0.05, pole); m.box(s, d + 0.1, 1.5, 0.16, 0.05, 0.42, pole);
      let was: [number, number, number] = [s, d, 7.6];
      for (let i = 1; i <= 6; i++) { const t = i / 6, next: [number, number, number] = [s, d + (-LAMP.reach - 0.35 - d) * (1 - Math.cos(t * Math.PI / 2)), 7.6 + (LAMP.high + 0.08 - 7.6) * Math.sin(t * Math.PI / 2)]; m.pipe(was, next, 0.055, 0.05, 7, pole); was = next; }
      m.box(s, -LAMP.reach, LAMP.high + 0.03, 0.3, 0.78, 0.1, [0.16, 0.165, 0.17, 0.4]);
      l.box(s, -LAMP.reach + 0.02, LAMP.high, 0.22, 0.62, 0.025, [...c, 70]);
      at.push(...m.world(s, -LAMP.reach, LAMP.high - 0.03)); tint.push(...c);
    }
    this.keep(m, 'metal'); this.keep(l, 'glow');
    const red: number[][] = this.city.lots.filter((b) => b.h > 62).map((b) => [b.x, b.h + 6, b.z]);
    for (const p of red) { at.push(...p); tint.push(1, 0.03, 0.02); }
    const lampsN = at.length / 3 - red.length, big: number[] = Array.from({ length: at.length / 3 }, (_, i) => i < lampsN ? 5.5 : 9);
    // all the small lights of a city at night: doorways, vending machines, car parks, signs around the corner
    const rnd = new Rng(8), some = [[1, 0.8, 0.55], [1, 0.8, 0.55], [0.8, 0.95, 1], [0.8, 0.95, 1], [0.35, 1, 0.75], [1, 0.45, 0.16], [0.4, 0.6, 1], [1, 0.2, 0.3]];
    for (const b of this.city.lots) for (let i = 0; i < (b.s > 0 ? 2 : 1); i++) {
      const a = b.a + Math.floor(rnd.next() * 4) * Math.PI / 2, c = some[Math.floor(rnd.next() * some.length)], q = rnd.range(-0.45, 0.45), long = Math.abs(Math.cos(a - b.a)) > 0.5 ? b.w : b.l, across = long === b.w ? b.l : b.w;
      at.push(b.x + Math.cos(a) * (long / 2 + 0.7) - Math.sin(a) * across * q, b.s > 0 ? rnd.range(2, Math.max(3, Math.min(b.h, route.height(b.s) - 7))) : rnd.next() < 0.6 ? rnd.range(2, 6) : rnd.range(6, Math.min(b.h, 34)), b.z + Math.sin(a) * (long / 2 + 0.7) + Math.cos(a) * across * q);
      tint.push(...c); big.push(rnd.range(1.4, 3.4));
    }
    for (const f of this.far) { at.push(f[0], f[1], f[2]); tint.push(f[3], f[4], f[5]); big.push(f[6]); }
    this.out.push(glows(at, tint, big));
  }

  /** Green signs on a steel frame across the road. */
  private gantries(): void {
    const { route } = this, m = new Shape(route), g: number[][] = [];
    const pos: number[] = [], tex: number[] = [], idx: number[] = [];
    if (!this.span.signs.length) return;
    this.span.signs.forEach((s, n) => {
      const i = n % 2, to = WHERE.findIndex((q) => q[0] === (route as Part).plan?.to);
      const w = route.edge(s), grey = [0.3, 0.31, 0.3, 0.3];
      for (const k of [-1, 1]) m.pipe([s, k * (w + 0.75), -1], [s, k * (w + 0.75), 7.9], 0.17, 0.15, 12, grey);
      for (const h of [6.2, 7.7]) for (const o of [0, 0.7]) m.pipe([s + o, -w - 0.9, h], [s + o, w + 0.9, h], 0.07, undefined, 8, grey);
      for (let d = -w; d < w; d += 1.5) { m.pipe([s, d, 6.2], [s, d + 0.75, 7.7], 0.035, undefined, 6, grey); m.pipe([s, d + 0.75, 7.7], [s, d + 1.5, 6.2], 0.035, undefined, 6, grey); m.pipe([s, d, 6.2], [s + 0.7, d, 6.2], 0.03, undefined, 6, grey); }
      const [u, v, a, b] = spot(this.sheet.green[i || to < 0 ? WHERE.length : to]), wide = 5.6, high = 2.8, d0 = i ? -3 : 1.4, h0 = 5.55;
      const q = [[-wide / 2, 0], [wide / 2, 0], [wide / 2, high], [-wide / 2, high]].map(([x, y]) => m.world(s - 0.28, d0 + x, h0 + y));
      const o = pos.length / 3; q.forEach((p) => pos.push(...p)); tex.push(u, v + b, u + a, v + b, u + a, v, u, v); idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
      m.box(s - 0.21, d0, h0 - 0.03, 0.08, wide + 0.06, high + 0.06, [0.2, 0.2, 0.2, 0.2]);
      for (let k = 0; k < 4; k++) { const d = d0 - wide / 2 + (k + 0.5) * wide / 4; m.pipe([s - 0.2, d, h0 - 0.1], [s - 1.1, d, h0 - 0.16], 0.025, undefined, 6, grey); m.box(s - 1.15, d, h0 - 0.2, 0.16, 0.5, 0.1, grey); }
      g.push(q[0]);
    });
    this.keep(m, 'metal');
    this.out.push(raw('board', 0, idx, { position: [pos, 3], uv: [tex, 2] }));
  }
}
