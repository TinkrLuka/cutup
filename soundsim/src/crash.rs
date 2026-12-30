//! Metal, plastic and glass, ported line by line from browser/src/audio/crash.ts.
use crate::engine::{Filter, Random, tune};
use crate::grit::{DRY, Grit, body, slow};
use crate::real::Shaped;

/// One part of the noise of two cars folding: its colour, how long it lasts, how unevenly it comes, when it starts.
struct Layer { hz: f64, wide: f64, gain: f64, secs: f64, rough: f64, late: f64 }
const fn layer(hz: f64, wide: f64, gain: f64, secs: f64, rough: f64, late: f64) -> Layer { Layer { hz, wide, gain, secs, rough, late } }
const SMASH: [Layer; 6] = [layer(48.0, 0.8, 2.9, 0.1, 0.1, 0.0), layer(130.0, 0.9, 1.9, 0.1, 0.3, 0.001), layer(380.0, 1.1, 1.0, 0.12, 0.6, 0.003), layer(1000.0, 1.2, 0.42, 0.09, 0.8, 0.002), layer(2600.0, 1.3, 0.1, 0.05, 0.8, 0.0), layer(600.0, 1.3, 0.12, 0.35, 0.9, 0.08)];

/// The body of a hard crash: one torn roar in layers, not a row of separate clicks.
struct Smash { sr: f64, f: [Filter; 6], env: [f32; 6], at: [f32; 6], fast: [f32; 6], fast_to: [f32; 6], hold: [f32; 6], stretch: f64, live: f64 }
impl Smash {
    fn new(sr: f64) -> Self { let z = [0f32; 6]; Smash { sr, f: [Filter::default(); 6], env: z, at: z, fast: z, fast_to: z, hold: z, stretch: 1.0, live: 0.0 } }
    /// `deep`, `rest`: how much of each layer, the deep ones and the others
    fn start(&mut self, rnd: &Random, a: f64, deep: f64, rest: f64) {
        self.stretch = (0.6 + 0.5 * a) * (0.85 + 0.3 * rnd.unit()); self.live = 2.4;
        for k in 0..6 { self.at[k] = (SMASH[k].late * (0.8 + 0.4 * rnd.unit())) as f32; self.env[k] = (self.env[k] as f64).max((if k < 2 { deep } else { rest }) * a * a * (0.85 + 0.3 * rnd.unit())) as f32; }
    }
    fn sample(&mut self, rnd: &Random) -> f64 {
        if self.live <= 0.0 { return 0.0; }
        let sr = self.sr; let dt = 1.0 / sr; self.live -= dt; let mut s = 0.0;
        for k in 0..6 {
            if self.at[k] > 0.0 { self.at[k] = (self.at[k] as f64 - dt) as f32; continue; }
            if (self.env[k] as f64) < 0.0005 { continue; }
            let c = &SMASH[k];
            // folding is uneven at every scale: long heaves with quick tearing on top
            self.hold[k] = (self.hold[k] as f64 - dt) as f32;
            if self.hold[k] <= 0.0 { self.hold[k] = (0.0015 + 0.02 * rnd.unit().powf(3.0)) as f32; self.fast_to[k] = (1.0 - c.rough + c.rough * 1.9 * rnd.unit().powf(1.6)) as f32; }
            self.fast[k] = (self.fast[k] as f64 + (self.fast_to[k] as f64 - self.fast[k] as f64) * 0.02) as f32;
            let f = tune(c.hz, sr); self.f[k].run(rnd.next() * self.env[k] as f64 * self.fast[k] as f64, f, c.wide); s += self.f[k].band * c.gain * (c.wide / f).sqrt().min(7.0) * 0.62; self.env[k] = (self.env[k] as f64 * (1.0 - dt / (c.secs * self.stretch))) as f32;
        }
        s
    }
}

