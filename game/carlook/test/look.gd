extends Control
## The cars alone in the dark, in the light of one real spot of the road, to hold against the same picture of the browser game.
##   python3 tools/cars/unseen.py res://carlook/test/look.tscn --size 1280x720 -- --shots=<file made by tools/cars/compare.mjs> --out=<folder>
## The browser's camera, light and mirrored street come from test data; every picture is `raw` light, then the film curve of the browser, nothing else.

var view := SubViewport.new()
var eye := Camera3D.new()
var flat := Node3D.new()
var cars: Node3D
var light: Dictionary
var args := {}

func _ready() -> void:
	for a in OS.get_cmdline_user_args(): args[a.trim_prefix("--").get_slice("=", 0)] = a.get_slice("=", 1)
	var began := Time.get_ticks_msec(); light = CarLook.shape("../test/light")
	view.size = Vector2i(1280, 720); view.use_hdr_2d = true; view.msaa_3d = Viewport.MSAA_4X; view.render_target_update_mode = SubViewport.UPDATE_ALWAYS; view.own_world_3d = true
	view.anisotropic_filtering_level = Viewport.ANISOTROPY_8X
	add_child(view); view.add_child(eye); view.add_child(flat); eye.near = 0.12; eye.far = 2600
	var plain := Environment.new(); plain.background_mode = Environment.BG_COLOR; plain.background_color = Color(0.02, 0.02, 0.02).linear_to_srgb(); plain.tonemap_mode = Environment.TONE_MAPPER_LINEAR; eye.environment = plain
	var screen := TextureRect.new(); screen.texture = view.get_texture(); screen.size = Vector2(1280, 720); var film := ShaderMaterial.new(); film.shader = load("res://carlook/test/film.gdshader"); screen.material = film; add_child(screen)
	cars = load("res://carlook/cars.tscn").instantiate(); flat.add_child(cars)
	# the tilt of the flat world at that spot, from where the car stood
	var m: PackedFloat32Array = light.place; var place := Transform3D(Vector3(m[0], m[1], m[2]), Vector3(m[4], m[5], m[6]), Vector3(m[8], m[9], m[10]), Vector3(m[12], m[13], m[14]))
	var n: Dictionary = light.numbers; var yaw := atan2(n.s_ahead[0], -n.s_ahead[1])
	flat.transform = place * Transform3D(Basis(Vector3.UP, -yaw), Vector3(n.s_car[0], 0, n.s_car[1])).affine_inverse()
	print("loaded in ", Time.get_ticks_msec() - began, " ms")
	for shot: Dictionary in JSON.parse_string(FileAccess.get_file_as_string(args.shots)): await _take(shot, yaw, place)
	get_tree().quit()

func _state(shot: Dictionary, yaw: float) -> Dictionary:
	var n: Dictionary = light.numbers; var p := PackedFloat64Array(); p.resize(53); p[0] = n.s_car[0]; p[1] = n.s_car[1]; p[2] = yaw; p[11] = light.s; p[12] = n.s_at[0]; p[14] = 3; p[49] = n.s_floor; p[52] = yaw
	for k: String in shot.get("player", {}): p[int(k)] = shot.player[k]
	var lamps := []; for l: Dictionary in light.lamps: lamps.append({ position = Vector3(l.at[0], l.at[1], l.at[2]), colour = Color(l.light[0], l.light[1], l.light[2]), strength = 1.0 })
	var v := func(l: Array) -> Array: return l.map(func(a: Array) -> Vector3: return Vector3(a[0], a[1], a[2]))
	return { player = p, driving = shot.get("car", "rx7"), cars = PackedFloat32Array(shot.get("rows", [])), impacts = PackedFloat32Array(), rubs = PackedFloat32Array(), scrapes = PackedFloat32Array(), events = {},
		world = { siren = shot.has("siren"), time = shot.get("time", 0.0), light = PackedFloat32Array(shot.get("light", [])), sim_dt = 1.0 / 60, lamps = lamps, caught = v.call(light.caught), caught_soft = v.call(light.caughtSoft), edge = n.s_streetSize[0], lamp_height = n.s_streetSize[1], glare = n.s_glareMost, camera = eye.global_transform } }

func _take(shot: Dictionary, yaw: float, place: Transform3D) -> void:
	var spot := func(a: Array) -> Vector3: return place * Vector3(a[0], a[1], a[2])
	eye.fov = shot.fov; eye.look_at_from_position(spot.call(shot.eye), spot.call(shot.to), Vector3.UP)
	var s := _state(shot, yaw); cars.car.visible = not shot.has("alone"); cars.choose(shot.get("car", "rx7"))
	for i in 31: s.world.time = shot.get("time", 0.5) - (30 - i) / 60.0; cars.show_state(s, 1.0 / 60); if i > 27: await get_tree().process_frame
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("%s/%s-native.png" % [args.out, shot.name]); print("took ", shot.name)
