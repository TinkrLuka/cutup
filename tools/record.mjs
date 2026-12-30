// Drives the browser game's own car code through a list of tests and writes down every step:
// which keys were down, and what the car did. The native car replays the same keys and is compared.
// node tools/record.mjs <browser game folder> <output folder>
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const [from, to] = process.argv.slice(2).map((p) => resolve(p));
const { Car, STEP } = await import(`${from}/src/sim/car.ts`);
const { SPECS } = await import(`${from}/src/sim/params.ts`);
const { STOCK } = await import(`${from}/src/garage/stock.ts`);
const { Road } = await import(`${from}/src/sim/road.ts`);
const { Rng } = await import(`${from}/src/sim/rng.ts`);
mkdirSync(to, { recursive: true });
const MPH = 2.236936, CARS = ['grip', 'drift', 'cop', 'copdrift'];
const none = { steer: 0, throttle: 0, brake: 0, handbrake: 0, drift: 0, nitro: 0, analog: false };
const on = (t, a, b) => (t >= a && t < b ? 1 : 0);

// name, seconds, start speed (mph), what the driver does at time t, options
const TESTS = [
  ['launch', 45, 0, () => ({ throttle: 1 })],
  ['launch-nitro', 30, 0, (t) => ({ throttle: 1, nitro: on(t, 2, 40) })],
  ['brake-60', 6, 60, (t) => ({ brake: on(t, 0.5, 9) })],
  ['brake-150', 10, 150, (t) => ({ brake: on(t, 0.5, 12) })],
  ['coast', 15, 120, () => ({})],
  ['steer-40', 5, 40, (t) => ({ throttle: 0.3, steer: on(t, 1, 3) })],
  ['steer-80', 5, 80, (t) => ({ throttle: 0.4, steer: on(t, 1, 2) - on(t, 2.5, 3.5) })],
  ['steer-140', 5, 140, (t) => ({ throttle: 0.7, steer: on(t, 1, 1.5) - on(t, 1.5, 2) })],
  ['weave-110', 12, 110, (t) => ({ throttle: 0.8, steer: Math.sign(Math.sin(t * 4)) })],
  ['circle', 12, 45, () => ({ throttle: 0.6, steer: 1 }), { open: true }],
  ['handbrake-turn', 8, 55, (t) => ({ steer: on(t, 0.5, 3), handbrake: on(t, 1, 1.8), throttle: on(t, 2, 8) }), { open: true }],
  ['shift-drift', 12, 70, (t) => ({ steer: on(t, 0.5, 4) - on(t, 5, 8), drift: on(t, 1, 8), throttle: 1 }), { open: true }],
  ['power-slide', 10, 35, (t) => ({ steer: on(t, 0.5, 6), throttle: 1, brake: on(t, 0.6, 0.9) }), { open: true }],
  ['reverse', 10, 10, (t) => ({ brake: on(t, 0, 5), throttle: on(t, 5.5, 10), steer: on(t, 3, 4) })],
  ['stick', 15, 80, (t) => ({ analog: true, steer: 0.6 * Math.sin(t * 1.7), throttle: 0.5 + 0.5 * Math.sin(t * 0.9), brake: Math.max(0, Math.sin(t * 0.7) - 0.8) })],
  ['wall-rub', 10, 90, (t) => ({ throttle: 0.7, steer: on(t, 0.5, 4) })],
  ['wall-hit', 8, 60, (t) => ({ throttle: 1, steer: on(t, 0.2, 2.5) })],
  ['wall-too-hard', 8, 120, (t) => ({ throttle: 1, steer: 1, handbrake: on(t, 0.6, 1) }), { crash: true, forgive: 0 }],
  ['bends', 60, 100, null, { bends: 5 }],
  ['bends-flat-out', 60, 60, null, { bends: 9, flat: true }],
  ['damaged', 20, 70, (t) => ({ throttle: 0.9, steer: Math.sign(Math.sin(t * 1.3)) * on(t % 3, 1, 2), brake: on(t % 7, 6, 7) }), { hurt: 0.75, bust: [0.4, 0, 0.8, 2], pull: 0.4, torn: 0.5 }],
  ['random-keys', 120, 60, null, { bends: 3, random: 21 }],
  ['random-keys-open', 60, 60, null, { open: true, random: 5 }],
];
let total = 0;
for (const id of CARS) for (const [name, seconds, mph, drive, o = {}] of TESTS) {
  const road = o.open ? null : new Road(o.bends ?? 1, !o.bends), car = new Car(SPECS[id], { ...STOCK[id] });
  car.canCrash = !!o.crash; car.forgive = o.forgive ?? 1;
  car.place(road, 100, 0, mph / MPH);
  if (o.hurt) { car.hurt = o.hurt; car.bust.set(o.bust); car.pull = o.pull; car.torn = o.torn; }
  const n = Math.round(seconds / STEP), W = 34, rows = new Float64Array(n * W), rnd = new Rng(o.random ?? 1), keys = { ...none }, pt = { x: 0, z: 0, psi: 0, k: 0 };
  let crashed = 0;
  for (let i = 0; i < n; i++) {
    const t = i * STEP; let c;
    if (o.random) {
      if (i % 12 === 0) for (const [k, chance] of [['throttle', 0.12], ['brake', 0.05], ['handbrake', 0.03], ['drift', 0.05], ['nitro', 0.04]]) if (rnd.next() < (keys[k] ? 0.12 : chance) + (k === 'throttle' && !keys[k] ? 0.4 : 0)) keys[k] = keys[k] ? 0 : 1;
      if (i % 12 === 0 && rnd.next() < 0.25) keys.steer = Math.floor(rnd.next() * 3) - 1;
      c = { ...keys };
    } else if (o.bends) { // a simple driver with keys
      road.at(car.pose.s + car.speed * 0.5, pt); const e = car.pose.d + Math.sin(car.pose.yaw - pt.psi) * car.speed * 0.5;
      c = { ...none, throttle: o.flat || car.speed < 45 ? 1 : 0, steer: Math.abs(e) < 0.8 ? 0 : -Math.sign(e) };
    } else c = { ...none, ...drive(t) };
    road?.ensure(car.pose.s + 1500);
    car.step(c, road);
    const p = car.pose;
    rows.set([c.steer, c.throttle, c.brake, c.handbrake, c.drift, c.nitro, c.analog ? 1 : 0,
      p.x, p.z, p.yaw, p.pitch, p.roll, p.heave, p.steer, p.s, p.d, ...p.spin, car.speed, car.beta, car.yawRate, car.rpm, car.gear, car.boost, car.nitro, car.bottle, car.drift, car.hit, car.scrape, car.wallHits, car.wantsCrash ? 1 : 0, car.wheelSlip[2]], i * W);
    if (car.wantsCrash) { crashed = i + 1; break; } // from here the crash physics would take over
  }
  const used = crashed || n;
  const head = JSON.stringify({ car: id, name, mph, steps: used, wide: W, open: !!o.open, bends: o.bends ?? 0, crash: !!o.crash, forgive: o.forgive ?? 1, hurt: o.hurt ?? 0, bust: o.bust ?? [0, 0, 0, 0], pull: o.pull ?? 0, torn: o.torn ?? 0 });
  const flat = [CARS.indexOf(id), mph, used, W, o.open ? 1 : 0, o.bends ?? 0, o.crash ? 1 : 0, o.forgive ?? 1, o.hurt ?? 0, ...(o.bust ?? [0, 0, 0, 0]), o.pull ?? 0, o.torn ?? 0, 0];
  const all = new Float64Array(16 + used * W); all.set(flat); all.set(rows.subarray(0, used * W), 16);
  writeFileSync(`${to}/${id}-${name}.f64`, all); total += used;
  if (process.argv.includes('--say')) console.log(head);
}
console.log(`${CARS.length * TESTS.length} tests, ${total} steps, ${(total / 120 / 60).toFixed(0)} minutes of driving`);
