// Turns a piece of the OpenStreetMap (c) OpenStreetMap contributors, ODbL) into the small file a place of the game is made from:
// streets with their lanes, junctions with lights, crossings, houses with their heights, trees. Nothing in it leads nowhere.
//   node tools/area.mjs recipe.json    writes src/areas/<name>.json
import { widen } from './valley.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const R = JSON.parse(readFileSync(process.argv[2])), osm = JSON.parse(readFileSync(new URL(R.from, `file://${process.argv[2].startsWith('/') ? '' : process.cwd() + '/'}${process.argv[2]}`)));
const [lat0, lon0] = R.centre, kx = Math.cos(lat0 * Math.PI / 180) * 111320, ky = 110950, turn = (R.turn ?? 0) * Math.PI / 180;
/** metres east and north of the middle (turned, if the recipe says so) */
const at = (g) => { const x = (g.lon - lon0) * kx, y = (g.lat - lat0) * ky; return [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)]; };
const [x0, y0, x1, y1] = R.box, inside = (p, more = 0) => p[0] > x0 - more && p[0] < x1 + more && p[1] > y0 - more && p[1] < y1 + more;
const r1 = (v) => Math.round(v * 10) / 10, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const ways = osm.elements.filter((e) => e.type === 'way');

// ---- streets, cut where they meet
const LANES = { trunk: 3, primary: 2, secondary: 2, tertiary: 1, trunk_link: 1, secondary_link: 1, tertiary_link: 1, unclassified: 1, residential: 1, living_street: 1, pedestrian: 1, service: 1, footway: 1 };
const skip = new Set(R.skip ?? []), also = new Set(R.also ?? []);
const drive = ways.filter((w) => { const t = w.tags ?? {}, h = t.highway; return h && !skip.has(w.id) && !skip.has(t.name) && !skip.has(t['name:en']) && (also.has(w.id) || (LANES[h] && !(R.walk ? ['service', 'footway'] : ['pedestrian', 'service', 'footway']).includes(h))) && !(Number(t.layer) < 0) && t.area !== 'yes' && !(h.startsWith('motorway')); });
// streets the map does not know as such: {name, p: [[x, y], …]}, tied to the closest known spot at both ends
for (const [k, a] of (R.add ?? []).entries()) {
  const ends = [a.p[0], a.p.at(-1)].map((e) => { let best = 1e9, id = 0, g = null; for (const w of drive) w.nodes.forEach((n, i) => { const d = dist(at(w.geometry[i]), e); if (d < best) { best = d; id = n; g = w.geometry[i]; } }); if (best > 4) throw new Error(`${a.name} ends ${best.toFixed(1)} m from a street`); return { id, g }; });
  const back = ([x, y]) => { const X = x * Math.cos(turn) + y * Math.sin(turn), Y = -x * Math.sin(turn) + y * Math.cos(turn); return { lon: lon0 + X / kx, lat: lat0 + Y / ky }; };
  drive.push({ type: 'way', id: `add${k}`, tags: { highway: 'residential', 'name:en': a.name }, nodes: [ends[0].id, ...a.p.slice(1, -1).map((_, i) => `add${k}-${i}`), ends[1].id], geometry: [ends[0].g, ...a.p.slice(1, -1).map(back), ends[1].g] });
}
const used = new Map(); for (const w of drive) for (const n of w.nodes) used.set(n, (used.get(n) ?? 0) + 1);
const pos = new Map(); for (const w of drive) w.nodes.forEach((n, i) => pos.set(n, at(w.geometry[i])));
let links = [];
for (const w of drive) {
  const t = w.tags, h = t.highway, one = t.oneway === 'yes' || t.oneway === '-1', all = Number(t.lanes) || (one ? LANES[h] : LANES[h] * 2);
  let f = one ? all : Math.max(1, Math.ceil(all / 2)), r = one ? 0 : Math.max(1, Math.floor(all / 2)); const narrow = ['residential', 'unclassified', 'living_street', 'service', 'pedestrian'].includes(h);
  const over = R.lanes?.[t.name] ?? R.lanes?.[t['name:en']]; if (over) [f, r] = one ? [over, 0] : [Math.ceil(over / 2), Math.floor(over / 2)];
  const nodes = t.oneway === '-1' ? [...w.nodes].reverse() : w.nodes; let from = 0;
  for (let i = 1; i < nodes.length; i++) if (i === nodes.length - 1 || used.get(nodes[i]) > 1) { links.push({ a: nodes[from], b: nodes[i], ids: nodes.slice(from, i + 1), f, r, narrow, big: /trunk|primary|secondary/.test(h), foot: h === 'footway', name: t['name:en'] ?? t.name ?? '', layer: Number(t.layer) || 0 }); from = i; }
}
for (const l of links) l.pts = l.ids.map((n) => pos.get(n));
// cut at the border: a street that crosses it ends there, in a gate or not at all
const gates = [];
links = links.flatMap((l) => {
  const out = []; let run = [], seq = 0; const put = (p, id) => run.push({ p, id });
  for (let i = 0; i < l.pts.length; i++) {
    const p = l.pts[i], q = l.pts[i - 1];
    if (i && inside(p) !== inside(q)) { let lo = 0, hi = 1; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (inside([q[0] + (p[0] - q[0]) * m, q[1] + (p[1] - q[1]) * m]) === inside(q)) lo = m; else hi = m; } const e = [q[0] + (p[0] - q[0]) * lo, q[1] + (p[1] - q[1]) * lo], id = `cut${l.ids[0]}-${l.ids.at(-1)}-${seq++}`; pos.set(id, e); put(e, id); if (inside(q)) { out.push(run); run = []; } }
    if (inside(p)) put(p, l.ids[i]);
  }
  if (run.length > 1) out.push(run);
  return out.filter((o) => o.length > 1).map((o) => ({ ...l, pts: o.map((q) => q.p), ids: o.map((q) => q.id), a: o[0].id, b: o.at(-1).id }));
});
// ways out: the border end closest to each gate of the recipe
for (const g of R.gates) {
  const ends = links.flatMap((l) => [l.a, l.b].map((n) => [n, l.f + l.r])).filter(([n]) => String(n).startsWith('cut')).sort((a, b) => dist(pos.get(a[0]), g.at) - 8 * a[1] - dist(pos.get(b[0]), g.at) + 8 * b[1]);
  const n = ends[0]?.[0]; if (!n || dist(pos.get(n), g.at) > 60) { console.log('NO WAY OUT near', g, n && pos.get(n)); continue; }
  gates.push({ node: n, to: g.to, name: g.name });
}
/** nodes a hand's breadth apart are one */
const near = R.join ?? 5; { const all = [...new Set(links.flatMap((l) => [l.a, l.b]))], same = new Map(), find = (n) => { while (same.has(n)) n = same.get(n); return n; };
  for (let i = 0; i < all.length; i++) for (let k = i + 1; k < all.length; k++) { const a = find(all[i]), b = find(all[k]); if (a !== b && !String(a).startsWith('cut') && !String(b).startsWith('cut') && dist(pos.get(a), pos.get(b)) < near && !gates.some((g) => g.node === a || g.node === b)) same.set(b, a); }
  for (const l of links) { l.a = find(l.a); l.b = find(l.b); l.pts[0] = pos.get(l.a); l.pts[l.pts.length - 1] = pos.get(l.b); }
  links = links.filter((l) => l.a !== l.b || l.pts.length > 3); }
