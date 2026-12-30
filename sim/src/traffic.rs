//! Everybody else on the road: five kinds of driver, dumb ones, and hotheads with road rage.
//! All state is made once at the start; nothing is created while driving.
use crate::car::{Car, HALF_BODY, HALF_LENGTH, STEP};
use crate::crash::{CrashWorld, Shape, WALL_HIT};
use crate::numbers::k;
use crate::rng::Rng;
use crate::road::{Lanes, Road};

pub const MAX_TRAFFIC: usize = 130;
/// half length, half width and height of the detailed cars, metres: taxi, small box car, saloon
pub const MODEL_SIZE: [[f64; 3]; 3] = [[2.3475, 0.8475, 1.525], [1.6975, 0.7375, 1.79], [2.18, 0.8475, 1.46]];
pub const COMMUTER: u8 = 0;
pub const TRUCK: u8 = 1;
pub const SPEEDER: u8 = 2;
pub const NERVOUS: u8 = 3;
pub const DISTRACTED: u8 = 4;

struct Style { share: f64, slow: f64, fast: f64, /** seconds kept to the car ahead */ gap: f64, accel: f64, /** chance per look to change lanes without needing to */ restless: f64, move_time: f64, signal: f64, /** metres of wandering inside the lane */ wander: f64 }
const STYLES: [Style; 5] = [
    Style { share: 0.44, slow: 26.0, fast: 33.0, gap: 1.15, accel: 1.6, restless: 0.09, move_time: 2.6, signal: 1.1, wander: 0.12 },
    Style { share: 0.14, slow: 22.5, fast: 25.5, gap: 1.6, accel: 0.8, restless: 0.02, move_time: 3.7, signal: 1.8, wander: 0.1 },
    Style { share: 0.15, slow: 37.0, fast: 43.0, gap: 0.75, accel: 3.2, restless: 0.3, move_time: 1.75, signal: 0.8, wander: 0.07 },
    Style { share: 0.13, slow: 23.5, fast: 28.0, gap: 1.7, accel: 1.2, restless: 0.03, move_time: 3.2, signal: 1.7, wander: 0.16 },
    Style { share: 0.14, slow: 26.0, fast: 32.0, gap: 1.05, accel: 1.4, restless: 0.12, move_time: 2.8, signal: 1.1, wander: 0.42 },
];
// What a dumb driver is up to. Everything starts with a hint: a blinker, a lean toward the line, or brake lights.
pub const MERGE: u8 = 1;
pub const WRONG: u8 = 2;
pub const DRIFT: u8 = 3;
pub const WAVER: u8 = 4;
pub const STOMP: u8 = 5;
// What an angry driver is up to.
pub const CHASE: u8 = 1;
pub const TAIL: u8 = 2;
pub const PULL: u8 = 3;
pub const SQUEEZE: u8 = 4;
pub const PASS: u8 = 5;
pub const CUT: u8 = 6;
pub const CHECK: u8 = 7;
pub const RAM: u8 = 8;
pub const BACK: u8 = 9;
pub const BOOM: u8 = 10;
// How far gone an angry driver is: pushy, furious, or out to hit you.
pub const ANNOYED: u8 = 1;
pub const ANGRY: u8 = 2;
pub const PSYCHO: u8 = 3;

fn clamp(v: f64, lo: f64, hi: f64) -> f64 { if v < lo { lo } else if v > hi { hi } else { v } }
fn sign(v: f64) -> f64 { if v > 0.0 { 1.0 } else if v < 0.0 { -1.0 } else { 0.0 } }
/// The same, but never zero.
fn side_of(v: f64) -> f64 { if v < 0.0 { -1.0 } else { 1.0 } }

#[derive(Clone, Copy, Default, Debug)]
pub struct Honk { pub side: f64, pub loud: f64, pub tone: f64, pub length: f64 }
#[derive(Clone, Copy, Default, Debug)]
pub struct Pass { /** -1 left, 1 right */ pub side: f64, /** metres between the two bodies */ pub gap: f64, pub closing: f64, pub near: bool }

/// One car and its driver.
#[derive(Clone, Copy, Default, Debug)]
pub struct Npc {
    pub live: bool,
    pub s: f64, pub d: f64,
    /// relative to the road
    pub yaw: f64,
    pub ps: f64, pub pd: f64, pub pyaw: f64,
    pub speed: f64, pub cruise: f64,
    pub lane: i32, pub goal: i32,
    /// -1 / 0 / 1: which blinker is on
    pub signal: i32,
    pub braking: bool,
    pub half_len: f64, pub half_wid: f64, pub height: f64, pub shade: f64,
    /// which detailed car it is: 0 none, 1 taxi, 2 small box car, 3 saloon
    pub model: u8,
    pub kind: u8,
    /// 0 fine, 1 broken and limping to the shoulder, 2 parked there, 3 finished where it lies
    pub wreck: u8,
    /// body lean from braking and steering, for drawing
    pub dive: f64, pub lean: f64,
    stale: f64, stale_side: i32,
    phase: f64,
    /// pushed sideways inside the lane, away from a scare
    dodge: f64,
    scare: f64,
    /// set when a driver has just lost it: which way
    lost: f64,
    /// wheels locked right now, for tire marks and smoke, 0..1
    pub skid: f64,
    slip: f64, riled: f64, crowded: f64, quiet: f64,
    /// 0 sensible, 1 dumb, 2 dumb and slow in the fast lane
    pub dumb: u8,
    pub act: u8,
    act_t: f64, urge: f64, gone: u8, across: f64,
    /// a hothead: wears the sign on its roof, and is the only kind that loses it
    pub hot: bool,
    miss: f64,
    /// seconds of road rage left, 0 = calm
    pub rage: f64,
    pub mode: u8, pub level: u8,
    /// high beams flashing, on or off right now
    pub flash: bool,
    mode_t: f64, mode_len: f64, flank: f64, plan_d: f64, swerve: f64, recoil: f64, cool: f64,
    /// what the driver does about a siren: 0 nothing, below 0 seconds until they get it, above 0 making room
    heard: f64,
    pub yields: i32,
    ears: f64, squeezed: f64, hurry: f64, rode: f64, struck: f64,
    /// damage so far; at 1 the car is finished
    pub hurt: f64,
    /// changes each time a pool entry becomes a new car
    pub born: u32,
    seen_gap: f64, seen_lead: f64, seen_slow: f64,
    timer: f64,
    pub move_t: f64,
    from_d: f64,
    side: i32, told: bool, touched: bool,
    nudge: f32, beside: bool,
    bend_max: f32,
}

#[derive(Clone, Copy, Default)]
struct Hit { depth: f64, nx: f64, nz: f64, px: f64, pz: f64 }

pub struct Traffic {
    pub c: Vec<Npc>,
    halted: f64,
    /// set for one step when somebody loses their temper, when a charge lands, when an angry driver is finished off: car number + 1
    pub raged: usize, pub boom: usize, pub downed: usize,
    /// how much damage counts, 0 = none, set by the game
    pub damage: f64,
    /// you are a police car with the siren on: everyone ahead makes room, each as well as they can
    pub siren: bool,
    pub angry: i32,
    dumb_wait: f64,
    late_u: f64, late_d: f64, // the player as an angry driver sees them, a moment late
    player_s: f64,
    /// events of this step
    pub passes: Vec<Pass>,
    pub honks: Vec<Honk>,
    hush: f64, clock: f64, wreck_s: f64,
    pub near_misses: u32, pub crashes: u32,
    pub enabled: bool,
    /// 0..1, share of the pool in use
    pub density: f64,
    pub limit: usize, pub reach: f64,
    rng: Rng, chance: Rng,
    tick: usize,
    lanes: Lanes,
}

impl Traffic {
    pub fn new(seed: u32, lanes: Lanes) -> Self {
        Traffic {
            c: vec![Npc { bend_max: 1e9, ..Default::default() }; MAX_TRAFFIC], halted: 0.0, raged: 0, boom: 0, downed: 0, damage: 1.0, siren: false, angry: 0, dumb_wait: 0.0,
            late_u: 0.0, late_d: 0.0, player_s: 0.0, passes: Vec::with_capacity(8), honks: Vec::with_capacity(4), hush: 0.0, clock: 0.0, wreck_s: -1e9,
            near_misses: 0, crashes: 0, enabled: false, density: 0.9, limit: MAX_TRAFFIC, reach: 1.0, rng: Rng::new(seed), chance: Rng::new(seed + 977), tick: 0, lanes,
        }
    }
    fn many(&self) -> i32 { self.lanes.count as i32 }
    fn centre(&self, lane: i32) -> f64 { self.lanes.centre(lane as f64) }
    fn ahead(&self) -> f64 { k::AHEAD * self.reach }
    /// which blinker to draw: a real signal or one the driver forgot
    pub fn lamp(&self, i: usize) -> i32 { let c = &self.c[i]; if c.signal != 0 { c.signal } else if c.stale > 0.0 { c.stale_side } else { 0 } }
    /// At most this many of the lanes may be filled side by side, so one is always open.
    fn abreast(&self) -> i32 { 1.max(if self.density > 0.55 { self.many() - 1 } else { self.many() - 2 }) }
    /// Drivers sit closer together in heavy traffic.
    fn squeeze(&self) -> f64 { 1.0 - k::CROWD * self.density }
    fn target(&self) -> usize { ((self.density * self.limit as f64 + 0.5).floor() as usize).max(4) }

    pub fn set_enabled(&mut self, on: bool, car: &Car, road: &dyn Road, crash: &mut CrashWorld) {
        self.enabled = on;
        for i in 0..MAX_TRAFFIC { self.remove(i, crash); }
        self.angry = 0; self.halted = 0.0;
        if on { let (t, at) = (self.target(), car.pose.s); for i in 0..t { let near = at + 60.0 + ((self.ahead() - 90.0) * i as f64) / t as f64; self.spawn(i, near, 45.0, road); } }
    }
    fn remove(&mut self, i: usize, crash: &mut CrashWorld) { self.c[i].live = false; crash.release(i + 1); }

    /// Empty the area around the player, e.g. after a reset.
    pub fn clear_near(&mut self, s: f64, crash: &mut CrashWorld) {
        for i in 0..MAX_TRAFFIC { let c = &self.c[i]; if c.live && c.s > s - 90.0 && c.s < s + 130.0 { self.remove(i, crash); } }
    }

    /// Lanes taken within `reach` of s, counting both ends of a lane change.
    fn lanes_taken(&self, s: f64, reach: f64, skip: usize) -> u32 {
        let mut mask = 0;
        for (j, o) in self.c.iter().enumerate() {
            if !o.live || j == skip || self.aside(j) { continue; }
            if (o.s - s).abs() < reach { mask |= (1 << o.lane) | (1 << o.goal); }
        }
        mask
    }
    fn bits(&self, mask: u32) -> i32 { (mask & ((1 << self.many()) - 1)).count_ones() as i32 }

