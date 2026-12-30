//! Full 3D physics for cars that have crashed. Normal driving never comes here: a car is handed over at the
//! moment of a hard hit, tumbles as a real body, and is handed back once it sits on its wheels again.
//! Slot 0 is the player. Slot i + 1 is traffic car i. Same physics engine as the browser game, built natively.
use crate::numbers::k;
use crate::road::Road;
use rapier3d::prelude::*;
use rapier3d::math::{Rotation, Vector as V3};

const DT: f64 = 1.0 / 120.0;
/// Walls around you: piece length, how many per side, metres of them behind you.
#[derive(Clone, Copy, PartialEq)]
struct Kind { long: f64, many: i64, behind: f64 }
const HIGHWAY: Kind = Kind { long: 10.0, many: 30, behind: 100.0 };
const STREETS: Kind = Kind { long: 2.5, many: 64, behind: 60.0 };
const WALLS: usize = 64;
const REBASE: f64 = 400.0;

pub const WALL_HIT: i32 = -1;
pub const ROAD_HIT: i32 = -2;

/// One dent-worthy contact in the car's own space: +x right, +y up, -z forward, y = 0 at the road. A rub uses the same shape.
#[derive(Clone, Copy, Default, Debug)]
pub struct Impact {
    pub slot: usize,
    pub x: f64, pub y: f64, pub z: f64,
    /// direction the metal is pushed
    pub dx: f64, pub dy: f64, pub dz: f64,
    /// change of speed it caused, m/s
    pub strength: f64,
    /// share of it that breaks things
    pub counts: f64,
    pub spread: f64,
    /// what it hit: a slot, or WALL_HIT or ROAD_HIT, and how fast that slid over this car
    pub by: i32,
    pub sx: f64, pub sy: f64, pub sz: f64,
}
/// Metal sliding on road, wall or another car, in world metres.
#[derive(Clone, Copy, Default, Debug)]
pub struct Scrape { pub x: f64, pub y: f64, pub z: f64, pub vx: f64, pub vy: f64, pub vz: f64, pub power: f64 }

#[derive(Clone, Copy, Default, Debug)]
pub struct Shape { pub half_wid: f64, pub half_len: f64, pub height: f64, pub mass: f64, pub truck: bool }

fn groups(member: u32, filter: u32) -> InteractionGroups {
    InteractionGroups::new(Group::from_bits_truncate(member), Group::from_bits_truncate(filter), InteractionTestMode::And)
}
const GROUND: u32 = 1;
const WALL: u32 = 2;
const CAR: u32 = 8;
const PLAYER: u32 = 16;

fn v3(x: f64, y: f64, z: f64) -> V3 { V3::new(x as f32, y as f32, z as f32) }
fn clamp(v: f64, a: f64, b: f64) -> f64 { a.max(b.min(v)) }
fn sign(v: f64) -> f64 { if v > 0.0 { 1.0 } else if v < 0.0 { -1.0 } else { 0.0 } }

/// Contact totals for the slot being read.
#[derive(Clone, Copy, Default)]
struct Reading { hx: f64, hy: f64, hz: f64, hw: f64, lx0: f64, lx1: f64, ly0: f64, ly1: f64, lz0: f64, lz1: f64, nx: f64, ny: f64, nz: f64, met: i32, push: f64, on_wall: bool, on_ground: bool }

pub struct CrashWorld {
    pub slots: usize,
    pub active: Vec<bool>,
    pub x: Vec<f64>, pub y: Vec<f64>, pub z: Vec<f64>,
    pub px: Vec<f64>, pub py: Vec<f64>, pub pz: Vec<f64>,
    /// turn of each body, now and one step ago
    pub q: Vec<[f64; 4]>, pub pq: Vec<[f64; 4]>,
    pub vx: Vec<f64>, pub vy: Vec<f64>, pub vz: Vec<f64>,
    pub yaw_rate: Vec<f64>, pub tumble: Vec<f64>,
    pub age: Vec<f64>,
    /// seconds since the last real hit
    pub calm: Vec<f64>,
    /// 1 = on its wheels
    pub upright: Vec<f64>,
    pub brake: Vec<f64>,
    pub impacts: Vec<Impact>,
    pub scrapes: Vec<Scrape>,
    pub rubs: Vec<Impact>,
    pub count: usize,
    pub forgive: f64,
    pub can_right: bool,
    /// this car goes over in its next hit, rolling left (-1) or right (1)
    pub eager: [i8; 64],
    pub loose: Vec<f64>,
    pub rolled: Vec<f64>,
    /// sliding speed of each wheel; 0 when off the road
    pub slide: Vec<[f64; 4]>,
    pub along: Vec<f64>,
    stuck: Vec<f64>,
    cog: Vec<f64>,
    bx: Vec<f64>, by: Vec<f64>, bz: Vec<f64>, bw: Vec<f64>,
    shapes: Vec<Shape>,
    world: PhysicsWorld,
    bodies: Vec<RigidBodyHandle>,
    low: Vec<ColliderHandle>,
    top: Vec<ColliderHandle>,
    walls: Vec<ColliderHandle>,
    wall_at: Vec<i64>,
    ground: ColliderHandle,
    kind: Option<Kind>,
    ox: f64, oz: f64,
    lean: f64,
    r: Reading,
}

