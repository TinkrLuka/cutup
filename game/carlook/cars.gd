extends Node3D
## All cars of the game as you see them. Once per picture the main scene calls `show_state` with the numbers of the simulation (SPLIT.md says which).
## Hangs in the flat world everything drives in: the road under your car is y = 0 there, the main scene tilts it.

## places in `player`
enum P { X, Z, YAW, PITCH, ROLL, HEAVE, STEER, SPIN, S = 11, D, SPEED, GEAR, RPM, REDLINE, BOOST, NITRO, BOTTLE, DRIFT, BETA, BRAKING, LOAD, THROTTLE, LIMITER, SHIFTING, UPS, DOWNS, LEVER, SCRAPE, HIT, HIT_SIDE, HURT, DEAD,
	SLIP, WHEEL_W = 39, TUMBLING = 43, BODY_Y, QX, QY, QZ, QW, HIGH, SLOPE, BANK, HEADING }

var car: CarBody           ## the one you drive
var garage := {}           ## both, once they were needed
var crowd := CarCrowd.new()
var siren := false         ## roof lamps on; `world.siren` decides when it is there
var beacon := Vector4()    ## what the road and walls get of them, handed on as `n_beacon`
var mirror: CarMirror
var _env: Texture
var _glare := 16.0
var _origin := Vector2.INF

func _ready() -> void:
	CarNumbers.begin(); choose("rx7"); add_child(crowd); mirror = CarMirror.new(); add_child(mirror)

## "rx7" or "cop"
func choose(id: String) -> void:
	if car and car.id == id: return
	if car: remove_child(car)
	if not garage.has(id): garage[id] = CarBody.new(id)
	car = garage[id]; add_child(car)

func reset() -> void: pass

func show_state(s: Dictionary, dt: float) -> void:
	var p: PackedFloat64Array = s.player; var world: Dictionary = s.world; var sim_dt: float = world.get("sim_dt", dt)
	if s.has("driving"): choose(s.driving)
	_light(p, world)
	_place(p, world, dt, sim_dt)
	var flat: Transform3D = global_transform; var eye: Transform3D = world.camera
	crowd.show_cars(s.cars, world.time, flat.affine_inverse() * eye.origin, flat)
	CarNumbers.send()

## What every car material needs to know about this moment.
func _light(p: PackedFloat64Array, w: Dictionary) -> void:
	CarNumbers.put("s_car", Vector2(p[P.X], p[P.Z])); CarNumbers.put("s_ahead", Vector2(sin(p[P.HEADING]), -cos(p[P.HEADING]))); CarNumbers.put("s_at", Vector2(p[P.D], fmod(p[P.S], 1200.0))); CarNumbers.put("s_floor", p[P.HIGH])
	var lamps: Array = w.get("lamps", [])
	for i in 5:
		var on := i < lamps.size(); CarNumbers.put("lamp_at%d" % i, lamps[i].position if on else Vector3(0, 1000, 0))
		var c: Color = lamps[i].colour if on else Color.BLACK; CarNumbers.put("lamp_light%d" % i, Vector3(c.r, c.g, c.b) * (lamps[i].strength if on else 0.0))
	# the street mirrored in the paint, and where the car was when each of its six sides was made
	var origin: Vector2 = w.get("origin", Vector2.ZERO)
	if origin != _origin: if _origin != Vector2.INF: mirror.shift(Vector3(_origin.x - origin.x, 0, _origin.y - origin.y)); _origin = origin
	var tests := w.has("caught"); var env: Texture = CarLook.picture("standin") if tests else mirror.texture; var here := global_transform * Vector3(p[P.X], p[P.BODY_Y] if p[P.TUMBLING] > 0.5 else 0.0, p[P.Z]) + Vector3(0, 0.9, 0)
	if not tests: mirror.draw(here)
	if env != _env: _env = env; CarNumbers.put("env", env)
	for i in 6:
		var at: Vector3 = w.caught[i] if tests else mirror.caught[i]; CarNumbers.row(0, i, Vector4(at.x, at.y, at.z, 0))
		at = w.caught_soft[i] if tests else mirror.soft[i]; CarNumbers.row(1, i, Vector4(at.x, at.y, at.z, 0))
	var inside: bool = w.get("inside_tunnel", 0.0) > 0.5
	CarNumbers.put("s_streetSize", Vector2(w.get("edge", 6.2), w.get("lamp_height", 5.0 if inside else 9.2)))
	_glare += ((4.0 if inside else 16.0) - _glare) * 0.05; CarNumbers.put("s_glareMost", w.get("glare", _glare))
	CarNumbers.put("n_tunnel", w.get("tunnel", Vector2(-1e6, -1e6)))
	var tube: Color = w.get("tube", Color(1, 0.5, 0.12)); CarNumbers.put("n_tube", Vector3(tube.r, tube.g, tube.b))
	# the cars that light the street and each other: 14 places on the road, 14 sizes, 5 lamp colours
	var l: PackedFloat32Array = w.get("light", PackedFloat32Array())
	if l.size() < 133: return
	CarNumbers.put("n_count", int(l[0])); var to := CarNumbers.lists; var wide := CarNumbers.NEAR * 4
	for i in 56: to[wide * 3 + i] = l[1 + i]; to[wide * 4 + i] = l[57 + i]
	for i in 20: to[wide * 2 + i] = l[113 + i]

func _place(p: PackedFloat64Array, _w: Dictionary, dt: float, sim_dt: float) -> void:
	var tumbling := p[P.TUMBLING] > 0.5
	if tumbling: car.transform = Transform3D(Basis(Quaternion(p[P.QX], p[P.QY], p[P.QZ], p[P.QW]).normalized()), Vector3(p[P.X], p[P.BODY_Y], p[P.Z]))
	else: car.transform = Transform3D(Basis(Vector3.UP, -p[P.YAW]), Vector3(p[P.X], 0, p[P.Z]))
	car.frame.transform = Transform3D(Basis.from_euler(Vector3(p[P.PITCH], 0, p[P.ROLL]), EULER_ORDER_XYZ), Vector3(0, p[P.HEAVE], 0))
	car.contact.visible = not tumbling
	car.in_cabin(not _w.get("hood", false) or tumbling)
	for i in 4:
		car.blur(i, p[P.WHEEL_W + i] * sim_dt)
		car.struts[i].position.y += ((-0.07 if tumbling else 0.0) - car.struts[i].position.y) * minf(1, dt * 9)
		car.wheels[i].rotation.y = -p[P.STEER] if i < 2 else 0.0
		car.spinners[i].rotation.x = -fmod(p[P.SPIN + i], TAU)
	car.braking(p[P.BRAKING] > 0.5, true, true)
	beacon = car.flash(car.id == "cop" and _w.get("siren", siren), _w.get("time", 0.0), sim_dt); CarNumbers.put("n_beacon", beacon); RenderingServer.global_shader_parameter_set("n_beacon", beacon)

func _notification(what: int) -> void:
	if what == NOTIFICATION_PREDELETE: for c: CarBody in garage.values(): if not c.is_inside_tree() and c != car: c.free()
