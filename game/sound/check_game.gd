extends SceneTree
## The real game driving by itself with the sound and the screens in it: listens at the engine's mixer (nothing aloud) and
## tells what was heard, what the display showed and what each part costs.
## python3 tools/sound/unseen.py res://sound/check_game.gd --limit 60 -- --auto=999 --seconds=20 --picture=<file> [--piece=n]
func _init() -> void: run.call_deferred()
func run() -> void:
	var args := {}
	for a in OS.get_cmdline_user_args(): args[a.trim_prefix("--").get_slice("=", 0)] = a.get_slice("=", 1)
	if AudioServer.get_driver_name() != "Dummy": print("only with the Dummy driver"); quit(1); return
	var bus := AudioEffectCapture.new(); bus.buffer_length = 2.0; AudioServer.add_bus_effect(0, bus)
	var game: Node = load("res://main.tscn").instantiate(); root.add_child(game)
	await process_frame
	var sound: Node; var screens: Node
	for p in game.parts:
		if p.has_method("wake"): sound = p
		if p.has_method("restart"): screens = p
	print("sound ", sound != null, ", screens ", screens != null); sound.wake()
	var began := Time.get_ticks_msec(); var secs := float(args.get("seconds", "20")); var quiet := 0; var longest := 0; var level: Array[float] = []; var top := 0.0; var sum := 0.0; var n := 0; var broken := 0; var first := -1; var speeds := PackedStringArray(); var cost := [0, 0, 0]
	while Time.get_ticks_msec() - began < secs * 1000.0:
		await process_frame
		for v in bus.get_buffer(bus.get_frames_available()):
			broken += int(is_nan(v.x)); top = maxf(top, maxf(absf(v.x), absf(v.y))); sum += v.x * v.x; n += 1; quiet = quiet + 1 if v == Vector2.ZERO else 0; longest = maxi(longest, quiet) if n > 2 * AudioServer.get_mix_rate() else 0; first = n if first < 0 and v != Vector2.ZERO else first
			if n % int(AudioServer.get_mix_rate()) == 0: level.append(snappedf(10.0 * log(sum / AudioServer.get_mix_rate() + 1e-12) / log(10.0), 0.1)); sum = 0.0; speeds.append(str(screens.hud._mph))
		if game.drive.now.is_empty(): continue
		var s: Dictionary = game._state(game.drive.now, game.drive.sim.list(Driving.List.LIGHT)); var t := Time.get_ticks_usec(); sound.show_state(s, 0.0); cost[0] += Time.get_ticks_usec() - t; t = Time.get_ticks_usec(); screens.hud.update(screens.hud._mph, screens.hud._gear, 0.5, false, 0.0, 0.0, 1.0, false); cost[1] += Time.get_ticks_usec() - t; cost[2] += 1
	print("loudness each second, dB: ", level); print("mph shown: ", " ".join(speeds)); print("loudest ", snappedf(top, 0.001), ", first sound after ", first, ", longest silence after 2 s ", longest, " moments, broken ", broken, ", lost ", bus.get_discarded_frames())
	print("per picture: sound ", cost[0] / maxi(1, cost[2]), " us, display ", cost[1] / maxi(1, cost[2]), " us, over ", cost[2], " pictures; money ", snappedf(screens.bank.money, 0.01), ", chain best ", screens.earner.best)
	await RenderingServer.frame_post_draw
	if args.has("picture"): root.get_texture().get_image().save_png(args.picture)
	quit()
