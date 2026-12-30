extends CanvasLayer
## All screens: driving display, messages, pause, garage; money and the keys that belong to them. The rules are those of
## browser/src/main.ts (act, reset, change, events). The main scene calls show_state once per picture and listens to `ask`:
##   reset  speed to start with (m/s)        car, handling  0 grip, 1 drift, 2 police, 3 police drift
##   sound  true = on    siren  true = on    pause  true = a menu is open    rain  0 now and then, 1 on, 2 off
##   numbers  all numbers of the car with its parts (browser/src/sim/params.ts CarNumbers), whenever they change
##   dress    what the car wears: paint, finish, wheels, calipers, tint    garage  true = car stands in the garage
signal ask(what: String, value: Variant)

const MPH := 2.236936
const STEP := 1.0 / 120.0
const IDS := ["grip", "drift", "cop", "copdrift"]
const RAIN := ["Now and then", "On", "Off"]
const CHOICES := "user://choices.json"
## a test drive never touches your money or choices
static var testing: bool = Array(OS.get_cmdline_user_args()).any(func(a): return a.begins_with("--auto") or a.begins_with("--shot") or a.begins_with("--test"))

var bank: Bank
var earner: Earner
var hud := Hud.new()
var menu: Menu
var which := 0
var rain := 0
var _loader := Piece.new(_draw_loader, false)
var _load_text := ""
var _load_part := 0.0
var _wrecked := false
var _hurt := 0.0
var _s := 0.0
var _last_s := NAN
var _steady := 0.0
var _times := PackedFloat32Array()
var _at := 0
var _since := 0.0
var _told := false
var _owed := 0.0
## tests set the sharpness themselves
var fixed_k := 0.0

func _init() -> void:
	layer = 10
	bank = Bank.new("" if testing else "user://garage.json"); earner = Earner.new(bank); menu = Menu.new(bank)
	_times.resize(180); _times.fill(16.7)

func _ready() -> void:
	for a in OS.get_cmdline_user_args(): if a.begins_with("--ui="): fixed_k = float(a.get_slice("=", 1))
	for c: Control in [hud, menu, _loader]: add_child(c)
	var kept: Variant = JSON.parse_string(FileAccess.get_file_as_string(CHOICES)) if not testing and FileAccess.file_exists(CHOICES) else null
	if kept is Dictionary:
		if kept.get("car") == "cop": which = 2
		if kept.get("keys") == false: hud.show_help(false)
	earner.event.connect(hud.pay)
	menu.pressed.connect(act); menu.retuned.connect(_retune); menu.dressed.connect(func(w): ask.emit("dress", w)); menu.opened.connect(_opened)
	get_viewport().size_changed.connect(_fit); _fit(); _show_choices()

func _fit() -> void:
	Ui.k = fixed_k if fixed_k > 0.0 else maxf(1.0, DisplayServer.screen_get_scale(get_window().current_screen))
	var page := get_viewport().get_visible_rect().size / Ui.k
	hud.fit(page); menu.fit(page); _loader.queue_redraw()

func _keep() -> void:
	if testing: return
	FileAccess.open(CHOICES, FileAccess.WRITE).store_string(JSON.stringify({ "car": "cop" if which >= 2 else "rx7", "keys": hud.help_on() }))
func _retune() -> void: ask.emit("numbers", Shop.numbers(Shop.build(IDS[which], bank.fitted))); _show_choices()
func _show_choices() -> void:
	menu.preset = IDS[which]; menu.sound_word = "Off" if Choices.muted else "On"; menu.redraw()
	hud.set_live("car", "Police RX-7" if which >= 2 else "RX-7"); hud.set_live("feel", "Drift" if which % 2 else "Grip"); hud.set_live("siren", ("On" if Choices.siren else "Off") if which >= 2 else "")
	hud.set_live("sound", menu.sound_word); hud.set_live("rain", RAIN[rain])

func toast(text: String) -> void: hud.toast(text)
func hold(text: String) -> void: hud.hold(text)
## The gray page while something loads. `part` 0..1; "" takes it away.
func loading(text: String, part := 0.0) -> void:
	if text: _load_text = text; _load_part = part; _loader.queue_redraw(); _loader._t = 1.0; _loader._to = 1.0; _loader.modulate.a = 1.0
	else: _loader.fade(false, 0.3)
func garage_open() -> bool: return menu.open == "garage"
func menu_open() -> bool: return menu.open != ""

