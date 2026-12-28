import type { SoundEvent } from './dsp.ts';

// Plays real recordings. The engine is built from short overlapping cuts of recordings, each cut starting where a
// turn of the engine starts, so cuts join without a seam and the pitch follows the game's rpm exactly. A steady
// recording and a slow pull through the revs are used the same way. Everything else is loops and single shots.

/** One engine recording. `cycles`: where each turn of the shaft starts, in samples, found by tools/sound/cycles.ts */
export interface Reel { data: Float32Array; rate: number; cycles: Float64Array; gas: boolean }
/** One cut of a sound. `loop`: part that may repeat. `peak`: the moment it is closest or loudest. `speed`: m/s it was recorded at. `hz`: its pitch */
export interface Shot { data: Float32Array; rate: number; loop?: [number, number]; peak?: number; speed?: number; hz?: number }
export type ShotName = 'shift' | 'blow' | 'pop' | 'pass' | 'truck' | 'horn' | 'bump' | 'crash' | 'glass' | 'part';
export type LoopName = 'spool' | 'limiter' | 'road' | 'spray' | 'wind' | 'squeal' | 'scrape';
export interface Bank { reels: Reel[]; shots: Partial<Record<ShotName, Shot[]>>; loops: Partial<Record<LoopName, Shot>> }

const SOUND = 343, GRAINS = 4, VOICES = 14, EAR = 1.6;
/** rise and fall of a cut, and a quarter turn for equal-power fades, looked up instead of worked out */
const STEPS = 2048, HANN = Float32Array.from({ length: STEPS + 2 }, (_, i) => 0.5 - 0.5 * Math.cos((Math.PI * 2 * i) / STEPS)), SIN = Float32Array.from({ length: STEPS + 2 }, (_, i) => Math.sin((Math.PI * 0.5 * i) / STEPS));
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);

/** All turns of all recordings for one pedal position, sorted by rpm. */
class Shelf {
  rpm: Float32Array; private reel: Uint8Array; private at: Uint32Array;
  constructor(reels: Reel[], gas: boolean) {
    const list: [number, number, number][] = [];
    reels.forEach((r, k) => {
      if (r.gas !== gas) return;
      const c = r.cycles;
      for (let i = 0; i + 1 < c.length; i++) {
        const a = Math.max(0, i - 2), b = Math.min(c.length - 1, i + 3); // rpm over a few turns, single ones jump about
        list.push([(60 * r.rate * (b - a)) / (c[b] - c[a]), k, i]);
      }
    });
    list.sort((a, b) => a[0] - b[0]);
    this.rpm = Float32Array.from(list, (l) => l[0]); this.reel = Uint8Array.from(list, (l) => l[1]); this.at = Uint32Array.from(list, (l) => l[2]);
  }
  get size(): number { return this.rpm.length; }
  /** a turn near this rpm that was not just played; `luck` is 0..1 */
  pick(rpm: number, luck: number, last: number): number {
    const r = this.rpm; let a = 0, b = r.length;
    while (a < b) { const m = (a + b) >> 1; if (r[m] < rpm) a = m + 1; else b = m; }
    let lo = a, hi = a; // widen to 1.5% either way, and to 12 turns at least
    while (lo > 0 && (r[lo - 1] > rpm * 0.985 || a - lo < 6)) { lo--; if (a - lo > 60) break; }
    while (hi < r.length - 1 && (r[hi + 1] < rpm * 1.015 || hi - a < 6)) { hi++; if (hi - a > 60) break; }
    lo = Math.min(lo, r.length - 1); hi = Math.min(hi, r.length - 1);
    let i = lo + Math.floor(luck * (hi - lo + 1)); if (i > hi) i = hi;
    if (Math.abs(i - last) < 2 && hi - lo > 3) i = i + 2 > hi ? lo : i + 2;
    return i;
  }
  reelOf(i: number): number { return this.reel[i]; }
  cycleOf(i: number): number { return this.at[i]; }
}

