// Everything that decides how the two cars drive. Units are SI unless noted.
// Sign convention everywhere: positive = right (steering, lateral offset, yaw, curvature).

export interface CarSpec {
  name: string;
  /** distance from centre of mass to front / rear axle */
  a: number;
  b: number;
  track: number;
  cgHeight: number;
  wheelRadius: number;
  wheelInertia: number;
  engineInertia: number;
  /** yaw inertia = mass * yawRadius^2 */
  yawRadius: number;
  /** slip angle (rad) where each axle makes its peak grip */
  alphaFront: number;
  alphaRear: number;
  /** slip ratio at peak grip */
  slipPeak: number;
  loadSensitivity: number;
  /** share of drive torque to the front axle */
  frontDrive: number;
  diffLock: number;
  centreLock: number;
  redline: number;
  idle: number;
  launchRpm: number;
  /** torque shape over rpm / redline, 11 even samples, scaled to the hp slider */
  torque: number[];
  /** overall ratios, final drive included */
  gears: number[];
  shiftTime: number;
  /** share of the torque that waits for the turbos, 0 = no lag */
  boostHelp: number;
  /** nitro against the free bottle every car has: how long it lasts, how hard it pushes, how long it takes to fill */
  bottleTime: number; bottlePower: number; bottleFill: number;
  brakeDecel: number;
  brakeFront: number;
  dragArea: number;
  liftArea: number;
  rollFront: number;
  pitchHz: number;
  rollHz: number;
  damping: number;
  maxLock: number;
  /** traction control: allowed drive force as a share of available grip. */
  tractionStraight: number;
  tractionSlide: number;
  /** drift angle (rad) that full steering asks for in a slide */
  slideAngle: number;
}

/** Values on the tuning panel. One set per preset. */
export interface Tune {
  grip: number;
  rearGrip: number;
  steerAmount: number;
  steerSpeed: number;
  straighten: number;
  stability: number;
  mass: number;
  softness: number;
  slideGrip: number;
  driftHelp: number;
  counterSteer: number;
  handbrake: number;
  power: number;
  drag: number;
  brakes: number;
}

export interface CameraTune {
  distance: number;
  height: number;
  fov: number;
  speedFov: number;
  motion: number;
  swing: number;
  shake: number;
  volume: number;
}

export type PresetId = 'grip' | 'drift' | 'cop' | 'copdrift';
export const PRESETS: readonly PresetId[] = ['grip', 'drift', 'cop', 'copdrift'];

/** Every number of one car, in one flat object. Change any of them while the game runs, then call car.use(numbers). */
export interface CarNumbers extends CarSpec, Tune {}

// The real car: a Mazda RX-7 FD as it left the factory. Upgrades change these numbers; nothing here is raised for fun.
// Where they come from:
//   1,270 kg, 280 PS (276 hp), wheelbase 2,425 mm: Japanese spec sheets for the Type A (j-garage.com, carfromjapan.com).
//     The US car is listed at 2,789 lb (1,265 kg) by kbb.com.
//   0-60 mph in 5.0 to 5.5 s and 0.94 to 0.97 g: magazine tests of 1992 and 1993 as listed by owners on rx7club.com.
//   top speed 155 to 157 mph: automobile-catalog.com. Air drag is set so the car runs out of push there.
//   gears 3.483, 2.015, 1.391, 1.000, 0.719 times the 4.100 final drive, 8,000 rpm, tires 225/50 R16 (radius 0.316 m).
// Not found in a source, so chosen: half the weight on each axle, height of the weight, and how hard the body is to turn.
// Holding the steer key adds grip on top of this, see STEER_HELP in car.ts. That is help, not part of the car.
const FD = {
  mass: 1270, power: 276, a: 1.21, b: 1.215, track: 1.46, cgHeight: 0.46, yawRadius: 1.3,
  wheelRadius: 0.316, wheelInertia: 1.2, engineInertia: 0.09,
  frontDrive: 0, centreLock: 0, redline: 8000, idle: 800, launchRpm: 4600, shiftTime: 0.2, boostHelp: 0.25, bottleTime: 1, bottlePower: 1, bottleFill: 1,
  brakeDecel: 14, brakeFront: 0.6, dragArea: 0.82, liftArea: 0.1, drag: 1, brakes: 1,
};
const FD_GEARS = (): number[] => [14.28, 8.26, 5.7, 4.1, 2.95];
const FD_TORQUE = (): number[] => [0.3, 0.42, 0.62, 0.86, 0.95, 0.98, 1, 1, 0.96, 0.87, 0.75];

