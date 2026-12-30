// Plays drives and single sounds with the browser game's own code (Node, no browser, no sound) and writes down what the
// sound is made from and the samples that come out, for soundsim/target/release/render to compare.
// node tools/sound/record.mjs <output folder> [part, like 1/3: every third scene, so that three can run side by side]
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const from = fileURLToPath(new URL('../../browser/src/', import.meta.url)), to = resolve(process.argv[2]); mkdirSync(to, { recursive: true });
const { STEP } = await import(from + 'sim/car.ts'), { SPECS } = await import(from + 'sim/params.ts'), { STOCK } = await import(from + 'garage/stock.ts'), { Road, useLanes } = await import(from + 'sim/road.ts'), { Rng } = await import(from + 'sim/rng.ts'), { Sim } = await import(from + 'sim/sim.ts');
const { Synth } = await import(from + 'audio/dsp.ts'), { Feed } = await import(from + 'audio/feed.ts');
const [part, parts] = (process.argv[3] ?? '1/1').split('/').map(Number); let scene = 0; const mine = () => scene++ % parts === part - 1;
const KINDS = ['pop', 'whoosh', 'hit', 'horn', 'glass', 'blow', 'chirp', 'gear', 'lever', 'release', 'start', 'land', 'part'], SR = 48000, MPH = 2.236936;
const flat = (e) => [KINDS.indexOf(e.type), e.amount, e.pan, e.tone, e.length];

/** Turns pictures (values, events) into blocks of 128 moments, the way the browser does, and keeps both sides. */
class Tape {
  synth = new Synth(SR); script = [SR, 0]; out = []; blocks = 0; waiting = []; values = new Float32Array(16);
  constructor() { this.values[0] = 900; }
  say(type, amount, pan = 0, tone = 0, length = 0) { if (amount > 0) this.waiting.push({ type, amount, pan, tone, length }); }
  until(seconds) {
    while ((this.blocks + 1) * 128 / SR <= seconds) {
      this.script.push(...this.values, this.waiting.length); for (const e of this.waiting) { this.script.push(...flat(e)); this.synth.event(e); } this.waiting.length = 0;
      const l = new Float32Array(128), r = new Float32Array(128), both = new Float32Array(256); this.synth.render(l, r, this.values);
      for (let i = 0; i < 128; i++) { both[2 * i] = l[i]; both[2 * i + 1] = r[i]; } this.out.push(both); this.blocks++;
    }
  }
  save(name) { this.script[1] = this.blocks; writeFileSync(`${to}/${name}.in`, new Float64Array(this.script)); const all = new Float32Array(this.blocks * 256); this.out.forEach((b, i) => all.set(b, i * 256)); writeFileSync(`${to}/${name}.f32`, all); console.log(name, (this.blocks * 128 / SR).toFixed(1), 's'); }
}

