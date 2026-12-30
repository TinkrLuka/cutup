//! Short actions: a lever, a gear, a bumper bouncing down the road, the starter, nitro, brakes rubbing and a beaten-up
//! engine. Ported line by line from browser/src/audio/moves.ts.
use crate::engine::{Filter, Random, TAU, round, tune};
use crate::grit::{Blow, DRY, Grit, body, slow};

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Move { Gear, Lever, Release, Start, Land, Part }

pub struct Moves { sr: f64, grit: Grit, start: Starter, drag: f64, drag_long: f64, drag_pan: f64, wait: f64, drag_hz: f64, drag_rough: f64, f: Filter, pub l: f64, pub r: f64 }
impl Moves {
    pub fn new(sr: f64) -> Self { Moves { sr, grit: Grit::new(sr), start: Starter::new(sr), drag: 0.0, drag_long: 0.2, drag_pan: 0.0, wait: 0.0, drag_hz: 900.0, drag_rough: 1.0, f: Filter::default(), l: 0.0, r: 0.0 } }

    /// `tone` for a part: 0 = small plastic, 1 = a whole bumper or door. Random numbers are drawn in the browser's order.
    pub fn play(&mut self, rnd: &Random, what: Move, amount: f64, pan: f64, tone: f64) {
        let tone = tone.max(0.0).min(1.0); let a = amount.min(1.2); let u = |lo: f64, hi: f64| rnd.from(lo, hi); let g = &mut self.grit;
        match what {
            Move::Gear => { // clutch down, lever out, through the gate and home, then the whole driveline takes the load
                g.add(0.0, 260.0, 0.9, 0.012, 0.16 * a, slow(0.8, 0.002)); g.add(0.012, u(1500.0, 1900.0), 0.6, 0.0035, 0.26 * a, DRY); g.add(u(0.014, 0.018), 700.0, 0.7, 0.006, 0.2 * a, DRY);
                let t = u(0.075, 0.095); g.add(t, u(2100.0, 2700.0), 0.6, 0.003, 0.34 * a, DRY); g.add(t + 0.002, u(560.0, 680.0), 0.5, 0.01, 0.42 * a, body(0.4)); g.add(t + 0.006, 190.0, 0.7, 0.02, 0.36 * a, slow(0.9, 0.001));
                g.add(t + u(0.045, 0.06), 88.0, 0.8, 0.035, 0.5 * a, slow(1.0, 0.003)); g.add(t + 0.055, 420.0, 0.9, 0.012, 0.13 * a, DRY);
            }
            Move::Lever => { // the pawl jumping over its teeth, quicker and tighter, the shoes biting at the end
                let mut t = 0.0;
                for k in 0..7 { let k = k as f64; let h = 0.7 + 0.05 * k; g.add(t, u(2900.0, 3500.0), 0.5, 0.0018, 0.32 * a * h, DRY); g.add(t + 0.0008, u(1050.0, 1300.0), 0.5, 0.004, 0.24 * a * h, DRY); g.add(t + 0.001, 330.0, 0.8, 0.008, 0.13 * a * h, body(0.5)); t += u(0.024, 0.034) - 0.0012 * k; }
                g.add(t + 0.01, 240.0, 0.8, 0.022, 0.34 * a, slow(0.8, 0.003)); for _ in 0..5 { let at = t + u(0.0, 0.09); g.add(at, u(700.0, 1200.0), 0.6, 0.004, 0.06 * a, DRY); }
            }
            Move::Release => { g.add(0.0, u(2300.0, 2800.0), 0.6, 0.002, 0.26 * a, DRY); g.add(0.001, 900.0, 0.7, 0.004, 0.16 * a, DRY); let t = u(0.07, 0.1); g.add(t, 480.0, 0.6, 0.012, 0.36 * a, body(0.6)); g.add(t + 0.002, 170.0, 0.8, 0.022, 0.34 * a, slow(0.9, 0.001)); g.add(t + u(0.03, 0.04), 620.0, 0.7, 0.007, 0.12 * a, DRY); }
            Move::Start => self.start.play(rnd, a),
            Move::Land => { // four tires slap, the springs run out of travel, then the car shakes itself out
                let second = u(0.012, 0.03); let third = u(0.045, 0.075);
                for (p, t) in [(-0.35, 0.0), (0.35, second), (0.1, third)] { let h = a * if t < 0.04 { 1.0 } else { 0.65 }; g.add(t, 82.0, 0.9, 0.05, 0.75 * h, Blow { pan: p, body: 1.2, rise: 0.002 }); g.add(t, 330.0, 0.9, 0.022, 0.6 * h, Blow { pan: p, body: 0.7, ..DRY }); g.add(t + 0.001, 1250.0, 1.2, 0.012, 0.36 * h, Blow { pan: p, ..DRY }); }
                g.add(u(0.03, 0.04), 190.0, 0.6, 0.03, 0.62 * a, slow(0.6, 0.001)); g.add(u(0.05, 0.06), 760.0, 0.6, 0.009, 0.4 * a, DRY); // bump stops, skid of the underside
                for _ in 0..22 { let w = rnd.unit(); let hz = u(420.0, 2600.0); let secs = u(0.002, 0.007); let amp = 0.2 * a * (1.0 - 0.8 * w) * rnd.unit(); g.add(0.03 + 0.36 * w * w, hz, 0.7, secs, amp, Blow { pan: u(-0.6, 0.6), body: 0.2, ..DRY }); }
                g.add(u(0.2, 0.24), 95.0, 0.8, 0.05, 0.28 * a, slow(1.0, 0.006)); // settles back on its springs
            }
            Move::Part => { // clips snap, it flies, then corner after corner claps on the road and it slides to a stop
                let deep = 1.35 - 0.75 * tone; let dry = Blow { pan, ..DRY };
                for _ in 0..5 { let at = u(0.0, 0.045); let hz = u(1500.0, 3200.0); let secs = u(0.0015, 0.004); g.add(at, hz, 0.8, secs, 0.34 * a * u(0.5, 1.0), dry); }
                let mut t = u(0.22, 0.36); let mut hard = 1.0; let n = 4 + round(3.0 * rnd.unit()) as usize;
                for k in 0..n {
                    let mut s = t;
                    for c in 0..2 + (k & 1) {
                        let h = a * hard * if c > 0 { u(0.35, 0.8) } else { 1.0 }; let hz = u(430.0, 820.0) * deep; g.add(s, hz, 0.6, 0.006 + 0.008 * tone, 0.5 * h, Blow { pan, body: 0.4, ..DRY }); g.add(s, hz * u(2.6, 3.6), 0.9, 0.0035, 0.34 * h, dry);
                        if tone > 0.5 { g.add(s, 150.0, 0.9, 0.018, 0.3 * h, Blow { pan, body: 0.8, ..DRY }); }
                        s += u(0.012, 0.05);
                    }
                    t += u(0.08, 0.26) * (0.45 + 0.55 * hard); hard *= u(0.62, 0.86);
                }
                self.drag = 0.2 * a * (0.5 + 0.5 * tone); self.wait = u(0.4, 0.55); self.drag_long = 0.2 + 0.22 * tone; self.drag_pan = pan; self.drag_hz = 1250.0 * deep;
            }
        }
    }

