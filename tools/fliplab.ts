// How often cars roll, how far, and whether yours lands back on its wheels.
// node tools/fliplab.ts
import { Sim } from '../src/sim/sim.ts';
import { lab } from './crashlab.ts';

export interface Flip { mine: number; other: number; up: number; high: number; dead: boolean; energy: number; tumbling: boolean; speed: number }
let now: Flip = { mine: 0, other: 0, up: 1, high: 0, dead: false, energy: 0, tumbling: false, speed: 0 };
const step = Sim.prototype.step;
Sim.prototype.step = function (input): void {
  step.call(this, input);
  const c = this.crash;
  if (c.active[0]) { now.mine = Math.max(now.mine, c.rolled[0]); now.up = c.upright[0]; now.high = Math.max(now.high, c.y[0]); } else now.up = 1;
  if (c.active[1]) now.other = Math.max(now.other, c.rolled[1]);
  now.dead = this.car.dead; now.tumbling = this.tumbling; now.speed = this.car.speed;
};
export async function flip(o: Parameters<typeof lab>[0]): Promise<Flip> {
  now = { mine: 0, other: 0, up: 1, high: 0, dead: false, energy: 0, tumbling: false, speed: 0 };
  await lab({ forgive: 1, seconds: 8, ...o });
  return now;
}

if (process.argv[1]?.endsWith('fliplab.ts')) {
  const group = async (name: string, cases: Parameters<typeof lab>[0][]): Promise<void> => {
    let mine = 0, many = 0, other = 0, otherMany = 0, most = 0, mostO = 0, roof = 0, high = 0, back = 0;
    for (const o of cases) {
      const r = await flip(o);
      if (r.mine > 0.7) mine++; if (r.mine > 1.6) many++;
      if (r.other > 0.7) other++; if (r.other > 1.6) otherMany++;
      most = Math.max(most, r.mine); mostO = Math.max(mostO, r.other); high = Math.max(high, r.high);
      if (r.up < 0.5) roof++; if (r.mine > 0.4 && !r.tumbling) back++;
    }
    const n = cases.length;
    console.log(`${name}: ${n} | you flip ${mine}, more than once ${many}, most ${most.toFixed(1)} turns, high ${high.toFixed(1)} m, end on roof ${roof}, drove off after ${back} | others flip ${other}, more than once ${otherMany}, most ${mostO.toFixed(1)}`);
  };
  for (const mph of [70, 90, 110, 140, 170]) {
    const cases = [];
    for (const offset of [-1.4, -0.8, 0, 0.8, 1.4]) for (const angle of [-8, 0, 8]) cases.push({ mph, offset, angle, npc: { mph: 55 } });
    await group(`${mph} into 55 car`, cases);
  }
  await group('140 into 55 truck', [-1.8, -1, 0, 1, 1.8].flatMap((offset) => [-6, 6].map((angle) => ({ mph: 140, offset, angle, npc: { mph: 55, truck: true } }))));
  await group('into parked car', [70, 100, 140].flatMap((mph) => [-1.3, 0, 1.3].map((offset) => ({ mph, offset, npc: { mph: 0 } }))));
  for (const mph of [60, 100, 140, 170]) await group(`wall at ${mph}`, [8, 15, 25, 35, 50, 75].map((angle) => ({ mph, angle })));
}
