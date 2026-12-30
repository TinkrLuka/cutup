//! What the engine talks to: one call per picture, plain numbers in and out.
//! Everything that drives is given on a flat road, as it is worked out. The engine tilts that whole flat world
//! to match the road under the player; cars further off already carry the difference (`rise`).
use crate::car::{Car, Controls, Pose, STEP};
use crate::chain::Chain;
use crate::crash::Impact;
use crate::numbers::{COP, COPDRIFT, DRIFT, GRIP, k};
use crate::rig::Rig;
use crate::road::Road;
use crate::sim::Sim;
use crate::traffic::MAX_TRAFFIC;

/// How many numbers go in and come out of `frame`. The names are in game/scripts/driving.gd, in this order.
pub const IN: usize = 16;
pub const OUT: usize = 88;
/// numbers for one other car
const ROW: usize = 24;
const LIT: usize = 14;
/// street lamps and tunnel lamps, as in browser/src/world/measures.ts
const LAMP_GAP: f64 = 34.0;
const LAMP_HIGH: f64 = 9.2;
const LAMP_REACH: f64 = 4.9;
const TUBE_HIGH: f64 = 5.0;
const TUBE_OUT: f64 = 5.65;
const TUBE_GAP: f64 = 3.4;

fn specs(which: usize) -> crate::params::Car { [GRIP, DRIFT, COP, COPDRIFT][which.min(3)] }
fn soft(v: f64, a: f64, b: f64) -> f64 { let t = ((v - a) / (b - a)).clamp(0.0, 1.0); t * t * (3.0 - 2.0 * t) }

/// What happened since the last picture.
#[derive(Default)]
struct Events { impacts: Vec<f32>, rubs: Vec<f32>, scrapes: Vec<f32>, passes: Vec<f32>, honks: Vec<f32>, steps: Vec<f32>, from: f64, raged: usize, downed: usize, boom: usize, shock: f64, hit: f64, hit_side: f64, scrape: f64 }

pub struct Game {
    sim: Sim,
    road: Chain,
    rig: Rig,
    owed: f64,
    clock: f64,
    /// seconds of slow motion left after a huge hit
    slow: f64,
    /// where the picture's middle is in the world: numbers sent to the graphics card stay small
    ox: f64,
    oz: f64,
    ev: Events,
    view: Pose,
    alpha: f64,
    cam: [f64; 3],
    travel: f64,
    tail: (i32, f64),
    seen: Vec<f32>,
}

impl Game {
    /// `first`: piece of road to begin with, below 0 = any place.
    pub fn new(which: usize, seed: u32, first: i64) -> Self {
        let road = if first < 0 { Chain::new(seed) } else { Chain::starting(seed, first as usize) };
        let mut sim = Sim::new(specs(which), &road, seed);
        sim.car.place(Some(&road), 12.0, 0.0, 0.0, 0.0);
        let Sim { car, traffic, crash, .. } = &mut sim;
        traffic.set_enabled(true, car, &road, crash);
        let view = sim.car.pose;
        Game { sim, road, rig: Rig::default(), owed: 0.0, clock: 0.0, slow: 0.0, ox: 0.0, oz: 0.0, ev: Events::default(), view, alpha: 0.0, cam: [0.0; 3], travel: 0.0, tail: (-1, 0.0), seen: vec![] }
    }

    pub fn swap(&mut self, which: usize) { self.sim.car.set_numbers(specs(which)); }

    /// 0 siren, 1 traffic density, 2 damage, 3 forgiving, 4 traffic on or off, 5 put the car at this metre
    pub fn set(&mut self, what: i64, value: f64) {
        let Sim { car, traffic, crash, .. } = &mut self.sim;
        match what {
            0 => traffic.siren = value > 0.5,
            1 => traffic.density = value.clamp(0.0, 1.0),
            2 => self.sim.damage = value.max(0.0),
            3 => self.sim.forgive = value.clamp(0.0, 1.0),
            4 => traffic.set_enabled(value > 0.5, car, &self.road, crash),
            5 => {
                // go there piece by piece, so that the road grows on the way
                let mut s = car.pose.s;
                while s < value { s = (s + 200.0).min(value); self.road.ensure(s + 2400.0); }
                car.place(Some(&self.road), value, 0.0, 0.0, 0.0);
                let on = traffic.enabled;
                traffic.set_enabled(on, car, &self.road, crash);
                self.rig.snap();
                (self.ox, self.oz) = lattice(car.pose.x, car.pose.z);
            }
            _ => {}
        }
    }

