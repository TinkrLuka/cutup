extends Node3D
## The whole game: driving, roads, light, camera, the picture in the wet road, and the cars, sounds and screens of the other parts.
## Tests (no window, tools/unseen.py): --piece=<n> --at=<metre> --shot=<file> --eye=<along,across,up,along,across,up,fov> --auto=<seconds> --raw --no-traffic --seed=<n>

const PUDDLE_SIZE := 0.55
var drive: Driving
var road := RoadView.new()
var flat := Node3D.new() # the flat world everything drives in, tilted like the road under you
var eye := Camera3D.new()
var below := SubViewport.new()
var below_eye := Camera3D.new()
var film := Film.new()
var puddle := Puddle.new()
var parts: Array[Node] = []
var paused := false
var waiting := false # behind the loading page: everything stands still, both cars are drawn once
var shown := 0
signal stage(what: String, much: float) # for the loading page, which gets a picture in between
signal done
var built := false

func _step(what: String, much: float) -> void:
	stage.emit(what, much)
	await get_tree().process_frame

var args := {}
var clock := 0.0
var frames := 0
var times := PackedFloat32Array()
var last := 0
var slow := PackedStringArray()
var own := PackedFloat32Array()
var chip := PackedFloat32Array()
var chip_below := PackedFloat32Array()

func _ready() -> void:
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--"): args[a.trim_prefix("--").get_slice("=", 0)] = a.get_slice("=", 1) if "=" in a else "1"
	drive = Driving.new(int(args.get("car", 0)), int(args.get("seed", randi() % 1000000000)), int(args.get("piece", -1)))
	if args.has("no-traffic"): drive.sim.set_number(Driving.Set.TRAFFIC, 0.0)
	if args.has("at"): drive.sim.set_number(Driving.Set.GO_TO, float(args.at))
	await _step("driving", 0.05)
	add_child(road)
	await _step("roads", 0.4)
	add_child(flat)
	for e: Camera3D in [eye, below_eye]:
		e.near = 0.12
		e.far = 2600
		var plain := Environment.new()
		plain.background_mode = Environment.BG_COLOR
		plain.background_color = Color.BLACK
		plain.tonemap_mode = Environment.TONE_MAPPER_LINEAR
		e.environment = plain
		e.compositor = Compositor.new()
	eye.cull_mask = RoadView.SEEN
	if not args.has("nofilm"): eye.compositor.compositor_effects = [film]
	film.raw = args.has("raw")
	add_child(eye)
	eye.make_current()
	below_eye.cull_mask = RoadView.PUDDLE
	below_eye.compositor.compositor_effects = [puddle]
	below.world_3d = get_viewport().find_world_3d()
	below.use_hdr_2d = true
	below.msaa_3d = Viewport.MSAA_4X
	below.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	below.add_child(below_eye)
	add_child(below)
	below_eye.make_current()
	await _step("mirror", 0.5)
	puddle.changed.connect(_wet)
	_wet()
	get_viewport().scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR
	for r: RID in [get_viewport().get_viewport_rid(), below.get_viewport_rid()]: RenderingServer.viewport_set_measure_render_time(r, true)
	get_viewport().size_changed.connect(_fit)
	_fit()
	for q in [["res://carlook/cars.tscn", flat], ["res://sound/sound.tscn", self], ["res://screens/screens.tscn", self]]:
		if not ResourceLoader.exists(q[0]) or args.has("bare"): continue # bare: only the roads
		var n: Node = load(q[0]).instantiate()
		q[1].add_child(n)
		parts.append(n)
		await _step(q[0].get_file(), 0.5 + parts.size() / 6.0)
		if n.has_signal("ask"): n.connect("ask", _asked)
	if args.has("change"): get_tree().create_timer(1.0).timeout.connect(func() -> void: # sharpness and size change while driving
		for i in [2, 0, 1]:
			_sharp(i)
			await get_tree().create_timer(0.3).timeout)
	if args.has("press"): get_tree().create_timer(0.5).timeout.connect(_press)
	built = true
	done.emit()

## Finer or coarser picture, so that every one is ready in time: the same three steps as the browser game, never coarser.
const SHARP := [1.0, 0.875, 0.75]
var step := 0
var busy := 0.0
var late := 0.0
var calm := 0.0

func _pace(dt: float) -> void:
	var ms := RenderingServer.viewport_get_measured_render_time_gpu(get_viewport().get_viewport_rid()) + RenderingServer.viewport_get_measured_render_time_gpu(below.get_viewport_rid())
	if ms <= 0.0: return
	busy += (minf(ms, busy + 5.0) - busy) * 0.1
	late = late + dt if busy > 13.5 else maxf(0.0, late - dt * 2.0)
	var finer: float = pow(SHARP[step - 1] / SHARP[step], 2.0) if step > 0 else 1.0
	calm = calm + dt if busy * finer < 11.5 else 0.0
	if late > 0.5 and step < SHARP.size() - 1: _sharp(step + 1)
	elif calm > 8.0 and step > 0: _sharp(step - 1)

func _sharp(to: int) -> void:
	step = to
	late = 0.0
	calm = 0.0
	busy = 9.0
	get_viewport().scaling_3d_scale = SHARP[to]
	_fit()

