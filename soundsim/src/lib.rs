//! All sounds of Cutup: a synthesizer without recordings, ported from the browser game (browser/src/audio).
pub mod crash;
pub mod engine;
pub mod feed;
pub mod grit;
pub mod live;
pub mod moves;
pub mod pops;
pub mod real;
pub mod siren;
pub mod synth;
pub mod tires;

/// Numbers too small to hear count as zero on this thread from now on. Without it a sound dying away makes the
/// processor crawl (30 times slower). Chrome does the same for its sound thread.
pub fn flush_tiny() {
    #[cfg(target_arch = "aarch64")]
    unsafe {
        let mut f: u64; std::arch::asm!("mrs {}, fpcr", out(reg) f); f |= 1 << 24; std::arch::asm!("msr fpcr, {}", in(reg) f);
    }
}
