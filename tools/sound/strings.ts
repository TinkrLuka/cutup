// Does a sound ring like a plucked string? Looks for pitches that stand out and hang on. Reads WAVs from each.ts.
// node tools/sound/strings.ts folder [other folder] [picture.bmp]   Prints: share of the sound that is hanging pitch, brightness, length.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const N = 2048, HOP = 512, SR = 48000, [A, B, pic] = process.argv.slice(2), WANT = process.argv[5] ? new RegExp(process.argv[5]) : /^(04|07|10|14|15|16|17|18|19|20|21|27)/;
const spec = (x: Float32Array): Float32Array[] => {
  const out: Float32Array[] = [], re = new Float64Array(N), im = new Float64Array(N);
  for (let s = 0; s + N < x.length; s += HOP) {
    for (let i = 0; i < N; i++) { re[i] = x[s + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)); im[i] = 0; }
    for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; } }
    for (let len = 2; len <= N; len <<= 1) for (let k = 0, h = len >> 1; k < h; k++) { const c = Math.cos((-2 * Math.PI * k) / len), d = Math.sin((-2 * Math.PI * k) / len); for (let p = k; p < N; p += len) { const q = p + h, a = re[q] * c - im[q] * d, e = re[q] * d + im[q] * c; re[q] = re[p] - a; im[q] = im[p] - e; re[p] += a; im[p] += e; } }
    out.push(Float32Array.from({ length: N / 2 }, (_, i) => re[i] ** 2 + im[i] ** 2));
  } return out;
};
const read = (f: string): Float32Array => { const b = readFileSync(f), n = (b.length - 44) / 4; return Float32Array.from({ length: n }, (_, i) => b.readInt16LE(44 + i * 4) / 32768); };
const tiles: Float32Array[][] = [];
for (const dir of [A, B].filter(Boolean)) for (const f of readdirSync(dir).filter((x) => WANT.test(x) && x.endsWith('.wav')).sort()) {
  const S = spec(read(`${dir}/${f}`)); tiles.push(S); let line = 0, all = 0, bright = 0, frames = 0, top = 0; for (const s of S) top = Math.max(top, s.reduce((a, v) => a + v, 0));
  for (let t = 3; t < S.length - 3; t++) { const s = S[t]; frames += s.reduce((a, v) => a + v, 0) > top * 1e-4 ? 1 : 0; for (let i = 4; i < 300; i++) { all += s[i]; bright += s[i] * i * (SR / N); // a line: stands 8 dB over its neighbours now, before and after
    const over = (q: Float32Array): boolean => { let m = 0; for (let k = 3; k < 8; k++) m += q[i - Math.min(k, i)] + q[i + k]; return q[i] > 0.63 * m; }; if (over(s) && over(S[t - 3]) && over(S[t + 3])) line += s[i]; } }
  console.log(dir.slice(-2), f.slice(0, 34).padEnd(36), `hanging pitch ${((100 * line) / all).toFixed(0).padStart(3)}%  middle ${(bright / all).toFixed(0).padStart(5)} Hz  ${((frames * HOP) / SR).toFixed(2)} s`);
}
if (pic) { // pictures, low at the bottom: time across, 50 Hz to 12 kHz up
  const cols = tiles.length / 2, w = 130, h = 150, W = cols * (w + 4), H = 2 * (h + 4), row = (W * 3 + 3) & ~3, b = Buffer.alloc(54 + row * H); b.write('BM'); b.writeUInt32LE(b.length, 2); b.writeUInt32LE(54, 10); b.writeUInt32LE(40, 14); b.writeInt32LE(W, 18); b.writeInt32LE(H, 22); b.writeUInt16LE(1, 26); b.writeUInt16LE(24, 28);
  tiles.forEach((S, n) => { let top = 0; for (const s of S) for (const v of s) top = Math.max(top, v); const x0 = (n % cols) * (w + 4), y0 = n < cols ? h + 4 : 0; for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { const s = S[Math.floor((x / w) * S.length)], i = Math.min(N / 2 - 1, Math.round((50 * 240 ** (y / h)) / (SR / N))), v = Math.max(0, 1 + (10 * Math.log10((s[i] * (1 + i * 0.05)) / top + 1e-12)) / 70), p = 54 + (y0 + y) * row + (x0 + x) * 3; b[p] = 255 * Math.min(1, v * 1.2) * (1 - v * 0.6); b[p + 1] = 255 * v * v; b[p + 2] = 255 * Math.min(1, v * 1.3); } });
  writeFileSync(pic, b);
}