    fn happened(&mut self) {
        let Sim { car, traffic, crash, shock, .. } = &self.sim;
        let (ev, rig) = (&mut self.ev, &mut self.rig);
        for p in &traffic.passes {
            let power = (p.closing / 45.0).min(1.0);
            if p.near { rig.nudge(p.side, (0.45 + 0.55 * power) * (1.15 - 0.5 * p.gap)); }
            ev.passes.extend([p.side, p.gap, p.closing, p.near as u8 as f64].map(|v| v as f32));
        }
        // one row for every small step, for the money rules
        let vy = if crash.active[0] { crash.vy[0] } else { 0.0 };
        ev.steps.extend([car.pose.s - ev.from, car.speed, car.beta, car.u, car.steady, car.loose, car.hit, car.dead as u8 as f64, crash.active[0] as u8 as f64, *shock, vy, traffic.passes.len() as f64].map(|v| v as f32));
        for h in &traffic.honks { ev.honks.extend([h.side, h.loud, h.tone, h.length].map(|v| v as f32)); }
        if traffic.raged > 0 { ev.raged = traffic.raged; }
        if traffic.downed > 0 { ev.downed = traffic.downed; }
        if traffic.boom > 0 { ev.boom = traffic.boom; }
        if car.hit > 0.0 { rig.hit(0.25 + (car.hit / 16.0).min(1.0), car.hit_side); }
        if car.hit > ev.hit { ev.hit = car.hit; ev.hit_side = car.hit_side; }
        ev.scrape = ev.scrape.max(car.scrape);
        ev.shock = ev.shock.max(*shock);
        let row = |h: &Impact| [h.slot as f64, h.x, h.y, h.z, h.dx, h.dy, h.dz, h.strength, h.counts, h.spread, h.by as f64, h.sx, h.sy, h.sz, 0.0].map(|v| v as f32);
        for h in &crash.impacts {
            if h.slot == 0 && h.strength > 2.0 { rig.hit((h.strength / 12.0).min(1.4), if h.x < 0.0 { -1.0 } else { 1.0 }); }
            ev.impacts.extend(row(h));
        }
        for h in &crash.rubs { ev.rubs.extend(row(h)); }
        for c in &crash.scrapes { ev.scrapes.extend([c.x - self.ox, c.y, c.z - self.oz, c.vx, c.vy, c.vz, c.power].map(|v| v as f32)); }
        if *shock > k::SLOW_AT { self.slow = self.slow.max(k::SLOW_TIME); }
    }

