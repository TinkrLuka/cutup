extends Node3D
## Draws one triangle with every car shader, so mistakes in them show up as messages.
func _ready() -> void:
	CarNumbers.begin()
	var eye := Camera3D.new(); eye.position = Vector3(0, 0, 9); add_child(eye); eye.make_current()
	var n := 0
	for f in DirAccess.get_files_at("res://carlook/shaders"):
		if not f.ends_with(".gdshader"): continue
		var m := MeshInstance3D.new(); m.mesh = QuadMesh.new(); m.position = Vector3(n % 10 - 5, n / 10 - 4, 0); n += 1
		var s := ShaderMaterial.new(); s.shader = load("res://carlook/shaders/" + f); m.material_override = s; add_child(m)
		if s.shader.get_shader_uniform_list().is_empty(): print("BAD ", f)
	for i in 8: await get_tree().process_frame
	print("SHADERS ", n); get_tree().quit()