pub struct Wreck {
    real: [Shaped; 2], smash: Smash, turn: usize, sr: f64, grit: Grit, bits: Grit,
    cubes: f64, cubes_long: f64, burst: f64, burst_f: Filter, flurry: f64, crackle: f64,
    rub: f64, rough: f64, rough_to: f64, hold: f64, skin: Filter, bite: Filter, shriek: Filter, grind: Filter, bite_hz: f64, shriek_hz: f64, bite_to: f64, shriek_to: f64,
}
impl Wreck {
    pub fn new(sr: f64) -> Self {
        let f = Filter::default();
        Wreck { real: [Shaped::new(sr), Shaped::new(sr)], smash: Smash::new(sr), turn: 0, sr, grit: Grit::new(sr), bits: Grit::new(sr), cubes: 0.0, cubes_long: 0.2, burst: 0.0, burst_f: f, flurry: 1.0, crackle: 0.0,
            rub: 0.0, rough: 0.0, rough_to: 0.0, hold: 0.0, skin: f, bite: f, shriek: f, grind: f, bite_hz: 1700.0, shriek_hz: 3300.0, bite_to: 1700.0, shriek_to: 3300.0 }
    }

    pub fn hit(&mut self, rnd: &Random, amount: f64) {
        let a = amount.min(1.2); let grit = &mut self.grit; let u = rnd.unit();
        if a < 0.45 {
            grit.add(0.0, 58.0 + 18.0 * u, 0.9, 0.05 + 0.05 * a, 0.5 * a + 0.75 * a * a, slow(1.2, 0.002)); grit.add(0.002, 150.0 + 50.0 * u, 1.0, 0.03 + 0.025 * a, 0.55 * a + 0.35 * a * a, slow(0.8, 0.001));
            // a nudge: the plastic bumper gives, knocks on what is behind it and creaks back
            let b = 0.5 + a; grit.add(0.0, 520.0 + 160.0 * u, 0.7, 0.012, 0.42 * b, body(0.5)); grit.add(0.003, 1500.0 + 500.0 * u, 1.1, 0.005, 0.3 * b, DRY); grit.add(0.028 + 0.02 * u, 380.0 + 120.0 * u, 0.8, 0.014, 0.24 * b, body(0.5));
            let mut t = 0.05;
            for k in 0..7 { t += 0.008 + 0.022 * rnd.unit(); grit.add(t, 900.0 + 1500.0 * rnd.unit(), 0.9, 0.003, 0.11 * b * (1.0 - k as f64 / 8.0), DRY); }
            return;
        }
        // a softer hit is quieter, shorter and duller. Two can overlap; a third takes over the one that is further along
        self.smash.start(rnd, a, 0.62, 0.3);
        let k = self.real.iter().position(|s| !s.busy()).unwrap_or(self.turn); self.turn = 1 - k;
        self.real[k].start(rnd, 0.95 * a * a.sqrt(), 1.0 + 0.9 * (1.0 - a).max(0.0), 1.3 + 1.1 * (1.0 - a).max(0.0), 1.0);
    }

    /// `pane`: 0 = a side window bursts into cubes, 1 = a windscreen cracks but holds, 2 = a lamp or mirror
    pub fn shatter(&mut self, rnd: &Random, amount: f64, pane: i32) {
        let a = amount.min(1.2); let bits = &mut self.bits;
        if pane == 1 { // two sheets with plastic between: a dull crunch and cracks running out, nothing falls
            bits.add(0.0, 700.0, 1.0, 0.018, 0.4 * a, body(0.6)); bits.add(0.002, 2600.0, 1.2, 0.007, 0.42 * a, DRY); self.crackle = self.crackle.max(a); return;
        }
        if pane == 2 { bits.add(0.0, 3000.0, 1.0, 0.005, 0.4 * a, DRY); bits.add(0.001, 1100.0, 0.9, 0.009, 0.25 * a, DRY); self.cubes = self.cubes.max(0.35 * a); self.cubes_long = 0.09 + 0.08 * rnd.unit(); return; }
        // a side window: a pop as the tension lets go, then a rush of dull little cubes
        bits.add(0.0, 420.0, 1.0, 0.012, 0.45 * a, body(0.6)); self.burst = self.burst.max(a); self.cubes = self.cubes.max(a); self.cubes_long = 0.24 + 0.24 * rnd.unit();
    }