    /// In: seconds, steer, gas, brake, handbrake, drift, nitro, stick, look back, hood camera, reset, swipe across, swipe up, milliseconds, speed after a reset (below 0: the usual), spare.
    pub fn frame(&mut self, i: &[f64; IN], out: &mut [f64; OUT]) {
        let dt = i[0].clamp(0.0, 0.1);
        let input = Controls { steer: i[1], throttle: i[2], brake: i[3], handbrake: i[4], drift: i[5], nitro: i[6], analog: i[7] > 0.5 };
        self.rig.behind = i[8] > 0.5;
        if self.rig.hood != (i[9] > 0.5) {
            self.rig.hood = i[9] > 0.5;
            self.rig.snap();
        }
        if i[11] != 0.0 || i[12] != 0.0 { self.rig.look(i[11], i[12], i[13]); }
        self.ev = Events { from: self.sim.car.pose.s, ..Events::default() };
        if i[10] > 0.5 {
            let speed = if i[14] >= 0.0 { i[14] } else if self.sim.car.pose.s < 80.0 { 0.0 } else { 20.0 };
            self.sim.reset(&self.road, speed);
            self.rig.snap();
            self.slow = 0.0;
        }
        if self.slow > 0.0 { self.slow -= dt; }
        // ease out of slow motion so it never jerks
        let pace = if self.slow > 0.0 { k::SLOW_SPEED + (1.0 - k::SLOW_SPEED) * (1.0 - self.slow / 0.3).max(0.0) } else { 1.0 };
        let sim_dt = dt * pace;
        self.owed += sim_dt;
        self.clock += sim_dt;
        while self.owed >= STEP {
            self.owed -= STEP;
            self.road.ensure(self.sim.car.pose.s + 2400.0);
            self.sim.step(&input, &self.road);
            self.happened();
        }
        let t = self.owed / STEP;
        self.alpha = t;
        self.view = blend(&self.sim.car, t);
        let v = self.view;
        if (v.x - self.ox).hypot(v.z - self.oz) > 6500.0 { (self.ox, self.oz) = lattice(v.x, v.z); }
        let (road, crash) = (&self.road, &self.sim.crash);
        let tumbling = self.sim.tumbling();
        let (hole, tube) = road.tunnel(v.s);
        self.rig.tunnel = hole;
        let cam = self.rig.update(&v, &self.sim.car, Some(road), dt, tumbling, if tumbling { crash.y[0] } else { 0.0 });
        let far = (cam.x - self.cam[0]).hypot(cam.z - self.cam[2]);
        if far < 6.0 { self.travel += (far - self.travel) * 0.15; }
        self.cam = [cam.x, cam.y, cam.z];
        let body = if tumbling { turned(&crash.pq[0], &crash.q[0], t) } else { [0.0, (-v.yaw / 2.0).sin(), 0.0, (v.yaw / 2.0).cos()] };
        let c = &self.sim.car;
        let yes = |b: bool| b as u8 as f64;
        let inside = soft(v.s - hole[0], -5.0, 5.0) * soft(hole[1] - v.s, -5.0, 5.0);
        let tube = tube.unwrap_or([1.0, 0.5, 0.12]);
        let e = &self.ev;
        let all: [f64; OUT] = [
            v.x - self.ox, v.z - self.oz, v.yaw, v.pitch, v.roll, v.heave, v.steer, v.spin[0], v.spin[1], v.spin[2], v.spin[3], // 0..10
            v.s, v.d, c.speed, c.gear as f64, c.rpm, c.num.redline, c.boost, c.nitro, c.bottle, c.drift, c.beta, // 11..21
            yes(c.brake > 0.05 && c.gear > 0), c.load, c.throttle, c.limiter, c.shifting, c.upshifts as f64, c.downshifts as f64, c.lever, // 22..29
            e.scrape, e.hit, e.hit_side, c.hurt, yes(c.dead), c.wheel_slip[0], c.wheel_slip[1], c.wheel_slip[2], c.wheel_slip[3], // 30..38
            c.wheel_w[0], c.wheel_w[1], c.wheel_w[2], c.wheel_w[3], yes(tumbling), // 39..43
            if tumbling { crash.py[0] + (crash.y[0] - crash.py[0]) * t } else { 0.0 }, body[0], body[1], body[2], body[3], // 44..48
            road.height(v.s), road.slope(v.s), road.bank(v.s), road.at(v.s).psi, // 49..52
            cam.x - self.ox, cam.y, cam.z - self.oz, cam.tilt, cam.turn, cam.lean, cam.fov, // 53..59
            self.ox, self.oz, sim_dt, self.clock, road.edge(v.s, 1.0), self.travel, inside, // 60..66
            hole[0], hole[1], tube[0], tube[1], tube[2], // 67..71
            e.raged as f64, e.downed as f64, e.boom as f64, e.shock, c.faults as f64, c.torn, c.pull, // 72..78
            c.brake, c.wheel_load[0], c.wheel_load[1], c.wheel_load[2], c.wheel_load[3], e.from, 0.0, 0.0, 0.0, // 79..87
        ];
        out.copy_from_slice(&all);
        self.light(sim_dt);
    }