// ---- every sound by itself, over a quietly running car
const base = { 0: 2500, 1: 0.3, 2: 25, 5: 0.7, 8: 1 };
const alone = (name, seconds, what) => { if (!mine()) return; const t = new Tape(); for (const [k, v] of Object.entries(base)) t.values[k] = v; for (let f = 0; f < seconds * 60; f++) { what(t, f / 60, f); t.until((f + 1) / 60); } t.save(name); };
const once = (list) => (t, now, f) => { for (const [at, ...e] of list) if (f === Math.round(at * 60)) t.say(...e); };
alone('hits', 9, once([[0.5, 'hit', 0.15, -0.5], [1.2, 'hit', 0.4], [2, 'hit', 0.6, 0.4], [3.5, 'hit', 1], [3.9, 'hit', 0.8, 1], [4.1, 'hit', 1.3, -1], [6.5, 'hit', 0.5]]));
alone('glass-parts', 9, once([[0.5, 'glass', 1, -0.6, 0], [1.6, 'glass', 0.9, 0, 1], [2.4, 'glass', 0.8, 0.5, 2], [3.5, 'part', 0.9, -0.8, 0.1], [5, 'part', 1, 0.6, 0.95], [6.5, 'land', 1], [7.6, 'land', 0.4]]));
alone('levers', 7, once([[0.2, 'start', 0.8], [2, 'gear', 0.8], [2.8, 'gear', 0.7], [3.5, 'lever', 0.8], [4.3, 'release', 0.8], [5, 'chirp', 0.7], [5.8, 'blow', 0.9]]));
alone('pops-horns-passing', 9, once([[0.3, 'pop', 0.7, 0, 1], [1, 'pop', 1.2, 0, 0], [2.6, 'pop', 0.5, 0, 0], [4, 'horn', 0.9, -0.7, 420, 0.6], [4.2, 'horn', 0.6, 0.5, 350, 1.2], [5.5, 'whoosh', 0.8, 1, 30, 0.4], [6, 'whoosh', 0.6, -1, 12, 2.4], [6.3, 'whoosh', 1, 1, 60, 0.2], [6.4, 'whoosh', 0.5, -1, 0, 0]]));
const sweep = (k, most) => (t, now) => { t.values[k] = most * Math.max(0, Math.sin(now * 1.3)); };
alone('scraping', 6, sweep(4, 1)); alone('corner-squeal', 6, sweep(3, 1)); alone('drift', 6, sweep(9, 1.1)); alone('brake-skid', 6, sweep(10, 1)); alone('other-car-skids', 6, (t, now) => { sweep(14, 1)(t, now); t.values[15] = 0.5 + 0.5 * Math.sin(now); });
alone('nitro', 6, (t, now) => { t.values[12] = now % 2 > 0.7 ? 1 : 0; t.values[1] = 1; t.values[0] = 6000; }); alone('brake-to-stop', 6, (t, now) => { t.values[2] = Math.max(0, 25 - now * 5); t.values[11] = now < 5.5 ? 0.9 : 0; });
alone('broken-engine', 12, (t, now) => { t.values[13] = now / 11; t.values[0] = 2500 + 1500 * Math.sin(now); }); alone('revs', 12, (t, now) => { t.values[0] = 800 + 7400 * (now / 12); t.values[1] = 1; t.values[6] = Math.min(1, now / 6); t.values[7] = now > 11 ? 1 : 0; t.values[2] = now * 6; });

