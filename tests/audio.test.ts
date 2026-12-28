import test from 'node:test';
import assert from 'node:assert/strict';
import { Synth } from '../src/audio/dsp.ts';

const SR = 48000;
function render(s: Synth, seconds: number, p: number[]): { rms: number; peak: number; step: number; data: Float32Array } {
  const l = new Float32Array(SR * seconds), r = new Float32Array(SR * seconds);
  s.render(l, r, p);
  let sum = 0, peak = 0, step = 0;
  for (let i = 0; i < l.length; i++) {
    assert.ok(Number.isFinite(l[i]) && Number.isFinite(r[i]));
    sum += l[i] * l[i]; peak = Math.max(peak, Math.abs(l[i])); if (i) step = Math.max(step, Math.abs(l[i] - l[i - 1]));
  }
  return { rms: Math.sqrt(sum / l.length), peak, step, data: l };
}
/** energy near one pitch */
function tone(x: Float32Array, hz: number): number {
  let a = 0, b = 0;
  for (let i = 0; i < x.length; i++) { a += x[i] * Math.cos((2 * Math.PI * hz * i) / SR); b += x[i] * Math.sin((2 * Math.PI * hz * i) / SR); }
  return Math.hypot(a, b) / x.length;
}

test('sound: finite, sane levels, follows revs, load, speed and slip', (t) => {
  for (const voice of [0, 1]) {
    const s = new Synth(SR);
    render(s, 0.5, [900, 0, 0, 0, 0, voice, 0.7]);
    const idle = render(s, 1, [900, 0, 0, 0, 0, voice, 0.7]);
    render(s, 0.5, [6000, 1, 0, 0, 0, voice, 0.7]);
    const full = render(s, 1, [6000, 1, 0, 0, 0, voice, 0.7]);
    const lift = (render(s, 0.5, [6000, 0, 0, 0, 0, voice, 0.7]), render(s, 1, [6000, 0, 0, 0, 0, voice, 0.7]));
    const hz = 100 * (voice ? 2 : 4);
    t.diagnostic(`${voice ? 'drift' : 'grip'}: idle ${idle.rms.toFixed(3)}, full ${full.rms.toFixed(3)} peak ${full.peak.toFixed(2)}, lift ${lift.rms.toFixed(3)}`);
    assert.ok(idle.rms > 0.005 && full.rms > idle.rms * 1.5 && lift.rms < full.rms * 0.8 && full.peak < 0.98);
    assert.ok(tone(full.data, hz) > 5 * tone(full.data, hz * 1.13), 'pitch follows revs');
  }
  const s = new Synth(SR);
  const calm = render(s, 1, [2500, 0.3, 10, 0, 0, 0, 0.7]).rms;
  render(s, 0.5, [2500, 0.3, 85, 0, 0, 0, 0.7]);
  const windy = render(s, 1, [2500, 0.3, 85, 0, 0, 0, 0.7]).rms;
  render(s, 0.5, [2500, 0.3, 20, 1, 0, 0, 0.7]);
  const sliding = render(s, 1, [2500, 0.3, 20, 1, 0, 0, 0.7]).rms;
  t.diagnostic(`10 m/s ${calm.toFixed(3)}, 85 m/s ${windy.toFixed(3)}, sliding ${sliding.toFixed(3)}`);
  assert.ok(windy > calm * 1.2 && sliding > calm * 1.2);
  for (const type of ['pop', 'whoosh', 'hit', 'horn', 'glass'] as const) {
    s.event({ type, amount: 1, pan: 1, tone: 400, length: 0.3 });
    assert.ok(render(s, 0.4, [2500, 0.3, 40, 0, 1, 0, 1]).peak <= 1);
  }
  const a = performance.now();
  render(s, 5, [5000, 1, 60, 1, 1, 1, 0.7]);
  t.diagnostic(`sound costs ${(((performance.now() - a) / 5000) * 100).toFixed(1)}% of one core`);
});