func _wet() -> void:
	for n: String in puddle.textures:
		road.stuff.asphalt.set_shader_parameter(n, null)
		road.stuff.asphalt.set_shader_parameter(n, puddle.textures[n])

func _fit() -> void:
	var size := Vector2i(get_viewport().get_visible_rect().size)
	if get_window(): size = get_window().size
	size = Vector2i(Vector2(size) * SHARP[step])
	size = Vector2i((Vector2(size) * PUDDLE_SIZE).round()).max(Vector2i(64, 64))
	below.size = size
	puddle.resize(size)
	RoadView.share("n_mirrorHigh", float(size.y))

var siren := false

func _asked(what: String, value: Variant) -> void:
	match what:
		"reset": reset(float(value) if value is float or value is int else -1.0)
		"car", "handling": drive.change(int(value))
		"siren":
			siren = bool(value)
			drive.sim.set_number(Driving.Set.SIREN, float(siren))
		"pause": paused = bool(value)

func reset(speed := -1.0) -> void:
	drive.reset(speed)
	for p in parts: if p.has_method("reset"): p.reset()

func _unhandled_input(e: InputEvent) -> void:
	if waiting: return
	if e is InputEventPanGesture: drive.look(e.delta * 16.0)
	if e is InputEventKey and e.pressed and not e.echo:
		match e.physical_keycode:
			KEY_R: reset()
			KEY_C: drive.hood = not drive.hood

func _process(dt: float) -> void:
	var began := Time.get_ticks_usec()
	if not built: return
	if waiting:
		shown += 1
		drive.frame(0.0, drive.read_player())
		_show(0.0)
		return
	if not args.has("sharp"): _pace(dt)
	var keys := drive.read_player()
	if args.has("auto") or args.has("shot"):
		keys = _robot()
		dt = 1.0 / 60.0
	drive.frame(0.0 if paused or args.has("at") and not args.has("auto") else dt, keys)
	_show(dt)
	own.append((Time.get_ticks_usec() - began) / 1000.0)
	if own.size() > 3000: own.clear()
	if args.has("auto") or args.has("shot"): _test()

func _show(dt: float) -> void:
	var v := drive.now
	var high := v[Driving.HIGH] + v[Driving.BANK] * v[Driving.D]
	var on := Vector3(v[Driving.X], high, v[Driving.Z])
	var sn := sin(v[Driving.HEADING])
	var cs := cos(v[Driving.HEADING])
	var up := Vector3(-(sn * v[Driving.SLOPE] + cs * v[Driving.BANK]), 1, cs * v[Driving.SLOPE] - sn * v[Driving.BANK]).normalized()
	var lean := Basis(Quaternion(Vector3.UP, up)) if up.y < 0.9999999 else Basis.IDENTITY
	flat.transform = Transform3D(lean, on - lean * Vector3(on.x, 0, on.z))
	var look := Basis.from_euler(Vector3(v[Driving.CAM_TILT], v[Driving.CAM_TURN], v[Driving.CAM_LEAN]), EULER_ORDER_YXZ)
	eye.transform = flat.transform * Transform3D(look, Vector3(v[Driving.CAM_X], v[Driving.CAM_Y], v[Driving.CAM_Z]))
	eye.fov = v[Driving.CAM_FOV]
	if args.has("eye"): _test_eye()
	# the picture in the wet road: the same look, turned over at the road
	var flip := func(p: Vector3) -> Vector3: return p - up * 2.0 * (p - on).dot(up)
	var at: Vector3 = flip.call(eye.position)
	below_eye.look_at_from_position(at, flip.call(eye.position - eye.basis.z), eye.basis.y.bounce(up))
	below_eye.fov = eye.fov
	var l := road.show_frame(v, drive.sim, eye.position, on, up)
	film.time = v[Driving.CLOCK]
	if parts.is_empty(): return
	var s := _state(v, l)
	for p in parts: p.show_state(s, dt)

func _state(v: PackedFloat64Array, l: PackedFloat32Array) -> Dictionary:
	var lamps: Array[Dictionary] = []
	for i in 5:
		var k := 133 + i * 8
		lamps.append({"position": Vector3(l[k], l[k + 1], l[k + 2]), "colour": Color(l[k + 3], l[k + 4], l[k + 5]), "strength": l[k + 6]})
	var sim := drive.sim
	return {
		"driving": "cop" if (drive.which >= 2) != (waiting and shown in range(6, 14)) else "rx7",
		"player": v.slice(0, 53) + v.slice(Driving.BRAKE, Driving.STEPS_FROM), "steps": _steps(v), "skids": sim.list(Driving.List.SKIDS), "all": v, "cars": sim.list(Driving.List.CARS), "impacts": sim.list(Driving.List.IMPACTS), "rubs": sim.list(Driving.List.RUBS),
		"scrapes": sim.list(Driving.List.SCRAPES), "passes": sim.list(Driving.List.PASSES), "honks": sim.list(Driving.List.HONKS),
		"events": {"raged": int(v[Driving.RAGED]), "downed": int(v[Driving.DOWNED]), "boom": int(v[Driving.BOOM]), "shock": v[Driving.SHOCK]},
		"world": {"time": v[Driving.CLOCK], "sim_dt": v[Driving.SIM_DT], "wet": RoadView.WET, "rain": 0.0, "siren": siren, "inside_tunnel": v[Driving.INSIDE], "camera": eye.global_transform, "flat": flat.transform,
			"lamps": lamps, "light": l, "edge": v[Driving.EDGE], "tunnel": Vector2(v[Driving.TUNNEL], v[Driving.TUNNEL + 1]), "tube": Color(v[Driving.TUBE], v[Driving.TUBE + 1], v[Driving.TUBE + 2]), "origin": Vector2(v[Driving.ORIGIN_X], v[Driving.ORIGIN_Z]), "hood": drive.hood, "paused": paused},
	}