/** Overlapping cuts of one shelf. */
class Grains {
  private data: (Float32Array | null)[] = new Array(GRAINS).fill(null);
  private pos = new Float64Array(GRAINS); private step = new Float64Array(GRAINS); private age = new Float64Array(GRAINS);
  private next = 0; private last = -9;
  private shelf: Shelf; private reels: Reel[];
  constructor(shelf: Shelf, reels: Reel[]) { this.shelf = shelf; this.reels = reels; }
  /** start a cut now; the turn began `late` output samples ago */
  start(rpm: number, sr: number, luck: number, late: number): void {
    const s = this.shelf; if (!s.size) return;
    const i = (this.last = s.pick(rpm, luck, this.last)), r = this.reels[s.reelOf(i)], g = this.next;
    this.next = (g + 1) % GRAINS;
    this.step[g] = (clamp(rpm / s.rpm[i], 0.5, 2) * r.rate) / sr;
    this.data[g] = r.data; this.pos[g] = r.cycles[s.cycleOf(i)] + late * this.step[g]; this.age[g] = 0;
  }
  /** `grow`: share of a cut's life that passes per sample */
  sample(grow: number): number {
    let sum = 0;
    for (let g = 0; g < GRAINS; g++) {
      const d = this.data[g]; if (!d) continue;
      const t = this.age[g];
      if (t >= 1) { this.data[g] = null; continue; }
      const p = this.pos[g], i = Math.floor(p);
      if (i >= 0 && i + 1 < d.length) sum += (d[i] + (d[i + 1] - d[i]) * (p - i)) * HANN[(t * STEPS) | 0];
      this.pos[g] = p + this.step[g]; this.age[g] = t + grow;
    }
    return sum;
  }
}

/** A loop played with two heads that swap at random places, so no repeat is heard. */
class Loop {
  gain = 0; want = 0; pitch = 1;
  private pos = [0, 0]; private t = 0; private live = 0;
  private s: Shot; private sr: number;
  constructor(s: Shot, sr: number) { this.s = s; this.sr = sr; this.pos[0] = this.spot(0.37); }
  private spot(luck: number): number { return luck * Math.max(0, this.s.data.length - this.long() - 2); }
  private long(): number { return Math.min(this.s.data.length * 0.5, this.s.rate * 1.6); }
  /** add n samples to both sides */
  add(l: Float32Array, r: Float32Array, luck: number, ease: number): void {
    if (this.gain < 0.0004 && this.want === 0) return;
    const d = this.s.data, end = d.length - 1, step = (this.pitch * this.s.rate) / this.sr, long = this.long(), swap = long * 0.35;
    let g = this.gain, live = this.live, t = this.t, a = this.pos[live], b = this.pos[1 - live];
    for (let i = 0; i < l.length; i++) {
      g += (this.want - g) * ease;
      let k = a | 0, out = k < end ? d[k] + (d[k + 1] - d[k]) * (a - k) : 0;
      a += step; t += step;
      const left = long - t;
      if (left < swap) {
        if (left + step >= swap) b = this.spot(luck);
        const f = left <= 0 ? STEPS : ((1 - left / swap) * STEPS) | 0; k = b | 0;
        out = out * SIN[STEPS - f] + (k < end ? d[k] + (d[k + 1] - d[k]) * (b - k) : 0) * SIN[f];
        b += step;
        if (left <= 0) { const c = a; a = b; b = c; live = 1 - live; t = swap; }
      }
      out *= g; l[i] += out; r[i] += out;
    }
    this.gain = g; this.live = live; this.t = t; this.pos[live] = a; this.pos[1 - live] = b;
  }
}

interface Voice { s: Shot | null; pos: number; step: number; left: number; gain: number; pan: number; age: number; pass: boolean; closing: number; gap: number; time: number; hold: number; far: number }

export class Player {
  private on: Grains; private off: Grains;
  private loops: Partial<Record<LoopName, Loop>> = {};
  private voices: Voice[] = Array.from({ length: VOICES }, () => ({ s: null, pos: 0, step: 1, left: 0, gain: 0, pan: 0, age: 0, pass: false, closing: 0, gap: 1, time: 0, hold: 0, far: 1 }));
  private lastCut: Partial<Record<ShotName, number>> = {};
  private rpm = 900; private load = 0; private boost = 0; private volume = 0; private turn = 0; private cut = 1;
  private seed = 987654321; private squash = 1;

  private bank: Bank; private sr: number;
  constructor(bank: Bank, sampleRate: number) {
    this.bank = bank; this.sr = sampleRate;
    this.on = new Grains(new Shelf(bank.reels, true), bank.reels); this.off = new Grains(new Shelf(bank.reels, false), bank.reels);
    for (const k of Object.keys(bank.loops) as LoopName[]) this.loops[k] = new Loop(bank.loops[k]!, sampleRate);
  }

