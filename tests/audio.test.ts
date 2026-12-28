import test from 'node:test';
import assert from 'node:assert/strict';
import { PARAMS, Synth } from '../src/audio/dsp.ts';
import { PLAIN } from '../src/audio/engine.ts';
import { Feed } from '../src/audio/feed.ts';
import { Road } from '../src/sim/road.ts';
import { idle, run, setup } from './helpers.ts';

const SR = 48000;
function render(s: Synth, seconds: number, p: number[]): { rms: number; peak: number; step: number; data: Float32Array } {
  const l = new Float32Array(SR * seconds), r = new Float32Array(SR * seconds);
  s.render(l, r, p);
  let sum = 0, peak = 0, step = 0;
  for (let i = 0; i < l.length; i++) {
    assert.ok(Number.isFinite(l[i]) && Number.isFinite(r[i]));
    sum += l[i] * l[i]; peak = Math.max(peak, Math.abs(l[i])); if (i) step = Math.max(step, Math.abs(l[i] - l[i - 1]));
  }
  return { rms: Math.sqrt(sum / l.length), peak, step, data: l };
}
/** energy near one pitch */
function tone(x: Float32Array, hz: number): number {
  let a = 0, b = 0;
  for (let i = 0; i < x.length; i++) { a += x[i] * Math.cos((2 * Math.PI * hz * i) / SR); b += x[i] * Math.sin((2 * Math.PI * hz * i) / SR); }
  return Math.hypot(a, b) / x.length;
}

//            rpm load speed squeal scrape volume boost limiter wet
const V = (o: Partial<Record<(typeof PARAMS)[number], number>>): number[] => PARAMS.map((k) => o[k] ?? (k === 'rpm' ? 900 : k === 'volume' ? 0.7 : 0));
const db = (x: number): number => 20 * Math.log10(x);
const settled = (o: Parameters<typeof V>[0], seconds = 1): ReturnType<typeof render> => { const s = new Synth(SR); render(s, 0.6, V(o)); return render(s, seconds, V(o)); };

test('engine: two beats a turn at any revs, uneven like a rotary, louder with gas', (t) => {
  for (const rpm of [1500, 3000, 5200, 7600]) {
    const { data } = settled({ rpm, load: 1, boost: 1 }, 2), hz = rpm / 30;
    assert.ok(tone(data, hz) > 4 * tone(data, hz * 1.13), `beat at ${rpm}`);
    assert.ok(tone(data, hz) > tone(data, hz / 2), 'two rotors, not one');
    assert.ok(tone(data, hz / 2) > tone(data, hz * 0.57), 'the rotors are not twins');
  }
  // one turn is never a copy of the last: a fixed loop would give 1
  const alike = (o: object): number => { const { data: x } = settled(o, 2), lag = Math.round((SR * 60) / (o as { rpm: number }).rpm); let ab = 0, aa = 0; for (let i = 0; i + lag < x.length; i++) { ab += x[i] * x[i + lag]; aa += x[i] ** 2; } return ab / aa; };
  const idle = alike({ rpm: 800 }), full = alike({ rpm: 5000, load: 1, boost: 1 });
  const level = [settled({ rpm: 800 }), settled({ rpm: 6000 }), settled({ rpm: 6000, load: 1, boost: 1 })].map((r) => db(r.rms));
  t.diagnostic(`turn to turn alike: idle ${idle.toFixed(2)}, full gas ${full.toFixed(2)}. Level: idle ${level[0].toFixed(0)}, lift ${level[1].toFixed(0)}, full ${level[2].toFixed(0)} dB`);
  assert.ok(idle < 0.9 && full < 0.985 && full > idle);
  assert.ok(level[2] > level[1] + 6 && level[2] > level[0] + 10 && level[0] > -45);
});

test('engine: limiter chops, lifting blows off, sliders change it', () => {
  const p = { rpm: 7950, load: 1, boost: 1 };
  assert.ok(settled({ ...p, limiter: 1 }).rms < settled(p).rms * 0.8);
  const quiet = new Synth(SR), gone = new Synth(SR), o = V({ rpm: 5000 });
  for (const s of [quiet, gone]) { s.voice = { ...PLAIN, exhaust: 0, mech: 0, turbo: 0 }; render(s, 0.5, o); }
  gone.event({ type: 'blow', amount: 1, pan: 0, tone: 0, length: 0 });
  assert.ok(render(gone, 0.15, o).rms > 5 * render(quiet, 0.15, o).rms);
  assert.ok(render(quiet, 0.5, o).rms < 0.1 * settled({ rpm: 5000 }).rms, 'exhaust slider at 0 leaves almost nothing');
});

