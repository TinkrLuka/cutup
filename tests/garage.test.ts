import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Bank } from '../src/garage/bank.ts';
import { buildCar, measure, type Fitted } from '../src/garage/build.ts';
import { Earner, PAY, type Event } from '../src/garage/earn.ts';
import { LOOKS } from '../src/garage/looks.ts';
import { PARTS, SLOTS, partsIn } from '../src/garage/parts.ts';
import { STOCK } from '../src/garage/stock.ts';
import { BACKUP, Settings } from '../src/settings.ts';
import { Car, STEP } from '../src/sim/car.ts';
import { K } from '../src/sim/knobs.ts';
import { SPECS, type PresetId } from '../src/sim/params.ts';
import { Road } from '../src/sim/road.ts';
import { Sim } from '../src/sim/sim.ts';
import type { Traffic } from '../src/sim/traffic.ts';
import { MPH, idle, presets, run } from './helpers.ts';

const memory = (): Storage => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } } as unknown as Storage; };
const real = PARTS.filter((p) => !p.later);
const make = (id: PresetId, fitted: Fitted): Car => { const b = buildCar(SPECS[id], STOCK[id], fitted); return new Car(b.spec, b.tune); };
const time = (car: Car, from: number, to: number): number => { car.place(null, 0, 0, from / MPH); return run(car, null, 60, { ...idle(), throttle: to > from ? 1 : 0, brake: to < from ? 1 : 0 }, () => (to > from ? car.speed * MPH >= to : car.speed * MPH <= to + 1)); };

test('stock is the real car: 1270 kg, 276 hp, about 5.5 s to 60 mph', (t) => {
  for (const id of presets) {
    const b = buildCar(SPECS[id], STOCK[id], {}), s = time(make(id, {}), 0, 60);
    t.diagnostic(`${id}: 0 to 60 mph in ${s.toFixed(2)} s, top speed about ${measure(b).top.toFixed(0)} mph`);
    assert.equal(b.tune.mass, 1270); assert.equal(b.tune.power, 276);
    assert.ok(s > 5 && s < 5.8);
  }
});

test('parts: every one has a sensible weight, price and place', () => {
  assert.equal(new Set([...PARTS, ...LOOKS].map((p) => p.id)).size, PARTS.length + LOOKS.length);
  for (const p of PARTS) { assert.ok(p.kg >= -140 && p.kg <= 25, `${p.id} ${p.kg} kg`); assert.ok(p.price >= 300 && SLOTS.some((s) => s.id === p.slot)); }
  for (const s of SLOTS) { const l = partsIn(s.id); assert.ok(l.length); if (s.id !== 'body') for (let i = 1; i < l.length; i++) assert.ok(l[i].price > l[i - 1].price); }
});

test('stacking: any order gives the same car, taking all off gives exactly the stock car, the base is never touched', () => {
  const before = JSON.stringify([SPECS, STOCK]);
  const ids: Fitted = {};
  for (const p of real) ids[p.slot] = p.id;
  const back = Object.fromEntries(Object.entries(ids).reverse());
  const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a));
  for (const id of presets) {
    const a = buildCar(SPECS[id], STOCK[id], ids), b = buildCar(SPECS[id], STOCK[id], back);
    for (const k of ['tune', 'spec'] as const) for (const [key, v] of Object.entries(a[k])) if (typeof v === 'number') assert.ok(near(v, (b[k] as unknown as Record<string, number>)[key]), key);
    assert.deepEqual(buildCar(SPECS[id], STOCK[id], {}), { spec: SPECS[id], tune: STOCK[id] });
    assert.equal(a.tune.mass, 1270 + Object.values(ids).reduce((n, p) => n + PARTS.find((x) => x.id === p)!.kg, 0));
    assert.ok(a.tune.mass > 1050 && a.tune.power < 620);
  }
  assert.equal(JSON.stringify([SPECS, STOCK]), before);
  assert.deepEqual(buildCar(SPECS.grip, STOCK.grip, { body: 'wide', turbo: 'nonsense' }), { spec: SPECS.grip, tune: STOCK.grip }, 'parts that cannot be bought do nothing');
});

