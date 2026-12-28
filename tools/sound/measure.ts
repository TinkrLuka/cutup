// Puts numbers on the engine alone: strength of each multiple of the shaft speed, how much one turn differs from the next.
// A 13B beats twice a turn, so 2, 4 and 6 should lead, with the uneven rotors and faces showing in between.
import { Engine, Random } from '../../src/audio/engine.ts';
const SR = 48000, N = SR * 2;
for (const [name, rpm, load, boost] of [['idle', 800, 0, 0], ['cruise', 3200, 0.3, 0.2], ['full 4500', 4500, 1, 0.8], ['full 7500', 7500, 1, 1], ['off gas 6000', 6000, 0, 0]] as [string, number, number, number][]) {
  const e = new Engine(SR, new Random()), x = new Float32Array(N); for (let i = 0; i < SR; i++) e.sample(rpm, load, boost, 0, 20); for (let i = 0; i < N; i++) x[i] = e.sample(rpm, load, boost, 0, 20);
  const tone = (hz: number): number => { let m = 0; for (const d of [-0.006, 0, 0.006]) { let a = 0, b = 0; for (let i = 0; i < N; i++) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N); a += x[i] * w * Math.cos((2 * Math.PI * hz * (1 + d * 0.2) * i) / SR); b += x[i] * w * Math.sin((2 * Math.PI * hz * (1 + d * 0.2) * i) / SR); } m = Math.max(m, Math.hypot(a, b) / N); } return m; };
  const f = rpm / 60, base = tone(2 * f), orders = [0.333, 0.667, 1, 2, 3, 4, 6, 8, 12, 20].map((o) => `${o}: ${(20 * Math.log10(tone(o * f) / base)).toFixed(0)}`);
  const lag = Math.round(SR / f); let ab = 0, aa = 0, bb = 0, sq = 0, top = 0; for (let i = 0; i < N - lag; i++) { ab += x[i] * x[i + lag]; aa += x[i] ** 2; bb += x[i + lag] ** 2; sq += x[i] ** 2; top = Math.max(top, Math.abs(x[i])); }
  console.log(`${name.padEnd(13)} ${(20 * Math.log10(Math.sqrt(sq / N))).toFixed(0)} dB, crest ${(top / Math.sqrt(sq / N)).toFixed(1)}, turn to turn alike ${(ab / Math.sqrt(aa * bb)).toFixed(2)} | dB by order ${orders.join('  ')}`);
}
