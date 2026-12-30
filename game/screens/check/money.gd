extends SceneTree
## Asks the money and garage rules the same questions the browser's own code answered (tools/sound/shop.mjs) and compares.
## Godot --headless --path game -s res://screens/check/money.gd -- <folder>

var worst := 0.0
var wrong := 0

func near(a: float, b: float, what: String) -> void:
	var d := absf(a - b) / maxf(1.0, absf(b)); worst = maxf(worst, d)
	if d > 1e-9: miss("%s: %s, browser %s" % [what, a, b])
func miss(text: String) -> void:
	wrong += 1
	if wrong < 10: print("  different: ", text)
func done(what: String) -> void: print(what, ": largest difference ", worst, ", ", wrong, " wrong"); bad += wrong; worst = 0.0; wrong = 0
var bad := 0

func state(b: Bank, want: Dictionary, what: String) -> void:
	near(b.money, want.money, what + " money"); near(b.earned, want.earned, what + " earned")
	if b.owned.keys() != want.owned: miss(what + " owned")
	if b.fitted != want.fitted: miss("%s fitted %s, browser %s" % [what, b.fitted, want.fitted])
	if b.wearing != want.wearing: miss(what + " wearing")

func _init() -> void:
	var dir := OS.get_cmdline_user_args()[0]; var all: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(dir + "/money.json"))
	for c in all.builds:
		var fitted := {}
		for f in c.fitted: fitted[f[0]] = f[1]
		var b := Shop.build(c.id, fitted, c.preview); var n := Shop.numbers(b); var m := Shop.measure(b)
		for k in c.car:
			if k == "name": continue
			if c.car[k] is Array: for i in c.car[k].size(): near(n[k][i], c.car[k][i], k)
			else: near(n[k], c.car[k], "%s %s %s" % [c.id, k, fitted])
		for k in c.stats: near(m[k], c.stats[k], "bar " + k)
	done("%d cars with parts, all numbers and bars" % all.builds.size())
	var file := "user://check-money.json"; var steps := 0
	for visit in all.visits:
		DirAccess.remove_absolute(file); var b := Bank.new(file)
		for s in visit:
			var out: Variant = null
			match s[0]:
				"earn": b.earn(s[1])
				"charge": out = b.charge(s[1])
				"remove": b.remove(s[1])
				"save": b.save()
				"reload": b.save(); b = Bank.new(file)
				_: out = b.call(s[0], s[1])
			if out != s[2]: miss("%s %s gave %s, browser %s" % [s[0], s[1], out, s[2]])
			state(b, s[3], s[0]); steps += 1
	DirAccess.remove_absolute(file); done("%d steps in the shop, saved and loaded" % steps)
	for f in all.files: var b := Bank.new(); b.read(f[0]); state(b, f[1], f[0])
	done("%d broken or cheated files" % all.files.size())
	for d in all.drives:
		var rows := FileAccess.get_file_as_bytes(dir + "/money-%s.f64" % d.id).to_float64_array(); var b := Bank.new(); b.earn(500.0); var e := Earner.new(b); var at := 0; var now := [0]; var heard := []
		e.event.connect(func(k, n): heard.append([float(now[0]), k, n]))
		for i in int(d.steps):
			var r := rows.slice(at, at + 20); var n := int(r[11]); at += 20 + n * 4; now[0] = i
			if r[12] >= 0.0: near(e.repair(last_hurt), r[12], "repair"); near(b.charge(r[12]), r[13], "charge"); e.reset()
			last_hurt = r[14]
			e.step(r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7] > 0.5, r[8] > 0.5, r[9], PackedFloat32Array(Array(rows.slice(at - n * 4, at))), 0, n, 1.0 / 120.0)
			near(b.money, r[15], "money at step %d" % i); near(e.chain, r[16], "chain"); near(e.left, r[17], "left"); near(e.drift, r[18], "drift"); near(e.multiplier(), r[19], "times")
		if heard.size() != d.events.size(): miss("payments")
		else: for i in heard.size(): if heard[i] != d.events[i]: miss("payment %s, browser %s" % [heard[i], d.events[i]])
		near(e.best, d.best, "best"); done("drive %s, %d steps, %d payments, ends with $%.2f" % [d.id, d.steps, heard.size(), b.money])
	print("ALL THE SAME" if bad == 0 else "NOT the same"); quit(0 if bad == 0 else 1)
var last_hurt := 0.0
