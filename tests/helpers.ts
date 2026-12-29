import { Car, STEP, type Controls } from '../src/sim/car.ts';
import { DEFAULT_TUNE, SPECS, type PresetId } from '../src/sim/params.ts';
import { Road, laneCentre } from '../src/sim/road.ts';

export const MPH = 2.236936;
export const DEG = 180 / Math.PI;
export const presets: ('grip' | 'drift')[] = ['grip', 'drift'];
export const idle = (): Controls => ({ steer: 0, throttle: 0, brake: 0, handbrake: 0, analog: false });

export function setup(id: PresetId, mph: number, road: Road | null = new Road(1, true), lane = 2): Car {
  const car = new Car(SPECS[id], { ...DEFAULT_TUNE[id] });
  car.place(road, 100, laneCentre(lane), mph / MPH);
  return car;
}

/** Run for a time, calling drive(t) before each step. Stops early when it returns true. */
export function run(car: Car, road: Road | null, seconds: number, input: Controls, drive: (t: number) => boolean | void): number {
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i++) {
    if (drive(i * STEP)) return i * STEP;
    road?.ensure(car.pose.s + 1500);
    car.step(input, road);
  }
  return seconds;
}
