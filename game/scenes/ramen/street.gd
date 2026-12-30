extends Node3D
# The ramen street at half past three in the morning, a place to judge light and materials. Nothing here changes how the car drives.
# Real lights: the shop's window and the two nearest street lamps (all three with shadows); the sign and three small ones touch only the car.
# Everything else is stored light (see surface.gdshaderinc). Shots: tools/unseen.py -- scenes/ramen/street.tscn is started with  -- --shots <folder>
const W := 1.0 / 39.478 # watts of the light calculation -> strength here
const WARM := Color(1, .70, .40); const SIGN := Color(.62, .88, .90); const LED := Color(.80, .90, 1); const VEND := Color(.86, .93, 1)
const CAR := 2 # layer that only the car is on
const VIEWS := {"street": [Vector3(-10.6, 1.7, 5.2), Vector3(8, 1.75, 3.5), 52.0], "shop": [Vector3(2.6, 1.5, 7.6), Vector3(3.5, 2.1, 0), 62.0], "car": [Vector3(4.3, 1.0, 6.7), Vector3(10.2, .35, 2.6), 50.0], "back": [Vector3(14.6, .95, 6.1), Vector3(8.0, .55, 2.6), 50.0], "far": [Vector3(27, 1.6, 5.4), Vector3(4, 2.1, 3.2), 50.0], "things": [Vector3(-6.9, 1.35, 3.6), Vector3(-3.6, .8, 1.0), 48.0], "ground": [Vector3(6.0, .7, 6.4), Vector3(9.6, .1, 4.0), 55.0]}
var env: Environment
func _ready() -> void:
	RenderingServer.global_shader_parameter_set("ramen_stored", 1.0)
	var vp := get_viewport(); vp.positional_shadow_atlas_size = 8192; vp.positional_shadow_atlas_quad_0 = Viewport.SHADOW_ATLAS_QUADRANT_SUBDIV_1; vp.positional_shadow_atlas_quad_1 = Viewport.SHADOW_ATLAS_QUADRANT_SUBDIV_1; vp.positional_shadow_atlas_quad_2 = Viewport.SHADOW_ATLAS_QUADRANT_SUBDIV_1; vp.positional_shadow_atlas_quad_3 = Viewport.SHADOW_ATLAS_QUADRANT_SUBDIV_1
	RenderingServer.positional_soft_shadow_filter_set_quality(RenderingServer.SHADOW_QUALITY_SOFT_MEDIUM)
	vp.msaa_3d = Viewport.MSAA_4X; vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_METALFX_SPATIAL; vp.scaling_3d_scale = .75; vp.use_debanding = true
	for f in ["street", "glass"]:
		var i := MeshInstance3D.new(); i.name = f; i.mesh = load("res://scenes/ramen/made/%s.res" % f); add_child(i)
	lights(); car(); air(); mirrors(); near_car()
	var a := OS.get_cmdline_user_args(); var k := a.find("--shots")
	if a.has("--cost"): cost()
	elif k >= 0: shots(a[k + 1], a[k + 2].split(",") if a.size() > k + 2 else PackedStringArray(["street", "shop", "car"]))
func spot(at: Vector3, to: Vector3, w: float, c: Color, angle: float, layer := 0xFFFFF, shadow := true) -> SpotLight3D:
	var l := SpotLight3D.new(); add_child(l); l.position = at; l.look_at(at + to, Vector3.UP if absf(to.y) < .9 else Vector3.RIGHT); l.light_energy = w * W; l.light_color = lin(c); l.spot_angle = angle / 2.0; l.spot_angle_attenuation = .55 if angle > 130 else 1.3; l.spot_attenuation = 2.0; l.spot_range = 18
	l.shadow_enabled = shadow; l.light_size = 0.0; l.shadow_bias = .03; l.shadow_normal_bias = 1.0; l.light_cull_mask = layer; l.light_bake_mode = Light3D.BAKE_DISABLED; return l
func lin(c: Color) -> Color: return c.linear_to_srgb() # lamp colours are given in linear light, the engine wants them as screen colours
func dot(at: Vector3, w: float, c: Color, layer := CAR) -> void:
	var l := OmniLight3D.new(); add_child(l); l.position = at; l.light_energy = w * W; l.light_color = lin(c); l.omni_attenuation = 2.0; l.omni_range = 7; l.light_cull_mask = layer; l.light_size = .1