impl CrashWorld {
    pub fn new(cars: usize) -> Self {
        let slots = cars + 1;
        let f = || vec![0.0; slots];
        let mut w = PhysicsWorld::default();
        w.gravity = v3(0.0, -k::GRAVITY, 0.0);
        w.integration_parameters.dt = DT as f32;
        let ground = w.colliders.insert(ColliderBuilder::cuboid(900.0, 1.0, 900.0).translation(v3(0.0, -1.0, 0.0)).friction(0.62).restitution(0.12).collision_groups(groups(GROUND, CAR | PLAYER)).build());
        // taller than it looks: nobody ends up on or behind a wall
        let walls = (0..WALLS * 2).map(|_| w.colliders.insert(ColliderBuilder::cuboid(0.4, 4.0, 5.0).translation(v3(0.0, -50.0, 0.0)).friction(0.3).restitution(0.04).collision_groups(groups(WALL, CAR | PLAYER)).build())).collect();
        let (mut bodies, mut low, mut top) = (vec![], vec![], vec![]);
        for i in 0..slots {
            let b = w.bodies.insert(RigidBodyBuilder::dynamic().translation(v3(i as f64 * 8.0, -100.0, 0.0)).ccd_enabled(true).linear_damping(0.02).angular_damping(0.12).enabled(false).build());
            let g = groups(if i > 0 { CAR } else { PLAYER }, GROUND | WALL | CAR | PLAYER);
            for list in [&mut low, &mut top] {
                let c = ColliderBuilder::round_cuboid(0.8, 0.2, 2.0, 0.07).density(0.0).friction(0.3).restitution(0.04).collision_groups(g).user_data(i as u128 + 1).build();
                list.push(w.colliders.insert_with_parent(c, b, &mut w.bodies));
            }
            bodies.push(b);
        }
        let mut c = CrashWorld {
            slots, active: vec![false; slots], x: f(), y: f(), z: f(), px: f(), py: f(), pz: f(), q: vec![[0.0; 4]; slots], pq: vec![[0.0; 4]; slots],
            vx: f(), vy: f(), vz: f(), yaw_rate: f(), tumble: f(), age: f(), calm: f(), upright: f(), brake: f(),
            impacts: Vec::with_capacity(48), scrapes: Vec::with_capacity(24), rubs: Vec::with_capacity(16), count: 0, forgive: 0.0, can_right: true, eager: [0; 64],
            loose: f(), rolled: f(), slide: vec![[0.0; 4]; slots], along: f(), stuck: f(), cog: f(), bx: f(), by: f(), bz: f(), bw: f(),
            shapes: vec![Shape { half_wid: 0.95, half_len: 2.3, height: 1.4, mass: 1500.0, truck: false }; slots],
            world: w, bodies, low, top, walls, wall_at: vec![-1_000_000_000; WALLS], ground, kind: None, ox: 0.0, oz: 0.0, lean: 0.0, r: Reading::default(),
        };
        c.retune();
        c
    }

    fn eager_of(&self, i: usize) -> f64 { if i < 64 { self.eager[i] as f64 } else { 0.0 } }
    pub fn set_eager(&mut self, i: usize, way: f64) { if i < 64 { self.eager[i] = way as i8; } }

    /// Hand a car over. Position is on the road plane, velocity in world m/s, `s` is its metre of the road.
    #[allow(clippy::too_many_arguments)]
    pub fn activate(&mut self, slot: usize, shape: Shape, x: f64, z: f64, yaw: f64, vx: f64, vz: f64, yaw_rate: f64, s: f64) {
        if self.active[slot] { return; }
        self.along[slot] = s;
        if self.count == 0 {
            self.ox = x; self.oz = z;
            self.wall_at.fill(-1_000_000_000);
            self.world.colliders[self.ground].set_translation(v3(0.0, -1.0, 0.0));
        }
        self.shapes[slot] = shape;
        let Shape { half_wid: w, half_len: l, height: h, truck, mass: m } = shape;
        let c = if truck { h * k::MIDDLE_TRUCK } else { h * k::MIDDLE };
        self.cog[slot] = c;
        let r = 0.07;
        let mut set = |col: ColliderHandle, hw: f64, y0: f64, y1: f64, hl: f64, back: f64| {
            let col = &mut self.world.colliders[col];
            if let Some(b) = col.shape_mut().as_round_cuboid_mut() { b.inner_shape.half_extents = v3(hw - r, (y1 - y0) / 2.0 - r, hl - r); }
            col.set_translation_wrt_parent(v3(0.0, (y0 + y1) / 2.0 - c, back));
        };
        if truck {
            set(self.low[slot], w * 0.9, 0.35, h * 0.35, l, 0.0);
            set(self.top[slot], w, h * 0.33, h, l * 0.74, l * 0.24);
        } else {
            set(self.low[slot], w, 0.22, h * 0.66, l, 0.0);
            set(self.top[slot], w * 0.8, h * 0.6, h, l * 0.5, l * 0.16);
        }
        let inertia = v3((m * (l * l * 4.0 + h * h)) / 13.0 / k::ROLL, (m * (l * l * 4.0 + w * w * 4.0)) / 12.0 / k::TWIST, (m * (w * w * 4.0 + h * h)) / 11.0 / k::ROLL);
        let (ox, oz) = (self.ox, self.oz);
        let world = &mut self.world;
        let body = &mut world.bodies[self.bodies[slot]];
        body.set_enabled(true);
        body.set_additional_mass_properties(MassProperties::with_principal_inertia_frame(V3::ZERO, m as f32, inertia, Rotation::IDENTITY), true);
        body.recompute_mass_properties_from_colliders(&world.colliders); // else a push in this very step still counts with the weight of whoever used this body last
        body.set_translation(v3(x - ox, c, z - oz), true);
        body.set_rotation(Rotation::from_xyzw(0.0, (-yaw / 2.0).sin() as f32, 0.0, (yaw / 2.0).cos() as f32), true);
        body.set_linvel(v3(vx, 0.0, vz), true);
        body.set_angvel(v3(0.0, -yaw_rate, 0.0), true);
        self.active[slot] = true;
        self.count += 1;
        self.age[slot] = 0.0; self.loose[slot] = 0.0; self.rolled[slot] = 0.0; self.stuck[slot] = 0.0;
        self.calm[slot] = 0.0;
        self.brake[slot] = k::START_BRAKE;
        self.read(slot);
        self.remember(slot);
    }