// The police car: the same chassis made into a patrol car. It carries radios, a light bar and a heavy push bar behind the nose, has a bigger
// engine with small quick turbos, wide tires and stiff springs. Chosen numbers, not measured ones: heavy and planted, hard to upset,
// strong out of corners and on the brakes, slower to turn in and slower on a long straight (the light bar drags).
const COP = {
  ...FD, a: 1.17, b: 1.255, mass: 1480, power: 355, cgHeight: 0.5, yawRadius: 1.5, engineInertia: 0.11, redline: 7400, launchRpm: 3900, shiftTime: 0.16, boostHelp: 0.1,
  brakeDecel: 16.5, brakeFront: 0.63, dragArea: 1.12, liftArea: 0.16,
};
const COP_GEARS = (): number[] => [12.9, 7.9, 5.5, 4.05, 3.05];
const COP_TORQUE = (): number[] => [0.42, 0.66, 0.88, 0.98, 1, 1, 0.98, 0.94, 0.86, 0.76, 0.62];

/** The two setups of the same car: same weight, engine and gearbox, different tires, springs and driving help. */
export const CARS: Record<PresetId, CarNumbers> = {
  grip: {
    ...FD, name: 'Grip', gears: FD_GEARS(), torque: FD_TORQUE(),
    alphaFront: 0.125, alphaRear: 0.095, slipPeak: 0.1, loadSensitivity: 0.12, diffLock: 0.35,
    rollFront: 0.56, pitchHz: 1.75, rollHz: 1.9, damping: 0.42,
    maxLock: 0.58, tractionStraight: 1.1, tractionSlide: 1.09, slideAngle: 0.46,
    grip: 1, rearGrip: 1.05, steerAmount: 1, steerSpeed: 1, straighten: 0.6, stability: 1,
    softness: 1, slideGrip: 0.84, driftHelp: 0.8, counterSteer: 0.8, handbrake: 0.9,
  },
  drift: {
    ...FD, name: 'Drift', gears: FD_GEARS(), torque: FD_TORQUE(), launchRpm: 4300, brakeDecel: 13,
    alphaFront: 0.125, alphaRear: 0.112, slipPeak: 0.13, loadSensitivity: 0.08, diffLock: 0.8,
    rollFront: 0.5, pitchHz: 1.95, rollHz: 1.75, damping: 0.36,
    maxLock: 0.78, tractionStraight: 1.12, tractionSlide: 9, slideAngle: 0.45,
    grip: 0.95, rearGrip: 1.03, steerAmount: 1, steerSpeed: 1.45, straighten: 0.7, stability: 0.6,
    softness: 1.25, slideGrip: 0.9, driftHelp: 1.3, counterSteer: 0.85, handbrake: 1,
  },
  cop: {
    ...COP, name: 'Police', gears: COP_GEARS(), torque: COP_TORQUE(),
    alphaFront: 0.135, alphaRear: 0.095, slipPeak: 0.1, loadSensitivity: 0.1, diffLock: 0.45,
    rollFront: 0.61, pitchHz: 2.15, rollHz: 2.4, damping: 0.55,
    maxLock: 0.54, tractionStraight: 1.06, tractionSlide: 1.02, slideAngle: 0.36,
    grip: 1.08, rearGrip: 1.15, steerAmount: 0.95, steerSpeed: 0.62, straighten: 0.9, stability: 1.8,
    softness: 0.75, slideGrip: 0.86, driftHelp: 0.55, counterSteer: 0.9, handbrake: 1.1,
  },
  copdrift: {
    ...COP, name: 'Police drift', gears: COP_GEARS(), torque: COP_TORQUE(),
    alphaFront: 0.13, alphaRear: 0.115, slipPeak: 0.13, loadSensitivity: 0.08, diffLock: 0.85,
    rollFront: 0.52, pitchHz: 2.2, rollHz: 2.1, damping: 0.45,
    maxLock: 0.72, tractionStraight: 1.1, tractionSlide: 9, slideAngle: 0.42,
    grip: 1, rearGrip: 1.05, steerAmount: 1, steerSpeed: 1.2, straighten: 0.75, stability: 0.8,
    softness: 1, slideGrip: 0.9, driftHelp: 1.15, counterSteer: 0.88, handbrake: 1.15,
  },
};

