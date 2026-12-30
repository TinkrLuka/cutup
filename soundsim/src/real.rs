//! Noise shaped like a measured crash, ported line by line from browser/src/audio/real.ts: the same build-up, colours and
//! fading, but new noise and small differences every time.
use crate::engine::{Filter, Random};
use std::f64::consts::PI;

const BANDS: usize = 14;
pub const CENTRES: [f64; BANDS] = [45.0, 70.0, 110.0, 170.0, 260.0, 400.0, 600.0, 900.0, 1350.0, 2000.0, 3000.0, 4400.0, 6500.0, 9500.0];
const LETTERS: &str = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const DB: f64 = 1.2;

/// moments, in seconds after the first touch: every 6 ms through the bang, then wider and wider
fn times() -> Vec<f64> {
    let (mut out, mut t, mut d) = (Vec::new(), 0.0, 0.006);
    while t < 2.3 { out.push(t); if t > 0.24 { d *= 1.11; } t += d; }
    out
}
fn level(c: char) -> f64 { let k = LETTERS.find(c).unwrap_or(0); if k == 0 { 0.0 } else { 10f64.powf(((k as f64 - 61.0) * DB) / 20.0) } }

pub struct Shaped { table: Vec<Vec<f32>>, times: Vec<f64>, f: [f32; BANDS], a: [Filter; BANDS], b: [Filter; BANDS], now: [f32; BANDS], gain: [f32; BANDS], t: f64, k: usize, pace: f64, amp: f64, dt: f64 }

impl Shaped {
    pub fn new(sr: f64) -> Self {
        let f = Filter::default();
        Shaped { table: CRASH.iter().map(|r| r.chars().map(|c| level(c) as f32).collect()).collect(), times: times(), f: CENTRES.map(|hz| (2.0 * ((PI * hz) / sr).sin()) as f32), a: [f; BANDS], b: [f; BANDS], now: [0.0; BANDS], gain: [1.0; BANDS], t: 9.0, k: 0, pace: 1.0, amp: 0.0, dt: 1.0 / sr }
    }
    fn end(&self) -> f64 { self.times[self.times.len() - 1] }
    pub fn busy(&self) -> bool { self.t < self.end() }
    /// `dull`: how much of the top is missing, dB per step up; `loose`: how different from the measured one, 0 = same
    pub fn start(&mut self, rnd: &Random, amp: f64, pace: f64, dull: f64, loose: f64) {
        self.t = 0.0; self.k = 0; self.amp = amp; self.pace = pace * (1.0 + 0.16 * loose * rnd.next()); let mut drift = 0.0;
        for i in 0..BANDS { drift = 0.6 * drift + 2.2 * loose * rnd.next(); self.gain[i] = 10f64.powf((drift - dull * (i as f64 - 5.0).max(0.0)) / 20.0) as f32; }
    }
    pub fn sample(&mut self, rnd: &Random) -> f64 {
        if !self.busy() { return 0.0; }
        let n = self.times.len();
        self.t += self.dt * self.pace; while self.k < n - 2 && self.t >= self.times[self.k + 1] { self.k += 1; }
        let k = self.k; let u = ((self.t - self.times[k]) / (self.times[k + 1] - self.times[k])).min(1.0); let mut s = 0.0;
        for i in 0..BANDS {
            let row = &self.table[i]; let f = self.f[i] as f64; let v = row[k] as f64 + (row[k + 1] as f64 - row[k] as f64) * u; self.now[i] = (self.now[i] as f64 + (v - self.now[i] as f64) * 0.03) as f32;
            self.a[i].run(rnd.next(), f, 0.45); self.b[i].run(self.a[i].band, f, 0.45); s += (self.b[i].band * self.now[i] as f64 * self.gain[i] as f64) / f.sqrt();
        }
        s * self.amp * ((self.end() - self.t) / 0.6).min(1.0)
    }
}

// Levels measured from a real crash recording that is free for any use (see browser/src/audio/real.ts). The recording
// itself is not in the game.
const CRASH: [&str; BANDS] = [
    "LQ0Z5360XQKFyoidcovNRUSRCyzCFIGFCxvnmbbbbbbbbbbbbbbhBbvBtJAECBuBBqtbtfbjbbf",
    "jUYMAqbbbntwwuovBNXWVUUVTNCngfdbbbkuCFCBFNQRLzDKQNABMMMEwqFyGmyenxsytqurAhq",
    "jnTVPNPLzwBPY6YGCDO00GvCJKIxdPRKICrrDHuOHntDEbNCbbtGPJHMKtHFHpBADvBoxwzvvvw",
    "PQV3IbCS8SCOUIPJY982UFwwqESEoNWExWQBnclNTCihEMJNEItNCuLDHFCGLyEFDuzzvrCqvqz",
    "0H10LAUFZ3SGK3WS5KUX90UEbbDGbOJqJCblODMKEKNLuDNmLnJBqFvKtxtDBxDyBvxyxtzntqv",
    "RLYWURZXKNRRYKM5Q2SVYDOIOOEGDlwnOQrDvprjLJCrsODMvIDEGDEFGmxDAyzzrztCsrApoow",
    "BDXXM0WUV25UP424AMORVTHDJAHIQHHzJBuyODCwNFSGIKMMLHIKFGFGFxyzAxwBsyswnozwvqz",
    "EAZVO00R0613ZWYPIQPQVVtKPJPNKPJLRHSQNRMIPLPMVHIMMPwLNHIFEFExBAzCxxuytqBurqu",
    "jFG842W2R0V5ZXUSPGLKJNGNLLPOJLGPLFHINLHPRKOGGOIPJKIKHJFLEADuzzyyxwxysnBtwpu",
    "bQQU0X42VYVZNTJOODGNRDOJJDEGGCIKNKKHINJEGKKHHIGDJBEHKFFAByvAsvvwutnxroDtspq",
    "bLOUUWV0XTOOPSLHIHHHLKGECDFyJIGMLEHJIMJHFJHGHDHIHGCIFFCEzAxwvttvorotqnttqom",
    "bIOPTQVTRRPLNOIHDGHIFyLvBCCBFFCDGFHGGBAHFGFEFDEEHEEADBCCyxvxuvwvqqorokqplil",
    "bJJKOPMRPJLMKIDFFCDFDCxwzxwwDCzCAzzCCABABAzAAxxyzyvzAxywvtrvtponkkfnlihifhc",
    "byzDFEJJEFEBBCuonqBxqqvmoojnptpsmorpnpnrossrpqsqqprsqqromjinmhhgbbbcbbbbbbb",
];
