class_name CarLook
extends RefCounted
## Hands out the shapes, pictures and materials of the cars. Everything is loaded once and shared.

const DATA := "res://carlook/data/"
static var _table := {}
static var _pictures := {}
static var _made := {}
static var _uses := {}

static func shape(name: String) -> Dictionary:
	return (load(DATA + name + ".res") as CarShape).info

## a picture by the name the material table has for it
static func picture(name: String) -> Texture:
	if _pictures.has(name): return _pictures[name]
	var t: Texture
	if name.begins_with("res://"): t = load(name)
	elif name == "marks" or name == "black":
		var i := Image.create_empty(4, 4, false, Image.FORMAT_RGBA8); i.fill(Color(0, 0, 0, 0)); t = ImageTexture.create_from_image(i)
	else:
		var d := shape(name); var list: Array[Image] = []
		for b: PackedByteArray in d.list: list.append(Image.create_from_data(d.wide, d.high, d.mips, d.format, b))
		if d.kind == "flat": t = ImageTexture.create_from_image(list[0])
		else:
			t = Cubemap.new() if d.kind == "cube" else Texture2DArray.new()
			(t as ImageTextureLayered).create_from_images(list)
	_pictures[name] = t; return t

## the material called `name`; `own`: a copy nobody else changes
static func material(name: String, own := false) -> ShaderMaterial:
	if _table.is_empty(): CarNumbers.begin(); _table = shape("materials")
	if not own and _made.has(name): return _made[name]
	var d: Dictionary = _table[name]; var m := ShaderMaterial.new()
	m.shader = load("res://carlook/shaders/%s.gdshader" % d.shader); m.render_priority = clampi(d.order, -100, 100)
	for k: String in d.set: m.set_shader_parameter(k, picture(d.set[k]) if d.set[k] is String else d.set[k])
	m.set_meta("name", name)
	if not own: _made[name] = m
	return m

static func has(name: String) -> bool:
	if _table.is_empty(): CarNumbers.begin(); _table = shape("materials")
	return _table.has(name)
static func number(name: String, what: String) -> Variant: return _table[name].set.get(what)

## which extra numbers per corner a shader reads
static func uses(m: ShaderMaterial, what: String) -> bool:
	var s := m.shader.resource_path
	if not _uses.has(s): _uses[s] = m.shader.code
	return (_uses[s] as String).contains(what)

## Lists for a mesh in the way the shaders expect them: see tools/cars/convert.mjs for which number sits where.
static func arrays(d: Dictionary, m: ShaderMaterial) -> Array:
	var a := []; a.resize(Mesh.ARRAY_MAX)
	var at: PackedVector3Array = d.get("position", d.get("rest")); var n := at.size()
	a[Mesh.ARRAY_VERTEX] = at; a[Mesh.ARRAY_INDEX] = d.index
	if d.has("normal"): a[Mesh.ARRAY_NORMAL] = d.normal
	if d.get("uv", []).size() == n: a[Mesh.ARRAY_TEX_UV] = d.uv
	if d.get("paneAt", []).size() == n: a[Mesh.ARRAY_TEX_UV2] = d.paneAt
	if uses(m, "CUSTOM0"):
		var c := PackedFloat32Array(); c.resize(n * 3)
		var ao: PackedFloat32Array = d.get("_ao", d.get("core", PackedFloat32Array())); var cover: PackedFloat32Array = d.get("aCover", PackedFloat32Array())
		for i in ao.size(): c[i * 3] = ao[i]
		for i in cover.size(): c[i * 3 + 2] = cover[i]
		a[Mesh.ARRAY_CUSTOM0] = c
	if uses(m, "CUSTOM1"):
		var from: PackedVector3Array = d.own if d.has("own") else d.color if d.get("color", []).size() == n else at
		a[Mesh.ARRAY_CUSTOM1] = from.to_byte_array().to_float32_array()
	if uses(m, "COLOR") and d.get("color", []).size() == n:
		var c := PackedColorArray(); c.resize(n)
		for i in n: c[i] = Color(d.color[i].x, d.color[i].y, d.color[i].z)
		a[Mesh.ARRAY_COLOR] = c
	return a

const FLAGS := (Mesh.ARRAY_CUSTOM_RGB_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT) | (Mesh.ARRAY_CUSTOM_RGB_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT)
static func mesh(d: Dictionary, m: ShaderMaterial, grow := 0.0) -> ArrayMesh:
	var a := ArrayMesh.new(); a.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays(d, m), [], {}, FLAGS)
	a.surface_set_material(0, m)
	if grow > 0: a.custom_aabb = a.get_aabb().grow(grow)
	return a

static func node(mesh_: Mesh, layers := 1) -> MeshInstance3D:
	var o := MeshInstance3D.new(); o.mesh = mesh_; o.layers = layers; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; o.gi_mode = GeometryInstance3D.GI_MODE_DISABLED
	return o

## the soft round light of a lamp, always facing the eye
static func flare(colour: Vector3) -> MeshInstance3D:
	var q := QuadMesh.new(); q.size = Vector2.ONE; var o := node(q); var m := ShaderMaterial.new()
	m.shader = load("res://carlook/shaders/flare.gdshader"); m.render_priority = 4; m.set_shader_parameter("colour", colour); q.material = m; o.extra_cull_margin = 2.0
	return o