// ---- whole drives: the car, traffic and crashes of the game, heard through the game's own rules
const none = { steer: 0, throttle: 0, brake: 0, handbrake: 0, drift: 0, nitro: 0, analog: false };
let seed = 5;
for (const [name, id, seconds, mph, forgive] of [['drive-start', 'grip', 40, 0, 1], ['drive-weave', 'grip', 60, 80, 1], ['drive-drift-car', 'drift', 60, 70, 1], ['drive-police', 'cop', 60, 100, 0], ['drive-crashes', 'grip', 60, 130, 0]]) {
  seed++; if (!mine()) continue; useLanes(3, 3.4, 1.1);
  const road = new Road(seed), sim = await Sim.create(road, SPECS[id], { ...STOCK[id] }, seed + 3), { car, crash, traffic } = sim, feed = new Feed(), tape = new Tape(), rnd = new Rng(seed), keys = { ...none }, pt = { x: 0, z: 0, psi: 0, k: 0 }, log = [0];
  sim.forgive = forgive; crash.retune(); car.place(road, 100, 0, mph / MPH); traffic.setEnabled(true, car); tape.say('start', 0.8);
  let aim = 0, stuck = 0, lastHit = -9, pictures = 0;
  for (let f = 0; f < seconds * 60; f++) {
    const said = [], hear = (type, amount, pan = 0, tone = 0) => { if (amount > 0) { said.push({ type, amount, pan, tone, length: 0 }); tape.say(type, amount, pan, tone); } }, world = [];
    for (let n = 0; n < 2; n++) {
      const i = f * 2 + n;
      if (i % 90 === 0) aim = (Math.floor(rnd.next() * 3) - 1) * 3.4;
      if (i % 12 === 0) { keys.brake = rnd.next() < (keys.brake ? 0.7 : 0.03) ? 1 : 0; keys.handbrake = rnd.next() < 0.04 ? 1 : 0; keys.nitro = rnd.next() < (keys.nitro ? 0.9 : 0.05) ? 1 : 0; keys.lift = rnd.next() < (keys.lift ? 0.7 : 0.05); keys.drift = rnd.next() < (keys.drift ? 0.85 : 0.03) ? 1 : 0; }
      road.at(car.pose.s + car.speed * 0.5, pt); const e = car.pose.d + Math.sin(car.pose.yaw - pt.psi) * car.speed * 0.5 - aim;
      stuck = car.speed < 2 && f > 300 ? stuck + 1 : 0; if (stuck > 360 || (car.dead && stuck > 90)) { stuck = 0; sim.reset(20); }
      road.ensure(car.pose.s + 2400); sim.step({ ...keys, throttle: car.speed < 66 && !keys.lift ? 1 : 0, steer: Math.abs(e) < 0.6 ? 0 : -Math.sign(e) });
      for (let k = 0; k < traffic.passCount; k++) { const p = traffic.passes[k], close = Math.max(0, 1 - p.gap / 5), power = Math.min(1, p.closing / 45); tape.say('whoosh', (p.near ? 0.45 + 0.55 * power : 0.4 * power) * (0.3 + 0.7 * close), p.side, p.closing, p.gap); }
      for (let k = 0; k < traffic.honkCount; k++) { const h = traffic.honks[k]; tape.say('horn', h.loud, h.side, h.tone, h.length); }
      for (let k = 0; k < crash.impactCount; k++) { const h = crash.impacts[k]; if (h.slot === 0 && (i - lastHit > 7 || h.strength > 8)) { lastHit = i; tape.say('hit', Math.min(1, 0.15 + h.strength / 16), Math.sign(h.x) * 0.3); if (h.strength > 6) { tape.say('glass', 0.8, 0.2, k % 3); tape.say('part', 0.9, -0.2, (k % 5) / 5); } } }
      // what the feed looks at, in plain numbers
      const scrapes = [], sliding = []; for (let k = 0; k < crash.scrapeCount; k++) { const c = crash.scrapes[k]; scrapes.push(c.x, c.z, c.power); }
      for (let k = 0; k < traffic.live.length; k++) if (traffic.live[k]) {
        const q = (k + 1) * 4, c = crash;
        if (c.active[k + 1]) sliding.push(Math.min(1, Math.max(0, Math.max(c.slide[q], c.slide[q + 1], c.slide[q + 2], c.slide[q + 3]) - 3) / 12), c.x[k + 1], c.z[k + 1]);
        else { const ds = traffic.s[k] - car.pose.s, dd = traffic.d[k] - car.pose.d, sn = Math.sin(car.pose.yaw), cs = Math.cos(car.pose.yaw); if (Math.abs(ds) <= 90) sliding.push(traffic.skid[k] * Math.min(1, traffic.speed[k] / 12), car.pose.x + sn * ds + cs * dd, car.pose.z - cs * ds + sn * dd); }
      }
      world.push([car.pose.x, car.pose.z, car.pose.yaw, crash.active[0] ? crash.vy[0] : 0, scrapes.length / 3, ...scrapes, sliding.length / 3, ...sliding]);
      feed.world(sim, hear);
    }
    log.push(1 / 60, world.length, ...world.flat(), car.speed, car.beta, car.brake, car.throttle, car.rpm, car.spec.redline, car.load, car.scrape, car.boost, car.limiter, car.nitro, car.hurt, car.shifting, car.lever, car.dead ? 1 : 0, car.downshifts, car.upshifts, car.gear, ...car.wheelSlip, ...car.wheelLoad);
    feed.step(car, 0.7, 1 / 60, 1, tape.values, hear);
    log.push(...tape.values, said.length, ...said.flatMap(flat)); pictures++;
    tape.until((f + 1) / 60);
  }
  log[0] = pictures; writeFileSync(`${to}/${name}.feed`, new Float64Array(log)); tape.save(name);
}