    pub fn sample(&mut self, rnd: &Random) {
        self.grit.sample(rnd); self.l = self.grit.l; self.r = self.grit.r; let s = self.start.sample(rnd); self.l += s; self.r += s;
        if self.drag > 0.002 { // sliding on the road between and after the bounces
            let dt = 1.0 / self.sr; if self.wait > 0.0 { self.wait -= dt; return; }
            if rnd.unit() < 60.0 * dt { self.drag_rough = rnd.unit().powf(2.0) * 1.6; }
            self.f.run(rnd.next() * self.drag * (0.15 + self.drag_rough), tune(self.drag_hz, self.sr), 0.8); self.drag *= 1.0 - dt / self.drag_long;
            self.l += self.f.band * (1.0 - 0.7 * self.drag_pan.max(0.0)); self.r += self.f.band * (1.0 + 0.7 * self.drag_pan.min(0.0));
        }
    }
}

/// The starter motor: the solenoid, then the engine dragged round.
struct Starter { sr: f64, next: usize, live: f64, wait: [f32; 24], hz: [f32; 24], phase: [f32; 24], ring: [f32; 24], ring_fade: [f32; 24], puff: [f32; 24], puff_fade: [f32; 24], puff_hz: [f32; 24], age: [f32; 24], f: [Filter; 24] }
impl Starter {
    fn new(sr: f64) -> Self { let z = [0f32; 24]; Starter { sr, next: 0, live: 0.0, wait: z, hz: z, phase: z, ring: z, ring_fade: z, puff: z, puff_fade: z, puff_hz: z, age: z, f: [Filter::default(); 24] } }
    #[allow(clippy::too_many_arguments)]
    fn blow(&mut self, rnd: &Random, at: f64, hz: f64, ring: f64, a: f64, noise_hz: f64, noise: f64, b: f64) {
        let i = self.next; self.next = (i + 1) % 24; let w = 0.92 + 0.16 * rnd.unit(); let g = 0.8 + 0.4 * rnd.unit();
        self.wait[i] = at as f32; self.age[i] = 0.0; self.hz[i] = (hz * w) as f32; self.phase[i] = 0.0; self.ring[i] = (a * g) as f32; self.ring_fade[i] = (1.0 - 1.0 / (self.sr * ring)) as f32; self.puff[i] = (b * g) as f32; self.puff_fade[i] = (1.0 - 1.0 / (self.sr * noise)) as f32; self.puff_hz[i] = tune(noise_hz * w, self.sr) as f32; self.f[i] = Filter::default(); self.live = self.live.max(at + 8.0 * ring.max(noise));
    }
    fn play(&mut self, rnd: &Random, a: f64) {
        self.blow(rnd, 0.0, 900.0, 0.008, 0.12 * a, 2100.0, 0.008, 0.22 * a);
        let mut t = 0.04;
        for k in 0..11 { self.blow(rnd, t, 285.0 + 9.0 * k as f64, 0.03, 0.075 * a, 1500.0, 0.024, 0.15 * a); self.blow(rnd, t + 0.02, 122.0, 0.02, 0.1 * a, 520.0, 0.02, 0.14 * a); t += 0.058 - 0.0012 * (k + 1) as f64; }
    }
    fn sample(&mut self, rnd: &Random) -> f64 {
        if self.live <= 0.0 { return 0.0; }
        let dt = 1.0 / self.sr; self.live -= dt; let mut s = 0.0;
        for i in 0..24 {
            if self.wait[i] > 0.0 { self.wait[i] = (self.wait[i] as f64 - dt) as f32; continue; }
            if (self.ring[i] as f64) < 1e-4 && (self.puff[i] as f64) < 1e-4 { continue; }
            self.age[i] = (self.age[i] as f64 + dt) as f32; self.phase[i] = ((self.phase[i] as f64 + self.hz[i] as f64 * dt) % 1.0) as f32; self.f[i].run(rnd.next() * self.puff[i] as f64, self.puff_hz[i] as f64, 0.7);
            s += ((TAU * self.phase[i] as f64).sin() * self.ring[i] as f64 + self.f[i].band) * (self.age[i] as f64 / 0.0006).min(1.0); self.ring[i] = (self.ring[i] as f64 * self.ring_fade[i] as f64) as f32; self.puff[i] = (self.puff[i] as f64 * self.puff_fade[i] as f64) as f32;
        }
        s
    }
}

