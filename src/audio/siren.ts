/**
 * A siren that climbs fast and falls slowly, played through a small horn on a roof: hard edges, no bass, no air.
 * Worked out here, not a recording. It can be swapped for a real one later.
 */
export class Siren {
  private ctx: AudioContext; private osc: OscillatorNode[] = []; private gain: GainNode; private time = 0; private pan: StereoPannerNode;
  constructor(ctx: AudioContext) {
    this.ctx = ctx;
    const mix = ctx.createGain(), drive = ctx.createWaveShaper(), low = ctx.createBiquadFilter(), high = ctx.createBiquadFilter(), horn = ctx.createBiquadFilter(), echo = ctx.createDelay(0.5), back = ctx.createGain(), soft = ctx.createBiquadFilter();
    this.gain = ctx.createGain(); this.gain.gain.value = 0; this.pan = ctx.createStereoPanner();
    const curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) curve[i] = Math.tanh((i / 512 - 1) * 2.6); drive.curve = curve;
    for (const [shape, level] of [['sawtooth', 0.55], ['square', 0.25], ['triangle', 0.4]] as const) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = shape; g.gain.value = level; o.connect(g).connect(mix); o.start(); this.osc.push(o); }
    low.type = 'highpass'; low.frequency.value = 420; high.type = 'lowpass'; high.frequency.value = 3400; horn.type = 'peaking'; horn.frequency.value = 1250; horn.Q.value = 1.1; horn.gain.value = 7;
    mix.connect(drive).connect(low).connect(horn).connect(high).connect(this.gain);
    this.gain.connect(this.pan).connect(ctx.destination);
    // walls and buildings answer
    echo.delayTime.value = 0.19; back.gain.value = 0.3; soft.type = 'lowpass'; soft.frequency.value = 1500; this.gain.connect(echo).connect(soft).connect(back).connect(ctx.destination); back.connect(echo);
  }
  update(on: boolean, volume: number, dt: number): void {
    if (on) this.time += dt; else this.time = 0;
    const t = this.time % 4.6, up = 1 - Math.exp(-t * 2.6), pitch = t < 1.5 ? 430 + 440 * up : 430 + 440 * (1 - Math.exp(-3.9)) * Math.exp(-(t - 1.5) * 0.62), now = this.ctx.currentTime;
    if (on) this.osc.forEach((o, i) => o.frequency.setTargetAtTime(pitch * [1, 1.003, 2][i], now, 0.03));
    this.gain.gain.setTargetAtTime(on ? volume * 0.11 : 0, now, on ? 0.04 : 0.12);
  }
}