  private luck(): number { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0; return (this.seed >>> 0) / 4294967296; }

  private shoot(name: ShotName, amount: number, pan: number, pitch = 1): Voice | null {
    const cuts = this.bank.shots[name]; if (!cuts?.length || amount <= 0) return null;
    // never the same cut twice in a row, and never quite the same pitch or level
    let k = Math.floor(this.luck() * cuts.length); if (cuts.length > 1 && k === this.lastCut[name]) k = (k + 1) % cuts.length;
    this.lastCut[name] = k;
    let v = this.voices[0]; for (const o of this.voices) { if (!o.s) { v = o; break; } if (o.age > v.age) v = o; }
    const s = cuts[k];
    v.s = s; v.pos = 0; v.age = 0; v.pass = false; v.hold = 0; v.left = 1; v.pan = clamp(pan, -1, 1);
    v.step = (pitch * (0.95 + 0.1 * this.luck()) * s.rate) / this.sr; v.gain = amount * (0.82 + 0.36 * this.luck());
    return v;
  }

  event(e: SoundEvent): void {
    if (e.type === 'pop') this.shoot('pop', e.amount, 0);
    else if (e.type === 'shift') this.shoot('shift', e.amount, 0);
    else if (e.type === 'blow') this.shoot('blow', e.amount, 0);
    else if (e.type === 'glass') this.shoot('glass', e.amount, e.pan);
    else if (e.type === 'hit') {
      // light touches and real crashes are different recordings; hard ones shed parts too
      if (e.amount < 0.45) this.shoot('bump', 0.4 + e.amount, e.pan);
      else { this.shoot('crash', e.amount, e.pan, 1.12 - 0.2 * e.amount); this.shoot('bump', e.amount * 0.6, e.pan, 0.8); if (e.amount > 0.7) this.shoot('part', 0.5 * e.amount, e.pan); }
    } else if (e.type === 'horn') {
      const v = this.shoot('horn', e.amount, e.pan); if (!v) return;
      if (v.s!.hz && e.tone) v.step = (clamp(e.tone / v.s!.hz, 0.7, 1.4) * v.s!.rate) / this.sr;
      v.hold = e.length * this.sr;
    } else {
      const closing = e.tone || 20, gap = Math.max(EAR, e.length || 2), v = this.shoot('pass', e.amount, e.pan); if (!v) return;
      const s = v.s!; v.pass = true; v.closing = closing; v.gap = gap; v.pan = Math.sign(e.pan) || 1;
      if (s.peak !== undefined) {
        // a real pass has its own fall in pitch: play it faster or slower instead, with the closest moment now
        v.step = (clamp(closing / (s.speed ?? 25), 0.75, 1.35) * s.rate) / this.sr;
        const lead = 0.12 * this.sr * v.step; v.pos = Math.max(0, s.peak - lead); v.time = -0.12;
      } else v.time = -0.25;
    }
  }

  /** One voice: returns the sample, sets the side in v.pan for passes. */
  private voice(v: Voice): number {
    const s = v.s!, d = s.data, i = Math.floor(v.pos);
    if (i + 1 >= d.length) { v.s = null; return 0; }
    let g = Math.min(1, v.age / 60), step = v.step; // a millisecond to open: no click when a cut starts mid-sound
    const x = d[i] + (d[i + 1] - d[i]) * (v.pos - i);
    if (v.pass) {
      v.time += 1 / this.sr;
      const along = v.closing * v.time, far = (v.far = Math.sqrt(along * along + v.gap * v.gap));
      if (s.peak === undefined) { // steady recording: work out the change of pitch and level as it goes by
        step *= SOUND / (SOUND + (v.closing * along) / far);
        g *= v.gap / far; if (v.time > 1.4) { v.left -= 1 / (0.2 * this.sr); }
      }
      g *= Math.min(1, v.age / (0.05 * this.sr));
    }
    if (v.hold > 0) {
      const l = s.loop; if (l && v.pos >= l[1]) v.pos -= l[1] - l[0];
      if (v.age > v.hold) v.left -= 1 / (0.07 * this.sr);
    }
    const tail = (d.length - v.pos) / (0.01 * s.rate); if (tail < 1) g *= tail;
    v.pos += step; v.age++;
    if (v.left <= 0) { v.s = null; return 0; }
    return x * g * v.gain * v.left;
  }

