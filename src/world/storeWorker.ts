// Web worker: fetches the files of one part of a modelled house and makes them ready for the graphics chip, so that no picture waits for it.
const here = self as unknown as { onmessage: (e: MessageEvent<{ id: number; base: string; pack: boolean; sheet?: boolean }>) => void; postMessage: (m: unknown, give?: ArrayBuffer[]) => void };

/** One part of a house (or, without a shape, a sheet with goods): its shape, where its goods stand on the sheets, its colours in ever smaller copies, and its light (own lamps in red, green, blue, openness to the street in alpha) */
export interface Made { id: number; corners: Float32Array<ArrayBuffer>; spots: Uint16Array<ArrayBuffer>; goods: Uint16Array<ArrayBuffer>; sheet: Uint8Array<ArrayBuffer>; index: Uint32Array<ArrayBuffer>; near: number; far: number; colours: Uint8Array<ArrayBuffer>[]; light: Uint8Array<ArrayBuffer>[] }

const pixels = async (url: string): Promise<{ w: number; d: Uint8Array<ArrayBuffer> }> => {
  const r = await fetch(url); if (!r.ok) throw new Error(url); const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = new OffscreenCanvas(b.width, b.height), g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(b, 0, 0); b.close();
  return { w: c.width, d: new Uint8Array(g.getImageData(0, 0, c.width, c.height).data.buffer) }; };
/** half as large: the middle of every four */
const half = (d: Uint8Array, w: number): Uint8Array<ArrayBuffer> => { const h = w >> 1, o = new Uint8Array(h * h * 4), row = w * 4; for (let y = 0, k = 0; y < h; y++) for (let x = 0, i = y * 2 * row; x < h; x++, i += 8) for (let c = 0; c < 4; c++) o[k++] = (d[i + c] + d[i + 4 + c] + d[i + row + c] + d[i + row + 4 + c] + 2) >> 2; return o; };
const copies = (d: Uint8Array<ArrayBuffer>, w: number): Uint8Array<ArrayBuffer>[] => { const l = [d]; for (; w > 4; w >>= 1) l.push(half(l[l.length - 1], w)); return l; };

/** Packs a picture to an eighth: each four by four pixels keep two colours, and every pixel says how far it lies between them (what graphics chips call BC1). */
export function pack(d: Uint8Array, w: number): Uint8Array<ArrayBuffer> {
  const n = w >> 2, out = new Uint8Array(n * n * 8), v = new DataView(out.buffer), R = new Float32Array(16), G = new Float32Array(16), B = new Float32Array(16);
  for (let by = 0, at = 0; by < n; by++) for (let bx = 0; bx < n; bx++, at += 8) {
    let mr = 0, mg = 0, mb = 0; for (let y = 0, k = 0; y < 4; y++) for (let x = 0, i = ((by * 4 + y) * w + bx * 4) * 4; x < 4; x++, k++, i += 4) { mr += R[k] = d[i]; mg += G[k] = d[i + 1]; mb += B[k] = d[i + 2]; }
    mr /= 16; mg /= 16; mb /= 16; let rr = 0, gg = 0, bb = 0, rg = 0, rb = 0, gb = 0;
    for (let k = 0; k < 16; k++) { const r = R[k] - mr, g = G[k] - mg, b = B[k] - mb; rr += r * r; gg += g * g; bb += b * b; rg += r * g; rb += r * b; gb += g * b; }
    // the line through the colours along which they differ most
    let x = rr, y = rg, z = rb; if (gg > rr && gg >= bb) { x = rg; y = gg; z = gb; } else if (bb > rr && bb > gg) { x = rb; y = gb; z = bb; }
    for (let q = 0; q < 3; q++) { const a = x * rr + y * rg + z * rb, b = x * rg + y * gg + z * gb, c = x * rb + y * gb + z * bb, m = Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) || 1; x = a / m; y = b / m; z = c / m; }
    const s = x * x + y * y + z * z || 1; let lo = 1e9, hi = -1e9; for (let k = 0; k < 16; k++) { const t = ((R[k] - mr) * x + (G[k] - mg) * y + (B[k] - mb) * z) / s; if (t < lo) lo = t; if (t > hi) hi = t; }
    let r0 = mr + x * hi, g0 = mg + y * hi, b0 = mb + z * hi, r1 = mr + x * lo, g1 = mg + y * lo, b1 = mb + z * lo, c0 = 0, c1 = 0, bits = 0;
    for (let pass = 0; ; pass++) {
      const five = (q: number): number => Math.max(0, Math.min(31, Math.round(q * 31 / 255))), six = (q: number): number => Math.max(0, Math.min(63, Math.round(q * 63 / 255)));
      let i0 = five(r0) << 11 | six(g0) << 5 | five(b0), i1 = five(r1) << 11 | six(g1) << 5 | five(b1); if (i0 < i1) { const t = i0; i0 = i1; i1 = t; } c0 = i0; c1 = i1;
      const ar = (c0 >> 11) * 255 / 31, ag = (c0 >> 5 & 63) * 255 / 63, ab = (c0 & 31) * 255 / 31, dr = (c1 >> 11) * 255 / 31 - ar, dg = (c1 >> 5 & 63) * 255 / 63 - ag, db = (c1 & 31) * 255 / 31 - ab, l = dr * dr + dg * dg + db * db;
      bits = 0; if (!l) break; // one flat colour
      let aa = 0, ab2 = 0, b2 = 0, xr = 0, xg = 0, xb = 0, yr = 0, yg = 0, yb = 0;
      for (let k = 0; k < 16; k++) { const t = ((R[k] - ar) * dr + (G[k] - ag) * dg + (B[k] - ab) * db) / l * 3, j = t < 0.5 ? 0 : t < 1.5 ? 1 : t < 2.5 ? 2 : 3; bits |= (j === 0 ? 0 : j === 3 ? 1 : j + 1) << (k * 2);
        const q = j / 3, p = 1 - q; aa += p * p; ab2 += p * q; b2 += q * q; xr += p * R[k]; xg += p * G[k]; xb += p * B[k]; yr += q * R[k]; yg += q * G[k]; yb += q * B[k]; }
      const e = aa * b2 - ab2 * ab2; if (pass || Math.abs(e) < 1e-4) break; // once more with the two colours that fit these steps best
      r0 = (xr * b2 - yr * ab2) / e; g0 = (xg * b2 - yg * ab2) / e; b0 = (xb * b2 - yb * ab2) / e; r1 = (yr * aa - xr * ab2) / e; g1 = (yg * aa - xg * ab2) / e; b1 = (yb * aa - xb * ab2) / e;
    }
    v.setUint16(at, c0, true); v.setUint16(at + 2, c1, true); v.setUint32(at + 4, bits >>> 0, true);
  }
  return out;
}

