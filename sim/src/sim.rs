//! Everything that moves, stepped together 120 times a second.
use crate::car::{Car, Controls, HALF_BODY, HALF_LENGTH};
use crate::crash::{CrashWorld, Shape, WALL_HIT};
use crate::numbers::k;
use crate::params;
use crate::road::Road;
use crate::traffic::{MAX_TRAFFIC, Traffic};

/// How much of a knock to your own car counts. Slow ones do little; from about 60 mph lost at once it is all of it.
pub fn counted(jolt: f64) -> f64 {
    let t = ((jolt - k::SOFT_FROM) / (k::SOFT_FULL - k::SOFT_FROM).max(1.0)).clamp(0.0, 1.0);
    1.0 - k::SOFT_HITS * (1.0 - t * t * (3.0 - 2.0 * t))
}
fn side_of(v: f64) -> f64 { if v < 0.0 { -1.0 } else { 1.0 } }

pub struct Sim {
    pub car: Car,
    pub traffic: Traffic,
    pub crash: CrashWorld,
    /// scales how fast cars break. 0 = nothing breaks for good.
    pub damage: f64,
    /// 0 = raw physics. 1 = you can shove cars aside, and hits do not throw you around as much.
    pub forgive: f64,
    /// speed change of the biggest hit to the player this step, m/s
    pub shock: f64,
    /// biggest hit of the crash going on now
    worst: f64,
    jolt: Vec<f64>,
}

impl Sim {
    pub fn new(num: params::Car, road: &dyn Road, seed: u32) -> Self {
        let crash = CrashWorld::new(MAX_TRAFFIC);
        let mut s = Sim { car: Car::new(num), traffic: Traffic::new(seed, road.lanes()), jolt: vec![0.0; crash.slots], crash, damage: 1.0, forgive: 1.0, shock: 0.0, worst: 0.0 };
        s.car.can_crash = true;
        s
    }
    pub fn tumbling(&self) -> bool { self.crash.active[0] }

    pub fn reset(&mut self, road: &dyn Road, speed: f64) {
        self.crash.release(0);
        self.jolt[0] = 0.0;
        self.car.repair();
        self.car.wants_crash = false;
        let s = self.car.pose.s;
        self.traffic.clear_near(s, &mut self.crash);
        self.car.place(Some(road), s, 0.0, speed, 0.0);
    }

    pub fn step(&mut self, input: &Controls, road: &dyn Road) {
        self.crash.begin();
        self.car.forgive = self.forgive;
        self.crash.forgive = self.forgive;
        self.shock = 0.0;
        if self.crash.active[0] { self.tumble(input, road); } else { self.car.step(input, Some(road)); }
        let (car, crash) = (&mut self.car, &mut self.crash);
        let w = car.wall_dent;
        if w.strength > 0.0 { crash.dent(0, car.pose.x, car.pose.z, car.pose.yaw, w.x, 0.55, w.z, w.nx, w.nz, w.strength, 0.8, WALL_HIT, -car.vx, -car.vz); }
        if car.scrape > 0.0 && !crash.active[0] { along_wall(car, crash, road); }
        self.traffic.damage = self.damage;
        self.traffic.step(road, car, crash);
        if car.wants_crash {
            car.wants_crash = false;
            let shape = Shape { half_wid: HALF_BODY, half_len: HALF_LENGTH, height: 1.42, mass: car.num.mass, truck: false };
            crash.activate(0, shape, car.pose.x, car.pose.z, car.pose.yaw, car.vx, car.vz, car.yaw_rate, car.pose.s);
        }
        crash.can_right = car.hurt < 1.0 && !car.dead;
        crash.step(road, car.pose.s);
        self.traffic.spread(road, crash);
        self.hurt();
        if !self.crash.active[0] { self.worst = 0.0; }
        self.worst = self.worst.max(self.shock);
    }

    fn tumble(&mut self, input: &Controls, road: &dyn Road) {
        let (car, crash) = (&mut self.car, &mut self.crash);
        car.from_body(crash.x[0], crash.z[0], crash.yaw(0), crash.vx[0], crash.vz[0], crash.yaw_rate[0], road);
        let age = crash.age[0];
        // your brake pedal still works while the crash plays out
        crash.brake[0] = crash.brake[0].max(input.brake);
        let straight = car.speed < 6.0 || car.v.atan2(car.u).abs() < k::BACK_SLIDE;
        if k::SELF_RIGHT < 0.5 && crash.roofed(0) { car.dead = true; } // on its top: finished, even if it rolls on
        let wheels_down = crash.upright[0] > 0.96 && crash.y[0].abs() < 0.12;
        if !car.dead && age > k::BACK_AGE - k::BACK_EASE * self.forgive && crash.calm[0] > k::BACK_CALM - k::BACK_CALM_EASE * self.forgive && wheels_down && straight && crash.tumble[0] < k::BACK_SPIN {
            crash.release(0);
            car.steady = k::HIT_HELP_TIME;
            if self.worst > k::SLOW_AT * 0.6 { car.loose = k::AFTER_TIME; }
        } else if age > k::ROOF_DEAD && (k::SELF_RIGHT < 0.5 || car.hurt >= 1.0) && crash.upright[0] < 0.5 && crash.tumble[0] < 0.4 { car.dead = true; } // on its roof or side
    }

    /// Add up damage. Several small knocks in a row count as one bigger hit.
    fn hurt(&mut self) {
        let (car, crash, jolt) = (&mut self.car, &mut self.crash, &mut self.jolt);
        for j in jolt.iter_mut() { *j *= k::JOLT_FADE; }
        for h in &mut crash.impacts {
            let old = jolt[h.slot];
            jolt[h.slot] += h.strength;
            let you = h.slot == 0;
            let limit = if you { k::LIFE_YOU * (1.0 + k::LIFE_EASE * self.forgive) } else { k::LIFE_NPC };
            let eased = |v: f64| if you { v * counted(v) } else { v };
            h.counts = if you { counted(jolt[0]) } else { 1.0 };
            let add = ((eased(jolt[h.slot]) / limit).powf(k::HURT_CURVE) - (eased(old) / limit).powf(k::HURT_CURVE)) * self.damage;
            if you {
                car.hurt += add;
                self.shock = self.shock.max(h.strength);
                if h.z < -1.0 { car.pull = (car.pull + h.dx * h.strength * h.counts * k::BENT_WHEEL * self.damage).clamp(-1.0, 1.0); }
                if car.hurt >= 1.0 { car.dead = true; }
            } else { let c = &mut self.traffic.c[h.slot - 1]; c.hurt += add * if c.rage > 0.0 && h.by <= 0 { 1.0 + 0.6 * k::RAGE_WEAK } else { 1.0 }; } // angry cars break sooner, by you and by walls
        }
    }
}

/// The side nearest the wall rubs along it.
fn along_wall(car: &Car, crash: &mut CrashWorld, road: &dyn Road) {
    let p = car.pose;
    let (sn, cs, side, psi) = (p.yaw.sin(), p.yaw.cos(), side_of(p.d), road.at(p.s).psi);
    let lean = (p.yaw - psi).sin().atan2(1.0) * side;
    let on = (lean * 12.0).clamp(-1.0, 1.0) * HALF_LENGTH * 0.86; // nose or tail first
    crash.rub(0, WALL_HIT, p.x, p.z, p.yaw, p.x + sn * on + cs * side * HALF_BODY, 0.5, p.z - cs * on + sn * side * HALF_BODY, -psi.cos() * side, -psi.sin() * side, -car.vx, -car.vz);
}