    /// A new car: its size, its driver, its habits.
    fn fresh(&mut self, i: usize, kind: u8, lane: i32, hog: bool, daft: bool) {
        let (many, density) = (self.lanes.count, self.density);
        let (r, c) = (&mut self.rng, &mut self.c[i]);
        let truck = kind == TRUCK;
        let style = &STYLES[kind as usize];
        let big = !truck && r.next() < k::VANS;
        c.half_len = if truck { r.range(4.1, 5.0) } else if big { r.range(3.0, 4.2) } else { r.range(2.1, 2.5) };
        c.half_wid = if truck { 1.22 } else if big { 1.08 } else { r.range(0.88, 0.97) };
        c.height = if truck { r.range(3.2, 3.6) } else if big { r.range(2.3, 2.9) } else { r.range(1.35, 1.7) };
        c.shade = r.range(0.16, 0.72);
        // most private cars are one of the detailed ones, taxis among them. Picked from a number it already has
        let pick = c.shade * 7919.7 % 1.0;
        let taxis = 0.12;
        c.model = if truck || big { 0 } else if pick < taxis { 1 } else if pick < taxis + 0.28 { 2 } else if pick < taxis + 0.62 { 3 } else { 0 };
        if c.model > 0 { [c.half_len, c.half_wid, c.height] = MODEL_SIZE[c.model as usize - 1]; }
        c.live = true;
        c.yaw = 0.0; c.pyaw = 0.0;
        c.lane = lane; c.goal = lane;
        c.kind = kind;
        // right lanes are slower
        c.cruise = (r.range(style.slow, style.fast) + if truck { 0.0 } else { ((many - 1.0) / 2.0 - lane as f64) * k::LANE_SLOW }) * (1.05 - k::DENSE_SLOW * density);
        c.dumb = if hog { 2 } else if daft { 1 } else { 0 };
        if hog { c.cruise *= 0.88 - 0.2 * k::DUMBNESS; }
        c.urge = if daft { r.range(1.0, 8.0) } else { 0.0 };
        c.hot = !truck && !big && self.chance.next() < k::RAGE_MANY * k::RAGE_SIGNS;
        (c.act, c.gone, c.mode, c.flash, c.wreck) = (0, 0, 0, false, 0);
        (c.rage, c.across, c.cool, c.recoil, c.swerve, c.struck) = (0.0, 0.0, 0.0, 0.0, 0.0, 0.0);
        c.phase = r.range(0.0, 100.0);
        (c.heard, c.yields, c.ears, c.dive, c.lean, c.lost, c.skid, c.stale) = (0.0, 0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);
        (c.dodge, c.scare, c.slip, c.riled, c.crowded, c.quiet) = (0.0, 0.0, 0.0, 0.0, 0.0, 0.0);
        (c.signal, c.braking, c.hurt, c.move_t, c.seen_gap, c.seen_slow, c.side, c.told, c.touched, c.rode) = (0, false, 0.0, 0.0, 1e9, 1e9, 0, false, false, 0.0);
    }

    fn spawn(&mut self, i: usize, near: f64, spread: f64, road: &dyn Road) -> bool {
        let many = self.many();
        for _ in 0..10 {
            let r = &mut self.rng;
            let s = near + r.range(-spread, spread);
            let busy = road.busy();
            if s < busy.0 || s > busy.1 { continue; }
            let mut pick = r.next();
            let mut kind = 0;
            while kind < STYLES.len() - 1 && pick > STYLES[kind].share { pick -= STYLES[kind].share; kind += 1; }
            let slow = STYLES[kind].slow;
            let kind = kind as u8;
            let truck = kind == TRUCK;
            let daft = !truck && k::DUMB_MANY > 0.0 && k::DUMBNESS > 0.0 && r.next() < k::DUMB_MANY;
            let hog = daft && r.next() < 0.3;
            let lane = if hog { 0 } else if truck { many - 2 + (r.next() * 2.0).floor() as i32 } else { (many - 1).min((r.next() * if kind == SPEEDER { many - 1 } else { many } as f64).floor() as i32) };
            let mask = self.lanes_taken(s, k::ROW_GAP + 2.0, i);
            if mask & (1 << lane) != 0 || self.bits(mask) >= self.abreast() { continue; }
            // never appear in front of someone who could not stop
            let rushed = self.c.iter().enumerate().any(|(j, o)| {
                let back = s - o.s;
                j != i && o.live && back > 0.0 && back < 90.0 && (o.lane == lane || o.goal == lane) && back < 24.0 + (o.speed - slow).max(0.0) * 3.0
            });
            if rushed { continue; }
            self.fresh(i, kind, lane, hog, daft);
            let d = self.centre(lane);
            // arrive already matched to whoever is ahead in this lane
            let mut pace = self.c[i].cruise;
            for (j, o) in self.c.iter().enumerate() {
                let ds = o.s - s;
                if j != i && o.live && ds > 0.0 && ds < 110.0 && (o.lane == lane || o.goal == lane) { pace = pace.min(o.speed + ds * 0.06); }
            }
            let c = &mut self.c[i];
            (c.s, c.ps, c.d, c.pd) = (s, s, d, d);
            c.speed = pace;
            let legal = self.legal(i, road); // nor too fast for the bend it appears in
            let c = &mut self.c[i];
            c.speed = pace.min(legal);
            c.born += 1;
            c.timer = self.rng.range(1.0, 9.0);
            return true;
        }
        false
    }

    pub fn step(&mut self, road: &dyn Road, car: &mut Car, crash: &mut CrashWorld) {
        self.passes.clear(); self.honks.clear();
        (self.raged, self.downed, self.boom) = (0, 0, 0);
        if !self.enabled { return; }
        let dt = STEP;
        self.clock += dt;
        if self.hush > 0.0 { self.hush -= dt; }
        self.wreck_s = -1e9;
        for o in &self.c { if o.live && o.wreck > 0 { self.wreck_s = o.s; } }
        self.player_s = car.pose.s;
        self.tick += 1;
        let target = self.target();
        self.temper(dt, car, crash);
        for i in 0..MAX_TRAFFIC {
            let me = car.pose;
            if !self.c[i].live {
                // refill far away, a few tries per second, never in view up close
                if i < target && (self.tick + i * 7) % 16 == 0 {
                    let faster = car.speed < self.c[i].cruise - 3.0 && self.rng.next() < 0.6;
                    let near = if faster { me.s - k::BEHIND + 25.0 } else { me.s + self.ahead() - 110.0 };
                    self.spawn(i, near, if faster { 20.0 } else { 100.0 }, road);
                }
                continue;
            }
            let c = &mut self.c[i];
            (c.ps, c.pd, c.pyaw) = (c.s, c.d, c.yaw);
            let c = self.c[i];
            let rel = c.s - me.s;
            let after = c.rage > 0.0 && rel.abs() < k::RAGE_FAR + 20.0; // whoever is after you stays on the road, even far back
            if (!after && (rel < -k::BEHIND - 25.0 || rel > self.ahead() + 60.0 || (i >= target && rel.abs() > 250.0))) || c.s > road.busy().1 { self.remove(i, crash); continue; }
            let before = c.speed;
            if crash.active[i + 1] { self.follow(i, road, crash); }
            else if c.wreck > 0 { self.limp(i, dt, road); }
            else {
                if c.rage > 0.0 { self.hunt(i, dt, road, car, crash); }
                else { self.react(i, dt, road, car, crash); self.make_room(i, dt, car); self.drive(i, dt, road, car); }
                if self.c[i].lost != 0.0 {
                    let way = self.c[i].lost;
                    self.c[i].lost = 0.0;
                    self.wake(i, road, crash);
                    crash.spin(i + 1, way * k::PANIC_SPIN);
                }
            }
            let c = &mut self.c[i];
            let force = clamp((c.speed - before) / dt, -9.0, 4.0);
            c.dive += (-force * 0.0042 - c.dive) * (dt * 7.0).min(1.0);
            c.lean += (c.yaw * if c.move_t > 0.0 { 0.5 } else { 0.0 } - c.lean) * (dt * 5.0).min(1.0);
            self.watch_pass(i, road, car, crash);
            let c = &self.c[i];
            if !crash.active[0] && (c.s - car.pose.s).abs() < 9.0 && (c.d - car.pose.d).abs() < 7.0 { self.collide(i, road, car, crash); }
            if !crash.active[i + 1] && self.hold(i, road) && self.c[i].rage > 0.0 { self.grind(i, road, crash); }
            if self.c[i].rage > 0.0 && self.c[i].hurt >= 1.0 { self.perish(i, road, crash); }
        }
    }

    /// Ask for a horn. Quiet for a while afterwards so the road never turns into noise.
    fn honk(&mut self, i: usize, car: &Car, length: f64) {
        let c = &mut self.c[i];
        if c.quiet > 0.0 || self.hush > 0.0 || self.honks.len() >= 4 { return; }
        let ds = c.s - car.pose.s;
        let loud = 1.0 / (1.0 + (ds * ds) / 500.0);
        if loud < 0.12 { return; }
        let truck = c.kind == TRUCK;
        self.honks.push(Honk {
            side: clamp((c.d - car.pose.d) / 5.0, -1.0, 1.0), loud,
            // lower once you have pulled away, as with real passing cars
            tone: if truck { 165.0 } else { 370.0 + (c.phase % 10.0) * 9.0 } * (1.0 - clamp(-sign(ds) * (car.u - c.speed) / 340.0, -0.12, 0.12)),
            length: if truck { length * 1.6 } else { length },
        });
        c.quiet = k::HONK_WAIT;
        self.hush = 0.45;
    }

    /// The player just went by very close. Each driver takes it differently.
    fn startle(&mut self, i: usize, road: &dyn Road, car: &Car, crash: &CrashWorld) {
        if crash.active[i + 1] || self.c[i].wreck > 0 || self.c[i].rage > 0.0 || self.provoke(i, 0.3, road, car, crash) { return; }
        let away = if self.c[i].d >= car.pose.d { 1.0 } else { -1.0 };
        let c = &mut self.c[i];
        match c.kind {
            NERVOUS => { c.scare = k::SCARE_TIME; c.dodge = away * k::NERVOUS_DODGE; self.panic(i, away); if self.rng.next() < k::NERVOUS_HONK { self.honk(i, car, 0.7); } }
            SPEEDER => { c.riled = k::CHASE_TIME; self.honk(i, car, 0.25); }
            TRUCK => if self.rng.next() < k::TRUCK_HONK { self.honk(i, car, 0.9); },
            DISTRACTED => { c.dodge = away * k::DISTRACTED_DODGE; c.scare = 0.35; self.panic(i, away); }
            _ => { c.dodge = away * k::COMMUTER_DODGE; if self.rng.next() < k::COMMUTER_HONK { self.honk(i, car, 0.4); } }
        }
    }

