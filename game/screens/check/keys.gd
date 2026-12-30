extends SceneTree
## Presses every key of the driving display and listens to what the screens ask the game for.
## Godot --headless --audio-driver Dummy --path game -s res://screens/check/keys.gd -- --test
var asked := []
var bad := 0
func _init() -> void: run.call_deferred()
func want(what: String, ok: bool) -> void:
	print("  ok   " if ok else "  BAD  ", what); bad += int(not ok)
func press(key: Key) -> void:
	asked.clear()
	for down in [true, false]: var e := InputEventKey.new(); e.physical_keycode = key; e.pressed = down; root.push_input(e)
func run() -> void:
	var s: Node = load("res://screens/screens.tscn").instantiate(); s.ask.connect(func(a, b): asked.append([a, b])); root.add_child(s)
	var p := PackedFloat64Array(); p.resize(53); p[16] = 8000; p[15] = 3000; p[14] = 2; p[13] = 30; p[11] = 500; p[19] = 1
	var state := { "player": p, "events": { "raged": 0, "downed": 0, "shock": 0.0 }, "world": { "sim_dt": 1.0 / 60.0 } }
	s.show_state(state, 1.0 / 60.0); s.bank.earn(1000.0)
	press(KEY_M); want("M turns the sound off", Choices.muted and asked == [["sound", false]] and s.hud._message == "Sound off"); press(KEY_M); want("M again, on", not Choices.muted)
	press(KEY_Q); want("Q: drift handling", asked[0] == ["handling", 1] and s.hud._message == "Drift car"); press(KEY_Q); want("Q again: grip", asked[0] == ["handling", 0])
	press(KEY_F); want("F without a police car", not Choices.siren and s.hud._message.begins_with("Only the police"))
	press(KEY_C); want("C: police car", asked.has(["car", 2]) and s.hud.live.car == "Police RX-7"); press(KEY_F); want("F: siren", Choices.siren and asked == [["siren", true]]); press(KEY_C); want("C back: siren off", not Choices.siren and asked.has(["car", 0]))
	press(KEY_V); want("V: rain", asked == [["rain", 1]] and s.hud._message == "Rain: on")
	press(KEY_H); want("H hides the list", not s.hud.help_on()); press(KEY_H); want("H shows it", s.hud.help_on())
	p[33] = 0.5; s.show_state(state, 1.0 / 60.0); var money: float = s.bank.money; press(KEY_R); want("R: reset, repair costs $%d" % (money - s.bank.money), asked[0] == ["reset", 20.0] and money - s.bank.money == 30.0)
	p[33] = 1.0; p[34] = 1.0; s.show_state(state, 1.0 / 60.0); want("wreck message stays", s.hud._message.begins_with("Your car is wrecked") and s.hud._toast.is_on()); press(KEY_R); p[33] = 0.0; p[34] = 0.0
	press(KEY_ESCAPE); want("Esc: pause", s.menu.open == "pause" and asked == [["pause", true]] and not s.hud.visible); press(KEY_R); want("R does nothing in the menu", asked.is_empty()); press(KEY_ESCAPE); want("Esc: back", s.menu.open == "" and asked == [["pause", false]] and s.hud.visible)
	var cars := PackedFloat32Array(); cars.resize(130 * 24); cars[4 * 24 + 23] = 3; cars[4 * 24 + 8] = 400; state.cars = cars; state.events.raged = 5; s.show_state(state, 1.0 / 60.0); want("angry driver message", s.hud._message == "Psycho behind you"); state.events.raged = 0
	money = s.bank.money
	for i in 30: p[11] += 1.0; p[13] = 60; state.passes = PackedFloat32Array([1, 0.4, 25, 1]) if i == 10 else PackedFloat32Array(); s.show_state(state, 1.0 / 60.0)
	want("near miss pays: " + s.hud._pay_text, s.earner.chain == 1 and s.bank.money > money + 10.0 and s.hud._pay_text.begins_with("Near miss"))
	print("ALL GOOD" if bad == 0 else "%d BAD" % bad); s.free(); quit(bad)