## The car stands somewhere else now. The main scene calls this for every reset.
func reset() -> void:
	earner.reset(); hud.hold(""); _wrecked = false; _last_s = NAN; _steady = 0.0

## Fix the car and put it back on the road; costs a little when it was damaged.
func restart(speed: float) -> void:
	var cost := bank.charge(earner.repair(_hurt)); _hurt = 0.0
	reset(); bank.save(); ask.emit("reset", speed)
	if cost: hud.toast("Repairs $%d" % cost)

func act(key: Key) -> void:
	match key:
		KEY_R: restart(0.0 if _s < 80.0 else 20.0)
		KEY_Q: which ^= 1; ask.emit("handling", which); _retune(); hud.toast(["Grip", "Drift", "Police", "Police drift"][which] + " car")
		KEY_C:
			restart(_speed_now); which = 0 if which >= 2 else 2
			if Choices.siren: Choices.siren = false; ask.emit("siren", false)
			ask.emit("car", which); _retune(); ask.emit("dress", bank.wearing); hud.toast("Police RX-7" if which >= 2 else "RX-7"); _keep()
		KEY_F:
			if which >= 2: Choices.siren = not Choices.siren; ask.emit("siren", Choices.siren); hud.toast("Siren on" if Choices.siren else "Siren off")
			else: hud.toast("Only the police car has a siren. Press C")
		KEY_V: rain = (rain + 1) % 3; ask.emit("rain", rain); hud.toast("Rain: " + RAIN[rain].to_lower())
		KEY_M: Choices.muted = not Choices.muted; ask.emit("sound", not Choices.muted); hud.toast("Sound off" if Choices.muted else "Sound on")
		KEY_P, KEY_ESCAPE: menu.show_page("pause")
		KEY_G: menu.show_page("garage")
		KEY_H:
			hud.show_help(not hud.help_on()); _keep()
			if not hud.help_on(): hud.toast("Press H to bring the keys back")
		_: return
	_show_choices()
var _speed_now := 0.0

func _opened(what: String, before: String) -> void:
	hud.visible = what == ""
	if what and not before: ask.emit("pause", true)
	if what == "garage": restart(0.0); ask.emit("garage", true)
	if not what:
		if before == "garage": ask.emit("garage", false); _retune(); restart(20.0)
		Input.set_default_cursor_shape(Input.CURSOR_ARROW); ask.emit("pause", false)
	var cost := earner.repair(_hurt); menu.fix_word = "$%d" % cost if cost else "Free"

## Before anything else hears it, so nothing in a menu steers the car.
func _input(e: InputEvent) -> void:
	if e is InputEventKey:
		if not e.pressed or e.meta_pressed or e.ctrl_pressed or e.alt_pressed: return
		var key: Key = e.physical_keycode if e.physical_keycode else e.keycode
		if menu.open: menu.key(key, e.echo); get_viewport().set_input_as_handled()
		elif key in [KEY_R, KEY_Q, KEY_C, KEY_F, KEY_V, KEY_M, KEY_P, KEY_ESCAPE, KEY_G, KEY_H]:
			if not e.echo: act(key)
			get_viewport().set_input_as_handled()
	elif e is InputEventJoypadButton and e.pressed and not menu.open:
		var key: Key = { JOY_BUTTON_B: KEY_R, JOY_BUTTON_X: KEY_Q, JOY_BUTTON_START: KEY_P }.get(e.button_index, KEY_NONE)
		if key: act(key); get_viewport().set_input_as_handled()
	elif menu.open and (e is InputEventMouse or e is InputEventPanGesture): menu.mouse(e); get_viewport().set_input_as_handled()

func _notification(what: int) -> void:
	if what in [NOTIFICATION_WM_CLOSE_REQUEST, NOTIFICATION_APPLICATION_FOCUS_OUT, NOTIFICATION_EXIT_TREE] and bank: bank.save()

