extends Node
## Everything you hear. The main scene calls `show_state` once per picture; samples are made in Rust (soundsim/) on the
## engine's sound thread. Rules for what is heard when: browser/src/main.ts (events, crashEvents) and audio/feed.ts.

enum Kind { POP, WHOOSH, HIT, HORN, GLASS, BLOW, CHIRP, GEAR, LEVER, RELEASE, START, LAND, PART }
## places in s.player, see SPLIT.md. BRAKE and WHEEL_LOAD are extra and may be missing.
enum P { X, Z, YAW, S = 11, D, SPEED, GEAR, RPM, REDLINE, BOOST, NITRO, BOTTLE, DRIFT, BETA, BRAKING, LOAD, THROTTLE, LIMITER, SHIFTING, UPSHIFTS, DOWNSHIFTS, LEVER,
	SCRAPE, HIT, HIT_SIDE, HURT, DEAD, SLIP = 35, TUMBLING = 43, BODY_Y, BRAKE = 53, WHEEL_LOAD = 54 }
## one car in s.cars
const CAR := 24
const IMPACT := 15
const STEPS := 12

## 0..1, the browser game's 0.7
var volume := 0.7
## 1 on a wet road. All three roads count as wet in the browser game.
var wet := 1.0
var paused := false:
	set(on):
		paused = on
		_player.stream_paused = on or not _awake

var source := CutupSound.new()
var _player := AudioStreamPlayer.new()
var _awake := false
var _numbers := PackedFloat64Array()
var _clock := 0.0
var _last_hit := -1.0
var _last_glass := -1.0
var _me := Vector2.ZERO
var _yaw := 0.0
var _none := PackedFloat64Array()

func _init() -> void:
	_numbers.resize(26)

func _ready() -> void:
	source.start(AudioServer.get_mix_rate())
	_player.stream = source
	add_child(_player)
	_player.play()
	_player.stream_paused = true

## Silence until the first key or click, then the starter turns. Same as the browser game.
func wake() -> void:
	if _awake: return
	_awake = true
	paused = paused
	play(Kind.START, 0.8)

func play(kind: Kind, amount: float, pan := 0.0, tone := 0.0, length := 0.0) -> void:
	if amount > 0.0: source.play(kind, amount, pan, tone, length)

## Nothing to put back: a repaired car starts its engine by itself, like in the browser game.
func reset() -> void:
	pass

func show_state(s: Dictionary, dt: float) -> void:
	_clock += dt
	if not _awake and Input.is_anything_pressed(): wake()
	var still: bool = s.get("world", {}).get("paused", false)
	if still != paused: paused = still
	if paused: return
	var p: PackedFloat64Array = s.player
	_me = Vector2(p[P.X], p[P.Z]); _yaw = p[P.YAW]
	_passing(s)
	_crashes(s)
	_around(s)
	var more := p.size() >= P.WHEEL_LOAD + 4
	var n := _numbers
	n[0] = p[P.SPEED]; n[1] = p[P.BETA]; n[2] = p[P.BRAKE] if more else p[P.BRAKING]; n[3] = p[P.THROTTLE]; n[4] = p[P.RPM]; n[5] = p[P.REDLINE]; n[6] = p[P.LOAD]; n[7] = p[P.SCRAPE]
	n[8] = p[P.BOOST]; n[9] = p[P.LIMITER]; n[10] = p[P.NITRO]; n[11] = p[P.HURT]; n[12] = p[P.SHIFTING]; n[13] = p[P.LEVER]; n[14] = p[P.DEAD]; n[15] = p[P.DOWNSHIFTS]; n[16] = p[P.UPSHIFTS]; n[17] = p[P.GEAR]
	for i in 4:
		n[18 + i] = p[P.SLIP + i]
		n[22 + i] = p[P.WHEEL_LOAD + i] if more else 3100.0
	var loud := 0.0 if Choices.muted else volume
	source.drive(n, loud, dt, wet)
	source.siren(Choices.siren, loud, dt)

