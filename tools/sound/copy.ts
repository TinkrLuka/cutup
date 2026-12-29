// Measures a real recording and finds the numbers that make the game's own noise match it. Only numbers are kept.
// node tools/sound/copy.ts real.wav seconds-of-the-first-touch NAME [rounds]      prints the rows and how close it is
import { readFileSync, writeFileSync } from 'node:fs';
import { Random } from '../../src/audio/engine.ts';
import { CENTRES, letter, Shaped, TIMES } from '../../src/audio/real.ts';
const SR = 48000, [file, at, name, rounds = '7', out] = process.argv.slice(2);
export const wavIn = (path: string): Float32Array => { const b = readFileSync(path); let p = 12; while (b.toString('ascii', p, p + 4) !== 'data') p += 8 + b.readUInt32LE(p + 4); const ch = b.readUInt16LE(22), n = Math.floor(b.readUInt32LE(p + 4) / 2 / ch); return Float32Array.from({ length: n }, (_, i) => b.readInt16LE(p + 8 + i * 2 * ch) / 32768); };
/** level of every band at every moment, dB */
export const measure = (x: Float32Array): number[][] => CENTRES.map((hz) => {
  const f = 2 * Math.sin((Math.PI * hz) / SR); let l = 0, b = 0, l2 = 0, b2 = 0; const e = new Float64Array(x.length + 1);
  for (let i = 0; i < x.length; i++) { l += f * b; b += f * (x[i] - l - 0.4 * b); l2 += f * b2; b2 += f * (b - l2 - 0.4 * b2); e[i + 1] = e[i] + b2 * b2; }
  const half = Math.max(0.004, 0.7 / hz); return TIMES.map((t, k) => { const w = Math.max(half, ((TIMES[k + 1] ?? t * 1.1) - t) / 2), a = Math.max(0, Math.round((t - w) * SR)), z = Math.min(x.length, Math.round((t + w) * SR)); return 10 * Math.log10((e[z] - e[a]) / Math.max(1, z - a) + 1e-12); });
});
const from = Math.round(+at * SR), real = wavIn(file).slice(from, from + SR * 2.6), want = measure(real), rows = want.map((r) => r.map((v) => Math.min(0, v + 20)));
const SHOTS = 6; let gap = 0;
for (let go = 0; go <= +rounds; go++) {
  const sum = want.map((r) => r.map(() => 0)), rnd = new Random();
  for (let n = 0; n < SHOTS; n++) { const s = new Shaped({ rows: rows.map((r) => r.map(letter).join('')) }, SR, rnd); s.start(1, 1, 0, 0); (s as unknown as { pace: number }).pace = 1; const y = Float32Array.from(real, () => s.sample()); measure(y).forEach((r, i) => r.forEach((v, k) => { sum[i][k] += 10 ** (v / 10) / SHOTS; })); }
  gap = 0; let n = 0; const off = want.map((r, i) => r.map((v, k) => { const d = v - 10 * Math.log10(sum[i][k] + 1e-12); if (v > -55) { gap += Math.abs(d); n++; } return d; })); gap /= n;
  console.log(`round ${go}: ${gap.toFixed(1)} dB away on average`); if (go < +rounds) rows.forEach((r, i) => r.forEach((_, k) => { r[k] = Math.max(-72, Math.min(0, r[k] + 0.7 * off[i][k])); }));
}
const text = `export const ${name}: Shape = { rows: [\n${rows.map((r) => `  '${r.map(letter).join('')}',`).join('\n')}\n] };\n`; if (out) writeFileSync(out, text); else console.log(text);