/** the same objects, for code that only needs the parts that come from the factory */
export const SPECS: Record<PresetId, CarSpec> = CARS;

const tuneOf = ({ grip, rearGrip, steerAmount, steerSpeed, straighten, stability, mass, softness, slideGrip, driftHelp, counterSteer, handbrake, power, drag, brakes }: Tune): Tune =>
  ({ grip, rearGrip, steerAmount, steerSpeed, straighten, stability, mass, softness, slideGrip, driftHelp, counterSteer, handbrake, power, drag, brakes });
/** starting values of the driving feel, a copy */
export const DEFAULT_TUNE: Record<PresetId, Tune> = { grip: tuneOf(CARS.grip), drift: tuneOf(CARS.drift), cop: tuneOf(CARS.cop), copdrift: tuneOf(CARS.copdrift) };

export const DEFAULT_CAMERA: CameraTune = {
  distance: 5.5, height: 2.45, fov: 58, speedFov: 24, motion: 1, swing: 0.55, shake: 0.5, volume: 0.7,
};

export interface SliderDef<T> {
  key: keyof T & string;
  label: string;
  min: number;
  max: number;
  step: number;
  group: string;
}

export const TUNE_SLIDERS: SliderDef<Tune>[] = [
  { group: 'Grip', key: 'grip', label: 'Tire grip', min: 0.7, max: 2, step: 0.01 },
  { group: 'Grip', key: 'rearGrip', label: 'Rear grip', min: 0.7, max: 1.3, step: 0.01 },
  { group: 'Grip', key: 'stability', label: 'Stability help', min: 0, max: 2, step: 0.05 },
  { group: 'Grip', key: 'brakes', label: 'Brakes', min: 0.4, max: 1.6, step: 0.05 },
  { group: 'Steering', key: 'steerAmount', label: 'Steering amount', min: 0.4, max: 1.8, step: 0.02 },
  { group: 'Steering', key: 'steerSpeed', label: 'Steering speed', min: 0.4, max: 2.5, step: 0.05 },
  { group: 'Steering', key: 'straighten', label: 'Straighten help', min: 0, max: 1.5, step: 0.05 },
  { group: 'Weight', key: 'mass', label: 'Weight (kg)', min: 800, max: 2800, step: 10 },
  { group: 'Weight', key: 'softness', label: 'Body softness', min: 0.2, max: 2.5, step: 0.05 },
  { group: 'Drift', key: 'slideGrip', label: 'Grip while sliding', min: 0.6, max: 1, step: 0.01 },
  { group: 'Drift', key: 'driftHelp', label: 'Drift help', min: 0, max: 2, step: 0.05 },
  { group: 'Drift', key: 'counterSteer', label: 'Countersteer help', min: 0, max: 1, step: 0.05 },
  { group: 'Drift', key: 'handbrake', label: 'Handbrake', min: 0.2, max: 2, step: 0.05 },
  { group: 'Power', key: 'power', label: 'Power (hp)', min: 150, max: 1400, step: 10 },
  { group: 'Power', key: 'drag', label: 'Air drag', min: 0.4, max: 2, step: 0.05 },
];

export const CAMERA_SLIDERS: SliderDef<CameraTune>[] = [
  { group: 'Camera and sound', key: 'distance', label: 'Distance', min: 3.2, max: 10, step: 0.1 },
  { group: 'Camera and sound', key: 'height', label: 'Height', min: 0.8, max: 4, step: 0.05 },
  { group: 'Camera and sound', key: 'fov', label: 'Field of view', min: 40, max: 90, step: 1 },
  { group: 'Camera and sound', key: 'speedFov', label: 'Speed widening', min: 0, max: 45, step: 1 },
  { group: 'Camera and sound', key: 'motion', label: 'Push and pull', min: 0, max: 2.5, step: 0.05 },
  { group: 'Camera and sound', key: 'swing', label: 'Swing in slides', min: 0, max: 1, step: 0.05 },
  { group: 'Camera and sound', key: 'shake', label: 'Speed shake', min: 0, max: 2, step: 0.05 },
  { group: 'Camera and sound', key: 'volume', label: 'Volume', min: 0, max: 1, step: 0.02 },
];
