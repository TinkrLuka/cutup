// Where the modelled shops stand: node tools/stores.mjs [town ...]   prints a spot on the street before each: x,y,heading for tools/town.mjs
import { register } from 'node:module'; void register;
const { AREAS } = await import('../src/areas/index.ts'), { fieldOf, depth } = await import('../src/sim/area.ts'), { buildTown } = await import('../src/world/areaShape.ts'), { MODELS } = await import('../src/world/storeList.ts');
for (const name of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(AREAS)) {
  const map = AREAS[name], f = fieldOf(map), s = buildTown(map, f).stores, out = [];
  for (let i = 0; i < s.length; i += 4) { const m = MODELS[s[i]], u = [Math.cos(s[i + 3]), Math.sin(s[i + 3])], n = [u[1], -u[0]], x = s[i + 1] + u[0] * m.wide / 2, y = s[i + 2] + u[1] * m.wide / 2; let d = 2; while (d < 14 && depth(f, x + n[0] * d, y + n[1] * d) < 1.7) d += 0.3; out.push(`${m.parts[0]} ${x.toFixed(1)},${y.toFixed(1)} front ${n.map((v) => v.toFixed(2))} road at ${d.toFixed(1)}`); }
  console.log(name, out.length, process.env.KIND ? out.filter((q) => q.startsWith(process.env.KIND)).slice(0, 6).join(' | ') : Object.entries(Object.groupBy(out, (q) => q.split(' ')[0])).map(([k, l]) => `${k} x${l.length} ${l[0].split(' ').slice(1).join(' ')}`).join(' | '));
}
