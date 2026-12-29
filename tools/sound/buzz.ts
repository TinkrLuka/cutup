// How buzzy the engine is. Buzz = strong, perfectly regular overtones up high. For each part of the hearing range:
// level against the low part, and how much of it is regular tone rather than breath and roar.
import { Engine, Random } from '../../src/audio/engine.ts';
const SR = 48000, N = 1 << 16, re = new Float64Array(N), im = new Float64Array(N);
const fft = (): void => {
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; } }
  for (let len = 2; len <= N; len <<= 1) for (let i = 0; i < N; i += len) for (let k = 0, h = len >> 1; k < h; k++) { const a = (-2 * Math.PI * k) / len, c = Math.cos(a), s = Math.sin(a), p = i + k, q = p + h, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; }
};
for (const [name, rpm, load, boost] of [['idle', 800, 0, 0], ['cruise', 3200, 0.3, 0.2], ['full 3000', 3000, 1, 0.6], ['full 5000', 5000, 1, 0.9], ['full 7500', 7500, 1, 1], ['off gas 6000', 6000, 0, 0]] as [string, number, number, number][]) {
  const e = new Engine(SR, new Random()); for (let i = 0; i < SR; i++) e.sample(rpm, load, boost, 0, 20);
  for (let i = 0; i < N; i++) { re[i] = e.sample(rpm, load, boost, 0, 20) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)); im[i] = 0; } fft();
  const P = (i: number): number => re[i] ** 2 + im[i] ** 2, beat = rpm / 60, base = SR / N, row: string[] = []; let low = 0; for (let i = Math.round(30 / base); i < 300 / base; i++) low += P(i);
  for (const [a, b] of [[300, 800], [800, 2000], [2000, 5000], [5000, 10000]]) { let all = 0, line = 0; for (let i = Math.round(a / base); i < b / base; i++) { const v = P(i), h = (i * base) / beat; all += v; if (Math.abs(h - Math.round(h)) < 0.12) line += v; } row.push(`${a}-${b}: ${(10 * Math.log10(all / low)).toFixed(0)} dB ${Math.max(0, ((line / all - 0.24) / 0.76) * 100).toFixed(0)}% tone`); }
  console.log(name.padEnd(13), row.join('  '));
}
