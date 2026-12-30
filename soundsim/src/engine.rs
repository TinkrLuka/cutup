//! The engine, ported line by line from browser/src/audio/engine.ts. Two rotors fire half a turn apart. Every burst
//! opens the exhaust port suddenly, runs through its own pipe to the turbos, down a long exhaust and out of the tail.
use std::cell::Cell;
use std::f64::consts::PI;

pub const TAU: f64 = PI * 2.0;

/// How the car is voiced. All 1 = as built.
#[derive(Clone, Copy, Debug)]
pub struct Voice { pub exhaust: f64, pub intake: f64, pub turbo: f64, pub blow: f64, pub pops: f64, pub rough: f64, pub deep: f64, pub bright: f64, pub mech: f64, pub space: f64, pub duck: f64, pub rasp: f64 }
pub const PLAIN: Voice = Voice { exhaust: 1.0, intake: 1.0, turbo: 1.0, blow: 1.0, pops: 1.0, rough: 1.0, deep: 1.0, bright: 1.0, mech: 1.0, space: 1.0, duck: 1.0, rasp: 1.0 };

/// The same random numbers as the browser game, shared by every sound.
pub struct Random { s: Cell<i32> }
impl Random {
    pub fn new() -> Self { Random { s: Cell::new(1234567) } }
    /// -1..1
    pub fn next(&self) -> f64 { let s = self.s.get().wrapping_mul(1664525).wrapping_add(1013904223); self.s.set(s); s as f64 / 2147483648.0 }
    /// 0..1
    pub fn unit(&self) -> f64 { self.next() * 0.5 + 0.5 }
    /// bell shaped, about -1..1
    pub fn bell(&self) -> f64 { (self.next() + self.next() + self.next()) * 0.577 }
    /// between two numbers
    pub fn from(&self, lo: f64, hi: f64) -> f64 { lo + (hi - lo) * self.unit() }
}
impl Default for Random { fn default() -> Self { Self::new() } }

/// Two-pole filter: low and band.
#[derive(Clone, Copy, Default)]
pub struct Filter { pub low: f64, pub band: f64 }
impl Filter {
    #[inline]
    pub fn run(&mut self, x: f64, f: f64, q: f64) { self.low += f * self.band; self.band += f * (x - self.low - q * self.band); }
}
/// filter tuning for a pitch, safe at any pitch
#[inline]
pub fn tune(hz: f64, sr: f64) -> f64 { 2.0 * ((PI * hz.min(sr * 0.14)) / sr).sin() }
/// Math.round of the browser
pub fn round(x: f64) -> f64 { (x + 0.5).floor() }

/// A pipe: what goes in comes back later, weaker and duller.
struct Pipe { line: Vec<f32>, at: usize, dull: f64, long: f64 }
impl Pipe {
    fn new(most: usize) -> Self { Pipe { line: vec![0.0; most], at: 0, dull: 0.0, long: most as f64 - 2.0 } }
    fn run(&mut self, x: f64, delay: f64, back: f64, loss: f64) -> f64 {
        let d = self.long.min(delay.max(1.0)); let k = d.floor(); let f = d - k; let n = self.line.len() as i64;
        let mut a = self.at as i64 - k as i64; if a < 0 { a += n; } let mut b = a - 1; if b < 0 { b += n; }
        self.dull += (self.line[a as usize] as f64 * (1.0 - f) + self.line[b as usize] as f64 * f - self.dull) * loss;
        let y = x + self.dull * back;
        self.line[self.at] = y as f32; self.at += 1; if self.at >= self.line.len() { self.at = 0; }
        y
    }
}

const FACES: [f64; 6] = [0.06, -0.055, -0.065, 0.045, 0.025, -0.005];

pub struct Engine {
    /// the turbos and the blow-off, kept apart from the exhaust because they sit at the front
    pub front: f64,
    pub voice: Voice,
    /// 0 = healthy, 1 = barely running
    pub sick: f64,
    /// pressure of the bursts right now
    pub pulse: f64,
    sr: f64, turn: f64, beat: usize, next_at: f64, strength: f64,
    rise: [f64; 2], fall: [f64; 2], rush: [f64; 2],
    short: [f32; 256], short_at: usize,
    exhaust: Pipe, can: Pipe, sheet: Filter, bark: Filter, edge: Filter, edge2: Filter,
    lp: f64, slow_p: f64, breath: Filter, honk: Filter, hiss: Filter,
    whine: f64, whine2: f64, spin: f64, shake: f64, air: Filter, dump: Filter,
    vent: f64, flutter: f64, gears: f64, fizz: f64, unburnt: f64, pop_left: f64, pop_amp: f64,
    churn: f64, churn2: f64, dc: f64, dc_in: f64, miss: f64,
}