const keepNodes = new Set(gates.map((g) => g.node));
// no dead ends: take away streets that lead nowhere until none is left
for (;;) { const deg = new Map(); for (const l of links) for (const n of [l.a, l.b]) deg.set(n, (deg.get(n) ?? 0) + 1); const before = links.length; links = links.filter((l) => l.a !== l.b && [l.a, l.b].every((n) => deg.get(n) > 1 || keepNodes.has(n))); if (links.length === before) break; }
// only what hangs together with the first gate
{ const seen = new Set([gates[0].node]), todo = [gates[0].node]; while (todo.length) { const n = todo.pop(); for (const l of links) for (const [p, q] of [[l.a, l.b], [l.b, l.a]]) if (p === n && !seen.has(q)) { seen.add(q); todo.push(q); } } links = links.filter((l) => seen.has(l.a)); }
// join pieces where nothing else meets
for (let again = true; again;) { again = false; const by = new Map(); for (const l of links) for (const n of new Set([l.a, l.b])) by.set(n, [...(by.get(n) ?? []), l]);
  for (const [n, ls] of by) { if (ls.length !== 2 || ls[0] === ls[1] || keepNodes.has(n)) continue; let [p, q] = ls; if (p.b !== n && q.b === n) [p, q] = [q, p];
    const flip = (l) => ({ ...l, a: l.b, b: l.a, ids: [...l.ids].reverse(), pts: [...l.pts].reverse(), f: l.r, r: l.f });
    if (p.b !== n) { if (p.r === 0 && q.r === 0) continue; p = flip(p); } if (q.a !== n) q = flip(q);
    if ((p.r === 0) !== (q.r === 0) || (p.f === 0) !== (q.f === 0) || p.a === q.b) continue;
    links = links.filter((l) => l !== ls[0] && l !== ls[1]); links.push({ ...p, b: q.b, ids: [...p.ids, ...q.ids.slice(1)], pts: [...p.pts, ...q.pts.slice(1)], f: Math.max(p.f, q.f), r: Math.max(p.r, q.r), big: p.big || q.big, narrow: p.narrow && q.narrow, foot: p.foot && q.foot, name: p.name || q.name }); again = true; break; } }
