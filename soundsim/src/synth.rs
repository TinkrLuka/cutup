//! All sound is made here, sample by sample. Ported line by line from browser/src/audio/dsp.ts.
use crate::crash::Wreck;
use crate::engine::{Engine, Filter, Random, TAU, tune};
use crate::moves::{Move, Moves, Nitro, Wear};
use crate::pops::Pops;
use crate::tires::{CORNER, DRIFT, HOWL, LOCK, Rubber};

/// rpm, load, speed, squeal, scrape, volume, boost, limiter, wet, drift, lock, pads, nitro, hurt, other, side
pub const PARAMS: usize = 16;

/// Numbers used across the C interface, in this order.
#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Kind { Pop, Whoosh, Hit, Horn, Glass, Blow, Chirp, Gear, Lever, Release, Start, Land, Part }
pub const KINDS: [Kind; 13] = [Kind::Pop, Kind::Whoosh, Kind::Hit, Kind::Horn, Kind::Glass, Kind::Blow, Kind::Chirp, Kind::Gear, Kind::Lever, Kind::Release, Kind::Start, Kind::Land, Kind::Part];

/// part: something breaks off, `tone` = size 0..1. glass: `tone` 0 = side window bursts, 1 = windscreen cracks, 2 = lamp or
/// mirror. whoosh: `tone` = how much faster you are (m/s), `length` = gap (m). pop: `tone` 1 = one bang for a gear change,
/// else a run of them. horn: `tone` = pitch, `length` = seconds
#[derive(Clone, Copy, Debug)]
pub struct Event { pub kind: Kind, pub amount: f64, pub pan: f64, pub tone: f64, pub length: f64 }

const AIR: f64 = 343.0;

/// A car going by: tires and engine, higher as it comes, lower as it goes, louder and brighter when close.
#[derive(Clone, Copy)]
struct Passer { left: f64, t: f64, v: f64, gap: f64, amount: f64, side: f64, hum: f64, hum2: f64, hz: f64, roll: Filter, hiss: Filter, l: f64, r: f64 }
impl Passer {
    fn new() -> Self { Passer { left: 0.0, t: 0.0, v: 20.0, gap: 2.0, amount: 0.0, side: 1.0, hum: 0.0, hum2: 0.0, hz: 90.0, roll: Filter::default(), hiss: Filter::default(), l: 0.0, r: 0.0 } }
    fn start(&mut self, amount: f64, side: f64, closing: f64, gap: f64, luck: f64) { self.t = -0.3; self.left = 1.1; self.v = closing.abs().max(6.0).min(90.0); self.gap = (gap + 0.8).max(1.5); self.amount = amount; self.side = if side < 0.0 { -1.0 } else { 1.0 }; self.hz = 62.0 + 70.0 * luck; }
    fn sample(&mut self, white: f64, wet: f64, sr: f64) {
        let dt = 1.0 / sr; self.t += dt; self.left -= dt;
        let x = self.v * self.t; let d = (x * x + self.gap * self.gap).sqrt(); let shift = AIR / (AIR + (self.v * x) / d); let near = self.gap / d;
        self.hum = (self.hum + self.hz * shift * dt) % 1.0; self.hum2 = (self.hum2 + self.hz * 2.01 * shift * dt) % 1.0;
        self.roll.run(white, tune((520.0 + 500.0 * near) * shift, sr), 0.8); self.hiss.run(white, tune((1700.0 + 1500.0 * near) * shift, sr), 0.8);
        let s = self.roll.band * 0.55 + self.roll.low * 0.3 + self.hiss.band * (0.08 + 0.2 * wet) * near + ((TAU * self.hum).sin() + 0.6 * (TAU * self.hum2).sin()) * 0.09;
        let far = s * near * self.amount * ((self.t + 0.3) / 0.08).min(1.0) * (self.left / 0.25).min(1.0);
        let pan = self.side * (0.25 + 0.65 * near); self.l = far * (0.75 - 0.6 * pan); self.r = far * (0.75 + 0.6 * pan);
    }
}

