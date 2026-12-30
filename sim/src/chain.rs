//! The endless road of Tokyo: finished pieces of the three places, one after the other for ever.
//! The shapes of the pieces are worked out once by tools/parts.mjs; here only the line they follow is needed.
use crate::rng::Rng;
use crate::road::{project_on, Lanes, Road, RoadPoint, RoadPos};
use std::sync::LazyLock;

const DS: f64 = 0.5;

/// One finished piece. Numbers every half metre: x, z, heading, bend, height, slope, bank, half width.
pub struct Piece {
    n: usize,
    row: Vec<[f64; 8]>,
    pub length: f64,
    /// heading at its end against its start
    pub turned: f64,
    pub joiner: bool,
    /// colour of the street lamps, of the lamps in the tunnel
    pub lamp: [f64; 3],
    pub tube: [f64; 3],
    pub tunnel: Option<[f64; 2]>,
    /// the stretch over water
    pub deck: Option<[f64; 2]>,
}

static PIECES: LazyLock<Vec<Piece>> = LazyLock::new(|| {
    let told = include!("../roads/pieces.in");
    told.into_iter()
        .map(|(bytes, length, turned, joiner, lamp, tube, tunnel, deck): (&[u8], f64, f64, bool, [f64; 3], [f64; 3], Option<[f64; 2]>, Option<[f64; 2]>)| {
            let row: Vec<[f64; 8]> = bytes.chunks_exact(64).map(|r| std::array::from_fn(|j| f64::from_le_bytes(r[j * 8..j * 8 + 8].try_into().unwrap()))).collect();
            Piece { n: row.len(), row, length, turned, joiner, lamp, tube, tunnel, deck }
        })
        .collect()
});

impl Piece {
    fn read(&self, j: usize, s: f64) -> f64 {
        let f = (s / DS).min(self.n as f64 - 1.001).max(0.0);
        let i = f as usize;
        let (a, b) = (self.row[i][j], self.row[i + 1][j]);
        a + (b - a) * (f - i as f64)
    }
    fn at(&self, s: f64) -> RoadPoint {
        let top = (self.n as f64 - 1.001) * DS;
        let over = if s < 0.0 { s } else if s > top { s - top } else { 0.0 }; // past either end: straight on
        let psi = self.read(2, s);
        RoadPoint { x: self.read(0, s) + psi.sin() * over, z: self.read(1, s) - psi.cos() * over, psi, k: if over != 0.0 { 0.0 } else { self.read(3, s) } }
    }
}

/// A piece that lies on the road now.
#[derive(Clone, Copy, Debug)]
pub struct Placed {
    pub piece: usize,
    pub s0: f64,
    pub x: f64,
    pub z: f64,
    pub psi: f64,
}

pub struct Chain {
    pub parts: Vec<Placed>,
    rnd: Rng,
    focus: f64,
    /// the kind of place that came last: they take turns
    last: usize,
}

impl Chain {
    pub fn new(seed: u32) -> Self {
        let mut c = Chain { parts: vec![], rnd: Rng::new(seed), focus: 0.0, last: 0 };
        let first = (c.rnd.next() * 4.0) as usize;
        c.last = first / 2;
        c.parts.push(Placed { piece: first, s0: 0.0, x: 0.0, z: 0.0, psi: 0.0 });
        c.ensure(0.0);
        c
    }
    /// Begin with a certain piece, for pictures.
    pub fn starting(seed: u32, first: usize) -> Self {
        let mut c = Chain::new(seed);
        c.last = if first < 4 { first / 2 } else { 0 };
        c.parts = vec![Placed { piece: first.min(PIECES.len() - 1), s0: 0.0, x: 0.0, z: 0.0, psi: 0.0 }];
        c.ensure(0.0);
        c
    }
    pub fn piece(p: &Placed) -> &'static Piece { &PIECES[p.piece] }

    /// A place, a stretch of highway, the other place. The highway brings the road back to its old heading.
    fn next(&mut self, lean: f64) -> usize {
        let was = &PIECES[self.parts[self.parts.len() - 1].piece];
        if was.joiner {
            self.last = 1 - self.last;
            return self.last * 2 + (self.rnd.next() * 2.0) as usize;
        }
        let mut open: Vec<usize> = (0..PIECES.len()).filter(|&i| PIECES[i].joiner).collect();
        open.sort_by(|&a, &b| (lean + PIECES[a].turned).abs().total_cmp(&(lean + PIECES[b].turned).abs()));
        open[(self.rnd.next() * 2.0) as usize] // one of the two that fit best
    }

