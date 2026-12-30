class_name RoadView
extends Node3D
## The three roads as you see them: finished pieces put down where the driving code says, and the numbers their light needs.

const MADE := "res://roads/made/"
const PLACES := 8
const WET := 0.82
const SEEN := 1 # what the camera sees
const PUDDLE := 2 # what the wet road mirrors
const PAINT := 4 # what the paint of the cars mirrors

var stuff := {}
var pieces: Array[Dictionary] = []
var placed := {} # metre it starts at -> node
var sky := Node3D.new()
var shore := Node3D.new()
var ground := MeshInstance3D.new()
var lit: Array[ShaderMaterial] = []
var shores: Array[ShaderMaterial] = []

func _ready() -> void:
	var maps := {}
	for n in ["wear", "concrete", "asphalt", "inside"]: maps["p_" + n] = load("res://roads/pictures/%s.webp" % n)
	maps.p_signs = load(MADE + "signs.res")
	for n in [14, 8]:
		var stack := Texture2DArray.new()
		stack.create_from_images((load("%sphotos%d.res" % [MADE, n]) as Resource).get_meta("pictures"))
		maps["p_photos%d" % n] = stack
	# there is no town: no light in its streets, and its roads are 14 m away from everywhere
	for q in [["p_town", Color(0, 0, 0, 0)], ["p_field", Color(-14, 0, 0)]]:
		var none := Image.create_empty(4, 4, false, Image.FORMAT_RGBAH)
		none.fill(q[1])
		maps[q[0]] = ImageTexture.create_from_image(none)
	for file in ResourceLoader.list_directory("res://roads/shaders/"):
		if not file.ends_with(".gdshader"): continue
		var m := ShaderMaterial.new()
		m.shader = load("res://roads/shaders/" + file)
		var many := false
		for u: Dictionary in m.shader.get_shader_uniform_list():
			if maps.has(u.name): m.set_shader_parameter(u.name, maps[u.name])
			if u.name == "n_cars" or u.name == "n_tones": many = true
			if u.name == "n_lines": shores.append(m)
		if many: lit.append(m)
		stuff[file.get_basename()] = m
	for i in PLACES:
		var r: Resource = load("%spart%d.res" % [MADE, i])
		pieces.append({"kinds": r.get_meta("kinds"), "meshes": r.get_meta("meshes")})
	var far: Resource = load(MADE + "far.res")
	var kinds: Array = far.get_meta("kinds")
	for i in kinds.size():
		var m := _mesh(far.get_meta("meshes")[i], kinds[i].stuff)
		m.extra_cull_margin = 16000
		(sky if kinds[i].what == "sky" else shore).add_child(m)
	var plane := PlaneMesh.new()
	plane.size = Vector2(5000, 5000)
	ground.mesh = plane
	ground.material_override = stuff.ground
	ground.layers = SEEN | PUDDLE | PAINT
	ground.extra_cull_margin = 16000
	for n: Node3D in [sky, shore, ground]: add_child(n)
	var back := MeshInstance3D.new()
	var quad := QuadMesh.new()
	quad.size = Vector2.ONE
	back.mesh = quad
	var cloud := ShaderMaterial.new()
	cloud.shader = load("res://shaders/sky.gdshader")
	cloud.set_shader_parameter("p_wear", maps.p_wear)
	cloud.render_priority = -100
	back.material_override = cloud
	back.layers = SEEN | PUDDLE | PAINT
	back.extra_cull_margin = 16000
	back.ignore_occlusion_culling = true
	sky.add_child(back)
	for q in [["n_dots", 1.0], ["n_lamps", 1.0], ["n_heads", 1.0], ["n_side", -1.0], ["n_byPart", 1.0], ["n_wet", WET], ["n_street", Vector2(-1e6, -1e6)], ["n_neon", Vector3(0.3, 0.25, 0.36)], ["n_first", 0.0]]: share(q[0], q[1])

static func share(what: String, value: Variant) -> void:
	RenderingServer.global_shader_parameter_set(what, value)

func _mesh(mesh: Mesh, kind: String) -> MeshInstance3D:
	var m := MeshInstance3D.new()
	m.mesh = mesh
	m.material_override = stuff[kind]
	m.layers = SEEN if kind == "asphalt" else SEEN | PUDDLE | PAINT
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return m

func _lay(list: PackedFloat32Array) -> void:
	var here := {}
	for i in range(0, list.size(), 5):
		var s0 := list[i + 1]
		here[s0] = true
		if not placed.has(s0):
			var n := Node3D.new()
			var p := pieces[int(list[i])]
			for k in p.meshes.size():
				var kind: String = p.kinds[k].stuff
				var m := _mesh(p.meshes[k], kind)
				m.set_instance_shader_parameter("n_partStart", s0)
				n.add_child(m)
				if kind == "asphalt":
					var dry := _mesh(p.meshes[k], "plain")
					dry.layers = PAINT
					n.add_child(dry)
			add_child(n)
			placed[s0] = n
		placed[s0].transform = Transform3D(Basis(Vector3.UP, -list[i + 4]), Vector3(list[i + 2], 0, list[i + 3]))
	for s0: float in placed.keys():
		if not here.has(s0):
			placed[s0].queue_free()
			placed.erase(s0)

static func _fours(l: PackedFloat32Array, from: int, many: int) -> PackedVector4Array:
	return l.slice(from, from + many * 4).to_byte_array().to_vector4_array()

func show_frame(v: PackedFloat64Array, sim: CutupDrive, eye: Vector3, on: Vector3, up: Vector3) -> PackedFloat32Array:
	_lay(sim.list(Driving.List.PIECES))
	var l: PackedFloat32Array = sim.list(Driving.List.LIGHT)
	share("n_count", int(l[0]))
	share("n_time", fmod(v[Driving.CLOCK], 3600.0))
	share("n_half", v[Driving.EDGE])
	share("n_tunnel", Vector2(v[Driving.TUNNEL], v[Driving.TUNNEL + 1]))
	share("n_tube", Vector3(v[Driving.TUBE], v[Driving.TUBE + 1], v[Driving.TUBE + 2]))
	share("n_travel", v[Driving.TRAVEL])
	share("n_roadPlane", Vector4(up.x, up.y, up.z, up.dot(on)))
	share("n_shoreAt", Vector2(eye.x, eye.z))
	var cars := _fours(l, 1, 14)
	var sizes := _fours(l, 57, 14)
	var tones := _fours(l, 113, 5)
	for m in lit:
		m.set_shader_parameter("n_cars", cars)
		m.set_shader_parameter("n_sizes", sizes)
		m.set_shader_parameter("n_tones", tones)
	shore.visible = l[173] > 0.5
	if shore.visible:
		var lines := _fours(l, 174, 3)
		for m in shores: m.set_shader_parameter("n_lines", lines)
	sky.position = Vector3(eye.x, 0, eye.z)
	shore.position = sky.position
	ground.position = Vector3(eye.x, -0.12, eye.z)
	return l