    /// Other cars: live, x, y, z, turn (4), metres along, across, speed, half length, half width, height, shade, model (+16 for a hothead),
    /// kind, born, blinker, braking, damage, wreck, high beams, temper.
    fn cars(&self, out: &mut Vec<f32>) {
        let (t, road, crash) = (self.alpha, &self.road, &self.sim.crash);
        let me = self.sim.car.pose;
        let (sn, cs) = road.at(me.s).psi.sin_cos();
        let (sl, b, high) = (road.slope(me.s), road.bank(me.s), road.height(me.s));
        for (i, c) in self.sim.traffic.c.iter().enumerate() {
            if !c.live || !self.sim.traffic.enabled { out.extend([0.0; ROW]); continue; }
            let slot = i + 1;
            let body = crash.active[slot];
            let steep = road.slope(c.s) - sl;
            let (x, y, z, q) = if body {
                let m = |a: &[f64], b: &[f64]| a[slot] + (b[slot] - a[slot]) * t;
                (m(&crash.px, &crash.x), m(&crash.py, &crash.y), m(&crash.pz, &crash.z), turned(&crash.pq[slot], &crash.q[slot], t))
            } else {
                let (s, d, yaw) = (c.ps + (c.s - c.ps) * t, c.pd + (c.d - c.pd) * t, c.pyaw + (c.yaw - c.pyaw) * t);
                let p = road.at(s);
                (p.x + p.psi.cos() * d, 0.0, p.z + p.psi.sin() * d, upright(p.psi + yaw, c.dive - steep, c.lean))
            };
            let (dx, dz) = (x - me.x, z - me.z);
            let rise = road.height(c.s) + road.bank(c.s) * c.d - high - b * me.d - sl * (dx * sn - dz * cs) - b * (dx * cs + dz * sn);
            out.extend([
                1.0, x - self.ox, y + rise, z - self.oz, q[0], q[1], q[2], q[3], c.s, c.d, c.speed, c.half_len, c.half_wid, c.height, c.shade, (c.model + if c.hot { 16 } else { 0 }) as f64,
                c.kind as f64, (c.born % 65536) as f64, self.sim.traffic.lamp(i) as f64, c.braking as u8 as f64, c.hurt, c.wreck as f64, c.flash as u8 as f64, if c.rage > 0.0 { c.level as f64 } else { 0.0 },
            ].map(|v| v as f32));
        }
    }

