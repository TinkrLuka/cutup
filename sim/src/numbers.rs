// Written by tools/numbers.mjs from the browser game. Do not edit by hand.

/// Shared numbers of the driving.
pub mod k {
    pub const GRAVITY: f64 = 9.81_f64;
    pub const TIME_SPEED: f64 = 1.0_f64;
    pub const AIR_DENSITY: f64 = 1.2_f64;
    pub const CURVES: f64 = 1.0_f64;
    pub const ROLLING_DRAG: f64 = 0.012_f64;
    pub const SIDE_DRAG: f64 = 1.6_f64;
    pub const GAS_ON: f64 = 9.0_f64;
    pub const GAS_OFF: f64 = 14.0_f64;
    pub const BRAKE_ON: f64 = 10.0_f64;
    pub const BRAKE_OFF: f64 = 16.0_f64;
    pub const BRAKE_FORCE: f64 = 1.25_f64;
    pub const ABS: f64 = 0.96_f64;
    pub const HANDBRAKE_FORCE: f64 = 5.0_f64;
    pub const ENGINE_BRAKE: f64 = 0.1_f64;
    pub const DRIVE_LOSS: f64 = 0.9_f64;
    pub const HURT_POWER: f64 = 0.8_f64;
    pub const UP_BASE: f64 = 0.62_f64;
    pub const UP_GAS: f64 = 0.345_f64;
    pub const DOWN_BASE: f64 = 0.42_f64;
    pub const DOWN_BRAKE: f64 = 0.2_f64;
    pub const KICK_DOWN: f64 = 0.8_f64;
    pub const HOLD_UP: f64 = 0.35_f64;
    pub const HOLD_DOWN: f64 = 0.22_f64;
    pub const LIMITER_CUT: f64 = 0.045_f64;
    pub const REV_FOLLOW: f64 = 55.0_f64;
    pub const REV_SHIFT: f64 = 24.0_f64;
    pub const KEY_RATE: f64 = 7.0_f64;
    pub const KEY_RATE_FAST: f64 = 1.9_f64;
    pub const BACK_RATE: f64 = 10.5_f64;
    pub const BACK_RATE_FAST: f64 = 0.6_f64;
    pub const STICK_RATE: f64 = 14.0_f64;
    pub const SMALL_STEER: f64 = 0.55_f64;
    pub const FAST_FROM: f64 = 12.0_f64;
    pub const FAST_TO: f64 = 70.0_f64;
    pub const FAST_GRIP: f64 = 0.08_f64;
    pub const LOCK_USE: f64 = 1.06_f64;
    pub const LOCK_USE_FAST: f64 = 0.04_f64;
    pub const WHEEL_TURN: f64 = 9.0_f64;
    pub const CATCH_LOCK: f64 = 0.32_f64;
    pub const PUSH_LOCK: f64 = 0.1_f64;
    pub const BENT_PULL: f64 = 0.14_f64;
    pub const ALIGN_GAIN: f64 = 2.1_f64;
    pub const ALIGN_MAX: f64 = 4.2_f64;
    pub const ALIGN_FROM: f64 = 14.0_f64;
    pub const ALIGN_FULL: f64 = 30.0_f64;
    pub const RELEASE_TIME: f64 = 0.12_f64;
    pub const YAW_GAIN: f64 = 6.5_f64;
    pub const YAW_MAX: f64 = 3.2_f64;
    pub const FAST_STEADY: f64 = 1.1_f64;
    pub const FAST_STEADY_FROM: f64 = 34.0_f64;
    pub const FAST_STEADY_TO: f64 = 62.0_f64;
    pub const HELP_FROM: f64 = 4.0_f64;
    pub const HELP_FULL: f64 = 12.0_f64;
    pub const BRAKE_LOOSENS: f64 = 0.85_f64;
    pub const AERO_FRONT: f64 = 0.45_f64;
    pub const SQUASH: f64 = 0.018_f64;
    pub const PITCH_LOOK: f64 = 0.0036_f64;
    pub const ROLL_LOOK: f64 = 0.0052_f64;
    pub const PITCH_MAX: f64 = 0.09_f64;
    pub const ROLL_MAX: f64 = 0.14_f64;
    pub const BEND_GRIP: f64 = 0.45_f64;
    pub const BEND_BITE: f64 = 0.12_f64;
    pub const BEND_SLOW: f64 = 12.0_f64;
    pub const BEND_EDGE: f64 = 0.7_f64;
    pub const NOS_POWER: f64 = 0.7_f64;
    pub const NOS_TIME: f64 = 5.0_f64;
    pub const NOS_FILL: f64 = 25.0_f64;
    pub const NOS_DRIFT: f64 = 3.0_f64;
    pub const NOS_VIEW: f64 = 9.0_f64;
    pub const SHIFT_ANGLE: f64 = 0.55_f64;
    pub const SHIFT_OFF: f64 = 0.55_f64;
    pub const SHIFT_LOOSE: f64 = 0.3_f64;
    pub const SHIFT_HELP: f64 = 1.5_f64;
    pub const SHIFT_KEEP: f64 = 0.42_f64;
    pub const SHIFT_FROM: f64 = 9.0_f64;
    pub const SHIFT_BACK: f64 = 0.9_f64;
    pub const SLIDE_FROM: f64 = 0.1_f64;
    pub const SLIDE_FULL: f64 = 0.3_f64;
    pub const DRIFT_IDLE: f64 = 0.35_f64;
    pub const DRIFT_GAIN: f64 = 6.5_f64;
    pub const DRIFT_DAMP: f64 = 3.4_f64;
    pub const DRIFT_MAX: f64 = 3.4_f64;
    pub const DRIFT_BRAKE: f64 = 0.6_f64;
    pub const MIN_SIDE: f64 = 0.35_f64;
    pub const AFTER_SLIDE: f64 = 0.5_f64;
    pub const AFTER_TIME: f64 = 1.1_f64;
    pub const LOSE_CONTROL: f64 = 0.12_f64;
    pub const PANIC_SPIN: f64 = 4.0_f64;
    pub const PANIC_FROM: f64 = 18.0_f64;
    pub const FISHTAIL: f64 = 0.09_f64;
    pub const FISHTAIL_SPEED: f64 = 7.0_f64;
    pub const FLIP_AT: f64 = 19.0_f64;
    pub const FLIP_AT_NPC: f64 = 11.0_f64;
    pub const FLIP_ROLL: f64 = 0.85_f64;
    pub const FLIP_ROLL_MAX: f64 = 13.0_f64;
    pub const FLIP_LIFT: f64 = 0.3_f64;
    pub const FLIP_LIFT_MAX: f64 = 6.0_f64;
    pub const FLIP_SIDE: f64 = 0.3_f64;
    pub const FLIP_NOSE: f64 = 0.1_f64;
    pub const FLIP_TRUCK: f64 = 0.35_f64;
    pub const FLIP_LOOSE: f64 = 3.0_f64;
    pub const TRIP_FROM: f64 = 13.0_f64;
    pub const TRIP_GRIP: f64 = 1.1_f64;
    pub const TRIP_ROLL: f64 = 2.2_f64;
    pub const ROLL_KEEP: f64 = 0.9_f64;
    pub const ROOF_GRIP: f64 = 0.62_f64;
    pub const SELF_RIGHT: f64 = 0.0_f64;
    pub const SELF_RIGHT_WAIT: f64 = 1.0_f64;
    pub const SELF_RIGHT_HOP: f64 = 4.4_f64;
    pub const HARD_HIT: f64 = 7.5_f64;
    pub const TWIST: f64 = 0.35_f64;
    pub const ROLL: f64 = 0.4_f64;
    pub const CAR_BOUNCE: f64 = 0.04_f64;
    pub const CAR_GRIP: f64 = 0.3_f64;
    pub const WALL_BOUNCE: f64 = 0.04_f64;
    pub const WALL_GRIP: f64 = 0.3_f64;
    pub const GROUND_BOUNCE: f64 = 0.12_f64;
    pub const CRASH_DRAG: f64 = 0.02_f64;
    pub const SPIN_DRAG: f64 = 0.12_f64;
    pub const STIFF: f64 = 30.0_f64;
    pub const MIDDLE: f64 = 0.4_f64;
    pub const MIDDLE_TRUCK: f64 = 0.36_f64;
    pub const CRASH_TIRE: f64 = 1.02_f64;
    pub const CRASH_REAR: f64 = 0.92_f64;
    pub const CRASH_TRAVEL: f64 = 0.1_f64;
    pub const CRASH_DAMP: f64 = 0.7_f64;
    pub const SPRING_MAX: f64 = 5.0_f64;
    pub const CASTER: f64 = 0.6_f64;
    pub const JAM_FRONT: f64 = 0.6_f64;
    pub const JAM_REAR: f64 = 0.22_f64;
    pub const FREE_ROLL: f64 = 0.02_f64;
    pub const START_BRAKE: f64 = 0.3_f64;
    pub const HIT_BRAKE: f64 = 0.05_f64;
    pub const FOLD_AT: f64 = 8.0_f64;
    pub const FOLD_SHARP: f64 = 12.0_f64;
    pub const WALL_TWIST_MAX: f64 = 5.0_f64;
    pub const EASY_HIT: f64 = 17.0_f64;
    pub const EASY_HIT_TRUCK: f64 = 7.0_f64;
    pub const HEAVY: f64 = 1.2_f64;
    pub const HEAVY_TRUCK: f64 = 0.4_f64;
    pub const BUMP_BOUNCE: f64 = 0.18_f64;
    pub const BUMP_TURN: f64 = 0.3_f64;
    pub const BUMP_EASE: f64 = 0.6_f64;
    pub const BUMP_GRIP: f64 = 0.2_f64;
    pub const WAKE_AT: f64 = 4.5_f64;
    pub const SHOVE: f64 = 0.22_f64;
    pub const SHOVE_HARD: f64 = 0.16_f64;
    pub const HIT_ALIGN: f64 = 7.0_f64;
    pub const HIT_CALM: f64 = 5.0_f64;
    pub const HIT_HELP_MAX: f64 = 7.0_f64;
    pub const HIT_HELP_TIME: f64 = 1.3_f64;
    pub const CRASH_ALIGN: f64 = 7.0_f64;
    pub const CRASH_CALM: f64 = 5.0_f64;
    pub const CRASH_HELP_MAX: f64 = 12.0_f64;
    pub const LEVEL: f64 = 16.0_f64;
    pub const LEVEL_CALM: f64 = 5.0_f64;
    pub const LEVEL_MAX: f64 = 14.0_f64;
    pub const OTHERS_HELP: f64 = 0.5_f64;
    pub const WALL_HARD: f64 = 10.0_f64;
    pub const WALL_EASY: f64 = 6.0_f64;
    pub const WALL_RUB: f64 = 5.0_f64;
    pub const WALL_STEER: f64 = 4.0_f64;
    pub const WALL_CALM: f64 = 2.5_f64;
    pub const WALL_PULL: f64 = 2.5_f64;
    pub const WALL_SPRING: f64 = 0.22_f64;
    pub const WALL_SPRING_SOFT: f64 = 0.05_f64;
    pub const WALL_TURN: f64 = 0.3_f64;
    pub const WALL_TURN_HARD: f64 = 0.25_f64;
    pub const WALL_SCRAPE: f64 = 0.28_f64;
    pub const UNSTICK: f64 = 14.0_f64;
    pub const SOFT_HITS: f64 = 0.62_f64;
    pub const SOFT_FROM: f64 = 6.0_f64;
    pub const SOFT_FULL: f64 = 27.0_f64;
    pub const LIFE_YOU: f64 = 21.0_f64;
    pub const LIFE_NPC: f64 = 15.0_f64;
    pub const LIFE_EASE: f64 = 0.3_f64;
    pub const HURT_CURVE: f64 = 1.7_f64;
    pub const JOLT_FADE: f64 = 0.955_f64;
    pub const BENT_WHEEL: f64 = 0.05_f64;
    pub const BACK_AGE: f64 = 0.45_f64;
    pub const BACK_EASE: f64 = 0.2_f64;
    pub const BACK_CALM: f64 = 0.3_f64;
    pub const BACK_CALM_EASE: f64 = 0.15_f64;
    pub const BACK_SLIDE: f64 = 0.6_f64;
    pub const BACK_SPIN: f64 = 1.2_f64;
    pub const ROOF_DEAD: f64 = 1.2_f64;
    pub const LIMP_AT: f64 = 0.3_f64;
    pub const AHEAD: f64 = 600.0_f64;
    pub const BEHIND: f64 = 110.0_f64;
    pub const SLOT: f64 = 2.4_f64;
    pub const NOSE: f64 = 7.0_f64;
    pub const ALONGSIDE: f64 = 8.0_f64;
    pub const WANDER_NEAR: f64 = 0.15_f64;
    pub const CROWD: f64 = 0.55_f64;
    pub const ROW_GAP: f64 = 20.0_f64;
    pub const DENSE_SLOW: f64 = 0.17_f64;
    pub const LANE_SLOW: f64 = 0.9_f64;
    pub const VANS: f64 = 0.14_f64;
    pub const PACE_ALL: f64 = 1.0_f64;
    pub const COMFORT: f64 = 1.6_f64;
    pub const COMFORT_BRAKE: f64 = 3.2_f64;
    pub const HARDEST_BRAKE: f64 = 8.5_f64;
    pub const LOOK_WRECK: f64 = 0.8_f64;
    pub const ABORT: f64 = 0.07_f64;
    pub const PLAYER_ROOM: f64 = 14.0_f64;
    pub const PLAYER_TIME: f64 = 2.2_f64;
    pub const TRUCK_MASS: f64 = 9000.0_f64;
    pub const BOX_MASS: f64 = 4600.0_f64;
    pub const CAR_MASS: f64 = 700.0_f64;
    pub const CAR_MASS_LONG: f64 = 380.0_f64;
    pub const LIMP_SPEED: f64 = 7.0_f64;
    pub const SCARE_TIME: f64 = 1.1_f64;
    pub const SCARE_BRAKE: f64 = 4.5_f64;
    pub const NERVOUS_DODGE: f64 = 0.55_f64;
    pub const NERVOUS_HONK: f64 = 0.35_f64;
    pub const COMMUTER_DODGE: f64 = 0.25_f64;
    pub const COMMUTER_HONK: f64 = 0.5_f64;
    pub const DISTRACTED_DODGE: f64 = 0.7_f64;
    pub const TRUCK_HONK: f64 = 0.7_f64;
    pub const CHASE_TIME: f64 = 9.0_f64;
    pub const CHASE_FASTER: f64 = 1.5_f64;
    pub const CHASE_MAX: f64 = 50.0_f64;
    pub const DODGE_FADE: f64 = 0.9_f64;
    pub const CROWD_TIME: f64 = 1.2_f64;
    pub const CROWD_GAP: f64 = 13.0_f64;
    pub const RANDOM_BRAKE: f64 = 0.035_f64;
    pub const HONK_WAIT: f64 = 5.0_f64;
    pub const RAGE_MANY: f64 = 0.35_f64;
    pub const RAGE_SIGNS: f64 = 0.4_f64;
    pub const KAMIKAZE: f64 = 1.0_f64;
    pub const KAMIKAZE_RUN: f64 = 62.0_f64;
    pub const KAMIKAZE_PULL: f64 = 11.0_f64;
    pub const RAGE_ANGER: f64 = 0.5_f64;
    pub const RAGE_TIME: f64 = 80.0_f64;
    pub const RAGE_TOP: f64 = 70.0_f64;
    pub const RAGE_FAR: f64 = 240.0_f64;
    pub const RAGE_WEAK: f64 = 1.0_f64;
    pub const RAGE_GLOW: f64 = 1.0_f64;
    pub const RAGE_PSYCHO: f64 = 0.3_f64;
    pub const DUMB_MANY: f64 = 0.14_f64;
    pub const DUMBNESS: f64 = 0.5_f64;
    pub const DUMB_WARN: f64 = 1.3_f64;
    pub const SIREN_FROM: f64 = 150.0_f64;
    pub const SIREN_CONFUSED: f64 = 0.14_f64;
    pub const NEAR_GAP: f64 = 1.15_f64;
    pub const NEAR_SPEED: f64 = 9.0_f64;
    pub const CAM_SWING_MAX: f64 = 1.2_f64;
    pub const CAM_TURN: f64 = 6.5_f64;
    pub const CAM_TURN_FAST: f64 = 5.0_f64;
    pub const CAM_TURN_CRASH: f64 = 2.2_f64;
    pub const CAM_PUSH: f64 = 0.062_f64;
    pub const CAM_PUSH_HZ: f64 = 1.15_f64;
    pub const CAM_PUSH_DAMP: f64 = 0.72_f64;
    pub const CAM_LEAN: f64 = 0.012_f64;
    pub const CAM_TILT: f64 = 0.0016_f64;
    pub const CAM_LEAN_HZ: f64 = 1.4_f64;
    pub const CAM_LEAN_DAMP: f64 = 0.8_f64;
    pub const CAM_SPEED_BACK: f64 = 0.35_f64;
    pub const CAM_FOV_PUSH: f64 = 3.2_f64;
    pub const CAM_FOV_SPEED: f64 = 5.0_f64;
    pub const CAM_NUDGE: f64 = 2.4_f64;
    pub const CAM_NUDGE_TILT: f64 = 0.42_f64;
    pub const CAM_NUDGE_HZ: f64 = 2.6_f64;
    pub const CAM_NUDGE_DAMP: f64 = 0.42_f64;
    pub const CAM_NUDGE_MAX: f64 = 0.5_f64;
    pub const CAM_HIT: f64 = 3.2_f64;
    pub const CAM_HIT_SIDE: f64 = 3.0_f64;
    pub const CAM_HIT_TILT: f64 = 0.6_f64;
    pub const CAM_HIT_HZ: f64 = 3.4_f64;
    pub const CAM_HIT_DAMP: f64 = 0.4_f64;
    pub const SHAKE_FROM: f64 = 38.0_f64;
    pub const SHAKE_FULL: f64 = 95.0_f64;
    pub const SHAKE_SIDE: f64 = 0.0011_f64;
    pub const SHAKE_UP: f64 = 0.0013_f64;
    pub const CAM_LOOK_AT: f64 = 1.0_f64;
    pub const CAM_LOOK_FAR: f64 = 2.5_f64;
    pub const CRASH_UP: f64 = 0.9_f64;
    pub const CRASH_UP_AIR: f64 = 0.6_f64;
    pub const CRASH_BACK: f64 = 1.6_f64;
    pub const HOOD_X: f64 = 0.62_f64;
    pub const HOOD_Y: f64 = 1.13_f64;
    pub const HOOD_DOWN: f64 = 0.035_f64;
    pub const LOOK_SPEED: f64 = 1.0_f64;
    pub const LOOK_BACK: f64 = 5.0_f64;
    pub const SLOW_AT: f64 = 13.0_f64;
    pub const SLOW_TIME: f64 = 0.0_f64;
    pub const SLOW_SPEED: f64 = 0.32_f64;
    pub const SCRAPE_SPARKS: f64 = 0.55_f64;
    pub const WHEEL_DROOP: f64 = 0.07_f64;
    pub const PART_FLING: f64 = 2.5_f64;
    pub const PART_UP: f64 = 3.0_f64;
    pub const PART_BOUNCE: f64 = 0.32_f64;
    pub const PART_SLIDE: f64 = 2.6_f64;
    pub const SQUEAL_FROM: f64 = 0.82_f64;
}

