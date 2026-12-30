extends Node3D
## A plain road to judge the driving on: the same road (seed 7) as the browser game's Highway map. Nothing here is meant to look real.
## Test runs: -- --auto=<seconds> drives by itself and prints frame times; --shot=<file> saves a picture at the end.

const PIECE := 240.0
const STEP := 4.0
const AHEAD := 5
const LAMPS := 10
var drive := Driving.new(0, 7)
var car: CarView
var eye := Camera3D.new()
var words := Label.new()
var pieces: Array[Dictionary] = []
var built := 0
var late := PackedStringArray()
var road_look := ShaderMaterial.new()
var wall_look := StandardMaterial3D.new()
var lamp_look := StandardMaterial3D.new()
var origin := Vector2.INF
var auto := 0.0
var shot := ""
var side_view := false
var clock := 0.0
var times := PackedFloat32Array()
var last := 0

func _ready() -> void:
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--auto="): auto = float(a.get_slice("=", 1))
		if a == "--side": side_view = true
		if a.begins_with("--shot="): shot = a.get_slice("=", 1)
	road_look.shader = load("res://shaders/road.gdshader")
	wall_look.albedo_color = Color(0.32, 0.33, 0.34); wall_look.roughness = 0.9; wall_look.cull_mode = BaseMaterial3D.CULL_DISABLED
	lamp_look.emission_enabled = true; lamp_look.emission = Color(1, 0.78, 0.5); lamp_look.emission_energy_multiplier = 6
	var sky := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR; env.background_color = Color(0.075, 0.08, 0.105)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; env.ambient_light_color = Color(0.45, 0.5, 0.65); env.ambient_light_energy = 1.1
	env.tonemap_mode = Environment.TONE_MAPPER_AGX
	env.fog_enabled = true; env.fog_light_color = Color(0.09, 0.095, 0.12); env.fog_density = 0.0018
	sky.environment = env
	add_child(sky)
	eye.near = 0.12; eye.far = 1400; eye.rotation_order = EULER_ORDER_YXZ
	add_child(eye)
	eye.make_current()
	car = CarView.new(load("res://cars/rx7-standin.glb"))
	add_child(car)
	var layer := CanvasLayer.new()
	words.position = Vector2(28, 22); words.add_theme_font_size_override("font_size", 22); words.add_theme_color_override("font_color", Color(1, 1, 1, 0.85))
	layer.add_child(words); add_child(layer)
	drive.frame(0.0, PackedFloat64Array([0, 0, 0, 0, 0, 0, 0, 0]))
	for i in AHEAD + 2: pieces.append(_new_piece())
	_lay()

func _unhandled_key_input(e: InputEvent) -> void:
	if not e.pressed or e.is_echo(): return
	match e.physical_keycode:
		KEY_R: drive.reset()
		KEY_Q: drive.change(drive.which ^ 1)
		KEY_C: drive.change(drive.which ^ 2)
		KEY_TAB: drive.hood = not drive.hood
		KEY_F: get_window().mode = Window.MODE_WINDOWED if get_window().mode == Window.MODE_FULLSCREEN else Window.MODE_FULLSCREEN
		KEY_ESCAPE: get_tree().quit()

func _process(dt: float) -> void:
	drive.frame(dt, _robot() if auto > 0.0 else drive.read_player())
	var v := drive.now
	car.show_frame(v)
	eye.position = Vector3(v[Driving.CAM_X], v[Driving.CAM_Y], v[Driving.CAM_Z])
	eye.rotation = Vector3(v[Driving.CAM_TILT], v[Driving.CAM_TURN], v[Driving.CAM_LEAN])
	eye.fov = v[Driving.CAM_FOV]
	if side_view:
		eye.position = car.position + Vector3(-4.2, 1.0, 1.6); eye.look_at(car.position + Vector3(0, 0.55, 0.2)); eye.fov = 50
	_lay()
	var gear := "R" if v[Driving.GEAR] < 0 else str(int(v[Driving.GEAR]))
	words.text = "%d mph   gear %s   %d rpm   nitro %d%%\n%s car   %d fps\n\nW A S D drive   Space handbrake   Shift drift   E nitro\nQ grip or drift   C police   Tab camera   B look back   R reset   F full screen" % [
		v[Driving.SPEED] * 2.236936, gear, v[Driving.RPM], v[Driving.BOTTLE] * 100, Driving.CARS[drive.which], Engine.get_frames_per_second()]
	if auto > 0.0: _measure(dt)

## A fixed set of road pieces: one left behind is refilled and moved to the front, so nothing is created while driving.
func _lay() -> void:
	var v := drive.now
	var moved := Vector2(v[Driving.ORIGIN_X], v[Driving.ORIGIN_Z]) != origin
	if moved: origin = Vector2(v[Driving.ORIGIN_X], v[Driving.ORIGIN_Z])
	var here := maxi(1, int(floor(v[Driving.S] / PIECE)))
	for i in range(here - 1, here + AHEAD + 1):
		var p: Dictionary = pieces[i % pieces.size()]
		if p.index != i:
			_fill(p, i); built += 1
			_put(p)
		elif moved: _put(p)

