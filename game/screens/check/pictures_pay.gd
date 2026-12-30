extends SceneTree
## The game tells the screens the state once a picture, the money rules count 120 steps a second. How far off is the pay
## when the steps in between are worked out? Godot --headless --path game -s res://screens/check/pictures_pay.gd -- <folder> --test
func _init() -> void: run.call_deferred()
func run() -> void:
	var dir := OS.get_cmdline_user_args()[0]; var all: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(dir + "/money.json"))
	for d in all.drives:
		var rows := FileAccess.get_file_as_bytes(dir + "/money-%s.f64" % d.id).to_float64_array(); var s: Node = load("res://screens/screens.tscn").instantiate(); root.add_child(s); s.bank.earn(500.0); var paid := [0, 0.0]; s.earner.event.connect(func(_k, n): paid[0] += 1; paid[1] += n)
		var p := PackedFloat64Array(); p.resize(53); var passes := PackedFloat32Array(); var shock := 0.0; var hit := 0.0; var at := 0; var end := 0.0; var hurt := 0.0
		for i in int(d.steps):
			var r := rows.slice(at, at + 20); var n := int(r[11]); at += 20; passes.append_array(PackedFloat32Array(Array(rows.slice(at, at + n * 4)))); at += n * 4; end = r[15]
			if r[12] >= 0.0: s.bank.charge(s.earner.repair(hurt)); s.reset()
			hurt = r[14]; shock = maxf(shock, r[9]); hit = maxf(hit, r[6])
			if i % 2 == 0: continue
			p[11] = r[0]; p[13] = r[1]; p[21] = r[2]; p[31] = hit; p[34] = r[7]; p[43] = r[8]
			s._s = r[0]; s._earn({ "passes": passes, "events": { "shock": shock } }, p, 1.0 / 60.0); passes = PackedFloat32Array(); shock = 0.0; hit = 0.0
		print("%-6s browser: %d payments, ends with $%.2f    from pictures: %d payments, ends with $%.2f" % [d.id, d.events.size(), end, paid[0], s.bank.money]); s.free()
	quit()
