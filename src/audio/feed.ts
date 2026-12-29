import type { Car } from '../sim/car.ts';
import type { Sim } from '../sim/sim.ts';
import { K } from '../sim/knobs.ts';
import type { Voice } from './engine.ts';
import type { SoundEvent } from './dsp.ts';

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
export type Play = (type: SoundEvent['type'], amount: number, pan?: number, tone?: number) => void;

/** Turns what the car does into the numbers the sound is made from. Runs once a picture. */
export class Feed {
  private squeal = 0; private drift = 0; private lock = 0; private pads = 0; private lastLoad = 0; private lastBoost = 0; private ups = 0; private downs = 0; private lever = 0; private spun = 0;
  private metal = 0; private other = 0; private side = 0.5; private fall = 0; private dead = false;

  /** `out`: see PARAMS in dsp.ts */
  step(car: Car, volume: number, dt: number, wet: number, out: Float32Array, play: Play): void {
    const slip = (i: number): number => Math.max(0, (car.wheelSlip[i] - K.squealFrom) * Math.min(1, car.wheelLoad[i] / 2500));
    const front = Math.max(slip(0), slip(1)), rear = Math.max(slip(2), slip(3)), moving = clamp01(car.speed / 7 + Math.max(front, rear) * 0.2);
    // which kind of slide is it? tail out or wheels spinning, wheels locked under braking, or a corner taken hard
    const out1 = clamp01((Math.abs(car.beta) - 0.1) / 0.16), stop = clamp01((car.brake - 0.35) * 3) * (1 - out1), spin = clamp01((car.throttle - 0.6) * 4) * clamp01(1.4 - car.speed / 16) * (1 - stop);
    const away = Math.max(out1, spin), to = (now: number, want: number, up: number, down: number): number => now + (want - now) * (1 - Math.exp(-(want > now ? up : down) * dt));
    const all = Math.max(front, rear);
    // the car's brake and launch help keep the tires just under their limit: there they already chatter, only softer
    const edge = (a: number, b: number): number => 0.5 * clamp01((Math.max(car.wheelSlip[a], car.wheelSlip[b]) - 0.45) / 0.25) * clamp01(car.speed / 5);
    this.squeal = to(this.squeal, clamp01(all * 0.75) * moving * (1 - away) * (1 - stop), 16, 9);
    this.drift = to(this.drift, Math.max(clamp01(0.25 * out1 + rear * 0.6) * moving * away * (rear > 0 ? 1 : 0), edge(2, 3) * spin), 12, 7);
    this.lock = to(this.lock, Math.max(clamp01(all * 0.9) * moving, edge(0, 1)) * stop, 20, 14);
    this.pads = to(this.pads, car.speed > 0.4 ? car.brake * (1 - 0.7 * this.lock) : 0, 14, 10);
    out[0] = car.rpm; out[1] = car.load; out[2] = car.speed; out[3] = clamp01(this.squeal * K.volSqueal); out[4] = Math.max(car.scrape, clamp01(this.metal));
    out[5] = volume; out[6] = car.boost; out[7] = car.limiter > 0.5 ? 1 : 0; out[8] = wet;
    out[9] = this.drift * K.sndDrift; out[10] = this.lock * K.sndLock; out[11] = this.pads * K.sndPads; out[12] = car.nitro * K.sndNitro; out[13] = clamp01(car.hurt) * clamp01(K.sndHurt * 4) * Math.min(1.3, 0.4 + 0.6 * K.sndHurt);
    out[14] = Math.min(1.2, this.other * K.sndOther); out[15] = this.side;
    const fade = Math.exp(-6 * dt); this.metal *= fade; this.other *= fade;

    // the faster you go the harder it bangs
    const revs = car.rpm / car.spec.redline, bang = 0.75 + 0.75 * clamp01(car.speed / 55);
    const shot = car.shifting <= 0;
    // rear tires bark when they suddenly let go with the gas down
    if (this.spun <= 0 && spin > 0.5 && car.wheelSlip[2] > 0.6) { play('chirp', 0.7); this.spun = 1.2; } this.spun -= dt;
    if (car.lever > 0.5 !== this.lever > 0.5) play(car.lever > 0.5 ? 'lever' : 'release', 0.8); this.lever = car.lever;
    if (this.dead && !car.dead) play('start', 0.8); this.dead = car.dead;
    if (car.downshifts !== this.downs) { this.downs = car.downshifts; play('gear', 0.7); if (revs > 0.6) play('pop', 0.4 * revs * bang, 0, 1); }
    if (car.upshifts !== this.ups) {
      this.ups = car.upshifts; play('gear', 0.8);
      if (car.throttle > 0.5) { play('pop', (0.35 + 0.5 * revs) * bang, 0, 1); if (car.boost > 0.6) play('blow', 0.3 * car.boost); if (car.gear === 2) play('chirp', 0.55); }
    } else if (shot) {
      if (this.lastLoad > 0.7 && car.throttle <= 0.7 && revs > 0.5) play('pop', 0.95 * revs * bang);
      // lift off with pressure in the pipes: it has to go somewhere
      if (this.lastBoost > 0.45 && car.throttle < 0.4) { play('blow', this.lastBoost); this.lastBoost = 0; }
    }
    if (car.throttle >= 0.4) this.lastBoost = Math.max(car.boost, this.lastBoost * (1 - 2 * dt));
    if (shot) this.lastLoad = car.throttle;
  }

