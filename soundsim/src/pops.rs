//! Fuel burning in the hot exhaust, ported line by line from browser/src/audio/pops.ts.
use crate::engine::{Filter, Random, round, tune};
use crate::grit::{DRY, Grit, body, slow};

pub struct Pops { sr: f64, grit: Grit, wait: [f32; 20], amp: [f32; 20], long: [f32; 20], count: usize, t: f64, size: f64, secs: f64, pipe: Filter }

impl Pops {
    pub fn new(sr: f64) -> Self { Pops { sr, grit: Grit::new(sr), wait: [0.0; 20], amp: [0.0; 20], long: [0.0; 20], count: 0, t: 1.0, size: 0.0, secs: 0.001, pipe: Filter::default() } }

    fn add(&mut self, at: f64, amp: f64, long: f64) { let c = self.count; self.wait[c] = at as f32; self.amp[c] = amp as f32; self.long[c] = long as f32; self.count += 1; }
    /// `single`: one bang for a gear change, else a run of them as you lift
    pub fn fire(&mut self, rnd: &Random, amount: f64, single: bool) {
        if amount < 0.12 { return; }
        let a = amount.min(1.5); let long = 0.0012; self.count = 0;
        if single { self.add(0.004, a, long); if rnd.unit() < 0.6 { let (t, s) = (rnd.from(0.05, 0.09), a * rnd.from(0.3, 0.6)); self.add(t, s, long); } return; }
        let n = round(3.0 + 4.0 * a) as usize; let mut t = rnd.from(0.03, 0.08);
        for k in 0..n { // the first ones are the strongest, then it runs out of fuel
            let amp = a * rnd.from(0.55, 1.0) * (1.0 - (0.5 * k as f64) / n as f64); let l = long * rnd.from(0.8, 1.25);
            self.add(t, amp, l); t += if rnd.unit() < 0.3 { rnd.from(0.035, 0.05) } else { rnd.from(0.075, 0.17) };
        }
    }
    pub fn sample(&mut self, rnd: &Random) -> f64 {
        let sr = self.sr; let dt = 1.0 / sr; let mut s = 0.0;
        for k in 0..self.count {
            if self.wait[k] <= 0.0 { continue; }
            // the browser compares before it rounds to 32 bits
            let left = self.wait[k] as f64 - dt; self.wait[k] = left as f32; if left > 0.0 { continue; }
            let a = self.amp[k] as f64; let deep = self.long[k] as f64 / 0.0012; self.size = a; self.secs = self.long[k] as f64; self.t = 0.0; let g = &mut self.grit;
            g.add(0.0003, 1500.0 / deep, 1.2, 0.0045 * deep, 0.55 * a, DRY); g.add(0.001, 420.0 / deep.sqrt(), 0.8, 0.012 * deep, 0.5 * a, body(0.5)); g.add(0.001, 125.0, 0.8, 0.028 * deep, 0.5 * a * deep, slow(0.9, 0.001)); g.add(0.02, 800.0, 1.2, 0.03, 0.07 * a, slow(0.0, 0.006));
        }
        if self.t < 0.02 {
            self.t += dt; let x = self.t / self.secs; let shock = if x < 1.0 { 1.0 - 2.0 * x } else if x < 1.6 { -(1.6 - x) / 0.6 } else { 0.0 };
            self.pipe.run(shock * self.size * (0.95 + 0.05 * rnd.next()), tune(5200.0, sr), 1.2); s = self.pipe.low * 0.75;
        }
        self.grit.sample(rnd); s + self.grit.l
    }
}
