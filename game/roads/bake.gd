extends SceneTree
## Turns the numbers of tools/parts.mjs and tools/shaders.mjs into meshes and pictures for the engine:
##   Godot --headless --path game -s roads/bake.gd -- <folder of parts> <folder of shaders>
## Everything lands in roads/made/ and can be made again at any time.
const TO := "res://roads/made/"
const FAR := {"other19": "quay", "other20": "quay-lamps", "other21": "quay-land", "other22": "quay-houses"}

func _init() -> void:
	var from := OS.get_cmdline_user_args()
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(TO))
	var n := 0
	while FileAccess.file_exists("%s/%d.json" % [from[0], n]):
		part(from[0], n)
		n += 1
	far(from[1])
	photos(from[1], 14)
	photos(from[1], 8)
	var signs := Image.load_from_file(from[1] + "/signs.png")
	signs.convert(Image.FORMAT_RGBA8)
	signs.generate_mipmaps()
	ResourceSaver.save(ImageTexture.create_from_image(signs), TO + "signs.res", ResourceSaver.FLAG_COMPRESS)
	quit()

func part(folder: String, n: int) -> void:
	var told: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("%s/%d.json" % [folder, n]))
	var all := FileAccess.get_file_as_bytes("%s/%d.bin" % [folder, n])
	var meshes: Array[Mesh] = []
	var kinds: Array[Dictionary] = []
	for m: Dictionary in told.meshes:
		var lists := {}
		for k: String in m.attrs:
			var a: Dictionary = m.attrs[k]
			lists[k] = all.slice(int(a.at) * 4, (int(a.at) + int(a.n)) * 4).to_float32_array()
		var index := all.slice(int(m.index.at) * 4, (int(m.index.at) + int(m.index.n)) * 4).to_int32_array()
		meshes.append(shape(lists, index, int(m.many)))
		kinds.append({"stuff": m.stuff, "order": int(m.order)})
	var r := Resource.new()
	told.erase("meshes")
	r.set_meta("told", told)
	r.set_meta("kinds", kinds)
	r.set_meta("meshes", meshes)
	ResourceSaver.save(r, "%spart%d.res" % [TO, n], ResourceSaver.FLAG_COMPRESS)
	print("part ", n, " ", told.name, " ", meshes.size())

func far(folder: String) -> void:
	var r := Resource.new()
	var meshes: Array[Mesh] = []
	var kinds: Array[Dictionary] = []
	for m: Dictionary in JSON.parse_string(FileAccess.get_file_as_string(folder + "/far.json")):
		if not m.has("attrs"): continue
		var lists := {}
		for k: String in m.attrs: lists[k] = PackedFloat32Array(m.attrs[k].a)
		meshes.append(shape(lists, PackedInt32Array(m.index), 0, int(m.attrs.get("data", {"n": 4}).n)))
		kinds.append({"what": m.what, "stuff": FAR.get(m.stuff, m.stuff)})
	r.set_meta("kinds", kinds)
	r.set_meta("meshes", meshes)
	ResourceSaver.save(r, TO + "far.res", ResourceSaver.FLAG_COMPRESS)

func photos(folder: String, many: int) -> void:
	var list: Array[Image] = []
	for i in many:
		var p := Image.load_from_file("%s/photos%d-%d.png" % [folder, many, i])
		p.convert(Image.FORMAT_RGBA8)
		var glass := Image.load_from_file("%s/photos%d-%d-glass.png" % [folder, many, i])
		glass.convert(Image.FORMAT_RGBA8)
		var a := p.get_data()
		var g := glass.get_data()
		for k in range(0, a.size(), 4): a[k + 3] = g[k]
		p = Image.create_from_data(p.get_width(), p.get_height(), false, Image.FORMAT_RGBA8, a)
		p.generate_mipmaps()
		list.append(p)
	# without graphics a stack of pictures comes out empty: the game stacks them itself
	var r := Resource.new()
	r.set_meta("pictures", list)
	ResourceSaver.save(r, "%sphotos%d.res" % [TO, many], ResourceSaver.FLAG_COMPRESS)

func points(a: PackedFloat32Array) -> PackedVector3Array:
	return a.to_byte_array().to_vector3_array()

func shape(l: Dictionary, index: PackedInt32Array, many: int, data := 4) -> ArrayMesh:
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	var kind := 0
	if many: # a glow is a small square that always faces you: four corners in the same place
		var at := PackedVector3Array()
		var uv := PackedVector2Array()
		var tell := PackedFloat32Array()
		index = PackedInt32Array()
		for i in many:
			for q: Vector2 in [Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 1)]:
				at.append(Vector3(l.spot[i * 3], l.spot[i * 3 + 1], l.spot[i * 3 + 2]))
				uv.append(q)
				tell.append_array([l.glow[i * 3], l.glow[i * 3 + 1], l.glow[i * 3 + 2], l.wide[i]])
			index.append_array([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3])
		a[Mesh.ARRAY_VERTEX] = at
		a[Mesh.ARRAY_TEX_UV] = uv
		a[Mesh.ARRAY_CUSTOM0] = tell
		kind = Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT
	else:
		a[Mesh.ARRAY_VERTEX] = points(l.position)
		if l.has("normal"): a[Mesh.ARRAY_NORMAL] = points(l.normal)
		if l.has("uv"): a[Mesh.ARRAY_TEX_UV] = (l.uv as PackedFloat32Array).to_byte_array().to_vector2_array()
		for q in [["place", 0, 3], ["lean", 1, 3], ["info", 2, 4], ["data", 2, data], ["tint", 3, 3]]:
			if not l.has(q[0]): continue
			a[Mesh.ARRAY_CUSTOM0 + q[1]] = l[q[0]]
			kind |= (Mesh.ARRAY_CUSTOM_RGB_FLOAT if q[2] == 3 else Mesh.ARRAY_CUSTOM_RGBA_FLOAT) << (Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT + q[1] * Mesh.ARRAY_FORMAT_CUSTOM_BITS)
	# the front of a triangle is the other way round here
	for i in range(0, index.size(), 3):
		var keep := index[i + 1]
		index[i + 1] = index[i + 2]
		index[i + 2] = keep
	a[Mesh.ARRAY_INDEX] = index
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a, [], {}, kind)
	return mesh