use crate::params::Car;

pub const GRIP: Car = Car {
    mass: 1270.0_f64,
    power: 276.0_f64,
    a: 1.21_f64,
    b: 1.215_f64,
    track: 1.46_f64,
    cg_height: 0.46_f64,
    yaw_radius: 1.3_f64,
    wheel_radius: 0.316_f64,
    wheel_inertia: 1.2_f64,
    engine_inertia: 0.09_f64,
    front_drive: 0.0_f64,
    centre_lock: 0.0_f64,
    redline: 8000.0_f64,
    idle: 800.0_f64,
    launch_rpm: 4600.0_f64,
    shift_time: 0.2_f64,
    boost_help: 0.25_f64,
    bottle_time: 1.0_f64,
    bottle_power: 1.0_f64,
    bottle_fill: 1.0_f64,
    brake_decel: 14.0_f64,
    brake_front: 0.6_f64,
    drag_area: 0.82_f64,
    lift_area: 0.1_f64,
    drag: 1.0_f64,
    brakes: 0.47_f64,
    gears: [14.28_f64, 8.26_f64, 5.7_f64, 4.1_f64, 2.95_f64],
    torque: [0.3_f64, 0.42_f64, 0.62_f64, 0.86_f64, 0.95_f64, 0.98_f64, 1.0_f64, 1.0_f64, 0.96_f64, 0.87_f64, 0.75_f64],
    alpha_front: 0.125_f64,
    alpha_rear: 0.095_f64,
    slip_peak: 0.1_f64,
    load_sensitivity: 0.12_f64,
    diff_lock: 0.35_f64,
    roll_front: 0.56_f64,
    pitch_hz: 1.75_f64,
    roll_hz: 1.9_f64,
    damping: 0.42_f64,
    max_lock: 0.58_f64,
    traction_straight: 1.1_f64,
    traction_slide: 1.09_f64,
    slide_angle: 0.46_f64,
    grip: 1.0_f64,
    rear_grip: 1.05_f64,
    steer_amount: 1.0_f64,
    steer_speed: 1.0_f64,
    straighten: 0.6_f64,
    stability: 1.0_f64,
    softness: 1.0_f64,
    slide_grip: 0.84_f64,
    drift_help: 0.8_f64,
    counter_steer: 0.8_f64,
    handbrake: 0.9_f64,
};

