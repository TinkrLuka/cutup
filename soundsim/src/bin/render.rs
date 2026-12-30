//! Plays back what tools/sound/record.mjs wrote down and compares with what the browser's code made of it.
//! render synth <folder>   every <name>.in against <name>.f32
//! render feed <folder>    every <name>.feed: the numbers and events the sound is made from
//! render siren <in> <out> the siren alone, to compare with the browser's
use cutup_sound::{feed::{CAR, Feed}, siren::{Siren, pitch}, synth::{Event, KINDS, PARAMS, Synth}};
use std::{fs, path::Path, time::Instant};

fn f64s(p: &Path) -> Vec<f64> { fs::read(p).unwrap_or_else(|e| panic!("{p:?}: {e}")).chunks_exact(8).map(|b| f64::from_le_bytes(b.try_into().unwrap())).collect() }
fn f32s(p: &Path) -> Vec<f32> { fs::read(p).unwrap_or_else(|e| panic!("{p:?}: {e}")).chunks_exact(4).map(|b| f32::from_le_bytes(b.try_into().unwrap())).collect() }
fn files(dir: &str, end: &str) -> Vec<std::path::PathBuf> { let mut v: Vec<_> = fs::read_dir(dir).unwrap().map(|e| e.unwrap().path()).filter(|p| p.extension().is_some_and(|e| e == end)).collect(); v.sort(); v }
struct Reader { v: Vec<f64>, at: usize }
impl Reader {
    fn next(&mut self) -> f64 { self.at += 1; self.v[self.at - 1] }
    fn take(&mut self, n: usize) -> Vec<f64> { self.at += n; self.v[self.at - n..self.at].to_vec() }
    fn event(&mut self) -> Event { Event { kind: KINDS[self.next() as usize], amount: self.next(), pan: self.next(), tone: self.next(), length: self.next() } }
}

fn main() {
    cutup_sound::flush_tiny();
    let a: Vec<String> = std::env::args().collect(); let mut bad = false;
    match a[1].as_str() {
        "synth" => {
            println!("{:<22}{:>8}{:>14}{:>14}{:>12}{:>10}{:>13}", "scene", "seconds", "loudest", "largest diff", "diff in dB", "speed", "worst block");
            for p in files(&a[2], "in") {
                let mut r = Reader { v: f64s(&p), at: 0 }; let sr = r.next(); let blocks = r.next() as usize; let want = f32s(&p.with_extension("f32")); let mut s = Synth::new(sr); let mut got = vec![0f32; want.len()]; let mut took = 0.0; let mut worst = 0f64;
                for b in 0..blocks {
                    let v: [f32; PARAMS] = std::array::from_fn(|_| r.next() as f32); for _ in 0..r.next() as usize { let e = r.event(); s.event(&e); }
                    let t = Instant::now(); s.render(&mut got[b * 256..(b + 1) * 256], &v); let t = t.elapsed().as_secs_f64(); took += t; worst = worst.max(t);
                }
                let (mut diff, mut top, mut e, mut w) = (0f64, 0f64, 0f64, 0f64);
                for (g, x) in got.iter().zip(&want) { let d = (*g as f64 - *x as f64).abs(); diff = diff.max(d); top = top.max(x.abs() as f64); e += d * d; w += (*x as f64).powi(2); }
                let secs = blocks as f64 * 128.0 / sr;
                println!("{:<22}{:>8.1}{:>14.4}{:>14.2e}{:>12.1}{:>9.0}x{:>10.2} ms", p.file_stem().unwrap().to_string_lossy(), secs, top, diff, 10.0 * (e / w).log10(), secs / took, worst * 1000.0);
                if a.len() > 3 { fs::write(Path::new(&a[3]).join(p.file_stem().unwrap()).with_extension("f32"), got.iter().flat_map(|v| v.to_le_bytes()).collect::<Vec<u8>>()).unwrap(); }
                bad |= !(diff < 1e-4) || top < 0.001;
            }
        }
        "feed" => for p in files(&a[2], "feed") {
            let mut r = Reader { v: f64s(&p), at: 0 }; let pictures = r.next() as usize; let mut f = Feed::new(); let (mut diff, mut events, mut wrong) = (0f64, 0, 0);
            for _ in 0..pictures {
                let dt = r.next(); let mut got: Vec<Event> = Vec::new();
                for _ in 0..r.next() as usize { let me = r.take(4); let n = r.next() as usize; let sc = r.take(n * 3); let n = r.next() as usize; let sl = r.take(n * 3); f.world(me[0], me[1], me[2], me[3], &sc, &sl, &mut |e| got.push(e)); }
                let car: [f64; CAR] = r.take(CAR).try_into().unwrap(); let mut out = [0f32; PARAMS]; f.step(&car, 0.7, dt, 1.0, &mut out, &mut |e| got.push(e));
                for o in out { diff = diff.max((o as f64 - r.next()).abs()); }
                let n = r.next() as usize; let want: Vec<Event> = (0..n).map(|_| r.event()).collect(); events += n;
                if n != got.len() || got.iter().zip(&want).any(|(g, w)| g.kind != w.kind || (g.amount - w.amount).abs() > 1e-9 || g.tone != w.tone) { wrong += 1; }
            }
            println!("{:<22} {pictures} pictures, largest difference {diff:.1e}, {events} events, {wrong} pictures with other events", p.file_stem().unwrap().to_string_lossy());
            bad |= wrong > 0 || !(diff < 1e-3) || r.at != r.v.len();
        },
        "siren" => {
            // seconds, moment it goes off, rate: a picture every 1/60 s like the game, rounded to blocks
            let (secs, off, sr) = (12.0, 9.0, 48000.0); let mut s = Siren::new(sr); let mut out = Vec::new(); let (mut time, mut next) = (0.0, 0.0); let (mut hz, mut on) = (440.0, false);
            for b in 0..(secs * sr / 128.0) as usize {
                let now = b as f64 * 128.0 / sr; while now >= next { on = next < off; if on { time += 1.0 / 60.0; hz = pitch(time); } next += 1.0 / 60.0; }
                let mut block = [0f32; 256]; s.render(&mut block, hz, if on { 0.7 } else { 0.0 }, on); out.extend_from_slice(&block);
            }
            fs::write(&a[2], out.iter().flat_map(|v| v.to_le_bytes()).collect::<Vec<u8>>()).unwrap();
        }
        _ => panic!("synth, feed or siren"),
    }
    if bad { println!("NOT the same"); std::process::exit(1); }
}
