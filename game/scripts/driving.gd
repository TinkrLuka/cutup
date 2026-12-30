class_name Driving
extends RefCounted
## Names for the numbers the driving code hands back each picture (sim/src/game.rs, same order).

enum { X, Z, YAW, PITCH, ROLL, HEAVE, STEER, SPIN, S = 11, D, SPEED, GEAR, RPM, REDLINE, BOOST, NITRO, BOTTLE, DRIFT, BETA, BRAKING, LOAD, THROTTLE,
	LIMITER, SHIFTING, UPSHIFTS, DOWNSHIFTS, LEVER, SCRAPE, HIT, HIT_SIDE, HURT, DEAD, SLIP, WHEEL_W = 39, TUMBLING = 43, BODY_Y, BODY_TURN,
	HIGH = 49, SLOPE, BANK, HEADING, CAM_X, CAM_Y, CAM_Z, CAM_TILT, CAM_TURN, CAM_LEAN, CAM_FOV, ORIGIN_X, ORIGIN_Z, SIM_DT, CLOCK, EDGE, TRAVEL, INSIDE,
	TUNNEL, TUBE = 69, RAGED = 72, DOWNED, BOOM, SHOCK, FAULTS, TORN, PULL, BRAKE, WHEEL_LOAD, STEPS_FROM = 84 }
enum List { CARS, IMPACTS, RUBS, SCRAPES, PASSES, HONKS, PIECES, LIGHT, STEPS, SKIDS }
enum Set { SIREN, DENSITY, DAMAGE, FORGIVE, TRAFFIC, GO_TO }

const CARS := ["Grip", "Drift", "Police", "Police drift"]

var sim := CutupDrive.new()
var now := PackedFloat64Array()
var hood := false
var which := 0
var _in := PackedFloat64Array()
var _reset := false
var _speed := -1.0
var _look := Vector2.ZERO

## first: piece of road to begin with, -1 any
func _init(car := 0, road_seed := 7, first := -1) -> void:
	which = car
	_in.resize(16)
	sim.start(car, road_seed, first)

func change(car: int) -> void:
	which = car
	sim.swap(car)

## speed: m/s to start with, below 0 the usual
func reset(speed := -1.0) -> void:
	_reset = true
	_speed = speed

## two fingers on the trackpad, in pixels
func look(by: Vector2) -> void:
	_look += by

static func _key(a: Key, b: Key) -> float:
	return 1.0 if Input.is_physical_key_pressed(a) or Input.is_physical_key_pressed(b) else 0.0

## Same keys and pad buttons as the browser game.
func read_player() -> PackedFloat64Array:
	var c := PackedFloat64Array([_key(KEY_D, KEY_RIGHT) - _key(KEY_A, KEY_LEFT), _key(KEY_W, KEY_UP), _key(KEY_S, KEY_DOWN),
		_key(KEY_SPACE, KEY_SPACE), _key(KEY_SHIFT, KEY_SHIFT), _key(KEY_E, KEY_E), 0.0, _key(KEY_B, KEY_B)])
	for pad in Input.get_connected_joypads():
		var x := Input.get_joy_axis(pad, JOY_AXIS_LEFT_X)
		var turn := maxf(0.0, (absf(x) - 0.09) / 0.91)
		var gas := Input.get_joy_axis(pad, JOY_AXIS_TRIGGER_RIGHT)
		var stop := Input.get_joy_axis(pad, JOY_AXIS_TRIGGER_LEFT)
		var hand := Input.is_joy_button_pressed(pad, JOY_BUTTON_A) or Input.is_joy_button_pressed(pad, JOY_BUTTON_RIGHT_SHOULDER)
		if turn > 0.05 or gas > 0.05 or stop > 0.05 or hand:
			c[0] = signf(x) * pow(minf(1.0, turn), 1.15); c[1] = gas; c[2] = stop; c[3] = 1.0 if hand else 0.0; c[6] = 1.0
	return c

## keys: steer, gas, brake, handbrake, drift, nitro, stick, look back
func frame(dt: float, keys: PackedFloat64Array) -> void:
	_in[0] = dt
	for i in 8: _in[i + 1] = keys[i]
	_in[9] = 1.0 if hood else 0.0
	_in[10] = 1.0 if _reset else 0.0
	_in[11] = _look.x
	_in[12] = _look.y
	_in[14] = _speed
	_in[13] = Time.get_ticks_msec()
	_look = Vector2.ZERO
	_reset = false
	now = sim.frame(_in)