    /// Now and then a scared driver stamps on the brakes, yanks the wheel and loses it.
    fn panic(&mut self, i: usize, away: f64) {
        if self.c[i].kind == TRUCK || self.c[i].speed < k::PANIC_FROM || self.rng.next() >= k::LOSE_CONTROL { return; }
        self.c[i].lost = away;
    }

    /// Slower feelings: being tailgated, being cut off, losing focus.
    fn react(&mut self, i: usize, dt: f64, road: &dyn Road, car: &Car, crash: &CrashWorld) {
        let c = &mut self.c[i];
        for t in [&mut c.quiet, &mut c.scare, &mut c.slip, &mut c.riled, &mut c.stale, &mut c.cool] { if *t > 0.0 { *t -= dt; } }
        if c.dumb > 0 { c.urge -= dt; if c.urge <= 0.0 { self.blunder(i, car); } }
        let c = &mut self.c[i];
        c.dodge *= (-k::DODGE_FADE * dt).exp();
        let kind = c.kind;
        let ds = car.pose.s - c.s;
        let in_line = (car.pose.d - c.d).abs() < 1.7;

        // you are right behind: let you by, tap the brakes, or speed up
        if in_line && ds < 0.0 && ds > -(c.half_len + HALF_LENGTH + k::CROWD_GAP) && car.u > 12.0 {
            c.crowded += dt;
            if c.crowded > k::CROWD_TIME {
                c.crowded = -4.0;
                if kind == SPEEDER { c.riled = 7.0; } else if kind == NERVOUS { c.slip = 0.7; } else if kind != TRUCK { self.want_lane(i, car, 1); }
            }
        } else if c.crowded > 0.0 { c.crowded = (c.crowded - dt * 2.0).max(0.0); }
        else if c.crowded < 0.0 { c.crowded = (c.crowded + dt).min(0.0); }

        // you cut in just ahead, or are blocking the lane
        let c = &self.c[i];
        let room = ds - c.half_len - HALF_LENGTH;
        if in_line && ds > 0.0 && c.speed > 4.0 && room < 3.0 + c.speed * 0.3 && car.u < c.speed + 14.0 {
            self.honk(i, car, if kind == NERVOUS { 0.9 } else { 0.5 });
            self.provoke(i, 6.0 * dt, road, car, crash); // cut off: it takes them a moment
        }

        // a distracted driver now and then brakes for nothing
        if kind == DISTRACTED && self.c[i].slip <= 0.0 && self.rng.next() < dt * k::RANDOM_BRAKE { self.c[i].slip = 1.2; }
    }

    /// A siren behind them. Nobody does it by the book: they hear it late or later, slow down more or less, hug the left as far as
    /// the car next to them allows. Now and then somebody mixes it up and goes right, into the lane the others just cleared.
    fn make_room(&mut self, i: usize, dt: f64, car: &Car) {
        let c = &mut self.c[i];
        let ch = &mut self.chance;
        let ahead = c.s - car.pose.s;
        if c.heard == 0.0 {
            if !self.siren || ahead < 4.0 || ahead > 190.0 { return; }
            if c.ears == 0.0 { c.ears = ch.range(k::SIREN_FROM * 0.45, k::SIREN_FROM) * if c.kind == DISTRACTED { 0.5 } else { 1.0 }; }
            if ahead > c.ears { return; }
            c.heard = -ch.range(0.2, if c.kind == DISTRACTED { 2.4 } else { 1.4 });
            c.yields = if ch.next() < k::SIREN_CONFUSED { 1 } else { -1 };
            c.hurry = if c.yields > 0 { ch.range(0.55, 0.75) } else { ch.range(0.62, 0.9) };
            c.squeezed = ch.range(0.15, 0.85);
            return;
        }
        if c.heard < 0.0 { c.heard = (c.heard + dt).min(0.0); if c.heard == 0.0 { c.heard = 1.0; } return; }
        // you are past them or quiet: a moment later they sort themselves out
        if !self.siren || ahead < -8.0 { c.heard = c.heard.min(1.0) - dt * 0.7; if c.heard <= 0.0 { c.heard = 0.0; c.yields = 0; c.ears = 0.0; } return; }
        let way = c.yields;
        let lane = c.lane + way;
        // the confused one notices after a few seconds that everybody else is over there
        c.heard += dt;
        if way > 0 && c.heard > 5.0 && ahead > 12.0 { c.yields = -1; c.heard = 1.0; c.hurry = 0.95; c.squeezed = 0.8; return; }
        // a last change of mind, while there is still time to see it
        if way < 0 && ahead > 45.0 && ahead < 70.0 && ch.next() < dt * k::SIREN_CONFUSED * 0.5 { c.yields = 1; c.hurry = 0.6; }
        let lean = way as f64 * c.squeezed * if c.beside { 0.5 } else { 1.0 };
        c.dodge += (lean - c.dodge) * (dt * 1.8).min(1.0);
        if c.signal == 0 && c.move_t == 0.0 && c.act == 0 && c.dumb != 2 && (self.tick + i) % 12 == 0 && self.squeeze_in(i, lane, car) {
            let wait = self.chance.range(0.25, 0.8);
            let c = &mut self.c[i];
            c.goal = lane; c.signal = way; c.stale = 0.0; c.timer = wait;
        }
    }

    /// Room enough in that lane for somebody in a hurry to make room. Whoever goes right still leaves you one lane to get through.
    fn squeeze_in(&self, i: usize, lane: i32, car: &Car) -> bool {
        let c = &self.c[i];
        if lane < 0 || lane >= self.many() || (c.kind == TRUCK && lane < self.many() - 3) { return false; }
        for (j, o) in self.c.iter().enumerate() {
            if j == i || !o.live || self.aside(j) || (o.lane != lane && o.goal != lane) { continue; }
            let (ds, closing, own) = (o.s - c.s, c.speed - o.speed, c.half_len + o.half_len);
            if ds > -own - 2.5 + (closing * 1.6).min(0.0) && ds < own + 2.5 + (closing * 1.6).max(0.0) { return false; }
        }
        if lane > c.lane && self.bits(self.lanes_taken(c.s, k::ROW_GAP, i) | (1 << lane) | (1 << c.lane)) > self.abreast() { return false; }
        !self.in_your_way(i, lane, car)
    }
    fn in_your_way(&self, i: usize, lane: i32, car: &Car) -> bool {
        let ds = car.pose.s - self.c[i].s;
        let reach = k::PLAYER_ROOM + (car.u - self.c[i].speed).max(0.0) * k::PLAYER_TIME;
        (car.pose.d - self.centre(lane)).abs() < self.lanes.width * 0.8 && ds < 14.0 && ds > -14.0 - reach
    }

    /// Signal toward a free lane, trying `first` before the other side.
    fn want_lane(&mut self, i: usize, car: &Car, first: i32) {
        let c = &self.c[i];
        if c.signal != 0 || c.move_t > 0.0 || c.act > 0 || c.dumb == 2 { return; }
        let go = if self.free(i, c.lane + first, car, false) { first } else if self.free(i, c.lane - first, car, false) { -first } else { 0 };
        if go == 0 { return; }
        let c = &mut self.c[i];
        c.goal = c.lane + go;
        c.signal = go;
        c.stale = 0.0;
        c.timer = STYLES[c.kind as usize].signal;
    }

    /// How far from the middle this car can stand before a corner touches the wall. On the outside of a bend its ends stick out.
    fn room(&self, i: usize, side: f64, road: &dyn Road) -> f64 {
        let Npc { half_len: l, half_wid: w, s, yaw, .. } = self.c[i];
        let kk = road.at(s).k;
        let out = if kk * side < 0.0 { (l * l * kk.abs()) / 2.0 } else { 0.0 };
        let wall = road.edge(s, side).min(road.edge(s - l, side)).min(road.edge(s + l, side));
        (wall - w * yaw.cos() - l * yaw.sin().abs() - out).max(0.0)
    }

    /// Pushed, dodging or drifting: a car never goes into the wall.
    fn hold(&mut self, i: usize, road: &dyn Road) -> bool {
        let d = self.c[i].d;
        let side = side_of(d);
        let room = self.room(i, side, road);
        if d.abs() <= room { return false; }
        self.c[i].d = side * room;
        true
    }

    /// Parked and out of everyone's way. On a narrow road a broken car still sticks into the last lane.
    fn aside(&self, j: usize) -> bool { let o = &self.c[j]; o.wreck == 2 && o.d.abs() - o.half_wid > self.centre(self.many() - 1) + 1.35 }

    /// A broken car creeps to the nearest shoulder with its hazards on, then parks.
    fn limp(&mut self, i: usize, dt: f64, road: &dyn Road) {
        let mut c = self.c[i];
        let side = if c.d >= 0.0 { 1.0 } else { -1.0 };
        let park = (self.lanes.count * self.lanes.width) / 2.0 + 1.3; // clear of the lanes where the shoulder is wide enough
        let to = side * park.min(self.room(i, side, road) - 0.15);
        let left = (to - c.d).abs();
        if left < 0.05 { c.wreck = 2; }
        let (mut want, mut brakes) = (if c.wreck == 2 { 0.0 } else { k::LIMP_SPEED }, 3.0);
        // it still brakes for whoever is right in front, and does not lean on someone alongside
        let mut beside = false;
        for (j, o) in self.c.iter().enumerate() {
            if j == i || !o.live { continue; }
            let (g, off, wide) = (o.s - c.s - c.half_len - o.half_len, (o.d - c.d) * side, c.half_wid + o.half_wid);
            if off > -wide && off < wide + 0.15 && g > -1.5 && g < 1.5 + c.speed * 0.9 && o.s > c.s { want = want.min((o.speed - 0.5).max(0.0)); brakes = 7.0; }
            if off > 0.0 && off < wide + 0.15 && g < 0.3 && c.s - o.s - c.half_len - o.half_len < 0.3 { beside = true; }
        }
        c.speed += (-brakes * dt).max((2.5 * dt).min(want - c.speed));
        let across = if c.wreck == 2 { 0.0 } else { (left * 1.2 + 0.1).min(1.9) * (c.speed / 4.0).min(1.0) };
        c.s += c.speed * dt;
        if !beside { c.d += side * left.min(across * dt); }
        let face = if c.wreck == 2 { 0.0 } else { side * across.atan2(c.speed.max(3.0)) };
        c.yaw += (face - c.yaw) * (dt * 2.5).min(1.0);
        self.c[i] = c;
        self.nearest_lane(i);
    }

