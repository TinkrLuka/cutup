//! Replays the recorded keys on the native car and says how far it ends up from the browser car.
//! cargo run --release --bin replay -- <folder with recordings>
use cutup_sim::car::{Car, Controls};
use cutup_sim::numbers::{COP, COPDRIFT, DRIFT, GRIP};
use cutup_sim::road::{Endless, Road};

const NAMES: [&str; 27] = [
    "x", "z", "yaw", "pitch", "roll", "heave", "steer", "s", "d", "spin0", "spin1", "spin2", "spin3", "speed", "beta", "yaw rate", "rpm",
    "gear", "boost", "nitro", "bottle", "drift", "hit", "scrape", "wall hits", "crash", "slip",
];

fn main() {
    let dir = std::env::args().nth(1).expect("folder with recordings");
    let mut files: Vec<_> = std::fs::read_dir(&dir).unwrap().map(|f| f.unwrap().path()).filter(|p| p.extension().is_some_and(|e| e == "f64")).collect();
    files.sort();
    let (mut bad, mut worst_place, mut worst_speed, mut steps) = (0, 0.0f64, 0.0f64, 0);
    for f in &files {
        let v: Vec<f64> = std::fs::read(f).unwrap().chunks_exact(8).map(|b| f64::from_le_bytes(b.try_into().unwrap())).collect();
        let (h, rows) = v.split_at(16);
        let mut road = (h[4] == 0.0).then(|| Endless::new(if h[5] == 0.0 { 1 } else { h[5] as u32 }, h[5] == 0.0));
        let mut car = Car::new([GRIP, DRIFT, COP, COPDRIFT][h[0] as usize]);
        car.can_crash = h[6] != 0.0;
        car.forgive = h[7];
        car.place(road.as_ref().map(|r| r as &dyn Road), 100.0, 0.0, h[1] / 2.236936, 0.0);
        if h[8] > 0.0 {
            car.hurt = h[8];
            for i in 0..4 {
                car.bust[i] = h[9 + i] as f32;
            }
            car.pull = h[13];
            car.torn = h[14];
        }
        let mut first: Option<(usize, usize, f64, f64)> = None;
        let (mut place, mut speed) = (0.0f64, 0.0f64);
        for (i, r) in rows.chunks_exact(h[3] as usize).enumerate() {
            let c = Controls { steer: r[0], throttle: r[1], brake: r[2], handbrake: r[3], drift: r[4], nitro: r[5], analog: r[6] != 0.0 };
            if let Some(road) = &mut road {
                road.ensure(car.pose.s + 1500.0);
            }
            car.step(&c, road.as_ref().map(|r| r as &dyn Road));
            let p = &car.pose;
            let now = [
                p.x, p.z, p.yaw, p.pitch, p.roll, p.heave, p.steer, p.s, p.d, p.spin[0], p.spin[1], p.spin[2], p.spin[3], car.speed, car.beta,
                car.yaw_rate, car.rpm, car.gear as f64, car.boost, car.nitro, car.bottle, car.drift, car.hit, car.scrape, car.wall_hits as f64,
                car.wants_crash as u8 as f64, car.wheel_slip[2],
            ];
            for (n, (a, b)) in now.iter().zip(&r[7..]).enumerate() {
                if first.is_none() && !((a - b).abs() <= 1e-6 * b.abs().max(1.0)) {
                    first = Some((i, n, *a, *b));
                }
            }
            place = place.max((p.x - r[7]).hypot(p.z - r[8]));
            speed = speed.max((car.speed - r[20]).abs());
            steps += 1;
        }
        worst_place = worst_place.max(place);
        worst_speed = worst_speed.max(speed);
        let name = f.file_stem().unwrap().to_string_lossy();
        if let Some((i, n, a, b)) = first {
            bad += 1;
            println!("DIFFERENT {name}: first at {:.3} s, {} is {a} and should be {b}; furthest apart {place:.6} m, {speed:.6} m/s", i as f64 / 120.0, NAMES[n]);
        }
    }
    println!("{} tests, {steps} steps, {bad} different. Furthest apart anywhere: {worst_place:.9} m, {worst_speed:.9} m/s", files.len());
    std::process::exit((bad > 0 || files.is_empty()) as i32);
}