    /// Numbers for the light, once per picture: how many cars, 14 cars x 4, 14 sizes x 4, 5 lamp colours x 4, 5 lamps x 8, water yes or no, its 3 edges x 4.
    fn light(&mut self, dt: f64) {
        let (v, road, t) = (self.view, &self.road, self.alpha);
        let me = road.at(v.s);
        let c = &self.sim.car;
        let mut cars = [[-1e4, 0.0, 0.0, 0.0]; LIT];
        let mut sizes = [[2.2, 0.9, 1.3, 1.0]; LIT];
        cars[0] = [v.s, v.d, v.yaw - me.psi, if c.brake > 0.05 && c.gear > 0 { 1.0 } else { 0.14 }];
        sizes[0] = [2.2, 0.92, 1.2, 1.0];
        let mut n = 1;
        let others = &self.sim.traffic.c;
        for (from, to) in [(-12.0, 45.0), (45.0, 130.0), (-60.0, -12.0)] {
            for o in others {
                let s = o.ps + (o.s - o.ps) * t;
                let ds = s - v.s;
                if n >= LIT || !o.live || ds < from || ds >= to { continue; }
                cars[n] = [s, o.pd + (o.d - o.pd) * t, o.pyaw + (o.yaw - o.pyaw) * t, if o.braking { 1.0 } else { 0.12 }];
                sizes[n] = [o.half_len, o.half_wid, o.height, 0.85];
                n += 1;
            }
        }
        let mut tones = [[1.0, 0.8, 0.58, 1e9]; 5];
        for (tone, p) in tones.iter_mut().zip(&road.parts) { let l = Chain::piece(p).lamp; *tone = [l[0], l[1], l[2], p.s0]; }
        // the lamps closest to you light the body of the car: x, y, z, colour, strength, spare
        let mut lamps = [[0.0f64; 8]; 5];
        let (hole, tube) = road.tunnel(v.s);
        if v.s > hole[0] && v.s < hole[1] {
            let c = tube.unwrap_or([1.0, 0.5, 0.12]);
            for i in 0..4i64 { // two lamps of each row stand for the many
                let step = TUBE_GAP * 3.0;
                let k = (v.s / step).floor() as i64 + (i >> 1);
                let side = if i % 2 == 1 { 1.0 } else { -1.0 };
                let at = road.world(k as f64 * step, side * TUBE_OUT, TUBE_HIGH);
                let far = (k as f64 * step - v.s).abs() / step;
                lamps[(k.rem_euclid(2) * 2 + i % 2) as usize] = [at[0] - self.ox, at[1], at[2] - self.oz, c[0], c[1], c[2], 21.0 * (1.0 - far).max(0.0), 0.0];
            }
        } else {
            let base = (v.s / LAMP_GAP - 0.5).floor() as i64;
            for k in base - 1..base + 3 {
                let s = (k as f64 + 0.5) * LAMP_GAP;
                let (ds, dd, h) = (s - v.s, -LAMP_REACH - v.d, LAMP_HIGH - 0.8);
                let up = h / (ds * ds + dd * dd + h * h).sqrt();
                let beam = soft(up, 0.16, 0.74) * (1.75 - up * 0.95);
                let c = Chain::piece(road.on(s)).lamp;
                let at = road.world(s, -LAMP_REACH, LAMP_HIGH);
                lamps[k.rem_euclid(4) as usize] = [at[0] - self.ox, at[1], at[2] - self.oz, c[0], c[1], c[2], 2.3 * LAMP_HIGH * LAMP_HIGH * beam, 0.0];
            }
        }
        // headlamps of whoever is closest behind light your tail
        let (mut who, mut near) = (-1i32, 26.0);
        for (i, o) in others.iter().enumerate() {
            let gap = v.s - o.s - o.half_len;
            if o.live && gap > 1.5 && gap < near && (o.d - v.d).abs() < 4.5 { near = gap; who = i as i32; }
        }
        let same = who == self.tail.0;
        self.tail.1 += (if same && who >= 0 { 1.0 } else { 0.0 } - self.tail.1) * (1.0 - (-5.0 * dt).exp());
        if !same && self.tail.1 < 0.03 { self.tail.0 = who; }
        if self.tail.0 >= 0 && others[self.tail.0 as usize].live {
            let o = &others[self.tail.0 as usize];
            let at = road.world(o.s + o.half_len, o.d, 0.7);
            lamps[4] = [at[0] - self.ox, at[1], at[2] - self.oz, 1.0, 0.93, 0.82, 26.0 * self.tail.1 * if o.flash { 5.0 } else { 1.0 }, 0.0];
        }
        // the water lies on the inner side of these lines: direction, distance
        let mut shore = [[0.0, 0.0, 1e6, 0.0]; 3];
        let water = road.water(v.s);
        if let Some([a, b]) = water {
            for (line, at, way) in [(0, a, 1.0), (1, b, -1.0)] {
                let p = road.at(at);
                let (dx, dz) = (p.psi.sin() * way, -p.psi.cos() * way);
                shore[line] = [dx, dz, -((p.x - self.ox) * dx + (p.z - self.oz) * dz), 0.0];
            }
        }
        let out = &mut self.seen;
        out.clear();
        out.push(n as f32);
        for list in [&cars[..], &sizes[..], &tones[..]] { for r in list { out.extend(r.map(|v| v as f32)); } }
        for r in &lamps { out.extend(r.map(|v| v as f32)); }
        out.push(water.is_some() as u8 as f32);
        for r in &shore { out.extend(r.map(|v| v as f32)); }
    }

