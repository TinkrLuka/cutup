// Packs the finished everyday cars for the game: node tools/cars.mjs <folder of finished cars>
// Leaves out every maker's mark: the badge pieces, and the marks painted on the sheet. Needs ffmpeg and cwebp.
import { execFileSync as run } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const from = process.argv[2], out = 'public/cars', tmp = mkdtempSync(join(tmpdir(), 'cars-')); mkdirSync(out, { recursive: true });
/** marks: boxes on the 2048 sheet to paint over, with the colour that is around them */
const CARS = [
  { name: 'taxi', at: 'taxi-crown-comfort/crown-comfort', long: 4.695, shift: 0, marks: [[1178, 1862, 250, 126, 'black']] },
  { name: 'box', at: 'honda-n-box/n-box', long: 3.395, shift: -500 / 2048, marks: [[0, 1864, 346, 130, 'black'], [566, 1940, 32, 32, '0xb4b8b8']] },
  { name: 'saloon', at: 'toyota-corolla/corolla', long: 4.36, shift: -500 / 2048, marks: [[1176, 1862, 244, 104, 'black'], [568, 1942, 28, 28, '0xb0b3b2'], [1068, 1942, 28, 28, '0xb0b3b2']] },
];
const glb = (file) => {
  const b = readFileSync(file), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n);
  const get = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], w = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType], o = bin.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0); return new T(bin.buffer.slice(o, o + a.count * w * T.BYTES_PER_ELEMENT)); };
  return j.nodes.filter((n) => n.mesh !== undefined).map((n) => ({ name: n.name, m: n.matrix ?? move(n), ...pick(j.meshes[n.mesh].primitives[0], get) }));
};
const move = (n) => { const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1], t = n.translation ?? [0, 0, 0]; return [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y), 0, 2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x), 0, 2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y), 0, ...t, 1]; };
const pick = (p, get) => ({ P: get(p.attributes.POSITION), N: get(p.attributes.NORMAL), U: get(p.attributes.TEXCOORD_0), W: p.attributes.TEXCOORD_1 === undefined ? null : get(p.attributes.TEXCOORD_1), V: p.attributes._VARIANT === undefined ? null : get(p.attributes._VARIANT), C: p.attributes.COLOR_0 === undefined ? null : get(p.attributes.COLOR_0), I: get(p.indices) });
for (const c of CARS) for (const lod of ['near', 'far']) {
  // vertices: place (3 floats), then normal (4 signed bytes), both picture places (4 half-words), kind (4 bytes) = 28 bytes
  const pieces = glb(join(from, `${c.at}.${lod}.glb`)).filter((p) => p.name !== 'badges'), rows = [], index = [], parts = {};
  for (const p of pieces) {
    const name = p.name === 'taxi' ? 'body' : p.name, first = [rows.length, index.length], place = new Map(), m = p.m, turn = (a, i, w) => [0, 1, 2].map((k) => m[k] * a[i] + m[4 + k] * a[i + 1] + m[8 + k] * a[i + 2] + (w ? m[12 + k] : 0));
    for (let t = 0; t < p.I.length; t += 3) {
      if (p.C && p.C[p.I[t] * 4 + 3] < 0.5) continue; // clear lamp covers: the game draws glass solid
      for (let k = 0; k < 3; k++) {
        const v = p.I[t + k]; if (!place.has(v)) {
          const kind = p.name === 'glass' ? 7 : p.V ? Math.round(p.V[v]) : -1, [x, y, z] = turn(p.P, v * 3, true);
          place.set(v, rows.length); rows.push([x, y, z - c.long / 2, ...turn(p.N, v * 3, false), p.U[v * 2] + (kind === 5 ? c.shift : 0), 1 - p.U[v * 2 + 1], p.W ? p.W[v * 2] : 0, p.W ? 1 - p.W[v * 2 + 1] : 0, kind]);
        }
        index.push(place.get(v));
      }
    }
    const was = parts[name]; if (was) { was[1] += rows.length - first[0]; was[3] += index.length - first[1]; } else parts[name] = [first[0], rows.length - first[0], first[1], index.length - first[1]];
  }
  const head = Buffer.from(JSON.stringify({ count: rows.length, parts }).padEnd(1020)), b = Buffer.alloc(4 + 1020 + rows.length * 28 + index.length * 2); let o = 4; b.writeUInt32LE(index.length, 0); head.copy(b, o); o += 1020;
  if (rows.length > 65535 || head.length > 1020) throw new Error('too big');
  for (const r of rows) {
    for (let k = 0; k < 3; k++) b.writeFloatLE(r[k], o + k * 4); const l = Math.hypot(r[3], r[4], r[5]) || 1; for (let k = 0; k < 3; k++) b.writeInt8(Math.round(r[3 + k] / l * 127), o + 12 + k);
    for (let k = 0; k < 4; k++) b.writeUInt16LE(Math.round(Math.min(1, Math.max(0, r[6 + k])) * 65535), o + 16 + k * 2); b.writeInt8(r[10], o + 24); o += 28;
  }
  for (const i of index) { b.writeUInt16LE(i, o); o += 2; }
  writeFileSync(join(out, `${c.name}-${lod}.bin`), b); console.log(c.name, lod, rows.length, index.length / 3, JSON.stringify(parts));
  for (const [kind, size, q] of [['colour', lod === 'near' ? 2048 : 1024, 88], ['mask', lod === 'near' ? 1024 : 512, 90], ['glow', lod === 'near' ? 1024 : 512, 85]]) {
    const k = lod === 'near' ? 1 : 0.5, fill = { colour: 0, mask: '0x001a00', glow: 'black' }[kind], png = join(tmp, 'a.png');
    const boxes = c.marks.map(([x, y, w, h, col]) => [x, y, w, h].map((v) => Math.round(v * k)).concat(kind === 'colour' ? col : col === 'black' || kind === 'glow' ? fill : '')).filter((b) => b[4]).map(([x, y, w, h, col]) => `drawbox=${x}:${y}:${w}:${h}:${col}:fill`);
    run('ffmpeg', ['-v', 'error', '-y', '-i', join(from, `${c.at}.${kind}.${lod}.png`), '-vf', ['format=rgb24', ...boxes, `scale=${size}:${size}:flags=area`, 'format=rgb24'].join(','), png]);
    run('cwebp', ['-quiet', '-q', String(q), '-sharp_yuv', '-m', '6', png, '-o', join(out, `${c.name}-${lod}-${kind}.webp`)]);
  }
}
// what the taxi firms paint on: patterns (two colours) and lettering, one under the other
const dir = join(from, 'taxi-crown-comfort'), list = (w) => readdirSync(dir).filter((f) => f.includes(`made-up.${w}.`)).sort((a, b) => parseInt(a.split(`${w}.`)[1]) - parseInt(b.split(`${w}.`)[1]));
const stack = (names, w, h, name, q) => { run('ffmpeg', ['-v', 'error', '-y', ...names.flatMap((n) => ['-i', join(dir, n)]), '-filter_complex', names.map((_, i) => `[${i}]format=rgba,scale=${w}:${h}:flags=area[a${i}]`).join(';') + ';' + names.map((_, i) => `[a${i}]`).join('') + `vstack=inputs=${names.length}`, join(tmp, 's.png')]); run('cwebp', ['-quiet', ...q, join(tmp, 's.png'), '-o', join(out, `${name}.webp`)]); };
stack(list('pattern'), 512, 512, 'taxi-patterns', ['-lossless']); stack(list('sticker').slice(0, 8), 1024, 512, 'taxi-letters', ['-q', '92', '-alpha_q', '100']);
console.log(list('pattern').join(' '), list('sticker').join(' '));
