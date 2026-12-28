import type { Car } from '../sim/car.ts';
import { K } from '../sim/knobs.ts';
import type { Voice } from './engine.ts';
import type { SoundEvent } from './dsp.ts';

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
export type Play = (type: SoundEvent['type'], amount: number) => void;

/** Turns what the car does into the numbers the sound is made from. Runs once a picture. */
export class Feed {
  private squeal = 0; private lastLoad = 0; private lastBoost = 0; private ups = 0;

  /** `out`: see PARAMS in dsp.ts */
  step(car: Car, volume: number, dt: number, wet: number, out: Float32Array, play: Play): void {
    let slip = 0;
    for (let i = 0; i < 4; i++) slip = Math.max(slip, (car.wheelSlip[i] - K.squealFrom) * Math.min(1, car.wheelLoad[i] / 2500));
    const want = clamp01(slip * 0.75) * clamp01(car.speed / 7 + slip * 0.2);
    this.squeal += (want - this.squeal) * (1 - Math.exp(-(want > this.squeal ? 16 : 9) * dt));
    out[0] = car.rpm; out[1] = car.load; out[2] = car.speed; out[3] = clamp01(this.squeal * K.volSqueal); out[4] = car.scrape;
    out[5] = volume; out[6] = car.boost; out[7] = car.limiter > 0.5 ? 1 : 0; out[8] = wet;
    const revs = car.rpm / car.spec.redline;
    if (car.upshifts !== this.ups) {
      this.ups = car.upshifts;
      if (car.throttle > 0.5) { play('pop', 0.3 + 0.45 * revs); if (car.boost > 0.6) play('blow', 0.3 * car.boost); }
    } else if (car.shifting <= 0) {
      if (this.lastLoad > 0.7 && car.throttle <= 0.7 && revs > 0.5) play('pop', 0.75 * revs);
      // lift off with pressure in the pipes: it has to go somewhere
      if (this.lastBoost > 0.45 && car.throttle < 0.4) { play('blow', this.lastBoost); this.lastBoost = 0; }
    }
    if (car.throttle >= 0.4) this.lastBoost = Math.max(car.boost, this.lastBoost * (1 - 2 * dt));
    if (car.shifting <= 0) this.lastLoad = car.throttle;
  }
}

/** the sliders under "Sound of your car" */
export const voiceNow = (v: Voice): boolean => {
  let changed = false;
  for (const [k, id] of VOICE) if (v[k] !== K[id]) { v[k] = K[id]; changed = true; }
  return changed;
};
const VOICE = [['exhaust', 'sndExhaust'], ['intake', 'sndIntake'], ['turbo', 'sndTurbo'], ['blow', 'sndBlow'], ['pops', 'volPop'], ['rough', 'sndRough'], ['deep', 'sndDeep'], ['bright', 'sndBright'], ['mech', 'sndMech'], ['space', 'sndSpace']] as const;
