import { BEND } from './damage/damage.ts';
import { GROUPS, K } from './sim/knobs.ts';
import { CAMERA_SLIDERS, DEFAULT_CAMERA, SPECS, TUNE_SLIDERS, type CameraTune, type CarSpec, type PresetId, type Tune } from './sim/params.ts';
import { STOCK } from './garage/stock.ts';
import { STYLES, type Style } from './sim/traffic.ts';

/** One slider. `car` sliders exist once per car, the rest are shared. */
export interface Slider {
  id: string; group: string; label: string; min: number; max: number; car: boolean;
  get(p: PresetId): number;
  set(p: PresetId, v: number): void;
  start(p: PresetId): number;
}

const both = <T>(make: (p: PresetId) => T): Record<PresetId, T> => ({ grip: make('grip'), drift: make('drift'), cop: make('cop'), copdrift: make('copdrift') });
type Num<T> = { [P in keyof T]: T[P] extends number ? P : never }[keyof T] & string;

const SPEC: [group: string, key: Num<CarSpec>, label: string, min: number, max: number][] = [
  ['Car body', 'a', 'Weight to front axle (m)', 0.8, 2.2], ['Car body', 'b', 'Weight to rear axle (m)', 0.8, 2.2], ['Car body', 'track', 'Width between wheels (m)', 1, 2.4], ['Car body', 'cgHeight', 'Weight height (m)', 0.1, 1.2],
  ['Car body', 'yawRadius', 'Hard to turn (m)', 0.6, 3], ['Car body', 'dragArea', 'Air drag size', 0.1, 3], ['Car body', 'liftArea', 'Downforce size', 0, 6], ['Car body', 'maxLock', 'Biggest steering angle (rad)', 0.2, 1.2],
  ['Springs', 'rollFront', 'Lean taken by front', 0.1, 0.9], ['Springs', 'pitchHz', 'Pitch spring speed', 0.5, 5], ['Springs', 'rollHz', 'Lean spring speed', 0.5, 5], ['Springs', 'damping', 'Spring damping', 0.05, 1.5],
  ['Tires', 'alphaFront', 'Front slip at best grip (rad)', 0.04, 0.35], ['Tires', 'alphaRear', 'Rear slip at best grip (rad)', 0.04, 0.35], ['Tires', 'slipPeak', 'Wheelspin at best grip', 0.03, 0.4], ['Tires', 'loadSensitivity', 'Grip lost under load', 0, 0.35], ['Tires', 'wheelRadius', 'Wheel radius for gearing (m)', 0.2, 0.6], ['Tires', 'wheelInertia', 'Wheel heaviness', 0.3, 6],
  ['Engine and drive', 'engineInertia', 'Engine heaviness', 0.02, 0.8], ['Engine and drive', 'redline', 'Redline (rpm)', 3000, 12000], ['Engine and drive', 'idle', 'Idle (rpm)', 400, 2000], ['Engine and drive', 'launchRpm', 'Launch revs', 800, 8000],
  ['Engine and drive', 'frontDrive', 'Power to front wheels', 0, 1], ['Engine and drive', 'diffLock', 'Left-right lock', 0, 1], ['Engine and drive', 'centreLock', 'Front-rear lock', 0, 1], ['Engine and drive', 'shiftTime', 'Shift time (s)', 0.01, 1],
  ['Engine and drive', 'boostHelp', 'Power that waits for the turbos', 0, 0.8],
  ['Engine and drive', 'tractionStraight', 'Wheelspin allowed, straight', 0.2, 10], ['Engine and drive', 'tractionSlide', 'Wheelspin allowed, sliding', 0.2, 10],
  ['Brakes and slides', 'brakeDecel', 'Brake power (m/s2)', 3, 35], ['Brakes and slides', 'brakeFront', 'Brakes on front', 0.1, 0.9], ['Brakes and slides', 'slideAngle', 'Drift angle at full steer (rad)', 0.1, 1.2],
];

