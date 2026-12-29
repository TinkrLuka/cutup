// How much money does driving make? A simple driver weaves through traffic. node tools/earn.ts [minutes] [parts, comma separated]
import { Bank } from '../src/garage/bank.ts';
import { buildCar } from '../src/garage/build.ts';
import { Earner, type Event } from '../src/garage/earn.ts';
import { partById } from '../src/garage/parts.ts';
import { STOCK } from '../src/garage/stock.ts';
import { STEP } from '../src/sim/car.ts';
import { SPECS } from '../src/sim/params.ts';
import { Road, laneCentre } from '../src/sim/road.ts';
import { Sim } from '../src/sim/sim.ts';

const pt = { x: 0, z: 0, psi: 0, k: 0 };
const minutes = Number(process.argv[2]) || 3;
const fitted = Object.fromEntries((process.argv[3] ?? '').split(',').filter(Boolean).map((id) => [partById.get(id)!.slot, id]));
for (const [name, limit, squeeze] of [['careful', 38, 0], ['good', 50, 0.6], ['brave', 62, 1]] as const) {
  const road = new Road(5), b = buildCar(SPECS.grip, STOCK.grip, fitted);
  const sim = await Sim.create(road, b.spec, b.tune, 3), { car, traffic } = sim;
  traffic.density = 0.9; car.place(road, 60, 0, 0); traffic.setEnabled(true, car);
  const bank = new Bank(null), earner = new Earner(bank), sums: Record<Event, [number, number]> = { near: [0, 0], overtake: [0, 0], drift: [0, 0], lost: [0, 0] };
  earner.onEvent = (k, n) => { sums[k][0]++; sums[k][1] += n; };
  const input = { steer: 0, throttle: 1, brake: 0, handbrake: 0, analog: true };
  let aim = 0, think = 0, metres = 0, fixed = 0, first = 0;
  for (let i = 0; i < (minutes * 60) / STEP; i++) {
    road.ensure(car.pose.s + 2400);
    if (--think <= 0) {
      think = 18;
      // the sideways spot with the longest free way ahead
      let best = -1e9;
      for (let d = laneCentre(0); d <= laneCentre(4) + 0.01; d += 0.55) {
        let free = 140;
        for (let n = 0; n < traffic.live.length; n++) if (traffic.live[n]) { const x = traffic.s[n] - car.pose.s - 3; if (x > -7 && x < free && Math.abs(traffic.d[n] - d) < traffic.halfWid[n] + 0.95 + 0.9 - 0.45 * squeeze) free = Math.max(0, x); }
        const v = free - Math.abs(d - car.pose.d) * 6 - Math.abs(d - aim) * 2;
        if (v > best) { best = v; aim = d; }
      }
      let gap = 200;
      for (let n = 0; n < traffic.live.length; n++) if (traffic.live[n]) { const x = traffic.s[n] - car.pose.s - 4.6; if (x > 0 && x < gap && Math.abs(traffic.d[n] - car.pose.d) < 2) { gap = x; const over = car.speed - traffic.speed[n]; input.brake = over > 2 && x < 6 + over * over / 16 ? 1 : 0; } }
      if (gap === 200) input.brake = 0;
      input.throttle = input.brake || car.speed > limit ? 0 : 1;
    }
    road.at(car.pose.s + car.speed * 0.5, pt);
    const off = Math.atan2(Math.sin(pt.psi - car.pose.yaw), Math.cos(pt.psi - car.pose.yaw));
    input.steer = Math.max(-1, Math.min(1, off * 5 + (aim - car.pose.d) * 0.22));
    const was = car.pose.s;
    sim.step(input); metres += Math.max(0, Math.min(2, car.pose.s - was));
    earner.step(car, traffic, sim.tumbling, sim.shock, STEP);
    if (!first && bank.money > 350) first = i * STEP;
    if (car.dead) { fixed += bank.charge(earner.repair(car.hurt)); earner.reset(); sim.reset(20); }
  }
  console.log(`${name}: $${Math.round(bank.earned / minutes)} a minute, ${Math.round((metres / minutes / 60) * 2.237)} mph average, $350 after ${first ? (first / 60).toFixed(1) + ' min' : 'never'}, repairs $${fixed}; ` + Object.entries(sums).map(([k, [n, m]]) => `${k} ${n} ($${m})`).join(', ') + `, best chain ${earner.best}`);
}
