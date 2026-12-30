//! Replays the recorded scenes on the native game: car, crashes, traffic and road rage together.
//! cargo run --release --bin replay_sim -- <folder with recordings>
use cutup_sim::car::Controls;
use cutup_sim::numbers::{COP, COPDRIFT, DRIFT, GRIP};
use cutup_sim::rng::Rng;
use cutup_sim::road::{Endless, Lanes, Road};
use cutup_sim::sim::Sim;

const NAMES: [&str; 28] = [
    "x", "z", "yaw", "s", "d", "speed", "hurt", "tumbling", "body y", "body upright", "body tumble", "bodies", "impacts", "rubs", "shock",
    "cars", "their s", "their d", "their speed", "their hurt", "their rage", "wrecks", "near misses", "crashes", "passes", "honks", "angry", "dead",
];

/// The recorder's own simple driver, so that whole drives can be compared as averages after a crash has made them drift apart.
struct Driver { rnd: Rng, aim: f64, stuck: u32, brake: f64, hand: f64, nitro: f64 }
impl Driver {
    fn keys(&mut self, i: usize, wild: bool, sim: &Sim, road: &dyn Road) -> (Controls, bool) {
        let (car, l) = (&sim.car, road.lanes());
        if i % 90 == 0 { self.aim = ((self.rnd.next() * l.count).floor() - (l.count - 1.0) / 2.0) * l.width; }
        if i % 12 == 0 && wild {
            self.brake = (self.rnd.next() < 0.06) as u8 as f64;
            self.hand = (self.rnd.next() < 0.03) as u8 as f64;
            self.nitro = (self.rnd.next() < 0.2) as u8 as f64;
        }
        let e = car.pose.d + (car.pose.yaw - road.at(car.pose.s + car.speed * 0.5).psi).sin() * car.speed * 0.5 - self.aim;
        let c = Controls { steer: if e.abs() < 0.6 { 0.0 } else { -e.signum() }, throttle: (car.speed < 62.0) as u8 as f64, brake: self.brake, handbrake: self.hand, drift: 0.0, nitro: self.nitro, analog: false };
        self.stuck = if car.speed < 2.0 { self.stuck + 1 } else { 0 };
        let again = self.stuck > 360 || (car.dead && self.stuck > 60);
        if again { self.stuck = 0; }
        (c, again)
    }
}

fn main() {
    let own = std::env::args().any(|a| a == "--own");
    let mut sums = [[0.0f64; 6]; 4];
    let dir = std::env::args().nth(1).expect("folder with recordings");
    let mut files: Vec<_> = std::fs::read_dir(&dir).unwrap().map(|f| f.unwrap().path()).filter(|p| p.extension().is_some_and(|e| e == "f64")).collect();
    files.sort();
    let mut bad = 0;
    for f in &files {
        let v: Vec<f64> = std::fs::read(f).unwrap().chunks_exact(8).map(|b| f64::from_le_bytes(b.try_into().unwrap())).collect();
        let (h, rows) = v.split_at(16);
        let mut road = Endless::new(h[4] as u32, false);
        road.lanes = if h[7] == 3.0 { Lanes::TOKYO } else { Lanes::HIGHWAY };
        let mut sim = Sim::new([GRIP, DRIFT, COP, COPDRIFT][h[0] as usize], &road, h[4] as u32 + 3);
        sim.forgive = h[5];
        sim.car.place(Some(&road), 100.0, 0.0, h[1] / 2.236936, 0.0);
        if h[6] > 0.0 {
            sim.traffic.set_enabled(true, &sim.car, &road, &mut sim.crash);
            sim.traffic.siren = h[6] == 2.0;
        }
        let mut driver = Driver { rnd: Rng::new(h[4] as u32 + 9), aim: 0.0, stuck: 0, brake: 0.0, hand: 0.0, nitro: 0.0 };
        let mut first: Option<(usize, usize, f64, f64)> = None;
        let mut bodies = None;
        let (mut mine, mut theirs) = ([0.0f64; 6], [0.0f64; 6]);
        for (i, r) in rows.chunks_exact(h[3] as usize).enumerate() {
            let (keys, again) = if own && h[6] > 0.0 { driver.keys(i, h[8] > 0.0, &sim, &road) }
                else { (Controls { steer: r[0], throttle: r[1], brake: r[2], handbrake: r[3], drift: r[4], nitro: r[5], analog: false }, r[6] > 0.0) };
            if again { sim.reset(&road, 20.0); }
            road.ensure(sim.car.pose.s + 2400.0);
            sim.step(&keys, &road);
            let (car, crash, tr, p) = (&sim.car, &sim.crash, &sim.traffic, &sim.car.pose);
            let sum = |f: &dyn Fn(&cutup_sim::traffic::Npc) -> f64| tr.c.iter().filter(|c| c.live).map(f).sum::<f64>();
            let now = [
                p.x, p.z, p.yaw, p.s, p.d, car.speed, car.hurt, crash.active[0] as u8 as f64, crash.y[0], crash.upright[0], crash.tumble[0], crash.count as f64,
                crash.impacts.len() as f64, crash.rubs.len() as f64, sim.shock, sum(&|_| 1.0), sum(&|c| c.s - p.s), sum(&|c| c.d), sum(&|c| c.speed), sum(&|c| c.hurt),
                sum(&|c| c.rage), sum(&|c| c.wreck as f64), tr.near_misses as f64, tr.crashes as f64, tr.passes.len() as f64, tr.honks.len() as f64, tr.angry as f64, car.dead as u8 as f64,
            ];
            if bodies.is_none() && r[8 + 11] > 0.0 { bodies = Some(i); }
            for (n, (a, b)) in now.iter().zip(&r[8..]).enumerate() {
                if first.is_none() && !((a - b).abs() <= 1e-5 * b.abs().max(1.0)) { first = Some((i, n, *a, *b)); }
            }
            for (t, w) in [(&mut mine, &now[..]), (&mut theirs, &r[8..])] { t[0] += w[5] / 120.0; t[1] += w[7] / 120.0; t[2] = w[22]; t[3] = w[23]; t[4] += w[14]; t[5] += w[25]; }
        }
        let name = f.file_stem().unwrap().to_string_lossy();
        let body = bodies.map_or("never".into(), |i| format!("{:.2} s", i as f64 / 120.0));
        let say = |t: &[f64; 6]| format!("{:.0} m, {:.1} s tumbling, {} close, {} crashes, {:.0} m/s of hits, {} honks", t[0], t[1], t[2], t[3], t[4], t[5]);
        if h[6] > 0.0 { let g = (h[5] as usize) * 2; for n in 0..6 { sums[g][n] += mine[n]; sums[g + 1][n] += theirs[n]; } }
        if own { continue; }
        match first {
            Some((i, n, a, b)) => { bad += 1; println!("DIFFERENT {name}: at {:.3} s, {} is {a} not {b}; first 3D body {body}\n    native {}\n    browser {}", i as f64 / 120.0, NAMES[n], say(&mine), say(&theirs)); }
            None => println!("same {name}, first 3D body {body}: {}", say(&mine)),
        }
    }
    let say = |t: &[f64; 6]| format!("{:.0} m, {:.1} s tumbling, {} close, {} crashes, {:.0} m/s of hits, {} honks", t[0], t[1], t[2], t[3], t[4], t[5]);
    if own { for (g, s) in sums.iter().enumerate() { println!("{} {}: {}", ["raw hits,", "easy hits,"][g / 2], ["native ", "browser"][g % 2], say(s)); } return; }
    println!("{} scenes, {bad} different", files.len());
}