    fn lane_at(&self, d: f64) -> i32 { clamp((d / self.lanes.width + (self.lanes.count - 1.0) / 2.0 + 0.5).floor(), 0.0, self.lanes.count - 1.0) as i32 }
    fn nearest_lane(&mut self, i: usize) { let l = self.lane_at(self.c[i].d); self.c[i].lane = l; self.c[i].goal = l; }

    // ---- dumb drivers

    /// Start something dumb, if it can be done without driving into other traffic. The player is on their own.
    fn blunder(&mut self, i: usize, car: &Car) {
        self.c[i].urge = 0.5;
        let c = self.c[i];
        let rel = c.s - car.pose.s;
        if k::DUMBNESS <= 0.0 || self.dumb_wait > 0.0 || rel < -1.0 || rel > 170.0 || c.act > 0 || c.signal != 0 || c.move_t > 0.0 || c.scare > 0.0 || c.speed < 9.0 { return; }
        let (you, lane, roll) = (self.lane_at(car.pose.d), c.lane, self.rng.next());
        // never a surprise for somebody already right on the bumper
        if you == lane && rel - c.half_len - HALF_LENGTH < 8.0 + (car.u - c.speed).max(0.0) * 1.7 { return; }
        let (act, mut side) = (if you == lane && rel < 90.0 && roll < 0.45 { STOMP } else { 0 }, 0);
        let act = if act > 0 { act } else {
            side = if you != lane && self.rng.next() < 0.75 { (you - lane).signum() } else if self.rng.next() < 0.5 { -1 } else { 1 };
            if self.angry > 0 && rel < 60.0 && side == (you - lane).signum() { return; } // one bully at a time: always leave a way out
            if !self.free(i, lane + side, car, true) { return; }
            if c.dumb == 2 { DRIFT } else if roll < 0.35 { MERGE } else if roll < 0.62 { WRONG } else if roll < 0.8 { DRIFT } else { WAVER }
        };
        let c = &mut self.c[i];
        c.act = act;
        (c.act_t, c.across, c.gone) = (0.0, 0.0, 0);
        c.goal = lane + side;
        c.signal = if act == MERGE || act == WAVER { side } else if act == WRONG { -side } else { 0 };
        c.stale = 0.0;
        c.urge = self.rng.range(6.0, 16.0) / (0.3 + 1.4 * k::DUMBNESS);
        self.dumb_wait = self.rng.range(3.0, 8.0) / (0.3 + 1.4 * k::DUMBNESS);
    }

    /// The sideways half of something dumb.
    fn fumble(&mut self, i: usize, dt: f64, car: &Car) {
        let c = self.c[i];
        let (from, to) = (self.centre(c.lane), self.centre(c.goal));
        let side = sign(to - from);
        self.c[i].act_t += dt;
        let (t, warn, room) = (self.c[i].act_t, k::DUMB_WARN.max(0.8), self.lanes.width / 2.0 - c.half_wid);
        let (mut aim, mut most, mut over) = (from + side * (room - 0.15).max(0.2).min(0.5), 2.2, false);
        if c.act == STOMP { aim = from; over = t > 2.1; }
        else if c.act == DRIFT {
            if t < 3.6 && c.gone == 0 { aim = from + side * (room + 0.4); most = 0.75; }
            else { self.c[i].gone = 1; aim = from; over = (c.d - from).abs() < 0.15; }
        } else if c.gone == 2 { aim = from; over = (c.d - from).abs() < 0.15; } // thinks better of it
        else if t >= warn {
            if c.gone == 0 { let ok = self.free(i, c.goal, car, c.s > car.pose.s - 3.0); self.c[i].gone = if ok { 1 } else { 2 }; }
            if c.act == WAVER { aim = from + side * self.lanes.width * 0.5; if t > warn + 1.2 { self.c[i].gone = 2; self.c[i].signal = 0; } }
            else { aim = to; over = (c.d - to).abs() < 0.12; if over { self.c[i].lane = c.goal; } }
        }
        self.slide(i, dt, aim, most, 3.2);
        if !over { return; }
        let wait = self.rng.range(3.0, 9.0);
        let c = &mut self.c[i];
        (c.act, c.gone, c.signal) = (0, 0, 0);
        c.goal = c.lane;
        c.timer = wait;
    }

    /// Move sideways like a car: limited sideways speed and push, nose turned to match.
    fn slide(&mut self, i: usize, dt: f64, aim: f64, most: f64, push: f64) {
        let c = &mut self.c[i];
        let (left, v) = (aim - c.d, c.speed);
        let most = most.min(v.abs() * 0.22);
        let want = clamp(sign(left) * (left.abs() * 2.4).min((1.4 * push * left.abs()).sqrt()), -most, most);
        c.across += clamp(want - c.across, -push * dt, push * dt);
        c.d += c.across * dt;
        c.yaw = if v < 0.0 { -c.across } else { c.across }.atan2(v.abs().max(6.0));
    }

    // ---- road rage

    /// Counts the angry ones, and remembers where you were a moment ago.
    fn temper(&mut self, dt: f64, car: &Car, crash: &CrashWorld) {
        if self.dumb_wait > 0.0 { self.dumb_wait -= dt; }
        self.late_u += (car.u - self.late_u) * (dt / 0.35).min(1.0);
        self.late_d += (car.pose.d - self.late_d) * (dt / 0.3).min(1.0);
        self.angry = self.c.iter().filter(|o| o.live && o.rage > 0.0).count() as i32;
        self.halted = if car.u < 5.0 && !crash.active[0] { self.halted + dt } else { 0.0 };
    }

    /// You did something to this driver. A hothead loses it, if you are somebody to be angry at right now.
    fn provoke(&mut self, i: usize, chance: f64, road: &dyn Road, car: &Car, crash: &CrashWorld) -> bool {
        let prey = k::RAGE_MANY > 0.0 && k::RAGE_ANGER > 0.0 && self.angry < 2 && !crash.active[0] && !car.dead && car.u > 4.0
            && car.pose.d.abs() < road.edge(car.pose.s, side_of(car.pose.d));
        self.c[i].hot && self.c[i].cool <= 0.0 && prey && self.chance.next() < chance && self.enrage(i, 0, crash)
    }

    pub fn enrage(&mut self, i: usize, level: u8, crash: &CrashWorld) -> bool {
        let c = &mut self.c[i];
        if c.kind == TRUCK || c.wreck > 0 || crash.active[i + 1] || c.rage > 0.0 || c.hurt > 0.7 { return false; }
        let (roll, psycho) = (self.rng.next(), k::RAGE_PSYCHO);
        c.level = if level > 0 { level } else if roll < psycho { PSYCHO } else if roll < psycho + (1.0 - psycho) * 0.45 { ANNOYED } else { ANGRY };
        c.hot = true;
        c.rage = k::RAGE_TIME * self.rng.range(0.75, 1.25) * [0.0, 0.45, 1.0, 1.6][c.level as usize];
        self.angry += 1;
        (c.act, c.gone, c.signal) = (0, 0, 0);
        (c.move_t, c.across, c.recoil, c.swerve, c.struck, c.quiet, c.scare, c.slip, c.dodge, c.lost) = (0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);
        c.plan_d = c.d;
        self.turn_to(i, CHASE, 99.0);
        self.raged = i + 1;
        true
    }

    fn turn_to(&mut self, i: usize, mode: u8, length: f64) { let c = &mut self.c[i]; c.mode = mode; c.mode_t = 0.0; c.mode_len = length; c.signal = 0; }

    /// The anger slider, turned up or down by how far gone this one is.
    fn fury(&self, i: usize) -> f64 { (k::RAGE_ANGER * [0.0, 0.55, 1.0, 1.7][self.c[i].level as usize]).min(1.0) }

    fn relent(&mut self, i: usize, crash: &CrashWorld) {
        let c = &mut self.c[i];
        (c.rage, c.mode, c.flash, c.signal, c.across) = (0.0, 0, false, 0, 0.0);
        c.cool = 15.0; c.timer = 4.0;
        c.seen_gap = 1e9; c.seen_slow = 1e9;
        if c.hurt > k::LIMP_AT && !crash.active[i + 1] && c.wreck == 0 { c.wreck = 1; } // too bent to go back to normal driving
        self.nearest_lane(i);
    }

    /// You lean on an angry car or ram it: it staggers aside, and every shove brings it closer to its end. True for a fresh shove.
    fn shoved(&mut self, i: usize, into: f64, yours: bool, away: f64) -> bool {
        let c = &mut self.c[i];
        let cost = k::RAGE_WEAK * self.damage * if c.level == PSYCHO { 0.75 } else { 1.0 };
        if yours { c.hurt += 0.1 * STEP * cost; }
        if into < 0.5 || c.struck > 0.0 { return false; }
        c.struck = 0.5;
        c.hurt += (0.08 + 0.035 * into.min(8.0)) * cost * if yours { 1.0 } else { 0.1 }; // its own nudges cost it little
        if yours { c.across = away * (away * c.across).max((1.2 + into * 0.6).min(3.5)); }
        true
    }

    /// Pushed into the wall: metal on concrete, and it bounces off.
    fn grind(&mut self, i: usize, road: &dyn Road, crash: &mut CrashWorld) {
        let c = &mut self.c[i];
        let side = side_of(c.d);
        let hard = c.across * side;
        if hard < 0.4 { return; }
        c.across = -0.3 * side * hard;
        c.hurt += 0.05 * hard.min(4.0) * k::RAGE_WEAK * self.damage;
        let p = road.at(c.s);
        let (rx, rz) = (p.psi.cos(), p.psi.sin());
        let (x, z, out, v) = (p.x + rx * c.d, p.z + rz * c.d, side * c.half_wid, c.speed);
        crash.dent(i + 1, x, z, p.psi + c.yaw, x + rx * out, 0.55, z + rz * out, -rx * side, -rz * side, hard + 1.0, 0.8, WALL_HIT, -p.psi.sin() * v, p.psi.cos() * v);
    }

    /// It has had enough: the wheels lock, it spins out and stays where it stops.
    fn perish(&mut self, i: usize, road: &dyn Road, crash: &mut CrashWorld) {
        let way = side_of(self.c[i].across);
        let rolling = !crash.active[i + 1];
        self.relent(i, crash);
        self.downed = i + 1;
        if !rolling { return; }
        self.wake(i, road, crash);
        crash.spin(i + 1, way * k::PANIC_SPIN);
    }

