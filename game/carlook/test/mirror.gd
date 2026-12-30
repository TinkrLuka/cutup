extends Node3D
## Are the sides of the mirrored street the right way round? Small lamps in twelve known directions must be found at those directions in the finished cube.
func _ready() -> void:
	var m := CarMirror.new(); add_child(m); var ways: Array[Vector3] = []; var at := Vector3(3, 1, -7); var r := RandomNumberGenerator.new(); r.seed = 5
	var eye := Camera3D.new(); eye.cull_mask = 1; add_child(eye); eye.make_current()
	for i in 12:
		var d := Vector3(r.randf_range(-1, 1), r.randf_range(-1, 1), r.randf_range(-1, 1)).normalized(); ways.append(d)
		var o := MeshInstance3D.new(); o.mesh = SphereMesh.new(); var s := StandardMaterial3D.new(); s.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; s.albedo_color = Color(float(i + 1) / 13, 0, 0).linear_to_srgb(); o.material_override = s; o.position = at + d * 10; o.layers = 4; add_child(o)
	for i in 8: m.draw(at); await RenderingServer.frame_post_draw
	var bad := 0
	for i in 12:
		var d := ways[i]; var a := d.abs(); var side := (0 if d.x > 0 else 1) if a.x > a.y and a.x > a.z else (2 if d.y > 0 else 3) if a.y > a.z else (4 if d.z > 0 else 5); var most := maxf(a.x, maxf(a.y, a.z))
		var uv: Vector2 = [Vector2(-d.z, -d.y), Vector2(d.z, -d.y), Vector2(d.x, d.z), Vector2(d.x, -d.z), Vector2(d.x, -d.y), Vector2(-d.x, -d.y)][side] / most * 0.5 + Vector2(0.5, 0.5)
		for l: int in [0, 2]:
			var n := 256 >> l; var b: PackedByteArray = (RenderingServer.get_rendering_device() as RenderingDevice).texture_get_data(m._copy._parts[side * 9 + l], 0)
			var got := b.decode_half((int(uv.y * n) * n + int(uv.x * n)) * 8); if absf(got - float(i + 1) / 13) > 0.05: bad += 1; print("lamp ", i, " side ", side, " level ", l, " wanted ", float(i + 1) / 13, " got ", got)
	print("MIRROR ", "right" if bad == 0 else "WRONG %d" % bad); get_tree().quit()