    fn body(&mut self, i: usize) -> &mut RigidBody { &mut self.world.bodies[self.bodies[i]] }
    fn angvel(&self, i: usize) -> [f64; 3] { let w = self.world.bodies[self.bodies[i]].angvel(); [w.x as f64, w.y as f64, w.z as f64] }
    fn set_angvel(&mut self, i: usize, w: [f64; 3]) { self.body(i).set_angvel(v3(w[0], w[1], w[2]), true); }
    fn sleeping(&self, i: usize) -> bool { self.world.bodies[self.bodies[i]].is_sleeping() }

    /// A driver lost it: brakes locked, tail coming round.
    pub fn spin(&mut self, slot: usize, yaw_rate: f64) {
        let mut w = self.angvel(slot);
        w[1] = -yaw_rate;
        self.set_angvel(slot, w);
        self.yaw_rate[slot] = yaw_rate;
        self.brake[slot] = 1.0;
    }

    pub fn release(&mut self, slot: usize) {
        self.set_eager(slot, 0.0);
        if !self.active[slot] { return; }
        self.active[slot] = false;
        self.count -= 1;
        self.body(slot).set_enabled(false);
    }

    /// Push a body at a world point.
    pub fn push(&mut self, slot: usize, x: f64, y: f64, z: f64, jx: f64, jz: f64) {
        let at = v3(x - self.ox, y, z - self.oz);
        self.body(slot).apply_impulse_at_point(v3(jx, 0.0, jz), at, true);
        self.read(slot);
    }

    pub fn yaw(&self, slot: usize) -> f64 {
        let [x, y, z, w] = self.q[slot]; // forward is -z turned by the quaternion
        let fx = -2.0 * (x * z + w * y);
        let fz = -(1.0 - 2.0 * (x * x + y * y));
        fx.atan2(-fz)
    }

    /// Report a dent that came from normal driving physics (world point and push direction).
    #[allow(clippy::too_many_arguments)]
    pub fn dent(&mut self, slot: usize, x: f64, z: f64, yaw: f64, wx: f64, wy: f64, wz: f64, dir_x: f64, dir_z: f64, strength: f64, spread: f64, by: i32, slip_x: f64, slip_z: f64) {
        if self.impacts.len() < 48 { let mut h = flat(slot, by, x, z, yaw, wx, wy, wz, dir_x, dir_z, slip_x, slip_z); h.strength = strength; h.spread = spread; self.impacts.push(h); }
    }
    /// Report that something slides along a car in normal driving.
    #[allow(clippy::too_many_arguments)]
    pub fn rub(&mut self, slot: usize, by: i32, x: f64, z: f64, yaw: f64, wx: f64, wy: f64, wz: f64, dir_x: f64, dir_z: f64, slip_x: f64, slip_z: f64) {
        if self.rubs.len() < 16 { self.rubs.push(flat(slot, by, x, z, yaw, wx, wy, wz, dir_x, dir_z, slip_x, slip_z)); }
    }

    /// Call at the start of each game step, before anything can report a hit.
    pub fn begin(&mut self) { self.impacts.clear(); self.scrapes.clear(); self.rubs.clear(); }

    pub fn step(&mut self, road: &dyn Road, focus: f64) {
        if self.count == 0 { return; }
        let (mut fx, mut fz, mut n) = (0.0, 0.0, 0.0);
        for i in 0..self.slots { if self.active[i] { fx += self.x[i]; fz += self.z[i]; n += 1.0; } }
        if (fx / n - self.ox).abs() > REBASE || (fz / n - self.oz).abs() > REBASE { self.rebase(fx / n, fz / n); }
        self.move_walls(road, focus);
        for i in 0..self.slots {
            if !self.active[i] { continue; }
            self.remember(i);
            self.wheels(i);
            self.age[i] += DT;
            self.calm[i] += DT;
        }
        for i in 0..self.slots { if self.active[i] { self.bx[i] = self.vx[i]; self.by[i] = self.vy[i]; self.bz[i] = self.vz[i]; self.bw[i] = self.yaw_rate[i]; } }
        self.world.step();
        for i in 0..self.slots {
            if !self.active[i] { continue; }
            self.read(i);
            if !(self.x[i] + self.y[i] + self.z[i]).is_finite() { self.release(i); continue; }
            if !self.sleeping(i) { self.contacts(i); self.after(i); } else if i == 0 { self.after(i); }
            if !self.sleeping(i) { self.keep_in(i, road, focus); }
        }
    }

    fn remember(&mut self, i: usize) {
        self.px[i] = self.x[i]; self.py[i] = self.y[i]; self.pz[i] = self.z[i];
        self.pq[i] = self.q[i];
    }

    fn after(&mut self, i: usize) {
        let mut w = self.angvel(i);
        let [x, y, z, w0] = self.q[i];
        let (bx, by, bz) = (2.0 * (x * z + w0 * y), 2.0 * (y * z - w0 * x), 1.0 - 2.0 * (x * x + y * y));
        let roll = w[0] * bx + w[1] * by + w[2] * bz;
        self.rolled[i] += roll.abs() * DT * 0.15915;
        if self.upright[i] < 0.3 { self.slide[i] = [0.0; 4]; }
        // round corners and momentum carry a rolling car further than two plain boxes would
        if self.loose[i] > 0.0 && roll.abs() > 2.0 && self.upright[i] < 0.8 {
            let add = (k::ROLL_KEEP * 1.5).min(self.vx[i].hypot(self.vz[i]) * 0.1) * sign(roll) * DT;
            w[0] += bx * add; w[1] += by * add; w[2] += bz * add;
            self.set_angvel(i, w);
        }
        if i == 0 && k::SELF_RIGHT >= 0.5 && self.can_right && self.upright[0] < 0.5 && self.tumble[0] < 1.0 {
            self.stuck[0] += DT;
            if self.stuck[0] > k::SELF_RIGHT_WAIT { self.right(0); }
        } else { self.stuck[i] = 0.0; }
    }

