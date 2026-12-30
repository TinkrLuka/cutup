// Copies everything the garage and the money rules know out of the browser game, so nobody types a price by hand, and
// writes down what the browser's own code answers to a pile of questions, for game/screens/check/money.gd to compare.
// node tools/sound/shop.mjs            the data, game/screens/made/shop.json
// node tools/sound/shop.mjs <folder>   the data and the questions with answers
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url)), from = root + 'browser/src/', get = (f) => import(from + f);
const { PARTS, SLOTS } = await get('garage/parts.ts'), { LOOKS, LOOK_KINDS, FACTORY } = await get('garage/looks.ts'), { STOCK } = await get('garage/stock.ts'), { SPECS, DEFAULT_CAMERA } = await get('sim/params.ts'), { K } = await get('sim/knobs.ts'), { PAY, Earner } = await get('garage/earn.ts');
const { buildCar, measure } = await get('garage/build.ts'), { Bank } = await get('garage/bank.ts');
const TUNE = Object.keys(STOCK.grip), cars = {};
for (const [id, c] of Object.entries(SPECS)) { const spec = { ...c }; for (const k of TUNE) delete spec[k]; cars[id] = { spec, tune: STOCK[id] }; }
const { driveLoss, airDensity, rollingDrag, brakeForce } = K;
writeFileSync(root + 'game/screens/made/shop.json', JSON.stringify({ about: 'Written by tools/sound/shop.mjs from the browser game. Do not edit by hand.', slots: SLOTS, parts: PARTS, kinds: LOOK_KINDS, looks: LOOKS, factory: FACTORY, cars, k: { driveLoss, airDensity, rollingDrag, brakeForce }, pay: PAY, volume: DEFAULT_CAMERA.volume }, null, 1) + '\n');
console.log(`${PARTS.length} parts, ${LOOKS.length} looks, ${Object.keys(cars).length} cars`);
if (!process.argv[2]) process.exit(0);