    /// 0 other cars, 1 dents, 2 rubs, 3 scrapes, 4 cars passed, 5 horns, 6 pieces of road (piece, metre, x, z, heading), 7 light, 8 small steps (12 numbers each), 9 sliding of the others
    pub fn list(&self, what: i64, out: &mut Vec<f32>) {
        out.clear();
        match what {
            0 => { out.reserve(MAX_TRAFFIC * ROW); self.cars(out) }
            1 => out.extend(&self.ev.impacts),
            2 => out.extend(&self.ev.rubs),
            3 => out.extend(&self.ev.scrapes),
            4 => out.extend(&self.ev.passes),
            5 => out.extend(&self.ev.honks),
            6 => for p in &self.road.parts { out.extend([p.piece as f64, p.s0, p.x - self.ox, p.z - self.oz, p.psi].map(|v| v as f32)); },
            7 => out.extend(&self.seen),
            8 => out.extend(&self.ev.steps),
            // how hard the others slide, for the squeal of their tyres
            _ => for (i, c) in self.sim.traffic.c.iter().enumerate() {
                let crash = &self.sim.crash;
                out.push(if !c.live { 0.0 } else if crash.active[i + 1] { ((crash.slide[i + 1].iter().fold(0.0f64, |a, &b| a.max(b)) - 3.0) / 12.0).clamp(0.0, 1.0) } else { c.skid * (c.speed / 12.0).min(1.0) } as f32);
            },
        }
    }

    /// Points of the road from metre `s`, `step` apart: x, z, heading, half width, four numbers each.
    pub fn road(&mut self, s: f64, step: f64, out: &mut [f64]) {
        for (i, o) in out.chunks_exact_mut(4).enumerate() {
            let at = s + step * i as f64;
            let p = self.road.at(at);
            o.copy_from_slice(&[p.x - self.ox, p.z - self.oz, p.psi, self.road.edge(at, 1.0)]);
        }
    }
}

fn blend(car: &Car, t: f64) -> Pose {
    let (a, b) = (&car.prev, &car.pose);
    let mix = |a: f64, b: f64| a + (b - a) * t;
    Pose {
        x: mix(a.x, b.x), z: mix(a.z, b.z), yaw: mix(a.yaw, b.yaw), pitch: mix(a.pitch, b.pitch), roll: mix(a.roll, b.roll),
        heave: mix(a.heave, b.heave), steer: mix(a.steer, b.steer), s: mix(a.s, b.s), d: mix(a.d, b.d),
        spin: std::array::from_fn(|i| mix(a.spin[i], b.spin[i])),
    }
}
/// Shortest way from one turn to another.
fn turned(a: &[f64; 4], b: &[f64; 4], t: f64) -> [f64; 4] {
    let sign = if a.iter().zip(b).map(|(a, b)| a * b).sum::<f64>() < 0.0 { -1.0 } else { 1.0 };
    let q: [f64; 4] = std::array::from_fn(|i| a[i] * sign * (1.0 - t) + b[i] * t);
    let l = q.iter().map(|v| v * v).sum::<f64>().sqrt().max(1e-9);
    q.map(|v| v / l)
}
/// Standing on the road, heading `yaw`, nose up by `dive`, leaning by `lean` (both small).
fn upright(yaw: f64, dive: f64, lean: f64) -> [f64; 4] {
    let (ys, yc) = (-yaw / 2.0).sin_cos();
    let (px, rz) = (-dive / 2.0, lean / 2.0);
    let q = [px * yc + ys * rz, ys - yc * px * rz, yc * rz - ys * px, yc + ys * px * rz]; // turn, then tilt, then lean
    let l = q.iter().map(|v| v * v).sum::<f64>().sqrt();
    q.map(|v| v / l)
}
/// The picture's middle only moves in whole steps of the street pattern on the ground (tokyo.ts, below), so nothing jumps.
fn lattice(x: f64, z: f64) -> (f64, f64) {
    let (u, v) = (x * 0.94 + z * 0.34, z * 0.94 - x * 0.34);
    let (u, v) = ((u / 260.0).round() * 260.0, (v / 4420.0).round() * 4420.0);
    let w = 0.94 * 0.94 + 0.34 * 0.34;
    ((u * 0.94 - v * 0.34) / w, (v * 0.94 + u * 0.34) / w)
}

// ---- the C side. The engine keeps the pointer and gives it back; it is used by one thread at a time.