    /// Copy the numbers of the game into the physics engine.
    fn retune(&mut self) {
        let w = &mut self.world;
        w.gravity.y = -k::GRAVITY as f32;
        w.integration_parameters.contact_softness.natural_frequency = k::STIFF as f32;
        w.colliders[self.ground].set_friction(k::ROOF_GRIP as f32);
        w.colliders[self.ground].set_restitution(k::GROUND_BOUNCE as f32);
        for &c in &self.walls { w.colliders[c].set_friction(k::WALL_GRIP as f32); w.colliders[c].set_restitution(k::WALL_BOUNCE as f32); }
        for i in 0..self.slots {
            for c in [self.low[i], self.top[i]] { w.colliders[c].set_friction(k::CAR_GRIP as f32); w.colliders[c].set_restitution(k::CAR_BOUNCE as f32); }
            let b = &mut w.bodies[self.bodies[i]];
            b.set_linear_damping(k::CRASH_DRAG as f32);
            b.set_angular_damping(k::SPIN_DRAG as f32);
        }
    }

    /// Which way its roof points, sideways part only.
    pub fn roofward(&self, i: usize) -> (f64, f64) { let [x, y, z, w] = self.q[i]; (2.0 * (x * y - w * z), 2.0 * (y * z + w * x)) }

    fn read(&mut self, i: usize) {
        let b = &self.world.bodies[self.bodies[i]];
        let (p, r, v, w) = (b.translation(), *b.rotation(), b.linvel(), b.angvel());
        let (rx, ry, rz, rw) = (r.x as f64, r.y as f64, r.z as f64, r.w as f64);
        self.q[i] = [rx, ry, rz, rw];
        // from centre of mass down to the car's own road plane
        let c = self.cog[i];
        let (ux, uy, uz) = (2.0 * (rx * ry - rw * rz), 1.0 - 2.0 * (rx * rx + rz * rz), 2.0 * (ry * rz + rw * rx));
        self.x[i] = p.x as f64 - ux * c + self.ox;
        self.y[i] = p.y as f64 - uy * c;
        self.z[i] = p.z as f64 - uz * c + self.oz;
        self.upright[i] = uy;
        self.vx[i] = v.x as f64; self.vy[i] = v.y as f64; self.vz[i] = v.z as f64;
        self.yaw_rate[i] = -(w.y as f64);
        self.tumble[i] = ((w.x as f64).powi(2) + (w.y as f64).powi(2) + (w.z as f64).powi(2)).sqrt();
    }

