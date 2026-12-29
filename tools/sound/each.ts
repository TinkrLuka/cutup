// Every sound on its own, one WAV each, then the whole drive with `node tools/sound/record.ts`.
// node tools/sound/each.ts folder        every sound
// node tools/sound/each.ts folder pick   the versions to choose from
import { mkdirSync, writeFileSync } from 'node:fs';
import { PARAMS, Synth, type SoundEvent } from '../../src/audio/dsp.ts';
const SR = 48000, dir = process.argv[2] ?? 'sounds'; mkdirSync(dir, { recursive: true });
type P = Partial<Record<(typeof PARAMS)[number], number>>;
const ramp = (t: number, a: number, b: number): number => Math.min(1, Math.max(0, (t - a) / (b - a))), held = (t: number, a: number, b: number): number => ramp(t, a, a + 0.12) * (1 - ramp(t, b, b + 0.2));
const pull = (t: number): P => ({ rpm: 1200 + 6500 * ramp(t, 0.3, 3.6), load: held(t, 0.2, 3.6), boost: ramp(t, 0.8, 2), speed: 8 + 10 * t });
const off: P = { rpm: 0 };
type Clip = [string, number, (t: number) => P, [number, SoundEvent['type'], number, number?, number?, number?][], number?];
/** lift off the gas three times, faster each time */
const lifts = (t: number): P => { const k = Math.min(2, Math.floor(t / 2.2)), q = t - k * 2.2, on = 1 - ramp(q, 0.7, 0.74); return { rpm: (3600 + 2000 * k) * (0.82 + 0.18 * ramp(q, 0, 0.7)) * (1 - 0.28 * ramp(q, 0.7, 2.2)), load: on * ramp(q, 0, 0.1), boost: 0.8 * on, speed: 14 + 20 * k }; };
const bang = (t: number): P => { const go = 1 - ramp(t, 0.6, 0.64); return { rpm: 700 + 3800 * go, load: 0.5 * go, boost: 0.4 * go, speed: 30 * (1 - ramp(t, 0.6, 1.5)) }; };
const PICK: Clip[] = [0, 1, 2].map((k): Clip => [`0${k + 1} Pops ${'ABC'[k]}`, 6.8, lifts, [[0.75, 'pop', 0.45], [2.95, 'pop', 0.8], [5.15, 'pop', 1.35]], k])
  .concat([0, 1, 2].map((k): Clip => [`0${k + 4} Nitro ${'ABC'[k]}, with the engine`, 4.6, (t) => ({ ...pull(t), nitro: held(t, 1.2, 3.5) }), [], k]))
  .concat([0, 1, 2].map((k): Clip => [`0${k + 7} Nitro ${'ABC'[k]}, alone`, 3.6, (t) => ({ ...off, nitro: held(t, 0.3, 2.5) }), [], k]))
  .concat([0, 1, 2].map((k): Clip => [`${k + 10} Hard crash ${'ABC'[k]}`, 3.4, bang, [[0.6, 'hit', 1], [0.63, 'glass', 0.7, 0, 1], [0.7, 'glass', 0.45, 0.4, 0], [0.95, 'hit', 0.3]], k]));
