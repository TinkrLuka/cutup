//! The siren. In the browser this is a chain of standard sound blocks (browser/src/audio/siren.ts); here are the same
//! blocks, following the Web Audio rules: three waves without overtones above hearing, a hard edge, three filters, an echo.
use crate::engine::TAU;
use std::f64::consts::PI;

const SIZE: usize = 4096;
/// the waves are kept in versions with fewer and fewer overtones, three to the octave
const STEP: f64 = 400.0;

#[derive(Clone, Copy, PartialEq)]
enum Shape { Saw, Square, Triangle }
struct Wave { shape: Shape, first: usize, tables: Vec<Vec<f32>>, scale: f64, low: f64 }
impl Wave {
    fn new(shape: Shape, sr: f64) -> Self {
        let sine: Vec<f64> = (0..SIZE).map(|i| (TAU * i as f64 / SIZE as f64).sin()).collect();
        let table = |partials: usize| -> Vec<f64> {
            let mut t = vec![0.0; SIZE];
            for n in 1..=partials.min(SIZE / 2 - 1) {
                let odd = n & 1 == 1; let p = 2.0 / (n as f64 * PI);
                let b = match shape { Shape::Saw => p * if odd { 1.0 } else { -1.0 }, Shape::Square => if odd { 2.0 * p } else { 0.0 }, Shape::Triangle => if odd { 2.0 * p * p * if (n - 1) >> 1 & 1 == 1 { -1.0 } else { 1.0 } } else { 0.0 } };
                if b != 0.0 { for (i, v) in t.iter_mut().enumerate() { *v += b * sine[(i * n) % SIZE]; } }
            }
            t
        };
        let most = (SIZE / 2) as f64; let scale = 1.0 / table(SIZE / 2).iter().fold(0f64, |m, v| m.max(v.abs()));
        let first = 14; let tables = (first..26).map(|r| table((most * 2f64.powf(-(r as f64) * STEP / 1200.0)) as usize).iter().map(|v| (v * scale) as f32).collect()).collect();
        Wave { shape, first, tables, scale, low: sr / 2.0 / most }
    }
    fn at(&self, phase: f64, hz: f64) -> f64 {
        let _ = (self.shape, self.scale);
        let range = (1.0 + (hz / self.low).log2() * 1200.0 / STEP).max(self.first as f64); let k = (range as usize - self.first).min(self.tables.len() - 2); let mix = (range - (k + self.first) as f64).min(1.0);
        let x = phase * SIZE as f64; let i = x as usize & (SIZE - 1); let j = (i + 1) & (SIZE - 1); let u = x - x.floor();
        let read = |t: &Vec<f32>| t[i] as f64 * (1.0 - u) + t[j] as f64 * u;
        read(&self.tables[k]) * (1.0 - mix) + read(&self.tables[k + 1]) * mix
    }
}

struct Biquad { b: [f64; 3], a: [f64; 2], x: [f64; 2], y: [f64; 2] }
impl Biquad {
    fn new(b: [f64; 3], a: [f64; 3]) -> Self { Biquad { b: b.map(|v| v / a[0]), a: [a[1] / a[0], a[2] / a[0]], x: [0.0; 2], y: [0.0; 2] } }
    /// for these two the standard counts the resonance in dB, and it starts at 1
    fn pass(hz: f64, sr: f64, high: bool) -> Self {
        let w = TAU * hz / sr; let (s, c) = w.sin_cos(); let al = s / (2.0 * 10f64.powf(0.05)); let k = if high { (1.0 + c) / 2.0 } else { (1.0 - c) / 2.0 };
        Biquad::new([k, if high { -2.0 * k } else { 2.0 * k }, k], [1.0 + al, -2.0 * c, 1.0 - al])
    }
    fn peak(hz: f64, q: f64, db: f64, sr: f64) -> Self { let w = TAU * hz / sr; let (s, c) = w.sin_cos(); let al = s / (2.0 * q); let a = 10f64.powf(db / 40.0); Biquad::new([1.0 + al * a, -2.0 * c, 1.0 - al * a], [1.0 + al / a, -2.0 * c, 1.0 - al / a]) }
    fn run(&mut self, x: f64) -> f64 { let y = self.b[0] * x + self.b[1] * self.x[0] + self.b[2] * self.x[1] - self.a[0] * self.y[0] - self.a[1] * self.y[1]; self.x = [x, self.x[0]]; self.y = [y, self.y[0]]; y }
}

