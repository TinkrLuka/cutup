// The siren is made of the browser's own sound blocks, so it is compared with a real browser: headless Chrome works it out
// into numbers (nothing is played), then loudness per frequency band and the samples are compared with the Rust one.
// node tools/sound/siren.mjs <folder>
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url)), to = process.argv[2]; mkdirSync(to, { recursive: true });
const { chromium } = await import(root + 'browser/node_modules/playwright-core/index.mjs');
const { stripTypeScriptTypes } = await import('node:module');
const code = stripTypeScriptTypes(readFileSync(root + 'browser/src/audio/siren.ts', 'utf8')).replace('export class', 'window.Siren = class');
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] }), p = await b.newPage();
await p.goto('about:blank'); await p.addScriptTag({ content: code });
const text = await p.evaluate(async () => {
  const secs = 12, off = 9, ctx = new OfflineAudioContext(2, secs * 48000, 48000), siren = new window.Siren(ctx);
  // the picture that lands inside a block counts from that block on
  let last = -1; for (let f = 0; f < secs * 60; f++) { const at = Math.ceil(f / 60 * 375 - 1e-9) / 375; if (at === last) continue; last = at; const go = () => siren.update(f / 60 < off, 0.7, 1 / 60); if (at === 0) go(); else ctx.suspend(at).then(() => { go(); ctx.resume(); }); }
  const out = await ctx.startRendering(), l = out.getChannelData(0), r = out.getChannelData(1), all = new Float32Array(l.length * 2); for (let i = 0; i < l.length; i++) { all[2 * i] = l[i]; all[2 * i + 1] = r[i]; }
  let s = ''; const bytes = new Uint8Array(all.buffer); for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(s);
});
await b.close();
execFileSync(root + 'soundsim/target/release/render', ['siren', to + '/siren.f32']);
const floats = (x) => new Float32Array(x.buffer.slice(x.byteOffset, x.byteOffset + x.byteLength)), want = floats(Buffer.from(text, 'base64')), got = floats(readFileSync(to + '/siren.f32'));
const left = (a) => Float64Array.from({ length: a.length / 2 }, (_, i) => a[2 * i]), A = left(want), G = left(got), n = Math.min(A.length, G.length);
let top = 0, diff = 0, e = 0, w = 0; for (let i = 0; i < n; i++) { top = Math.max(top, Math.abs(A[i])); diff = Math.max(diff, Math.abs(A[i] - G[i])); e += (A[i] - G[i]) ** 2; w += A[i] ** 2; }
console.log(`siren: ${n} moments, loudest ${top.toFixed(4)} and ${Math.max(...G.map(Math.abs).slice(0, 100000)).toFixed(4)}, largest difference ${diff.toExponential(2)}, difference ${(10 * Math.log10(e / w)).toFixed(1)} dB`);
// loudness per band, one octave wide
const N = 4096, power = (x) => { const bands = new Float64Array(10), re = new Float64Array(N), im = new Float64Array(N); for (let s = 0; s + N < n; s += 9000) { for (let i = 0; i < N; i++) { re[i] = x[s + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); im[i] = 0; } fft(re, im); for (let k = 1; k < N / 2; k++) { const b = Math.floor(Math.log2(k * 48000 / N / 31.25)); if (b >= 0 && b < 10) bands[b] += re[k] ** 2 + im[k] ** 2; } } return bands; };
function fft(re, im) { for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; } } for (let m = 2; m <= N; m <<= 1) for (let i = 0; i < N; i += m) for (let k = 0; k < m / 2; k++) { const a = -2 * Math.PI * k / m, c = Math.cos(a), s = Math.sin(a), p = i + k, q = p + m / 2, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; } }
const P = power(A), Q = power(G); console.log('band from Hz: ' + Array.from(P, (_, b) => `${Math.round(31.25 * 2 ** b)}: ${(10 * Math.log10(Q[b] / P[b])).toFixed(2)} dB`).join(', '));
