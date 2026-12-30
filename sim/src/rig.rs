//! The old third-person and hood cameras of the browser game, kept as an option.
use crate::car::{Car, HALF_LENGTH, Pose};
use crate::numbers::k;
use crate::road::Road;
use std::f64::consts::PI;

const DISTANCE: f64 = 5.5;
const HEIGHT: f64 = 2.45;
const FOV: f64 = 58.0;
const SPEED_FOV: f64 = 24.0;
const MOTION: f64 = 1.0;
const SWING: f64 = 0.55;
const SHAKE: f64 = 0.5;
/// highest the camera goes, metres above the road
const TOP: f64 = 7.0;

fn smooth(v: f64, a: f64, b: f64) -> f64 {
    let t = ((v - a) / (b - a).max(1e-6)).clamp(0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}
fn wrap(a: f64) -> f64 {
    a.sin().atan2(a.cos())
}

/// Spring solved exactly for any frame time, so it behaves the same at 60 and 120 fps.
#[derive(Default)]
struct Spring {
    x: f64,
    v: f64,
}
impl Spring {
    fn step(&mut self, hz: f64, damping: f64, target: f64, dt: f64) -> f64 {
        let w = hz.max(0.05) * PI * 2.0;
        let z = damping.min(0.995);
        let e = (-z * w * dt).exp();
        let wd = w * (1.0 - z * z).sqrt();
        let (s, c) = (wd * dt).sin_cos();
        let x0 = self.x - target;
        let b = (self.v + z * w * x0) / wd;
        self.x = target + e * (x0 * c + b * s);
        self.v = e * (self.v * c - ((w * w * x0 + z * w * self.v) / wd) * s);
        self.x
    }
}

/// Where the camera is and how it looks: metres, radians (turn first, then tilt, then lean) and upright field of view in degrees.
#[derive(Clone, Copy, Default)]
pub struct View {
    pub x: f64,
    pub y: f64,
    pub z: f64,
    pub tilt: f64,
    pub turn: f64,
    pub lean: f64,
    pub fov: f64,
}

#[derive(Default)]
pub struct Rig {
    pub hood: bool,
    /// looking back for as long as this is on
    pub behind: bool,
    yaw: f64,
    fov: f64,
    push: Spring,
    lean: Spring,
    nudge_x: Spring,
    nudge_r: Spring,
    kick: Spring,
    time: f64,
    started: bool,
    jolt: f64,
    path: f64,
    high: f64,
    /// metres of the nearest tunnel: there the camera stays under the roof
    pub tunnel: [f64; 2],
    /// looking around: turned sideways and up or down from the usual place, and seconds until it glides back
    turn_x: f64,
    turn_y: f64,
    held: f64,
    ease: f64,
    /// swiped but not turned yet, so uneven swipes do not show; and how long the swipe has only been slowing down
    due_x: f64,
    due_y: f64,
    rolling: f64,
    size: f64,
    peak: f64,
    swiped: f64,
}

impl Rig {
    pub fn snap(&mut self) {
        self.started = false;
        self.jolt = 0.0;
        (self.turn_x, self.turn_y, self.due_x, self.due_y, self.held, self.rolling) = (0.0, 0.0, 0.0, 0.0, 0.0, 0.0);
    }

    fn roof(&self, s: f64) -> f64 {
        let [a, b] = self.tunnel;
        if s > a - 12.0 && s < b + 12.0 { 4.1 + 2.9 * ((a - s).max(s - b) / 12.0).clamp(0.0, 1.0) } else { TOP }
    }

    /// two fingers on the trackpad, in pixels; `ms` is when
    pub fn look(&mut self, dx: f64, dy: f64, ms: f64) {
        // A Mac keeps sending a swipe for a second or more after the fingers left, each step smaller than the last.
        // Fingers are never that even: many steps in a row without a bigger one means nobody is touching any more.
        let size = dx.hypot(dy);
        let paused = ms - self.swiped > 250.0 && size > 2.0; // the very end of a roll-on comes in single dots with gaps
        self.swiped = ms;
        if paused || size > self.size * 1.04 + 0.6 { self.rolling = 0.0; self.peak = size; } else { self.rolling += 1.0; }
        self.size = size;
        let alone = self.rolling > 7.0 && (size < self.peak * 0.8 || size < 2.0);
        let part = if alone { 0.72f64.powf(self.rolling - 7.0) } else { 1.0 }; // fades out instead of stopping dead
        if !alone { self.held = 0.2; self.ease = 0.0; }
        self.due_x -= dx * 0.0042 * k::LOOK_SPEED * part;
        self.due_y -= dy * 0.0028 * k::LOOK_SPEED * part;
    }

    /// a car just went by close: a small push away from it
    pub fn nudge(&mut self, side: f64, amount: f64) {
        self.nudge_x.v -= side * amount * k::CAM_NUDGE;
        self.nudge_r.v += side * amount * k::CAM_NUDGE_TILT;
    }

    pub fn hit(&mut self, amount: f64, side: f64) {
        self.kick.v += amount * k::CAM_HIT;
        self.jolt = self.jolt.max(amount).min(1.6);
        self.nudge_x.v -= side * amount * k::CAM_HIT_SIDE;
        self.nudge_r.v += side * amount * k::CAM_HIT_TILT;
    }

    pub fn update(&mut self, pose: &Pose, car: &Car, road: Option<&dyn Road>, dt: f64, crashed: bool, lift: f64) -> View {
        self.time += dt;
        let speed = car.speed;
        let fast = smooth(speed, 8.0, 92.0);
        let travel = if car.u > 3.0 { car.beta * smooth(speed, 4.0, 12.0) } else { 0.0 };
        // Look between where the car points and where it is going.
        // In a crash the car may be spinning: keep watching along its path instead.
        if crashed && speed > 3.0 { self.path = car.vx.atan2(-car.vz); } else if !crashed { self.path = pose.yaw; }
        let want_yaw = if crashed { self.path } else { pose.yaw + travel.clamp(-k::CAM_SWING_MAX, k::CAM_SWING_MAX) * SWING };
        self.high += (if crashed { k::CRASH_UP + lift.max(0.0) * k::CRASH_UP_AIR } else { 0.0 } - self.high) * (1.0 - (-3.0 * dt).exp());
        if !self.started {
            self.yaw = want_yaw;
            self.push = Spring::default();
            self.lean.x = 0.0;
        }
        self.yaw += wrap(want_yaw - self.yaw) * (1.0 - (-(if crashed { k::CAM_TURN_CRASH } else { k::CAM_TURN + k::CAM_TURN_FAST * fast }) * dt).exp());

        let push = self.push.step(k::CAM_PUSH_HZ, k::CAM_PUSH_DAMP, car.ax.clamp(-14.0, 11.0) * k::CAM_PUSH * MOTION, dt);
        let lean = self.lean.step(k::CAM_LEAN_HZ, k::CAM_LEAN_DAMP, car.ay.clamp(-15.0, 15.0), dt);
        let nx = self.nudge_x.step(k::CAM_NUDGE_HZ, k::CAM_NUDGE_DAMP, 0.0, dt).clamp(-k::CAM_NUDGE_MAX, k::CAM_NUDGE_MAX);
        let nr = self.nudge_r.step(k::CAM_NUDGE_HZ * 1.2, k::CAM_NUDGE_DAMP * 0.9, 0.0, dt).clamp(-0.07, 0.07);
        let kick = self.kick.step(k::CAM_HIT_HZ, k::CAM_HIT_DAMP, 0.0, dt).clamp(-0.4, 0.4);

        let want_fov = FOV + SPEED_FOV * fast.powf(0.9) + push * k::CAM_FOV_PUSH + car.nitro * k::NOS_VIEW;
        self.fov = if self.started { self.fov + (want_fov - self.fov) * (1.0 - (-k::CAM_FOV_SPEED * dt).exp()) } else { want_fov };
        self.started = true;

        // Very small, smooth buzz that only shows up at speed.
        let buzz = SHAKE * smooth(speed, k::SHAKE_FROM, k::SHAKE_FULL);
        let t = self.time;
        self.jolt *= (-7.0 * dt).exp();
        let jolt = self.jolt * k::CAM_HIT_TILT;
        let sx = buzz * k::SHAKE_SIDE * ((t * 41.0).sin() + 0.6 * (t * 67.3 + 1.0).sin()) + jolt * 0.011 * (t * 83.0 + 2.0 * (t * 31.0).sin()).sin();
        let sy = buzz * k::SHAKE_UP * ((t * 47.7 + 2.0).sin() + 0.6 * (t * 73.1).sin()) + jolt * 0.016 * (t * 97.0 + 2.0 * (t * 37.0).sin()).sin();

        self.held -= dt;
        let take = 1.0 - (-32.0 * dt).exp();
        let (move_x, move_y) = (self.due_x * take, self.due_y * take);
        self.due_x -= move_x;
        self.due_y -= move_y;
        self.turn_x = wrap(self.turn_x + move_x);
        self.turn_y += move_y;
        if self.held <= 0.0 && (self.turn_x != 0.0 || self.turn_y != 0.0) {
            self.ease = (self.ease + dt * 3.0).min(1.0);
            let q = (-k::LOOK_BACK * self.ease * dt).exp();
            self.turn_x *= q;
            self.turn_y *= q;
            if self.turn_x.abs() + self.turn_y.abs() < 0.0005 { (self.turn_x, self.turn_y) = (0.0, 0.0); }
        }

        let hood = self.hood && !crashed;
        if hood { self.turn_x = self.turn_x.clamp(-1.7, 1.7); self.turn_y = self.turn_y.clamp(-0.45, 0.45); } // a head turns, it does not circle the car
        let back = if self.behind { PI } else { 0.0 };
        let yaw = back + self.turn_x + if hood { pose.yaw + if self.behind { 0.0 } else { pose.steer * 0.06 } } else { self.yaw };
        let (sn, cs) = yaw.sin_cos();
        if hood {
            let f = if self.behind { HALF_LENGTH + 0.05 } else { k::HOOD_X - push * 0.05 };
            let side = nx * 0.18;
            let much = if self.behind { -1.0 } else { 1.0 };
            return View {
                x: pose.x + sn * f + cs * side,
                y: k::HOOD_Y + pose.heave + pose.pitch * 0.42 + kick * 0.12,
                z: pose.z - cs * f + sn * side,
                tilt: -k::HOOD_DOWN - self.turn_y + pose.pitch * 0.55 * much + sy,
                turn: -yaw + sx,
                lean: pose.roll * 0.45 * much + nr * 0.6,
                fov: self.fov,
            };
        }
        let dist = DISTANCE + push + fast * k::CAM_SPEED_BACK + self.high * k::CRASH_BACK;
        let height = HEIGHT + self.high * 0.8 - push * 0.13 + kick * 0.35;
        let side = nx - lean * k::CAM_LEAN;
        // looked at from higher or lower: swing around the car at the same distance
        let base = (height - 0.8).atan2(dist);
        let far = (height - 0.8).hypot(dist);
        let most = (((self.roof(pose.s) - 0.8) / far).clamp(0.0, 1.0).asin().min(1.1) - base).max(0.0);
        self.turn_y = self.turn_y.min(most).max((0.02 - base).min(0.0)); // from bumper height to almost straight above
        let up = base + self.turn_y;
        let turned = self.turn_y != 0.0;
        let away = if turned { up.cos() * far } else { dist };
        let down = (HEIGHT - k::CAM_LOOK_AT).atan2(DISTANCE + k::CAM_LOOK_FAR);
        let mut v = View {
            x: pose.x - sn * away + cs * side,
            y: if turned { 0.8 + up.sin() * far } else { height },
            z: pose.z + cs * away + sn * side,
            tilt: -down - if turned { up - base } else { 0.0 } + push * 0.02 + sy,
            turn: -yaw + sx,
            lean: -lean * k::CAM_TILT + nr,
            fov: self.fov,
        };
        if let Some(road) = road {
            self.inside(&mut v, pose, road);
        }
        v
    }

    /// Between the walls, also in bends. Squeezed against one it climbs instead of sliding into the car.
    fn inside(&self, v: &mut View, pose: &Pose, road: &dyn Road) {
        let (bx, bz) = (pose.x - v.x, pose.z - v.z);
        let was = bx.hypot(bz);
        let spot = road.project(v.x, v.z, pose.s - was * self.turn_x.cos() * if self.behind { -1.0 } else { 1.0 });
        let side = if spot.d < 0.0 { -1.0 } else { 1.0 };
        let most = (road.edge(spot.s, side) - 0.35).max(0.5);
        let over = spot.d.clamp(-most, most) - spot.d;
        if over == 0.0 {
            return;
        }
        let at = road.at(spot.s);
        v.x += at.psi.cos() * over;
        v.z += at.psi.sin() * over;
        let (nx, nz) = (pose.x - v.x, pose.z - v.z);
        let now = nx.hypot(nz);
        let up = v.y - 0.8;
        if now >= was {
            return;
        }
        let far = was.hypot(up);
        let near = far.min((far * (0.5 + 0.5 * now / was)).max(3.6));
        let high = up.max((self.roof(pose.s) - 0.8).min((near * near - now * now).max(0.0).sqrt()));
        v.y = 0.8 + high;
        v.tilt -= high.atan2(now.max(0.4)) - up.atan2(was);
        v.turn -= wrap(nx.atan2(-nz) - bx.atan2(-bz)) * smooth(now, 0.8, 4.5);
    }
}
