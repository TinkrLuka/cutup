use crate::numbers::k;
use crate::rng::Rng;

#[derive(Clone, Copy, Default, Debug)]
pub struct RoadPoint {
    pub x: f64,
    pub z: f64,
    pub psi: f64,
    pub k: f64,
}

#[derive(Clone, Copy, Default, Debug)]
pub struct RoadPos {
    pub s: f64,
    pub d: f64,
}

/// How far a wall is, and which way it lies.
#[derive(Clone, Copy, Default, Debug)]
pub struct Wall {
    pub gap: f64,
    pub nx: f64,
    pub nz: f64,
}

/// What the car needs to know about where it drives.
pub trait Road {
    fn at(&self, s: f64) -> RoadPoint;
    /// Nearest road coordinate to a world point, starting from a close guess.
    fn project(&self, x: f64, z: f64, guess: f64) -> RoadPos;
    /// Centreline to the wall. side: -1 left, 1 right.
    fn edge(&self, s: f64, side: f64) -> f64;
    /// Where a fixed road ends.
    fn finish(&self) -> f64 {
        f64::INFINITY
    }
    /// Road surface height, slope along the road and tilt across it. Driving is worked out flat, drawing adds these.
    fn height(&self, _s: f64) -> f64 {
        0.0
    }
    fn slope(&self, _s: f64) -> f64 {
        0.0
    }
    fn bank(&self, _s: f64) -> f64 {
        0.0
    }
    /// how much harder than usual the others corner here
    fn brisk(&self, _s: f64) -> f64 {
        1.0
    }
    /// nobody else goes faster than this here, in m/s
    fn pace(&self, _s: f64) -> f64 {
        1e9
    }
    /// first and last metre with traffic on it
    fn busy(&self) -> (f64, f64) {
        (f64::NEG_INFINITY, f64::INFINITY)
    }
    fn lanes(&self) -> Lanes {
        Lanes::HIGHWAY
    }
    /// On the streets of a town walls lie every way, not only along the road.
    fn in_town(&self) -> bool {
        false
    }
    fn wall(&self, _s: f64, _d: f64) -> Wall {
        Wall { gap: 1e9, nx: 0.0, nz: 0.0 }
    }
}

/// Lanes of a road: how many, how wide, and what is left beside them.
#[derive(Clone, Copy, Debug)]
pub struct Lanes {
    pub count: f64,
    pub width: f64,
    pub shoulder: f64,
}

impl Lanes {
    /// the wide test highway
    pub const HIGHWAY: Lanes = Lanes { count: 5.0, width: 4.4, shoulder: 2.6 };
    /// the raised roads of Tokyo
    pub const TOKYO: Lanes = Lanes { count: 3.0, width: 3.4, shoulder: 1.1 };
    pub fn half_width(&self) -> f64 {
        (self.count * self.width) / 2.0 + self.shoulder
    }
    pub fn centre(&self, lane: f64) -> f64 {
        (lane - (self.count - 1.0) / 2.0) * self.width
    }
}

const DS: f64 = 2.0;
const N: usize = 4096; // ring of samples: 8 km
const MASK: usize = N - 1;

/// Endless one-way road stored as a ring of centreline samples.
pub struct Endless {
    x: Vec<f64>,
    z: Vec<f64>,
    psi: Vec<f64>,
    k: Vec<f64>,
    head: usize,
    rng: Rng,
    seg_start: f64,
    seg_len: f64,
    seg_k: f64,
    ease: f64,
    since_tight: u32,
    last_curve: bool,
    straight_only: bool,
    pub lanes: Lanes,
}

impl Endless {
    pub fn new(seed: u32, straight_only: bool) -> Self {
        let mut r = Endless {
            x: vec![0.0; N],
            z: vec![0.0; N],
            psi: vec![0.0; N],
            k: vec![0.0; N],
            head: 0,
            rng: Rng::new(seed),
            seg_start: 0.0,
            seg_len: 700.0,
            seg_k: 0.0,
            ease: 0.3,
            since_tight: 0,
            last_curve: false,
            straight_only,
            lanes: Lanes::HIGHWAY,
        };
        r.ensure(3000.0);
        r
    }

    fn min_s(&self) -> f64 {
        ((self.head as f64 - N as f64 + 2.0) * DS).max(0.0)
    }

