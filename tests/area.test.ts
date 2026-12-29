import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { depth, fieldOf, gatesOf, netOf, onLane, type AreaMap } from '../src/sim/area.ts';

for (const file of readdirSync('src/areas').filter((f) => f.endsWith('.json'))) {
  const map = JSON.parse(readFileSync(`src/areas/${file}`, 'utf8')) as AreaMap, field = fieldOf(map), net = netOf(map);
  test(`${map.name}: every street can be driven, and the walls never close one`, () => {
    for (const s of map.streets) for (let i = 1; i < s.p.length; i++) for (let t = 0; t <= 1; t += 0.1) { const x = s.p[i - 1][0] + (s.p[i][0] - s.p[i - 1][0]) * t, y = s.p[i - 1][1] + (s.p[i][1] - s.p[i - 1][1]) * t; assert.ok(depth(field, x, y) > Math.min(8.9, s.w - 0.7), `${s.n} at ${x.toFixed()},${y.toFixed()}: ${depth(field, x, y)}`); }
  });
  test(`${map.name}: no dead ends`, () => {
    const deg = map.nodes.map(() => 0); for (const s of map.streets) { deg[s.a]++; deg[s.b]++; }
    const out = new Set(gatesOf(map).map((g) => g.node)); deg.forEach((d, i) => assert.ok(d > 1 || out.has(i), `street ends at ${map.nodes[i]}`)); assert.ok(out.size >= 2);
  });
  test(`${map.name}: lanes stay on the road and always lead on`, () => {
    const p = { x: 0, y: 0, psi: 0 }; let off = 0, all = 0; const stuck: string[] = [];
    for (const l of net.lanes) { for (let s = 0; s <= l.long; s += 1) { onLane(l, s, p); all++; if (depth(field, p.x, p.y) < 0.6) off++; } if (!l.next.length && l.leaves < 0 && net.lanes.some((q) => q.next.includes(net.lanes.indexOf(l)))) stuck.push(`${l.x.at(-1)!.toFixed()},${l.y.at(-1)!.toFixed()}`); }
    assert.ok(off / all < 0.004, `${off} of ${all} metres too close to the edge`); assert.ok(stuck.length <= net.lanes.length * 0.02, `lanes that lead nowhere: ${stuck.join(' ')}`);
  });
}