pub const DRIFT: Car = Car {
    mass: 1270.0_f64,
    power: 276.0_f64,
    a: 1.21_f64,
    b: 1.215_f64,
    track: 1.46_f64,
    cg_height: 0.46_f64,
    yaw_radius: 1.3_f64,
    wheel_radius: 0.316_f64,
    wheel_inertia: 1.2_f64,
    engine_inertia: 0.09_f64,
    front_drive: 0.0_f64,
    centre_lock: 0.0_f64,
    redline: 8000.0_f64,
    idle: 800.0_f64,
    launch_rpm: 4300.0_f64,
    shift_time: 0.2_f64,
    boost_help: 0.25_f64,
    bottle_time: 1.0_f64,
    bottle_power: 1.0_f64,
    bottle_fill: 1.0_f64,
    brake_decel: 13.0_f64,
    brake_front: 0.6_f64,
    drag_area: 0.82_f64,
    lift_area: 0.1_f64,
    drag: 1.0_f64,
    brakes: 0.47_f64,
    gears: [14.28_f64, 8.26_f64, 5.7_f64, 4.1_f64, 2.95_f64],
    torque: [0.3_f64, 0.42_f64, 0.62_f64, 0.86_f64, 0.95_f64, 0.98_f64, 1.0_f64, 1.0_f64, 0.96_f64, 0.87_f64, 0.75_f64],
    alpha_front: 0.125_f64,
    alpha_rear: 0.112_f64,
    slip_peak: 0.13_f64,
    load_sensitivity: 0.08_f64,
    diff_lock: 0.8_f64,
    roll_front: 0.5_f64,
    pitch_hz: 1.95_f64,
    roll_hz: 1.75_f64,
    damping: 0.36_f64,
    max_lock: 0.78_f64,
    traction_straight: 1.12_f64,
    traction_slide: 9.0_f64,
    slide_angle: 0.45_f64,
    grip: 0.95_f64,
    rear_grip: 1.03_f64,
    steer_amount: 1.0_f64,
    steer_speed: 1.45_f64,
    straighten: 0.7_f64,
    stability: 0.6_f64,
    softness: 1.25_f64,
    slide_grip: 0.9_f64,
    drift_help: 1.3_f64,
    counter_steer: 0.85_f64,
    handbrake: 1.0_f64,
};

