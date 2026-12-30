//! Turns what the car does into the numbers the sound is made from. Ported from browser/src/audio/feed.ts. The sound
//! sliders of the browser game are only there for testing, so they stand at their starting values here.
use crate::synth::{Event, Kind, PARAMS};

const SQUEAL_FROM: f64 = 0.82;
fn clamp01(v: f64) -> f64 { if v < 0.0 { 0.0 } else if v > 1.0 { 1.0 } else { v } }

/// What `step` needs from the car, in this order: speed, beta, brake, throttle, rpm, redline, load, scrape, boost, limiter,
/// nitro, hurt, shifting, lever, dead, downshifts, upshifts, gear, slip of the four wheels, load of the four wheels
pub const CAR: usize = 26;

pub struct Feed { squeal: f64, drift: f64, lock: f64, pads: f64, last_load: f64, last_boost: f64, ups: f64, downs: f64, lever: f64, spun: f64, metal: f64, other: f64, side: f64, fall: f64, dead: bool }
impl Default for Feed { fn default() -> Self { Self::new() } }

impl Feed {
    pub fn new() -> Self { Feed { squeal: 0.0, drift: 0.0, lock: 0.0, pads: 0.0, last_load: 0.0, last_boost: 0.0, ups: 0.0, downs: 0.0, lever: 0.0, spun: 0.0, metal: 0.0, other: 0.0, side: 0.5, fall: 0.0, dead: false } }

    /// Once a picture.
    pub fn step(&mut self, c: &[f64; CAR], volume: f64, dt: f64, wet: f64, out: &mut [f32; PARAMS], play: &mut dyn FnMut(Event)) {
        let [speed, beta, brake, throttle, rpm, redline, load, scrape, boost, limiter, nitro, hurt, shifting, lever, dead, downshifts, upshifts, gear, ..] = *c;
        let (wheel_slip, wheel_load) = (&c[18..22], &c[22..26]); let dead = dead > 0.5;
        let mut play = |kind: Kind, amount: f64, tone: f64| if amount > 0.0 { play(Event { kind, amount, pan: 0.0, tone, length: 0.0 }) };
        let slip = |i: usize| ((wheel_slip[i] - SQUEAL_FROM) * (wheel_load[i] / 2500.0).min(1.0)).max(0.0);
        let front = slip(0).max(slip(1)); let rear = slip(2).max(slip(3)); let moving = clamp01(speed / 7.0 + front.max(rear) * 0.2);
        // which kind of slide is it? tail out or wheels spinning, wheels locked under braking, or a corner taken hard
        let out1 = clamp01((beta.abs() - 0.1) / 0.16); let stop = clamp01((brake - 0.35) * 3.0) * (1.0 - out1); let spin = clamp01((throttle - 0.6) * 4.0) * clamp01(1.4 - speed / 16.0) * (1.0 - stop);
        let away = out1.max(spin); let to = |now: f64, want: f64, up: f64, down: f64| now + (want - now) * (1.0 - (-(if want > now { up } else { down }) * dt).exp());
        let all = front.max(rear);
        // the car's brake and launch help keep the tires just under their limit: there they already chatter, only softer
        let edge = |a: usize, b: usize| 0.5 * clamp01((wheel_slip[a].max(wheel_slip[b]) - 0.45) / 0.25) * clamp01(speed / 5.0);
        self.squeal = to(self.squeal, clamp01(all * 0.75) * moving * (1.0 - away) * (1.0 - stop), 16.0, 9.0);
        self.drift = to(self.drift, (clamp01(0.25 * out1 + rear * 0.6) * moving * away * if rear > 0.0 { 1.0 } else { 0.0 }).max(edge(2, 3) * spin), 12.0, 7.0);
        self.lock = to(self.lock, (clamp01(all * 0.9) * moving).max(edge(0, 1)) * stop, 20.0, 14.0);
        self.pads = to(self.pads, if speed > 0.4 { brake * (1.0 - 0.7 * self.lock) } else { 0.0 }, 14.0, 10.0);
        *out = [rpm, load, speed, clamp01(self.squeal), scrape.max(clamp01(self.metal)), volume, boost, if limiter > 0.5 { 1.0 } else { 0.0 }, wet, self.drift, self.lock, self.pads, nitro, clamp01(hurt), self.other.min(1.2), self.side].map(|v| v as f32);
        let fade = (-6.0 * dt).exp(); self.metal *= fade; self.other *= fade;

        // the faster you go the harder it bangs
        let revs = rpm / redline; let bang = 0.75 + 0.75 * clamp01(speed / 55.0);
        let shot = shifting <= 0.0;
        // rear tires bark when they suddenly let go with the gas down
        if self.spun <= 0.0 && spin > 0.5 && wheel_slip[2] > 0.6 { play(Kind::Chirp, 0.7, 0.0); self.spun = 1.2; }
        self.spun -= dt;
        if (lever > 0.5) != (self.lever > 0.5) { play(if lever > 0.5 { Kind::Lever } else { Kind::Release }, 0.8, 0.0); }
        self.lever = lever;
        if self.dead && !dead { play(Kind::Start, 0.8, 0.0); }
        self.dead = dead;
        if downshifts != self.downs { self.downs = downshifts; play(Kind::Gear, 0.7, 0.0); if revs > 0.6 { play(Kind::Pop, 0.4 * revs * bang, 1.0); } }
        if upshifts != self.ups {
            self.ups = upshifts; play(Kind::Gear, 0.8, 0.0);
            if throttle > 0.5 { play(Kind::Pop, (0.35 + 0.5 * revs) * bang, 1.0); if boost > 0.6 { play(Kind::Blow, 0.3 * boost, 0.0); } if gear == 2.0 { play(Kind::Chirp, 0.55, 0.0); } }
        } else if shot {
            if self.last_load > 0.7 && throttle <= 0.7 && revs > 0.5 { play(Kind::Pop, 0.95 * revs * bang, 0.0); }
            // lift off with pressure in the pipes: it has to go somewhere
            if self.last_boost > 0.45 && throttle < 0.4 { play(Kind::Blow, self.last_boost, 0.0); self.last_boost = 0.0; }
        }
        if throttle >= 0.4 { self.last_boost = boost.max(self.last_boost * (1.0 - 2.0 * dt)); }
        if shot { self.last_load = throttle; }
    }

