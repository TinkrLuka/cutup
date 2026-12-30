//! The part that runs while you play. The game (one thread) leaves targets and events, the sound card (another thread)
//! picks them up without ever waiting.
use crate::feed::{CAR, Feed};
use crate::siren::{Siren, pitch};
use crate::synth::{Event, KINDS, Kind, PARAMS, Synth};
use std::cell::UnsafeCell;
use std::sync::atomic::{AtomicBool, AtomicU32, AtomicUsize, Ordering::{Acquire, Relaxed, Release}};

/// the browser makes sound in pieces this long
pub const BLOCK: usize = 128;
const QUEUE: usize = 256;

struct Game { feed: Feed, siren_time: f64 }
struct Card { synth: Synth, siren: Siren, block: [f32; BLOCK * 2], left: usize }
pub struct Live {
    values: [AtomicU32; PARAMS], siren_hz: AtomicU32, siren_loud: AtomicU32, siren_on: AtomicBool,
    queue: UnsafeCell<[Event; QUEUE]>, head: AtomicUsize, tail: AtomicUsize,
    game: UnsafeCell<Game>, card: UnsafeCell<Card>,
}
// `game` and the head of the queue belong to the game's thread, `card` and the tail to the sound card's
unsafe impl Sync for Live {}

impl Live {
    pub fn new(sr: f64) -> Self {
        let zero = |v: f32| AtomicU32::new(v.to_bits());
        Live { values: std::array::from_fn(|i| zero(if i == 0 { 900.0 } else { 0.0 })), siren_hz: zero(430.0), siren_loud: zero(0.0), siren_on: AtomicBool::new(false), queue: UnsafeCell::new([Event { kind: Kind::Pop, amount: 0.0, pan: 0.0, tone: 0.0, length: 0.0 }; QUEUE]), head: AtomicUsize::new(0), tail: AtomicUsize::new(0),
            game: UnsafeCell::new(Game { feed: Feed::new(), siren_time: 0.0 }), card: UnsafeCell::new(Card { synth: Synth::new(sr), siren: Siren::new(sr), block: [0.0; BLOCK * 2], left: 0 }) }
    }
    /// A full queue drops the event: 256 bangs in one picture nobody can tell apart.
    pub fn event(&self, e: Event) {
        if !(e.amount > 0.0) { return; }
        let h = self.head.load(Relaxed); if h - self.tail.load(Acquire) >= QUEUE { return; }
        unsafe { (*self.queue.get())[h % QUEUE] = e; } self.head.store(h + 1, Release);
    }
    pub fn set(&self, v: &[f32; PARAMS]) { for (a, b) in self.values.iter().zip(v) { a.store(b.to_bits(), Relaxed); } }

    /// Sound card's thread.
    pub fn mix(&self, out: &mut [f32]) {
        crate::flush_tiny();
        let c = unsafe { &mut *self.card.get() }; let mut done = 0;
        while done < out.len() {
            if c.left == 0 {
                let h = self.head.load(Acquire); let mut t = self.tail.load(Relaxed);
                while t < h { c.synth.event(unsafe { &(*self.queue.get())[t % QUEUE] }); t += 1; } self.tail.store(t, Release);
                let get = |a: &AtomicU32| f32::from_bits(a.load(Relaxed)); let p: [f32; PARAMS] = std::array::from_fn(|i| get(&self.values[i]));
                c.synth.render(&mut c.block, &p); c.siren.render(&mut c.block, get(&self.siren_hz) as f64, get(&self.siren_loud) as f64, self.siren_on.load(Relaxed)); c.left = BLOCK * 2;
            }
            let n = c.left.min(out.len() - done); let from = BLOCK * 2 - c.left;
            for (o, s) in out[done..done + n].iter_mut().zip(&c.block[from..from + n]) { *o = s.max(-1.0).min(1.0); }
            c.left -= n; done += n;
        }
    }
}

// ---- called from the engine. SAFETY: the bridge passes a sound made by `cutup_sound_new` and arrays as long as it says.
#[unsafe(no_mangle)] pub extern "C" fn cutup_sound_new(rate: f64) -> *mut Live { Box::into_raw(Box::new(Live::new(rate))) }
#[unsafe(no_mangle)] pub unsafe extern "C" fn cutup_sound_free(l: *mut Live) { if !l.is_null() { drop(unsafe { Box::from_raw(l) }); } }
#[unsafe(no_mangle)] pub unsafe extern "C" fn cutup_sound_mix(l: *const Live, out: *mut f32, frames: i64) { unsafe { (*l).mix(std::slice::from_raw_parts_mut(out, frames as usize * 2)) } }
#[unsafe(no_mangle)] pub unsafe extern "C" fn cutup_sound_play(l: *const Live, kind: i64, amount: f64, pan: f64, tone: f64, length: f64) {
    if let Some(&kind) = KINDS.get(kind as usize) { unsafe { (*l).event(Event { kind, amount, pan, tone, length }) } }
}
/// `car`: see CAR in feed.rs
#[unsafe(no_mangle)] pub unsafe extern "C" fn cutup_sound_drive(l: *const Live, car: *const f64, n: i64, volume: f64, dt: f64, wet: f64) {
    if n < CAR as i64 { return; }
    let l = unsafe { &*l }; let car: &[f64; CAR] = unsafe { &*(car as *const [f64; CAR]) }; let mut v = [0f32; PARAMS];
    unsafe { (*l.game.get()).feed.step(car, volume, dt, wet, &mut v, &mut |e| l.event(e)); } l.set(&v);
}
/// `me`: x, z, yaw, speed upwards in a crash. `scrapes`: x, z, power each. `sliding`: how hard, x, z each.
#[unsafe(no_mangle)] pub unsafe extern "C" fn cutup_sound_world(l: *const Live, me: *const f64, n: i64, scrapes: *const f64, n_scrapes: i64, sliding: *const f64, n_sliding: i64) {
    if n < 4 { return; }
    let l = unsafe { &*l }; let list = |p: *const f64, n: i64| if p.is_null() || n <= 0 { &[][..] } else { unsafe { std::slice::from_raw_parts(p, n as usize) } }; let me = list(me, n);
    unsafe { (*l.game.get()).feed.world(me[0], me[1], me[2], me[3], list(scrapes, n_scrapes), list(sliding, n_sliding), &mut |e| l.event(e)); }
}
#[unsafe(no_mangle)] pub unsafe extern "C" fn cutup_sound_siren(l: *const Live, on: bool, volume: f64, dt: f64) {
    let l = unsafe { &*l }; let g = unsafe { &mut *l.game.get() };
    g.siren_time = if on { g.siren_time + dt } else { 0.0 };
    if on { l.siren_hz.store((pitch(g.siren_time) as f32).to_bits(), Relaxed); }
    l.siren_loud.store((if on { volume as f32 } else { 0.0 }).to_bits(), Relaxed); l.siren_on.store(on, Relaxed);
}