impl Engine {
    pub fn new(sr: f64) -> Self {
        let f = Filter::default();
        Engine { front: 0.0, voice: PLAIN, sick: 0.0, pulse: 0.0, sr, turn: 0.0, beat: 0, next_at: 0.0, strength: 1.0, rise: [0.0; 2], fall: [0.0; 2], rush: [0.0; 2], short: [0.0; 256], short_at: 0,
            exhaust: Pipe::new((sr * 0.03).ceil() as usize), can: Pipe::new((sr * 0.008).ceil() as usize), sheet: f, bark: f, edge: f, edge2: f, lp: 0.0, slow_p: 0.0, breath: f, honk: f, hiss: f,
            whine: 0.0, whine2: 0.0, spin: 0.0, shake: 0.0, air: f, dump: f, vent: 0.0, flutter: 0.0, gears: 0.0, fizz: 0.0, unburnt: 0.0, pop_left: 0.0, pop_amp: 0.0, churn: 0.0, churn2: 0.0, dc: 0.0, dc_in: 0.0, miss: 0.0 }
    }

    /// shift or lift bang, 0..1
    pub fn bang(&mut self, amount: f64) { self.unburnt = self.unburnt.max(amount); }
    pub fn blow(&mut self, amount: f64) { self.vent = self.vent.max(amount); self.flutter = 0.0; }