  /** Runs every step of the world, so nothing short is missed. */
  world(sim: Sim, play: Play): void {
    const { car, crash, traffic } = sim, cs = Math.cos(car.pose.yaw), sn = Math.sin(car.pose.yaw);
    const near = (x: number, z: number): number => 1 / (1 + ((x - car.pose.x) ** 2 + (z - car.pose.z) ** 2) / 160);
    const side = (x: number, z: number): number => { const dx = x - car.pose.x, dz = z - car.pose.z; return (dx * cs + dz * sn) / (3 + Math.hypot(dx, dz)); };
    for (let i = 0; i < crash.scrapeCount; i++) { const c = crash.scrapes[i]; this.metal = Math.max(this.metal, c.power * near(c.x, c.z)); }
    for (let i = 0; i < traffic.live.length; i++) {
      if (!traffic.live[i]) continue;
      const flying = crash.active[i + 1] === 1, k = (i + 1) * 4, slide = flying ? Math.min(1, Math.max(0, Math.max(crash.slide[k], crash.slide[k + 1], crash.slide[k + 2], crash.slide[k + 3]) - 3) / 12) : traffic.skid[i] * Math.min(1, traffic.speed[i] / 12);
      if (slide < 0.15) continue;
      let x: number, z: number;
      if (flying) { x = crash.x[i + 1]; z = crash.z[i + 1]; } else { const ds = traffic.s[i] - car.pose.s, dd = traffic.d[i] - car.pose.d; if (Math.abs(ds) > 90) continue; x = car.pose.x + sn * ds + cs * dd; z = car.pose.z - cs * ds + sn * dd; }
      const loud = slide * near(x, z); if (loud > this.other) { this.other = loud; this.side += (0.5 + 0.5 * side(x, z) - this.side) * 0.1; }
    }
    // coming down: fast one step, stopped the next
    const vy = crash.active[0] ? crash.vy[0] : 0;
    if (vy - this.fall > 1.6 && this.fall < -1.6) play('land', Math.min(1, -this.fall / 8)); this.fall = vy;
  }
}

/** the sliders under "Sound of your car" */
export const voiceNow = (v: Voice): boolean => {
  let changed = false;
  for (const [k, id] of VOICE) if (v[k] !== K[id]) { v[k] = K[id]; changed = true; }
  return changed;
};
const VOICE = [['exhaust', 'sndExhaust'], ['intake', 'sndIntake'], ['turbo', 'sndTurbo'], ['blow', 'sndBlow'], ['pops', 'volPop'], ['rough', 'sndRough'], ['deep', 'sndDeep'], ['bright', 'sndBright'], ['mech', 'sndMech'], ['space', 'sndSpace'], ['duck', 'sndDuck'], ['rasp', 'sndRasp']] as const;