const to = process.argv[2]; mkdirSync(to, { recursive: true });
const { Rng } = await get('sim/rng.ts'), rnd = new Rng(77), any = (l) => l[Math.floor(rnd.next() * l.length)], plain = (o) => ({ ...o.spec, ...o.tune });
// ---- the car with parts on, and the bars
const builds = [];
for (const id of Object.keys(cars)) for (const fitted of [{}, ...PARTS.map((p) => ({ [p.slot]: p.id })), ...Array.from({ length: 60 }, () => { const f = {}; for (const s of [...SLOTS].sort(() => rnd.next() - 0.5)) if (rnd.next() < 0.6) f[s.id] = any(PARTS.filter((p) => p.slot === s.id)).id; return f; }), { turbo: 'nonsense' }]) for (const preview of [false, true]) { const b = buildCar(SPECS[id], STOCK[id], fitted, preview); builds.push({ id, fitted: Object.entries(fitted), preview, car: plain(b), stats: measure(b) }); }
// ---- buying, putting on, taking off, saving: long random visits to the shop
const visits = [], ids = [...PARTS.map((p) => p.id), ...LOOKS.map((l) => l.id), 'nonsense'];
const state = (b) => ({ money: b.money, earned: b.earned, owned: [...b.owned], fitted: { ...b.fitted }, wearing: { ...b.wearing } });
for (let n = 0; n < 40; n++) {
  let file = null; const store = { getItem: () => file, setItem: (_, v) => { file = v; } }; let b = new Bank(store); const steps = [];
  for (let i = 0; i < 150; i++) {
    const what = any(['earn', 'earn', 'charge', 'buy', 'buy', 'fit', 'remove', 'wear', 'wear', 'save', 'reload']); let arg = null, out = null;
    if (what === 'earn') { arg = rnd.next() * 3000; b.earn(arg); } else if (what === 'charge') { arg = rnd.next() * 90 - 5; out = b.charge(arg); } else if (what === 'remove') { arg = any(SLOTS).id; b.remove(arg); }
    else if (what === 'save') b.save(); else if (what === 'reload') { b.save(); b = new Bank(store); } else { arg = any(ids); out = b[what](arg); }
    steps.push([what, arg, out, state(b)]);
  }
  visits.push(steps);
}
// ---- broken and cheated files
const files = ['{', '7', 'null', '[]', '""', '{"money":"x","owned":5}', '{"money":-50,"owned":["wide","gone"],"fitted":{"turbo":"turbo3","tires":"exhaust1","body":"wide"},"wearing":{"paint":"limo"}}', '{"money":12.5,"owned":["turbo1","blue",7,null],"fitted":{"turbo":"turbo1","engine":"turbo1"},"wearing":{"paint":"blue","tint":"dark"}}'].map((f) => [f, state(new Bank({ getItem: () => f, setItem() {} }))]);
// ---- whole drives through traffic, 120 steps a second
const { Road, useLanes } = await get('sim/road.ts'), { Sim } = await get('sim/sim.ts'), { STEP } = await get('sim/car.ts'), drives = [];
for (const [id, seconds, mph, part] of [['grip', 100, 80, 0], ['drift', 100, 80, 1], ['cop', 100, 110, 0]]) {
  useLanes(3, 3.4, 1.1); const road = new Road(21), sim = await Sim.create(road, SPECS[id], { ...STOCK[id] }, 9), { car, traffic, crash } = sim, bank = new Bank(null), e = new Earner(bank), rows = [], events = [], keys = { steer: 0, throttle: 1, brake: 0, handbrake: 0, drift: 0, nitro: 0, analog: false }, pt = { x: 0, z: 0, psi: 0, k: 0 }; let now = 0, aim = 0, stuck = 0;
  bank.earn(500); e.onEvent = (k, n) => events.push([now, k, n]); car.place(road, 100, 0, mph / 2.236936); traffic.setEnabled(true, car);
  for (; now < seconds * 120; now++) {
    if (now % 80 === 0) { aim = (Math.floor(rnd.next() * 3) - 1) * 3.4; keys.drift = rnd.next() < (part ? 0.6 : 0.15) ? 1 : 0; }
    road.at(car.pose.s + car.speed * 0.5, pt); const x = car.pose.d + Math.sin(car.pose.yaw - pt.psi) * car.speed * 0.5 - aim; stuck = car.speed < 2 ? stuck + 1 : 0; let paid = -1, cost = 0;
    if (stuck > 300 || (car.dead && stuck > 60)) { stuck = 0; paid = e.repair(car.hurt); cost = bank.charge(paid); e.reset(); sim.reset(20); }
    road.ensure(car.pose.s + 2400); sim.step({ ...keys, throttle: car.speed < 60 ? 1 : 0, steer: Math.abs(x) < 0.6 ? 0 : -Math.sign(x) });
    const passes = Array.from({ length: traffic.passCount }, (_, k) => { const p = traffic.passes[k]; return [p.side, p.gap, p.closing, p.near ? 1 : 0]; });
    e.step(car, traffic, sim.tumbling, sim.shock, STEP);
    rows.push([car.pose.s, car.speed, car.beta, car.u, car.steady, car.loose, car.hit, car.dead ? 1 : 0, sim.tumbling ? 1 : 0, sim.shock, crash.active[0] ? crash.vy[0] : 0, passes.length, paid, cost, car.hurt, bank.money, e.chain, e.left, e.drift, e.multiplier, ...passes.flat()]);
  }
  const all = new Float64Array(rows.reduce((n, r) => n + r.length, 0)); let at = 0; for (const r of rows) { all.set(r, at); at += r.length; } writeFileSync(`${to}/money-${id}.f64`, all); drives.push({ id, steps: rows.length, step: STEP, events, best: e.best }); console.log(id, rows.length, 'steps,', events.length, 'payments, ends with $' + bank.money.toFixed(2));
}
writeFileSync(to + '/money.json', JSON.stringify({ builds, visits, files, drives })); console.log(`${builds.length} cars, ${visits.length * 150} steps in the shop`);
