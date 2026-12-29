// Records a test drive with the game's own car and sound to a WAV, without a browser: idle, launch, a pull through
// the gears, lift, cruise past traffic, brake, a slide, a crash. node tools/sound/record.ts out.wav [other dsp.ts]
import { writeFileSync } from 'node:fs';
import { Car, STEP } from '../../src/sim/car.ts';
import { DEFAULT_TUNE, SPECS } from '../../src/sim/params.ts';
import { Road } from '../../src/sim/road.ts';
import { Feed } from '../../src/audio/feed.ts';
import type { SoundEvent } from '../../src/audio/dsp.ts';

const SR = 48000, [out = 'drive.wav', other] = process.argv.slice(2);
const { Synth } = await import(other ?? '../../src/audio/dsp.ts');
const car = new Car(SPECS.grip, { ...DEFAULT_TUNE.grip }), road = new Road(1, true), feed = new Feed(), synth = new Synth(SR), v = new Float32Array(16);
car.place(road, 100, 0, 0);
const input = { steer: 0, throttle: 0, brake: 0, handbrake: 0, analog: false }, SECONDS = 38, L = new Float32Array(SR * SECONDS), R = new Float32Array(SR * SECONDS);
const say = (type: SoundEvent['type'], amount: number, pan = 0, tone = 0, length = 0): void => synth.event({ type, amount, pan, tone, length });
const marks: [number, string][] = [[0, 'idle'], [3, 'launch and pull'], [16, 'lift'], [18, 'cruise past cars'], [23, 'full gas again'], [27, 'brake'], [30, 'slide'], [33, 'light bump'], [34, 'hard crash, glass, scrape']];
const once = new Set<number>(), at = (t: number, now: number, f: () => void): void => { if (now >= t && !once.has(t)) { once.add(t); f(); } };
let owed = 0;
for (let f = 0; f < SECONDS * 60; f++) {
  const t = f / 60;
  input.throttle = t < 3 ? 0 : t < 16 ? 1 : t < 18 ? 0 : t < 23 ? 0.3 : t < 27 ? 1 : t < 30 ? 0 : t < 32.5 ? 0.8 : 0;
  input.brake = t >= 27 && t < 29 ? 0.8 : 0; input.steer = t > 30 && t < 32 ? 1 : 0; input.handbrake = t > 30.1 && t < 30.7 ? 1 : 0;
  for (const c of [18.5, 19.4, 20.1, 21.6]) at(c, t, () => say('whoosh', 0.8, c % 1 > 0.45 ? 1 : -1, 22, 1.6));
  at(22, t, () => say('horn', 0.7, -1, 420, 0.5)); at(33, t, () => say('hit', 0.3)); at(34, t, () => { say('hit', 1); say('glass', 1); }); at(34.35, t, () => say('hit', 0.55)); at(35, t, () => say('hit', 0.4));
  for (owed += 1 / 60; owed >= STEP; owed -= STEP) { road.ensure(car.pose.s + 1500); car.step(input, t > 29.9 ? null : road); }
  feed.step(car, 0.7, 1 / 60, 1, v, (type, amount) => say(type, amount));
  if (t > 35 && t < 36.4) v[4] = 0.8; if (t > 34) { v[0] = 800; v[1] = 0; v[2] *= Math.max(0, 1 - (t - 34) / 2.5); }
  const p = other ? [v[0], v[1], v[2], v[3], v[4], 0, v[5]] : v, a = f * (SR / 60);
  for (let k = 0; k < SR / 60; k += 100) synth.render(L.subarray(a + k, a + k + 100), R.subarray(a + k, a + k + 100), p);
}
const b = Buffer.alloc(44 + L.length * 4); b.write('RIFF'); b.writeUInt32LE(36 + L.length * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(L.length * 4, 40);
for (let i = 0; i < L.length; i++) { b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), 44 + i * 4); b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), 46 + i * 4); }
writeFileSync(out, b);
for (let k = 0; k < marks.length; k++) { const a = marks[k][0] * SR, z = (marks[k + 1]?.[0] ?? SECONDS) * SR; let s = 0, m = 0; for (let i = a; i < z; i++) { s += L[i] * L[i]; m = Math.max(m, Math.abs(L[i])); } console.log(`${String(marks[k][0]).padStart(3)} s ${marks[k][1].padEnd(28)} level ${(20 * Math.log10(Math.sqrt(s / (z - a)))).toFixed(1)} dB, peak ${m.toFixed(2)}`); }