const BENDS: Record<keyof typeof BEND, [string, number, number]> = {
  dent: ['Dent depth', 0, 0.1], dentHard: ['Dent depth, big hits', 0, 0.005], dentMax: ['Deepest dent (m)', 0, 1.5], size: ['Dent size (m)', 0.1, 2], sizeHard: ['Dent size, big hits', 0, 0.1], sizeSpread: ['Dent follows contact width', 0, 1.5], sizeMax: ['Biggest dent (m)', 0.2, 4], buckle: ['Metal wrinkles', 0, 2],
  glassCrack: ['Glass cracks at', 0.5, 40], glassBreak: ['Glass breaks at', 1, 80], glassFar: ['All glass breaks from', 1, 60], partHold: ['Parts hold on', 0.1, 8], hangAt: ['Bumpers hang from', 0, 0.99], popAt: ['Hood jumps open from', 0, 0.99], offAt: ['One hit tears it right off at (x its strength)', 1, 4], wheelBend: ['Wheels bend', 0, 0.2], wheelBendAt: ['Wheels bend from', 0, 40], wheelBendMax: ['Most a wheel bends (rad)', 0, 1.2], wheelOff: ['Wheels fall off at', 2, 150],
};

const TYPES = ['Commuters', 'Trucks', 'Speeders', 'Nervous drivers', 'Distracted drivers'];
const STYLE: [Num<Style>, string, number, number][] = [
  ['share', 'How many', 0, 1], ['slow', 'Slowest cruise (m/s)', 5, 90], ['fast', 'Fastest cruise (m/s)', 5, 90], ['gap', 'Following time (s)', 0.1, 5], ['accel', 'Acceleration', 0.2, 12], ['restless', 'Changes lanes for no reason', 0, 1], ['moveTime', 'Lane change time (s)', 0.4, 8], ['signal', 'Blinks before moving (s)', 0.65, 6], ['wander', 'Wanders in lane (m)', 0, 1.2],
];

export interface Shared { density: number; damage: number; forgive: number }

/** Everything on the panel, in order. */
export function allSliders(tunes: Record<PresetId, Tune>, camera: CameraTune, shared: Shared): Slider[] {
  const list: Slider[] = [];
  const plain = (id: string, group: string, label: string, min: number, max: number, at: Record<string, number>, key: string, start = at[key]): void => {
    list.push({ id, group, label, min, max, car: false, get: () => at[key], set: (_, v) => { at[key] = v; }, start: () => start });
  };
  const share = shared as unknown as Record<string, number>;
  plain('density', 'Main', 'Traffic density', 0.05, 1, share, 'density', 0.9);
  plain('damage', 'Main', 'Crash damage', 0, 3, share, 'damage', 1);
  plain('forgive', 'Main', 'Forgiving crashes', 0, 1, share, 'forgive', 1);
  for (const d of TUNE_SLIDERS) list.push({ id: `tune.${d.key}`, group: d.group, label: d.label, min: d.min, max: d.max, car: true, get: (p) => tunes[p][d.key], set: (p, v) => { tunes[p][d.key] = v; }, start: (p) => STOCK[p][d.key] });
  for (const [group, key, label, min, max] of SPEC) {
    const was = both((p) => SPECS[p][key]);
    list.push({ id: `car.${key}`, group, label, min, max, car: true, get: (p) => SPECS[p][key], set: (p, v) => { SPECS[p][key] = v; }, start: (p) => was[p] });
  }
  const table = (key: 'gears' | 'torque', group: string, name: (i: number) => string, min: number, max: number): void => {
    const was = both((p) => [...SPECS[p][key]]);
    // the drift car has fewer gears: its missing ones read NaN and stay hidden
    for (let i = 0; i < Math.max(was.grip.length, was.drift.length); i++) {
      list.push({ id: `car.${key}.${i}`, group, label: name(i), min, max, car: true, get: (p) => SPECS[p][key][i] ?? NaN, set: (p, v) => { if (i < SPECS[p][key].length) SPECS[p][key][i] = v; }, start: (p) => was[p][i] ?? NaN });
    }
  };
  table('gears', 'Gears', (i) => `Gear ${i + 1}`, 1, 25);
  table('torque', 'Engine pull by revs', (i) => `Pull at ${i * 10}% revs`, 0.05, 2);
  for (const [group, items] of Object.entries(GROUPS)) for (const [key, d] of Object.entries(items)) plain(key, group, d[0], d[2], d[3], K, key);
  for (const [key, [label, min, max]] of Object.entries(BENDS)) plain(`bend.${key}`, 'Metal, glass and parts', label, min, max, BEND, key);
  STYLES.forEach((s, i) => { for (const [key, label, min, max] of STYLE) plain(`driver.${i}.${key}`, TYPES[i], label, min, max, s as unknown as Record<string, number>, key); });
  for (const d of CAMERA_SLIDERS) plain(`camera.${d.key}`, 'Camera and sound', d.label, d.min, d.max, camera as unknown as Record<string, number>, d.key, DEFAULT_CAMERA[d.key]);
  return list;
}
