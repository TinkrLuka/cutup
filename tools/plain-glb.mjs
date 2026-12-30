// Godot cannot read KHR_mesh_quantization. This rewrites such a .glb with ordinary 32-bit numbers; shapes stay the same.
// node tools/plain-glb.mjs in.glb out.glb
import { readFileSync, writeFileSync } from 'node:fs';
const [src, dst] = process.argv.slice(2), b = readFileSync(src), jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl)), bin = b.subarray(28 + jl);
if ((j.buffers ?? []).length !== 1) throw new Error('expected one buffer');
const KIND = { 5120: ['readInt8', 1, 127], 5121: ['readUInt8', 1, 255], 5122: ['readInt16LE', 2, 32767], 5123: ['readUInt16LE', 2, 65535], 5125: ['readUInt32LE', 4, 1], 5126: ['readFloatLE', 4, 1] };
const WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const corners = new Set(); for (const m of j.meshes) for (const p of m.primitives) for (const a of [p.attributes, ...(p.targets ?? [])]) for (const [n, i] of Object.entries(a)) if (!/^(JOINTS|COLOR|WEIGHTS)/.test(n)) corners.add(i);
const out = [], views = []; let at = 0;
const add = (buf, target, stride) => { views.push({ buffer: 0, byteOffset: at, byteLength: buf.length, ...(stride ? { byteStride: stride } : {}), ...(target ? { target } : {}) }); out.push(buf); at += buf.length; const pad = (4 - (at % 4)) % 4; if (pad) { out.push(Buffer.alloc(pad)); at += pad; } return views.length - 1; };
j.accessors.forEach((a, i) => {
  if (a.sparse || a.bufferView === undefined) throw new Error('sparse data is not handled');
  const v = j.bufferViews[a.bufferView], w = WIDE[a.type], [read, size, full] = KIND[a.componentType], step = v.byteStride ?? w * size, from = (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
  if (!corners.has(i) || a.componentType === 5126) { const c = Buffer.alloc(a.count * w * size); for (let n = 0; n < a.count; n++) bin.copy(c, n * w * size, from + n * step, from + n * step + w * size); a.bufferView = add(c, v.target, corners.has(i) ? w * 4 : 0); delete a.byteOffset; return; }
  const c = Buffer.alloc(a.count * w * 4), lo = Array(w).fill(Infinity), hi = Array(w).fill(-Infinity);
  for (let n = 0; n < a.count; n++) for (let k = 0; k < w; k++) { let x = bin[read](from + n * step + k * size); if (a.normalized) x = Math.max(-1, x / full); c.writeFloatLE(x, (n * w + k) * 4); x = Math.fround(x); lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); }
  a.componentType = 5126; delete a.normalized; delete a.byteOffset; a.min = lo; a.max = hi; a.bufferView = add(c, 34962, w * 4);
});
for (const im of j.images ?? []) if (im.bufferView !== undefined) { const v = j.bufferViews[im.bufferView]; im.bufferView = add(Buffer.from(bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength))); }
j.bufferViews = views; j.buffers = [{ byteLength: at }];
for (const k of ['extensionsUsed', 'extensionsRequired']) if (j[k]) { j[k] = j[k].filter((e) => e !== 'KHR_mesh_quantization'); if (!j[k].length) delete j[k]; }
let text = Buffer.from(JSON.stringify(j)); text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 32)]);
const head = Buffer.alloc(20); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + text.length + at, 8); head.writeUInt32LE(text.length, 12); head.write('JSON', 16);
const mid = Buffer.alloc(8); mid.writeUInt32LE(at, 0); mid.write('BIN\0', 4);
writeFileSync(dst, Buffer.concat([head, text, mid, ...out]));
console.log(`${j.accessors.length} lists, ${(b.length / 1e6).toFixed(1)} -> ${((28 + text.length + at) / 1e6).toFixed(1)} MB`);