const nodes = [], ids = new Map(), node = (n) => { if (!ids.has(n)) { ids.set(n, nodes.length); nodes.push(pos.get(n).map(r1)); } return ids.get(n); };
const half = (l) => l.foot ? 2.7 : l.narrow && l.f + l.r <= 2 ? (l.r ? 3.4 : 2.9) : (l.f + l.r) * 1.6 + 0.7;
// the way out is wide enough for the road that follows, in both directions
for (const l of links) if (keepNodes.has(l.a) || keepNodes.has(l.b)) { if (l.f + l.r < 4) { l.f = l.r = 2; } l.narrow = false; l.gate = true; }
const streets = links.map((l) => ({ a: node(l.a), b: node(l.b), p: l.pts.map((p) => p.map(r1)), w: r1(half(l)), f: l.f, r: l.r, ...(l.big ? { big: 1 } : {}), ...(l.name ? { n: l.name } : {}) }));

// ---- lights and crossings
const points = osm.elements.filter((e) => e.type === 'node').map((e) => ({ ...e, p: at(e) })).filter((e) => inside(e.p));
const lights = points.filter((e) => e.tags?.highway === 'traffic_signals' || e.tags?.crossing === 'traffic_signals').map((e) => e.p);
const deg = nodes.map((_, i) => streets.filter((s) => s.a === i).length + streets.filter((s) => s.b === i).length);
const signals = nodes.map((p, i) => i).filter((i) => deg[i] > 2 && lights.some((q) => dist(nodes[i], q) < 22));
const nearest = (p) => { let best = null; for (const [k, s] of streets.entries()) for (let i = 1; i < s.p.length; i++) { const a = s.p[i - 1], b = s.p[i], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)), d = Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); if (!best || d < best.d) best = { d, k, q: [a[0] + dx * t, a[1] + dy * t], a: Math.atan2(dx, dy), w: s.w }; } return best; };
const crossings = []; for (const e of points.filter((e) => e.tags?.highway === 'crossing' || e.tags?.crossing)) { const n = nearest(e.p); if (n && n.d < 3 && !crossings.some((c) => dist(c, n.q) < 7) && nodes.every((p, i) => deg[i] < 3 || dist(p, n.q) > 5)) crossings.push([r1(n.q[0]), r1(n.q[1]), Math.round(n.a * 100) / 100, n.w]); }

// painted crossings, along the way people walk
const walks = ways.filter((w) => w.tags?.footway === 'crossing' && !/unmarked/.test(w.tags.crossing ?? '') && w.tags['crossing:markings'] !== 'no' && !(Number(w.tags.layer) < 0)).map((w) => w.geometry.map(at)).filter((p) => p.every((q) => inside(q))).filter((p) => { const m = p[p.length >> 1], n = nearest(m); return n && n.d < n.w + 3; }).map((p) => p.map((q) => q.map(r1)));