    /// An angry driver after the player: an ordinary car driven hard, with ordinary brakes and grip.
    fn hunt(&mut self, i: usize, dt: f64, road: &dyn Road, car: &Car, crash: &mut CrashWorld) {
        let me = car.pose;
        let anger = self.fury(i);
        let c = &mut self.c[i];
        let (psycho, v, ds, lens, wide) = (c.level == PSYCHO, c.speed, c.s - me.s, c.half_len + HALF_LENGTH, c.half_wid + HALF_BODY);
        c.rage -= dt; c.mode_t += dt;
        for t in [&mut c.quiet, &mut c.recoil, &mut c.swerve, &mut c.struck] { if *t > 0.0 { *t -= dt; } }
        let last = c.mode == BACK || c.mode == BOOM;
        // You stopped. It backs off for a run-up, or is far enough behind already, and then it comes at you flat out.
        if !last && self.halted > 1.2 && k::KAMIKAZE >= 0.5 && !car.dead {
            let way = if self.chance.next() < 0.5 { -1.0 } else { 1.0 };
            c.miss = way * self.chance.range(0.15, 0.55);
            self.turn_to(i, if ds < -45.0 { BOOM } else { BACK }, 12.0);
        }
        if self.c[i].mode == BACK || self.c[i].mode == BOOM { self.charge(i, dt, road, car, ds, lens, crash); return; }
        let waits = crash.active[0] || car.u < 6.0; // you crashed or stopped: it hangs back until you go again
        if waits { self.c[i].rage -= dt * 2.0; if self.c[i].mode != CHASE { self.turn_to(i, CHASE, 99.0); } }
        if self.c[i].rage <= 0.0 || anger <= 0.0 || k::RAGE_MANY <= 0.0 || ds.abs() > k::RAGE_FAR || car.dead { self.relent(i, crash); return; }

        let c = self.c[i];
        let width = self.lanes.width;
        let (t, done) = (c.mode_t, c.mode_t > c.mode_len);
        let (mut spot, mut want, mut blocks) = (-(lens + 8.5 - 4.0 * anger), self.late_d, false);
        if waits { spot -= 8.0; }
        match c.mode {
            CHASE => {
                if ds > -lens - 1.0 { // still in front of you: get out of your lane first, then drop back beside you
                    let off = c.d - me.d;
                    let first = if off > 0.3 || (off > -0.3 && me.d < 0.0) { 1.0 } else { -1.0 };
                    let side = if self.open(i, me.d + first * width, road) || off.abs() > wide { first } else { -first };
                    want = me.d + side * width.max(wide + 1.0);
                    blocks = off.abs() < wide + 0.3;
                }
                if !waits && (ds - spot).abs() < 5.0 && (c.d - me.d).abs() < 1.2 { let len = if psycho { self.rng.range(0.7, 1.5) } else { self.rng.range(2.5, 5.0) * (1.2 - anger) }; self.turn_to(i, TAIL, len); }
            }
            TAIL => {
                want += 0.45 * (self.clock * 2.4).sin();
                if ds < spot - 25.0 || ds > 0.0 { self.turn_to(i, CHASE, 99.0); }
                else if done && psycho && self.rng.next() < 0.7 { self.turn_to(i, RAM, 4.0); }
                else if done {
                    let first = if me.d > 0.0 { -1.0 } else { 1.0 }; // get between you and the open road
                    let flank = if self.open(i, me.d + first * width, road) { first } else if self.open(i, me.d - first * width, road) { -first } else { 0.0 };
                    self.c[i].flank = flank;
                    if flank == 0.0 { self.c[i].mode_len = t + 1.0; }
                    else { let m = if self.rng.next() < if psycho { 0.85 } else { 0.6 } { PULL } else { PASS }; self.turn_to(i, m, 9.0); }
                }
            }
            PULL => {
                spot = 0.0; want = me.d + c.flank * (wide + 1.1);
                if done { self.turn_to(i, CHASE, 99.0); }
                else if ds.abs() < 2.0 && t > 1.2 { self.turn_to(i, SQUEEZE, 2.4 + 1.6 * anger); }
            }
            SQUEEZE => {
                spot = 0.0; want = me.d + c.flank * (wide + if c.recoil > 0.0 { 1.2 } else if psycho { -0.8 } else { 0.4 - 0.9 * anger });
                if done || ds.abs() > 6.0 { let m = if self.rng.next() < 0.5 { PASS } else { CHASE }; self.turn_to(i, m, 7.0); }
            }
            PASS => {
                spot = lens + 14.0 - 4.0 * anger; want = me.d + c.flank * (wide + 1.3);
                if done { self.turn_to(i, CHASE, 99.0); }
                else if ds > spot - 1.5 { self.turn_to(i, CUT, 4.0); self.c[i].signal = -c.flank as i32; }
            }
            CUT => {
                spot = lens + 14.0 - 4.0 * anger;
                if ds < lens + 5.0 { self.turn_to(i, CHASE, 99.0); }
                else if (c.d - me.d).abs() < 0.9 { self.turn_to(i, CHECK, 1.3 + 0.5 * anger); }
                else if done { self.turn_to(i, CHASE, 99.0); }
            }
            RAM => if c.recoil > 0.0 || done || ds > -lens * 0.6 { self.turn_to(i, CHASE, 99.0); }, // straight into your tail, then it drops back for the next one
            CHECK => { want = c.d; if done || v < 9.0 { self.turn_to(i, CHASE, 99.0); } }
            _ => {}
        }
        let mode = self.c[i].mode;

        if (self.tick + i) % 4 == 0 { self.plan(i, road, car, want, mode, crash); }

        // speed: hold the chosen spot next to you, inside what the car, the bend and the cars ahead allow
        if (self.tick + i) % 8 == 0 { self.c[i].bend_max = self.bend(i, 6.2, road) as f32; }
        let late_u = self.late_u;
        let c = &mut self.c[i];
        let bend_max = c.bend_max as f64;
        let aim = (late_u + clamp((spot - ds) * 0.55, -7.0, 14.0)).min(k::RAGE_TOP).min(bend_max);
        let goal = if mode == RAM { (late_u + 4.2).min(k::RAGE_TOP).min(bend_max) } else { aim }; // hard enough to feel, too soft to wreck you
        let mut accel = clamp((goal - v) * 1.6, if blocks { 0.0 } else { -5.5 }, 5.6 * (0.7 + 0.3 * anger) * (1.0 - (v / k::RAGE_TOP.max(1.0)).powi(2)));
        if mode == CHECK { accel = accel.min(if t < 0.4 { -0.5 } else { -(3.0 + 3.0 * anger) }); }
        let gap = c.seen_gap;
        if gap < 1e8 {
            let safe = (c.seen_lead.powi(2) + 2.0 * (7.0 + 3.5 * anger) * (gap - 1.5).max(0.0)).sqrt();
            if v > safe - 1.0 { accel = accel.min((safe - v) * 5.0); }
        }
        accel = clamp(accel, -k::HARDEST_BRAKE, 6.0);
        c.braking = accel < -1.4 || mode == CHECK;
        let locked = if accel < -7.0 && v > 9.0 { 1.0 } else { 0.0 };
        c.skid += (locked - c.skid) * (dt * 6.0).min(1.0);
        c.speed = (v + accel * dt).max(0.0);
        c.s += c.speed * dt;
        let (plan_d, struck) = (c.plan_d, c.struck);
        self.slide(i, dt, plan_d, if mode == SQUEEZE { if psycho { 2.4 } else { 0.7 + 0.8 * anger } } else { 3.2 }, if struck > 0.0 { 2.5 } else { 6.0 });
        let (lane, goal) = (self.lane_at(self.c[i].d), self.lane_at(plan_d));
        let loud = matches!(mode, CHASE | TAIL | PULL | SQUEEZE | RAM);
        let c = &mut self.c[i];
        (c.lane, c.goal) = (lane, goal);
        c.flash = loud && ds.abs() < 70.0 && self.clock % 1.2 < 0.75 && self.clock % 0.15 < 0.08;
        if loud && ds.abs() < 40.0 && c.quiet <= 0.0 {
            let len = 0.35 + 0.8 * self.rng.next();
            self.honk(i, car, len);
            if self.c[i].quiet > 0.0 { self.c[i].quiet = k::HONK_WAIT.min(self.rng.range(1.0, 2.6) * if psycho { 0.5 } else { 1.0 }); }
        }
    }

    /// The end of it: back up for a run at you, then full throttle into you. You see it coming, and you can still get out of the way.
    #[allow(clippy::too_many_arguments)]
    fn charge(&mut self, i: usize, dt: f64, road: &dyn Road, car: &Car, ds: f64, lens: f64, crash: &mut CrashWorld) {
        let me = car.pose;
        self.c[i].rage += dt; // no giving up now
        if car.dead || k::RAGE_MANY <= 0.0 { self.relent(i, crash); return; }
        let c = self.c[i];
        let (t, mut v, mut want, width) = (c.mode_t, c.speed, self.late_d, self.lanes.width);
        if c.mode == BACK {
            let mut room = 99.0f64;
            for (j, o) in self.c.iter().enumerate() { if j != i && o.live && o.s < c.s && (o.d - c.d).abs() < c.half_wid + o.half_wid + 0.3 { room = room.min(c.s - o.s - c.half_len - o.half_len); } }
            if ds > -lens - 2.0 { // still beside or in front of you: around you first
                let off = c.d - me.d;
                let side = if off.abs() > 0.3 { sign(off) } else if me.d > 0.0 { -1.0 } else { 1.0 };
                let to = me.d + side * width;
                let fits = to.abs() < road.edge(c.s, side_of(to)) - c.half_wid - 0.3;
                want = me.d + if fits { side } else { -side } * width;
            }
            let clear = ds < -lens - 1.0 || (c.d - me.d).abs() > c.half_wid + HALF_BODY + 0.3;
            let goal = if !clear && ds < lens + 6.0 { 6.0 } else { -((2.0 * 6.0 * (room - 3.0).max(0.0)).sqrt().min(20.0)) }; // needs to roll to get out from in front of you
            v = clamp(v + clamp((goal - v) * 2.0, -7.0, 9.0) * dt, -20.0, 70.0);
            if car.u > 12.0 { self.turn_to(i, CHASE, 99.0); }
            else if ds < -k::KAMIKAZE_RUN || (ds < -20.0 && room < 5.0) || (t > c.mode_len && ds < -lens - 4.0) { self.turn_to(i, BOOM, 12.0); }
        } else {
            want += c.miss;
            if ds > -(v * 0.6).max(8.0) { want = c.plan_d; } // too late to steer
            if (self.tick + i) % 8 == 0 { self.c[i].bend_max = self.bend(i, 8.0, road) as f32; }
            let mut accel = clamp((k::RAGE_TOP.min(self.c[i].bend_max as f64) - v) * 2.0, -6.0, k::KAMIKAZE_PULL * (1.0 - (v.max(0.0) / 95.0).powi(2)));
            if c.seen_gap < 1e8 && v > 0.0 { let safe = (c.seen_lead.powi(2) + 2.0 * 9.0 * (c.seen_gap - 1.5).max(0.0)).sqrt(); if v > safe - 1.0 { accel = (-k::HARDEST_BRAKE).max(accel.min((safe - v) * 5.0)); } }
            v = v.min(0.0).max(v + accel * dt);
            if ds > lens || t > c.mode_len || (car.u > 20.0 && ds < -60.0) { self.turn_to(i, CHASE, 99.0); } // missed you
        }
        let c = &mut self.c[i];
        c.braking = false; c.skid *= 1.0 - (dt * 6.0).min(1.0);
        c.speed = v; c.s += v * dt;
        let mode = c.mode;
        if (self.tick + i) % 4 == 0 { self.plan(i, road, car, want, mode, crash); }
        if crash.active[i + 1] { return; }
        let plan_d = self.c[i].plan_d;
        self.slide(i, dt, plan_d, 3.4, 6.0);
        let (lane, goal) = (self.lane_at(self.c[i].d), self.lane_at(plan_d));
        let c = &mut self.c[i];
        (c.lane, c.goal) = (lane, goal);
        c.flash = self.clock % 0.3 < 0.15;
        if c.mode == BOOM && c.quiet <= 0.0 { self.honk(i, car, 1.2); if self.c[i].quiet > 0.0 { self.c[i].quiet = 0.9; } }
    }