    /// Keep at least 800 m of road ahead, and what you can still see behind.
    pub fn ensure(&mut self, s: f64) {
        self.focus = self.focus.max(s - 2400.0);
        loop {
            while self.parts.len() > 2 && self.parts[1].s0 < self.focus - 260.0 { self.parts.remove(0); }
            let last = self.parts[self.parts.len() - 1];
            let to = last.s0 + PIECES[last.piece].length;
            if to > self.focus + 800.0 { return; }
            let end = self.at(to);
            let piece = self.next(end.psi.sin().atan2(end.psi.cos()));
            self.parts.push(Placed { piece, s0: to, x: end.x, z: end.z, psi: end.psi });
        }
    }
    pub fn on(&self, s: f64) -> &Placed {
        self.parts.iter().rev().find(|p| p.s0 <= s).unwrap_or(&self.parts[0])
    }
    fn read(&self, j: usize, s: f64) -> f64 {
        let p = self.on(s);
        PIECES[p.piece].read(j, s - p.s0)
    }
    /// Metres of the tunnel closest to a place, or nowhere, and the colour of its lamps.
    pub fn tunnel(&self, s: f64) -> ([f64; 2], Option<[f64; 3]>) {
        let (mut best, mut near) = (([-1e6, -1e6], None), 1e9);
        for p in &self.parts {
            let q = &PIECES[p.piece];
            if let Some([a, b]) = q.tunnel {
                let (a, b) = (p.s0 + a, p.s0 + b);
                let far = (a - s).max(s - b).max(0.0);
                if far < near { near = far; best = ([a, b], Some(q.tube)); }
            }
        }
        best
    }
    /// Metres of the nearest stretch over water.
    pub fn water(&self, s: f64) -> Option<[f64; 2]> {
        let (mut best, mut near) = (None, 1200.0);
        for p in &self.parts {
            if let Some([a, b]) = PIECES[p.piece].deck {
                let (a, b) = (p.s0 + a, p.s0 + b);
                let far = (a - s).max(s - b).max(0.0);
                if far < near { near = far; best = Some([a, b]); }
            }
        }
        best
    }
    /// World place of a spot given along, across, up.
    pub fn world(&self, s: f64, d: f64, h: f64) -> [f64; 3] {
        let p = self.at(s);
        [p.x + p.psi.cos() * d, self.height(s) + self.bank(s) * d + h, p.z + p.psi.sin() * d]
    }
}

impl Road for Chain {
    fn at(&self, s: f64) -> RoadPoint {
        let p = self.on(s);
        let q = PIECES[p.piece].at(s - p.s0);
        let (n, c) = p.psi.sin_cos();
        RoadPoint { x: p.x + q.x * c - q.z * n, z: p.z + q.x * n + q.z * c, psi: q.psi + p.psi, k: q.k }
    }
    fn project(&self, x: f64, z: f64, guess: f64) -> RoadPos { project_on(self, x, z, guess) }
    fn edge(&self, s: f64, _side: f64) -> f64 { self.read(7, s) }
    fn height(&self, s: f64) -> f64 { self.read(4, s) }
    fn slope(&self, s: f64) -> f64 { self.read(5, s) }
    fn bank(&self, s: f64) -> f64 { self.read(6, s) }
    fn lanes(&self) -> Lanes { Lanes::TOKYO }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn joins_are_smooth_and_it_never_ends() {
        for seed in 1..40 {
            let mut c = Chain::new(seed);
            let (mut s, mut was) = (0.0, c.at(0.0));
            let mut high = c.height(0.0);
            while s < 40_000.0 {
                s += 0.5;
                c.ensure(s + 2400.0);
                let p = c.at(s);
                assert!(((p.x - was.x).hypot(p.z - was.z) - 0.5).abs() < 0.01, "gap at {s} seed {seed}");
                assert!((p.psi - was.psi).abs() < 0.03, "kink at {s} seed {seed}");
                assert!((c.height(s) - high).abs() < 0.08, "step at {s} seed {seed}: {}", c.height(s) - high);
                assert!(p.psi.abs() < 1.6, "turned round at {s} seed {seed}: {}", p.psi);
                (was, high) = (p, c.height(s));
            }
        }
    }
}