// ---- houses
const area = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const houses = [], MORE = R.more ?? 60;
for (const w of ways) {
  const t = w.tags ?? {}; if (!t.building || skip.has(w.id) || t.location === 'underground' || Number(t.layer) < 0) continue;
  let p = w.geometry.map(at); if (dist(p[0], p.at(-1)) < 0.05) p.pop();
  const mid = p.reduce((m, q) => [m[0] + q[0] / p.length, m[1] + q[1] / p.length], [0, 0]); if (!inside(mid, MORE) || (R.bare ?? []).some((b) => p.some(([x, y]) => x > b[0] && y > b[1] && x < b[2] && y < b[3]))) continue; // (bare: where a road out of the town runs)
  if (area(p) < 0) p.reverse(); const big = area(p); if (big < 14) continue;
  // no corners closer than half a metre, none on a straight line
  p = p.filter((q, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length], c = Math.abs((q[0] - a[0]) * (b[1] - a[1]) - (q[1] - a[1]) * (b[0] - a[0])) / (dist(a, b) || 1); return dist(a, q) > 0.5 && c > 0.12; }); if (p.length < 3) continue;
  const n = nearest(mid), rnd = (Math.abs(Math.sin(w.id * 12.9898)) * 43758.5) % 1;
  let levels = Number(t['building:levels']), high = R.heights?.[w.id] || parseFloat(t.height) || (levels ? levels * 3.6 + 1.5 : 0) || Math.min(46, (big > 300 ? 24 : big > 90 ? 17 : 9) * (0.7 + rnd * 0.9) * (R.tall ?? 1), R.low ?? 99);
  const cap = (R.lows ?? []).find((c) => dist(mid, c) < c[2]); if (cap && !t.height && high > cap[3]) high = cap[3];
  const low = parseFloat(t.min_height) || 0;
  houses.push({ p: p.map((q) => q.map(r1)), h: r1(Math.max(3, high)), ...(low ? { y: r1(low) } : {}), ...(t.building === 'train_station' || t.building === 'roof' || t.bridge ? { over: 1 } : {}), ...(R.kinds?.[w.id] ? { k: R.kinds[w.id] } : {}), id: w.id, d: n?.d });
}
// The map does not know every house. fill: put one on every free plot along the streets: [rows deep, metres wide, metres deep, lowest, highest]
if (R.fill) {
  const [rows, wide, deep, low, high] = R.fill, hit = (p, q) => ((q[1] > p[1]) !== (q[3] > p[1])) && p[0] < (q[2] - q[0]) * (p[1] - q[1]) / (q[3] - q[1]) + q[0], within = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if (hit(p, [...poly[i], ...poly[j]])) c = !c; return c; }, toLine = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };
  const box = (p) => [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))], taken = houses.map((h) => ({ p: h.p, b: box(h.p) })), keep = ways.filter((w) => { const t = w.tags ?? {}; return t.natural === 'water' || ['wood', 'scrub', 'beach', 'sand'].includes(t.natural) || ['park', 'garden', 'pitch', 'playground'].includes(t.leisure) || ['cemetery', 'forest', 'religious', 'grass'].includes(t.landuse) || t.amenity === 'grave_yard' || t.amenity === 'place_of_worship'; }).map((w) => w.geometry.map(at)).filter((p) => p.length > 3).map((p) => ({ p, b: box(p) }));
  const lines0 = ways.filter((w) => { const t = w.tags ?? {}; return (t.railway === 'rail' || t.railway === 'light_rail' || t.waterway || t.natural === 'coastline' || /^(motorway|trunk|primary|secondary)/.test(t.highway ?? '')) && !(Number(t.layer) < 0); }).map((w) => ({ p: w.geometry.map(at), r: w.tags.natural ? 12 : w.tags.waterway ? 5 : 7 })), sea = ways.filter((w) => w.tags?.natural === 'coastline').map((w) => w.geometry.map(at));
  /** land lies on the left of a coast line */
  const dry = (p) => { let best = 1e9, land = true; for (const c of sea) for (let i = 1; i < c.length; i++) { const d = toLine(p, c[i - 1], c[i]); if (d < best) { best = d; land = (c[i][0] - c[i - 1][0]) * (p[1] - c[i - 1][1]) - (c[i][1] - c[i - 1][1]) * (p[0] - c[i - 1][0]) > 0; } } return land; };
  const free = (q) => { const b = box(q), m = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], tests = [...q, m, ...q.map((a, i) => [(a[0] + q[(i + 1) % 4][0]) / 2, (a[1] + q[(i + 1) % 4][1]) / 2])]; if (!inside(m, MORE - 10) || !dry(m) || (R.bare ?? []).some((b) => q.some(([x, y]) => x > b[0] && y > b[1] && x < b[2] && y < b[3]))) return false;
    for (const s of streets) for (let i = 1; i < s.p.length; i++) if (tests.some((t) => toLine(t, s.p[i - 1], s.p[i]) < s.w + 1.9)) return false; for (const l of lines0) for (let i = 1; i < l.p.length; i++) if (tests.some((t) => toLine(t, l.p[i - 1], l.p[i]) < l.r)) return false;
    for (const g of gates) { const n = nodes[ids.get(g.node)] ?? null; if (n && tests.some((t) => dist(t, n) < 26)) return false; }
    const over = (o, room) => o.b[0] - room < b[2] && o.b[2] + room > b[0] && o.b[1] - room < b[3] && o.b[3] + room > b[1] && (tests.some((t) => within(t, o.p)) || o.p.some((t) => within(t, q)) || o.p.some((a, i) => tests.some((t) => toLine(t, a, o.p[(i + 1) % o.p.length]) < room)) || o.p.some((a) => q.some((c, i) => toLine(a, c, q[(i + 1) % 4]) < room))); return !taken.some((o) => over(o, 0.9)) && !keep.some((o) => over(o, 0.5)); };
  let k = 0, made = 0; const luck = () => (k++ * 0.6180339887) % 1;
  for (let row = 0; row < rows; row++) for (const s of streets) for (const side of [-1, 1]) for (let i = 1, next = 3; i < s.p.length; i++) { const a = s.p[i - 1], b = s.p[i], l = dist(a, b); for (; next < l; next += 2.2) { const W = wide * (0.8 + luck() * 0.45), D = deep * (0.85 + luck() * 0.35), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, o = s.w + 2 + luck() * 1.4 + D / 2 + row * (deep + 2.4), x = a[0] + ux * next + uy * o * side, y = a[1] + uy * next - ux * o * side, P = (u, v) => [r1(x + ux * u + uy * v), r1(y + uy * u - ux * v)]; let q = [P(-W / 2, -D / 2), P(W / 2, -D / 2), P(W / 2, D / 2), P(-W / 2, D / 2)]; if (area(q) < 0) q.reverse(); if (!free(q)) continue; taken.push({ p: q, b: box(q) }); houses.push({ p: q, h: r1(low + (high - low) * luck()), id: 0, d: nearest([x, y])?.d }); made++; next += W * 0.8; } next -= l; if (next < 0) next = 0; }
  console.log('filled', made, 'plots');
}
houses.sort((a, b) => a.d - b.d); for (const h of houses) { delete h.d; if (!R.debug) delete h.id; }
const lines = (test) => ways.filter((w) => test(w.tags ?? {})).map((w) => ({ p: w.geometry.map(at), t: w.tags })).filter((l) => l.p.some((q) => inside(q, MORE))).map((l) => ({ p: l.p.map((q) => q.map(r1)), layer: Number(l.t.layer) || 0, lanes: Number(l.t.lanes) || 0 }));
/** closed outlines that touch the box, with few corners */
const shapes = (test, least) => ways.filter((w) => test(w.tags ?? {}) && !(Number(w.tags.layer) < 0) && w.geometry.length > 3 && dist(at(w.geometry[0]), at(w.geometry.at(-1))) < 1).map((w) => { let p = w.geometry.map(at); p.pop(); if (area(p) < 0) p.reverse(); p = p.filter((q, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length]; return dist(a, q) > 1 && Math.abs((q[0] - a[0]) * (b[1] - a[1]) - (q[1] - a[1]) * (b[0] - a[0])) / (dist(a, b) || 1) > 0.3; }); return p.map((q) => q.map(r1)); }).filter((p) => p.length > 2 && area(p) > least && p.some((q) => inside(q, 40)));
/** rows of trees, one every nine metres */
const rows = ways.filter((w) => w.tags?.natural === 'tree_row').flatMap((w) => { const p = w.geometry.map(at), all = []; let next = 0; for (let i = 1; i < p.length; i++) { const l = dist(p[i - 1], p[i]); for (; next < l; next += 9) all.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * next / l, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * next / l]); next -= l; } return all; }).filter((p) => inside(p));
// ---- car parks: open ground you can drive on, bays along the lanes across it, islands that stand in the way
const lots = (R.lots ?? []).map((id) => { const w = ways.find((q) => q.id === id), p = w.geometry.map(at); if (dist(p[0], p.at(-1)) < 1) p.pop(); if (area(p) < 0) p.reverse(); return p.map((q) => q.map(r1)); });
const inPoly = (p, x, y) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) on = !on; return on; };
const lineTo = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };
const islands = (R.islands ?? []).map(([x, y, half, deg, long = half]) => { const c = Math.cos(deg * Math.PI / 180), n = Math.sin(deg * Math.PI / 180); return [[-half, -long], [half, -long], [half, long], [-half, long]].map(([u, v]) => [r1(x + u * c + v * n), r1(y - u * n + v * c)]); });
/** [x, y, way the nose points in degrees, 1 for lorries] */
const bays = [];
for (const [ids, wide, deep, lorry] of R.bays ?? []) for (const id of ids) {
  const w = ways.find((q) => q.id === id), g = w.geometry.map(at); for (const side of [-1, 1]) for (let i = 1; i < g.length; i++) { const a = g[i - 1], b = g[i], l = dist(a, b), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; for (let t = 5.2; t < l - 4; t += wide) {
    const nx = uy * side, ny = -ux * side, x = a[0] + ux * t + nx * (3.3 + deep / 2), y = a[1] + uy * t + ny * (3.3 + deep / 2), c = [-1, 0, 1].flatMap((k) => [-1, 0, 1].map((m) => [x + nx * k * deep / 2 + ux * m * (wide / 2 - 0.1), y + ny * k * deep / 2 + uy * m * (wide / 2 - 0.1)]));
    if (!c.every((q) => lots.some((p) => inPoly(p, q[0], q[1]) && p.every((e, j) => lineTo(q, e, p[(j + 1) % p.length]) > 0.9)))) continue;
    if (c.some((q) => streets.some((s) => s.p.some((e, j) => j && lineTo(q, s.p[j - 1], e) < 3.1)) || islands.some((p) => inPoly(p, q[0], q[1])) || (R.paths ?? []).some(([p0, p1, r]) => lineTo(q, p0, p1) < r) || bays.some((o) => { const dx = q[0] - o[0], dy = q[1] - o[1], h = o[2] * Math.PI / 180, L = o[3] ? 5.9 : 2.45, W = o[3] ? 1.7 : 1.2; return Math.abs(dx * Math.sin(h) + dy * Math.cos(h)) < L && Math.abs(dx * Math.cos(h) - dy * Math.sin(h)) < W; }))) continue;
    bays.push([r1(x), r1(y), Math.round(Math.atan2(-nx, -ny) * 180 / Math.PI), ...(lorry ? [1] : [])]); } }
}
// ---- roads on stilts, one above the other: how high each runs follows from its layer; where two meet, both have the same height
const ramps = []; if (R.ramps) {
  const high = (l) => l <= 0 ? 0 : 2.4 + l * 5.6, up = ways.filter((w) => /^(motorway|trunk)/.test(w.tags?.highway ?? '') && !(R.rampless ?? []).includes(w.id)), knots = new Map(), all = [];
  const knot = (id, p, h) => { let k = knots.get(id); if (!k) { k = { p, want: 0, n: 0, h, at: [] }; knots.set(id, k); all.push(k); } k.want += h; k.n++; return k; };
  const lines0 = up.map((w) => { const L = high(Number(w.tags.layer) || 0), g = w.geometry.map(at), row = []; for (let i = 0; i < g.length; i++) { const here = knot(w.nodes[i], g[i], L); if (i) { const l = dist(g[i - 1], g[i]), n = Math.max(1, Math.round(l / 8)); for (let k = 1; k < n; k++) row.push(knot(`${w.id}-${i}-${k}`, [g[i - 1][0] + (g[i][0] - g[i - 1][0]) * k / n, g[i - 1][1] + (g[i][1] - g[i - 1][1]) * k / n], L)); } row.push(here); } return { w, L, row }; });
  for (const { row } of lines0) for (let i = 1; i < row.length; i++) { const l = Math.max(0.5, dist(row[i - 1].p, row[i].p)); row[i - 1].at.push([row[i], 1 / l]); row[i].at.push([row[i - 1], 1 / l]); }
  // like a stretched band that is drawn to the height of its layer: smooth where roads join, and steep nowhere
  for (const k of all) { k.want /= k.n; k.h = k.want; } for (let go = 0; go < 6000; go++) for (const k of all) { const pull = k.want === 0 ? 0.02 : 0.0011; let s = k.want * pull, w = pull; for (const [q, v] of k.at) { s += q.h * v; w += v; } k.h = s / w; }
  let steep = 0; for (const { w, L, row } of lines0) { if (!L) continue; for (let i = 1; i < row.length; i++) steep = Math.max(steep, Math.abs(row[i].h - row[i - 1].h) / Math.max(2, dist(row[i].p, row[i - 1].p))); const p = row.map((k) => [...k.p, k.h].map(r1)).filter((q) => q[0] > x0 - 160 && q[0] < x1 + 160 && q[1] > y0 - 160 && q[1] < y1 + 160); if (p.length > 1) ramps.push({ p, lanes: Number(w.tags.lanes) || (/link/.test(w.tags.highway) ? 1 : 2) }); }
  // where two cross, is there room for a lorry between them?
  let tight = 99; const parts = ramps.flatMap((r, k) => r.p.slice(1).map((q, i) => [r.p[i], q, k])); for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) { const [a, b, k] = parts[i], [c, d, m] = parts[j]; if (k === m) continue; const den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]); if (Math.abs(den) < 1e-6) continue; const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den, u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den; if (t <= 0.02 || t >= 0.98 || u <= 0.02 || u >= 0.98) continue; const gap = Math.abs(a[2] + (b[2] - a[2]) * t - c[2] - (d[2] - c[2]) * u); if (gap < 5.4) console.log('  tight', gap.toFixed(1), 'at', a.map(Math.round).join(','), 'layers', high.length && up.length ? '' : ''); tight = Math.min(tight, gap); }
  console.log('steepest', (steep * 100).toFixed(0) + ' %, least room between two', tight.toFixed(1));
}
const trams = lines((t) => t.railway === 'tram' && t.oneway === 'yes').map((l) => l.p.filter((q) => inside(q, 60))).filter((p) => p.length > 1);
// a tram that runs in the street here and beside the road there: pieces of its line by number, joined in order
const joined = (ids) => { const p = []; for (const id of ids) { let g = ways.find((w) => w.id === id).geometry.map(at); if (p.length && dist(p.at(-1), g.at(-1)) < dist(p.at(-1), g[0])) g.reverse(); for (const q of g) if (!p.length || dist(p.at(-1), q) > 0.6) p.push(q); } return p.filter((q) => inside(q, 85)).map((q) => q.map(r1)); };
if (R.street1) trams.push(joined(R.street1)); const track = R.track && joined(R.track);
// open sea: the coast from west to east; along `wall` the edge is the sea wall beside that road instead, with a beach below it
let sea, beach; if (R.sea) {
  const { coast, wall, from, off, before, after } = R.sea, shoreLine = []; for (const id of coast) for (const q of ways.find((w) => w.id === id).geometry.map(at)) if (!shoreLine.length || dist(shoreLine.at(-1), q) > 2.5) shoreLine.push(q);
  const road = []; for (const id of wall) for (const q of ways.find((w) => w.id === id).geometry.map(at)) if (!road.length || dist(road.at(-1), q) > 3) road.push(q);
  const edge = road.map((q, i) => { const a = road[Math.max(0, i - 1)], b = road[Math.min(road.length - 1, i + 1)], l = dist(a, b); return [q[0] + (b[1] - a[1]) / l * off, q[1] - (b[0] - a[0]) / l * off]; }).filter((q) => q[0] > from && q[0] < x1 + 95);
  const west = shoreLine.filter((q) => q[0] < from - 4 && q[0] > x0 - 170); sea = [...before, ...west, ...edge, ...after].map((q) => q.map(r1)); beach = [edge, shoreLine.filter((q) => q[0] > from - 30)].map((l) => l.map((q) => q.map(r1)));
}
const out = { ...(R.give ?? {}), ...(sea ? { sea, beach } : {}), ...(track ? { track } : {}), ...(trams.length ? { trams } : {}), ...(lots.length ? { lots, islands, bays } : islands.length ? { islands } : {}), ...(ramps.length ? { ramps } : {}), name: R.name, box: R.box, nodes, streets, gates: gates.map((g) => ({ node: ids.get(g.node), to: g.to, name: g.name })), signals, crossings, walks, houses: [...houses, ...(R.houses ?? [])], trees: [...points.filter((e) => e.tags?.natural === 'tree').map((e) => e.p), ...rows].map((p) => p.map(r1)), ponds: [...shapes((t) => t.natural === 'water' && t.water !== 'river', 150), ...(R.ponds ?? [])], greens: shapes((t) => ['wood', 'scrub'].includes(t.natural) || ['park', 'garden'].includes(t.leisure), 60), rails: lines((t) => t.railway === 'rail' && !(Number(t.layer) < 0) && t.tunnel !== 'yes'), decks: lines((t) => /^motorway/.test(t.highway ?? '')), water: lines((t) => !!t.waterway && t.tunnel !== 'yes' && t.tunnel !== 'culvert') };
if (R.ramps) out.decks = [];
if (R.valley) widen(out, R.valley);
writeFileSync(new URL(`../src/areas/${R.name}.json`, import.meta.url), JSON.stringify(out));
if (lots.length) console.log('bays', bays.filter((b) => !b[3]).length, 'for lorries', bays.filter((b) => b[3]).length, 'ramps', ramps.length);
console.log(R.name, 'nodes', nodes.length, 'streets', streets.length, 'gates', out.gates.length, 'signals', signals.length, 'crossings', crossings.length, 'houses', houses.length, 'trees', out.trees.length, 'rails', out.rails.length, 'decks', out.decks.length, 'dead ends', deg.filter((d, i) => d < 2 && !out.gates.some((g) => g.node === i)).length, Math.round(JSON.stringify(out).length / 1000) + ' kB');
if (process.argv[3]) { // a drawing to look at
  const S = 2, W = (x1 - x0) * S, H = (y1 - y0) * S, X = (p) => `${((p[0] - x0) * S).toFixed(1)},${((y1 - p[1]) * S).toFixed(1)}`;
  writeFileSync(process.argv[3], `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#ddd"/>${houses.map((h) => `<polygon points="${h.p.map(X).join(' ')}" fill="${h.over ? '#bbf' : `rgb(${200 - Math.min(h.h, 160)},${190 - Math.min(h.h, 160)},150)`}" stroke="#777" stroke-width=".5"/>`).join('')}${lots.map((l) => `<polygon points="${l.map(X).join(' ')}" fill="#cfc"/>`).join('')}${bays.map((b) => `<circle cx="${X(b).split(',')[0]}" cy="${X(b).split(',')[1]}" r="${b[3] ? 3 : 1.6}" fill="#04c"/>`).join('')}${ramps.map((r) => `<polyline points="${r.p.map(X).join(' ')}" fill="none" stroke="#e80" stroke-width="${r.lanes * 5}" opacity=".35"/>${r.p.filter((_, i) => i % 6 === 0).map((q) => `<text x="${X(q).split(',')[0]}" y="${X(q).split(',')[1]}" font-size="13">${Math.round(q[2])}</text>`).join('')}`).join('')}${sea ? `<polygon points="${sea.map(X).join(' ')}" fill="#9cf"/><polyline points="${beach[1].map(X).join(' ')}" fill="none" stroke="#c90" stroke-width="3"/>` : ''}${track ? `<polyline points="${track.map(X).join(' ')}" fill="none" stroke="#080" stroke-width="4"/>` : ''}${streets.map((s) => `<polyline points="${s.p.map(X).join(' ')}" fill="none" stroke="${s.big ? '#444' : '#666'}" stroke-linecap="round" stroke-width="${s.w * 2 * S}"/>`).join('')}${streets.map((s) => `<polyline points="${s.p.map(X).join(' ')}" fill="none" stroke="#ff0" stroke-width="1"/>`).join('')}${crossings.map((c) => `<circle cx="${X(c).split(',')[0]}" cy="${X(c).split(',')[1]}" r="4" fill="#fff"/>`).join('')}${signals.map((i) => `<circle cx="${X(nodes[i]).split(',')[0]}" cy="${X(nodes[i]).split(',')[1]}" r="6" fill="red"/>`).join('')}${out.gates.map((g) => `<text x="${X(nodes[g.node]).split(',')[0]}" y="${X(nodes[g.node]).split(',')[1]}" font-size="26" fill="blue">${g.name}</text>`).join('')}</svg>`);
}