    /// Is the strip of road at d, right beside this car and a bit ahead, empty enough to move into?
    fn open(&self, i: usize, d: f64, road: &dyn Road) -> bool {
        let c = &self.c[i];
        let edge = road.edge(c.s, side_of(d)) - c.half_wid - 0.3;
        if d.abs() > edge { return false; }
        for (j, o) in self.c.iter().enumerate() {
            if j == i || !o.live || (o.d - d).abs() > c.half_wid + o.half_wid + 0.4 { continue; }
            let (ds, own, dv) = (o.s - c.s, c.half_len + o.half_len, c.speed - o.speed);
            if ds > -own - 3.0 + (dv * 1.5).min(0.0) && ds < own + 14.0 + (dv * 1.5).max(0.0) { return false; }
        }
        true
    }

    /// One look around for an angry driver: who is in front, who is beside, and whether to go around.
    fn plan(&mut self, i: usize, road: &dyn Road, car: &Car, want: f64, mode: u8, crash: &mut CrashWorld) {
        let me = car.pose;
        let c = self.c[i];
        let (s, d, v, w, width) = (c.s, c.d, c.speed, c.half_wid, self.lanes.width);
        let (mut lo, mut hi, mut gap, mut lead, mut left, mut right, mut hitting) = (-road.edge(s, -1.0) + w + 0.3, road.edge(s, 1.0) - w - 0.3, 1e9, 0.0, 200.0f64, 200.0f64, None);
        for (j, o) in self.c.iter().enumerate() {
            if j == i || !o.live { continue; }
            let ds = o.s - s;
            if ds < -40.0 || ds > 200.0 { continue; }
            let (own, both, dd, dv) = (c.half_len + o.half_len, w + o.half_wid, o.d - d, v - o.speed);
            if ds.abs() < own - 0.15 && dd.abs() < both - 0.08 { hitting = Some(j); }
            if dd.abs() < both + 0.15 { if ds > 0.0 && ds - own < gap { gap = ds - own; lead = o.speed; } }
            else if ds > -own - 1.5 + dv.min(0.0) && ds < own + 2.0 + (dv * 0.9).max(0.0) { if dd > 0.0 { hi = hi.min(o.d - both - 0.3); } else { lo = lo.max(o.d + both + 0.3); } }
            let near = if ds > -own - 2.0 + (dv * 1.5).min(0.0) { (ds - own).max(0.0) } else { 200.0 };
            if (dd + width).abs() < both + 0.3 { left = left.min(near); }
            if (dd - width).abs() < both + 0.3 { right = right.min(near); }
        }
        if let Some(j) = hitting { self.wake(i, road, crash); self.wake(j, road, crash); return; } // it got it wrong

        // the player counts too: never through you, and never against the wall with no room left
        let (ds, lens, both, dd) = (me.s - s, c.half_len + HALF_LENGTH, w + HALF_BODY, me.d - d);
        let push = if mode == SQUEEZE && c.recoil <= 0.0 { if c.level == PSYCHO { -0.8 } else { 0.4 - 0.9 * self.fury(i) } } else { 0.45 };
        if ds.abs() < lens + 1.0 + ((v - car.u) * 0.8).max(0.0)
            && (dd.abs() >= both - 0.3 && mode != CHASE && mode != RAM && mode != BOOM || ds.abs() < lens) {
            if dd > 0.0 { hi = hi.min(me.d - both - push).min(road.edge(s, 1.0) - HALF_BODY * 2.0 - 0.6 - w); }
            else { lo = lo.max(me.d + both + push).max(-road.edge(s, -1.0) + HALF_BODY * 2.0 + 0.6 + w); }
        }
        let mut plan_d = c.plan_d;
        let mut swerve = c.swerve;
        if (mode == RAM || mode == BOOM) && ds > 0.0 && ds - lens < gap { gap = 1e9; } // nothing but you ahead: no braking for you
        else if ds > 0.0 && dd.abs() < both + 0.15 && ds - lens < gap { gap = ds - lens; lead = self.late_u.max(0.0); }
        else if swerve <= 0.0 && gap < 14.0 + (v - lead).max(0.0) * 2.8 && (lead < car.u - 1.0 || ds.abs() > 25.0) && mode != CHECK {
            // someone slow in the way: around them, on the side with more road
            let (a, b) = (if d - width > lo { left } else { 0.0 }, if d + width < hi { right } else { 0.0 });
            if a.max(b) > gap + 12.0 { plan_d = self.centre(self.lane_at(d + if b > a || (a == b && want > d) { width } else { -width })); swerve = 1.3; }
        }
        if swerve <= 0.0 { plan_d = want; }
        let c = &mut self.c[i];
        (c.seen_gap, c.seen_lead, c.swerve) = (gap, lead, swerve);
        c.plan_d = if lo > hi { d } else { clamp(plan_d, lo, hi) };
    }

    /// Nobody corners harder than about 0.35 g: the fastest speed for the bend ahead.
    fn bend(&self, i: usize, grip: f64, road: &dyn Road) -> f64 {
        let Npc { speed: v, s, .. } = self.c[i];
        let mut most = 1e9f64;
        let grip = grip * road.brisk(s);
        for n in 0..4 {
            let far = n as f64 * (4.0 + v * 0.8);
            let kk = road.at(s + far).k.abs();
            if kk > 0.002 { most = most.min((grip / kk + 2.0 * 2.2 * far).sqrt()); }
        }
        most
    }

    /// The fastest an ordinary driver goes here: the bend ahead, and the pace of the place, a little different for each.
    fn legal(&self, i: usize, road: &dyn Road) -> f64 { self.bend(i, 3.4, road).min(road.pace(self.c[i].s) + (i % 7) as f64 * 0.5) }

    /// What this driver sees: the car ahead, and whether the road is about to fill up.
    fn look(&mut self, i: usize, car: &Car) {
        // follow whoever is ahead in either lane this car is using
        let c = self.c[i];
        let (mut gap, mut lead) = (1e9, 0.0);
        for (j, o) in self.c.iter().enumerate() {
            if j == i || !o.live || self.aside(j) { continue; }
            let ds = o.s - c.s;
            if ds <= 0.0 || ds > 150.0 { continue; }
            let wide = (o.d - c.d).abs() < self.lanes.width / 2.0;
            let same = o.lane == c.lane || o.goal == c.goal || o.goal == c.lane;
            if !wide && !same { continue; }
            let g = ds - c.half_len - o.half_len;
            if g < gap { gap = g; lead = o.speed; }
        }
        let pd = car.pose.s - c.s;
        if pd > 0.0 && pd < 110.0 && (car.pose.d - c.d).abs() < 2.1 {
            let g = pd - c.half_len - HALF_LENGTH;
            if g < gap { gap = g; lead = car.u.max(0.0); }
        }

        // someone alongside: sit still in the lane and leave a slot the player's car fits through
        let (mut nudge, mut beside) = (0.0, false);
        for (j, o) in self.c.iter().enumerate() {
            if j == i || !o.live || (o.s - c.s).abs() > c.half_len + o.half_len + k::ALONGSIDE { continue; }
            let step = o.lane - c.lane;
            if step != 1 && step != -1 { continue; }
            beside = true;
            nudge -= step as f64 * ((k::SLOT + c.half_wid + o.half_wid - self.lanes.width) / 2.0).max(0.0);
        }

        // never close the last gaps: hang back instead of joining a row that is full
        let ahead = self.lanes_taken(c.s + k::ROW_GAP * 0.6, k::ROW_GAP * 0.62, i);
        let mine = (1 << c.lane) | (1 << c.goal);
        let mut slow = 1e9f64;
        if self.bits(ahead | mine) > self.abreast() {
            for (j, o) in self.c.iter().enumerate() {
                if j == i || !o.live { continue; }
                let ds = o.s - c.s;
                // the closer the row, the slower: also holds back when everybody ahead brakes for a bend
                if !self.aside(j) && ds > 0.0 && ds < k::ROW_GAP * 1.25 { slow = slow.min((o.speed - 1.0 + (ds - k::ROW_GAP).min(0.0) * 0.3).max(1.5)); }
            }
        }
        let c = &mut self.c[i];
        c.nudge = nudge as f32; c.beside = beside;
        (c.seen_gap, c.seen_lead, c.seen_slow) = (gap, lead, slow);
    }

