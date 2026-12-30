class_name Shop
extends RefCounted
## What the garage sells and what parts do to the car. Data: made/shop.json (tools/sound/shop.mjs). Rules ported from
## browser/src/garage/build.ts, parts.ts and looks.ts.

const G := 9.81
const MPH := 2.236936
const RPM := 60.0 / TAU

static var data: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://screens/made/shop.json"))
static var parts := _by_id(data.parts)
static var looks := _by_id(data.looks)

static func _by_id(list: Array) -> Dictionary:
	var out := {}
	for x in list: out[x.id] = x
	return out

static func parts_in(slot: String) -> Array: return data.parts.filter(func(p): return p.slot == slot)
static func looks_in(kind: String) -> Array: return data.looks.filter(func(l): return l.kind == kind)
## Math.round of the browser
static func whole(x: float) -> float: return floorf(x + 0.5)
static func usd(n: float) -> String:
	var t := str(int(floorf(n))); var out := ""
	while t.length() > 3: out = "," + t.right(3) + out; t = t.left(-3)
	return "$" + t + out

## The car with its parts on: everything that adds goes first, then everything that multiplies. The base is never touched.
## `preview` also counts parts that cannot be bought yet. Gives { spec, tune }.
static func build(id: String, fitted: Dictionary, preview := false) -> Dictionary:
	var base: Dictionary = data.cars[id]
	var out := { "spec": base.spec.duplicate(true), "tune": base.tune.duplicate() }
	var on := []
	for part in fitted.values():
		var p: Dictionary = parts.get(part, {})
		if p and (preview or not p.has("later")): on.append(p)
	for p in on:
		out.tune.mass += p.kg; out.tune.power += p.get("hp", 0.0)
		var add: Dictionary = p.get("add", {})
		for dial in add: _into(out, dial)[dial.get_slice(".", 1)] += add[dial]
	for p in on:
		var times: Dictionary = p.get("times", {})
		for dial in times: _into(out, dial)[dial.get_slice(".", 1)] *= times[dial]
	# much more power than stock comes with launch control, or it would only spin the wheels
	var more := maxf(0.0, minf(1.0, (out.tune.power / base.tune.power - 1.0) / 0.25))
	out.spec.tractionStraight += (minf(1.04, base.spec.tractionStraight) - base.spec.tractionStraight) * more
	out.tune.rearGrip *= 1.0 + 0.05 * more
	out.spec.diffLock = minf(1.0, out.spec.diffLock); out.tune.slideGrip = minf(1.0, out.tune.slideGrip); out.tune.counterSteer = minf(1.0, out.tune.counterSteer)
	return out

static func _into(b: Dictionary, dial: String) -> Dictionary: return b.tune if dial.begins_with("tune.") else b.spec

## All numbers of the car in one dictionary, named as in browser/src/sim/params.ts (CarNumbers).
static func numbers(b: Dictionary) -> Dictionary: return b.spec.merged(b.tune)

static func _pull(spec: Dictionary, rpm: float) -> float:
	var t: Array = spec.torque; var f := minf(1.0, rpm / spec.redline) * (t.size() - 1); var i := mini(int(f), t.size() - 2)
	return t[i] + (t[i + 1] - t[i]) * (f - i)

static func _force(spec: Dictionary, torque: float, v: float) -> float:
	var best := 0.0
	for g: float in spec.gears:
		var rpm: float = (v / spec.wheelRadius) * RPM * g
		if rpm < spec.redline: best = maxf(best, (torque * _pull(spec, maxf(rpm, spec.launchRpm if g == spec.gears[0] else 0.0)) * g * data.k.driveLoss) / spec.wheelRadius)
	return best

static func _drag(b: Dictionary, v: float) -> float: return 0.5 * data.k.airDensity * b.spec.dragArea * b.tune.drag * v * v + data.k.rollingDrag * b.tune.mass * G

## What the numbers mean on the road, worked out from the same formulas the car drives with.
static func measure(b: Dictionary) -> Dictionary:
	var spec: Dictionary = b.spec; var tune: Dictionary = b.tune; var peak := 0.0
	for i in range(1, 101): peak = maxf(peak, (_pull(spec, (i / 100.0) * spec.redline) * (i / 100.0) * spec.redline) / RPM)
	var torque: float = (745.7 / peak) * tune.power; var m: float = tune.mass
	var top := 30.0
	while top < 130.0 and _force(spec, torque, top) > _drag(b, top): top += 0.25
	# away from a standstill: held back by the grip of the driven tires, and by each gear change
	var l: float = spec.a + spec.b; var tail: float = tune.grip * tune.rearGrip * m * G * (1.0 - spec.frontDrive) * (spec.a / l); var lift: float = spec.cgHeight / l
	var v := 0.0; var t := 0.45; var gear := 0 # the pedal and the turbos need a moment
	while v < 60.0 / MPH and t < 20.0:
		var hold := tail / maxf(0.3, 1.0 - tune.grip * lift)
		v += ((minf(_force(spec, torque, v) * 0.85, hold) - _drag(b, v)) / m) * 0.01; t += 0.01
		while gear < spec.gears.size() - 1 and (v / spec.wheelRadius) * RPM * spec.gears[gear] > spec.redline * 0.965: gear += 1; t += spec.shiftTime
	var at100 := 100.0 / MPH; var press: float = (0.5 * data.k.airDensity * spec.liftArea * at100 * at100) / m / G
	# brakes and tires share the work: whichever is weaker decides, with a soft change-over
	var bite: float = (spec.brakeDecel * data.k.brakeForce * tune.brakes) / G; var slow := bite * pow(1.0 + pow(bite / (tune.grip * 1.065), 8.0), -0.125) + 0.05
	return { "power": tune.power, "weight": m, "top": top * MPH, "sixty": t,
		"grip": tune.grip * ((1.0 + tune.rearGrip) / 2.0) * (1.0 + press) * (1.0 - spec.loadSensitivity * 0.35),
		"stop": (at100 * at100) / (2.0 * G * slow) + at100 * 0.15,
		"drift": minf(10.0, 2.5 + (spec.maxLock - 0.58) * 5.0 + (tune.driftHelp - 0.8) * 2.4 + (tune.slideGrip - 0.84) * 12.0 + (tune.handbrake - 0.9) + (spec.diffLock - 0.35)) }
