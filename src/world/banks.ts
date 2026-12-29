import { Shape } from './shape.ts';
import type { Route } from '../sim/route.ts';
import type { Part } from '../sim/endless.ts';

type V = [number, number, number];
const wave = (s: number, k: number): number => 0.5 + 0.5 * Math.sin(s * 0.61 * k + 1.7 * Math.sin(s * 0.37 * k + 0.6)) * Math.cos(s * 0.23 * k + 1.3);
/** how the heap lies, from the road to the wall, and how high it is there */
const OUT = [-0.55, -0.34, -0.12, 0.08, 0.24], RISE = [-0.02, 0.4, 0.82, 1, 0.94];

/** Snow the plough pushed against both sides of the road, metre by metre, soft on top. dry: where a roof keeps it off */
export function banks(route: Route, dry: [number, number][]): Shape {
  const out = new Shape(route), n = Math.floor(route.length / 0.9), w = (s: number): number => route.edge(s);
  const open = (s: number): number => dry.reduce((v, [a, b]) => Math.min(v, Math.max(0, Math.min(1, (s < (a + b) / 2 ? a - s : s - b) / 5))), 1);
  for (const e of [-1, 1]) {
    const high = (s: number): number => open(s) * (0.2 + wave(s + e * 40, 0.4) * 0.34 + wave(s + e * 90, 1.7) * 0.13);
    const at = (i: number): V[] => { const s = Math.min(route.length, i * 0.9), h = high(s); return OUT.map((o, k): V => [s, e * (w(s) + (o < 0 ? o * (0.6 + h) : o)), k ? h * RISE[k] * (0.8 + 0.4 * wave(s * 3 + k * 5, 1)) : -0.02]); };
    let last: number[] = [], rows = [at(0), at(0), at(1)];
    for (let i = 0; i <= n; i++) {
      const [a, p, b] = rows, live = high(p[0][0]) > 0.03, row = p.map((q, k) => { const c = p[Math.max(0, k - 1)], d = p[Math.min(OUT.length - 1, k + 1)], along = (b[k][2] - a[k][2]) / Math.max(0.1, b[k][0] - a[k][0]), across = (d[2] - c[2]) / ((d[1] - c[1]) || 1), l = Math.hypot(along, across, 1); return out.corner(q[0], q[1], q[2], [-along / l, -across / l, 1 / l], q[0], q[2], []); });
      if (last.length && live) for (let k = 0; k + 1 < row.length; k++) if (e > 0) out.face(last[k], last[k + 1], row[k + 1], row[k]); else out.face(row[k], row[k + 1], last[k + 1], last[k]);
      last = row; rows = [p, b, at(i + 2)];
    }
  }
  return out;
}
/** the parts of this road where no snow falls: under roofs, and beyond the tunnel where the weather is another */
export function dryOf(part: Part): [number, number][] | null {
  const { snow, tunnel, holes } = part.plan; if (!snow || !(snow[0] || snow[1])) return null;
  const dry: [number, number][] = [...(holes ?? []), ...(tunnel ? [tunnel] : [])]; if (tunnel && !snow[0]) dry.push([-1e4, tunnel[1]]); if (tunnel && !snow[1]) dry.push([tunnel[0], 1e5]); return dry;
}