    /// Four sprung wheels with tire friction, for as long as the car is the right way up.
    fn wheels(&mut self, i: usize) {
        if self.sleeping(i) { return; }
        self.body(i).reset_forces(false);
        self.body(i).reset_torques(false);
        if self.loose[i] > 0.0 { self.loose[i] -= DT; }
        if self.upright[i] < 0.3 { return; }
        let s = self.shapes[i];
        let [qx, qy, qz, qw] = self.q[i];
        let c = self.cog[i];
        let p = self.world.bodies[self.bodies[i]].translation();
        let p = [p.x as f64, p.y as f64, p.z as f64];
        let w = self.angvel(i);
        let quarter = s.mass / 4.0;
        let weight = quarter * k::GRAVITY;
        let travel = k::CRASH_TRAVEL;
        let kk = weight / travel;
        let damp = k::CRASH_DAMP * (kk * quarter).sqrt() * 2.0 * 0.5;
        // car axes in the world
        let (rx, ry, rz) = (1.0 - 2.0 * (qy * qy + qz * qz), 2.0 * (qx * qy + qw * qz), 2.0 * (qx * qz - qw * qy));
        let (ux, uy, uz) = (2.0 * (qx * qy - qw * qz), 1.0 - 2.0 * (qx * qx + qz * qz), 2.0 * (qy * qz + qw * qx));
        let (bx, by, bz) = (2.0 * (qx * qz + qw * qy), 2.0 * (qy * qz - qw * qx), 1.0 - 2.0 * (qx * qx + qy * qy));
        // Sliding sideways fast enough, rims and flat tires dig in and trip the car over its own wheels.
        let across = (self.vx[i] * rx + self.vz[i] * rz).abs();
        let trip = if self.loose[i] > 0.0 { clamp((across - k::TRIP_FROM) / 6.0, 0.0, 1.0) } else { 0.0 };
        let grip = k::CRASH_TIRE * (1.0 + trip * k::TRIP_GRIP);
        let (mut twist, mut tip) = (0.0, 0.0);
        self.lean = clamp(ry, -1.0, 1.0).asin();
        for n in 0..4 {
            let lx = (if n & 1 == 1 { 1.0 } else { -1.0 }) * s.half_wid * 0.84;
            let lz = (if n < 2 { -0.61 } else { 0.61 }) * s.half_len;
            let (ox, oy, oz) = (rx * lx - ux * c + bx * lz, ry * lx - uy * c + by * lz, rz * lx - uz * c + bz * lz);
            let y = p[1] + oy;
            self.slide[i][n] = 0.0;
            if y > travel { continue; }
            let vx = self.vx[i] + w[1] * oz - w[2] * oy;
            let vy = self.vy[i] + w[2] * ox - w[0] * oz;
            let vz = self.vz[i] + w[0] * oy - w[1] * ox;
            let load = (weight * k::SPRING_MAX).min((weight - y * kk - vy * damp).max(0.0));
            if load <= 0.0 { continue; }
            // flat road: slide speed split along and across the wheel
            let (mut sx, mut sz, mut lx1, mut lz1) = (rx, rz, bx, bz);
            if n < 2 {
                // Front wheels swing to point where the car is going, like a shopping cart's.
                let (out, on) = (vx * rx + vz * rz, -(vx * bx + vz * bz));
                if on > 1.0 {
                    let turn = clamp(out.atan2(on), -k::CASTER, k::CASTER);
                    let (cs, sn) = (turn.cos(), turn.sin());
                    sx = rx * cs + bx * sn; sz = rz * cs + bz * sn;
                    lx1 = bx * cs - rx * sn; lz1 = bz * cs - rz * sn;
                }
            }
            let side = vx * sx + vz * sz;
            let along = vx * lx1 + vz * lz1;
            self.slide[i][n] = side.hypot(along * self.brake[i]);
            let mut fs = -side * quarter * 28.0;
            let mut fa = -along * quarter * 28.0;
            // Front wheels brake or jam; rear wheels keep rolling, which is what holds a car's tail behind it.
            let roll = load * if n < 2 { k::FREE_ROLL + k::JAM_FRONT * self.brake[i] } else { k::FREE_ROLL + k::JAM_REAR * self.brake[i] };
            fa = clamp(fa, -roll, roll);
            let g = load * grip * if n < 2 { 1.0 } else { k::CRASH_REAR };
            let max = (g * g - fa * fa).max(0.0).sqrt();
            fs = clamp(fs, -max, max);
            let f = [sx * fs + lx1 * fa, load, sz * fs + lz1 * fa];
            let at = v3(p[0] + ox, y, p[2] + oz);
            self.body(i).add_force_at_point(v3(f[0], f[1], f[2]), at, false);
            twist += oz * f[0] - ox * f[2];
            if trip > 0.0 { tip += bx * (oy * f[2] - oz * f[1]) + by * (oz * f[0] - ox * f[2]) + bz * (ox * f[1] - oy * f[0]); }
        }
        let mut f = [0.0, twist * (1.0 / k::TWIST - 1.0), 0.0];
        if trip > 0.0 { let more = tip * (k::TRIP_ROLL - 1.0); f[0] += bx * more; f[1] += by * more; f[2] += bz * more; }
        if self.forgive > 0.0 { self.help(i, self.forgive * if i > 0 { k::OTHERS_HELP } else { 1.0 }, s, [bx, by, bz], w, &mut f); }
        self.body(i).add_torque(v3(f[0], f[1], f[2]), false);
    }

    /// The very worst hits throw a car: the nose climbs or a corner digs in and it goes over.
    /// The energy for it is taken out of the car's own speed, so a crash still never makes energy.
    fn flip(&mut self, i: usize, strength: f64) {
        if self.r.on_ground { return; }
        let big = self.shapes[i].truck || self.shapes[i].height > 2.3;
        let from = (if i > 0 { k::FLIP_AT_NPC } else { k::FLIP_AT }) * if big { 1.5 } else { 1.0 }; // nobody tosses a truck
        let sure = self.eager_of(i);
        if sure != 0.0 && strength > 3.0 { self.set_eager(i, 0.0); }
        if (if sure != 0.0 { strength < 3.0 } else { strength < from }) || self.upright[i] < 0.5 || self.loose[i] > k::FLIP_LOOSE - 0.4 { return; }
        self.loose[i] = k::FLIP_LOOSE;
        let s = self.shapes[i];
        let yaw = self.yaw(i);
        let (fx, fz) = (yaw.sin(), -yaw.cos());
        let r = self.r;
        let side = clamp(((r.hx / r.hw - self.x[i]) * -fz + (r.hz / r.hw - self.z[i]) * fx) / s.half_wid, -1.0, 1.0);
        // where the push went, seen from the car: a shove from the left rolls it to the right
        let pr = ((self.vx[i] - self.bx[i]) * -fz + (self.vz[i] - self.bz[i]) * fx) / strength;
        let off = if sure != 0.0 { sure } else if pr.abs() > 0.35 { pr } else { -side };
        let how = ((off.abs() - k::FLIP_SIDE) / (1.0 - k::FLIP_SIDE.min(0.95))).max(0.0);
        let power = (if sure != 0.0 { 9.0 } else { 0.0f64 }).max(strength - from + 3.0) * if big { k::FLIP_TRUCK } else { 1.0 };
        let mut rate = k::FLIP_ROLL_MAX.min(power * k::FLIP_ROLL) * how * sign(off);
        let mut up = k::FLIP_LIFT_MAX.min(power * k::FLIP_LIFT) * (0.35 + 0.65 * how);
        let mut nose = -(3.0f64.min(power * k::FLIP_NOSE * (1.0 - how * 2.0).max(0.0))); // square hits only lift the tail
        // pay for it with forward speed
        let roll2 = (s.half_wid.powi(2) * 4.0 + s.height.powi(2)) / 11.0 / k::ROLL;
        let pitch2 = (s.half_len.powi(2) * 4.0 + s.height.powi(2)) / 13.0 / k::ROLL;
        let v2 = self.vx[i].powi(2) + self.vz[i].powi(2);
        let mut cost = up * up + rate * rate * roll2 + nose * nose * pitch2;
        if cost > v2 * 0.4 { let q = ((v2 * 0.4) / cost).sqrt(); rate *= q; up *= q; nose *= q; cost = v2 * 0.4; }
        if cost < 0.5 { return; }
        let keep = (1.0 - cost / v2).sqrt();
        self.vx[i] *= keep; self.vz[i] *= keep; self.vy[i] += up;
        let v = v3(self.vx[i], self.vy[i], self.vz[i]);
        self.body(i).set_linvel(v, true);
        let mut w = self.angvel(i);
        w[0] += fx * rate - fz * nose; w[2] += fz * rate + fx * nose;
        self.set_angvel(i, w);
    }