/// Walls, road and buildings throw the sound back.
struct Street { line: Vec<f32>, at: usize, a: f64, b: f64, taps: [usize; 8] }
impl Street {
    fn new(sr: f64) -> Self { Street { line: vec![0.0; 16384], at: 0, a: 0.0, b: 0.0, taps: [0.0171, 0.0313, 0.0472, 0.0893, 0.0213, 0.0368, 0.0537, 0.0787].map(|s: f64| crate::engine::round(s * sr) as usize) } }
    fn sample(&mut self, x: f64) {
        const M: usize = 16383; let at = self.at; let g = |k: usize| self.line[at.wrapping_sub(self.taps[k]) & M] as f64;
        let a = (g(0) * 0.5 + g(1) * 0.36 + g(2) * 0.26 + g(3) * 0.3 - self.a) * 0.3; let b = (g(4) * 0.5 + g(5) * 0.36 + g(6) * 0.26 + g(7) * 0.3 - self.b) * 0.3; self.a += a; self.b += b;
        self.line[at] = (x + (self.a + self.b) * 0.17) as f32; self.at = (at + 1) & M;
    }
}

#[derive(Clone, Copy)]
struct Horn { left: f64, total: f64, amount: f64, pan: f64, tone: f64, p1: f64, p2: f64, f: Filter }

pub struct Synth {
    sr: f64, rnd: Random, pub engine: Engine, wreck: Wreck, street: Street,
    rpm: f64, load: f64, speed: f64, squeal: f64, scrape: f64, boost: f64, wet: f64, volume: f64,
    wind_l: Filter, wind_r: Filter, buffet: f64, buffet2: f64, roar: Filter, road: Filter, grain: Filter, spray: Filter, spray_r: Filter, patter: f64,
    corner: Rubber, tail: Rubber, howl: Rubber, locked: Rubber, stranger: Rubber, moves: Moves, nitro: Nitro, wear: Wear, pops: Pops,
    far: f64, side: f64, chirp: f64, wreck_pan: f64, duck: f64, asleep: f64, flare: f64, deep: f64,
    passers: [Passer; 4], horns: [Horn; 3], horn_next: usize, squash: f64,
}

impl Synth {
    pub fn new(sr: f64) -> Self {
        let f = Filter::default();
        Synth { sr, rnd: Random::new(), engine: Engine::new(sr), wreck: Wreck::new(sr), street: Street::new(sr), rpm: 900.0, load: 0.0, speed: 0.0, squeal: 0.0, scrape: 0.0, boost: 0.0, wet: 0.0, volume: 0.0,
            wind_l: f, wind_r: f, buffet: 0.0, buffet2: 0.0, roar: f, road: f, grain: f, spray: f, spray_r: f, patter: 0.0,
            corner: Rubber::new(CORNER, sr), tail: Rubber::new(DRIFT, sr), howl: Rubber::new(HOWL, sr), locked: Rubber::new(LOCK, sr), stranger: Rubber::new(LOCK, sr), moves: Moves::new(sr), nitro: Nitro::new(sr), wear: Wear::new(sr), pops: Pops::new(sr),
            far: 0.0, side: 0.5, chirp: 0.0, wreck_pan: 0.0, duck: 0.0, asleep: 0.0, flare: 0.0, deep: 0.0,
            passers: [Passer::new(); 4], horns: [Horn { left: 0.0, total: 1.0, amount: 0.0, pan: 0.0, tone: 400.0, p1: 0.0, p2: 0.0, f }; 3], horn_next: 0, squash: 1.0 }
    }

    pub fn event(&mut self, e: &Event) {
        if !(e.amount > 0.0) { return; }
        let rnd = &self.rnd;
        let one = |m| (m, e.amount, e.pan, e.tone);
        let (m, amount, pan, tone) = match e.kind {
            Kind::Pop => { self.engine.bang(0.4 * e.amount.min(1.0)); self.pops.fire(rnd, e.amount * self.engine.voice.pops, e.tone == 1.0); return; }
            Kind::Blow => { self.engine.blow(e.amount.min(1.0)); return; }
            Kind::Hit => { self.wreck_pan += (e.pan - self.wreck_pan) * (e.amount * 1.5).min(1.0); self.wreck.hit(rnd, e.amount); return; }
            Kind::Glass => { self.wreck_pan += (e.pan - self.wreck_pan) * 0.4; self.wreck.shatter(rnd, e.amount, if e.tone == 1.0 { 1 } else if e.tone == 2.0 { 2 } else { 0 }); return; }
            Kind::Chirp => { self.chirp = self.chirp.max(1.3 * e.amount.min(1.0)); return; }
            Kind::Horn => { let h = &mut self.horns[self.horn_next]; self.horn_next = (self.horn_next + 1) % 3; h.total = e.length; h.left = e.length; h.amount = e.amount; h.pan = e.pan; h.tone = e.tone; return; }
            Kind::Whoosh => {
                let mut p = 0; for o in 0..4 { if self.passers[o].left < self.passers[p].left { p = o; } }
                self.passers[p].start(e.amount, e.pan, if e.tone != 0.0 { e.tone } else { 20.0 }, if e.length != 0.0 { e.length } else { 2.0 }, rnd.unit()); return;
            }
            Kind::Start => { self.asleep = 0.62; self.flare = 1.0; (Move::Start, e.amount, 0.0, 0.5) }
            Kind::Gear => one(Move::Gear), Kind::Lever => one(Move::Lever), Kind::Release => one(Move::Release), Kind::Land => one(Move::Land), Kind::Part => one(Move::Part),
        };
        self.moves.play(rnd, m, amount, pan, tone);
    }