pub const COP: Car = Car {
    mass: 1480.0_f64,
    power: 355.0_f64,
    a: 1.17_f64,
    b: 1.255_f64,
    track: 1.46_f64,
    cg_height: 0.5_f64,
    yaw_radius: 1.5_f64,
    wheel_radius: 0.316_f64,
    wheel_inertia: 1.2_f64,
    engine_inertia: 0.11_f64,
    front_drive: 0.0_f64,
    centre_lock: 0.0_f64,
    redline: 7400.0_f64,
    idle: 800.0_f64,
    launch_rpm: 3900.0_f64,
    shift_time: 0.16_f64,
    boost_help: 0.1_f64,
    bottle_time: 1.0_f64,
    bottle_power: 1.0_f64,
    bottle_fill: 1.0_f64,
    brake_decel: 16.5_f64,
    brake_front: 0.63_f64,
    drag_area: 1.12_f64,
    lift_area: 0.16_f64,
    drag: 1.0_f64,
    brakes: 0.5_f64,
    gears: [12.9_f64, 7.9_f64, 5.5_f64, 4.05_f64, 3.05_f64],
    torque: [0.42_f64, 0.66_f64, 0.88_f64, 0.98_f64, 1.0_f64, 1.0_f64, 0.98_f64, 0.94_f64, 0.86_f64, 0.76_f64, 0.62_f64],
    alpha_front: 0.135_f64,
    alpha_rear: 0.095_f64,
    slip_peak: 0.1_f64,
    load_sensitivity: 0.1_f64,
    diff_lock: 0.45_f64,
    roll_front: 0.61_f64,
    pitch_hz: 2.15_f64,
    roll_hz: 2.4_f64,
    damping: 0.55_f64,
    max_lock: 0.54_f64,
    traction_straight: 1.06_f64,
    traction_slide: 1.02_f64,
    slide_angle: 0.36_f64,
    grip: 1.08_f64,
    rear_grip: 1.15_f64,
    steer_amount: 0.95_f64,
    steer_speed: 0.62_f64,
    straighten: 0.9_f64,
    stability: 1.8_f64,
    softness: 0.75_f64,
    slide_grip: 0.86_f64,
    drift_help: 0.55_f64,
    counter_steer: 0.9_f64,
    handbrake: 1.1_f64,
};