    fn drive(&mut self, i: usize, dt: f64, road: &dyn Road, car: &Car) {
        if (self.tick + i) % 8 == 0 { self.c[i].bend_max = self.legal(i, road) as f32; }
        let c = self.c[i];
        let v = c.speed;
        let style = &STYLES[c.kind as usize];
        let mut cruise = c.cruise * k::PACE_ALL;
        if c.riled > 0.0 { cruise = cruise.max(k::CHASE_MAX.min(car.u + k::CHASE_FASTER)); }
        if c.cool > 0.0 { cruise = cruise.max(v * 0.9); } // lets off instead of stopping dead
        if c.heard > 0.0 && self.siren { cruise *= if c.yields < 0 && c.lane == self.many() - 1 { 1.25 - c.hurry * 0.1 } else { c.hurry }; } // in your way with nowhere to go: on, until there is a gap
        cruise = cruise.min(c.bend_max as f64);
        let to_wreck = self.wreck_s - c.s;
        if to_wreck > -8.0 && to_wreck < 80.0 { cruise *= k::LOOK_WRECK; } // everyone slows down to look
        let share = (v / cruise.max(1.0)).powi(4);
        let mut accel = style.accel * (1.0 - share);

        if (self.tick + i) % 4 == 0 { self.look(i, car); }
        let squeeze = self.squeeze();
        let clock = self.clock;
        let c = &mut self.c[i];
        let (gap, lead) = (c.seen_gap, c.seen_lead);
        if c.seen_slow < 1e8 { accel = accel.min((c.seen_slow - v) * 1.4); }
        if gap < 1e8 {
            let want = k::NOSE + (v * style.gap * squeeze + (v * (v - lead)) / (2.0 * (k::COMFORT * k::COMFORT_BRAKE).sqrt())).max(0.0);
            let q = want / gap.max(0.6);
            accel = accel.min(k::COMFORT * (1.0 - share - q * q));
        }
        if c.scare > 0.0 { accel = accel.min(-k::SCARE_BRAKE); }
        // brake lights come on first, real slowing follows, so there is always a warning
        if c.slip > 0.0 { accel = accel.min(if c.slip > 0.8 { -0.6 } else { -4.0 }); }
        if c.act == STOMP { accel = accel.min(if c.act_t < 0.9 { -0.5 } else { -4.5 }); }
        accel = accel.max(-k::HARDEST_BRAKE);
        c.braking = accel < -1.4 || c.slip > 0.0 || c.act == STOMP;
        c.speed = (v + accel * dt).max(0.0);
        c.s += c.speed * dt;

        // stamping on the brakes: the wheels lock and the tail wags
        let locked = accel < -3.9 && v > 9.0;
        c.skid += (locked as u8 as f64 - c.skid) * (dt * if locked { 8.0 } else { 4.0 }).min(1.0);
        c.yaw += c.skid * k::FISHTAIL * k::FISHTAIL_SPEED * (clock * k::FISHTAIL_SPEED + c.phase).cos() * dt;

        // lane changes: blink first, then move over about two and a half seconds
        c.timer -= dt;
        if c.act > 0 { self.fumble(i, dt, car); }
        else if c.move_t > 0.0 {
            let time = style.move_time;
            c.move_t = (c.move_t + dt / time).min(1.0);
            let t = c.move_t;
            let e = t * t * t * (t * (6.0 * t - 15.0) + 10.0);
            let to = self.lanes.centre(c.goal as f64);
            c.d = c.from_d + (to - c.from_d) * e;
            let rate = ((to - c.from_d) * 30.0 * t * t * (t - 1.0) * (t - 1.0)) / time;
            c.yaw = rate.atan2(c.speed.max(6.0));
            if t >= 1.0 {
                c.lane = c.goal;
                (c.move_t, c.signal, c.yaw) = (0.0, 0, 0.0);
                c.timer = self.rng.range(4.0, 14.0) * if c.kind == SPEEDER { 0.35 } else { 1.0 };
                if c.kind == DISTRACTED && self.rng.next() < 0.4 { c.stale = self.rng.range(3.0, 8.0); c.stale_side = sign(to - c.from_d) as i32; }
            }
        } else if c.signal != 0 {
            if c.timer <= 0.0 {
                let (heard, goal) = (c.heard, c.goal);
                let ok = if heard > 0.0 { self.squeeze_in(i, goal, car) } else { self.free(i, goal, car, false) && self.rng.next() > k::ABORT }; // now and then they change their mind
                let c = &mut self.c[i];
                if ok { c.move_t = 1e-6; c.from_d = c.d; }
                else { c.goal = c.lane; c.signal = 0; c.timer = self.rng.range(1.5, 5.0); }
            }
        } else {
            let t = clock + c.phase;
            let roam = style.wander * ((t * 0.55).sin() + 0.5 * (t * 1.27).sin());
            let wall = road.edge(c.s, side_of(c.d)) - c.half_wid - 0.2;
            let near = clamp(self.lanes.centre(c.lane as f64) + c.nudge as f64 + if c.beside { roam * k::WANDER_NEAR } else { roam } + c.dodge, -wall, wall);
            let drift = (near - c.d) * (dt * if c.dodge.abs() > 0.1 { 2.6 } else { 0.8 }).min(1.0);
            c.d += drift;
            c.yaw += ((drift / dt).atan2(v.max(8.0)) - c.yaw) * (dt * 6.0).min(1.0);
            if c.timer <= 0.0 {
                let stuck = gap < if lead < v * 0.6 { 110.0 } else { 45.0 } && lead < cruise - 1.5;
                c.timer = self.rng.range(0.8, 2.2) * if c.kind == SPEEDER { 0.5 } else { 1.0 };
                if c.heard <= 0.0 && (stuck || self.rng.next() < style.restless) { let first = if self.rng.next() < 0.5 { -1 } else { 1 }; self.want_lane(i, car, first); }
            }
        }
    }

    /// Is there room to move into this lane, without boxing in the road or the player?
    fn free(&self, i: usize, lane: i32, car: &Car, blind: bool) -> bool {
        let c = &self.c[i];
        if lane < 0 || lane >= self.many() || (c.kind == TRUCK && lane < self.many() - 3) { return false; }
        for (j, o) in self.c.iter().enumerate() {
            if j == i || !o.live || self.aside(j) || (o.lane != lane && o.goal != lane) { continue; }
            let ds = o.s - c.s;
            let closing = c.speed - o.speed;
            let own = c.half_len + o.half_len - 4.6; // longer vehicles need more room
            if ds > -12.0 - own + (closing * 2.5).min(0.0) && ds < 13.0 + own + (closing * 2.5).max(0.0) { return false; }
        }
        let mask = self.lanes_taken(c.s, k::ROW_GAP, i);
        if blind && mask == 0 { return true; } // nobody else around: one car alone never closes the road
        if self.bits(mask | (1 << lane) | (1 << c.lane)) > self.abreast() { return false; }
        blind || !self.in_your_way(i, lane, car) // give the player about two seconds of warning
    }

    fn watch_pass(&mut self, i: usize, road: &dyn Road, car: &Car, crash: &CrashWorld) {
        let c = &mut self.c[i];
        let (rel, side, closing) = (c.s - car.pose.s, c.d - car.pose.d, car.u - c.speed);
        let gap = side.abs() - c.half_wid - HALF_BODY;
        // Fire just before the cars are level, so the sound peaks as they pass.
        let lead = closing.abs() * 0.07;
        let now = if rel > lead { 1 } else if rel < -lead { -1 } else { 0 };
        if !c.told && c.side != 0 && now != c.side && closing.abs() > 5.0 && gap < 5.0 && self.passes.len() < 8 {
            let near = gap < k::NEAR_GAP && gap > -0.2 && closing.abs() > k::NEAR_SPEED && !c.touched;
            self.passes.push(Pass { side: if side > 0.0 { 1.0 } else { -1.0 }, gap: gap.max(0.0), closing: closing.abs(), near });
            if near { self.near_misses += 1; self.startle(i, road, car, crash); }
            self.c[i].told = true;
        }
        let c = &mut self.c[i];
        if rel.abs() > 25.0 { c.told = false; c.touched = false; }
        if now != 0 { c.side = now; }
    }

    // ---- contact with the player while the player is still driving normally
    fn collide(&mut self, i: usize, road: &dyn Road, car: &mut Car, crash: &mut CrashWorld) {
        let slot = i + 1;
        let body = crash.active[slot];
        let c = self.c[i];
        let p = road.at(c.s);
        let (mut tx, mut tz) = (p.x + p.psi.cos() * c.d, p.z + p.psi.sin() * c.d);
        let (mut tyaw, mut wide) = (p.psi + c.yaw, c.half_wid);
        if body {
            // the height counts from its wheels, and those are on top when it lies on its roof
            let up = crash.upright[slot];
            let (tilt, tall, (ux, uz)) = ((1.0 - up * up).max(0.0).sqrt(), c.height, crash.roofward(slot));
            if crash.y[slot] + up.min(0.0) * tall - tilt * wide > 1.3 { return; } // flying over
            tx = crash.x[slot] + ux * tall / 2.0; tz = crash.z[slot] + uz * tall / 2.0; tyaw = crash.yaw(slot); // on its side it is as wide as it was tall
            if (ux * tyaw.cos() + uz * tyaw.sin()).abs() > tilt * 0.7 { wide = up.abs() * wide + tilt * tall / 2.0; }
        }
        let me = car.pose;
        let Some(h) = overlap(me.x, me.z, me.yaw, HALF_LENGTH, HALF_BODY, tx, tz, tyaw, c.half_len, wide) else { return }; // normal points from the player to the other car
        let mass = self.mass_of(i);
        // Forgiving hits: the player's car counts as heavier than it is, so it shoves cars aside and rolls on.
        let easy = car.forgive;
        let truck = self.bulky(i);
        let mine = car.num.mass * (1.0 + if truck { k::HEAVY_TRUCK } else { k::HEAVY } * easy);
        let total = mine + mass;
        let (fx, fz, rx, rz) = (p.psi.sin(), -p.psi.cos(), p.psi.cos(), p.psi.sin());
        let (ovx, ovz) = if body { (crash.vx[slot], crash.vz[slot]) } else { (fx * c.speed + rx * c.across, fz * c.speed + rz * c.across) };
        let (ax, az) = (h.px - me.x, h.pz - me.z);
        let rvx = car.vx - car.yaw_rate * az - ovx;
        let rvz = car.vz + car.yaw_rate * ax - ovz;
        let into = rvx * h.nx + rvz * h.nz;
        let side = side_of(c.d - me.d);
        let o = &mut self.c[i];
        o.touched = true;
        if o.act > 0 { o.gone = 2; o.signal = 0; } // wakes up and goes back to its own lane
        if o.rage > 0.0 { o.recoil = if o.level == PSYCHO { 0.8 } else { 1.2 }; } else if into > 0.3 { self.provoke(i, 1.0, road, car, crash); }

        let back = if body { h.depth } else { h.depth * (mass / total) };
        car.pose.x -= h.nx * back;
        car.pose.z -= h.nz * back;
        let me = car.pose;
        let o = &mut self.c[i];
        if !body {
            o.s += (h.nx * fx + h.nz * fz) * (h.depth - back);
            o.d += (h.nz * fx - h.nx * fz) * (h.depth - back);
        }
        let near_wall = o.d.abs() > self.lanes.half_width() - 2.5;
        let bomb = o.rage > 0.0 && o.mode == BOOM && !body && into > 6.0;
        if bomb || into > k::HARD_HIT + if truck { k::EASY_HIT_TRUCK } else { k::EASY_HIT } * easy {
            // Too hard for simple physics: both cars become real 3D bodies this very step.
            car.wants_crash = true;
            self.wake(i, road, crash);
            if bomb { // somebody goes over: you, it, or both
                let who = self.chance.next();
                let way = side_of(me.d - self.c[i].d);
                if who < 0.45 { crash.set_eager(0, -way); }
                if who > 0.35 { crash.set_eager(slot, way); }
                self.c[i].hurt = self.c[i].hurt.max(1.0); self.boom = i + 1;
            } else if easy > 0.0 && !truck { // it peels off to the side instead of riding on your nose
                let push = if near_wall { -sign(self.c[i].d) } else { side } * mass * into.min(30.0) * k::SHOVE_HARD * easy;
                crash.push(slot, tx, 0.5, tz, rx * push, rz * push);
            }
            self.crashes += 1;
            car.register_hit(into, side);
            return;
        }
        car.scrape = car.scrape.max(0.5);
        let furious = self.c[i].rage > 0.0 && !body;
        let beside = h.nx * rx + h.nz * rz;
        let yours = if beside.abs() > 0.7 { (car.vx * rx + car.vz * rz) * sign(beside) > 0.4 } else { h.nx * fx + h.nz * fz > 0.0 };
        let fresh = furious && self.shoved(i, into, yours, side);
        crash.rub(0, slot as i32, me.x, me.z, me.yaw, h.px, 0.55, h.pz, -h.nx, -h.nz, -rvx, -rvz);
        // a loose car never rides along on your nose: the longer you push it, the harder it slews off to the open side
        if body && !truck && beside.abs() < 0.7 && self.c[i].s > me.s && car.u > 4.0 {
            let o = &mut self.c[i];
            o.rode += STEP;
            let edge = road.edge(o.s, side) - o.half_wid;
            let way = if o.d.abs() > edge - 0.6 && sign(o.d) == side { -side } else { side };
            let aside = way * mass * (6.0 + o.rode * 35.0).min(16.0) * STEP;
            crash.push(slot, tx - fx * o.half_len * 0.35, 0.5, tz - fz * o.half_len * 0.35, rx * aside, rz * aside);
        }
        if into <= 0.0 { return; }
        let arm = ax * h.nz - az * h.nx;
        let turn = k::BUMP_TURN * (1.0 - k::BUMP_EASE * easy);
        let inertia = mine * car.num.yaw_radius.powi(2);
        let j = ((1.0 + k::BUMP_BOUNCE) * into) / (1.0 / mine + 1.0 / mass + (arm * arm * turn) / inertia);
        let (slip_x, slip_z) = (-h.nz, h.nx);
        let slip = rvx * slip_x + rvz * slip_z;
        let jt = -sign(slip) * (k::BUMP_GRIP * j + 200.0).min(slip.abs() * mine * 0.2);
        let (jx, jz) = (-h.nx * j + slip_x * jt, -h.nz * j + slip_z * jt);
        let own = car.num.mass / mine;
        car.impulse(h.px, h.pz, jx * own, jz * own, turn);
        car.refresh();
        if into > 1.2 || fresh {
            let y = 0.55;
            if into > 1.2 { crash.dent(0, me.x, me.z, me.yaw, h.px, y, h.pz, -h.nx, -h.nz, j / mine, 0.6, slot as i32, -rvx, -rvz); }
            if !furious || fresh { crash.dent(slot, tx, tz, tyaw, h.px, y, h.pz, h.nx, h.nz, if fresh { if yours { (j / mass).max(1.5) } else { 0.9 } } else { j / mass }, 0.6, 0, rvx, rvz); }
        }
        if (into > k::WAKE_AT && (yours || !furious)) || body { // when it rams you it keeps its wheels under it
            if !body { self.crashes += 1; }
            self.wake(i, road, crash);
            // and the car that was hit goes a little sideways, out of the way
            let aside = if into > k::WAKE_AT && !truck { (if near_wall { -sign(self.c[i].d) } else { side }) * mass * into * k::SHOVE * easy } else { 0.0 };
            crash.push(slot, h.px, 0.5, h.pz, -jx, -jz);
            if aside != 0.0 { crash.push(slot, tx, 0.5, tz, rx * aside, rz * aside); }
        } else {
            let o = &mut self.c[i];
            o.speed = (o.speed - (jx * fx + jz * fz) / mass).max(0.0);
            o.dodge = side * 0.4;
        }
        car.register_hit(into, side);
    }