    /// `p` holds the target for each entry of PARAMS. `out`: left, right, left, right... The browser asks for 128 moments
    /// at a time and works some filters out once per call, so do the same to sound the same.
    pub fn render(&mut self, out: &mut [f32], p: &[f32; PARAMS]) {
        let p = p.map(|v| v as f64); let sr = self.sr; let rnd = &self.rnd; let dt = 1.0 / sr;
        let quick = 1.0 - (-1.0 / (sr * 0.007)).exp(); let pedal = 1.0 - (-1.0 / (sr * 0.02)).exp(); let slow = 1.0 - (-1.0 / (sr * 0.06)).exp();
        let sp0 = (self.speed / 60.0).min(1.4);
        let wind_f = tune(170.0 + 520.0 * sp0, sr); let roar_f = tune(900.0 + 900.0 * sp0, sr); let road_f = tune(85.0 + 60.0 * sp0, sr); let grain_f = tune(700.0 + 500.0 * sp0, sr); let spray_f = tune(1900.0 + 900.0 * sp0, sr);
        for o in out.chunks_exact_mut(2) {
            self.rpm += (p[0] - self.rpm) * quick; self.load += (p[1] - self.load) * pedal; self.speed += (p[2] - self.speed) * slow; self.squeal += (p[3] - self.squeal) * slow; self.scrape += (p[4] - self.scrape) * pedal;
            self.volume += (p[5] - self.volume) * slow; self.boost += (p[6] - self.boost) * slow; self.wet += (p[8] - self.wet) * slow;
            let white = rnd.next(); let white2 = rnd.next(); let sp = (self.speed / 60.0).min(1.4);
            if self.asleep > 0.0 { self.asleep -= dt; } else { self.flare *= 1.0 - dt / 0.28; } // the starter turns, it catches, revs jump and settle
            let sleeping = self.asleep > 0.0;
            let alive = if sleeping { 0.0 } else { ((self.rpm - 180.0) / 320.0).max(0.0).min(1.0) }; let rpm = (self.rpm * (1.0 + 1.3 * self.flare * if sleeping { 0.0 } else { 1.0 })).max(200.0).min(13000.0);
            self.engine.sick = ((p[13] - 0.35) / 0.55).max(0.0).min(1.0);
            let tail = self.engine.sample(rnd, rpm, self.load.max(if sleeping { 0.0 } else { 0.6 * self.flare }), self.boost, p[7], self.speed);
            // the car around you steps back for a moment when something loud happens, like your ears do
            let room = 1.0 - self.duck * 0.55 * self.engine.voice.duck.min(1.8);
            self.deep += (tail - self.deep) * 0.017; // with nitro the engine digs in: more of its bottom
            let nitro = self.nitro.sample(rnd, p[12], self.engine.pulse);
            let wear = self.wear.sample(rnd, p[11], self.speed, p[13], rpm * alive, self.engine.pulse);
            let mut mono = ((tail * (1.0 + 0.3 * p[12]) + self.deep * p[12] * 0.9 + self.engine.front) * alive + wear) * room + nitro + self.pops.sample(rnd) * 0.8;

            // ---- road under the tires: a low rumble, stone grain, and on a wet road water thrown at the arches
            let mut l = 0.0; let mut r = 0.0;
            if sp > 0.01 {
                self.road.run(white, road_f, 0.8); self.grain.run(white2, grain_f, 0.9);
                mono += (self.road.low * (sp * 1.5).min(1.0) * 0.2 + self.grain.band * sp * 0.055) * room;
                if self.wet > 0.01 { self.patter += (white.abs() - 0.5 - self.patter) * 0.004; self.spray.run(white, spray_f, 1.0); self.spray_r.run(white2, spray_f, 1.0); let w = self.wet * sp * 0.05 * (1.0 + self.patter * 9.0); l += (self.spray.band * 0.5 + self.spray.low * 0.6) * w; r += (self.spray_r.band * 0.5 + self.spray_r.low * 0.6) * w; }
                // ---- wind: mostly low, pushing in uneven gusts, different at each ear
                self.buffet += (white - self.buffet) * 0.0006; self.buffet2 += (white2 - self.buffet2) * 0.0005;
                self.wind_l.run(white2, wind_f, 1.2); self.wind_r.run(white, wind_f, 1.2); self.roar.run(white, roar_f, 1.0);
                let w = sp * sp * 0.36 * room; l += (self.wind_l.low * (1.0 + self.buffet * 22.0) + self.roar.band * 0.14) * w; r += (self.wind_r.low * (1.0 + self.buffet2 * 22.0) + self.roar.band * 0.14) * w;
            }

            // ---- tires: each kind of slide has its own voice, and one melts into the next
            self.chirp *= 1.0 - dt / 0.1; let v40 = (self.speed / 40.0).min(1.0);
            mono += self.corner.sample(rnd, self.squeal, self.wet, 1.0) + self.tail.sample(rnd, p[9], self.wet, 0.92 + 0.16 * v40) + self.howl.sample(rnd, p[9] * 0.62, self.wet, 0.8 + 0.14 * v40) + self.locked.sample(rnd, p[10].max(self.chirp), self.wet, if self.chirp > p[10] { 1.12 } else { 0.9 + 0.12 * v40 });
            let near = self.stranger.sample(rnd, p[14], self.wet, 0.86); // someone else sliding: duller the further away
            if near != 0.0 { self.side += (p[15] - self.side) * slow; self.far += (near - self.far) * (0.12 + 0.5 * p[14]); l += self.far * 1.5 * (1.0 - self.side); r += self.far * 1.5 * self.side; }
            self.moves.sample(rnd); l += self.moves.l; r += self.moves.r;
            let crash = self.wreck.sample(rnd, self.scrape); let blow = (crash.abs() * 2.2 + self.moves.l.abs().max(self.moves.r.abs()) * 1.2).min(1.0);
            self.wreck_pan *= 1.0 - dt / 1.5; l += crash * (1.0 - 0.6 * self.wreck_pan.max(0.0)); r += crash * (1.0 + 0.6 * self.wreck_pan.min(0.0));
            self.duck += (blow - self.duck) * if blow > self.duck { dt / 0.006 } else { dt / 0.22 };

            for (i, q) in self.passers.iter_mut().enumerate() { if q.left > 0.0 { q.sample(if i == 0 { white } else { white2 }, self.wet, sr); l += q.l; r += q.r; } }
            for h in self.horns.iter_mut() {
                if h.left <= 0.0 { continue; }
                // two steel plates a third apart, driven hard into a short trumpet
                h.p1 = (h.p1 + h.tone * dt) % 1.0; h.p2 = (h.p2 + h.tone * 1.257 * dt) % 1.0;
                let plate = |p: f64| (3.0 * (TAU * p).sin() + 0.8 * (2.0 * TAU * p + 0.4).sin()).tanh();
                let raw = plate(h.p1) + plate(h.p2);
                h.f.run(raw, tune(1500.0, sr), 0.75);
                let v = (h.f.band * 0.75 + h.f.low * 0.35) * h.amount * 0.15 * ((h.total - h.left) / 0.018).min(1.0) * (h.left / 0.06).min(1.0);
                l += v * (0.6 - 0.4 * h.pan); r += v * (0.6 + 0.4 * h.pan); mono += v * 0.12; h.left -= dt;
            }
            self.street.sample(mono + (l + r) * 0.1 + crash * 0.8);
            let echo = 0.42 * self.engine.voice.space; let vol = self.volume * self.volume * 1.9;
            l = (mono + l + self.street.a * echo) * vol; r = (mono + r + self.street.b * echo) * vol;
            // too loud for a moment: turn everything down instead of clipping
            let top = l.abs().max(r.abs()); let need = if top > 0.9 { 0.9 / top } else { 1.0 };
            self.squash = if need < self.squash { need } else { self.squash + (1.0 - self.squash) * 0.00014 };
            o[0] = (l * self.squash) as f32; o[1] = (r * self.squash) as f32;
        }
    }
}