/// Where the siren's pitch stands, `time` seconds after it was switched on.
pub fn pitch(time: f64) -> f64 { let t = time % 4.6; let up = 1.0 - (-t * 2.6).exp(); if t < 1.5 { 430.0 + 440.0 * up } else { 430.0 + 440.0 * (1.0 - (-3.9f64).exp()) * (-(t - 1.5) * 0.62).exp() } }

pub struct Siren { sr: f64, waves: [Wave; 3], phase: [f64; 3], hz: [f64; 3], gain: f64, curve: Vec<f32>, low: Biquad, high: Biquad, horn: Biquad, soft: Biquad, line: Vec<f32>, at: usize, quiet: usize }
impl Siren {
    pub fn new(sr: f64) -> Self {
        Siren { sr, waves: [Wave::new(Shape::Saw, sr), Wave::new(Shape::Square, sr), Wave::new(Shape::Triangle, sr)], phase: [0.0; 3], hz: [440.0; 3], gain: 0.0, curve: (0..1024).map(|i| ((i as f64 / 512.0 - 1.0) * 2.6).tanh() as f32).collect(),
            low: Biquad::pass(420.0, sr, true), high: Biquad::pass(3400.0, sr, false), horn: Biquad::peak(1250.0, 1.1, 7.0, sr), soft: Biquad::pass(1500.0, sr, false), line: vec![0.0; (0.19 * sr).round() as usize], at: 0, quiet: usize::MAX / 2 }
    }
    /// Adds the siren to `out`. `loud`: 0 switches it off, the echo rings out.
    pub fn render(&mut self, out: &mut [f32], pitch: f64, loud: f64, on: bool) {
        if on { self.quiet = 0; } else if self.quiet > self.sr as usize * 3 { return; }
        let follow = 1.0 - (-1.0 / (self.sr * 0.03)).exp(); let swell = 1.0 - (-1.0 / (self.sr * if on { 0.04 } else { 0.12 })).exp();
        for o in out.chunks_exact_mut(2) {
            let mut mix = 0.0;
            for i in 0..3 {
                mix += self.waves[i].at(self.phase[i], self.hz[i]) * [0.55, 0.25, 0.4][i]; self.phase[i] = (self.phase[i] + self.hz[i] / self.sr) % 1.0;
                if on { self.hz[i] += (pitch * [1.0, 1.003, 2.0][i] - self.hz[i]) * follow; }
            }
            let v = 0.5 * (mix + 1.0) * 1023.0; let edge = if v <= 0.0 { self.curve[0] as f64 } else if v >= 1023.0 { self.curve[1023] as f64 } else { let k = v as usize; let u = v - k as f64; self.curve[k] as f64 * (1.0 - u) + self.curve[k + 1] as f64 * u };
            let a = self.low.run(edge); let b = self.horn.run(a); let s = self.high.run(b) * self.gain;
            self.gain += (loud * 0.11 - self.gain) * swell;
            // walls and buildings answer
            let back = self.soft.run(self.line[self.at] as f64) * 0.3; self.line[self.at] = (s + back) as f32; self.at = (self.at + 1) % self.line.len();
            let y = s * std::f64::consts::FRAC_1_SQRT_2 + back; o[0] = (o[0] as f64 + y) as f32; o[1] = (o[1] as f64 + y) as f32;
        }
        if !on { self.quiet += out.len() / 2; }
    }
}
