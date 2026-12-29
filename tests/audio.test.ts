import test from 'node:test';
import assert from 'node:assert/strict';
import { PARAMS, Synth } from '../src/audio/dsp.ts';
import { PLAIN } from '../src/audio/engine.ts';
import { Feed } from '../src/audio/feed.ts';
import { Sim } from '../src/sim/sim.ts';
import { DEFAULT_TUNE, SPECS } from '../src/sim/params.ts';
import { K } from '../src/sim/knobs.ts';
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
  const s = new Synth(SR), all = V({ rpm: 7000, load: 1, speed: 60, squeal: 1, scrape: 1, boost: 1, wet: 1, volume: 1, drift: 1, lock: 1, pads: 1, nitro: 1, hurt: 1, other: 1, side: 1 });
  for (const type of ['pop', 'blow', 'whoosh', 'hit', 'horn', 'glass', 'chirp', 'gear', 'lever', 'release', 'land', 'part', 'start'] as const) { s.event({ type, amount: 1, pan: 1, tone: 400, length: 0.3 }); assert.ok(render(s, 0.4, all).peak <= 1); }
  for (const rpm of [0, 20000]) assert.ok(render(s, 0.3, V({ rpm, load: 1 })).peak <= 1);
  s.event({ type: 'hit', amount: 1, pan: 0, tone: 0, length: 0 }); s.event({ type: 'whoosh', amount: 1, pan: 1, tone: 30, length: 2 });
  render(s, 1, all);
  // best of eight half seconds, so other programs on this computer do not count
  let cost = 99; for (let k = 0; k < 8; k++) { const a = performance.now(); render(s, 0.5, all); cost = Math.min(cost, (performance.now() - a) / 5); }
  t.diagnostic(`everything at once costs ${cost.toFixed(1)}% of one core`); assert.ok(cost < 20);
});

test('sound feed: shift bangs, lift blows off, numbers in order', () => {
  const car = setup('grip', 60), road = new Road(1, true), f = new Feed(), out = new Float32Array(PARAMS.length), heard: string[] = [], input = { ...idle(), throttle: 1 };
  run(car, road, 14, input, (time) => { input.throttle = time > 12 ? 0 : 1; if (Math.round(time * 240) % 4 === 0) f.step(car, 0.7, 1 / 60, 1, out, (type) => heard.push(type)); });
  assert.ok(heard.includes('pop') && heard.filter((x) => x === 'blow').length >= 2);
  assert.ok(Math.abs(out[0] - car.rpm) < 300 && out[8] === 1 && Math.abs(out[5] - 0.7) < 1e-6);
});

/** loudness in a band around a pitch, and how sharp the sound is (0..1) */
const sharp = (x: Float32Array): number => { let d = 0, e = 0; for (let i = 1; i < x.length; i++) { d += (x[i] - x[i - 1]) ** 2; e += x[i] ** 2; } return Math.sqrt(d / e) / 2; };

test('every action has its own sound: audible alone, ends by itself, never twice the same', (t) => {
  const seen: string[] = [];
  for (const [type, tail] of [['gear', 0.5], ['lever', 0.6], ['release', 0.5], ['land', 1.2], ['part', 2.6], ['hit', 2.7], ['glass', 2], ['chirp', 0.8], ['pop', 1.8], ['blow', 1.2]] as const) {
    const s = new Synth(SR), still = V({ rpm: 0, load: 0 }); if (type === 'pop' || type === 'blow') still[0] = 2500; render(s, 1.5, still);
    const base = render(s, 0.3, still).rms, one = (): Float32Array => { s.event({ type, amount: 1, pan: 0, tone: 0.5, length: 0 }); return render(s, tail, still).data; };
    const a = one(), end = render(s, 0.4, still), b = one(); let peak = 0, ab = 0, aa = 0, bb = 0; a.forEach((x, i) => { peak = Math.max(peak, Math.abs(x)); ab += x * b[i]; aa += x * x; bb += b[i] ** 2; });
    seen.push(`${type} ${db(peak).toFixed(0)}`); assert.ok(peak > 0.02 && peak < 0.95, `${type} peak ${peak.toFixed(3)}`); assert.ok(end.rms < Math.max(0.004, base * 1.3), `${type} stops: ${end.rms}`);
    assert.ok(ab / Math.sqrt(aa * bb) < 0.97, `${type} is a copy`);
  }
  t.diagnostic(`peak dB alone: ${seen.join(', ')}`);
});