func _put(p: Dictionary) -> void:
	p.node.position = Vector3(p.x - drive.now[Driving.ORIGIN_X], 0, p.z - drive.now[Driving.ORIGIN_Z])

func _new_piece() -> Dictionary:
	var node := Node3D.new()
	var road := MeshInstance3D.new(); road.mesh = ArrayMesh.new(); road.material_override = road_look; node.add_child(road)
	var wall := MeshInstance3D.new(); wall.mesh = ArrayMesh.new(); wall.material_override = wall_look; node.add_child(wall)
	var box := BoxMesh.new(); box.size = Vector3(0.7, 0.12, 0.3); box.material = lamp_look
	var lamps: Array[SpotLight3D] = []
	for i in LAMPS:
		var lamp := SpotLight3D.new()
		lamp.rotation = Vector3(-PI / 2, 0, 0); lamp.spot_range = 26; lamp.spot_angle = 68; lamp.light_energy = 16; lamp.light_color = Color(1, 0.84, 0.62); lamp.spot_attenuation = 0.6
		var bulb := MeshInstance3D.new(); bulb.mesh = box; bulb.rotation.x = PI / 2; bulb.position.z = -0.1
		lamp.add_child(bulb); node.add_child(lamp); lamps.append(lamp)
	add_child(node)
	return { node = node, road = road.mesh, wall = wall.mesh, lamps = lamps, index = -1, x = 0.0, z = 0.0 }

func _fill(p: Dictionary, index: int) -> void:
	var n := int(PIECE / STEP) + 1
	var pts := drive.sim.road(index * PIECE, STEP, n)
	p.index = index; p.x = pts[0]; p.z = pts[1]
	var rv := PackedVector3Array(); var rn := PackedVector3Array(); var ru := PackedVector2Array(); var ri := PackedInt32Array()
	var wv := PackedVector3Array(); var wn := PackedVector3Array(); var wi := PackedInt32Array()
	for i in n:
		var c := Vector3(pts[i * 4] - p.x, 0, pts[i * 4 + 1] - p.z)
		var r := Vector3(cos(pts[i * 4 + 2]), 0, sin(pts[i * 4 + 2]))
		var w := pts[i * 4 + 3]
		for side: float in [-1.0, 1.0]:
			var at := c + r * side * w
			rv.append(at); rn.append(Vector3.UP); ru.append(Vector2(side * w, i * STEP))
			wv.append(at); wv.append(at + Vector3(0, 0.9, 0)); wn.append(-r * side); wn.append(-r * side)
		if i:
			var a := (i - 1) * 2
			ri.append_array([a, a + 2, a + 1, a + 1, a + 2, a + 3])
			for o: int in [a * 2, a * 2 + 2]: wi.append_array([o, o + 1, o + 4, o + 1, o + 5, o + 4])
		if i % 6 == 3:
			var side := -1.0 if (i / 6) % 2 else 1.0
			p.lamps[i / 6].position = c + r * side * (w - 1.5) + Vector3(0, 9, 0)
	for set: Array in [[p.road, rv, rn, ru, ri], [p.wall, wv, wn, null, wi]]:
		var arrays := []; arrays.resize(Mesh.ARRAY_MAX)
		arrays[Mesh.ARRAY_VERTEX] = set[1]; arrays[Mesh.ARRAY_NORMAL] = set[2]; arrays[Mesh.ARRAY_TEX_UV] = set[3]; arrays[Mesh.ARRAY_INDEX] = set[4]
		set[0].clear_surfaces(); set[0].add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)

## A simple driver for test runs: flat out, keeps to the middle.
func _robot() -> PackedFloat64Array:
	var v := drive.now
	var p := drive.sim.road(v[Driving.S] + v[Driving.SPEED] * 0.5, 1.0, 1)
	var e := v[Driving.D] + sin(v[Driving.YAW] - p[2]) * v[Driving.SPEED] * 0.5
	return PackedFloat64Array([0.0 if absf(e) < 0.8 else -signf(e), 1, 0, 0, 0, 0, 0, 0])

func _measure(dt: float) -> void:
	clock += dt
	var t := Time.get_ticks_usec()
	if last and clock > 3.0:
		times.append((t - last) / 1000.0)
		if t - last > 17500: late.append("%.2fs %.0fms%s" % [clock, (t - last) / 1000.0, " new piece" if built else ""])
	built = 0
	last = t
	if clock < auto: return
	auto = -1.0
	if times.is_empty(): times.append(dt * 1000.0)
	times.sort()
	var sum := 0.0
	for x in times: sum += x
	print("RESULT frames %d mean %.2f ms, 99%% %.2f ms, worst %.2f ms, over 17.5 ms %d, mph %.1f, s %.0f, driver %s, %s, picture %s" % [times.size(), sum / times.size(), times[int(times.size() * 0.99)], times[-1],
		Array(times).filter(func(x: float) -> bool: return x > 17.5).size(), drive.now[Driving.SPEED] * 2.236936, drive.now[Driving.S], RenderingServer.get_current_rendering_driver_name(), RenderingServer.get_video_adapter_name(), get_viewport().get_visible_rect().size])
	print("LATE ", ", ".join(late))
	if shot:
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png(shot)
	get_tree().quit()
