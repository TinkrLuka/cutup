extends SceneTree
## Draws the screens in the states of states.json over a plain ground: one picture and one list of words and boxes each,
## for tools/sound/compare.py. Real graphics, no window:
## python3 tools/unseen.py --size 2940x1740 -- --ui=2 --out=<folder>      (with -s, see tools/sound/screens.sh)

const KEYS := { "ArrowUp": KEY_UP, "ArrowDown": KEY_DOWN, "ArrowLeft": KEY_LEFT, "ArrowRight": KEY_RIGHT, "Enter": KEY_ENTER }

func _init() -> void: run.call_deferred()
func run() -> void:
	var out := ""
	for a in OS.get_cmdline_user_args(): if a.begins_with("--out="): out = a.get_slice("=", 1)
	DirAccess.make_dir_recursive_absolute(out)
	var ground := CanvasLayer.new(); ground.layer = 0; root.add_child(ground); var plain := ColorRect.new(); plain.color = Color8(0x4a, 0x51, 0x5a); plain.set_anchors_preset(Control.PRESET_FULL_RECT); ground.add_child(plain)
	var states: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://screens/check/states.json"))
	for name in states:
		var s: Dictionary = states[name]; var screens: CanvasLayer = load("res://screens/screens.tscn").instantiate()
		screens.bank = Bank.new(); screens.bank.read(JSON.stringify(s.get("bank", {}))); screens.earner = Earner.new(screens.bank); screens.menu = Menu.new(screens.bank); root.add_child(screens)
		var hud: Hud = screens.hud; var menu: Menu = screens.menu; hud.show_help(true)
		for id in s.get("live", { "car": "RX-7", "feel": "Grip", "siren": "", "sound": "On", "rain": "Now and then" }): hud.set_live(id, s.get("live", { "car": "RX-7", "feel": "Grip", "siren": "", "sound": "On", "rain": "Now and then" })[id])
		hud.performance(s.get("fps", [60, 17.2])[0], s.get("fps", [60, 17.2])[1])
		for k in s.get("combo", {}): screens.earner.set(k, s.combo[k])
		if s.has("pay"): hud.pay(s.pay[0], s.pay[1])
		var d: Dictionary = s.get("drive", {}); hud.cash(screens.bank.money, screens.earner, 0.0)
		if s.has("nohelp"): hud.show_help(false)
		if s.has("hold"): hud.hold(s.hold)
		if s.has("toast"): hud.toast(s.toast)
		hud.update(d.get("mph", 0), int(d.get("gear", 1)), d.get("rev", 0.1), d.get("hot", false), d.get("hurt", 0), 0.6, d.get("bottle", 1), d.get("flowing", false))
		menu.preset = s.get("preset", "grip")
		for k in s.get("keys", []):
			if k in ["pause", "garage"]: menu.show_page(k)
			else: menu.key(KEYS[k])
		menu.sound_word = s.get("sound", "On"); menu.fix_word = s.get("fix", "Free")
		if s.has("load"): screens.loading(s.load[0], s.load[1])
		await process_frame
		Ui.seen = []; menu.redraw(); screens._loader.queue_redraw()
		for p: Piece in hud.pieces(): p.queue_redraw()
		await RenderingServer.frame_post_draw
		root.get_texture().get_image().save_png(out + "/" + name + ".png")
		FileAccess.open(out + "/" + name + ".json", FileAccess.WRITE).store_string(JSON.stringify(Ui.seen)); Ui.seen = null
		screens.free()
	print(states.size(), " screens drawn at ", root.size); quit()