test('slides: corner, drift, brake skid and nitro are different sounds', (t) => {
  const only = (o: object): Float32Array => settled({ rpm: 0, ...o }).data, a = { corner: only({ squeal: 1 }), drift: only({ drift: 1 }), lock: only({ lock: 1 }), nitro: only({ nitro: 1 }) }, s = Object.fromEntries(Object.entries(a).map(([k, x]) => [k, sharp(x)]));
  t.diagnostic(Object.entries(a).map(([k, x]) => `${k}: ${db(Math.sqrt(x.reduce((q, v) => q + v * v, 0) / x.length)).toFixed(0)} dB, sharpness ${s[k].toFixed(3)}`).join('; '));
  assert.ok(Math.abs(s.drift - s.corner) > 0.01 && s.corner < s.lock && s.nitro < s.corner, 'nitro stays soft: no hiss up high');
});

test('mix: a crash pushes the engine back, then it returns; a dead engine is silent', () => {
  const p = V({ rpm: 4000, load: 1, boost: 0.6, speed: 30 }), s = new Synth(SR); render(s, 1, p);
  const during = (duck: number): number => { const q = new Synth(SR); q.voice = { ...PLAIN, duck }; render(q, 1, p); q.event({ type: 'hit', amount: 1, pan: 0, tone: 0, length: 0 }); render(q, 0.1, p); return tone(render(q, 0.15, p).data, 4000 / 30); };
  assert.ok(during(1) < 0.85 * during(0));
  const dead = new Synth(SR); render(dead, 1, V({ rpm: 0 })); assert.ok(render(dead, 0.5, V({ rpm: 0 })).rms < 0.001);
});

test('sound feed: the right slide for the right action', async (t) => {
  const go = (id: 'grip' | 'drift', mph: number, drive: (time: number, i: ReturnType<typeof idle> & { drift?: number }) => void, secs = 2.5): { most: number[]; heard: Set<string> } => {
    const car = setup(id, mph, null), f = new Feed(), out = new Float32Array(PARAMS.length), most = new Array(PARAMS.length).fill(0), heard = new Set<string>(), i = { ...idle(), drift: 0 };
    run(car, null, secs, i, (time) => { drive(time, i); if (Math.round(time * 240) % 4 === 0) { f.step(car, 0.7, 1 / 60, 0, out, (x) => heard.add(x)); out.forEach((v, k) => { most[k] = Math.max(most[k], v); }); } });
    return { most, heard };
  };
  const [SQ, DR, LO, PA] = ['squeal', 'drift', 'lock', 'pads'].map((n) => PARAMS.indexOf(n as 'drift'));
  const drift = go('drift', 70, (_, i) => { i.steer = 1; i.throttle = 1; i.drift = 1; }), brake = go('grip', 90, (_, i) => { i.brake = 1; }), hand = go('grip', 60, (x, i) => { i.handbrake = x > 0.3 && x < 1 ? 1 : 0; i.steer = x < 1 ? 1 : 0; }), calm = go('grip', 60, (_, i) => { i.throttle = 0.3; }), start = go('drift', 0, (_, i) => { i.throttle = 1; }, 4);
  t.diagnostic(`drift ${drift.most[DR].toFixed(2)}, brake: lock ${brake.most[LO].toFixed(2)} pads ${brake.most[PA].toFixed(2)}, handbrake ${hand.most[DR].toFixed(2)}, launch ${start.most[DR].toFixed(2)}, cruise ${calm.most[SQ].toFixed(2)}`);
  assert.ok(drift.most[DR] > 0.4 && drift.most[LO] < 0.1); assert.ok(brake.most[PA] > 0.3 && brake.most[LO] > 0.3 && start.most[DR] > 0.2 && start.heard.has('chirp') && brake.most[DR] < 0.1 && brake.heard.has('gear'));
  assert.ok(hand.most[DR] > 0.3 && hand.heard.has('lever') && hand.heard.has('release')); assert.ok(calm.most[SQ] + calm.most[DR] + calm.most[LO] < 0.05); assert.ok(start.heard.has('gear'));
  // the world: a car lands on its roof and slides
  const road = new Road(3, true), sim = await Sim.create(road, SPECS.grip, { ...DEFAULT_TUNE.grip }), f = new Feed(), out = new Float32Array(PARAMS.length), heard = new Set<string>(); sim.traffic.setEnabled(false, sim.car); sim.car.place(road, 300, 0, 50);
  sim.car.wantsCrash = true; sim.step(idle()); sim.crash.vy[0] = 0; let metal = 0, landed = false;
  const body = (sim.crash as unknown as { bodies: { setLinvel(v: object, w: boolean): void; setRotation(v: object, w: boolean): void }[] }).bodies?.[0]; body?.setLinvel({ x: 0, y: 7, z: -40 }, true); body?.setRotation({ x: 0, y: 0, z: 1, w: 0 }, true);
  for (let k = 0; k < 480; k++) { road.ensure(sim.car.pose.s + 1500); sim.step(idle()); f.world(sim, (x) => { heard.add(x); landed ||= x === 'land'; }); if (k % 2) { f.step(sim.car, 0.7, 1 / 60, 0, out, () => {}); metal = Math.max(metal, out[4]); } }
  t.diagnostic(`on the roof: landed ${landed}, metal ${metal.toFixed(2)}`); if (body) assert.ok(landed && metal > 0.2); assert.ok(K.sndDrift === 1);
});