func _steps(v: PackedFloat64Array) -> PackedFloat64Array:
	var out := PackedFloat64Array(Array(drive.sim.list(Driving.List.STEPS)))
	for i in range(0, out.size(), 12): out[i] += v[Driving.STEPS_FROM]
	return out

# ---- tests

## --press=C,F: real key presses, so the way from the keyboard to the car is tested too.
func _press() -> void:
	for k: String in str(args.press).split(","):
		for down in [true, false]:
			var e := InputEventKey.new()
			e.physical_keycode = OS.find_keycode_from_string(k)
			e.pressed = down
			Input.parse_input_event(e)
		for i in 5: await get_tree().process_frame
	print("driving ", drive.which, "  siren ", siren, "  paused ", paused)

func _robot() -> PackedFloat64Array:
	var v := drive.now
	if v.is_empty(): return PackedFloat64Array([0, 0, 0, 0, 0, 0, 0, 0])
	if v[Driving.DEAD] > 0.5: reset()
	return PackedFloat64Array([clampf(-v[Driving.D] * 0.12 - (v[Driving.YAW] - v[Driving.HEADING]) * 1.5, -1, 1), 0.7, 0, 0, 0, 0, 0, 0])

func _test_eye() -> void:
	var a: PackedStringArray = args.eye.split(",")
	var spot := func(i: int) -> Vector3:
		var s := float(a[i])
		var p := drive.sim.road(s, 0.5, 1)
		var h: PackedFloat64Array = drive.sim.road(s, 0.5, 1)
		return Vector3(p[0] + cos(h[2]) * float(a[i + 1]), float(a[i + 2]), p[1] + sin(h[2]) * float(a[i + 1]))
	eye.position = spot.call(0)
	eye.look_at(spot.call(3))
	eye.fov = float(a[6])

func _test() -> void:
	frames += 1
	var now := Time.get_ticks_usec()
	var seen := [get_viewport().get_viewport_rid(), below.get_viewport_rid()]
	if frames == 30: own.clear()
	if frames > 30:
		times.append((now - last) / 1000.0)
		if times[-1] > 25.0: slow.append("%d:%d(%.1f)ms@%d" % [frames, times[-1], own[-1], drive.now[Driving.S]])
		chip.append(RenderingServer.viewport_get_measured_render_time_gpu(seen[0]))
		chip_below.append(RenderingServer.viewport_get_measured_render_time_gpu(seen[1]))
	last = now
	if frames < int(float(args.get("auto", 0.5)) * 60.0): return
	set_process(false)
	await RenderingServer.frame_post_draw
	if args.has("shot"):
		var pic := get_viewport().get_texture().get_image()
		pic.save_png(args.shot)
		var v := drive.now
		var m := eye.global_transform
		var told := {"size": [pic.get_width(), pic.get_height()], "chain": Array(drive.sim.list(Driving.List.PIECES)), "fov": eye.fov, "s": v[Driving.S], "d": v[Driving.D], "yaw": v[Driving.YAW], "x": v[Driving.X], "z": v[Driving.Z], "time": v[Driving.CLOCK], "raw": args.has("raw"),
			"eye": [m.basis.x.x, m.basis.x.y, m.basis.x.z, 0, m.basis.y.x, m.basis.y.y, m.basis.y.z, 0, m.basis.z.x, m.basis.z.y, m.basis.z.z, 0, m.origin.x, m.origin.y, m.origin.z, 1]}
		FileAccess.open(str(args.shot).trim_suffix(".png") + ".json", FileAccess.WRITE).store_string(JSON.stringify(told))
	for l in [own, times, chip, chip_below]: l.sort()
	if times.size() > 10: print("pictures ", times.size(), "  middle ", snappedf(times[times.size() / 2], 0.01), " ms  worst ", snappedf(times[-1], 0.01), " ms  graphics chip ", snappedf(chip[chip.size() / 2], 0.01), " + wet road ", snappedf(chip_below[chip_below.size() / 2], 0.01), " ms  own work ", snappedf(own[own.size() / 2], 0.01), " worst ", snappedf(own[-1], 0.01), " ms  sharpness ", SHARP[step], "  metre ", int(drive.now[Driving.S]), "  late ", " ".join(slow.slice(0, 12)), " of ", slow.size())
	get_tree().quit()