func lights() -> void:
	var s := AreaLight3D.new(); add_child(s); s.name = "sign"; s.position = Vector3(3.3, 3.66, .30); s.look_at(s.position + Vector3(0, 0, 1)); s.area_size = Vector2(6.4, 1.0); s.area_range = 11; s.area_attenuation = 2.0; s.area_normalize_energy = true; s.light_energy = 26.0 / (PI * PI); s.light_color = lin(SIGN); s.light_cull_mask = CAR
	spot(Vector3(3.3, 2.35, .14), Vector3(0, -.42, 1), 170, WARM, 120).name = "window"
	spot(Vector3(20.8, 5.15, 2.75), Vector3.DOWN, 230, LED, 150).name = "lampA"
	spot(Vector3(-2.0, 5.15, 6.43), Vector3.DOWN, 230, LED, 150).name = "lampB"
	dot(Vector3(4.2, 2.44, .40), 26, WARM); dot(Vector3(-4.45, 1.15, 1.1), 10, VEND); dot(Vector3(24.7, 2.2, -.7), 22, Color(1, .84, .62))
func car() -> void:
	var c: Node3D = load("res://cars/rx7-standin.glb").instantiate(); add_child(c); c.name = "car"
	var b := AABB(); var first := true
	for m: MeshInstance3D in c.find_children("*", "MeshInstance3D", true, false):
		var q := (c.global_transform.affine_inverse() * m.global_transform) * m.get_aabb(); b = q if first else b.merge(q); first = false; m.layers = CAR
	c.rotation.y = PI / 2 if b.size.z > b.size.x else 0.0
	print("car ", b); c.position = Vector3(9.4, -.12 - b.position.y, 2.95)
	RenderingServer.global_shader_parameter_set("ramen_car", Vector4(c.position.x, -.12, c.position.z, c.rotation.y))
func air() -> void:
	env = Environment.new(); var w := WorldEnvironment.new(); w.environment = env; add_child(w)
	var sky := Sky.new(); var m := ShaderMaterial.new(); m.shader = load("res://scenes/ramen/night.gdshader"); sky.sky_material = m; sky.radiance_size = Sky.RADIANCE_SIZE_128; sky.process_mode = Sky.PROCESS_MODE_QUALITY
	env.sky = sky; env.background_mode = Environment.BG_SKY; env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; env.ambient_light_color = Color(.75, .80, .85); env.ambient_light_energy = .010; env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_AGX; env.tonemap_exposure = pow(2, 2.75)
	env.ssao_enabled = false; env.ssao_radius = .9; env.ssao_intensity = 1.6; env.ssao_light_affect = .0
	env.ssr_enabled = false; env.ssr_max_steps = 64; env.ssr_fade_in = .1; env.ssr_fade_out = 2.0; env.ssr_depth_tolerance = .3
	env.glow_enabled = true; env.glow_intensity = .10; env.glow_strength = .9; env.glow_bloom = 0.0; env.glow_hdr_threshold = 1.0; env.glow_blend_mode = Environment.GLOW_BLEND_MODE_ADDITIVE
func mirrors() -> void: # what glossy things see of the street
	for x in [-26.0, 4.0, 34.0]:
		for who in [1, CAR]: # the car also takes its soft light from them; the street has its stored light for that
			var p := ReflectionProbe.new(); add_child(p); p.size = Vector3(30, 7.4, 9.2); p.position = Vector3(x, 3.55, 4.0); p.origin_offset = Vector3(0, -2.0, .4); p.box_projection = true; p.ambient_mode = ReflectionProbe.AMBIENT_DISABLED if who == 1 else ReflectionProbe.AMBIENT_ENVIRONMENT; p.reflection_mask = who
			p.update_mode = ReflectionProbe.UPDATE_ONCE; p.blend_distance = .5; p.max_distance = 60; p.cull_mask = 1; p.enable_shadows = true
func near_car() -> void: # lamps and mirrors that are only for the car sleep while it is far away: they would cost time on the whole screen
	var at: Vector3 = get_node("car").position
	for l in find_children("*", "Light3D", true, false):
		if l.light_cull_mask == CAR: l.visible = l.position.distance_to(at) < (13.0 if l is AreaLight3D else 8.5)
	for p in find_children("*", "ReflectionProbe", true, false):
		if p.reflection_mask == CAR: p.visible = absf(p.position.x - at.x) < p.size.x / 2 + 2.2