    /// a truck or box truck: heavy, tall, and nothing a car can toss around
    pub fn bulky(&self, i: usize) -> bool { self.c[i].kind == TRUCK || self.c[i].height > 2.2 }

    /// a small hatchback is light, a minivan heavier than a sedan, and trucks are several times that
    pub fn mass_of(&self, i: usize) -> f64 {
        let c = &self.c[i];
        if c.kind == TRUCK { k::TRUCK_MASS } else if self.bulky(i) { k::BOX_MASS * (c.half_len / 3.4) }
        else { (k::CAR_MASS + c.half_len * k::CAR_MASS_LONG) * if c.height < 1.47 { 0.92 } else if c.height < 1.58 { 0.7 } else { 1.2 } }
    }

    /// Turn a normally driving car into a 3D body, keeping its place and speed.
    pub fn wake(&mut self, i: usize, road: &dyn Road, crash: &mut CrashWorld) {
        let slot = i + 1;
        if crash.active[slot] { return; }
        if self.c[i].rage > 0.0 { self.turn_to(i, CHASE, 99.0); } // a knock does not end it: once it rolls straight again it comes back
        let (mass, truck) = (self.mass_of(i), self.bulky(i));
        let c = &mut self.c[i];
        let p = road.at(c.s);
        let yaw = p.psi + c.yaw;
        let sh = Shape { half_wid: c.half_wid, half_len: c.half_len, height: c.height, mass, truck };
        let v = c.speed;
        crash.activate(slot, sh, p.x + p.psi.cos() * c.d, p.z + p.psi.sin() * c.d, yaw, yaw.sin() * v, -yaw.cos() * v, 0.0, c.s);
        (c.signal, c.move_t, c.act, c.gone, c.flash, c.across, c.dive, c.lean) = (0, 0.0, 0, 0, false, 0.0, 0.0, 0.0);
    }

    /// Anything about to touch a moving wreck joins the crash.
    pub fn spread(&mut self, road: &dyn Road, crash: &mut CrashWorld) {
        if crash.count == 0 { return; }
        for n in 0..crash.slots {
            if !crash.active[n] { continue; }
            let (ks, kl, kw) = if n > 0 { let o = &self.c[n - 1]; (o.s, o.half_len, o.half_wid) } else { (self.player_s, HALF_LENGTH, HALF_BODY) };
            let moving = crash.vx[n].hypot(crash.vz[n]);
            for i in 0..MAX_TRAFFIC {
                let c = self.c[i];
                if !c.live || crash.active[i + 1] || (c.s - ks).abs() > 14.0 { continue; }
                if moving < 1.0 && c.speed < 1.0 { continue; }
                let p = road.at(c.s);
                let (x, z) = (p.x + p.psi.cos() * c.d, p.z + p.psi.sin() * c.d);
                if overlap(crash.x[n], crash.z[n], crash.yaw(n), kl + 0.4, kw + 0.25, x, z, p.psi + c.yaw, c.half_len + 0.2, c.half_wid + 0.1).is_some() { self.wake(i, road, crash); }
            }
        }
    }

    /// Read a crashed car back into road terms, and decide whether it can carry on.
    fn follow(&mut self, i: usize, road: &dyn Road, crash: &mut CrashWorld) {
        let n = i + 1;
        let pos = road.project(crash.x[n], crash.z[n], self.c[i].s);
        let p = road.at(pos.s);
        let yaw = crash.yaw(n) - p.psi;
        let c = &mut self.c[i];
        (c.s, c.d) = (pos.s, pos.d);
        c.yaw = yaw.sin().atan2(yaw.cos());
        c.speed = (crash.vx[n] * p.psi.sin() - crash.vz[n] * p.psi.cos()).max(0.0);
        c.braking = c.hurt < 1.0;
        self.nearest_lane(i);
        let c = &mut self.c[i];
        if crash.roofed(n) { c.hurt = c.hurt.max(1.0); c.hot = false; } // on its roof it is finished, and so is the sign up there
        if c.hurt >= 1.0 { c.wreck = 3; return; }
        let age = crash.age[n];
        let steady = crash.calm[n] > 0.6 && crash.upright[n] > 0.97 && crash.tumble[n] < 0.5 && c.yaw.abs() < 0.6 && crash.y[n].abs() < 0.12;
        if age > 0.35 && steady && c.d.abs() < self.lanes.half_width() {
            crash.release(n);
            c.wreck = (c.hurt > k::LIMP_AT && c.rage <= 0.0) as u8;
            c.across = 0.0; c.plan_d = c.d;
            c.timer = 5.0;
        } else if age > 5.0 && c.speed < 0.4 { c.wreck = 3; if c.rage > 0.0 { self.relent(i, crash); self.downed = i + 1; } } // sideways or on its roof: done
    }
}

/// Do two boxes on the ground touch? How deep, which way, and about where.
#[allow(clippy::too_many_arguments)]
fn overlap(ax: f64, az: f64, ayaw: f64, al: f64, aw: f64, bx: f64, bz: f64, byaw: f64, bl: f64, bw: f64) -> Option<Hit> {
    let mut h = Hit { depth: 1e9, ..Default::default() };
    let (s1, c1, s2, c2) = (ayaw.sin(), ayaw.cos(), byaw.sin(), byaw.cos());
    let (dx, dz) = (bx - ax, bz - az);
    for (nx, nz) in [(s1, -c1), (c1, s1), (s2, -c2), (c2, s2)] {
        let ra = al * (s1 * nx - c1 * nz).abs() + aw * (c1 * nx + s1 * nz).abs();
        let rb = bl * (s2 * nx - c2 * nz).abs() + bw * (c2 * nx + s2 * nz).abs();
        let dist = dx * nx + dz * nz;
        let depth = ra + rb - dist.abs();
        if depth <= 0.0 { return None; }
        if depth < h.depth { let sg = side_of(dist); h.depth = depth; h.nx = nx * sg; h.nz = nz * sg; }
    }
    // contact point: average of the corners that lie inside the other box
    let (mut px, mut pz, mut n) = (0.0, 0.0, 0.0);
    for i in 0..4 {
        let (l, w) = (if i < 2 { 1.0 } else { -1.0 }, if i & 1 == 1 { 1.0 } else { -1.0 });
        let x = ax + s1 * l * al + c1 * w * aw;
        let z = az - c1 * l * al + s1 * w * aw;
        if ((x - bx) * s2 - (z - bz) * c2).abs() < bl + 0.02 && ((x - bx) * c2 + (z - bz) * s2).abs() < bw + 0.02 { px += x; pz += z; n += 1.0; }
        let x = bx + s2 * l * bl + c2 * w * bw;
        let z = bz - c2 * l * bl + s2 * w * bw;
        if ((x - ax) * s1 - (z - az) * c1).abs() < al + 0.02 && ((x - ax) * c1 + (z - az) * s1).abs() < aw + 0.02 { px += x; pz += z; n += 1.0; }
    }
    (h.px, h.pz) = if n > 0.0 { (px / n, pz / n) } else { ((ax + bx) / 2.0, (az + bz) / 2.0) };
    Some(h)
}
