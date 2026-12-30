// Plays whole scenes of the browser game (car, crashes, traffic, road rage) without a picture and writes down
// the keys and what happened, so that the native game can replay them and be compared.
// node tools/record-sim.mjs <browser game folder> <output folder>
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const [from, to] = process.argv.slice(2).map((p) => resolve(p));
const { STEP } = await import(`${from}/src/sim/car.ts`);
const { SPECS } = await import(`${from}/src/sim/params.ts`);
const { STOCK } = await import(`${from}/src/garage/stock.ts`);
const { Road, useLanes } = await import(`${from}/src/sim/road.ts`);
const { Rng } = await import(`${from}/src/sim/rng.ts`);
const { Sim } = await import(`${from}/src/sim/sim.ts`);
mkdirSync(to, { recursive: true });
const MPH = 2.236936, CARS = ['grip', 'drift', 'cop', 'copdrift'], none = { steer: 0, throttle: 0, brake: 0, handbrake: 0, drift: 0, nitro: 0, analog: false };
const MANY = Number(process.argv[4] ?? 5);
const on = (t, a, b) => (t >= a && t < b ? 1 : 0);
// name, car, seconds, mph, forgive, traffic, lanes, driver
const TESTS = [
  ['wall-120', 0, 12, 120, 1, 0, 3, (t) => ({ steer: on(t, 0.2, 2), throttle: 1 })],
  ['wall-170-raw', 0, 12, 170, 0, 0, 3, (t) => ({ steer: on(t, 0.2, 2), handbrake: on(t, 0.4, 0.9) })],
  ['wall-90-spin', 1, 12, 90, 0, 0, 5, (t) => ({ steer: -on(t, 0.2, 2), handbrake: on(t, 0.4, 1.4) })],
];
for (const lanes of [3, 5]) for (const f of [0, 1]) for (let n = 0; n < MANY; n++) TESTS.push([`traffic-${lanes}lanes-forgive${f}-${n}`, n % 4, 45, 60 + (n % 5) * 20, f, 1, lanes, n % 5 < 3 ? 'weave' : 'keys']);
TESTS.push(['siren', 2, 60, 90, 1, 2, 3, 'weave']);
let total = 0;
for (const [name, id, seconds, mph, forgive, traffic, lanes, drive] of TESTS) {
  if (lanes === 3) useLanes(3, 3.4, 1.1); else useLanes(5, 4.4, 2.6);
  const seed = 1 + total % 97, road = new Road(seed), sim = await Sim.create(road, SPECS[CARS[id]], { ...STOCK[CARS[id]] }, seed + 3), { car, crash, traffic: tr } = sim;
  sim.forgive = forgive; crash.retune?.(); car.place(road, 100, 0, mph / MPH);
  if (traffic) { tr.setEnabled(true, car); tr.siren = traffic === 2; }
  const n = Math.round(seconds / STEP), W = 40, rows = new Float64Array(n * W), rnd = new Rng(seed + 9), keys = { ...none }, pt = { x: 0, z: 0, psi: 0, k: 0 }; let aim = 0, stuck = 0;
  for (let i = 0; i < n; i++) {
    const t = i * STEP; let c, again = 0;
    if (typeof drive === 'function') c = { ...none, ...drive(t) };
    else {
      if (i % 90 === 0) aim = (Math.floor(rnd.next() * lanes) - (lanes - 1) / 2) * (lanes === 3 ? 3.4 : 4.4);
      if (i % 12 === 0 && drive === 'keys') { keys.brake = rnd.next() < 0.06 ? 1 : 0; keys.handbrake = rnd.next() < 0.03 ? 1 : 0; keys.nitro = rnd.next() < 0.2 ? 1 : 0; }
      road.at(car.pose.s + car.speed * 0.5, pt); const e = car.pose.d + Math.sin(car.pose.yaw - pt.psi) * car.speed * 0.5 - aim;
      c = { ...keys, throttle: car.speed < 62 ? 1 : 0, steer: Math.abs(e) < 0.6 ? 0 : -Math.sign(e) };
      stuck = car.speed < 2 ? stuck + 1 : 0; if (stuck > 360 || (car.dead && stuck > 60)) { stuck = 0; again = 1; sim.reset(20); }
    }
    road.ensure(car.pose.s + 2400);
    sim.step(c);
    const p = car.pose; let ss = 0, sd = 0, sv = 0, sh = 0, sr = 0, live = 0, wr = 0; for (let j = 0; j < 130; j++) if (tr.live[j]) { live++; ss += tr.s[j] - p.s; sd += tr.d[j]; sv += tr.speed[j]; sh += tr.hurt[j]; sr += tr.rage[j]; wr += tr.wreck[j]; }
    rows.set([c.steer, c.throttle, c.brake, c.handbrake, c.drift, c.nitro, again, 0,
      p.x, p.z, p.yaw, p.s, p.d, car.speed, car.hurt, crash.active[0], crash.y[0], crash.upright[0], crash.tumble[0], crash.count, crash.impactCount, crash.rubCount ?? 0, sim.shock,
      live, ss, sd, sv, sh, sr, wr, tr.nearMisses, tr.crashes, tr.passCount, tr.honkCount, tr.angry, car.dead ? 1 : 0], i * W);
  }
  const all = new Float64Array(16 + n * W); all.set([id, mph, n, W, seed, forgive, traffic, lanes, drive === 'keys' ? 1 : 0]); all.set(rows, 16);
  writeFileSync(`${to}/${name}.f64`, all); total += n;
}
console.log(`${TESTS.length} scenes, ${total} steps, ${(total / 7200).toFixed(0)} minutes`);