/// Nitrous: a valve clacks open, the gas rushes out, the engine digs in, and the line sighs when it shuts.
pub struct Nitro { sr: f64, on: f64, was: f64, since: f64, open: f64, sigh: f64, flow: f64, flow_to: f64, wait: f64, gas: Filter, air: Filter, low: Filter, out: Filter, grit: Grit }
impl Nitro {
    pub fn new(sr: f64) -> Self { let f = Filter::default(); Nitro { sr, on: 0.0, was: 0.0, since: 0.0, open: 0.0, sigh: 0.0, flow: 1.0, flow_to: 1.0, wait: 0.0, gas: f, air: f, low: f, out: f, grit: Grit::new(sr) } }
    /// `pulse`: pressure of the exhaust bursts right now, so the roar beats with the engine
    pub fn sample(&mut self, rnd: &Random, want: f64, pulse: f64) -> f64 {
        let sr = self.sr; let dt = 1.0 / sr; let grit = &mut self.grit;
        if want > 0.05 && self.was <= 0.05 { self.open = 1.0; self.since = 0.0; grit.add(0.0, 1700.0, 0.6, 0.0025, 0.2, DRY); grit.add(0.001, 420.0, 0.7, 0.01, 0.26, body(0.7)); }
        if want <= 0.05 && self.was > 0.05 { self.sigh = self.on.max(0.35); self.since = 0.0; grit.add(0.0, 1400.0, 0.6, 0.0025, 0.14, DRY); grit.add(0.001, 380.0, 0.7, 0.009, 0.18, body(0.7)); }
        self.was = want; self.on += (want - self.on) * if want > self.on { dt / 0.045 } else { dt / 0.06 }; grit.sample(rnd); let mut s = grit.l;
        if self.on < 0.002 && self.sigh < 0.003 { return s; }
        self.since += dt; self.wait -= dt; if self.wait <= 0.0 { self.wait = 0.02 + 0.07 * rnd.unit(); self.flow_to = 0.75 + 0.5 * rnd.unit(); }
        self.flow += (self.flow_to - self.flow) * 0.0015;
        let w = rnd.next(); let w2 = rnd.next(); let beat = 0.4 + 0.9 * pulse.min(1.3);
        self.open *= 1.0 - dt / 0.3; let rush = 0.34 + 0.75 * self.open;
        // the rush: bright only for a moment, and rounded off above 3 kHz so it never bites
        self.gas.run(w, tune(1150.0 + 1500.0 * self.open, sr), 0.8); self.air.run(self.gas.band + 0.35 * self.gas.low, tune(3000.0, sr), 1.3); s += self.air.low * rush * 0.24 * self.on * self.flow;
        self.low.run(w2 * beat, tune(170.0, sr), 0.7); s += self.low.band * 0.95 * self.on * self.flow;
        if self.sigh > 0.003 { let chop = 0.72 + 0.28 * (TAU * (24.0 - 20.0 * self.since) * self.since).sin(); self.out.run(w, tune(700.0 + 2100.0 * self.sigh, sr), 0.6); s += (self.out.band + 0.35 * self.out.low) * self.sigh * chop * 0.13; self.sigh *= 1.0 - dt / 0.15; }
        s
    }
}

