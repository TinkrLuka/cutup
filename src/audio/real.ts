import { Filter, type Random } from './engine.ts';

/** How loud each part of the hearing range is, moment by moment. One letter per value: 'a' silent, then louder. */
export interface Shape { rows: string[] }
export const CENTRES = [45, 70, 110, 170, 260, 400, 600, 900, 1350, 2000, 3000, 4400, 6500, 9500];
/** moments, in seconds after the first touch: every 6 ms through the bang, then wider and wider */
export const TIMES: number[] = []; for (let t = 0, d = 0.006; t < 2.3; t += d) { TIMES.push(t); if (t > 0.24) d *= 1.11; }
const LETTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', DB = 1.2;
export const letter = (db: number): string => LETTERS[Math.max(0, Math.min(61, Math.round(61 + db / DB)))];
const level = (c: string): number => { const k = LETTERS.indexOf(c); return k <= 0 ? 0 : 10 ** (((k - 61) * DB) / 20); };

/** Noise shaped like a measured sound: the same build-up, colours and fading, but new noise and small differences every time. */
export class Shaped {
  private table: Float32Array[]; private n = CENTRES.length; private f: Float32Array; private a = CENTRES.map(() => new Filter()); private b = CENTRES.map(() => new Filter()); private now = new Float32Array(CENTRES.length); private gain = new Float32Array(CENTRES.length).fill(1);
  private t = 9; private k = 0; private pace = 1; private amp = 0; private rnd: Random; private dt: number;
  constructor(shape: Shape, sr: number, rnd: Random) { this.rnd = rnd; this.dt = 1 / sr; this.table = shape.rows.map((r) => Float32Array.from(r, level)); this.f = Float32Array.from(CENTRES, (hz) => 2 * Math.sin((Math.PI * hz) / sr)); }
  get busy(): boolean { return this.t < TIMES[TIMES.length - 1]; }
  /** `dull`: how much of the top is missing, dB per step up; `loose`: how different from the measured one, 0 = same */
  start(amp: number, pace = 1, dull = 0, loose = 1): void {
    this.t = 0; this.k = 0; this.amp = amp; this.pace = pace * (1 + 0.16 * loose * this.rnd.next()); let drift = 0;
    for (let i = 0; i < this.n; i++) { drift = 0.6 * drift + 2.2 * loose * this.rnd.next(); this.gain[i] = 10 ** ((drift - dull * Math.max(0, i - 5)) / 20); }
  }
  sample(): number {
    if (!this.busy) return 0; this.t += this.dt * this.pace; while (this.k < TIMES.length - 2 && this.t >= TIMES[this.k + 1]) this.k++;
    const { k } = this, u = Math.min(1, (this.t - TIMES[k]) / (TIMES[k + 1] - TIMES[k])); let s = 0;
    for (let i = 0; i < this.n; i++) {
      const row = this.table[i], f = this.f[i], v = row[k] + (row[k + 1] - row[k]) * u; this.now[i] += (v - this.now[i]) * 0.03;
      this.a[i].run(this.rnd.next(), f, 0.45); this.b[i].run(this.a[i].band, f, 0.45); s += (this.b[i].band * this.now[i] * this.gain[i]) / Math.sqrt(f);
    }
    return s * this.amp * Math.min(1, (TIMES[TIMES.length - 1] - this.t) / 0.6);
  }
}

// Measured from a real Peugeot 406 hitting a real Ford Ka: "Car Crash_EXT.wav" by PauliusI, Freesound 346299, CC0.
// Only these levels were taken, with tools/sound/copy.ts. The recording itself is not in the game.
export const CRASH: Shape = { rows: [
  'LQ0Z5360XQKFyoidcovNRUSRCyzCFIGFCxvnmbbbbbbbbbbbbbbhBbvBtJAECBuBBqtbtfbjbbf',
  'jUYMAqbbbntwwuovBNXWVUUVTNCngfdbbbkuCFCBFNQRLzDKQNABMMMEwqFyGmyenxsytqurAhq',
  'jnTVPNPLzwBPY6YGCDO00GvCJKIxdPRKICrrDHuOHntDEbNCbbtGPJHMKtHFHpBADvBoxwzvvvw',
  'PQV3IbCS8SCOUIPJY982UFwwqESEoNWExWQBnclNTCihEMJNEItNCuLDHFCGLyEFDuzzvrCqvqz',
  '0H10LAUFZ3SGK3WS5KUX90UEbbDGbOJqJCblODMKEKNLuDNmLnJBqFvKtxtDBxDyBvxyxtzntqv',
  'RLYWURZXKNRRYKM5Q2SVYDOIOOEGDlwnOQrDvprjLJCrsODMvIDEGDEFGmxDAyzzrztCsrApoow',
  'BDXXM0WUV25UP424AMORVTHDJAHIQHHzJBuyODCwNFSGIKMMLHIKFGFGFxyzAxwBsyswnozwvqz',
  'EAZVO00R0613ZWYPIQPQVVtKPJPNKPJLRHSQNRMIPLPMVHIMMPwLNHIFEFExBAzCxxuytqBurqu',
  'jFG842W2R0V5ZXUSPGLKJNGNLLPOJLGPLFHINLHPRKOGGOIPJKIKHJFLEADuzzyyxwxysnBtwpu',
  'bQQU0X42VYVZNTJOODGNRDOJJDEGGCIKNKKHINJEGKKHHIGDJBEHKFFAByvAsvvwutnxroDtspq',
  'bLOUUWV0XTOOPSLHIHHHLKGECDFyJIGMLEHJIMJHFJHGHDHIHGCIFFCEzAxwvttvorotqnttqom',
  'bIOPTQVTRRPLNOIHDGHIFyLvBCCBFFCDGFHGGBAHFGFEFDEEHEEADBCCyxvxuvwvqqorokqplil',
  'bJJKOPMRPJLMKIDFFCDFDCxwzxwwDCzCAzzCCABABAzAAxxyzyvzAxywvtrvtponkkfnlihifhc',
  'byzDFEJJEFEBBCuonqBxqqvmoojnptpsmorpnpnrossrpqsqqprsqqromjinmhhgbbbcbbbbbbb',
] };
