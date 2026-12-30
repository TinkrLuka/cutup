extends SceneTree
## Checks the way from the Rust code through the scene and the engine's mixer: no gaps, no crackle, even when the game
## stops for a moment. Nothing is played aloud: Dummy driver only.
## Godot --headless --audio-driver Dummy --path game -s res://sound/check.gd

func _init() -> void: run.call_deferred()

func run() -> void:
	if AudioServer.get_driver_name() != "Dummy": print("only with the Dummy driver"); quit(1); return
	var rate := AudioServer.get_mix_rate()
	# 1. the bridge gives the same samples as the bare Rust code
	var a := CutupSound.new(); a.start(48000.0)
	a.play(2, 1.0, 0.3, 0.0, 0.0)
	var car := PackedFloat64Array([25, 0, 0, 0.3, 2500, 8000, 0.3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 0, 3100, 3100, 3100, 3100])
	a.drive(car, 0.7, 1.0 / 60.0, 1.0)
	var direct := a.render(48000); var top := 0.0; var wrong := 0
	for v in direct: top = maxf(top, absf(v)); wrong += int(is_nan(v))
	print("direct: ", direct.size(), " samples, loudest ", snappedf(top, 0.001), ", broken ", wrong)
	# 2. through the scene, the mixer and the sound thread
	var bus := AudioEffectCapture.new(); bus.buffer_length = 8.0; AudioServer.add_bus_effect(0, bus)
	var sound: Node = load("res://sound/sound.tscn").instantiate(); root.add_child(sound)
	await process_frame
	print("mixer ", rate, " a second, output delay ", snappedf(AudioServer.get_output_latency() * 1000.0, 0.1), " ms, to next mix ", snappedf(AudioServer.get_time_to_next_mix() * 1000.0, 0.1), " ms")
	# the same steady car and a few events into both, so every single sample that arrives can be compared
	var p := PackedFloat64Array(); p.resize(58)
	p[13] = 25; p[14] = 3; p[15] = 2500; p[16] = 8000; p[23] = 0.3; p[24] = 0.3; p[17] = 0.4
	for i in 4: p[35 + i] = 0.4; p[54 + i] = 3100
	var state := { "player": p }
	sound.show_state(state, 1.0 / 60.0)
	bus.clear_buffer(); sound.wake()
	var got := PackedVector2Array(); var began := Time.get_ticks_usec(); var worst := 0; var hitch := 0
	while Time.get_ticks_usec() - began < 5_000_000:
		await process_frame
		var before := Time.get_ticks_usec(); sound.show_state(state, 1.0 / 60.0); worst = maxi(worst, Time.get_ticks_usec() - before)
		if (before - began) / 1_000_000 > hitch: hitch += 1; OS.delay_msec(200) # the game stops for a moment, the sound must not
		got.append_array(bus.get_buffer(bus.get_frames_available()))
	var twin := CutupSound.new(); twin.start(rate)
	var same: PackedFloat64Array = sound._numbers.duplicate()
	twin.drive(same, 0.7, 1.0 / 60.0, 1.0); twin.play(10, 0.8, 0.0, 0.0, 0.0)
	var want := twin.render(got.size())
	var from := 0
	while from < got.size() and got[from] == Vector2.ZERO: from += 1
	var first := 0
	while want[first * 2] == 0.0 and want[first * 2 + 1] == 0.0: first += 1
	var diff := 0.0; var count := 0; top = 0.0
	for i in got.size() - maxi(from, first):
		if i < 4096: continue # the engine fades a sound in when it starts
		var v := got[from + i]; diff = maxf(diff, maxf(absf(v.x - want[(first + i) * 2]), absf(v.y - want[(first + i) * 2 + 1]))); top = maxf(top, absf(v.x)); count += 1
	print("mixer: ", count, " moments compared (", snappedf(count / rate, 0.01), " s, with ", hitch, " stops of 0.2 s in the game), loudest ", snappedf(top, 0.001), ", largest difference to the direct samples ", diff, ", lost ", bus.get_discarded_frames(), ", slowest show_state ", worst, " us")
	if diff > 1e-4 or count < rate: print("NOT the same")
	sound.paused = true
	await create_timer(0.3).timeout
	bus.clear_buffer(); await create_timer(0.3).timeout
	top = 0.0
	for v in bus.get_buffer(bus.get_frames_available()): top = maxf(top, absf(v.x))
	print("paused: loudest ", top)
	sound.free(); AudioServer.remove_bus_effect(0, 0)
	await create_timer(0.3).timeout
	quit()
