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

export type PresetId = 'grip' | 'drift';

export const SPECS: Record<PresetId, CarSpec> = {
  grip: {
    name: 'Grip',
    a: 1.36, b: 1.5, track: 1.66, cgHeight: 0.5,
    wheelRadius: 0.35, wheelInertia: 1.7, engineInertia: 0.16, yawRadius: 1.36,
    alphaFront: 0.125, alphaRear: 0.095, slipPeak: 0.1, loadSensitivity: 0.12,
    frontDrive: 0.4, diffLock: 0.35, centreLock: 0.12,
    redline: 6800, idle: 750, launchRpm: 2900,
    torque: [0.3, 0.45, 0.7, 0.95, 1, 1, 1, 0.98, 0.93, 0.86, 0.74],
    gears: [13.6, 9.2, 6.8, 5.3, 4.3, 3.6, 3.05, 2.62],
    shiftTime: 0.1,
    brakeDecel: 14, brakeFront: 0.6,
    dragArea: 0.84, liftArea: 1.15,
    rollFront: 0.56, pitchHz: 1.75, rollHz: 1.9, damping: 0.42,
    maxLock: 0.58, tractionStraight: 1.0, tractionSlide: 1.05, slideAngle: 0.46,
  },
  drift: {
    name: 'Drift',
    a: 1.4, b: 1.4, track: 1.6, cgHeight: 0.46,
    wheelRadius: 0.33, wheelInertia: 1.2, engineInertia: 0.09, yawRadius: 1.16,
    alphaFront: 0.125, alphaRear: 0.112, slipPeak: 0.13, loadSensitivity: 0.08,
    frontDrive: 0, diffLock: 0.8, centreLock: 0,
    redline: 8200, idle: 950, launchRpm: 4300,
    torque: [0.25, 0.35, 0.5, 0.68, 0.84, 0.95, 1, 1, 0.98, 0.92, 0.8],
    gears: [13.2, 8.4, 6.05, 4.8, 3.95, 3.3],
    shiftTime: 0.17,
    brakeDecel: 13, brakeFront: 0.6,
    dragArea: 0.72, liftArea: 0.55,
    rollFront: 0.5, pitchHz: 1.95, rollHz: 1.75, damping: 0.36,
    maxLock: 0.78, tractionStraight: 1.12, tractionSlide: 9, slideAngle: 0.45,
  },
};

export const DEFAULT_TUNE: Record<PresetId, Tune> = {
  grip: {
    grip: 1.38, rearGrip: 1.05, steerAmount: 1, steerSpeed: 1, straighten: 0.6, stability: 1,
    mass: 2050, softness: 1, slideGrip: 0.84, driftHelp: 0.6, counterSteer: 0.6, handbrake: 1,
    power: 620, drag: 1, brakes: 1,
  },
  drift: {
    grip: 1.2, rearGrip: 1.03, steerAmount: 1.06, steerSpeed: 1.45, straighten: 0.55, stability: 0.6,
    mass: 1290, softness: 1.25, slideGrip: 0.9, driftHelp: 1.3, counterSteer: 0.85, handbrake: 1,
    power: 440, drag: 1, brakes: 1,
  },
};

export const DEFAULT_CAMERA: CameraTune = {
  distance: 5.3, height: 1.75, fov: 58, speedFov: 24, motion: 1, swing: 0.55, shake: 0.5, volume: 0.7,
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
