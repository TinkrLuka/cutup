//! Sliding rubber, ported line by line from browser/src/audio/tires.ts.
use crate::engine::{Filter, Random, tune};

/// How one kind of sliding sounds. Rubber sticks and lets go hundreds of times a second: `hz` is how often.
pub struct Slide { hz: f64, rise: f64, wander: f64, dirt: f64, howl: f64, tear: f64, tear_hz: f64, low: f64, hop: f64, hop_hz: f64, gain: f64 }

/// front tires pushed a little past their grip in a corner
pub const CORNER: Slide = Slide { hz: 680.0, rise: 190.0, wander: 900.0, dirt: 0.35, howl: 1.0, tear: 0.8, tear_hz: 1250.0, low: 0.0, hop: 0.0, hop_hz: 9.0, gain: 0.13 };
/// the tail out, part one: the rubber itself
pub const HOWL: Slide = Slide { hz: 610.0, rise: 150.0, wander: 800.0, dirt: 0.32, howl: 1.15, tear: 0.35, tear_hz: 1400.0, low: 0.0, hop: 0.45, hop_hz: 3.2, gain: 0.17 };
/// part two: tread tearing off and smoke
pub const DRIFT: Slide = Slide { hz: 505.0, rise: 120.0, wander: 700.0, dirt: 0.5, howl: 0.45, tear: 1.25, tear_hz: 1050.0, low: 0.85, hop: 0.3, hop_hz: 7.0, gain: 0.13 };
/// wheels locked by the brake: one long steady scream
pub const LOCK: Slide = Slide { hz: 930.0, rise: 90.0, wander: 420.0, dirt: 0.25, howl: 1.15, tear: 0.9, tear_hz: 2100.0, low: 0.35, hop: 0.4, hop_hz: 19.0, gain: 0.15 };

struct Side { p: f64, hz: f64, jit: f64, f: Filter, f2: Filter }
pub struct Rubber { kind: Slide, sr: f64, amount: f64, hop_at: f64, hop_now: f64, hop_to: f64, rumble: Filter, tone: f64, side: [Side; 2] }

impl Rubber {
    pub fn new(kind: Slide, sr: f64) -> Self {
        let side = |k: f64| Side { p: 0.4 * k, hz: 500.0, jit: 0.0, f: Filter::default(), f2: Filter::default() };
        Rubber { kind, sr, amount: 0.0, hop_at: 0.0, hop_now: 1.0, hop_to: 1.0, rumble: Filter::default(), tone: 1.0, side: [side(0.0), side(1.0)] }
    }

    /// `want`: how hard it slides, 0..1.3. `lift` moves the pitch, 1 = normal.
    pub fn sample(&mut self, rnd: &Random, want: f64, wet: f64, lift: f64) -> f64 {
        self.amount += (want - self.amount) * if want > self.amount { 0.0009 } else { 0.0004 };
        if self.amount < 0.003 { return 0.0; }
        let c = &self.kind; let sr = self.sr; let s = self.amount.min(1.3); let dt = 1.0 / sr;
        self.hop_at -= dt; if self.hop_at <= 0.0 { self.hop_at = (0.5 + rnd.unit()) / c.hop_hz; self.hop_to = 1.0 - c.hop * rnd.unit(); }
        self.hop_now += (self.hop_to - self.hop_now) * 0.002; self.tone += (lift - self.tone) * 0.001;
        let mut t = 0.0;
        for k in 0..2 {
            let w = &mut self.side[k]; let x = rnd.next();
            w.jit += (x - w.jit) * 0.02; w.hz += (c.hz * (if k == 1 { 0.91 } else { 1.09 }) * self.tone + c.rise * s + w.jit * c.wander + (self.hop_now - 1.0) * 90.0 - w.hz) * 0.02;
            w.p += w.hz * dt; if w.p >= 1.0 { w.p -= 1.0; }
            let saw = if w.p < 0.82 { w.p / 0.82 } else { (1.0 - w.p) / 0.18 };
            w.f.run(saw - 0.5 + x * c.dirt, tune(w.hz * 1.9, sr), 0.4); w.f2.run(x, tune(c.tear_hz * (0.85 + 0.25 * s), sr), 0.6);
            t += w.f.band * 0.5 * c.howl * (1.0 - 0.55 * wet) + w.f2.band * 0.5 * c.tear * (1.0 + 0.8 * wet);
        }
        if c.low != 0.0 { self.rumble.run(rnd.next(), tune(170.0, sr), 0.6); t += self.rumble.band * c.low * 1.6; }
        t * s * (0.5 + 0.5 * s) * self.hop_now * c.gain * 1.25
    }
}