func _passing(s: Dictionary) -> void:
	var passes: PackedFloat32Array = s.get("passes", PackedFloat32Array())
	for i in range(0, passes.size() - 3, 4):
		var close := maxf(0.0, 1.0 - passes[i + 1] / 5.0)
		var power := minf(1.0, passes[i + 2] / 45.0)
		play(Kind.WHOOSH, (0.45 + 0.55 * power if passes[i + 3] > 0.5 else 0.4 * power) * (0.3 + 0.7 * close), passes[i], passes[i + 2], passes[i + 1])
	var honks: PackedFloat32Array = s.get("honks", PackedFloat32Array())
	for i in range(0, honks.size() - 3, 4): play(Kind.HORN, honks[i + 1], honks[i], honks[i + 2], honks[i + 3])

func _crashes(s: Dictionary) -> void:
	var hits: PackedFloat32Array = s.get("impacts", PackedFloat32Array())
	var cars: PackedFloat32Array = s.get("cars", PackedFloat32Array())
	for i in range(0, hits.size() - IMPACT + 1, IMPACT):
		var slot := int(hits[i]); var strength := hits[i + 7]
		if slot > 0 and strength < 0.9: continue
		var at := _me
		var spot := Vector3(hits[i + 1], hits[i + 2], hits[i + 3])
		if slot == 0: at += Vector2(spot.x, spot.z).rotated(_yaw)
		else:
			var c := (slot - 1) * CAR
			if c + CAR > cars.size(): continue
			spot = Quaternion(cars[c + 4], cars[c + 5], cars[c + 6], cars[c + 7]).normalized() * spot
			at = Vector2(cars[c + 1] + spot.x, cars[c + 3] + spot.z)
		var loud := near(at.x, at.y) * minf(1.0, 0.15 + strength / 16.0)
		if loud > 0.05 and (_clock - _last_hit > 0.06 or strength > 8.0): _last_hit = _clock; play(Kind.HIT, loud, side(at.x, at.y))

func _around(s: Dictionary) -> void:
	var scrapes: PackedFloat32Array = s.get("scrapes", PackedFloat32Array())
	var metal := _none
	if scrapes.size() >= 7:
		metal = PackedFloat64Array()
		for i in range(0, scrapes.size() - 6, 7): metal.append_array([scrapes[i], scrapes[i + 2], scrapes[i + 6]])
	var skids: PackedFloat32Array = s.get("skids", PackedFloat32Array())
	var cars: PackedFloat32Array = s.get("cars", PackedFloat32Array())
	var sliding := _none
	for i in mini(skids.size(), cars.size() / CAR):
		if skids[i] < 0.15 or cars[i * CAR] < 0.5: continue
		if sliding.is_empty(): sliding = PackedFloat64Array()
		sliding.append_array([skids[i], cars[i * CAR + 1], cars[i * CAR + 3]])
	var steps: PackedFloat64Array = s.get("steps", _none)
	var many := steps.size() / STEPS
	for k in maxi(1, many): source.world(PackedFloat64Array([_me.x, _me.y, _yaw, steps[k * STEPS + 10] if many else 0.0]), metal, sliding)

# ---- for what other parts of the game notice first. All in the same x, z as s.player.

## 0..1, by how far away something is
func near(x: float, z: float) -> float:
	return 1.0 / (1.0 + Vector2(x, z).distance_squared_to(_me) / 900.0)

## -1 left .. 1 right
func side(x: float, z: float) -> float:
	var d := Vector2(x, z) - _me
	return (d.x * cos(_yaw) + d.y * sin(_yaw)) / (3.0 + d.length())

## A pane breaks. `area` in square metres, 0 or less = a windscreen that cracks but holds.
func glass(x: float, z: float, area: float) -> void:
	if _clock - _last_glass <= 0.07: return
	_last_glass = _clock
	play(Kind.GLASS, near(x, z), side(x, z), 1.0 if area <= 0.0 else 2.0 if area < 0.2 else 0.0)

## A part comes off.
func part(x: float, z: float) -> void:
	play(Kind.PART, near(x, z), side(x, z), randf())

## A loose part knocks against something.
func knock(x: float, z: float, power: float) -> void:
	if _clock - _last_hit <= 0.09: return
	_last_hit = _clock
	play(Kind.HIT, near(x, z) * power * 0.35, side(x, z))