    /// Stuck on its roof or side but still in one piece: hop and turn back onto the wheels.
    fn right(&mut self, i: usize) {
        let [x, y, z, w0] = self.q[i];
        let (bx, by, bz) = (2.0 * (x * z + w0 * y), 2.0 * (y * z - w0 * x), 1.0 - 2.0 * (x * x + y * y));
        let ry = 2.0 * (x * y + w0 * z);
        let rate = -ry.atan2(self.upright[i]) / ((2.0 * k::SELF_RIGHT_HOP) / k::GRAVITY).max(0.2);
        let mut v = self.world.bodies[self.bodies[i]].linvel();
        v.y = k::SELF_RIGHT_HOP as f32;
        self.body(i).set_linvel(v, true);
        self.set_angvel(i, [bx * rate, by * rate, bz * rate]);
        self.stuck[i] = 0.0; self.loose[i] = 1.2;
    }

    /// Lying or sliding on its roof, not just spinning through the air.
    pub fn roofed(&self, i: usize) -> bool { self.active[i] && self.upright[i] < -0.5 && self.y[i] < self.shapes[i].height + 0.25 }

    /// Playable crashes: turn a car towards where it is going, and lean it back onto its wheels.
    fn help(&self, i: usize, much: f64, s: Shape, b: [f64; 3], w: [f64; 3], f: &mut [f64; 3]) {
        let [bx, by, bz] = b;
        let speed = self.vx[i].hypot(self.vz[i]);
        let spin = (s.mass * (s.half_len.powi(2) * 4.0 + s.half_wid.powi(2) * 4.0)) / 12.0 / k::TWIST;
        let on = (speed / 8.0).min(1.0);
        // angle from nose to travel; past sideways, going backwards is just as straight
        let out = (self.vx[i] * bz - self.vz[i] * bx).atan2(-(self.vx[i] * bx + self.vz[i] * bz));
        let slip = if out.abs() < 1.9 { out } else { 0.0 };
        let want = clamp(slip * k::CRASH_ALIGN + w[1] * k::CRASH_CALM, -k::CRASH_HELP_MAX, k::CRASH_HELP_MAX) * on * much;
        f[1] -= spin * want;
        // roll only: the spin around the car's own length
        let roll = w[0] * bx + w[1] * by + w[2] * bz;
        let lift = clamp(-self.lean * k::LEVEL - roll * k::LEVEL_CALM, -k::LEVEL_MAX, k::LEVEL_MAX) * much * ((s.mass * (s.half_wid.powi(2) * 4.0 + s.height.powi(2))) / 11.0 / k::ROLL);
        if self.loose[i] > 0.0 || self.upright[i] < 0.3 { return; } // over is over: nothing pulls it back up from its side or roof
        f[0] += bx * lift; f[1] += by * lift; f[2] += bz * lift;
    }

