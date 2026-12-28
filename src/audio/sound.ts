import workletUrl from './worklet.ts?worker&url';
import { PARAMS, type SoundEvent } from './dsp.ts';
import type { Bank } from './player.ts';
import { K } from '../sim/knobs.ts';
import type { Car } from '../sim/car.ts';

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export class Sound {
  muted = false;
  private ctx: AudioContext | null = null;
  private node: AudioWorkletNode | null = null;
  private params: AudioParam[] = [];
  private msg: SoundEvent = { type: 'pop', amount: 0, pan: 0, tone: 0, length: 0 };
  private squeal = 0;
  private lastLoad = 0; private lastBoost = 0;
  private ups = 0;

  /** Slow part, done while loading: about a tenth of a second that would otherwise freeze the first key press. */
  async prepare(): Promise<void> {
    try {
      const ctx = (this.ctx = new AudioContext({ latencyHint: 'interactive' }));
      await ctx.audioWorklet.addModule(workletUrl);
      const node = new AudioWorkletNode(ctx, 'car-sound', { numberOfInputs: 0, outputChannelCount: [2] });
      this.params = PARAMS.map((n) => node.parameters.get(n) as AudioParam);
      node.connect(ctx.destination);
      this.node = node;
    } catch (e) {
      console.warn('Sound is off:', e);
    }
  }

  /** Must be called from a key press or click. */
  async start(): Promise<void> { await this.ctx?.resume().catch(() => {}); }

  get state(): string { return this.ctx?.state ?? 'none'; }

  setPaused(paused: boolean): void {
    if (!this.ctx) return;
    void (paused ? this.ctx.suspend() : this.ctx.resume());
  }

  /** real recordings, cut and measured by tools/sound */
  use(bank: Bank): void { this.node?.port.postMessage({ bank }); }

  play(type: SoundEvent['type'], amount: number, pan = 0, tone = 0, length = 0): void {
    if (!this.node) return;
    amount *= type === 'hit' ? K.volHit : type === 'glass' ? K.volGlass : type === 'horn' ? K.volHorn : type === 'whoosh' ? K.volWhoosh : type === 'pop' ? K.volPop : 1;
    if (amount <= 0) return;
    this.msg.type = type; this.msg.amount = amount; this.msg.pan = pan; this.msg.tone = tone; this.msg.length = length;
    this.node.port.postMessage(this.msg);
  }

  /** `wet`: 1 on a rainy road */
  update(car: Car, volume: number, dt: number, wet = 0): void {
    if (!this.node) return;
    const p = this.params;
    let slip = 0;
    for (let i = 0; i < 4; i++) slip = Math.max(slip, (car.wheelSlip[i] - K.squealFrom) * Math.min(1, car.wheelLoad[i] / 2500));
    const want = clamp01(slip * 0.75) * clamp01(car.speed / 7 + slip * 0.2);
    this.squeal += (want - this.squeal) * (1 - Math.exp(-(want > this.squeal ? 16 : 9) * dt));
    p[0].value = car.rpm;
    p[1].value = car.limiter > 0.5 ? car.load * 0.3 : car.load;
    p[2].value = car.speed;
    p[3].value = clamp01(this.squeal * K.volSqueal);
    p[4].value = car.scrape;
    p[5].value = 1; // two rotors, two beats a turn, in both setups
    p[6].value = this.muted ? 0 : volume;
    p[7].value = car.boost; p[8].value = car.limiter > 0.5 ? 1 : 0; p[9].value = wet;
    const revs = car.rpm / car.spec.redline;
    if (car.upshifts !== this.ups) {
      this.ups = car.upshifts;
      if (car.throttle > 0.5) this.play('pop', 0.45 + 0.4 * revs);
      this.play('shift', 0.4);
    } else if (this.lastLoad > 0.7 && car.throttle < 0.3 && revs > 0.55 && car.shifting <= 0) this.play('pop', 0.35 * revs);
    // lift off with pressure in the pipes: it has to go somewhere
    if (this.lastBoost > 0.45 && car.throttle < 0.3 && car.shifting <= 0) { this.play('blow', this.lastBoost); this.lastBoost = 0; }
    else if (car.throttle >= 0.3) this.lastBoost = car.boost;
    if (car.shifting <= 0) this.lastLoad = car.throttle;
  }
}
