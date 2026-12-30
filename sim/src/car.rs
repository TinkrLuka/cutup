use crate::numbers::k;
use crate::params::Car as Numbers;
use crate::road::Road;
use std::f64::consts::PI;

pub const STEP: f64 = 1.0 / 120.0;
const SUB: usize = 4;
const RPM: f64 = 60.0 / (2.0 * PI);
pub const HALF_LENGTH: f64 = 2.32;
pub const HALF_BODY: f64 = 0.95;

/// Extra tire grip while you hold the steer key: this share at any speed, and that much more when fast.
const STEER_HELP: f64 = 0.38;
const STEER_HELP_FAST: f64 = 0.22;
/// share of front braking given up for turning
const BRAKE_TURN: f64 = 0.2;
/// how bent a wheel must be before it no longer turns, and the number for one that is not there any more
pub const JAMMED: f64 = 0.7;
pub const GONE: f64 = 2.0;
const BENT_TOE: f64 = 0.09;

fn clamp(v: f64, a: f64, b: f64) -> f64 {
    if v < a {
        a
    } else if v > b {
        b
    } else {
        v
    }
}
fn smooth(v: f64, a: f64, b: f64) -> f64 {
    let t = clamp((v - a) / (b - a).max(1e-6), 0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}
fn wrap(a: f64) -> f64 {
    a.sin().atan2(a.cos())
}
/// Zero stays zero, unlike f64::signum.
fn sign(v: f64) -> f64 {
    if v > 0.0 {
        1.0
    } else if v < 0.0 {
        -1.0
    } else {
        0.0
    }
}

#[derive(Clone, Copy, Default, Debug)]
pub struct Controls {
    pub steer: f64,
    pub throttle: f64,
    pub brake: f64,
    pub handbrake: f64,
    /// Shift: swing the tail out and hold it there
    pub drift: f64,
    /// E: open the nitrous bottle
    pub nitro: f64,
    /// true when steering comes from a stick, which needs no key shaping
    pub analog: bool,
}

/// The part of the car that gets drawn. Kept twice so frames can blend between steps.
#[derive(Clone, Copy, Default, Debug)]
pub struct Pose {
    pub x: f64,
    pub z: f64,
    pub yaw: f64,
    pub pitch: f64,
    pub roll: f64,
    pub heave: f64,
    pub steer: f64,
    pub s: f64,
    pub d: f64,
    pub spin: [f64; 4],
}

/// Last hard touch with the barrier: world point and push direction, strength 0 when none.
#[derive(Clone, Copy, Default, Debug)]
pub struct WallDent {
    pub x: f64,
    pub z: f64,
    pub nx: f64,
    pub nz: f64,
    pub strength: f64,
}

pub struct Car {
    pub pose: Pose,
    pub prev: Pose,
    pub vx: f64,
    pub vz: f64,
    pub yaw_rate: f64,
    /// body-frame speeds, refreshed every step
    pub u: f64,
    pub v: f64,
    /// body slip: angle between where the car points and where it travels
    pub beta: f64,
    pub speed: f64,
    pub ax: f64,
    pub ay: f64,
    /// -1 = reverse
    pub gear: i32,
    pub rpm: f64,
    /// engine load for sound, 0..1
    pub load: f64,
    pub shifting: f64,
    pub limiter: f64,
    /// count up on each shift so sound and camera can notice
    pub upshifts: u32,
    pub downshifts: u32,
    /// Shift drift, 0..1, and seconds of help left to straighten out after it
    pub drift: f64,
    back: f64,
    hold: f64,
    bend: f64,
    over: f64,
    ease: f64,
    /// turbo pressure, 1 = full
    pub boost: f64,
    /// nitrous flowing, 0..1
    pub nitro: f64,
    /// what is left in the bottle, 0..1
    pub bottle: f64,
    spent: bool,
    /// handbrake as pulled right now, 0..1
    pub lever: f64,
    pub steer_input: f64,
    pub throttle: f64,
    pub brake: f64,
    pub wheel_w: [f64; 4],
    pub wheel_load: [f64; 4],
    /// how much of its grip the road gives: 1 dry or wet, less on snow
    pub slick: f64,
    /// combined slip per wheel, 1 = peak grip
    pub wheel_slip: [f64; 4],
    pub wheel_x: [f64; 4],
    pub wheel_z: [f64; 4],
    /// seconds of reduced help after a hard hit, so big crashes really spin
    pub dazed: f64,
    /// 0..1 this step
    pub scrape: f64,
    /// closing speed of a new impact this step
    pub hit: f64,
    pub hit_side: f64,
    pub wall_hits: u32,
    /// set for one step when a hit is too hard for this simple model
    pub wants_crash: bool,
    /// true when a crash world is there to take over
    pub can_crash: bool,
    /// 0 = raw physics, 1 = the car helps you stay straight after a hit
    pub forgive: f64,
    pub steady: f64,
    /// seconds the tail stays loose after a big crash
    pub loose: f64,
    /// damage, 1 = finished
    pub hurt: f64,
    /// each wheel: 0 straight, up to JAMMED bent and wobbling, from there on stuck, GONE = torn off
    pub bust: [f32; 4],
    /// panels that came off: the wind gets into the holes, 0..1
    pub torn: f64,
    /// bent wheels pull to one side
    pub pull: f64,
    pub dead: bool,
    pub wall_dent: WallDent,
    pub faults: u32,
    pub num: Numbers,

    sx: f64,
    sxv: f64,
    sy: f64,
    syv: f64,
    sh: f64,
    shv: f64,
    released: f64,
    gear_hold: f64,
    stopped: f64,
    limit_cut: f64,
    pressed: f64,
    torque_peak: f64,
}

impl Car {
    pub fn new(num: Numbers) -> Self {
        let mut c = Car {
            pose: Pose::default(),
            prev: Pose::default(),
            vx: 0.0, vz: 0.0, yaw_rate: 0.0, u: 0.0, v: 0.0, beta: 0.0, speed: 0.0, ax: 0.0, ay: 0.0,
            gear: 1, rpm: 900.0, load: 0.0, shifting: 0.0, limiter: 0.0, upshifts: 0, downshifts: 0,
            drift: 0.0, back: 0.0, hold: 0.0, bend: 0.0, over: 0.0, ease: 0.0, boost: 0.0,
            nitro: 0.0, bottle: 1.0, spent: false, lever: 0.0, steer_input: 0.0, throttle: 0.0, brake: 0.0,
            wheel_w: [0.0; 4], wheel_load: [0.0; 4], slick: 1.0, wheel_slip: [0.0; 4], wheel_x: [0.0; 4], wheel_z: [0.0; 4],
            dazed: 0.0, scrape: 0.0, hit: 0.0, hit_side: 0.0, wall_hits: 0, wants_crash: false, can_crash: false,
            forgive: 0.0, steady: 0.0, loose: 0.0, hurt: 0.0, bust: [0.0; 4], torn: 0.0, pull: 0.0, dead: false,
            wall_dent: WallDent::default(), faults: 0, num,
            sx: 0.0, sxv: 0.0, sy: 0.0, syv: 0.0, sh: 0.0, shv: 0.0,
            released: 0.0, gear_hold: 0.0, stopped: 0.0, limit_cut: 0.0, pressed: 0.0, torque_peak: 1.0,
        };
        c.set_numbers(num);
        c
    }

    /// Drive on these numbers from now on.
    pub fn set_numbers(&mut self, num: Numbers) {
        self.num = num;
        let mut peak = 0.0;
        for i in 1..=100 {
            let f = i as f64 / 100.0;
            let p = self.torque_shape(f * num.redline) * f * (num.redline / RPM);
            if p > peak {
                peak = p;
            }
        }
        self.torque_peak = 745.7 / peak; // Nm per hp
        self.wheel_w = [self.speed / num.wheel_radius; 4];
        if self.gear > 0 {
            self.gear = self.gear_for(self.speed);
        }
    }

    fn torque_shape(&self, rpm: f64) -> f64 {
        let t = &self.num.torque;
        let f = clamp(rpm / self.num.redline, 0.0, 1.0) * (t.len() - 1) as f64;
        let i = (f.floor() as usize).min(t.len() - 2);
        t[i] + (t[i + 1] - t[i]) * (f - i as f64)
    }

    fn gear_for(&self, speed: f64) -> i32 {
        let n = &self.num;
        let w = (speed / n.wheel_radius) * RPM;
        let mut g = 1;
        while g < n.gears.len() && w * n.gears[g - 1] > n.redline * 0.9 {
            g += 1;
        }
        g as i32
    }

    /// Put the car on the road, rolling at the given speed.
    pub fn place(&mut self, road: Option<&dyn Road>, s: f64, d: f64, speed: f64, turn: f64) {
        self.nitro = 0.0;
        self.bottle = 1.0;
        self.spent = false;
        let p = &mut self.pose;
        if let Some(road) = road {
            let pt = road.at(s);
            p.yaw = pt.psi + turn;
            p.x = pt.x + pt.psi.cos() * d;
            p.z = pt.z + pt.psi.sin() * d;
        } else {
            p.x = 0.0;
            p.z = 0.0;
            p.yaw = 0.0;
        }
        p.s = s;
        p.d = d;
        p.pitch = 0.0;
        p.roll = 0.0;
        p.heave = 0.0;
        p.steer = 0.0;
        self.vx = p.yaw.sin() * speed;
        self.vz = -p.yaw.cos() * speed;
        self.yaw_rate = 0.0;
        self.beta = 0.0;
        self.v = 0.0;
        self.ax = 0.0;
        self.ay = 0.0;
        self.u = speed;
        self.speed = speed;
        (self.sx, self.sxv, self.sy, self.syv, self.sh, self.shv) = (0.0, 0.0, 0.0, 0.0, 0.0, 0.0);
        (self.steer_input, self.throttle, self.brake) = (0.0, 0.0, 0.0);
        (self.loose, self.steady, self.pressed, self.dazed) = (0.0, 0.0, 0.0, 0.0);
        (self.scrape, self.hit, self.shifting, self.stopped) = (0.0, 0.0, 0.0, 0.0);
        self.wheel_slip = [0.0; 4];
        self.wheel_w = [speed / self.num.wheel_radius; 4];
        self.gear = self.gear_for(speed);
        self.rpm = self.num.idle;
        self.prev = self.pose;
    }

    pub fn step(&mut self, input: &Controls, road: Option<&dyn Road>) {
        let dt = STEP;
        let n = self.num;
        self.prev = self.pose;
        self.hit = 0.0;
        self.scrape = 0.0;
        self.wall_dent.strength = 0.0;
        if self.dazed > 0.0 {
            self.dazed = (self.dazed - dt).max(0.0);
        }
        if self.steady > 0.0 {
            self.steady = (self.steady - dt).max(0.0);
        }

        let len = n.a + n.b;
        let mass = n.mass;
        let inertia = mass * n.yaw_radius * n.yaw_radius;
        let speed_u = self.u.abs().max(1.0);
        let forward = self.u > 3.0;
        let beta = if forward { self.v.atan2(self.u) } else { 0.0 };
        self.beta = beta;
        self.lever = input.handbrake;
        let slide = if forward { smooth(beta.abs(), k::SLIDE_FROM, k::SLIDE_FULL) } else { 0.0 };
        let awake = if self.dazed > 0.0 { 0.12 } else { 1.0 };
        let worn = smooth(self.hurt, 0.2, 1.0); // scratches and dents are free, real damage is felt everywhere

        // ---- pedals: quick ramps that start on the very step the key is read
        let reverse = self.gear < 0;
        let want_go = if self.dead { 0.0 } else if reverse { input.brake } else { input.throttle };
        let want_stop = if reverse { input.throttle } else { input.brake };
        self.nitrous(input.nitro, want_go, dt);
        self.throttle += clamp(want_go - self.throttle, -k::GAS_OFF * dt, k::GAS_ON * dt);
        self.brake += clamp(want_stop - self.brake, -k::BRAKE_OFF * dt, k::BRAKE_ON * dt);

        // ---- Shift drift: only while steering, comes in quickly, leaves gently
        let want_drift = input.drift != 0.0
            && forward
            && self.speed > k::SHIFT_FROM
            && awake == 1.0
            && (self.steer_input.abs() > 0.15 || slide > 0.3);
        if want_drift {
            self.back = k::SHIFT_BACK;
        } else if self.back > 0.0 {
            self.back -= dt;
        }
        self.drift += clamp(if want_drift { 1.0 } else { 0.0 } - self.drift, -4.0 * dt, 6.0 * dt);
        let drift = self.drift;
        let home = if want_drift { 0.0 } else { clamp(self.back / k::SHIFT_BACK, 0.0, 1.0) };

        // ---- steering
        let fast = smooth(speed_u, k::FAST_FROM, k::FAST_TO);
        if input.analog {
            self.steer_input += clamp(input.steer - self.steer_input, -k::STICK_RATE * dt, k::STICK_RATE * dt);
        } else {
            let target = input.steer;
            let away = target != 0.0 && target * self.steer_input >= 0.0;
            let rate = (if away { k::KEY_RATE - k::KEY_RATE_FAST * fast } else { k::BACK_RATE - k::BACK_RATE_FAST * fast }) * n.steer_speed;
            self.steer_input += clamp(target - self.steer_input, -rate * dt, rate * dt);
        }
        let si = self.steer_input;
        let shaped = si * (k::SMALL_STEER + (1.0 - k::SMALL_STEER) * si.abs()); // small inputs stay small

        let press = 0.5 * k::AIR_DENSITY * n.lift_area * speed_u * speed_u; // downforce, N
        // Bends: the tires bite harder the more the road turns, and more still when you lift or brake.
        let mut bend_k = 0.0;
        if let (Some(road), true) = (road, forward) {
            bend_k = road.at(self.pose.s).k;
            let ahead = road.at(self.pose.s + self.speed * 0.45).k;
            if ahead.abs() > f64::abs(bend_k) {
                bend_k = ahead;
            }
        }
        let need = speed_u * speed_u * bend_k.abs();
        let into = clamp(self.steer_input * sign(bend_k) * 2.5, 0.0, 1.0) * (1.0 - slide);
        self.bend += (smooth(need / k::GRAVITY, 0.15, 0.7) * into - self.bend) * (1.0 - (-(if into > self.bend { 14.0 } else { 4.0 }) * dt).exp());
        // Holding the steer key always turns the car: the tires get help for as long as you hold it, more at speed.
        let held = self.steer_input.abs();
        self.hold += (held - self.hold) * (1.0 - (-(if held > self.hold { 25.0 } else { 5.0 }) * dt).exp());
        let aid = STEER_HELP + STEER_HELP_FAST * smooth(speed_u, 20.0, 75.0);
        let helped = 1.0 + aid * self.hold;
        let bite = k::BEND_GRIP + k::BEND_BITE * self.brake.max(1.0 - self.throttle);
        let agile = self.slick * helped * (1.0 + k::FAST_GRIP * fast + self.bend * bite); // a little extra bite at speed
        let cap = ((n.grip * agile) / helped) * (1.0 + aid) * (k::GRAVITY + press / mass); // rough cornering limit, m/s^2
        // faster than the bend allows: the car eases off by itself instead of ploughing into the wall
        let most = self.slick * n.grip * (1.0 + aid) * (1.0 + k::FAST_GRIP * fast + k::BEND_GRIP) * (k::GRAVITY + press / mass) * k::BEND_EDGE;
        let past = if bend_k != 0.0 && self.drift == 0.0 && input.handbrake == 0.0 && slide < 0.5 {
            clamp((need / most - 1.0) * 4.0 + 0.7, 0.0, 1.0)
        } else {
            0.0
        }; // the gas goes first, on its own
        self.ease += (past - self.ease) * (1.0 - (-10.0 * dt).exp());
        self.over = self.ease * (self.bend * 2.5).min(1.0); // real slowing only while you steer into it
        let under = (n.alpha_front - n.alpha_rear) / cap; // extra steer per m/s^2
        let per_accel = len / (speed_u * speed_u) + under;
        let normal_range = (cap * per_accel * (k::LOCK_USE + k::LOCK_USE_FAST * fast) + 0.004).min(n.max_lock) * n.steer_amount;
        // Sliding: plenty of lock to catch it, only a little more to push it further.
        let catching = shaped * beta > 0.0;
        let range = normal_range + (n.max_lock.min(normal_range + if catching { k::CATCH_LOCK } else { k::PUSH_LOCK }) - normal_range) * slide;
        // bent wheels tug at a hand that is off the wheel; whoever steers against them wins
        let mut steer = shaped * range
            + self.pull * normal_range * k::BENT_PULL * if shaped * self.pull < 0.0 { 1.0 - (shaped.abs() * 2.0).min(1.0) } else { 1.0 };

        // Gentle straightening: with the wheel released, settle parallel to the road.
        self.released = if input.steer.abs() < 0.04 { (self.released + dt / k::RELEASE_TIME).min(1.0) } else { 0.0 };
        if let Some(road) = road {
            if self.released > 0.0 && speed_u > k::ALIGN_FROM && slide < 0.05 && awake == 1.0 {
                let err = wrap(road.at(self.pose.s).psi - (self.pose.yaw + beta));
                let settle = clamp(err * k::ALIGN_GAIN * speed_u, -k::ALIGN_MAX, k::ALIGN_MAX)
                    * n.straighten
                    * self.released
                    * smooth(speed_u, k::ALIGN_FROM, k::ALIGN_FULL);
                steer += settle * per_accel;
            }
        }

        // Reference yaw rate from what the driver asked for, before slide help is added.
        let ask_ay = clamp(steer / per_accel, -cap, cap);
        let yaw_ref = (if forward { ask_ay } else { steer * self.u * self.u.abs() / len }) / speed_u;

        if forward {
            let travel = (self.v + n.a * self.yaw_rate).atan2(self.u);
            steer += travel * n.counter_steer * slide * awake;
        }
        steer = clamp(steer, -n.max_lock, n.max_lock);
        self.pose.steer += clamp(steer - self.pose.steer, -k::WHEEL_TURN * dt, k::WHEEL_TURN * dt);

        // ---- help moments. Limited on purpose: they can be overpowered.
        let mut help = 0.0;
        if forward {
            let calm = (1.0 - slide) * (1.0 - drift) * (1.0 - k::BRAKE_LOOSENS * input.handbrake);
            help += clamp((yaw_ref - self.yaw_rate) * k::YAW_GAIN, -k::YAW_MAX, k::YAW_MAX)
                * (n.stability + k::FAST_STEADY * smooth(speed_u, k::FAST_STEADY_FROM, k::FAST_STEADY_TO) * (n.stability * 2.0).min(1.0))
                * calm;
            if slide > 0.0 {
                // In a slide, steering picks the drift angle and throttle keeps it alive.
                let hold = k::DRIFT_IDLE + (1.0 - k::DRIFT_IDLE) * self.throttle;
                let want = -shaped * n.slide_angle * hold;
                let path_rate = self.ay / self.speed.max(6.0);
                let pull = (beta - want) * k::DRIFT_GAIN - (self.yaw_rate - path_rate) * k::DRIFT_DAMP;
                help += clamp(pull, -k::DRIFT_MAX, k::DRIFT_MAX)
                    * n.drift_help
                    * slide
                    * (1.0 - drift)
                    * (1.0 - home)
                    * (1.0 - k::DRIFT_BRAKE * input.handbrake);
            }
            if drift > 0.0 || home > 0.0 {
                // Shift held: steering picks the angle, gas deepens it. Let go: the angle melts away.
                let want = -clamp(self.steer_input, -1.0, 1.0) * k::SHIFT_ANGLE * (k::SHIFT_OFF + (1.0 - k::SHIFT_OFF) * self.throttle) * drift;
                let path_rate = self.ay / self.speed.max(6.0);
                let pull = (beta - want) * k::DRIFT_GAIN * 1.6 - (self.yaw_rate - path_rate) * k::DRIFT_DAMP * 1.5;
                help += clamp(pull, -k::DRIFT_MAX * 1.6, k::DRIFT_MAX * 1.6) * k::SHIFT_HELP * drift.max(home * smooth(beta.abs(), 0.01, 0.08));
            }
            if self.steady > 0.0 {
                // Just been hit: like a road car's stability control, pull the nose back to where the car is going.
                let back = beta * k::HIT_ALIGN - (self.yaw_rate - yaw_ref) * k::HIT_CALM;
                help += clamp(back, -k::HIT_HELP_MAX, k::HIT_HELP_MAX)
                    * self.forgive
                    * (self.steady * 2.0).min(1.0)
                    * if self.loose > 0.0 { 1.0 - k::AFTER_SLIDE } else { 1.0 }
                    * (1.0 - 0.8 * input.handbrake);
            }
            help *= smooth(self.speed, k::HELP_FROM, k::HELP_FULL) * awake;
        }

        // ---- wheel loads from the leaning body
        let h = n.cg_height;
        let total = mass * k::GRAVITY;
        let shift_x = (mass * self.sx * h) / len;
        let shift_y = (mass * self.sy * h) / n.track;
        let front_axle = ((total * n.b) / len + press * k::AERO_FRONT - shift_x).max(0.0);
        let rear_axle = ((total * n.a) / len + press * (1.0 - k::AERO_FRONT) + shift_x).max(0.0);
        let df = clamp(shift_y * n.roll_front, -front_axle / 2.0, front_axle / 2.0);
        let dr = clamp(shift_y * (1.0 - n.roll_front), -rear_axle / 2.0, rear_axle / 2.0);
        self.wheel_load = [front_axle / 2.0 + df, front_axle / 2.0 - df, rear_axle / 2.0 + dr, rear_axle / 2.0 - dr];

        let bust = self.bust.map(|b| b as f64);
        let worst = bust[0].max(bust[1]).max(bust[2]).max(bust[3]);
        if worst > 0.0 {
            help *= 1.0 - 0.55 * worst.min(1.0); // no computer drives a car straight on a broken axle
            for i in 0..4 {
                let b = bust[i];
                if b >= GONE {
                    self.wheel_load[i] *= 0.8;
                    if self.speed > 3.0 {
                        self.scrape = self.scrape.max(0.55);
                    } // that corner slides on bare metal
                } else if b > 0.0 && b < JAMMED {
                    let hop = self.pose.spin[i].sin() * b;
                    self.wheel_load[i] *= 1.0 + hop * 0.7;
                    self.shv += hop * (self.speed / 25.0).min(1.0) * 1.1 * dt * 60.0 * 0.03;
                } // hops once a turn
            }
        }
        self.drivetrain(input, slide, dt);

        // ---- tires, at 480 Hz
        let hh = dt / SUB as f64;
        let r = n.wheel_radius;
        let nominal = total / 4.0;
        let ratio = if self.gear < 0 { -n.gears[0] * 0.95 } else { n.gears[self.gear as usize - 1] };
        let clutch = if self.shifting > 0.0 || input.handbrake > 0.5 { 0.0 } else { 1.0 };
        let engine_t = if clutch != 0.0 { self.engine_torque() * ratio * k::DRIVE_LOSS * (1.0 - self.ease) } else { 0.0 };
        let engine_i = clutch * n.engine_inertia * ratio * ratio;
        let brake_force = self.brake * mass * n.brake_decel * k::BRAKE_FORCE * n.brakes * (1.0 - 0.3 * worn);
        let (cs, sn) = (self.pose.steer.cos(), self.pose.steer.sin());
        let half = n.track / 2.0;
        if self.loose > 0.0 {
            self.loose = (self.loose - dt).max(0.0);
        }
        // tail still loose after a crash, or let go on purpose
        let tail = (if self.loose > 0.0 { 1.0 - 0.3 * k::AFTER_SLIDE * (self.loose * 2.0).min(1.0) } else { 1.0 }) * (1.0 - k::SHIFT_LOOSE * drift);
        let loosen = 1.0 - (1.0 - 1.0 / helped) * input.handbrake; // the handbrake is for sliding: no steering help for the rear then
        let (mut sum_x, mut sum_y) = (0.0, 0.0);

        for sub in 0..SUB {
            let (sy, cy) = (self.pose.yaw.sin(), self.pose.yaw.cos());
            let u = self.vx * sy - self.vz * cy;
            let v = self.vx * cy + self.vz * sy;
            let (mut fx, mut fy, mut mz) = (0.0, 0.0, help * inertia);

            for i in 0..4 {
                let front = i < 2;
                let ox = if front { n.a } else { -n.b };
                let oy = if i & 1 == 1 { half } else { -half };
                let cl = u - self.yaw_rate * oy;
                let ct = v + self.yaw_rate * ox;
                let wl = if front { cl * cs + ct * sn } else { cl };
                // a bent wheel points outward a little: it rubs sideways and tugs the car to its side
                let bad = bust[i];
                let stuck = bad >= JAMMED;
                let toe = if bad > 0.0 && !stuck { (if i & 1 == 1 { 1.0 } else { -1.0 }) * bad * BENT_TOE } else { 0.0 };
                let wt = (if front { -cl * sn + ct * cs } else { ct }) - wl * toe;
                let fz = self.wheel_load[i];
                let vref = wl.abs().max(3.0);
                let mu = (1.0 - 0.16 * worn)
                    * n.grip
                    * agile
                    * (if front { 1.0 } else { n.rear_grip * tail * loosen })
                    * (1.0 - n.load_sensitivity * clamp(fz / nominal - 1.0, -1.0, 1.5))
                    * (if bad >= GONE { 0.5 } else if stuck { 0.6 } else { 1.0 - 0.4 * bad });
                let peak = mu * fz;
                let ap = if front { n.alpha_front } else { n.alpha_rear };
                let kx = 1.0 / (vref * n.slip_peak);
                let ky = 1.0 / (vref * ap);
                let ny = -wt * ky;
                let w = self.wheel_w[i];
                let mut nx = (w * r - wl) * kx;
                let mut gain = (peak * self.curve(nx, ny)) * kx; // N per m/s of slip speed

                // torque on this wheel
                let share = if front { n.front_drive } else { 1.0 - n.front_drive };
                let lat_use = ny.abs().min(1.0);
                let spare = k::MIN_SIDE.max((1.0 - lat_use * lat_use).sqrt());
                let mut drive = if stuck { 0.0 } else { engine_t * share * 0.5 };
                if drive * ratio > 0.0 {
                    let plain = n.traction_straight + (n.traction_slide - n.traction_straight) * slide;
                    let tc = plain - (plain - 0.99).max(0.0) * self.nitro * (1.0 - slide); // nitro is let in only as fast as the tires can take it
                    let lim = peak * r * tc * if tc > 1.1 { 1.0 } else { spare };
                    drive = clamp(drive, -lim, lim);
                }
                let inert = n.wheel_inertia + if share > 0.0 { engine_i * share * 0.5 } else { 0.0 };
                let mut stop = brake_force * (if front { n.brake_front } else { 1.0 - n.brake_front }) * 0.5 * r;
                stop = stop.min(peak * r * k::ABS * spare * if front { 1.0 - BRAKE_TURN * self.hold } else { 1.0 }); // ABS, and it leaves the front tires room to steer
                if bad > 0.0 {
                    stop += if stuck { 1e6 } else { bad * bad * peak * r * 0.35 };
                } // rubs on the arch, or does not turn at all
                if !front {
                    stop += input.handbrake * n.handbrake * mass * k::HANDBRAKE_FORCE * r;
                }

                // Solve wheel speed implicitly so stiff tires can never blow up.
                let den = inert + hh * gain * r * r;
                let mut next = (inert * w + hh * (drive + gain * wl * r)) / den;
                let max_stop = (hh * stop) / den;
                next = if next.abs() <= max_stop { 0.0 } else { next - sign(next) * max_stop };
                self.wheel_w[i] = next;

                nx = (next * r - wl) * kx;
                gain = peak * self.curve(nx, ny);
                // a broken corner drags, but it must never take the steering away
                let broken = stuck || bad >= GONE;
                let f_long = gain
                    * nx
                    * if broken { (0.8 - 0.4 * shaped.abs().min(1.0)) * (0.4 + 0.6 * smooth(self.speed, 2.0, 11.0)) } else { 1.0 };
                let f_lat = if broken { gain.max(peak * self.curve(0.0, ny) * 0.85) * ny } else { gain * ny };
                let x = if front { f_long * cs - f_lat * sn } else { f_long };
                let y = if front { f_long * sn + f_lat * cs } else { f_lat };
                fx += x;
                fy += y;
                mz += ox * y - oy * x * if bad > 0.0 { 1.0 - 0.85 * (shaped.abs() * 1.5).min(1.0) } else { 1.0 };
                if sub == SUB - 1 {
                    self.wheel_slip[i] = (nx * nx + ny * ny).sqrt() * (self.speed / 3.0 + (next * r).abs() / 6.0).min(1.0);
                }
            }

            // differentials
            if input.handbrake < 0.5 {
                self.lock(2, 3, n.diff_lock);
                if n.front_drive > 0.0 {
                    self.lock(0, 1, n.diff_lock * 0.5);
                    let c = n.centre_lock * 0.5;
                    let w = &mut self.wheel_w;
                    let gap = (w[0] + w[1] - w[2] - w[3]) * 0.5;
                    w[0] -= gap * c;
                    w[1] -= gap * c;
                    w[2] += gap * c;
                    w[3] += gap * c;
                }
            }

            let drag = 0.5 * k::AIR_DENSITY * n.drag_area * n.drag * (1.0 + 0.25 * worn + 0.7 * self.torn) * self.speed;
            let roll = k::ROLLING_DRAG * total / self.speed.max(2.0);
            // eased off by itself in a bend, or pushed along by the gas in a held drift: along the way it travels, not the nose
            let along = (mass * (-k::BEND_SLOW * self.over + 9.0 * k::SHIFT_KEEP * drift * self.throttle * (beta.abs() * 2.5).min(1.0))) / self.speed.max(4.0);
            fx += along * u;
            fy += along * v;
            fx -= (drag + roll) * u;
            fy -= (drag * k::SIDE_DRAG + roll) * v;
            let axb = fx / mass;
            let ayb = fy / mass;
            sum_x += axb;
            sum_y += ayb;
            self.vx += (axb * sy + ayb * cy) * hh;
            self.vz += (-axb * cy + ayb * sy) * hh;
            self.yaw_rate += (mz / inertia) * hh;
            self.pose.x += self.vx * hh;
            self.pose.z += self.vz * hh;
            self.pose.yaw += self.yaw_rate * hh;
            self.speed = self.vx.hypot(self.vz);
        }
        self.ax = sum_x / SUB as f64;
        self.ay = sum_y / SUB as f64;

        for i in 0..4 {
            self.pose.spin[i] += self.wheel_w[i] * dt;
            let ox = if i < 2 { n.a } else { -n.b };
            let oy = if i & 1 == 1 { half } else { -half };
            let (sy, cy) = (self.pose.yaw.sin(), self.pose.yaw.cos());
            self.wheel_x[i] = self.pose.x + sy * ox + cy * oy;
            self.wheel_z[i] = self.pose.z - cy * ox + sy * oy;
        }

        if let Some(road) = road {
            // Nose against the wall at low speed: throttle swings the car back down the road.
            if self.pressed > 0.0 {
                self.pressed -= dt;
                if self.speed < 22.0 && self.dazed <= 0.0 && (self.throttle > 0.2 || self.speed > 5.0) && self.gear > 0 {
                    let turn_to = clamp(wrap(road.at(self.pose.s).psi - self.pose.yaw) * 3.0, -2.0, 2.0);
                    self.yaw_rate += (turn_to - self.yaw_rate) * (k::UNSTICK * dt).min(1.0);
                }
            }
            self.barriers(road, inertia);
        }
        self.refresh();
        self.suspension(dt);

        let p = &self.pose;
        if !(p.x + p.z + p.yaw + self.yaw_rate + self.speed + self.rpm + self.sx + self.sy).is_finite() {
            self.faults += 1;
            let s = if self.prev.s.is_finite() { self.prev.s } else { 100.0 };
            self.place(road, s, 0.0, 20.0, 0.0);
        }
    }

    /// Recompute body-frame speeds after anything changes the velocity.
    pub fn refresh(&mut self) {
        let (sy, cy) = (self.pose.yaw.sin(), self.pose.yaw.cos());
        self.u = self.vx * sy - self.vz * cy;
        self.v = self.vx * cy + self.vz * sy;
        self.speed = self.vx.hypot(self.vz);
    }

    /// Tire force curve divided by slip: rises smoothly, peaks at 1, then falls softly to the
    /// "grip while sliding" value. One circle covers braking, power and cornering together.
    fn curve(&self, nx: f64, ny: f64) -> f64 {
        let q = nx * nx + ny * ny;
        let bell = 2.0 / (1.0 + q); // equals 2p/(1+p^2) divided by p
        if q <= 1.0 {
            return bell;
        }
        let tail = self.num.slide_grip;
        tail / q.sqrt() + (1.0 - tail) * bell
    }

    fn lock(&mut self, i: usize, j: usize, amount: f64) {
        if self.bust[i] as f64 >= JAMMED || self.bust[j] as f64 >= JAMMED {
            return; // the shaft to that wheel is broken
        }
        let half = (self.wheel_w[i] - self.wheel_w[j]) * 0.5 * amount;
        self.wheel_w[i] -= half;
        self.wheel_w[j] += half;
    }

    /// An empty bottle has to fill to a fifth and the key be let go before it flows again.
    fn nitrous(&mut self, key: f64, gas: f64, dt: f64) {
        if self.bottle <= 0.0 {
            self.spent = true;
        }
        if key == 0.0 && self.bottle > 0.2 {
            self.spent = false;
        }
        let flows = key > 0.0 && gas > 0.3 && self.gear > 0 && !self.dead && !self.spent;
        self.nitro += (if flows { 1.0 } else { 0.0 } - self.nitro) * (1.0 - (-(if flows { 9.0 } else { 14.0 }) * dt).exp());
        if !flows && self.nitro < 0.01 {
            self.nitro = 0.0;
        }
        let rate = if flows {
            -1.0 / (k::NOS_TIME * self.num.bottle_time)
        } else {
            (1.0 + (k::NOS_DRIFT - 1.0) * self.drift) / (k::NOS_FILL * self.num.bottle_fill)
        };
        self.bottle = clamp(self.bottle + rate * dt, 0.0, 1.0);
    }

    fn engine_torque(&self) -> f64 {
        let n = &self.num;
        if self.limit_cut > 0.0 {
            return 0.0;
        }
        let full = self.torque_shape(self.rpm)
            * self.torque_peak
            * n.power
            * (1.0 + k::NOS_POWER * n.bottle_power * self.nitro)
            * (1.0 - k::HURT_POWER * ((self.hurt - 0.12) / 0.88).min(1.0).max(0.0));
        let spin = self.pose.spin[2];
        if self.hurt > 0.55 && (spin * 0.37).sin() + (spin * 0.113).sin() > 2.6 - self.hurt * 1.6 {
            return 0.0; // coughs
        }
        let drag = k::ENGINE_BRAKE * self.torque_peak * n.power * (self.rpm / n.redline);
        if self.rpm <= n.idle * 1.05 && self.throttle < 0.02 {
            return 0.0;
        }
        full * (1.0 - n.boost_help * (1.0 - self.boost)) * self.throttle - drag * (1.0 - self.throttle)
    }

    /// Two turbos: pressure up from 1,800 rpm, a dip while the second one is let in, then full again.
    fn turbos(&mut self, dt: f64) {
        let r = (self.rpm / self.num.redline) * 8000.0;
        let first = clamp((r - 1400.0) / 1400.0, 0.0, 1.0);
        let dip = 0.2 * (1.0 - (r - 4500.0).abs() / 380.0).max(0.0);
        let want = if self.dead { 0.0 } else { first * (1.0 - dip) * clamp(self.throttle * 1.15 - 0.1, 0.0, 1.0) };
        // builds in about a quarter second, blown off much faster. A shift only loses a little.
        let speed = if want > self.boost { 6.5 } else if self.shifting > 0.0 { 1.5 } else { 14.0 };
        self.boost += (want - self.boost) * (1.0 - (-speed * dt).exp());
    }

    fn drivetrain(&mut self, input: &Controls, slide: f64, dt: f64) {
        let sp = self.num;
        let w = self.wheel_w;
        let n = sp.gears.len() as i32;
        let f = sp.front_drive;
        let driven = ((w[0] + w[1]) * 0.5 * f + (w[2] + w[3]) * 0.5 * (1.0 - f)).abs() * RPM;
        let ground = (self.speed / sp.wheel_radius) * RPM;

        // reverse: hold brake at a standstill
        if self.gear > 0 && self.speed < 0.6 && input.brake > 0.4 && input.throttle < 0.1 {
            self.stopped += dt;
            if self.stopped > 0.25 {
                self.gear = -1;
                self.stopped = 0.0;
                self.throttle = 0.0;
                self.brake = 0.0;
            }
        } else if self.gear < 0 && input.throttle > 0.1 && self.u > -0.8 {
            self.gear = 1;
            self.throttle = 0.0;
            self.brake = 0.0;
        } else {
            self.stopped = 0.0;
        }

        let ratio = if self.gear < 0 { sp.gears[0] } else { sp.gears[self.gear as usize - 1] };
        let wheel_rpm = driven * ratio;
        if self.shifting > 0.0 {
            self.shifting = (self.shifting - dt).max(0.0);
        }
        if self.limit_cut > 0.0 {
            self.limit_cut -= dt;
        }
        if self.gear_hold > 0.0 {
            self.gear_hold -= dt;
        }

        // The engine spins freely when the clutch is open, else follows the wheels.
        let open = input.handbrake > 0.5;
        let slip = if self.gear == 1 || self.gear == -1 || open {
            sp.idle + (sp.launch_rpm - sp.idle) * self.throttle * if open { 1.6 } else { 1.0 }
        } else {
            sp.idle
        };
        let target = if open { slip.max(wheel_rpm.min(sp.redline)) } else { wheel_rpm.max(slip) };
        let follow = if self.shifting > 0.0 { k::REV_SHIFT } else if open { 9.0 } else { k::REV_FOLLOW };
        self.rpm += (target.min(sp.redline * 1.03) - self.rpm) * (1.0 - (-follow * dt).exp());
        self.limiter = (self.limiter - dt * 6.0).max(0.0);
        if self.rpm > sp.redline && self.throttle > 0.2 && self.limit_cut <= 0.0 {
            self.limit_cut = k::LIMITER_CUT;
            self.limiter = 1.0;
        }
        let cut = self.shifting > 0.0 || self.limit_cut > 0.0;
        self.load = if cut { 0.0 } else { self.throttle };
        self.turbos(dt);

        if self.gear > 0 && self.shifting <= 0.0 && self.gear_hold <= 0.0 && !open {
            let ground_rpm = ground * ratio;
            let spinning = wheel_rpm > ground_rpm * 1.22 + 250.0;
            // Hold gears through slides so revs stay up and power stays smooth.
            let up_at = sp.redline * (k::UP_BASE + k::UP_GAS * self.throttle).min(0.99);
            let useful = if self.gear < n { ground * sp.gears[self.gear as usize] } else { 0.0 };
            let can_up = if slide > 0.3 || spinning { wheel_rpm > sp.redline * 0.985 && useful > sp.redline * 0.5 } else { wheel_rpm > up_at };
            if self.gear < n && can_up {
                self.gear += 1;
                self.shifting = sp.shift_time;
                self.gear_hold = k::HOLD_UP;
                self.upshifts += 1;
            } else if self.gear > 1 {
                let lower = ground * sp.gears[self.gear as usize - 2];
                let down_at = sp.redline * if self.throttle > 0.8 { k::KICK_DOWN } else { k::DOWN_BASE + k::DOWN_BRAKE * self.brake };
                if lower < down_at {
                    self.gear -= 1;
                    self.shifting = sp.shift_time * 0.8;
                    self.gear_hold = k::HOLD_DOWN;
                    self.downshifts += 1;
                }
            }
        }
    }

    fn suspension(&mut self, dt: f64) {
        let n = &self.num;
        let soft = n.softness.sqrt();
        let wp = (2.0 * PI * n.pitch_hz) / soft;
        let wr = (2.0 * PI * n.roll_hz) / soft;
        let z = n.damping;
        self.sxv += (wp * wp * (self.ax - self.sx) - 2.0 * z * wp * self.sxv) * dt;
        self.sx += self.sxv * dt;
        self.syv += (wr * wr * (self.ay - self.sy) - 2.0 * z * wr * self.syv) * dt;
        self.sy += self.syv * dt;
        let fast = self.speed / 70.0;
        let squash = -k::SQUASH * (fast * fast).min(1.6) * n.softness;
        self.shv += (wp * wp * (squash - self.sh) - 2.0 * z * wp * self.shv) * dt;
        self.sh += self.shv * dt;
        self.pose.pitch = clamp(self.sx * k::PITCH_LOOK * n.softness, -k::PITCH_MAX, k::PITCH_MAX); // nose up under power
        self.pose.roll = clamp(self.sy * k::ROLL_LOOK * n.softness, -k::ROLL_MAX, k::ROLL_MAX); // leans out of the turn
        self.pose.heave = clamp(self.sh, -0.07, 0.07);
    }

    /// Copy the state of the car's 3D body while a crash plays out.
    #[allow(clippy::too_many_arguments)]
    pub fn from_body(&mut self, x: f64, z: f64, yaw: f64, vx: f64, vz: f64, yaw_rate: f64, road: &dyn Road) {
        self.prev = self.pose;
        self.hit = 0.0;
        self.scrape = 0.0;
        self.wall_dent.strength = 0.0;
        self.pose.x = x;
        self.pose.z = z;
        self.pose.yaw += wrap(yaw - self.pose.yaw);
        self.vx = vx;
        self.vz = vz;
        self.yaw_rate = yaw_rate;
        self.ax = 0.0;
        self.ay = 0.0;
        self.refresh();
        self.beta = if self.u > 3.0 { self.v.atan2(self.u) } else { 0.0 };
        let pos = road.project(x, z, self.pose.s);
        self.pose.s = pos.s;
        self.pose.d = pos.d;
        self.pose.steer *= 0.97;
        self.pose.pitch = 0.0;
        self.pose.roll = 0.0;
        self.pose.heave = 0.0;
        (self.sx, self.sxv, self.sy, self.syv) = (0.0, 0.0, 0.0, 0.0);
        (self.throttle, self.load, self.steer_input, self.boost) = (0.0, 0.0, 0.0, 0.0);
        self.rpm += (if self.dead { 0.0 } else { self.num.idle } - self.rpm) * 0.02;
        for i in 0..4 {
            self.wheel_w[i] = self.u / self.num.wheel_radius;
            self.pose.spin[i] += self.wheel_w[i] * STEP;
        }
        self.wheel_slip = [(self.v.abs() * 0.4).min(3.0); 4];
    }

    pub fn repair(&mut self) {
        self.bust = [0.0; 4];
        self.torn = 0.0;
        self.hurt = 0.0;
        self.pull = 0.0;
        self.dead = false;
    }

    /// Push the car with a hit at a world point.
    pub fn impulse(&mut self, px: f64, pz: f64, jx: f64, jz: f64, turn: f64) {
        let n = &self.num;
        self.vx += jx / n.mass;
        self.vz += jz / n.mass;
        let rx = px - self.pose.x;
        let rz = pz - self.pose.z;
        self.yaw_rate += ((rx * jz - rz * jx) / (n.mass * n.yaw_radius * n.yaw_radius)) * turn;
        self.yaw_rate = clamp(self.yaw_rate, -7.0, 7.0);
    }

    fn barriers(&mut self, road: &dyn Road, inertia: f64) {
        let mass = self.num.mass;
        let pos = road.project(self.pose.x, self.pose.z, self.pose.s + self.speed * STEP * 0.9);
        self.pose.s = pos.s;
        self.pose.d = pos.d;
        let town = road.in_town();
        let mut half = 0.0;
        let mut pt = road.at(self.pose.s);
        if town {
            // metres to the wall, whichever way it lies
            let w = road.wall(self.pose.s, self.pose.d);
            if w.gap > 2.6 {
                return;
            }
            pt.psi = w.nz.atan2(w.nx); // along the wall, with the wall on the right
            pt.k = 0.0;
        } else {
            half = road.edge(self.pose.s, if self.pose.d < 0.0 { -1.0 } else { 1.0 });
            if self.pose.d.abs() < half - 2.6 {
                return;
            }
        }
        let (mut nx, mut nz) = (pt.psi.cos(), pt.psi.sin());
        let (sy, cy) = (self.pose.yaw.sin(), self.pose.yaw.cos());
        let (mut deepest, mut px, mut pz) = (0.0, 0.0, 0.0);
        let side = if town { 1.0 } else { sign(self.pose.d) };
        for i in 0..4 {
            let lx = if i < 2 { HALF_LENGTH } else { -HALF_LENGTH };
            let ly = if i & 1 == 1 { HALF_BODY } else { -HALF_BODY };
            let ox = sy * lx + cy * ly;
            let oz = -cy * lx + sy * ly;
            let along = ox * nz - oz * nx; // distance along the road from the car centre
            let over;
            if town {
                let q = road.project(self.pose.x + ox, self.pose.z + oz, self.pose.s);
                let w = road.wall(q.s, q.d);
                over = -w.gap;
                if over > deepest {
                    nx = w.nx;
                    nz = w.nz;
                }
            } else {
                over = (self.pose.d + ox * nx + oz * nz + 0.5 * pt.k * along * along * -1.0) * side - half;
            }
            if over > deepest {
                deepest = over;
                px = self.pose.x + ox;
                pz = self.pose.z + oz;
            }
        }
        if deepest <= 0.0 {
            return;
        }
        // move out, then bounce the touching corner
        self.pose.x -= nx * side * deepest;
        self.pose.z -= nz * side * deepest;
        if town {
            pt.psi = nz.atan2(nx);
            let q = road.project(self.pose.x, self.pose.z, self.pose.s);
            self.pose.s = q.s;
            self.pose.d = q.d;
        } else {
            self.pose.d -= side * deepest;
        }
        let rx = px - self.pose.x;
        let rz = pz - self.pose.z;
        let cvx = self.vx - self.yaw_rate * rz;
        let cvz = self.vz + self.yaw_rate * rx;
        let into = (cvx * nx + cvz * nz) * side;
        self.scrape = clamp(self.speed / 40.0, 0.15, 1.0);
        // Rubbing along costs speed, and the wall turns the nose back down the road.
        let rub = (1.0 - (k::WALL_RUB * STEP) / self.speed.max(5.0)).max(0.0);
        self.vx *= rub;
        self.vz *= rub;
        let mut off = wrap(pt.psi - self.pose.yaw);
        if town {
            if off.abs() > PI / 2.0 {
                off = wrap(off + PI);
            }
            if off.abs() > 1.1 {
                off = 0.0;
            }
        } // either way along it; head-on it does not turn you
        if self.dazed <= 0.0 {
            self.yaw_rate += clamp(off * k::WALL_STEER - self.yaw_rate * k::WALL_CALM, -5.0, 5.0) * STEP * k::WALL_PULL;
        }
        self.pressed = 0.2;
        if into <= 0.0 {
            return;
        }
        if self.can_crash && into > k::WALL_HARD + k::WALL_EASY * self.forgive {
            self.wants_crash = true;
            self.register_hit(into, side);
            return;
        }
        let arm = rx * nz - rz * nx;
        let e = if into > 3.0 { k::WALL_SPRING } else { k::WALL_SPRING_SOFT };
        let hard = smooth(into, 7.0, 15.0);
        let turn = (k::WALL_TURN + k::WALL_TURN_HARD * hard) * (1.0 - 0.5 * self.forgive);
        let j = ((1.0 + e) * into) / (1.0 / mass + (arm * arm * turn) / inertia);
        let (tx, tz) = (pt.psi.sin(), -pt.psi.cos());
        let slip = cvx * tx + cvz * tz;
        let jt = -sign(slip) * (k::WALL_SCRAPE * j).min(slip.abs() * mass * 0.4);
        self.impulse(px, pz, -nx * side * j + tx * jt, -nz * side * j + tz * jt, turn);
        self.register_hit(into, side);
        if into > 1.5 {
            self.wall_dent = WallDent { x: px, z: pz, nx: -nx * side, nz: -nz * side, strength: into };
        }
        self.wall_hits += 1;
    }

    pub fn register_hit(&mut self, closing: f64, side: f64) {
        if closing > 0.8 {
            self.steady = k::HIT_HELP_TIME;
        }
        if closing > 1.2 && closing > self.hit {
            self.hit = closing;
            self.hit_side = side;
        }
        if closing > 9.0 && !self.can_crash {
            self.dazed = self.dazed.max((closing * 0.09).min(1.6));
        }
    }
}