test('knocks and crashes never ring like a string, louder pops when faster', (t) => {
  const seen: string[] = [];
  for (const [type, amount, tone, from] of [['hit', 0.3, 0, 0.05], ['hit', 1, 0, 0.12], ['part', 1, 0.8, 0.3], ['land', 1, 0, 0.06], ['gear', 1, 0, 0.09], ['glass', 1, 0, 0.03], ['glass', 1, 1, 0.03]] as const) {
    let worst = 0;
    for (let go = 0; go < 3; go++) { // a pitch that hangs on makes the sound look like itself one wave later, for a long time
      const s = new Synth(SR); render(s, 1 + go * 0.1, V({ rpm: 0 })); s.event({ type, amount, pan: 0, tone, length: 0 }); const x = render(s, 0.4, V({ rpm: 0 })).data.subarray(Math.round(from * SR), Math.round((from + 0.09) * SR)); let aa = 0; for (const v of x) aa += v * v;
      for (let lag = Math.round(SR * 0.02); lag < SR * 0.03; lag++) { let ab = 0; for (let i = 0; i + lag < x.length; i++) ab += x[i] * x[i + lag]; worst = Math.max(worst, ab / (aa + 1e-9)); }
    }
    seen.push(`${type} ${amount}: ${worst.toFixed(2)}`); assert.ok(worst < 0.4, `${type} rings: ${worst.toFixed(2)}`);
  }
  t.diagnostic(`alike 20 to 30 ms later (a string is above 0.6): ${seen.join(', ')}`);
  const pop = (amount: number, rpm: number): number => { const s = new Synth(SR), p = V({ rpm }); render(s, 1, p); s.event({ type: 'pop', amount, pan: 0, tone: 0, length: 0 }); return render(s, 0.4, p).peak; }; assert.ok(pop(1.4, 7600) > 1.4 * pop(0.4, 3200));
});

test('exhaust pops are separate bangs, more of them and louder when faster; one for a gear change', (t) => {
  const seen: string[] = [];
  for (const seed of [0, 1, 2]) {
    const count = (amount: number, tone: number): { bangs: number; top: number } => {
      const s = new Synth(SR); const quiet = V({ rpm: 0 }); render(s, 1 + seed * 0.1, quiet); s.event({ type: 'pop', amount, pan: 0, tone, length: 0 }); const { data, peak } = render(s, 1.8, quiet);
      let bangs = 0, wait = 0, env = 0; for (const v of data) { const a = Math.abs(v); wait--; if (a > 0.05 && a > 2.5 * env && wait < 0) { bangs++; wait = SR * 0.014; } env = Math.max(a, env * (1 - 1 / (SR * 0.006))); } return { bangs, top: peak };
    };
    const slow = count(0.45, 0), fast = count(1.35, 0), shift = count(1, 1); seen.push(`run ${seed + 1}: slow ${slow.bangs}, fast ${fast.bangs}, shift ${shift.bangs}`);
    assert.ok(slow.bangs >= 2 && fast.bangs >= 3 && fast.top > 1.4 * slow.top && shift.bangs >= 1 && shift.bangs <= 3, seen.at(-1));
  }
  t.diagnostic(`bangs you can count: ${seen.join('; ')}`);
});

test('nitro is soft on the ears; the crash is deep, keeps going for a second and fades', () => {
  const s = new Synth(SR), on = render(s, 2, V({ rpm: 0, nitro: 1 })); assert.ok(sharp(on.data) < 0.2 && on.rms > 0.005, `nitro ${sharp(on.data).toFixed(2)}`);
  const c = new Synth(SR), q = V({ rpm: 0 }); render(c, 1, q); c.event({ type: 'hit', amount: 1, pan: 0, tone: 0, length: 0 }); const bang = render(c, 0.12, q), tail = render(c, 0.7, q), end = (render(c, 2, q), render(c, 0.3, q));
  assert.ok(bang.peak > 0.5 && bang.peak <= 1 && tail.rms < bang.rms * 0.3 && tail.rms > bang.rms * 0.01 && end.rms < 0.002, [bang.rms, tail.rms, end.rms].map((v) => v.toFixed(3)).join(' '));
});