func show_state(s: Dictionary, dt: float) -> void:
	var p: PackedFloat64Array = s.player
	if not _told: # what was chosen last time, once the game is there to hear it
		_told = true
		if which: ask.emit("car", which)
		if bank.fitted: _retune()
		ask.emit("dress", bank.wearing)
	_s = p[Driving.S]; _speed_now = minf(40.0, p[Driving.SPEED]); _hurt = p[Driving.HURT]
	_loader.move(dt)
	if menu.open: return
	_earn(s, p, s.get("world", {}).get("sim_dt", dt))
	_news(s, p)
	hud.update(p[Driving.SPEED] * MPH, int(p[Driving.GEAR]), p[Driving.RPM] / p[Driving.REDLINE], p[Driving.RPM] > p[Driving.REDLINE] * 0.94, p[Driving.HURT], dt, p[Driving.BOTTLE], p[Driving.NITRO] > 0.3)
	hud.cash(bank.money, earner, dt)
	_at = (_at + 1) % _times.size(); _times[_at] = dt * 1000.0; _since += dt
	if _since > 0.25:
		_since = 0.0; var sum := 0.0; var worst := 0.0
		for t in _times: sum += t; worst = maxf(worst, t)
		hud.performance(1000.0 * _times.size() / maxf(1.0, sum), worst)

## The money rules run 120 times a second. If the simulation tells every step (s.steps) they are followed exactly, else
## the steps since the last picture are worked out from where the car was and is.
func _earn(s: Dictionary, p: PackedFloat64Array, sim_dt: float) -> void:
	var passes: PackedFloat32Array = s.get("passes", PackedFloat32Array()); var steps: PackedFloat64Array = s.get("steps", PackedFloat64Array())
	if steps:
		var first := 0
		for i in range(0, steps.size() - 11, 12):
			earner.step(steps[i], steps[i + 1], steps[i + 2], steps[i + 3], steps[i + 4], steps[i + 5], steps[i + 6], steps[i + 7] > 0.5, steps[i + 8] > 0.5, steps[i + 9], passes, first, int(steps[i + 11]), STEP); first += int(steps[i + 11])
		return
	_owed += sim_dt; var n := int(_owed / STEP + 1e-6); _owed -= n * STEP
	if n <= 0 and passes.is_empty(): return
	n = maxi(n, 1)
	var tumbling := p[Driving.TUMBLING] > 0.5; var shock: float = s.get("events", {}).get("shock", 0.0)
	if tumbling or p[Driving.HIT] > 0.8 or shock > 0.8: _steady = 1.3 # as long as the car is helped straight after a knock, a slide is no drift
	var from := _s if is_nan(_last_s) else _last_s
	if absf(_s - from) > 2.0 * n: from = NAN # put somewhere else
	for i in n:
		var at := _s if is_nan(from) else lerpf(from, _s, (i + 1.0) / n)
		earner.step(at, p[Driving.SPEED], p[Driving.BETA], p[Driving.SPEED] * cos(p[Driving.BETA]), _steady, 0.0, p[Driving.HIT] if i == 0 else 0.0, p[Driving.DEAD] > 0.5, tumbling, shock if i == 0 else 0.0, passes, 0, passes.size() / 4 if i == 0 else 0, STEP)
		if not tumbling: _steady = maxf(0.0, _steady - STEP)
	_last_s = _s

func _news(s: Dictionary, p: PackedFloat64Array) -> void:
	var e: Dictionary = s.get("events", {}); var angry: int = e.get("raged", 0); var cars: PackedFloat32Array = s.get("cars", PackedFloat32Array())
	if angry > 0 and angry * 24 <= cars.size():
		var row := (angry - 1) * 24
		hud.toast("%s %s" % [["", "Annoyed driver", "Angry driver", "Psycho"][clampi(int(cars[row + 23]), 0, 3)], "behind you" if cars[row + 8] < p[Driving.S] else "ahead"])
	if e.get("downed", 0): hud.toast("Angry driver wrecked")
	if p[Driving.DEAD] > 0.5 and not _wrecked: _wrecked = true; hud.hold("Your car is wrecked. Press R for a new one")

func _draw_loader(c: Piece) -> void:
	var page := get_viewport().get_visible_rect().size / Ui.k; var y := page.y / 2.0 - 20.2; var f := Ui.Face.TEXT
	Ui.box(c, Rect2(Vector2.ZERO, page), Color8(185, 190, 196))
	Ui.word(c, f, 16, Vector2((page.x - Ui.wide(f, 16, _load_text)) / 2.0, y + 2.0), _load_text, Color8(27, 30, 34))
	var bar := Rect2(page.x / 2.0 - 100.0, y + 36.4, 200, 4); Ui.box(c, bar, Color(0, 0, 0, 0.18)); Ui.box(c, Rect2(bar.position, Vector2(200.0 * _load_part, 4)), Color8(232, 89, 12))