    fn contacts(&mut self, i: usize) {
        let mut r = Reading { lx0: 1e12, ly0: 1e12, lz0: 1e12, lx1: -1e12, ly1: -1e12, lz1: -1e12, met: WALL_HIT, on_ground: true, ..Default::default() };
        let (np, bodies, cols) = (&self.world.narrow_phase, &self.world.bodies, &self.world.colliders);
        for me in [self.low[i], self.top[i]] {
            for pair in np.contact_pairs_with(me) {
                let flipped = pair.collider1 != me;
                let other = if flipped { pair.collider1 } else { pair.collider2 };
                let is_ground = other == self.ground;
                let owner = cols.get(other).map(|c| c.user_data as i64 - 1).filter(|&o| o >= 0);
                if !is_ground && owner.is_none() { r.on_wall = true; }
                let had = r.hw;
                for m in pair.manifolds() {
                    let count = m.data.solver_contacts.len();
                    if count == 0 { continue; }
                    let sum: f64 = m.points.iter().map(|p| p.data.impulse as f64).sum();
                    if sum > r.push { r.push = sum; r.met = owner.map_or(if is_ground { ROAD_HIT } else { WALL_HIT }, |o| o as i32); }
                    // rapier's normal leaves the first collider; the push on this car is the other way
                    let sg = if flipped { 1.0 } else { -1.0 };
                    for (n, sc) in m.data.solver_contacts.iter().enumerate() {
                        let (a, b) = m.data.solver_contact_world_points(sc, bodies);
                        let p = (a + b) * 0.5;
                        let (px, py, pz) = (p.x as f64, p.y as f64, p.z as f64);
                        let share = sum / count as f64 + 1e-6;
                        let (wx, wz) = (px + self.ox, pz + self.oz);
                        r.hx += wx * share; r.hy += py * share; r.hz += wz * share; r.hw += share;
                        r.lx0 = r.lx0.min(wx); r.lx1 = r.lx1.max(wx);
                        r.lz0 = r.lz0.min(wz); r.lz1 = r.lz1.max(wz);
                        r.ly0 = r.ly0.min(py); r.ly1 = r.ly1.max(py);
                        if n == 0 && self.scrapes.len() < 24 {
                            let o = owner.map(|o| o as usize);
                            let (vx, vy, vz) = (self.vx[i] - o.map_or(0.0, |o| self.vx[o]), self.vy[i], self.vz[i] - o.map_or(0.0, |o| self.vz[o]));
                            let slide = vx.hypot(vz);
                            if slide > 5.0 && sum > 20.0 { self.scrapes.push(Scrape { x: wx, y: py, z: wz, vx, vy, vz, power: (slide / 30.0).min(1.0) }); }
                        }
                    }
                    let nn = m.data.normal;
                    r.nx += nn.x as f64 * sg * sum; r.ny += nn.y as f64 * sg * sum; r.nz += nn.z as f64 * sg * sum;
                }
                if r.hw > had && !is_ground { r.on_ground = false; }
            }
        }
        self.r = r;
        if r.hw <= 0.0 { return; }
        let hyp = |a: f64, b: f64, c: f64| (a * a + b * b + c * c).sqrt();
        let j = hyp(r.nx, r.ny, r.nz);
        // what the car really felt: its change of speed, not every shove the solver made on the way
        let strength = (j / self.shapes[i].mass).min(hyp(self.vx[i] - self.bx[i], self.vy[i] - self.by[i], self.vz[i] - self.bz[i]) + 0.1);
        if strength < 0.7 { if i == 0 { self.slide_over(j); } return; }
        // A box solver picks one corner to carry the whole hit, so even a dead square hit would turn the car.
        // Metal crumples and shares the load: put the push at the middle of the contact patch instead.
        if strength > 1.0 && self.upright[i] > 0.5 {
            let s = self.shapes[i];
            let (px, pz) = (self.vx[i] - self.bx[i], self.vz[i] - self.bz[i]);
            let (mut ax, mut az) = (r.hx / r.hw - self.x[i], r.hz / r.hw - self.z[i]);
            if r.on_wall {
                // Nose or tail into a wall: the corner that lands first folds until the whole width is pushing.
                let yaw = self.yaw(i);
                let (fx, fz) = (yaw.sin(), -yaw.cos());
                let square = ((px * fx + pz * fz).abs() / (px.hypot(pz) + 1e-6)).min(1.0);
                let out = ax * -fz + az * fx; // how far to the right of the middle
                let fold = out * (1.0 - 1.0 / (1.0 + (strength / k::FOLD_AT) * square.powf(k::FOLD_SHARP)));
                ax -= -fz * fold; az -= fx * fold;
            }
            let mut twist = ((ax * pz - az * px) * 12.0 * k::TWIST) / (s.half_len.powi(2) * 4.0 + s.half_wid.powi(2) * 4.0);
            if r.on_wall { twist /= 1.0 + twist.abs() / k::WALL_TWIST_MAX; } // the harder the hit, the more of it goes into folding metal
            self.yaw_rate[i] = self.bw[i] + twist;
            let mut w = self.angvel(i);
            w[1] = -self.yaw_rate[i];
            self.set_angvel(i, w);
        }
        self.flip(i, strength);
        if strength > 1.5 { self.calm[i] = 0.0; self.brake[i] = (self.brake[i] + strength * k::HIT_BRAKE).min(1.0); }
        if self.impacts.len() >= 48 { return; }
        let mut h = Impact { slot: i, strength, counts: 1.0, spread: hyp(r.lx1 - r.lx0, r.ly1 - r.ly0, r.lz1 - r.lz0), ..Default::default() };
        self.tell(&mut h, i, j);
        self.impacts.push(h);
    }

    /// Rubbing in a crash: marks on the paint, no blow.
    fn slide_over(&mut self, j: f64) {
        if self.rubs.len() >= 16 || j < 40.0 { return; }
        let mut h = Impact::default();
        self.tell(&mut h, 0, j);
        if (h.sx * h.sx + h.sy * h.sy + h.sz * h.sz).sqrt() > 2.0 { self.rubs.push(h); }
    }

    /// Fill in where the contact just read was, which way it pushed and how the other thing slid over it, in the car's own space.
    fn tell(&self, h: &mut Impact, i: usize, j: f64) {
        let [x, y, z, qw] = self.q[i];
        let (qx, qy, qz) = (-x, -y, -z);
        let turn = |x: f64, y: f64, z: f64| {
            let (tx, ty, tz) = (2.0 * (qy * z - qz * y), 2.0 * (qz * x - qx * z), 2.0 * (qx * y - qy * x));
            (x + qw * tx + qy * tz - qz * ty, y + qw * ty + qz * tx - qx * tz, z + qw * tz + qx * ty - qy * tx)
        };
        let r = &self.r;
        let (rx, rz) = (r.hx / r.hw - self.x[i], r.hz / r.hw - self.z[i]);
        (h.x, h.y, h.z) = turn(rx, r.hy / r.hw - self.y[i], rz);
        (h.dx, h.dy, h.dz) = turn(r.nx / j, r.ny / j, r.nz / j);
        // speed of the other surface over this one, from the speeds just before the step
        let (mut vx, mut vy, mut vz) = (-(self.bx[i] - self.bw[i] * rz), -self.by[i], -(self.bz[i] + self.bw[i] * rx));
        if r.met >= 0 { let o = r.met as usize; vx += self.bx[o]; vy += self.by[o]; vz += self.bz[o]; }
        (h.sx, h.sy, h.sz) = turn(vx, vy, vz);
        h.by = r.met;
    }

    /// Keep numbers small on long runs: move the whole crash world back to its centre.
    fn rebase(&mut self, x: f64, z: f64) {
        let (dx, dz) = (x - self.ox, z - self.oz);
        self.ox = x; self.oz = z;
        for i in 0..self.slots {
            if !self.active[i] { continue; }
            let p = self.world.bodies[self.bodies[i]].translation();
            let to = v3(p.x as f64 - dx, p.y as f64, p.z as f64 - dz);
            self.body(i).set_translation(to, false);
        }
        self.wall_at.fill(-1_000_000_000);
    }