// Every part on the stock car and on a car that already has everything else: never slower, never longer to stop.
for (const id of presets) test(`no part makes the ${id} car worse to drive, and each step in a slot helps`, (t) => {
  const full: Fitted = {};
  for (const p of real) full[p.slot] = p.id;
  const lap = (f: Fitted): number[] => { const c = make(id, f); return [time(c, 0, 60), time(c, 60, 130), time(c, 100, 0)]; };
  const stock = lap({}), top = lap(full);
  t.diagnostic(`0-60, 60-130, 100-0 in seconds. Stock ${stock.map((x) => x.toFixed(1)).join(', ')}, everything ${top.map((x) => x.toFixed(1)).join(', ')}`);
  assert.ok(top[0] < stock[0] * 0.75 && top[1] < stock[1] * 0.45 && top[2] < stock[2] * 0.8, 'the finished car is a different car');
  for (const p of real) {
    const on = lap({ [p.slot]: p.id }), without = { ...full }; delete without[p.slot];
    const off = lap(without), last = lap({ ...without, [p.slot]: p.id });
    // a few added kilos may cost up to 2 percent somewhere, as long as something else gets better
    for (let i = 0; i < 3; i++) { assert.ok(on[i] <= stock[i] * 1.02, `${p.id} on stock, ${i}: ${on[i]} against ${stock[i]}`); assert.ok(last[i] <= off[i] * 1.05, `${p.id} on full, ${i}: ${last[i]} against ${off[i]}`); }
    const a = measure(buildCar(SPECS[id], STOCK[id], {})), b = measure(buildCar(SPECS[id], STOCK[id], { [p.slot]: p.id }));
    const steer = p.times?.['tune.steerSpeed'] ?? 1, turn = p.times?.['car.cgHeight'] ?? 1;
    assert.ok(b.power > a.power + 5 || b.top > a.top * 1.01 || b.grip > a.grip * 1.005 || b.stop < a.stop * 0.96 || b.weight < a.weight - 5 || b.drift > a.drift + 0.3 || b.sixty < a.sixty - 0.04 || steer > 1 || turn < 1 || (p.times?.['car.bottleTime'] ?? 1) > 1, `${p.id} does something you can notice`);
  }
});

test('the bars tell the truth: close to what the car really does', (t) => {
  for (const id of presets) for (const f of [{}, { turbo: 'turbo2', tires: 'tires2', brakes: 'brakes2', weight: 'weight2' }, { turbo: 'turbo3', engine: 'engine3', tires: 'tires3', brakes: 'brakes3', weight: 'weight3', suspension: 'susp3', aero: 'aero2' }] as Fitted[]) {
    const m = measure(buildCar(SPECS[id], STOCK[id], f)), car = make(id, f);
    car.place(null, 0, 0, 100 / MPH); run(car, null, 9, { ...idle(), brake: 1 }, () => car.speed < 0.5); const stop = Math.abs(car.pose.z);
    car.place(null, 0, 0, (m.top - 12) / MPH); run(car, null, 40, { ...idle(), throttle: 1 }, () => {}); const top = car.speed * MPH;
    t.diagnostic(`${id}: stops in ${stop.toFixed(0)} m (bar ${m.stop.toFixed(0)}), top ${top.toFixed(0)} mph (bar ${m.top.toFixed(0)})`);
    assert.ok(Math.abs(stop / m.stop - 1) < 0.12 && Math.abs(top / m.top - 1) < 0.04);
  }
});

test('Shift drift still holds an angle with stock power and with everything on', () => {
  const full: Fitted = {}; for (const p of real) full[p.slot] = p.id;
  for (const id of presets) for (const f of [{}, full]) for (const mph of [50, 90]) {
    const car = make(id, f), i = { ...idle(), throttle: 1, drift: 1, steer: 1 }; car.place(null, 0, 0, mph / MPH); let low = 9;
    run(car, null, 4, i, (s) => { if (s > 1.6) low = Math.min(low, Math.abs(car.beta)); });
    assert.ok(low > 0.22, `${id} ${mph} mph: ${low}`); assert.equal(car.faults, 0);
  }
});