func look(v: String) -> Camera3D:
	var c := Camera3D.new(); add_child(c); c.position = VIEWS[v][0]; c.look_at(VIEWS[v][1]); c.fov = VIEWS[v][2]; c.near = .08; c.far = 200; c.keep_aspect = Camera3D.KEEP_WIDTH; c.fov = VIEWS[v][2] * 1.35; c.make_current(); return c
func shots(to: String, which: PackedStringArray) -> void:
	var vp := get_viewport(); RenderingServer.viewport_set_measure_render_time(vp.get_viewport_rid(), true); DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	for v in which:
		look(v)
		for i in 40: await get_tree().process_frame
		var g := 0.0; var t := Time.get_ticks_usec()
		for i in 60: await get_tree().process_frame; g += RenderingServer.viewport_get_measured_render_time_gpu(vp.get_viewport_rid())
		print("%s frame %.2f ms, graphics chip %.2f ms, size %s, draws %d" % [v, (Time.get_ticks_usec() - t) / 60000.0, g / 60, vp.get_texture().get_size(), RenderingServer.viewport_get_render_info(vp.get_viewport_rid(), RenderingServer.VIEWPORT_RENDER_INFO_TYPE_VISIBLE, RenderingServer.VIEWPORT_RENDER_INFO_DRAW_CALLS_IN_FRAME)])
		vp.get_texture().get_image().save_png(to.path_join(v + ".png"))
	get_tree().quit()
func ms(n := 30) -> float: # time of the graphics chip per picture
	var vp := get_viewport().get_viewport_rid()
	for i in 8: await get_tree().process_frame
	var all := PackedFloat32Array()
	for i in n: await get_tree().process_frame; all.append(RenderingServer.viewport_get_measured_render_time_gpu(vp))
	all.sort(); return all[n / 5]
func cost() -> void: # what a change is worth: every one is switched on and off again, three times, best time counts
	var vp := get_viewport(); RenderingServer.viewport_set_measure_render_time(vp.get_viewport_rid(), true); DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED); look("car")
	var pr: Array = find_children("*", "ReflectionProbe", true, false); var spots: Array = find_children("*", "SpotLight3D", true, false); var dots: Array = find_children("*", "OmniLight3D", true, false); var mats := []; var code := {}
	for m in ["street", "glass"]:
		var q: Mesh = get_node(m).mesh
		for i in q.get_surface_count(): mats.append(q.surface_get_material(i))
	for m in mats: code[m.shader] = m.shader.code
	var swap := func(from: String, to: String, on: bool): for sh in code: sh.code = code[sh].replace(from, to) if on else code[sh]
	var tries := {"no glow": func(on): env.glow_enabled = not on, "no mirrors for the car": func(on): for p in pr: p.visible = not (on and p.reflection_mask == CAR), "no mirrors": func(on): for p in pr: p.visible = not on, "simple shadows": func(on): RenderingServer.positional_soft_shadow_filter_set_quality(RenderingServer.SHADOW_QUALITY_SOFT_LOW if on else RenderingServer.SHADOW_QUALITY_SOFT_MEDIUM),
		"no shadows": func(on): for l in spots: l.shadow_enabled = not on, "no spots": func(on): for l in spots: l.visible = not on, "no car lights": func(on): get_node("sign").visible = not on; for l in dots: l.visible = not on, "simple diffuse": func(on): swap.call("shader_type spatial;", "shader_type spatial;\nrender_mode diffuse_lambert;", on),
		"no anisotropy": func(on): swap.call("_mipmap_anisotropic", "_mipmap", on), "msaa off": func(on): vp.msaa_3d = Viewport.MSAA_DISABLED if on else Viewport.MSAA_2X, "msaa 4": func(on): vp.msaa_3d = Viewport.MSAA_4X if on else Viewport.MSAA_2X, "no metalfx": func(on): vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR if on else Viewport.SCALING_3D_MODE_METALFX_SPATIAL, "no car": func(on): get_node("car").visible = not on}
	await ms(50)
	for n in tries:
		var a := 1e9; var b := 1e9
		for r in 2: a = minf(a, await ms(12)); tries[n].call(true); b = minf(b, await ms(12)); tries[n].call(false)
		print("+ %-24s %.1f -> %.1f ms" % [n, a, b])
	get_tree().quit()