    /// Every step of the world. `scrapes`: x, z, power of metal on the road. `sliding`: how hard, x, z of other cars that
    /// skid. `vy`: how fast you rise while the crash physics has the car, else 0.
    pub fn world(&mut self, x: f64, z: f64, yaw: f64, vy: f64, scrapes: &[f64], sliding: &[f64], play: &mut dyn FnMut(Event)) {
        let (cs, sn) = (yaw.cos(), yaw.sin());
        let near = |px: f64, pz: f64| 1.0 / (1.0 + ((px - x).powi(2) + (pz - z).powi(2)) / 160.0);
        for c in scrapes.chunks_exact(3) { self.metal = self.metal.max(c[2] * near(c[0], c[1])); }
        for c in sliding.chunks_exact(3) {
            if c[0] < 0.15 { continue; }
            let loud = c[0] * near(c[1], c[2]);
            if loud > self.other { self.other = loud; let (dx, dz) = (c[1] - x, c[2] - z); self.side += (0.5 + 0.5 * (dx * cs + dz * sn) / (3.0 + dx.hypot(dz)) - self.side) * 0.1; }
        }
        // coming down: fast one step, stopped the next
        if vy - self.fall > 1.6 && self.fall < -1.6 { play(Event { kind: Kind::Land, amount: (-self.fall / 8.0).min(1.0), pan: 0.0, tone: 0.0, length: 0.0 }); }
        self.fall = vy;
    }
}