test('holding the steer key turns every build: stock, only power, heaviest, everything', () => {
  const full: Fitted = {}; for (const p of real) full[p.slot] = p.id;
  const power: Fitted = { turbo: 'turbo3', engine: 'engine3', intake: 'intake2', exhaust: 'exhaust2' }, heavy: Fitted = { brakes: 'brakes2', tires: 'tires3', aero: 'aero2', drift: 'drift2', turbo: 'turbo2' };
  for (const id of presets) for (const [name, f] of Object.entries({ stock: {}, power, heavy, full })) for (const mph of [50, 100, 150]) for (const [throttle, brake] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const car = make(id, f), i = { ...idle(), throttle, brake }; car.place(null, 0, 0, mph / MPH); run(car, null, 0.2, i, () => {}); i.steer = 1; const x = car.pose.x; run(car, null, 1, i, () => {});
    assert.ok(car.pose.x - x > 3 && car.faults === 0, `${id} ${name} ${mph} mph, gas ${throttle}, brake ${brake}: ${(car.pose.x - x).toFixed(1)} m`);
  }
});

test('buying: costs money once, fits at once, comes off and goes back on for free', () => {
  const b = new Bank(null);
  assert.equal(b.buy('turbo1'), 'money'); assert.equal(b.owned.size, 0);
  b.earn(2000);
  assert.equal(b.buy('turbo1'), 'ok'); assert.equal(b.money, 800); assert.equal(b.fitted.turbo, 'turbo1');
  assert.equal(b.buy('turbo1'), 'no'); assert.equal(b.money, 800);
  b.remove('turbo'); assert.equal(b.fitted.turbo, undefined); assert.ok(b.owned.has('turbo1'));
  assert.equal(b.fit('turbo1'), 'ok'); assert.equal(b.money, 800);
  assert.equal(b.fit('turbo3'), 'no', 'not yours'); b.earn(99999); assert.equal(b.buy('wide'), 'no', 'coming later');
  b.buy('turbo2'); assert.equal(b.fitted.turbo, 'turbo2', 'one part per place'); assert.ok(b.owned.has('turbo1'));
  const was = b.money; assert.equal(b.wear('blue'), 'ok'); assert.equal(b.money, was - 400); assert.equal(b.wear('orange'), 'ok'); assert.equal(b.wear('blue'), 'ok'); assert.equal(b.money, was - 400);
});

test('saving: everything is there next time, and a broken or cheated file does no harm', () => {
  const store = memory(), a = new Bank(store);
  a.earn(5000); a.buy('exhaust1'); a.buy('tires1'); a.remove('tires'); a.wear('blue'); a.earn(12.5); a.save();
  const b = new Bank(store);
  assert.deepEqual([b.money, [...b.owned], b.fitted, b.wearing.paint], [a.money, [...a.owned], { exhaust: 'exhaust1' }, 'blue']);
  for (const bad of ['{', '7', 'null', '{"money":"x","owned":5}', '{"money":-50,"owned":["wide","gone"],"fitted":{"turbo":"turbo3","tires":"exhaust1","body":"wide"},"wearing":{"paint":"limo"}}']) {
    store.setItem('cutup.garage.v1', bad); const c = new Bank(store);
    assert.equal(c.money, 0); assert.deepEqual(c.fitted, {}); assert.equal(c.owned.size, 0); assert.equal(c.wearing.paint, 'orange');
  }
});

const pretend = { passCount: 0, passes: [{ side: 1, gap: 0.3, closing: 20, near: true }] };
const drive = (e: Earner, car: { [k: string]: unknown; pose: { s: number }; speed: number }, seconds: number, o: { shock?: number } = {}): void => {
  for (let i = 0; i < seconds / STEP; i++) { car.pose.s += car.speed * STEP; e.step(car as unknown as Car, pretend as unknown as Traffic, false, i === 0 ? o.shock ?? 0 : 0, STEP); pretend.passCount = 0; }
};
const fake = (speed: number): Parameters<typeof drive>[1] => ({ pose: { s: 0 }, speed, u: speed, beta: 0, hit: 0, steady: 0, loose: 0, dead: false });

