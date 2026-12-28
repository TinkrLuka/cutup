// Crash lab: straight and offset hits, with the numbers that show whether they make sense.
// node tools/crashlab.ts
import { Sim } from '../src/sim/sim.ts';
import { Road } from '../src/sim/road.ts';
import { DEFAULT_TUNE, SPECS } from '../src/sim/params.ts';
import { MAX_TRAFFIC } from '../src/sim/traffic.ts';

const MPH = 2.237, DEG = 57.3;
export interface Lab { turned: number; endYaw: number; npcTurned: number; gain: number; momentum: number; up: number; high: number; mph: number; npcMph: number; hurt: number; time: number; pitch: number }

export async function lab(mph: number, offset: number, angle: number, npc: { v: number; kind?: number } | null, throttle = 0, seconds = 5): Promise<Lab> {
  const road = new Road(1, true);
  const sim = await Sim.create(road, SPECS.grip, { ...DEFAULT_TUNE.grip });
  const { car, traffic: t, crash } = sim;
  t.density = 0; t.setEnabled(true, car); t.live.fill(0);
  const v = mph / MPH;
  const d = npc ? offset : 6;
  car.place(road, 200, d, v);
  car.pose.yaw = angle; car.vx = Math.sin(angle) * v; car.vz = -Math.cos(angle) * v;
  if (npc) {
    const truck = npc.kind === 1;
    t.live[0] = 1; t.kind[0] = npc.kind ?? 0; t.s[0] = t.ps[0] = 200 + (truck ? 11 : 8); t.d[0] = t.pd[0] = 0; t.lane[0] = t.goal[0] = 2;
    t.speed[0] = t.cruise[0] = npc.v / MPH || 0.01; t.halfLen[0] = truck ? 4.6 : 2.3; t.halfWid[0] = truck ? 1.22 : 0.92; t.height[0] = truck ? 3.4 : 1.5; t.timer0();
  }
  const m1 = car.tune.mass, m2 = npc ? t.massOf(0) : 0;
  const energy = (): number => 0.5 * m1 * car.speed ** 2 + 0.5 * m2 * (crash.active[1] ? crash.vx[1] ** 2 + crash.vz[1] ** 2 : t.speed[0] ** 2);
  const push = (): number => m1 * -car.vz + m2 * (crash.active[1] ? -crash.vz[1] : t.speed[0]);
  const r: Lab = { turned: 0, endYaw: 0, npcTurned: 0, gain: 0, momentum: 0, up: 1, high: 0, mph: 0, npcMph: 0, hurt: 0, time: 0, pitch: 0 };
  let e0 = energy(), p0 = push(), hitAt = -1, before = 0;
  const input = { steer: 0, throttle, brake: 0, handbrake: 0, analog: false };
  for (let i = 0; i < 120 * seconds; i++) {
    const e = energy(), p = push();
    before = e;
    sim.step(input);
    for (let k = 1; k < MAX_TRAFFIC; k++) if (t.live[k]) { t.live[k] = 0; crash.release(k + 1); }
    if (hitAt < 0 && crash.impactCount) { hitAt = i; e0 = e; p0 = p; }
    if (hitAt >= 0) {
      r.gain = Math.max(r.gain, energy() / e0 - 1);
      if (i === hitAt + 6) r.momentum = push() / p0;
      r.turned = Math.max(r.turned, Math.abs(car.pose.yaw - angle) * DEG);
      if (npc) r.npcTurned = Math.max(r.npcTurned, Math.abs(crash.active[1] ? crash.yaw(1) : t.yaw[0]) * DEG);
    }
    if (sim.tumbling) { r.up = Math.min(r.up, crash.upright[0]); r.high = Math.max(r.high, crash.y[0]); r.time += 1 / 120; }
  }
  void before;
  r.endYaw = car.pose.yaw * DEG; r.mph = car.speed * MPH; r.npcMph = t.speed[0] * MPH; r.hurt = car.hurt;
  return r;
}

if (process.argv[1]?.endsWith('crashlab.ts')) {
  const show = (n: string, r: Lab): void => console.log(`${n.padEnd(34)} turned ${r.turned.toFixed(0).padStart(4)}  end ${r.endYaw.toFixed(0).padStart(5)}  other ${r.npcTurned.toFixed(0).padStart(4)}  energy +${(r.gain * 100).toFixed(1)}%  momentum ${r.momentum.toFixed(2)}  upright ${r.up.toFixed(2)}  high ${r.high.toFixed(2)}  after ${r.mph.toFixed(0)}/${r.npcMph.toFixed(0)} mph  hurt ${r.hurt.toFixed(2)}`);
  for (const mph of [70, 85, 110, 140]) for (const off of [0, 0.3, 0.9, 1.5]) show(`rear-end ${mph} into 55, off ${off}`, await lab(mph, off, 0, { v: 55 }));
  for (const mph of [40, 90]) for (const off of [0, 0.6]) show(`${mph} into stopped car, off ${off}`, await lab(mph, off, 0, { v: 0 }));
  for (const mph of [80, 120]) for (const off of [0, 0.6]) show(`truck ${mph} into 50, off ${off}`, await lab(mph, off, 0, { v: 50, kind: 1 }));
  for (const a of [5, 12, 25, 45, 80]) show(`wall 90 mph at ${a} deg`, await lab(90, 0, a / DEG, null));
  show('gas held, 100 into 55, off 0.3', await lab(100, 0.3, 0, { v: 55 }, 1));
}
