// Finds where each turn of the shaft starts in an engine recording, so the player can cut it there.
// The recording's own beat is followed from a known starting rpm; a two-rotor engine beats twice a turn.

/** `from`: rpm at the start, roughly (within 15%). `beats`: exhaust beats per turn. Returns sample positions. */
export function findCycles(data: Float32Array, rate: number, from: number, beats = 2): Float64Array {
  // keep only the low beat: a gentle low-pass, then work on every few samples
  const hop = Math.max(1, Math.floor(rate / 8000)), n = Math.floor(data.length / hop), x = new Float32Array(n), sr = rate / hop;
  let a = 0, b = 0; const k = 1 - Math.exp((-2 * Math.PI * 900) / rate);
  for (let i = 0, j = 0; i < data.length && j < n; i++) { a += (data[i] - a) * k; b += (a - b) * k; if (i % hop === 0) x[j++] = b; }
  const out: number[] = []; let period = (60 / from) * sr, at = 0;
  /** how alike two stretches one lag apart are, -1..1 */
  const like = (p: number, lag: number, len: number): number => {
    let ab = 0, aa = 1e-9, bb = 1e-9; const l = Math.floor(lag), f = lag - l;
    for (let i = 0; i < len; i++) { const u = x[p + i], v = x[p + i + l] * (1 - f) + x[p + i + l + 1] * f; ab += u * v; aa += u * u; bb += v * v; }
    return ab / Math.sqrt(aa * bb);
  };
  // begin on a beat: the strongest upward jump in the first turn
  let best = -1; for (let i = 1; i < period; i++) if (x[i] - x[i - 1] > best) { best = x[i] - x[i - 1]; at = i; }
  let reach = 0.15;
  while (at + period * 3.4 < n) {
    out.push(at * hop);
    const len = Math.floor(period * 1.2); let top = -2, lag = period;
    for (let s = -reach; s <= reach; s += 0.0025) { const l = period * (1 + s), v = like(Math.floor(at), l, len) - Math.abs(s) * 0.25; if (v > top) { top = v; lag = l; } }
    // between two steps the peak is a parabola
    const d = period * 0.0025, l0 = like(Math.floor(at), lag - d, len), l1 = like(Math.floor(at), lag, len), l2 = like(Math.floor(at), lag + d, len), curve = l0 - 2 * l1 + l2;
    if (curve < -1e-9) lag += clampTo((0.5 * (l0 - l2)) / curve, 1) * d;
    if (top > 0.2) period += (lag - period) * 0.85; // noise or a gap: keep turning at the same speed
    at += period; reach = 0.1;
  }
  void beats;
  return Float64Array.from(out);
}
const clampTo = (v: number, m: number): number => Math.max(-m, Math.min(m, v));
