import test from 'node:test';
import assert from 'node:assert/strict';
import { Player, type Bank, type Reel, type Shot } from '../src/audio/player.ts';
import { findCycles } from '../tools/sound/cycles.ts';

// Plain test tones stand in for the recordings.
const SR = 48000;
/** an engine pull: two uneven beats a turn, rpm from a to b, with its true turn marks */
function pull(a: number, b: number, seconds: number, rate = 44100, noise = 0): { data: Float32Array; marks: number[]; rpm: (i: number) => number } {
  const n = Math.floor(seconds * rate), data = new Float32Array(n), marks = [0]; let turn = 0, seed = 5;
  const rpm = (i: number): number => a + ((b - a) * i) / n;
  for (let i = 0; i < n; i++) {
    const was = Math.floor(turn); turn += rpm(i) / 60 / rate; if (Math.floor(turn) > was) marks.push(i);
    const beat = (turn * 2) % 1, odd = Math.floor(turn * 2) % 2; seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    data[i] = (Math.sin(2 * Math.PI * beat) + 0.5 * Math.sin(4 * Math.PI * beat)) * Math.exp(-beat * 3) * (odd ? 0.8 : 1) * 0.6 + (noise * seed) / 2147483648;
  }
  return { data, marks, rpm };
}
const sine = (hz: number, s: number, rate = SR): Float32Array => Float32Array.from({ length: Math.floor(s * rate) }, (_, i) => 0.5 * Math.sin((2 * Math.PI * hz * i) / rate));
function strength(x: Float32Array, hz: number): number {
  let a = 0, b = 0; for (let i = 0; i < x.length; i++) { a += x[i] * Math.cos((2 * Math.PI * hz * i) / SR); b += x[i] * Math.sin((2 * Math.PI * hz * i) / SR); }
  return Math.hypot(a, b) / x.length;
}
/** strongest pitch between two limits */
function pitch(x: Float32Array, lo: number, hi: number): number { let best = 0, at = 0; for (let f = lo; f <= hi; f *= 1.004) { const s = strength(x, f); if (s > best) { best = s; at = f; } } return at; }
function play(p: Player, seconds: number, v: number[]): { l: Float32Array; r: Float32Array } {
  const l = new Float32Array(Math.round(seconds * SR)), r = new Float32Array(l.length);
  for (let i = 0; i < l.length; i += 128) p.render(l.subarray(i, i + 128), r.subarray(i, i + 128), v);
  return { l, r };
}
const rms = (x: Float32Array): number => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);
const jump = (x: Float32Array): number => { let m = 0; for (let i = 1; i < x.length; i++) m = Math.max(m, Math.abs(x[i] - x[i - 1])); return m; };
//            rpm load speed squeal scrape voice volume boost limiter wet
const P = (o: Partial<Record<'rpm' | 'load' | 'speed' | 'squeal' | 'scrape' | 'boost' | 'limiter' | 'wet', number>>): number[] => [o.rpm ?? 900, o.load ?? 0, o.speed ?? 0, o.squeal ?? 0, o.scrape ?? 0, 1, 0.7, o.boost ?? 0, o.limiter ?? 0, o.wet ?? 0];
const reel = (a: number, b: number, s: number, gas: boolean): Reel => { const p = pull(a, b, s); return { data: p.data, rate: 44100, cycles: Float64Array.from(p.marks), gas }; };
const engine = (): Reel[] => [reel(850, 900, 2, false), reel(900, 8000, 8, true), reel(8000, 900, 8, false)];

test('player: engine pitch follows rpm between and inside recordings', (t) => {
  const p = new Player({ reels: engine(), shots: {}, loops: {} }, SR); const off: string[] = [];
  for (const load of [0, 1]) for (const rpm of [900, 2400, 4500, 6100, 7900]) {
    play(p, 0.4, P({ rpm, load })); const { l } = play(p, 0.5, P({ rpm, load })), want = rpm / 30, got = pitch(l, want * 0.85, want * 1.15);
    off.push(`${rpm}: ${((got / want - 1) * 100).toFixed(1)}%`);
    assert.ok(Math.abs(got / want - 1) < 0.012, `${rpm} rpm, load ${load}: ${got.toFixed(1)} Hz instead of ${want.toFixed(1)}`);
    assert.ok(rms(l) > 0.02);
  }
  t.diagnostic(off.join(', '));
});

test('player: a full pull with shifts, lift and limiter has no clicks and never clips', (t) => {
  const bank: Bank = { reels: engine(), loops: { spool: { data: sine(2500, 2), rate: SR }, limiter: { data: pull(7900, 7900, 2).data, rate: 44100 } }, shots: { shift: [{ data: sine(300, 0.1), rate: SR }], pop: [{ data: sine(120, 0.1), rate: SR }], blow: [{ data: sine(900, 0.4), rate: SR }] } };
  const p = new Player(bank, SR); play(p, 0.3, P({ rpm: 3000, load: 1 }));
  // the steepest honest step: the same tones at full revs without any change
  const calm = new Player(bank, SR); play(calm, 0.5, P({ rpm: 8000, load: 1, boost: 1 })); const honest = jump(play(calm, 1, P({ rpm: 8000, load: 1, boost: 1 })).l);
  let rpm = 3000, worst = 0, peak = 0;
  for (let k = 0; k < 600; k++) {
    const shift = k % 150 > 140; rpm = shift ? rpm - 260 : Math.min(8000, rpm + 33);
    if (k % 150 === 141) { p.event({ type: 'shift', amount: 0.4, pan: 0, tone: 0, length: 0 }); p.event({ type: 'pop', amount: 0.8, pan: 0, tone: 0, length: 0 }); }
    if (k === 500) p.event({ type: 'blow', amount: 1, pan: 0, tone: 0, length: 0 });
    const { l } = play(p, 128 * 6 / SR, P({ rpm, load: shift || k > 500 ? 0 : 1, boost: shift ? 0.6 : 1, limiter: rpm >= 7990 ? 1 : 0 }));
    worst = Math.max(worst, jump(l)); for (const x of l) peak = Math.max(peak, Math.abs(x));
  }
  t.diagnostic(`steepest step ${worst.toFixed(3)}, steady ${honest.toFixed(3)}, peak ${peak.toFixed(2)}`);
  assert.ok(worst < honest * 2.2 && peak <= 0.91);
});