    /// `scrape`: how hard something drags
    pub fn sample(&mut self, rnd: &Random, scrape: f64) -> f64 {
        let sr = self.sr; let dt = 1.0 / sr; let mut out = 0.0;
        if scrape > 0.003 || self.rub > 0.002 { // steel over a rough road: grabs and slips, never two moments alike
            self.hold -= dt;
            if self.hold <= 0.0 {
                self.hold = 0.006 + 0.05 * rnd.unit().powf(2.0); self.rough_to = 0.25 + 0.75 * rnd.unit();
                if rnd.unit() < 0.3 { self.bite_to = 1100.0 + 1300.0 * rnd.unit(); self.shriek_to = 2600.0 + 1700.0 * rnd.unit(); }
                if scrape > 0.05 && rnd.unit() < 0.35 { let hz = 350.0 + 900.0 * rnd.unit(); self.grit.add(0.0, hz, 0.7, 0.005, scrape * 0.22 * rnd.unit(), body(0.4)); }
            }
            self.rough += (self.rough_to - self.rough) * 0.006; self.rub += (scrape - self.rub) * 0.0015; self.bite_hz += (self.bite_to - self.bite_hz) * 0.0004; self.shriek_hz += (self.shriek_to - self.shriek_hz) * 0.0004;
            let w = rnd.next(); let k = self.rub * self.rough; self.skin.run(w, tune(620.0, sr), 0.9); self.bite.run(w, tune(self.bite_hz, sr), 0.5); self.shriek.run(rnd.next(), tune(self.shriek_hz, sr), 0.35); self.grind.run(w, tune(150.0, sr), 0.9);
            out += (self.skin.band * 0.42 + self.bite.band * 0.26 * self.rough + self.shriek.band * 0.09 * self.rough * self.rough + self.grind.band * 0.9) * k;
        }
        if self.burst > 0.004 { let w = rnd.next(); self.burst_f.run(w * self.burst, tune(3600.0, sr), 1.1); out += self.burst_f.band * 0.75 + self.burst_f.low * 0.25; self.burst *= 1.0 - dt / 0.02; }
        if self.cubes > 0.012 { // they land in flurries
            if rnd.unit() < 45.0 * dt { self.flurry = 0.2 + 1.3 * rnd.unit(); }
            if rnd.unit() < 1500.0 * (self.cubes * 1.3).min(1.0) * self.flurry * dt {
                let big = rnd.unit().powf(4.0); let hz = 2100.0 + 4200.0 * rnd.unit() - 900.0 * big; let wide = 0.55 + 0.6 * rnd.unit(); let secs = 0.0005 + 0.0018 * rnd.unit();
                self.bits.add(0.0, hz, wide, secs, (0.05 + 0.4 * big) * self.cubes.sqrt(), DRY);
            }
            self.cubes *= 1.0 - dt / self.cubes_long;
        }
        if self.crackle > 0.02 {
            if rnd.unit() < 190.0 * self.crackle * dt { let hz = 1500.0 + 3000.0 * rnd.unit(); let secs = 0.0006 + 0.0016 * rnd.unit(); self.bits.add(0.0, hz, 0.8, secs, self.crackle * (0.06 + 0.34 * rnd.unit().powf(3.0)), DRY); }
            self.crackle *= 1.0 - dt / 0.16;
        }
        out += self.smash.sample(rnd) + self.real[0].sample(rnd) + self.real[1].sample(rnd); self.grit.sample(rnd); self.bits.sample(rnd); out += self.grit.l + self.bits.l;
        (out * 1.05) / (1.0 + out.abs() * 0.5) // heavy blows pile up without a hard edge
    }
}
