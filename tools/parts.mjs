// Works out the three roads of the game as finished shapes and writes them for Godot: node tools/parts.mjs <folder> <folder of tools/shaders.mjs>
// Every piece of road: <n>.json (what is in it, where the road runs) and <n>.bin (all numbers, 32 bit).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { useLanes } from '../browser/src/sim/road.ts';
import { pieces } from '../browser/src/pieces.ts';
import { buildPart } from '../browser/src/world/build.ts';
const own = new URL('../sim/roads/', import.meta.url).pathname, list = []; mkdirSync(own, { recursive: true });
const to = resolve(process.argv[2]); mkdirSync(to, { recursive: true }); useLanes(3, 3.4, 1.1);
const sheet = JSON.parse(readFileSync(process.argv[3] + '/sheet.json', 'utf8')); let n = 0;
for (const { name, joiner, part } of pieces()) {
    const raws = buildPart(part, sheet), meshes = [], bits = []; let at = 0;
    const put = (a) => { const f = a instanceof Uint32Array ? new Uint32Array(a) : new Float32Array(a), o = { at, n: f.length }; bits.push(Buffer.from(f.buffer)); at += f.length; return o; };
    for (const r of raws) { const attrs = {}; for (const k in r.attrs) attrs[k] = { ...put(r.attrs[k].a), size: r.attrs[k].n }; meshes.push({ stuff: r.stuff, order: r.order, many: r.many ?? 0, attrs, index: put(r.index) }); }
    // the road itself, every half metre: x, z, heading, bend, height, slope, bank, half width. In 64 bit, for the driving
    const N = Math.floor(part.length / 0.5) + 1, road = new Float64Array(N * 8); ['rx', 'rz', 'rp', 'rk', 'ry', 'rs', 'rb', 'rw'].forEach((k, j) => { for (let i = 0; i < N; i++) road[i * 8 + j] = part[k][i]; });
    const { plan } = part, f = (v) => Number.isInteger(v) ? `${v}.0` : `${v}`, l = (a) => a ? `[${a.map(f).join(', ')}]` : '[0.0; 3]', some = (a) => a ? `Some(${l(a)})` : 'None';
    list.push(`(&include_bytes!("${n}.road")[..], ${f(part.length)}, ${f(part.turned)}, ${joiner}, ${l(plan.lamp)}, ${l(plan.tube)}, ${some(part.mouth)}, ${some(plan.deck)}),`);
    writeFileSync(`${own}${n}.road`, Buffer.from(road.buffer)); writeFileSync(`${to}/${n}.bin`, Buffer.concat(bits));
    writeFileSync(`${to}/${n}.json`, JSON.stringify({ name, joiner, length: part.length, turned: part.turned, lamp: plan.lamp, tube: plan.tube ?? null, tunnel: part.mouth, deck: plan.deck ?? null, meshes }));
    console.log(n, name, Math.round(part.length) + ' m', 'turns', (part.turned * 57.3).toFixed(0), raws.length, 'meshes', (at * 4 / 1e6).toFixed(0), 'MB'); n++;
}
writeFileSync(`${own}pieces.in`, `vec![\n    ${list.join('\n    ')}\n]\n`);
