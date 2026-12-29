// Works out how many meshes of which size the endless road needs at once, and writes src/world/rooms.json.
// Run it after adding or changing a place: node tools/room.mjs [samples of each place]
import { writeFileSync } from 'node:fs';
import { Part, THEMES } from '../src/sim/endless.ts';
import { moodBy, rampUp } from '../src/sim/places.ts';
import { Rng } from '../src/sim/rng.ts';
import { buildPart } from '../src/world/build.ts';
import { need } from '../src/world/room.ts';
import { paperSheet } from '../src/world/measures.ts';
const tries = Number(process.argv[2]) || 9, rng = new Rng(77), key = (n) => `${n.stuff} ${n.order}`, shape = new Map();
/** the biggest a kind of place gets: for every material its sizes, largest first */
// the ramps of the towns, in a city and in the country
const ramps = [undefined, 'post'].map((style) => ({ joiner: true, make: (r) => ({ ...rampUp(r), ...moodBy(style) }) }));
const most = [...THEMES, ...ramps].map((t) => {
  const parts = Array.from({ length: 150 }, () => new Part(t.make(rng, 0))).sort((a, b) => b.length - a.length), some = [...parts.slice(0, tries - 3), ...parts.slice(-3)], by = {};
  for (const p of some.flatMap((q) => [q, new Part({ ...q.plan, snow: [1, 1] })])) { // each once more in winter
    const mine = {}; for (const n of buildPart(p, paperSheet()).map(need)) { shape.set(key(n), n); (mine[key(n)] ??= []).push(n); }
    for (const k in mine) for (const side of ['corners', 'faces']) mine[k].map((n) => n[side]).sort((a, b) => b - a).forEach((v, i) => { const l = ((by[k] ??= {})[side] ??= []); l[i] = Math.max(l[i] ?? 0, v); });
  }
  return { joiner: t.joiner, by };
});
// at any time at most two places are on the road, and the joiners before, between and after them
const places = most.filter((m) => !m.joiner), joiners = most.filter((m) => m.joiner), rooms = [];
for (const [k, n] of shape) {
  const size = (side) => { const out = [], j = joiners.flatMap((m) => m.by[k]?.[side] ?? []); for (const a of places) for (const b of places) if (a !== b) [...(a.by[k]?.[side] ?? []), ...(b.by[k]?.[side] ?? []), ...j, ...j, ...j].sort((x, y) => y - x).forEach((v, i) => { out[i] = Math.max(out[i] ?? 0, v); }); return out; };
  const corners = size('corners'), faces = size('faces');
  corners.forEach((c, i) => rooms.push({ ...n, corners: Math.ceil(c * 1.15) + 24, faces: n.many ? faces[i] : Math.ceil(faces[i] * 1.15) + 36 }));
  if (corners.length > 6) rooms.push({ ...rooms.at(-corners.length) }); // one to spare where there are many pieces
}
writeFileSync(new URL('../src/world/rooms.json', import.meta.url), '[\n' + rooms.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n');
console.log(rooms.length, 'meshes,', Math.round(rooms.reduce((m, r) => m + r.corners * 4 * Object.values(r.attrs).reduce((a, b) => a + b, 0) + r.faces * 4, 0) / 1e6), 'MB');
for (const k of shape.keys()) console.log(k, rooms.filter((r) => key(r) === k).map((r) => (r.corners / 1000).toFixed(1) + 'k').join(' '));