if (typeof self !== 'undefined' && 'OffscreenCanvas' in self) here.onmessage = async ({ data: { id, base, pack: small, sheet: only } }) => {
  try {
    const shrink = (a: { w: number; d: Uint8Array<ArrayBuffer> }): Uint8Array<ArrayBuffer>[] => { let w = a.w; const c = copies(small ? a.d : half(a.d, a.w), small ? a.w : a.w >> 1); if (small) for (let i = 0; i < c.length; i++, w >>= 1) c[i] = pack(c[i], w); return c; };
    if (only) { const colours = shrink(await pixels(`${base}.webp`)), none = new Float32Array(0), made: Made = { id, corners: none, spots: new Uint16Array(0), goods: new Uint16Array(0), sheet: new Uint8Array(0), index: new Uint32Array(0), near: 0, far: 0, colours, light: [] }; here.postMessage(made, colours.map((q) => q.buffer)); return; }
    const [b, a, l, s] = await Promise.all([fetch(`${base}.bin`).then((r) => { if (!r.ok) throw new Error(base); return r.arrayBuffer(); }), pixels(`${base}-a.webp`), pixels(`${base}-l.webp`), pixels(`${base}-s.webp`)]);
    // 256 letters about it, then 20 or 24 bytes a corner (place, which sheet of goods, spot in the picture, spot on the sheet), then the triangles: near only, both, far only
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 0, 256))) as { corners: number; near: number; far: number; step?: number }, n = head.corners, step = head.step ?? 20, v = new DataView(b, 256), corners = new Float32Array(n * 3), spots = new Uint16Array(n * 2), goods = new Uint16Array(n * 2), sheet = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) corners[i * 3 + k] = v.getFloat32(i * step + k * 4, true); spots[i * 2] = v.getUint16(i * step + 16, true); spots[i * 2 + 1] = v.getUint16(i * step + 18, true); if (step === 24) { sheet[i * 4] = v.getUint8(i * step + 15); goods[i * 2] = v.getUint16(i * step + 20, true); goods[i * 2 + 1] = v.getUint16(i * step + 22, true); } }
    for (let i = 3; i < l.d.length; i += 4) l.d[i] = s.d[i - 2];
    const colours = shrink(a);
    const made: Made = { id, corners, spots, goods, sheet, index: new Uint32Array(b.slice(256 + n * step)), near: head.near, far: head.far, colours, light: copies(l.d, l.w) };
    here.postMessage(made, [corners.buffer, spots.buffer, goods.buffer, sheet.buffer, made.index.buffer, ...made.colours.map((q) => q.buffer), ...made.light.map((q) => q.buffer)]);
  } catch (e) { here.postMessage({ id, wrong: String(e) }); }
};
