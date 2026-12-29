import { PARAMS, Synth, type SoundEvent } from './dsp.ts';
import type { Voice } from './engine.ts';

declare const sampleRate: number;
declare class AudioWorkletProcessor { readonly port: MessagePort }
declare function registerProcessor(name: string, type: unknown): void;

class CarSound extends AudioWorkletProcessor {
  static get parameterDescriptors(): object[] {
    return PARAMS.map((name) => ({ name, defaultValue: name === 'rpm' ? 900 : 0, minValue: 0, maxValue: 20000, automationRate: 'k-rate' }));
  }
  private synth = new Synth(sampleRate);
  private values = new Float32Array(PARAMS.length);
  constructor() {
    super();
    this.port.onmessage = (e: MessageEvent<SoundEvent | { voice: Voice }>) => { if ('voice' in e.data) this.synth.voice = e.data.voice; else this.synth.event(e.data); };
  }
  process(_in: Float32Array[][], out: Float32Array[][], params: Record<string, Float32Array>): boolean {
    for (let i = 0; i < PARAMS.length; i++) this.values[i] = params[PARAMS[i]][0];
    const o = out[0];
    this.synth.render(o[0], o[1] ?? o[0], this.values);
    return true;
  }
}
registerProcessor('car-sound', CarSound);
