import type { CarSpec, Tune } from '../sim/params.ts';
import { K } from '../sim/knobs.ts';
import { partById, type Dial, type Part, type Slot } from './parts.ts';

export type Fitted = Partial<Record<Slot, string>>;
export interface Build { spec: CarSpec; tune: Tune }

/** The car with its parts on: everything that adds goes first, then everything that multiplies. The base is never touched.
 *  `preview` also counts parts that cannot be bought yet, to show what they would do. */
export function buildCar(base: Readonly<CarSpec>, tune: Readonly<Tune>, fitted: Fitted, preview = false): Build {
  const out: Build = { spec: { ...base, gears: [...base.gears], torque: [...base.torque] }, tune: { ...tune } };
  const parts: Part[] = [];
  for (const id of Object.values(fitted)) { const p = partById.get(id); if (p && (preview || !p.later)) parts.push(p); }
  const change = (dial: string, f: (v: number) => number): void => {
    const at = dial.indexOf('.'), key = dial.slice(at + 1), into = (dial.slice(0, at) === 'tune' ? out.tune : out.spec) as unknown as Record<string, number>;
    into[key] = f(into[key]);
  };
  for (const p of parts) {
    out.tune.mass += p.kg; out.tune.power += p.hp ?? 0;
    for (const [d, v] of Object.entries(p.add ?? {}) as [Dial, number][]) change(d, (x) => x + v);
  }
  for (const p of parts) for (const [d, v] of Object.entries(p.times ?? {}) as [Dial, number][]) change(d, (x) => x * v);
  // much more power than stock comes with launch control, or it would only spin the wheels
  const more = Math.max(0, Math.min(1, (out.tune.power / tune.power - 1) / 0.25));
  out.spec.tractionStraight += (Math.min(1.04, base.tractionStraight) - base.tractionStraight) * more; out.tune.rearGrip *= 1 + 0.05 * more;
  out.spec.diffLock = Math.min(1, out.spec.diffLock); out.tune.slideGrip = Math.min(1, out.tune.slideGrip); out.tune.counterSteer = Math.min(1, out.tune.counterSteer);
  return out;
}

export interface Stats { power: number; grip: number; /** metres to stop from 100 mph */ stop: number; weight: number; top: number; drift: number; sixty: number }

const G = 9.81, MPH = 2.236936, RPM = 60 / (2 * Math.PI);

/** What the numbers mean on the road. Worked out from the same formulas the car drives with. */
export function measure({ spec, tune }: Build): Stats {
  const pull = (rpm: number): number => { const f = Math.min(1, rpm / spec.redline) * (spec.torque.length - 1), i = Math.min(Math.floor(f), spec.torque.length - 2); return spec.torque[i] + (spec.torque[i + 1] - spec.torque[i]) * (f - i); };
  let peak = 0;
  for (let i = 1; i <= 100; i++) peak = Math.max(peak, (pull((i / 100) * spec.redline) * (i / 100) * spec.redline) / RPM);
  const torque = (745.7 / peak) * tune.power, m = tune.mass;
  const force = (v: number): number => {
    let best = 0;
    for (const g of spec.gears) { const rpm = (v / spec.wheelRadius) * RPM * g; if (rpm < spec.redline) best = Math.max(best, (torque * pull(Math.max(rpm, g === spec.gears[0] ? spec.launchRpm : 0)) * g * K.driveLoss) / spec.wheelRadius); }
    return best;
  };
  const drag = (v: number): number => 0.5 * K.airDensity * spec.dragArea * tune.drag * v * v + K.rollingDrag * m * G;
  let top = 30;
  while (top < 130 && force(top) > drag(top)) top += 0.25;
  // away from a standstill: held back by the grip of the driven tires, and by each gear change
  const L = spec.a + spec.b, tail = tune.grip * tune.rearGrip * m * G * (1 - spec.frontDrive) * (spec.a / L), lift = spec.cgHeight / L;
  let v = 0, t = 0.45, gear = 0; // the pedal and the turbos need a moment
  while (v < 60 / MPH && t < 20) {
    const hold = tail / Math.max(0.3, 1 - tune.grip * lift);
    v += ((Math.min(force(v) * 0.85, hold) - drag(v)) / m) * 0.01; t += 0.01;
    while (gear < spec.gears.length - 1 && (v / spec.wheelRadius) * RPM * spec.gears[gear] > spec.redline * 0.965) { gear++; t += spec.shiftTime; }
  }
  const at100 = 100 / MPH, press = (0.5 * K.airDensity * spec.liftArea * at100 * at100) / m / G;
  // brakes and tires share the work: whichever is weaker decides, with a soft change-over because the front locks first
  const bite = (spec.brakeDecel * K.brakeForce * tune.brakes) / G, slow = bite * (1 + (bite / (tune.grip * 1.065)) ** 8) ** -0.125 + 0.05; // and the air helps a little
  return {
    power: tune.power, weight: m, top: top * MPH, sixty: t,
    grip: tune.grip * ((1 + tune.rearGrip) / 2) * (1 + press) * (1 - spec.loadSensitivity * 0.35),
    stop: (at100 * at100) / (2 * G * slow) + at100 * 0.15,
    drift: Math.min(10, 2.5 + (spec.maxLock - 0.58) * 5 + (tune.driftHelp - 0.8) * 2.4 + (tune.slideGrip - 0.84) * 12 + (tune.handbrake - 0.9) + (spec.diffLock - 0.35)),
  };
}
