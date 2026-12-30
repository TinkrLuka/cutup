//! Small dry blows, ported line by line from browser/src/audio/grit.ts. The browser keeps these numbers in 32 bits, so
//! they are rounded the same way here.
use crate::engine::{Random, tune};

const MOST: usize = 72;

pub struct Grit {
    sr: f64, next: usize, busy: f64,
    wait: [f32; MOST], env: [f32; MOST], fade: [f32; MOST], soft: [f32; MOST], rise: [f32; MOST], f: [f32; MOST], q: [f32; MOST], g: [f32; MOST], low: [f32; MOST], band: [f32; MOST], pan: [f32; MOST], deep: [f32; MOST],
    list: [usize; MOST], used: usize,
    pub l: f64, pub r: f64,
}

/// One blow after `at` seconds. `hz`: its colour. `wide`: 0.4 (hollow) to 1.5 (just noise). `secs`: how long it dies.
/// `body`: how much of everything below that colour comes along.
#[derive(Clone, Copy)]
pub struct Blow { pub pan: f64, pub body: f64, pub rise: f64 }
pub const DRY: Blow = Blow { pan: 0.0, body: 0.0, rise: 0.0004 };
pub const fn body(body: f64) -> Blow { Blow { pan: 0.0, body, rise: 0.0004 } }
pub const fn slow(body: f64, rise: f64) -> Blow { Blow { pan: 0.0, body, rise } }

impl Grit {
    pub fn new(sr: f64) -> Self {
        let z = [0f32; MOST];
        Grit { sr, next: 0, busy: 0.0, wait: z, env: z, fade: z, soft: z, rise: z, f: z, q: z, g: z, low: z, band: z, pan: z, deep: z, list: [0; MOST], used: 0, l: 0.0, r: 0.0 }
    }

    pub fn add(&mut self, at: f64, hz: f64, wide: f64, secs: f64, amp: f64, o: Blow) {
        let i = self.next; self.next = (i + 1) % MOST; let f = tune(hz, self.sr);
        self.wait[i] = at.max(0.0) as f32; self.env[i] = 1.0; self.soft[i] = 0.0; self.fade[i] = (1.0 - 1.0 / (self.sr * secs)) as f32; self.rise[i] = (1.0 / (self.sr * o.rise + 1.0)) as f32; self.f[i] = f as f32; self.q[i] = wide as f32;
        self.g[i] = (amp * (wide / f).sqrt().min(7.0) * 0.75) as f32; self.low[i] = 0.0; self.band[i] = 0.0; self.pan[i] = o.pan as f32; self.deep[i] = o.body as f32; self.busy = self.busy.max(at + secs * 9.0 + 0.02);
        if self.list[..self.used].contains(&i) { return; }
        self.list[self.used] = i; self.used += 1;
    }

    pub fn sample(&mut self, rnd: &Random) {
        self.l = 0.0; self.r = 0.0; if self.busy <= 0.0 { self.used = 0; return; }
        let dt = 1.0 / self.sr; self.busy -= dt;
        for n in (0..self.used).rev() {
            let i = self.list[n]; if (self.env[i] as f64) < 0.0004 { self.used -= 1; self.list[n] = self.list[self.used]; continue; }
            if self.wait[i] > 0.0 { self.wait[i] = (self.wait[i] as f64 - dt) as f32; continue; }
            self.env[i] = (self.env[i] as f64 * self.fade[i] as f64) as f32; self.soft[i] = (self.soft[i] as f64 + (1.0 - self.soft[i] as f64) * self.rise[i] as f64) as f32;
            let x = rnd.next() * self.env[i] as f64 * self.soft[i] as f64; self.low[i] = (self.low[i] as f64 + self.f[i] as f64 * self.band[i] as f64) as f32;
            self.band[i] = (self.band[i] as f64 + self.f[i] as f64 * (x - self.low[i] as f64 - self.q[i] as f64 * self.band[i] as f64)) as f32;
            let s = (self.band[i] as f64 + self.low[i] as f64 * self.deep[i] as f64) * self.g[i] as f64; let p = self.pan[i] as f64; self.l += s * (1.0 - 0.7 * p.max(0.0)); self.r += s * (1.0 + 0.7 * p.min(0.0));
        }
    }
}