    /// Generate samples until the road reaches at least s.
    pub fn ensure(&mut self, s: f64) {
        while (self.head as f64) * DS < s + DS {
            self.push();
        }
    }

    fn next_segment(&mut self, s: f64) {
        self.seg_start = s;
        if self.straight_only {
            self.seg_len = 1e9;
            self.seg_k = 0.0;
            return;
        }
        let psi = self.psi[self.head & MASK];
        let r = &mut self.rng;
        // after a curve: often a straight, sometimes straight into the next bend
        if self.last_curve && r.next() < 0.62 {
            self.last_curve = false;
            self.seg_len = r.range(250.0, 950.0);
            self.seg_k = 0.0;
            return;
        }
        self.last_curve = true;
        self.since_tight += 1;
        let tight = self.since_tight >= 3 && r.next() < 0.5;
        if tight {
            self.since_tight = 0;
        }
        let radius = if tight { r.range(190.0, 300.0) } else { r.range(520.0, 1500.0) };
        let mut angle = if tight { r.range(0.5, 0.95) } else { r.range(0.22, 0.6) };
        let mut side = if r.next() < 0.5 { -1.0 } else { 1.0 };
        if (psi + side * angle).abs() > 1.1 {
            side = -side;
        }
        if (psi + side * angle).abs() > 1.1 {
            angle = 0.3;
        }
        self.ease = if tight { 0.32 } else { 0.28 };
        self.seg_k = (side / radius) * k::CURVES;
        self.seg_len = (angle * radius) / k::CURVES.max(1.0) / (1.0 - self.ease);
    }

    fn curvature_at(&self, s: f64) -> f64 {
        if self.seg_k == 0.0 {
            return 0.0;
        }
        let t = (s - self.seg_start) / self.seg_len;
        let e = self.ease;
        let w = if t < e {
            t / e
        } else if t > 1.0 - e {
            (1.0 - t) / e
        } else {
            1.0
        };
        let w = w.clamp(0.0, 1.0);
        self.seg_k * w * w * (3.0 - 2.0 * w)
    }

    fn push(&mut self) {
        let i = self.head & MASK;
        let s = self.head as f64 * DS;
        if s >= self.seg_start + self.seg_len {
            self.next_segment(s);
        }
        let k1 = self.curvature_at(s + DS);
        let p0 = self.psi[i];
        let p1 = p0 + 0.5 * (self.k[i] + k1) * DS;
        let pm = 0.5 * (p0 + p1);
        self.head += 1;
        let j = self.head & MASK;
        self.k[j] = k1;
        self.psi[j] = p1;
        self.x[j] = self.x[i] + pm.sin() * DS;
        self.z[j] = self.z[i] - pm.cos() * DS;
    }
}

/// Newton steps along any road whose centreline can be asked for.
pub fn project_on(road: &(impl Road + ?Sized), x: f64, z: f64, guess: f64) -> RoadPos {
    let (mut s, mut d) = (guess, 0.0);
    for _ in 0..3 {
        let p = road.at(s);
        let (dx, dz) = (x - p.x, z - p.z);
        let (sn, cs) = (p.psi.sin(), p.psi.cos());
        let along = dx * sn - dz * cs;
        d = dx * cs + dz * sn;
        let scale = 1.0 - p.k * d;
        s += along / if scale > 0.3 { scale } else { 0.3 };
    }
    RoadPos { s, d }
}

impl Road for Endless {
    fn at(&self, s: f64) -> RoadPoint {
        let lo = self.min_s();
        let back = if s < lo { s - lo } else { 0.0 }; // behind the stored road: extend straight back
        let f = if s < lo { lo } else { s } / DS;
        let i = (f.floor() as usize).min(self.head - 1);
        let t = f - i as f64;
        let (a, b) = (i & MASK, (i + 1) & MASK);
        let mix = |v: &[f64]| v[a] + (v[b] - v[a]) * t;
        let psi = mix(&self.psi);
        RoadPoint {
            psi,
            k: mix(&self.k),
            x: mix(&self.x) + psi.sin() * back,
            z: mix(&self.z) - psi.cos() * back,
        }
    }
    fn project(&self, x: f64, z: f64, guess: f64) -> RoadPos {
        project_on(self, x, z, guess)
    }
    fn edge(&self, _s: f64, _side: f64) -> f64 {
        self.lanes.half_width()
    }
    fn lanes(&self) -> Lanes {
        self.lanes
    }
}
