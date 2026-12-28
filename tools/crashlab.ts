// Crash lab: straight and offset hits, with the numbers that show whether they make sense.
// node tools/crashlab.ts [grip|drift] [forgive 0..1]
import { Sim } from '../src/sim/sim.ts';
import { Road } from '../src/sim/road.ts';
import { DEFAULT_TUNE, SPECS, type PresetId } from '../src/sim/params.ts';

const MPH = 2.237, DEG = 57.3;
export interface Lab {
  /** most the car turned, degrees, and the same for the other car */
  turned: number; npcTurned: number;
  /** most energy ever rose above its pre-hit value, share; engine off */
  gain: number;
  /** forward momentum just after the hit / just before */
  momentum: number;
  up: number; high: number; mph: number; npcMph: number; hurt: number; npcHurt: number;
  /** speed change of my car during the hit, m/s, straight from its velocity */
  dv: number;
  /** same thing as reported by the damage system */
  told: number;
  /** speed of separation / speed of approach along the road */
  bounce: number;
  /** seconds until I had control again, -1 = never */
  control: number;
  dead: boolean;
}
export interface Setup {
  mph: number; preset?: PresetId; offset?: number; angle?: number;
  npc?: { mph: number; truck?: boolean; ahead?: number; yaw?: number; lateral?: number } | null;
  throttle?: number; steer?: number; brake?: number; seconds?: number;
  /** 0 = raw physics (default here), 1 = what the game uses */
  forgive?: number;
}

const FORGIVE = process.argv[1]?.endsWith('crashlab.ts') ? Number(process.argv[3] ?? 0) : 0;
let cached: Sim | null = null;
const road = new Road(1, true);

/** Run one crash on an empty straight road and report what happened. */
export async function lab(o: Setup): Promise<Lab> {
  const sim = (cached ??= await Sim.create(road, SPECS.grip, { ...DEFAULT_TUNE.grip }));
  const { car, traffic: t, crash } = sim;
  const id = o.preset ?? 'grip', angle = (o.angle ?? 0) / DEG;
  for (let i = 0; i < crash.slots; i++) crash.release(i);
  t.density = 0;
  t.setEnabled(true, car);
  t.live.fill(0);
  car.pose.s = 200;
  sim.reset(0);
  sim.forgive = o.forgive ?? FORGIVE;
  car.setSpec(SPECS[id], { ...DEFAULT_TUNE[id] });
  const v = o.mph / MPH, npc = o.npc ?? null;
  car.place(road, 200, npc ? o.offset ?? 0 : o.offset ?? 6, v);
  car.pose.yaw = car.prev.yaw = angle; car.vx = Math.sin(angle) * v; car.vz = -Math.cos(angle) * v; car.refresh();
  if (npc) {
    const truck = npc.truck === true;
    t.live[0] = 1; t.kind[0] = truck ? 1 : 0; t.s[0] = t.ps[0] = 200 + (npc.ahead ?? (truck ? 8.5 : 6)); t.d[0] = t.pd[0] = npc.lateral ?? 0; t.lane[0] = t.goal[0] = 2;
    t.speed[0] = npc.mph / MPH; t.cruise[0] = npc.mph / MPH || 0.01; t.halfLen[0] = truck ? 4.6 : 2.3; t.halfWid[0] = truck ? 1.22 : 0.92; t.height[0] = truck ? 3.4 : 1.5;
    t.hurt[0] = t.wreck[0] = 0; t.yaw[0] = t.pyaw[0] = (npc.yaw ?? 0) / DEG; t.timer0();
  }
  const m1 = car.tune.mass, m2 = npc ? t.massOf(0) : 0;
  const mine = (): [number, number] => crash.active[0] ? [crash.vx[0], crash.vz[0]] : [car.vx, car.vz];
  const other = (): [number, number] => crash.active[1] ? [crash.vx[1], crash.vz[1]] : [Math.sin(t.yaw[0]) * t.speed[0], -Math.cos(t.yaw[0]) * t.speed[0]];
  const sq = (a: [number, number]): number => a[0] * a[0] + a[1] * a[1];
  const energy = (): number => 0.5 * m1 * sq(mine()) + 0.5 * m2 * sq(other());
  const push = (): number => -m1 * mine()[1] - m2 * other()[1];
  const r: Lab = { turned: 0, npcTurned: 0, gain: 0, momentum: 1, up: 1, high: 0, mph: 0, npcMph: 0, hurt: 0, npcHurt: 0, dv: 0, told: 0, bounce: 0, control: -1, dead: false };
  let e0 = 0, p0 = 0, hitAt = -1, m0: [number, number] = [0, 0], n0: [number, number] = [0, 0], y0 = 0;
  const input = { steer: 0, throttle: o.throttle ?? 0, brake: o.brake ?? 0, handbrake: 0, analog: false };
  const steps = 120 * (o.seconds ?? 4);
  for (let i = 0; i < steps; i++) {
    const e = energy(), p = push(), a = mine(), b = other(), y = car.pose.yaw;
    if (hitAt >= 0) input.steer = o.steer ?? 0;
    sim.step(input);
    for (let k = 1; k < t.live.length; k++) if (t.live[k]) { t.live[k] = 0; crash.release(k + 1); }
    if (hitAt < 0 && (crash.impactCount || sim.tumbling)) { hitAt = i; e0 = e; p0 = p; m0 = a; n0 = b; y0 = y; }
    if (hitAt < 0) continue;
    if (i <= hitAt + 12) for (let k = 0; k < crash.impactCount; k++) if (crash.impacts[k].slot === 0) r.told += crash.impacts[k].strength;
    if (!o.throttle) r.gain = Math.max(r.gain, energy() / e0 - 1);
    if (i === hitAt + 12) {
      const now = mine(), then = other();
      r.dv = Math.hypot(now[0] - m0[0], now[1] - m0[1]);
      if (npc) { r.momentum = push() / p0; r.bounce = -(then[1] - now[1]) / (n0[1] - m0[1]) * -1; }
    }
    if (!o.steer) r.turned = Math.max(r.turned, Math.abs(car.pose.yaw - y0) * DEG);
    if (npc) r.npcTurned = Math.max(r.npcTurned, Math.abs((crash.active[1] ? crash.yaw(1) : t.yaw[0]) * DEG - (npc.yaw ?? 0)));
    if (sim.tumbling) { r.up = Math.min(r.up, crash.upright[0]); r.high = Math.max(r.high, crash.y[0]); }
    else if (r.control < 0) r.control = (i - hitAt) / 120;
    if (o.steer) r.turned = Math.max(r.turned, Math.abs(car.beta) * DEG);
  }
  r.mph = car.speed * MPH; r.npcMph = t.speed[0] * MPH; r.hurt = car.hurt; r.npcHurt = t.hurt[0]; r.dead = car.dead;
  if (hitAt < 0) r.control = -2; // never touched
  return r;
}