const ALL: Clip[] = [
  ['01 Engine start and idle', 4.5, () => ({ rpm: 850 }), [[0.3, 'start', 1]]],
  ['02 Engine pulling', 4.4, pull, []],
  ['03 Cruising', 3, () => ({ rpm: 3200, load: 0.3, boost: 0.1, speed: 28 }), []],
  ['04 Gear change', 1.6, () => off, [[0.2, 'gear', 1], [0.9, 'gear', 1]]],
  ['05 Exhaust pops, slow to fast', 4.4, (t) => ({ rpm: t < 1.4 ? 3200 : t < 2.8 ? 5200 : 7600, speed: t < 1.4 ? 12 : t < 2.8 ? 28 : 55 }), [[0.3, 'pop', 0.38], [1.7, 'pop', 0.75], [3.1, 'pop', 1.4]]],
  ['06 Turbo blow-off', 2.4, (t) => ({ rpm: 5600 - 900 * t, load: 1 - ramp(t, 0.8, 0.85), boost: 1 - ramp(t, 0.8, 1) }), [[0.85, 'blow', 1]]],
  ['07 Nitro', 4, (t) => ({ ...off, nitro: held(t, 0.3, 2.8) }), []],
  ['08 Nitro with the engine', 4.6, (t) => ({ ...pull(t), nitro: held(t, 1.2, 3.5) }), []],
  ['09 Corner squeal', 2.6, (t) => ({ ...off, speed: 25, squeal: held(t, 0.2, 2) * 0.8 }), []],
  ['10 Drift', 4, (t) => ({ ...off, speed: 22, drift: held(t, 0.2, 3.3) * (0.75 + 0.25 * Math.sin(t * 2.4)) }), []],
  ['11 Brake skid', 2.8, (t) => ({ ...off, speed: 30 * (1 - ramp(t, 0.2, 2.5)), lock: held(t, 0.2, 2.2), pads: held(t, 0.1, 2.5) }), []],
  ['12 Brakes rubbing to a stop', 3, (t) => ({ ...off, speed: 14 * (1 - ramp(t, 0.2, 2.8)), pads: held(t, 0.2, 2.8) }), []],
  ['13 Tire chirp', 1.4, () => off, [[0.2, 'chirp', 1], [0.8, 'chirp', 0.6]]],
  ['14 Handbrake pull and release', 1.8, () => off, [[0.2, 'lever', 1], [1.1, 'release', 1]]],
  ['15 Light bump', 2.2, () => off, [[0.2, 'hit', 0.2], [1.1, 'hit', 0.4]]],
  ['16 Hard crash', 2.4, () => off, [[0.2, 'hit', 1], [0.45, 'hit', 0.5]]],
  ['17 Glass: side window, windscreen, lamp', 5, () => off, [[0.2, 'glass', 1, 0, 0], [2, 'glass', 1, 0, 1], [3.4, 'glass', 1, 0, 2]]],
  ['18 Scraping metal', 2.6, (t) => ({ ...off, scrape: held(t, 0.2, 2.1) * 0.8 }), []],
  ['19 Part falling off and bouncing', 3, () => off, [[0.2, 'part', 1, 0, 0.8], [0.35, 'part', 0.7, 0.5, 0.1]]],
  ['20 Landing after a flight', 1.8, () => off, [[0.3, 'land', 1]]],
  ['21 Damaged engine', 5, (t) => ({ rpm: 1000 + 2600 * held(t, 1.8, 3.4), load: 0.7 * held(t, 1.7, 3.2), hurt: 1 }), []],
  ['22 Car passing', 2.4, () => off, [[0.3, 'whoosh', 1, -1, 24, 1.6], [1.2, 'whoosh', 1, 1, 34, 1.2]]],
  ['23 Horn', 1.6, () => off, [[0.2, 'horn', 1, -0.4, 400, 0.9]]],
  ['24 Another car skidding', 2.6, (t) => ({ ...off, other: held(t, 0.2, 2) * 0.9, side: 0.15 + 0.3 * t }), []],
  ['25 Wind and road at speed', 3.5, (t) => ({ ...off, speed: 20 + 18 * t }), []],
  ['26 Wet road', 3, () => ({ ...off, speed: 38, wet: 1 }), []],
  ['27 A whole crash, strung together', 6, (t) => { const go = 1 - ramp(t, 1.5, 1.6); return { rpm: go > 0.5 ? 5200 : 800, load: 0.8 * go, boost: 0.8 * go, speed: 42 * (1 - ramp(t, 1.5, 4.6)), squeal: 0, lock: held(t, 0.8, 1.45), pads: held(t, 0.75, 1.45), scrape: held(t, 2.5, 4.3) * (1 - 0.2 * t) * 1.4, drift: held(t, 1.6, 2.1) * 0.7, hurt: ramp(t, 1.5, 2.6) }; }, [[0.3, 'horn', 0.7, -0.6, 420, 0.8], [1.5, 'hit', 1], [1.51, 'glass', 0.9, 0, 1], [1.55, 'glass', 0.8, 0.5, 0], [1.62, 'part', 1, 0.4, 0.9], [1.8, 'hit', 0.6], [2.45, 'land', 1], [2.47, 'hit', 0.45], [3.0, 'part', 0.6, -0.5, 0.2], [4.5, 'hit', 0.25]]],
];
export const wav = (L: Float32Array, R: Float32Array): Buffer => { const b = Buffer.alloc(44 + L.length * 4); b.write('RIFF'); b.writeUInt32LE(36 + L.length * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(L.length * 4, 40); for (let i = 0; i < L.length; i++) { b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), 44 + i * 4); b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), 46 + i * 4); } return b; };
for (const [name, secs, at, shots, kind] of process.argv[3] === 'pick' ? PICK : ALL) {
  const s = new Synth(SR); if (kind !== undefined) { s.popKind = kind; s.nitroKind = kind; s.crashKind = kind; }
  const n = Math.round(SR * secs / 100) * 100, L = new Float32Array(n), R = new Float32Array(n), num = (t: number): number[] => { const o = at(t); return PARAMS.map((k) => o[k] ?? (k === 'volume' ? 0.7 : k === 'side' ? 0.5 : 0)); };
  const w = new Float32Array(SR); s.render(w, w.slice(), num(0)); const left = [...shots]; let sum = 0, top = 0;
  for (let i = 0; i < n; i += 100) { const t = i / SR; while (left.length && left[0][0] <= t) { const [, type, amount, pan = 0, tone = 0, length = 0] = left.shift()!; s.event({ type, amount, pan, tone, length }); } s.render(L.subarray(i, i + 100), R.subarray(i, i + 100), num(t)); }
  for (const x of L) { sum += x * x; top = Math.max(top, Math.abs(x)); }
  for (let i = 0; i < 2400; i++) { const g = i / 2400; L[i] *= g; R[i] *= g; L[n - 1 - i] *= g; R[n - 1 - i] *= g; }
  writeFileSync(`${dir}/${name}.wav`, wav(L, R)); console.log(name.padEnd(36), `${(20 * Math.log10(Math.sqrt(sum / n))).toFixed(0)} dB, peak ${top.toFixed(2)}`);
}