test('earning: speed, near misses in a row, drifts; crashes end the combo; repairs stay small', () => {
  const b = new Bank(null), e = new Earner(b), seen: Event[] = [], paid: number[] = [];
  e.onEvent = (k, n) => { seen.push(k); paid.push(n); };
  drive(e, fake(15), 10); assert.equal(b.money, 0, 'slow driving pays nothing');
  const car = fake(45); drive(e, car, 10); const cruise = b.money; assert.ok(cruise > 3 && cruise < 15);
  for (let i = 0; i < 4; i++) { pretend.passCount = 1; drive(e, car, 1); }
  assert.deepEqual(seen, ['near', 'near', 'near', 'near']); assert.ok(paid[3] > paid[0] * 1.5, 'a combo pays more'); assert.equal(e.chain, 4);
  drive(e, car, PAY.wait + 0.5); assert.equal(e.chain, 0, 'it runs out');
  car.beta = 0.5; drive(e, car, 2); car.beta = 0; drive(e, car, 1); assert.equal(seen.at(-1), 'drift'); assert.ok(paid.at(-1)! > 10);
  car.beta = 0.5; drive(e, car, 0.3); car.beta = 0; drive(e, car, 1); assert.equal(seen.length, 5, 'a twitch is not a drift');
  const had = b.money; drive(e, car, 1, { shock: 8 }); assert.equal(seen.at(-1), 'lost'); assert.equal(e.chain, 0); assert.equal(b.money, had, 'no pay right after a crash');
  drive(e, car, 2); const jump = b.money; car.pose.s += 500; drive(e, car, STEP); car.pose.s -= 900; drive(e, car, STEP); assert.ok(b.money - jump < 0.1, 'being moved pays nothing');
  assert.equal(e.repair(0), 0); assert.ok(e.repair(1) <= b.money * PAY.share + 1); b.earn(1e5); assert.equal(e.repair(1), PAY.repair); assert.equal(e.repair(5), PAY.repair);
  assert.equal(new Bank(null).charge(50), 0, 'never below zero');
});

test('driving through traffic pays, without costing time', async (t) => {
  const road = new Road(5), b = buildCar(SPECS.grip, STOCK.grip, {}), sim = await Sim.create(road, b.spec, b.tune, 3), { car, traffic } = sim;
  car.place(road, 60, 0, 30); traffic.setEnabled(true, car);
  const bank = new Bank(null), e = new Earner(bank), i = { ...idle(), throttle: 1 }; let ms = 0, n = 0;
  for (; n < 120 * 40; n++) { road.ensure(car.pose.s + 2400); i.throttle = car.speed < 50 ? 1 : 0; sim.step(i); const at = performance.now(); e.step(car, traffic, sim.tumbling, sim.shock, STEP); ms += performance.now() - at; if (car.dead) sim.reset(30); }
  t.diagnostic(`$${bank.money.toFixed(0)} in 40 s, ${((ms / n) * 1000).toFixed(2)} microseconds a step`);
  assert.ok(bank.money > 10); assert.ok(ms / n < 0.02);
});

test('old slider changes: kept in a backup, the car starts clean, road and camera choices stay', () => {
  const g = globalThis as { localStorage?: Storage }, had = Object.getOwnPropertyDescriptor(g, 'localStorage'), store = memory();
  Object.defineProperty(g, 'localStorage', { value: store, configurable: true, writable: true });
  try {
    const old = '{"grip/tune.mass":2700,"grip/car.gears.0":5,"gravity":3,"density":0.5,"camera.volume":0.2}';
    store.setItem('cutup.settings.v2', old);
    const s = new Settings();
    assert.equal(s.tunes.grip.mass, 1270); assert.equal(K.gravity, 9.81); assert.equal(s.density, 0.5); assert.equal(s.camera.volume, 0.2);
    assert.equal(JSON.parse(store.getItem(BACKUP)!)['cutup.settings.v2'], old); assert.equal(store.getItem('cutup.settings.v2'), null);
    // the developer page keeps its own changes, and they never reach the game
    const dev = new Settings(true); dev.tunes.grip.mass = 2000; dev.save(); dev.reset('grip'); dev.tunes.grip.mass = 2000; dev.save();
    assert.equal(new Settings(true).tunes.grip.mass, 2000); const game = new Settings(); assert.equal(game.tunes.grip.mass, 1270); game.density = 0.7; game.save(); assert.equal(new Settings(true).tunes.grip.mass, 2000);
    const back = new Settings(true); assert.ok(back.loadBackup()); assert.equal(back.tunes.grip.mass, 2700); back.reset('all');
  } finally { if (had) Object.defineProperty(g, 'localStorage', had); else delete g.localStorage; }
});