#[unsafe(no_mangle)]
pub extern "C" fn cutup_new(which: i64, seed: i64, first: i64) -> *mut Game {
    Box::into_raw(Box::new(Game::new(which.max(0) as usize, seed as u32, first)))
}
/// # Safety
/// `g` comes from cutup_new and is not used again.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn cutup_free(g: *mut Game) {
    if !g.is_null() {
        drop(unsafe { Box::from_raw(g) });
    }
}
/// # Safety
/// `g` comes from cutup_new.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn cutup_swap(g: *mut Game, which: i64) {
    unsafe { &mut *g }.swap(which.max(0) as usize);
}
/// # Safety
/// `g` comes from cutup_new.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn cutup_set(g: *mut Game, what: i64, value: f64) {
    unsafe { &mut *g }.set(what, value);
}
/// Returns 0 when the sizes are not the ones above, and then touches nothing.
/// # Safety
/// `g` comes from cutup_new; the pointers hold that many numbers.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn cutup_frame(g: *mut Game, input: *const f64, n_in: i64, out: *mut f64, n_out: i64) -> i64 {
    if n_in != IN as i64 || n_out != OUT as i64 {
        return 0;
    }
    unsafe { (*g).frame(&*(input as *const [f64; IN]), &mut *(out as *mut [f64; OUT])) };
    1
}
/// Works a list out and tells how long it is; `cutup_take` then copies it.
/// # Safety
/// `g` comes from cutup_new, `keep` from cutup_keep.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn cutup_list(g: *mut Game, keep: *mut Vec<f32>, what: i64) -> i64 {
    unsafe {
        (*g).list(what, &mut *keep);
        (*keep).len() as i64
    }
}
#[unsafe(no_mangle)]
pub extern "C" fn cutup_keep() -> *mut Vec<f32> { Box::into_raw(Box::default()) }
/// # Safety
/// `keep` comes from cutup_keep and is not used again.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn cutup_unkeep(keep: *mut Vec<f32>) { if !keep.is_null() { drop(unsafe { Box::from_raw(keep) }); } }
/// # Safety
/// `keep` comes from cutup_keep; `out` holds `n` numbers, as many as cutup_list told.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn cutup_take(keep: *const Vec<f32>, out: *mut f32, n: i64) {
    unsafe { std::slice::from_raw_parts_mut(out, n.max(0) as usize).copy_from_slice(&(&*keep)[..n.max(0) as usize]) };
}
/// # Safety
/// `g` comes from cutup_new; `out` holds `n` numbers.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn cutup_road(g: *mut Game, s: f64, step: f64, out: *mut f64, n: i64) {
    unsafe { (*g).road(s, step, std::slice::from_raw_parts_mut(out, n.max(0) as usize)) };
}

#[cfg(test)]
mod tests {
    use super::*;
    /// metres driven in four minutes, top speed, hits
    fn drive(traffic: bool) -> (f64, f64, usize) {
        let mut g = Game::new(0, 5, -1);
        g.set(4, traffic as u8 as f64);
        let mut hits = 0;
        let (mut i, mut o, mut l) = ([0.0; IN], [0.0; OUT], vec![]);
        i[0] = 1.0 / 60.0;
        i[2] = 0.6;
        let mut most = 0.0f64;
        for f in 0..60 * 240 {
            i[1] = f64::clamp(-o[12] * 0.12 - (o[2] - o[52]) * 1.5, -1.0, 1.0);
            i[10] = (f > 0 && o[34] > 0.5) as u8 as f64;
            hits += g.ev.impacts.len() / 15;
            g.frame(&i, &mut o);
            assert!(o.iter().all(|v| v.is_finite()), "a number got lost in picture {f}");
            for what in 0..10 { g.list(what, &mut l); assert!(l.iter().all(|v| v.is_finite()), "list {what} in picture {f}"); }
            most = most.max(o[13]);
        }
        (o[11], most, hits)
    }
    #[test]
    fn drives_on_and_on() {
        let (far, most, hits) = drive(false);
        println!("alone: {far:.0} m, {most:.0} m/s, {hits} hits");
        assert!(far > 9000.0 && most > 40.0);
        let (far, most, hits) = drive(true); // blind to everybody else, so it crashes
        println!("in traffic: {far:.0} m, {most:.0} m/s, {hits} hits");
        assert!(far > 2000.0 && hits > 0);
    }
    #[test]
    fn small_turns() {
        let q = upright(0.0, 0.1, 0.0);
        assert!((q[0] + 0.05).abs() < 1e-3); // nose (-z) goes down when the tail (+z) comes up: a turn about x below 0
    }
}
