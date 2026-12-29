import type { Route } from '../sim/route.ts';
import type { Shape } from './shape.ts';
import { TUBE } from './measures.ts';

const CEIL = 5.75, KERB = 0.62;

/** Builds the tube between its mouths. c concrete, p panels, m metal, l lamps, t the lamp rows. */
export function tunnel(route: Route, mouth: [number, number], c: Shape, p: Shape, m: Shape, l: Shape, t: Shape): void {
  const [a, b] = mouth, w = (s: number): number => route.edge(s), grey = [0.26, 0.26, 0.25, 0.3], dark = [0.05, 0.05, 0.05, 0.2];
  // kerb, panels up to 3.4 m, bare concrete above, slanted corner, ceiling
  for (const k of [-1, 1]) {
    const line = (pts: [number, number][]): [number, number][] => k > 0 ? pts : pts.map(([d, h]) => [-d, h] as [number, number]).reverse();
    c.sweep(a, b, 1.7, (s) => line([[w(s), 0], [w(s) + 0.02, 0.3], [w(s) + 0.06, KERB], [w(s) + 0.55, KERB]]));
    p.sweep(a, b, 1.7, (s) => line([[w(s) + 0.55, KERB], [w(s) + 0.55, 3.38]]));
    c.sweep(a, b, 1.7, (s) => line([[w(s) + 0.55, 3.38], [w(s) + 0.62, 3.42], [w(s) + 0.62, 4.9], [w(s) - 0.35, CEIL]]));
  }
  c.sweep(a, b, 1.7, (s) => [[w(s) - 0.35, CEIL], [0, CEIL], [-w(s) + 0.35, CEIL]]);
  // lamps stand at whole steps of the gap, where the shaders expect them
  const first = Math.ceil(a / TUBE.gap + 0.5) * TUBE.gap, last = Math.floor(b / TUBE.gap - 0.5) * TUBE.gap;
  for (const k of [-1, 1]) t.sweep(first - TUBE.gap / 2, last + TUBE.gap / 2, TUBE.gap / 2, (s) => { const d = k * (w(s) - 0.17); return [[d - 0.13, TUBE.high - 0.02], [d - 0.13, TUBE.high - 0.07], [d + 0.13, TUBE.high - 0.07], [d + 0.13, TUBE.high - 0.02]]; }, [1, 0.5, 0.12, 15]);
  for (let s = first; s <= last + 0.1; s += TUBE.gap) for (const k of [-1, 1]) {
    const d = k * (w(s) - 0.12);
    m.box(s, d, TUBE.high - 0.01, TUBE.gap - 0.03, 0.42, 0.16, grey);
    m.pipe([s, d, TUBE.high + 0.16], [s, d, TUBE.high + 0.5], 0.02, undefined, 5, grey);
  }
  // ribs in the ceiling, cable trays, pipes, handrail on the service walk
  for (let s = a + 6; s < b; s += 10.2) c.box(s, 0, CEIL - 0.16, 0.5, w(s) * 2 - 0.8, 0.2);
  for (let s = a, i = 0; s < b - 3.4; s += 3.4, i++) {
    const e = s + 3.4;
    for (const [k, h, r] of [[-1, 4.35, 0.07], [-1, 4.15, 0.045], [-1, 4.02, 0.045], [1, 4.3, 0.1], [1, 3.72, 0.035]]) m.pipe([s, k * (w(s) + 0.5), h], [e, k * (w(e) + 0.5), h], r, undefined, 7, h === 4.3 ? [0.42, 0.1, 0.07, 0.5] : grey);
    if (i % 2 === 0) m.box(s, -w(s) - 0.52, 3.95, 0.06, 0.2, 0.55, dark);
    if (i % 2 === 0) m.box(s, w(s) + 0.12, KERB, 0.05, 0.05, 0.95, grey); for (const h of [0.5, 0.93]) m.pipe([s, w(s) + 0.12, KERB + h], [e, w(e) + 0.12, KERB + h], 0.022, undefined, 6, grey);
  }
  // jet fans in pairs
  for (let s = a + 60; s < b - 40; s += 102) for (const d of [-1.5, 1.5]) {
    m.pipe([s - 2.1, d, CEIL - 0.72], [s + 2.1, d, CEIL - 0.72], 0.48, undefined, 18, [0.4, 0.4, 0.37, 0.7]);
    for (const o of [-2.1, 2.1]) { m.pipe([s + o - 0.12, d, CEIL - 0.72], [s + o + 0.12, d, CEIL - 0.72], 0.55, undefined, 18, grey); m.pipe([s + o * 0.99, d, CEIL - 0.72], [s + o * 1.04, d, CEIL - 0.72], 0.4, 0.05, 14, dark); }
    for (const o of [-1.3, 1.3]) m.box(s + o, d, CEIL - 0.3, 0.12, 0.9, 0.3, dark);
  }
  // emergency phones, fire boxes with their red lamp, doors with the green running-man light
  for (let s = a + 25; s < b - 10; s += 51) {
    m.box(s, -w(s) - 0.5, 1.1, 0.9, 0.16, 1.2, [0.36, 0.05, 0.03, 0.5]); l.box(s, -w(s) - 0.38, 2.45, 0.16, 0.12, 0.16, [1, 0.06, 0.03, 9]);
    m.box(s + 20, w(s + 20) + 0.52, KERB, 1.25, 0.08, 2.1, [0.1, 0.22, 0.15, 0.4]); l.box(s + 20, w(s + 20) + 0.42, 2.95, 1.1, 0.1, 0.38, [0.12, 1, 0.42, 3.4]); l.box(s + 20, w(s + 20) + 0.36, 3.03, 0.3, 0.03, 0.24, [0.9, 1, 0.95, 4]);
  }
  // mouths: a tall concrete face with a painted beam and lamps, retaining walls that rise toward it
  for (const [s, way] of [[a, -1], [b, 1]]) {
    const e = w(s) + 0.62, deep = 1.6, mid = s - way * deep / 2, low = -route.height(s) - 0.5;
    for (const k of [-1, 1]) c.box(mid, k * (e + 17), low, deep, 34, 9.2 - low);
    c.box(mid, 0, CEIL, deep, e * 2, 9.2 - CEIL); c.box(s + way * 0.1, 0, 9.2, deep + 0.7, e * 2 + 69, 0.45);
    for (let d = -e; d < e; d += 1.24) m.box(s + way * 0.03, d + 0.62, CEIL + 0.05, 0.05, 1.24, 0.42, Math.round((d + e) / 1.24) % 2 ? [0.5, 0.36, 0.03, 0.3] : dark);
    for (const d of [-4.4, 0, 4.4]) l.box(s + way * 0.12, d, CEIL + 0.62, 0.05, 0.5, 0.34, [1, 0.62, 0.2, 7]);
    for (const k of [-1, 1]) {
      const from = way < 0 ? s - 58 : s, to = way < 0 ? s : s + 58, rise = (q: number): number => 0.98 + 7.6 * Math.max(0, 1 - Math.abs(q - s) / 58) ** 1.5;
      c.sweep(from, to, 2, (q) => { const o = w(q) + 0.42, h = rise(q), pts: [number, number][] = [[o, -1], [o + 0.05, h], [o + 0.5, h], [o + 0.6, -1]]; return k > 0 ? pts : pts.map(([d, y]) => [-d, y] as [number, number]).reverse(); });
    }
  }
}
