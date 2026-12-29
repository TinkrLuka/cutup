import type { Route } from '../sim/route.ts';
import type { Shape } from './shape.ts';
import { HIGH, LINE } from './measures.ts';

/** Everything of the bridge between metres a and b. c concrete, r coloured light. */
export function bridge(route: Route, a: number, b: number, c: Shape, l: Shape, r: Shape, road: Shape): void {
  const w = (s: number): number => route.edge(s) + 1.15, spans = Math.max(1, Math.round((b - a - 272) / 385));
  const towers = Array.from({ length: spans + 1 }, (_, i) => a + 136 + ((b - a - 272) * i) / spans);
  // height of the cable above the road: up from the shore, then hanging from tower to tower
  const cable = (s: number): number => {
    const first = towers[0], last = towers[spans];
    if (s <= first) return 2 + (HIGH - 2) * Math.max(0, (s - a) / (first - a)) ** 1.55;
    if (s >= last) return 2 + (HIGH - 2) * Math.max(0, (b - s) / (b - last)) ** 1.55;
    const long = (last - first) / spans, u = (((s - first) / long) % 1) * 2 - 1;
    return 5 + (HIGH - 5) * u * u;
  };
  /** 0 on the road to the bridge, 1 once you are on it */
  const FADE = 110, wake = (s: number): number => { const t = Math.max(0, Math.min(1, Math.min(s - a + FADE, b + FADE - s) / FADE)); return t * t * (3 - 2 * t); };
  const FLOOD = 0, EDGE = 1, RUN = 2, TINT = 3;
  for (const k of [-1, 1]) {
    for (let s = a; s < b - 3.3; s += 3.4) {
      const e = s + 3.4, n = Math.round((s - a) / 3.4), mid = s + 1.7;
      r.pipe([s, k * w(s), cable(s)], [e, k * w(e), cable(e)], 0.26, undefined, 10, [TINT, 0.75, 0.26]);
      if (n % 3 === 0 && cable(s) > 2.5) r.pipe([s, k * w(s), -0.8], [s, k * w(s), cable(s)], 0.05, undefined, 6, [TINT, 0.42, 0.05]);
      if (n % 2 === 0 && cable(s) > 3.6) r.box(s, k * (w(s) - 0.3), cable(s) + 0.1, 0.34, 0.2, 0.3, [RUN, 7]);
      // truss under the deck
      r.pipe([s, k * w(s), -0.9], [e, k * w(e), -0.9], 0.16, undefined, 6, [TINT, 0.6, 0.16]); r.pipe([s, k * w(s), -4.4], [e, k * w(e), -4.4], 0.2, undefined, 6, [TINT, 0.5, 0.2]);
      r.pipe([s, k * w(s), n % 2 ? -0.9 : -4.4], [e, k * w(e), n % 2 ? -4.4 : -0.9], 0.11, undefined, 6, [TINT, 0.5, 0.11]);
      r.box(mid, k * (w(s) + 0.22), -1.05, 2.6, 0.06, 0.09, [RUN, 3]);
    }
    // towers: two tapered legs from the water up, every plate its own step
    for (const s of towers) {
      const low = -route.height(s) - 0.4, d = k * (w(s) + 1.9);
      for (const [y0, y1, r0, r1] of [[low, 0, 3, 2.6], [0, HIGH + 1.6, 2.5, 1.8]]) {
        const steps = Math.ceil((y1 - y0) / 3);
        for (let i = 0; i < steps; i++) {
          const u = i / steps, size = r0 + (r1 - r0) * u, h0 = y0 + (y1 - y0) * u, tall = (y1 - y0) / steps;
          r.box(s, d, h0, size * 1.25, size, tall, [FLOOD, 1.5]);
          if (y0 === 0) for (const o of [-1, 1]) { r.box(s + o * (size * 0.625 + 0.02), d - k * (size / 2 - 0.05), h0 + 0.1, 0.07, 0.1, tall - 0.2, [EDGE, 4]); r.box(s + o * (size * 0.625 + 0.05), d, h0 + 0.35, 0.1, size * 0.5, tall - 0.7, [FLOOD, 0.8]); }
        }
      }
      l.box(s, d, HIGH + 1.7, 0.5, 0.5, 0.5, [1, 0.04, 0.03, 12]);
      c.box(s, d, low, 10, 9, 2.6);
    }
  }
  // beams between the legs, with a line of light on both faces, and braces in the top field
  for (const s of towers) {
    const wide = w(s) * 2 + 3.4;
    for (const [y, h] of [[8.6, 2.6], [25, 2.2], [HIGH - 2.6, 2.8], [-6.4, 2]]) {
      r.box(s, 0, y, 2.1, wide, h, [FLOOD, 1.7]);
      if (y > 0) for (const o of [-1.08, 1.08]) for (const at of [0.12, h - 0.2]) r.box(s + o, 0, y + at, 0.05, wide - 1.6, 0.09, [EDGE, 4]);
    }
    for (const k of [-1, 1]) for (const [y0, y1] of [[11.2, 25], [27.2, HIGH - 2.6]]) r.pipe([s, -k * wide / 2 + k, y0], [s, k * wide / 2 - k, y1], 0.3, undefined, 10, [FLOOD, 1.3, 0.3]);
  }
  // glowing road and walls
  road.sweep(a - FADE, b + FADE, 3.4, (s) => { const e = route.edge(s) - 0.02; return [[-e, 0.006], [0, 0.006], [e, 0.006]]; }, (s) => [0, wake(s)]);
  for (const k of [-1, 1]) r.sweep(a - FADE, b + FADE, 3.4, (at) => { const d = k * (route.edge(at) + LINE[0]), o: [number, number][] = [[d, LINE[1]], [d - k * 0.035, LINE[1] + 0.02], [d - k * 0.035, LINE[1] + 0.06], [d, LINE[1] + 0.08]]; return k > 0 ? o : o.reverse(); }, (s) => [RUN, 1.9 * wake(s)]);
  for (const k of [-1, 1]) road.sweep(a - FADE, b + FADE, 3.4, (s) => { const e = route.edge(s), o: [number, number][] = [[k * (e - 0.012), 0.01], [k * e, 0.22], [k * (e + 0.07), 0.95]]; return k > 0 ? o : o.reverse(); }, (s) => [1, wake(s)]);
  // both shores: a block of concrete on each side that holds the cables, and a gate of light between them
  for (const [s, out] of [[a, -1], [b, 1]]) {
    const low = -route.height(s) - 0.4, wide = route.edge(s) + 0.5;
    for (const k of [-1, 1]) {
      const d = k * (wide + 3.1);
      c.box(s + out * 9, d, low, 26, 6.2, 3.4 - low); c.box(s + out * 11, d, 3.4, 18, 5, 1.7); c.box(s + out * 13, d, 5.1, 10, 3.8, 1.5); // stepped, like a stair to the cable
      c.box(s + out * 9, d, low, 30, 8.6, 3);
      for (let i = 0; i < 4; i++) r.box(s + out * (1 + i * 5.4), k * (wide - 0.03), 0.95, 1.1, 0.05, 2.1, [FLOOD, 1.2]); // lit fields toward the road
      for (const [x, y, l] of [[9, 3.42, 25.6], [11, 5.12, 17.6], [13, 6.62, 9.6]]) r.box(s + out * x, k * (wide + (y > 6 ? 1.2 : y > 5 ? 0.6 : 0.02)), y - 0.1, l, 0.06, 0.1, [RUN, 3]);
      // the gate: two posts and a beam, the first thing in colour
      const post = k * (wide + 0.9), g = s + out * 24;
      c.box(g, post, low, 3.4, 2.6, 3 - low);
      for (let i = 0; i < 4; i++) { r.box(g, post, 3 + i * 2.6, 1.9 - i * 0.12, 1.5 - i * 0.1, 2.56, [FLOOD, 1.5]); for (const o of [-1, 1]) r.box(g + o * (1 - i * 0.06), post, 3.15 + i * 2.6, 0.06, 0.16, 2.2, [EDGE, 4]); }
    }
    const g = s + out * 24, full = wide * 2 + 3.6;
    r.box(g, 0, 11.6, 1.5, full, 1.8, [FLOOD, 1.7]); r.box(g, 0, 9.9, 0.9, full - 3, 0.5, [FLOOD, 1.4]);
    for (const o of [-0.78, 0.78]) for (const h of [11.7, 13.2]) r.box(g + o, 0, h, 0.05, full - 0.4, 0.09, [EDGE, 4]);
    // lamps along the quay
    for (let i = -12; i <= 12; i++) { const d = i * 13; if (Math.abs(d) < wide + 9) continue; const top = -route.height(s) + 2.7; c.box(s + out * 1, d, top, 0.14, 0.14, 3.4); l.box(s + out * 1, d, top + 3.4, 0.36, 0.36, 0.3, [1, 0.72, 0.42, 9]); }
  }
}