test('player: gas off is quieter, limiter chops, boost adds', () => {
  const loud = (o: object): number => { const p = new Player({ reels: engine(), shots: {}, loops: { limiter: { data: new Float32Array(SR * 2), rate: SR } } }, SR); play(p, 0.4, P(o)); return rms(play(p, 0.5, P(o)).l); };
  const full = loud({ rpm: 6000, load: 1, boost: 1 });
  assert.ok(loud({ rpm: 6000, load: 0 }) < full * 0.8);
  assert.ok(loud({ rpm: 6000, load: 1 }) < full * 0.9);
  assert.ok(loud({ rpm: 6000, load: 1, boost: 1, limiter: 1 }) < full * 0.5);
});

test('player: passing cars fall in pitch and cross to one side; every hit differs', () => {
  const p = new Player({ reels: [], loops: {}, shots: { pass: [{ data: sine(500, 4), rate: SR }], crash: [1, 2, 3].map((k): Shot => ({ data: sine(200 * k, 0.4), rate: SR })) } }, SR);
  play(p, 0.3, P({})); p.event({ type: 'whoosh', amount: 1, pan: 1, tone: 30, length: 2 });
  const come = play(p, 0.18, P({})), by = play(p, 0.14, P({})), gone = play(p, 0.3, P({}));
  const a = pitch(come.l, 400, 620), b = pitch(gone.l, 400, 620), want = (343 + 30) / (343 - 30);
  assert.ok(Math.abs(a / b / want - 1) < 0.05, `fall ${(a / b).toFixed(3)}, physics ${want.toFixed(3)}`);
  assert.ok(rms(by.r) > rms(by.l) * 2, 'on the right at the closest moment'); assert.ok(rms(by.r) > rms(gone.r) * 1.5);
  play(p, 2, P({}));
  const heard = new Set<number>(); let last = 0;
  for (let k = 0; k < 6; k++) { p.event({ type: 'hit', amount: 0.6, pan: 0, tone: 0, length: 0 }); const f = pitch(play(p, 0.2, P({})).l, 150, 700); assert.ok(Math.abs(f - last) > 1, 'never the same twice in a row'); last = f; heard.add(Math.round(f)); play(p, 0.5, P({})); }
  assert.ok(heard.size >= 5);
});

test('player: horn holds as long as asked, loops hide their seam', () => {
  const horn: Shot = { data: sine(400, 0.5), rate: SR, loop: [4800, 16800], hz: 400 };
  const p = new Player({ reels: [], loops: { road: { data: sine(100, 3), rate: SR } }, shots: { horn: [horn] } }, SR); play(p, 0.3, P({}));
  p.event({ type: 'horn', amount: 1, pan: 0, tone: 440, length: 1.2 });
  play(p, 1, P({})); assert.ok(rms(play(p, 0.1, P({})).l) > 0.1); play(p, 0.25, P({})); assert.ok(rms(play(p, 0.1, P({})).l) < 0.001);
  play(p, 0.5, P({ speed: 40 })); const { l } = play(p, 8, P({ speed: 40 })); assert.ok(rms(l) > 0.02);
  assert.ok(jump(l) < 0.02, `steepest step ${jump(l)}`);
});

test('cycle finder: follows a pull through noise', (t) => {
  for (const [a, b] of [[1000, 7800], [7800, 1500], [900, 900]]) {
    const p = pull(a, b, 5, 48000, 0.12), c = findCycles(p.data, 48000, a * 1.05); let miss = 0, k = 0;
    for (let i = 4; i + 4 < c.length; i++) { const got = (60 * 48000 * 4) / (c[i + 2] - c[i - 2]), want = p.rpm(c[i]); miss = Math.max(miss, Math.abs(got / want - 1)); k++; }
    t.diagnostic(`${a} to ${b}: ${k} turns, rpm off by at most ${(miss * 100).toFixed(1)}%`);
    assert.ok(miss < 0.03 && Math.abs(c.length - p.marks.length) <= 12, `${a} to ${b}: off ${miss}, ${c.length} of ${p.marks.length} turns`);
  }
});

test('player: cost', (t) => {
  const tone = { data: sine(300, 3), rate: 44100 };
  const p = new Player({ reels: engine(), loops: { spool: tone, limiter: tone, road: tone, spray: tone, wind: tone, squeal: tone, scrape: tone }, shots: { pass: [tone], crash: [tone], bump: [tone], part: [tone] } }, SR);
  for (let k = 0; k < 5; k++) { p.event({ type: 'hit', amount: 1, pan: 0, tone: 0, length: 0 }); p.event({ type: 'whoosh', amount: 1, pan: 1, tone: 30, length: 2 }); }
  play(p, 1, P({ rpm: 7000, load: 0.5, speed: 60, squeal: 1, scrape: 1, boost: 1, wet: 1 }));
  const from = performance.now(); play(p, 5, P({ rpm: 7000, load: 0.5, speed: 60, squeal: 1, scrape: 1, boost: 1, wet: 1 }));
  const part = (performance.now() - from) / 50; t.diagnostic(`everything at once: ${part.toFixed(1)}% of one core`);
  assert.ok(part < 15);
});
