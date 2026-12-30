import workletUrl from './worklet.ts?worker&url';
import { PARAMS, type SoundEvent } from './dsp.ts';
import { PLAIN, type Voice } from './engine.ts';
import { Feed, voiceNow } from './feed.ts';
import { Siren } from './siren.ts';
import { K } from '../sim/knobs.ts';
import type { Car } from '../sim/car.ts';
import type { Sim } from '../sim/sim.ts';

export class Sound {
  muted = false;
  private ctx: AudioContext | null = null;
  private node: AudioWorkletNode | null = null;
  private params: AudioParam[] = [];
  private msg: SoundEvent = { type: 'pop', amount: 0, pan: 0, tone: 0, length: 0 };
  private feed = new Feed(); private values = new Float32Array(PARAMS.length); private voice: Voice = { ...PLAIN };
  private shot = (type: SoundEvent['type'], amount: number, pan = 0, tone = 0): void => this.play(type, amount, pan, tone);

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
  async start(): Promise<void> {
    await this.ctx?.resume().catch(() => {});
    if (!this.started) { this.started = true; this.play('start', 0.8); }
  }
  private started = false;

  get state(): string { return this.ctx?.state ?? 'none'; }

  setPaused(paused: boolean): void {
    if (!this.ctx) return;
    void (paused ? this.ctx.suspend() : this.ctx.resume());
  }

  play(type: SoundEvent['type'], amount: number, pan = 0, tone = 0, length = 0): void {
    if (!this.node) return;
    amount *= type === 'hit' ? K.volHit : type === 'glass' ? K.volGlass : type === 'horn' ? K.volHorn : type === 'whoosh' ? K.volWhoosh : type === 'part' ? K.sndPart : type === 'land' ? K.sndLand : type === 'gear' || type === 'lever' || type === 'release' || type === 'start' ? K.sndMoves : 1;
    if (amount <= 0) return;
    this.msg.type = type; this.msg.amount = amount; this.msg.pan = pan; this.msg.tone = tone; this.msg.length = length;
    this.node.port.postMessage(this.msg);
  }

  /** Everything around the car: other cars sliding, metal on the road, coming down after a flight. Every step of the world. */
  world(sim: Sim): void { this.feed.world(sim, this.shot); }

  private siren: Siren | null = null;
  /** Made the first time it is switched on, and silent for good on cars that have none. */
  wail(on: boolean, volume: number, dt: number): void {
    if (!this.ctx || (!on && !this.siren)) return;
    (this.siren ??= new Siren(this.ctx)).update(on, this.muted ? 0 : volume, dt);
  }

  /** `wet`: 1 on a rainy road */
  update(car: Car, volume: number, dt: number, wet = 0): void {
    if (!this.node) return;
    this.feed.step(car, this.muted ? 0 : volume, dt, wet, this.values, this.shot);
    for (let i = 0; i < this.params.length; i++) this.params[i].value = this.values[i];
    if (voiceNow(this.voice)) this.node.port.postMessage({ voice: this.voice });
  }
}