    /// rpm, pedal 0..1, turbo pressure 0..1, limiter 0 or 1, road speed. Returns the tail pipe.
    pub fn sample(&mut self, rnd: &Random, rpm: f64, load: f64, boost: f64, limiter: f64, speed: f64) -> f64 {
        let sr = self.sr; let voice = self.voice; let dt = 1.0 / sr; let revs = (rpm / 8000.0).min(1.3); let was = self.turn;
        self.turn += (rpm / 60.0) * dt;

        // ---- a burst: rotor 0 at a full turn, rotor 1 half a turn later, never exactly on time
        if self.turn >= self.next_at {
            let late = (self.turn - self.next_at) / (self.turn - was).max(1e-6) * dt;
            self.beat = (self.beat + 1) % 6; let b = self.beat; let rotor = b & 1;
            let calm = (load * 1.3 + revs * 0.7).min(1.0);
            // each rotor has three faces that seal a little differently: a pattern three turns long
            let face = FACES[b];
            // at idle and off the gas burnt gas stays in the chamber and many bursts are weak or missing
            let weak = if rnd.unit() < (0.34 * (1.0 - calm) + 0.05 * (1.0 - load)) * voice.rough { 0.35 + 0.3 * rnd.unit() } else { 1.0 };
            // a hurt engine drops whole beats in clumps, then catches again
            if self.sick > 0.01 { if self.miss > 0.0 { self.miss -= 1.0; } else if rnd.unit() < 0.16 * self.sick { self.miss = 1.0 + (3.0 * rnd.unit()).floor(); } }
            let lame = if self.sick > 0.01 { if self.miss > 0.0 { 0.12 } else { 1.0 - 0.3 * self.sick * rnd.unit() } } else { 1.0 };
            if self.miss == 1.0 && rnd.unit() < 0.35 { self.pop_left = 1.0; self.pop_amp = 0.35 + 0.4 * rnd.unit(); }
            let cut = if limiter > 0.5 && rnd.unit() < 0.985 { 0.05 } else { 1.0 };
            self.strength = (0.38 + 0.42 * load + 0.2 * boost * load + 0.1 * revs) * (1.0 + face * voice.rough) * (1.0 + (0.06 + 0.16 * (1.0 - calm)) * rnd.bell() * voice.rough) * weak * cut * lame;
            self.fall[rotor] += self.strength * (-late / 0.0024).exp(); self.rise[rotor] += self.strength;
            self.rush[rotor] = self.strength;
            self.next_at += 0.5 + (0.006 + 0.018 * (1.0 - calm)) * rnd.bell() * voice.rough;
            if self.turn > 64.0 { self.turn -= 64.0; self.next_at -= 64.0; }
            if self.next_at < self.turn { self.next_at = self.turn + 0.3; }
            // unburnt fuel lights up in the hot pipe
            if cut < 1.0 && rnd.unit() < 0.05 { self.pop_left = 1.0; self.pop_amp = 0.3 + 0.35 * rnd.unit(); }
            if self.unburnt > 0.02 {
                if rnd.unit() < 0.3 * self.unburnt * voice.pops { self.pop_left = 1.0; self.pop_amp = self.unburnt * (0.4 + 0.6 * rnd.unit()) * (0.75 + 0.95 * revs * revs); }
                self.unburnt *= 0.93 - 0.02 * (1.0 - revs);
            }
        }
        // opening is sharper with more pressure behind it; the emptying takes milliseconds, not degrees
        let open = 1.0 - dt / (0.0009 - 0.00035 * load); let empty = 1.0 - dt / (0.0034 - 0.0016 * revs);
        let mut sum = 0.0; let mut gas = 0.0;
        for r in 0..2 {
            self.rise[r] *= open; self.fall[r] *= empty; self.rush[r] *= empty;
            let p = self.fall[r] - self.rise[r]; gas += p;
            if r == 0 { // the front rotor's pipe is a hand longer
                let i = self.short_at; self.short[i] = p as f32; sum += self.short[(i + 256 - round(sr * 0.0004) as usize) & 255] as f64 * 0.94; self.short_at = (i + 1) & 255;
            } else { sum += p; }
        }
        self.pulse = gas;
        let white = rnd.next(); let white2 = rnd.next();
        // gas tearing through the port and the turbine
        self.fizz += (white - self.fizz) * 0.45;
        sum += self.fizz * gas * (0.22 + 0.3 * load) * (0.6 + 0.6 * revs);
        if self.pop_left > 0.001 { sum += (white * 0.8 + 1.1) * self.pop_left * self.pop_amp * 2.1 * voice.pops; self.pop_left *= 1.0 - dt / 0.0021; }

        // ---- turbine, long pipe, silencer, tail
        self.slow_p += (sum - self.slow_p) * 0.0012; // only the changes travel on as sound
        let drive = 1.4 + 0.5 * load + 0.25 * boost;
        let mut x = (sum - self.slow_p) * drive; x = x / (1.0 + x.abs() * 0.42) + 0.12 * x * x / (1.0 + x * x); // strong waves steepen
        let hot = 0.92 + 0.14 * load; // hot gas carries sound faster
        // the gas in the pipe is never still, which smears the regular overtones that would buzz
        self.churn += (white2 - self.churn) * 0.012; self.churn2 += (self.churn - self.churn2) * 0.012;
        x = self.exhaust.run(x, ((sr * 0.0118 * voice.deep) / hot) * (1.0 + self.churn2 * (0.35 + 0.5 * load)), -0.42 + 0.24 * revs, 0.3);
        x = self.can.run(x, sr * 0.0023, 0.3, 0.5);
        self.lp += (x - self.lp) * ((TAU * 190.0) / sr).min(0.9);
        let mut tail = self.lp * 0.74 + (x - self.lp) * (0.52 + 0.1 * load) * voice.rasp; // an open pipe end throws out the high part better
        self.sheet.run(tail, tune(118.0 * (2.0 - voice.deep) + 120.0 * revs, sr), 0.5); self.bark.run(tail, tune(560.0 + 260.0 * revs, sr), 0.55);
        tail += self.sheet.band * 0.5 + self.bark.band * (0.2 + 0.24 * load) * voice.rasp;
        let top = tune((1350.0 + 1300.0 * revs + 2500.0 * load * (0.45 + 0.55 * revs)) * voice.bright, sr);
        self.edge.run(tail, top, 1.15); self.edge2.run(self.edge.low, top, 1.25);
        let out = self.edge2.low * (0.42 - 0.02 * load - 0.08 * revs) * voice.exhaust;

        // ---- the front: air being swallowed, turbos, gears
        let mut f = 0.0;
        let gulp = 0.5 - 0.5 * (TAU * 2.0 * (self.turn % 1.0)).cos();
        self.breath.run(white2 * (0.35 + 0.65 * gulp), tune(620.0 + 900.0 * revs, sr), 0.6); self.honk.run(gas * 0.5 + self.breath.band * 0.4, tune(210.0 + 120.0 * revs, sr), 0.28);
        f += (self.breath.band * 0.055 + self.honk.band * 0.1) * load * (0.25 + revs) * voice.intake;
        // two wheels at up to 150,000 rpm: a thin whistle that swims a little, and hiss
        self.spin += ((0.18 + 0.82 * boost) * (0.55 + 0.45 * revs) - self.spin) * (dt / 0.12);
        self.shake += (white * 30.0 - self.shake) * 0.0009;
        let hz = 2300.0 + 6900.0 * self.spin; self.whine = (self.whine + (hz * (1.0 + self.shake * 0.012)) * dt) % 1.0; self.whine2 = (self.whine2 + (hz * 0.917 * (1.0 - self.shake * 0.01)) * dt) % 1.0;
        self.air.run(white, tune(hz * 0.8, sr), 0.22);
        let sp = self.spin * self.spin;
        f += ((TAU * self.whine).sin() * 0.008 + (TAU * self.whine2).sin() * 0.005 + self.air.band * 0.022) * sp * (0.35 + 0.65 * boost) * voice.turbo;
        if self.vent > 0.004 { // pressure let go: a rush that falls in pitch, chopped as the wheel stalls
            self.flutter += dt; let chop = 0.62 + 0.38 * (TAU * (26.0 - 22.0 * self.flutter) * self.flutter).sin();
            self.dump.run(white, tune(900.0 + 3600.0 * self.vent, sr), 0.5);
            f += (self.dump.band + 0.35 * self.dump.low) * self.vent * (self.flutter / 0.012).min(1.0) * chop * 0.17 * voice.blow; self.vent *= 1.0 - dt / 0.13;
        }
        // straight-cut whisper of the gearbox and final drive, tied to road speed, louder when pulled either way
        self.gears = (self.gears + speed * 11.3 * dt) % 1.0; self.hiss.run(white2, tune(3100.0, sr), 0.4);
        f += ((TAU * self.gears).sin() * 0.006 * (speed / 25.0).min(1.0) * (0.3 + 0.7 * (load - 0.3).abs()) + self.hiss.band * 0.007 * revs) * voice.mech;
        self.front = f;
        self.dc = out - self.dc_in + 0.9988 * self.dc; self.dc_in = out;
        self.dc
    }
}