pub const COPDRIFT: Car = Car {
    mass: 1480.0_f64,
    power: 355.0_f64,
    a: 1.17_f64,
    b: 1.255_f64,
    track: 1.46_f64,
    cg_height: 0.5_f64,
    yaw_radius: 1.5_f64,
    wheel_radius: 0.316_f64,
    wheel_inertia: 1.2_f64,
    engine_inertia: 0.11_f64,
    front_drive: 0.0_f64,
    centre_lock: 0.0_f64,
    redline: 7400.0_f64,
    idle: 800.0_f64,
    launch_rpm: 3900.0_f64,
    shift_time: 0.16_f64,
    boost_help: 0.1_f64,
    bottle_time: 1.0_f64,
    bottle_power: 1.0_f64,
    bottle_fill: 1.0_f64,
    brake_decel: 16.5_f64,
    brake_front: 0.63_f64,
    drag_area: 1.12_f64,
    lift_area: 0.16_f64,
    drag: 1.0_f64,
    brakes: 0.5_f64,
    gears: [12.9_f64, 7.9_f64, 5.5_f64, 4.05_f64, 3.05_f64],
    torque: [0.42_f64, 0.66_f64, 0.88_f64, 0.98_f64, 1.0_f64, 1.0_f64, 0.98_f64, 0.94_f64, 0.86_f64, 0.76_f64, 0.62_f64],
    alpha_front: 0.13_f64,
    alpha_rear: 0.115_f64,
    slip_peak: 0.13_f64,
    load_sensitivity: 0.08_f64,
    diff_lock: 0.85_f64,
    roll_front: 0.52_f64,
    pitch_hz: 2.2_f64,
    roll_hz: 2.1_f64,
    damping: 0.45_f64,
    max_lock: 0.72_f64,
    traction_straight: 1.1_f64,
    traction_slide: 9.0_f64,
    slide_angle: 0.42_f64,
    grip: 1.0_f64,
    rear_grip: 1.05_f64,
    steer_amount: 1.0_f64,
    steer_speed: 1.2_f64,
    straighten: 0.75_f64,
    stability: 0.8_f64,
    softness: 1.0_f64,
    slide_grip: 0.9_f64,
    drift_help: 1.15_f64,
    counter_steer: 0.88_f64,
    handbrake: 1.15_f64,
};