  /** p: see PARAMS in dsp.ts */
  render(left: Float32Array, right: Float32Array, p: ArrayLike<number>): void {
    const n = left.length, sr = this.sr, L = this.loops;
    const slow = 1 - Math.exp(-1 / (sr * 0.006)), pedal = 1 - Math.exp(-1 / (sr * 0.018)), ease = 1 - Math.exp(-1 / (sr * 0.06));
    const speed = p[2], sp = clamp(speed / 60, 0, 1.4), limit = (p[8] || 0) > 0.4;
    if (L.road) { L.road.want = Math.min(1, sp * 1.1) * 0.5; L.road.pitch = 0.75 + 0.45 * sp; }
    if (L.spray) { L.spray.want = clamp((speed - 8) / 35, 0, 1) * 0.35 * (p[9] || 0); L.spray.pitch = 0.85 + 0.25 * sp; }
    if (L.wind) { L.wind.want = sp * sp * 0.55; L.wind.pitch = 0.8 + 0.35 * sp; }
    if (L.squeal) { L.squeal.want = clamp(p[3], 0, 1.5) * 0.5; L.squeal.pitch = 0.9 + 0.15 * clamp(p[3], 0, 1); }
    if (L.scrape) { L.scrape.want = clamp(p[4], 0, 1.5) * 0.6; }
    if (L.limiter) L.limiter.want = limit ? 0.7 : 0;
    for (let i = 0; i < n; i++) {
      this.rpm += (p[0] - this.rpm) * slow; this.load += (p[1] - this.load) * pedal;
      this.boost += ((p[7] || 0) - this.boost) * ease;
      const rpm = Math.max(400, this.rpm);
      // cuts last long enough to hold several turns, and a new one starts halfway through the last
      const turns = Math.max(2, Math.round((rpm / 60) * 0.045)), before = this.turn;
      this.turn += rpm / 60 / sr;
      if (this.turn >= turns) {
        this.turn -= Math.floor(this.turn);
        const late = this.turn / (rpm / 60 / sr);
        this.on.start(rpm, sr, this.luck(), late); this.off.start(rpm, sr, this.luck(), late);
      } else if (before === 0) { this.on.start(rpm, sr, this.luck(), 0); this.off.start(rpm, sr, this.luck(), 0); }
      const grow = rpm / 60 / sr / (2 * turns), a = clamp(this.load, 0, 1), high = rpm / 8000;
      let eng = this.on.sample(grow) * Math.sqrt(a) * (0.6 + 0.25 * high + 0.25 * this.boost) + this.off.sample(grow) * Math.sqrt(1 - a) * (0.32 + 0.3 * high);
      if (L.limiter && limit) { this.cut += (0.35 - this.cut) * slow; } else this.cut += (1 - this.cut) * slow;
      eng *= this.cut;
      left[i] = right[i] = eng;
    }
    if (L.spool) { L.spool.want = this.boost * this.boost * 0.16; L.spool.pitch = 0.55 + 0.6 * this.boost * clamp((this.rpm / 8000) * 1.4, 0.4, 1); L.spool.add(left, right, this.luck(), ease); }
    for (let k = 0; k < LOOPS.length; k++) L[LOOPS[k]]?.add(left, right, this.luck(), ease);
    for (let k = 0; k < VOICES; k++) {
      const v = this.voices[k]; if (!v.s) continue;
      let gl = Math.sqrt(1 - v.pan), gr = Math.sqrt(1 + v.pan);
      for (let i = 0; i < n && v.s; i++) {
        const x = this.voice(v);
        if (v.pass) { const pan = v.pan * (v.gap / v.far); gl = Math.sqrt(1 - pan); gr = Math.sqrt(1 + pan); }
        left[i] += x * gl; right[i] += x * gr;
      }
    }
    for (let i = 0; i < n; i++) {
      // turn the whole mix down for a moment instead of clipping it
      this.volume += (p[6] - this.volume) * ease;
      const vol = this.volume * this.volume * 1.5, l = left[i] * vol, r = right[i] * vol;
      const top = Math.max(Math.abs(l), Math.abs(r));
      const need = top > 0.9 ? 0.9 / top : 1;
      this.squash = need < this.squash ? need : this.squash + (1 - this.squash) * 0.00012;
      left[i] = l * this.squash; right[i] = r * this.squash;
    }
  }
}
const LOOPS: LoopName[] = ['limiter', 'road', 'spray', 'wind', 'squeal', 'scrape'];