if (process.argv[1]?.endsWith('crashlab.ts')) {
  const line = (n: string, r: Lab): string => `${n} | turn ${r.turned.toFixed(0)} other ${r.npcTurned.toFixed(0)} | en +${(r.gain * 100).toFixed(1)}% mom ${r.momentum.toFixed(2)} e ${r.bounce.toFixed(2)} | dv ${r.dv.toFixed(1)} told ${r.told.toFixed(1)} | up ${r.up.toFixed(2)} | ${r.mph.toFixed(0)}/${r.npcMph.toFixed(0)}mph hurt ${r.hurt.toFixed(2)} ctl ${r.control.toFixed(1)}`;
  let n = 0;
  const worst: Record<string, [number, string][]> = {};
  const add = (group: string, name: string, r: Lab): void => { n++; if (r.control > -2) (worst[group] ??= []).push([r.turned, line(name, r)]); };
  for (const preset of (process.argv[2] ? [process.argv[2] as PresetId] : ['grip', 'drift'] as PresetId[])) {
    for (const faster of [4, 8, 12, 16]) for (const base of [40, 65, 100]) for (const offset of [-1.7, -1.2, -0.6, 0, 0.3, 0.9, 1.5]) for (const angle of [-6, 0, 6]) for (const throttle of [0, 1]) {
      add(`${preset} small bump`, `${preset} +${faster} at ${base} off ${offset} ang ${angle} gas ${throttle}`, await lab({ mph: base + faster, preset, offset, angle, throttle, npc: { mph: base }, seconds: 3 }));
    }
    for (const faster of [25, 45, 80]) for (const offset of [-1.5, -0.8, 0, 0.3, 1.1]) for (const angle of [-10, 0, 10]) for (const truck of [false, true]) {
      add(`${preset} hard rear-end`, `${preset} +${faster} off ${offset} ang ${angle}${truck ? ' truck' : ''}`, await lab({ mph: 55 + faster, preset, offset, angle, npc: { mph: 55, truck } }));
    }
    for (const ahead of [-3.5, -2, 0, 2, 3.5]) for (const angle of [3, 8, 15]) for (const mph of [60, 100]) add(`${preset} side swipe`, `${preset} side ${mph} ahead ${ahead} ang ${angle}`, await lab({ mph, preset, offset: -2.1, angle, npc: { mph, ahead } }));
    for (const mph of [30, 60, 100, 140]) for (const angle of [3, 8, 15, 30, 50, 70, 85, 90]) add(`${preset} wall ${angle >= 50 ? 'square' : angle > 10 ? 'angled' : 'glance'}`, `${preset} wall ${mph} at ${angle}`, await lab({ mph, preset, angle }));
  }
  console.log(`${n} crashes`);
  for (const [g, list] of Object.entries(worst)) {
    list.sort((a, b) => b[0] - a[0]);
    console.log(`${g}: ${list.length}, median turn ${list[list.length >> 1][0].toFixed(0)}, over 90 deg: ${list.filter((l) => l[0] > 90).length}, rolled over: ${list.filter((l) => / up -/.test(l[1])).length}`);
    for (const [, l] of list.slice(0, 3)) console.log('   ' + l);
  }
}