    fn move_walls(&mut self, road: &dyn Road, focus: f64) {
        let kind = if road.finish() < f64::INFINITY { STREETS } else { HIGHWAY };
        if Some(kind) != self.kind {
            self.kind = Some(kind);
            self.wall_at.fill(-1_000_000_000);
            for (i, &c) in self.walls.iter().enumerate() { self.world.colliders[c].set_enabled((i as i64) < kind.many * 2); }
        }
        let first = ((focus - kind.behind) / kind.long).floor() as i64;
        for n in first..first + kind.many {
            let slot = n.rem_euclid(kind.many) as usize;
            if self.wall_at[slot] == n { continue; }
            self.wall_at[slot] = n;
            let (s0, s1) = (n as f64 * kind.long, (n + 1) as f64 * kind.long);
            for side in [-1.0, 1.0] {
                // from one point of the barrier's face to the next, so there is no gap or step in a bend
                let (p, d0) = (road.at(s0), side * road.edge(s0, side));
                let (x0, z0) = (p.x + p.psi.cos() * d0, p.z + p.psi.sin() * d0);
                let (p, d1) = (road.at(s1), side * road.edge(s1, side));
                let (dx, dz) = (p.x + p.psi.cos() * d1 - x0, p.z + p.psi.sin() * d1 - z0);
                let long = { let l = dx.hypot(dz); if l == 0.0 { 1e-3 } else { l } };
                let yaw = dx.atan2(-dz);
                let c = &mut self.world.colliders[self.walls[slot * 2 + if side > 0.0 { 1 } else { 0 }]];
                if let Some(b) = c.shape_mut().as_cuboid_mut() { b.half_extents = v3(0.4, 4.0, long / 2.0 + 0.03); }
                c.set_translation(v3(x0 + dx / 2.0 - (dz / long) * side * 0.4 - self.ox, 4.0, z0 + dz / 2.0 + (dx / long) * side * 0.4 - self.oz));
                c.set_rotation(Rotation::from_xyzw(0.0, (-yaw / 2.0).sin() as f32, 0.0, (yaw / 2.0).cos() as f32));
            }
        }
    }

    /// The last word on walls: whatever part of a car is past the barrier is moved back out, and stops going that way.
    fn keep_in(&mut self, i: usize, road: &dyn Road, focus: f64) {
        let h = self.shapes[i];
        let o = road.project(self.x[i], self.z[i], if self.along[i].is_finite() { self.along[i] } else { focus });
        let s = o.s;
        self.along[i] = s;
        let reach = (h.half_wid * h.half_wid + h.half_len * h.half_len + h.height * h.height).sqrt();
        if o.d.abs() + reach < road.edge(s, sign(o.d)) { return; }
        let [x, y, z, w] = self.q[i];
        let (mut most, mut nx, mut nz, mut px, mut pz) = (0.02, 0.0, 0.0, 0.0, 0.0);
        for n in 0..8 {
            let a = (if n & 1 == 1 { 1.0 } else { -1.0 }) * h.half_wid;
            let b = if n & 2 != 0 { h.height } else { 0.22 };
            let c = (if n & 4 != 0 { 1.0 } else { -1.0 }) * h.half_len;
            let wx = self.x[i] + (1.0 - 2.0 * (y * y + z * z)) * a + 2.0 * (x * y - w * z) * b + 2.0 * (x * z + w * y) * c;
            let wz = self.z[i] + 2.0 * (x * z - w * y) * a + 2.0 * (y * z + w * x) * b + (1.0 - 2.0 * (x * x + y * y)) * c;
            let o = road.project(wx, wz, s);
            let side = sign(o.d);
            let over = o.d.abs() - road.edge(o.s, side);
            if over <= most { continue; }
            most = over; px = wx; pz = wz;
            let psi = road.at(o.s).psi;
            nx = psi.cos() * side; nz = psi.sin() * side;
        }
        if most <= 0.02 { return; }
        let v = self.world.bodies[self.bodies[i]].linvel();
        let (vx, vz) = (v.x as f64, v.z as f64);
        let out = vx * nx + vz * nz;
        if out > 1.5 && most < 0.35 { return; } // a blow the wall is still answering
        if out > 0.0 {
            self.body(i).set_linvel(v3(vx - nx * out, v.y as f64, vz - nz * out), true);
            if out > 1.5 {
                self.calm[i] = 0.0;
                self.dent(i, self.x[i], self.z[i], self.yaw(i), px, 0.55, pz, -nx, -nz, out, 1.0, WALL_HIT, -self.vx[i], -self.vz[i]);
            }
        }
        let p = self.world.bodies[self.bodies[i]].translation();
        let back = most - 0.01;
        self.body(i).set_translation(v3(p.x as f64 - nx * back, p.y as f64, p.z as f64 - nz * back), true);
        self.read(i);
    }
}

/// A contact worked out flat, in the car's own axes.
#[allow(clippy::too_many_arguments)]
fn flat(slot: usize, by: i32, x: f64, z: f64, yaw: f64, wx: f64, wy: f64, wz: f64, dir_x: f64, dir_z: f64, slip_x: f64, slip_z: f64) -> Impact {
    let (s, c) = (yaw.sin(), yaw.cos());
    let (rx, rz) = (wx - x, wz - z);
    Impact {
        slot, by, x: rx * c + rz * s, y: wy, z: -(rx * s - rz * c), dx: dir_x * c + dir_z * s, dy: 0.0, dz: -(dir_x * s - dir_z * c),
        sx: slip_x * c + slip_z * s, sy: 0.0, sz: -(slip_x * s - slip_z * c), strength: 0.0, counts: 1.0, spread: 0.0,
    }
}