/// The brakes rubbing, and what a beaten-up engine does: knocks, a loose shield buzzing along, a slipping belt, steam.
pub struct Wear { sr: f64, spin: f64, rub: Filter, sing: f64, steam: Filter, gust: f64, turn: f64, half: bool, grit: Grit, belt: f64, belt_on: f64, belt_to: f64, belt_f: Filter, leak: Filter, shield: f64 }
impl Wear {
    pub fn new(sr: f64) -> Self { let f = Filter::default(); Wear { sr, spin: 0.0, rub: f, sing: 0.0, steam: f, gust: 0.0, turn: 0.0, half: false, grit: Grit::new(sr), belt: 0.0, belt_on: 0.0, belt_to: 0.0, belt_f: f, leak: f, shield: 0.0 } }
    /// `pulse`: pressure of the exhaust bursts, for the leaking pipe
    pub fn sample(&mut self, rnd: &Random, pads: f64, speed: f64, hurt: f64, rpm: f64, pulse: f64) -> f64 {
        let sr = self.sr; let dt = 1.0 / sr; let grit = &mut self.grit; let mut s = 0.0;
        if pads > 0.01 { // discs are never quite flat, so the rub comes and goes once a turn
            let w = rnd.next(); self.spin = (self.spin + (speed / 2.0) * dt) % 1.0; let v = (speed / 25.0).min(1.0); let once = 0.7 + 0.3 * (TAU * self.spin).sin();
            self.rub.run(w, tune(480.0 + 700.0 * v, sr), 0.7); s += self.rub.band * pads * once * (0.25 + 0.75 * v) * speed.min(1.0) * 0.07;
            let crawl = (1.0 - (speed - 2.6).abs() / 2.2).max(0.0); // the last metres before a stop
            if crawl > 0.0 { self.sing = (self.sing + (1950.0 + 60.0 * self.spin) * dt) % 1.0; s += ((TAU * self.sing).sin() + 0.4 * (2.0 * TAU * self.sing).sin()) * crawl * pads * once * 0.007; }
        }
        let bad = ((hurt - 0.35) / 0.55).max(0.0).min(1.0);
        if bad > 0.01 {
            let w = rnd.next(); let alive = (rpm / 500.0).min(1.0); let half = |h: bool| if h { 1.0 } else { 0.0 };
            self.turn += (rpm / 60.0) * dt;
            if self.turn >= 0.5 { // a worn bearing knocks once a turn, hard then soft; the bent heat shield answers
                self.turn -= 0.5; self.half = !self.half; let k = bad * alive * if self.half { 0.55 + 0.45 * rnd.unit() } else { 0.3 * rnd.unit() };
                let at = 0.002 * rnd.unit(); grit.add(at, 620.0 + 160.0 * rnd.unit(), 0.45, 0.005, 0.2 * k, body(0.5)); grit.add(0.001, 240.0, 0.7, 0.01, 0.17 * k, body(0.6)); self.shield = self.shield.max(bad * (0.3 + 0.7 * rnd.unit()));
            }
            if self.shield > 0.03 { if rnd.unit() < 420.0 * self.shield * dt { grit.add(0.0, 1300.0 + 1700.0 * rnd.unit(), 0.7, 0.0012, 0.05 * self.shield * bad, DRY); } self.shield *= 1.0 - dt / 0.035; }
            self.leak.run(w * pulse.min(1.2), tune(950.0, sr), 0.8); s += self.leak.band * bad * 0.13 * alive; // exhaust leaking out before the silencer
            if rnd.unit() < 1.4 * dt { self.belt_to = if rnd.unit() < 0.45 { bad } else { 0.0 }; }
            self.belt_on += (self.belt_to - self.belt_on) * 0.0002; // the belt slips now and then
            if self.belt_on > 0.02 { self.belt = (self.belt + (820.0 + 0.12 * rpm + 40.0 * half(self.half)) * dt) % 1.0; self.belt_f.run(self.belt - 0.5 + w * 0.5, tune(1500.0, sr), 0.6); s += self.belt_f.band * self.belt_on * 0.014 * alive; }
            self.gust += (w - self.gust) * 0.0004; self.steam.run(w, tune(2300.0, sr), 0.9); s += self.steam.band * bad * bad * 0.022 * (1.0 + self.gust * 26.0).max(0.15);
        }
        grit.sample(rnd); s + grit.l
    }
}
