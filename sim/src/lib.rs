//! The rules of driving, ported line by line from the browser game. Nothing in here knows about
//! the engine, so it can be replayed on its own and compared with the original.
//! Sign convention everywhere: positive = right (steering, lateral offset, yaw, curvature).
pub mod car;
pub mod chain;
pub mod crash;
pub mod game;
pub mod numbers;
pub mod params;
pub mod rng;
pub mod rig;
pub mod road;
pub mod sim;
pub mod traffic;
