extends SceneTree
# Builds the mesh of the ramen street from made/street.bin (written by the Blender scripts, not in this repo; the finished street.res is).  godot --headless --path game -s scenes/ramen/make.gd
const D := "res://scenes/ramen/"
func _init() -> void:
	var list: Array = JSON.parse_string(FileAccess.get_file_as_string(D + "made/street.json")); var b := FileAccess.get_file_as_bytes(D + "made/street.bin")
	var tiles: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(D + "tex/tiles.json")); var mesh := ArrayMesh.new(); var glass := ArrayMesh.new()
	var light := load(D + "made/light.exr"); var dirt := load(D + "tex/dirt.png")
	for s: Dictionary in list:
		var n := int(s.verts); var at := int(s.at); var A := []; A.resize(Mesh.ARRAY_MAX)
		A[Mesh.ARRAY_VERTEX] = b.slice(at, at + n * 12).to_vector3_array(); at += n * 12
		A[Mesh.ARRAY_NORMAL] = b.slice(at, at + n * 12).to_vector3_array(); at += n * 12
		A[Mesh.ARRAY_TEX_UV] = b.slice(at, at + n * 8).to_vector2_array(); at += n * 8
		A[Mesh.ARRAY_TEX_UV2] = b.slice(at, at + n * 8).to_vector2_array(); at += n * 8
		A[Mesh.ARRAY_COLOR] = b.slice(at, at + n * 16).to_color_array(); at += n * 16
		A[Mesh.ARRAY_CUSTOM0] = b.slice(at, at + n * 16).to_float32_array(); at += n * 16
		A[Mesh.ARRAY_INDEX] = b.slice(at, at + int(s.index) * 4).to_int32_array()
		var kind: String = s.name.get_slice(":", 0); var what: String = s.name.get_slice(":", 1); var m := ShaderMaterial.new(); var file := "plain"
		match kind:
			"scan":
				file = "photo"; var p := base(s.scan[0]); m.set_shader_parameter("c_map", load(D + "tex/" + p + "_c.jpg")); m.set_shader_parameter("n_map", load(D + "tex/" + p + "_n.jpg")); m.set_shader_parameter("r_map", load(D + "tex/" + p + "_r.jpg"))
				m.set_shader_parameter("size", Vector2.ONE * float(s.scan[3])); m.set_shader_parameter("tint", Vector3(s.tint[0], s.tint[1], s.tint[2]))
			"tiles":
				file = "photo"; m.set_shader_parameter("c_map", load(D + "tex/%s_c.png" % what)); m.set_shader_parameter("n_map", load(D + "tex/%s_n.png" % what)); m.set_shader_parameter("r_map", load(D + "tex/%s_r.png" % what)); m.set_shader_parameter("size", Vector2(tiles[what][0], tiles[what][1])); m.set_shader_parameter("dirty", 0.45)
			"road":
				file = "road"; var p := base(s.scan[0]); m.set_shader_parameter("c_map", load(D + "tex/" + p + "_c.jpg")); m.set_shader_parameter("n_map", load(D + "tex/" + p + "_n.jpg")); m.set_shader_parameter("r_map", load(D + "tex/" + p + "_r.jpg")); m.set_shader_parameter("wear", load(D + "tex/road.png"))
			"pic":
				var t: Texture2D = load(D + "tex/" + what + ".png"); file = "picture_cut" if t.get_image().detect_alpha() != Image.ALPHA_NONE else "picture"
				m.set_shader_parameter("picture", t); m.set_shader_parameter("rough", s.rough); m.set_shader_parameter("glow", s.emit)
			"glass": file = "window"
		m.shader = load(D + file + ".gdshader"); m.set_shader_parameter("light_map", light); m.set_shader_parameter("dirt", dirt); m.resource_name = s.name
		if kind == "darkglass": m.set_shader_parameter("dark", true)
		var to := glass if kind == "glass" else mesh
		to.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A, [], {}, Mesh.ARRAY_CUSTOM_RGBA_HALF << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT if false else Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT)
		to.surface_set_material(to.get_surface_count() - 1, m); to.surface_set_name(to.get_surface_count() - 1, s.name)
	print(ResourceSaver.save(mesh, D + "made/street.res"), ResourceSaver.save(glass, D + "made/glass.res")); quit()
func base(p: String) -> String: # the same short name copy.py gives the photographed surfaces
	var f := p.get_file().get_basename(); return p.get_base_dir().get_file() if f == "diff" else f.trim_suffix("_c").trim_suffix("_Color")