test('sounds around the car: speed, sliding, wet road, passing cars, hits', (t) => {
  const calm = settled({ rpm: 2500, load: 0.3, speed: 10 }).rms, fast = settled({ rpm: 2500, load: 0.3, speed: 80 }).rms, slide = settled({ rpm: 2500, load: 0.3, speed: 20, squeal: 1 }).rms;
  assert.ok(fast > calm * 1.2 && slide > calm * 1.2);
  const high = (o: object): number => { const { data } = settled(o); let s = 0; for (let i = 1; i < data.length; i++) s += (data[i] - data[i - 1]) ** 2; return s; };
  assert.ok(high({ speed: 35, wet: 1 }) > 1.3 * high({ speed: 35 }), 'wet road hisses');
  // on the right as it goes by
  const s = new Synth(SR), l = new Float32Array(SR * 0.6), r = new Float32Array(SR * 0.6); render(s, 0.5, V({})); s.event({ type: 'whoosh', amount: 1, pan: 1, tone: 25, length: 1.5 }); s.render(l, r, V({}));
  assert.ok(r.reduce((a, x) => a + x * x, 0) > 2 * l.reduce((a, x) => a + x * x, 0));
  // no two crashes are the same, and harder is louder and longer
  const crash = (amount: number, from: Synth): Float32Array => { from.event({ type: 'hit', amount, pan: 0, tone: 0, length: 0 }); return render(from, 0.7, V({})).data; };
  const w = new Synth(SR); render(w, 0.5, V({})); const a = crash(0.9, w); render(w, 1, V({})); const b = crash(0.9, w); render(w, 1, V({})); const c = crash(0.25, w);
  let ab = 0, aa = 0, bb = 0, cc = 0; a.forEach((x, i) => { ab += x * b[i]; aa += x * x; bb += b[i] ** 2; cc += c[i] ** 2; });
  t.diagnostic(`two hard hits alike: ${(ab / Math.sqrt(aa * bb)).toFixed(2)}, light one ${(db(Math.sqrt(cc / aa))).toFixed(0)} dB against hard`);
  assert.ok(Math.abs(ab / Math.sqrt(aa * bb)) < 0.8 && cc < aa * 0.2);
});

test('sound: never clips, never breaks, cheap', (t) => {
  const s = new Synth(SR), all = V({ rpm: 7000, load: 1, speed: 60, squeal: 1, scrape: 1, boost: 1, wet: 1, volume: 1 });
  for (const type of ['pop', 'blow', 'whoosh', 'hit', 'horn', 'glass'] as const) { s.event({ type, amount: 1, pan: 1, tone: 400, length: 0.3 }); assert.ok(render(s, 0.4, all).peak <= 1); }
  for (const rpm of [0, 20000]) assert.ok(render(s, 0.3, V({ rpm, load: 1 })).peak <= 1);
  s.event({ type: 'hit', amount: 1, pan: 0, tone: 0, length: 0 }); s.event({ type: 'whoosh', amount: 1, pan: 1, tone: 30, length: 2 });
  render(s, 1, all); const a = performance.now(); render(s, 4, all);
  const cost = (performance.now() - a) / 40; t.diagnostic(`everything at once costs ${cost.toFixed(1)}% of one core`); assert.ok(cost < 20);
});

test('sound feed: shift bangs, lift blows off, numbers in order', () => {
  const car = setup('grip', 60), road = new Road(1, true), f = new Feed(), out = new Float32Array(PARAMS.length), heard: string[] = [], input = { ...idle(), throttle: 1 };
  run(car, road, 14, input, (time) => { input.throttle = time > 12 ? 0 : 1; if (Math.round(time * 240) % 4 === 0) f.step(car, 0.7, 1 / 60, 1, out, (type) => heard.push(type)); });
  assert.ok(heard.includes('pop') && heard.filter((x) => x === 'blow').length >= 2);
  assert.ok(Math.abs(out[0] - car.rpm) < 300 && out[8] === 1 && Math.abs(out[5] - 0.7) < 1e-6);
});
