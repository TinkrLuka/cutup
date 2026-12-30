class_name Menu
extends Control
## The pause menu and the garage. Ported from browser/src/garage/garage.ts and style.css. Everything it wants from the game
## goes through the calls below, set by screens.gd.

const F := Ui.Face
const INK := Color8(243, 244, 245)
const DIM := Color8(166, 171, 178)
const GROUND := Color(12 / 255.0, 13 / 255.0, 15 / 255.0, 0.86)
const GOOD := Color8(116, 224, 160)
const BAD := Color8(255, 143, 114)
const MARK := Color8(255, 196, 107)
const NIGHT := Color8(17, 19, 21)
const PAUSE := [["resume", "Resume"], ["garage", "Garage"], ["fix", "Reset and fix car"], ["sound", "Sound"]]
const FRONT := Vector3(0.72, 0.15, 7.4)
## where to stand for each tab: turned from the nose, height angle, distance
const VIEWS := { "exhaust": Vector3(2.55, 0.12, 6.6), "aero": Vector3(2.4, 0.2, 7.4), "body": Vector3(2.3, 0.2, 7.6), "drift": Vector3(2.2, 0.16, 7.2), "diff": Vector3(2.75, 0.1, 6.8), "brakes": Vector3(0.95, 0.05, 6.9), "tires": Vector3(0.9, 0.05, 6.9),
	"wheels": Vector3(1.15, 0.06, 7.3), "suspension": Vector3(1.2, 0.05, 7.6), "calipers": Vector3(0.95, 0.05, 6.8), "tint": Vector3(1.95, 0.18, 7.4) }

## "", "pause" or "garage"
var open := ""
var bank: Bank
## the car you sit in: grip, drift, cop, copdrift
var preset := "grip"
var sound_word := "On"
var fix_word := "Free"
## told when: something opened (name) or all closed (""), parts changed, looks to show, a key for the game itself
signal opened(what: String, before: String)
signal retuned
signal dressed(wearing: Dictionary)
signal pressed(key: Key)

var page := Vector2(1470, 870)
var tabs: Array[Dictionary] = []
var _tab := 0
var _pick := 0
var _in_items := false
var _line := 0
var _note := ""
var _awake := 0.0
var _turn := FRONT
var _want := FRONT
var _hits: Array[Dictionary] = []
var _mouse := Vector2(-1, -1)
var _held := {}
var _dragging := false
var _slid := [0.0, 0.0]
var _long := [0.0, 0.0]
var _focus := false
var _back := Piece.new(_draw_back)
var _nav := Piece.new(_draw_nav)
var _list := Piece.new(_draw_list)

func _init(b: Bank) -> void:
	bank = b
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_preset(Control.PRESET_FULL_RECT); visible = false
	for s in Shop.data.slots: tabs.append({ "id": s.id, "name": s.name, "group": s.group, "look": false })
	for l in Shop.data.kinds: tabs.append({ "id": l.id, "name": l.name, "group": "Looks", "look": true })
	for p: Piece in [_back, _nav, _list]: add_child(p)
	for p: Piece in [_nav, _list]: p.clip_contents = true; p.set_anchors_preset(Control.PRESET_TOP_LEFT)

func fit(size_now: Vector2) -> void: page = size_now; _wake(); redraw()
func redraw() -> void:
	if not visible: return
	_hits.clear()
	_nav.visible = open == "garage"; _list.visible = _nav.visible
	_nav.position = (Vector2(0, 76) * Ui.k).round(); _nav.size = (Vector2(250, page.y - 180.0) * Ui.k).round()
	_list.position = (Vector2(page.x - 340.0, 76) * Ui.k).round(); _list.size = (Vector2(340, page.y - 180.0) * Ui.k).round()
	for p: Piece in [_back, _nav, _list]: p.queue_redraw()

func _wake() -> void: _awake = 1.6
## True when nothing in the picture moves: the main scene may skip drawing the world.
func still(dt: float) -> bool:
	if not open: return false
	_awake -= dt
	return _awake <= 0.0

## Garage camera: circles the car, comes closer where a wall is in the way. `x`, `z`, `psi`: the car and the heading of the
## road, `room`: metres to the wall on the right.
func view(cam: Camera3D, x: float, z: float, psi: float, room: float, dt: float) -> void:
	_turn += (_want - _turn) * (1.0 - exp(-7.0 * dt))
	var t := _turn; var far := minf(t.z, (room - 0.6) / maxf(0.05, absf(sin(t.x)) * cos(t.y))); var a := psi + t.x
	# the lists on the right are wider: look a little past the car, so it stands in the middle of what is left
	cam.look_at_from_position(Vector3(x + sin(a) * cos(t.y) * far, 0.62 + sin(t.y) * far, z - cos(a) * cos(t.y) * far), Vector3(x - cos(a) * 0.26, 0.42, z - sin(a) * 0.26))
	var fov := atan(tan(0.36) * t.z / far) * 360.0 / PI; var wide := page.x / page.y
	cam.fov = minf(80.0, fov * 1.5 / wide) if wide < 1.5 else fov
func _orbit(dx: float, dy: float) -> void:
	if open != "garage": return
	_want.x -= dx * 0.004; _want.y = clampf(_want.y + dy * 0.003, 0.02, 0.9); _wake()

func show_page(what: String) -> void:
	if open == what: return
	var before := open
	open = what; _note = ""; _in_items = false; _line = 0; visible = true
	opened.emit(what, before)
	if what == "garage": _aim()
	_focus = true; _wake(); redraw()
func close() -> void:
	if not open: return
	var before := open
	open = ""; visible = false; _held = {}; _dragging = false
	if before == "garage": dressed.emit(bank.wearing)
	bank.save(); opened.emit("", before)

# ---- lists
func _now() -> Dictionary: return tabs[_tab]
func _items() -> Array: return Shop.looks_in(_now().id) if _now().look else Shop.parts_in(_now().id)
func _on(id: String) -> bool: return (bank.wearing if _now().look else bank.fitted).get(_now().id) == id
func _mine(id: String) -> bool: return bank.has_look(id) if _now().look else bank.owned.has(id)
func _aim() -> void:
	var v: Vector3 = VIEWS.get(_now().id, FRONT)
	# the short way round, on the side you are looking from
	_want = Vector3(v.x + Shop.whole((_want.x - v.x) / TAU) * TAU, v.y, v.z)
	_pick = maxi(0, _items().find_custom(func(i): return _on(i.id)))
func _go_tab(i: int) -> void: _tab = posmod(i, tabs.size()); _note = ""; _slid[1] = 0.0; _aim(); _preview()
func _go_item(i: int) -> void: _pick = posmod(i, _items().size()); _note = ""; _preview()
func _preview() -> void:
	var w := bank.wearing.duplicate()
	if _now().look and _in_items: w[_now().id] = _items()[_pick].id
	dressed.emit(w); _focus = true; _wake(); redraw()

## Buy, put on or take off what is selected.
func _act() -> void:
	var item: Dictionary = _items()[_pick]; var poor := "You need %s more" % Shop.usd(ceilf(item.price - bank.money))
	if _now().look:
		if bank.wear(item.id) == "money": _note = poor
	elif _on(item.id): bank.remove(_now().id)
	elif bank.owned.has(item.id): bank.fit(item.id)
	elif bank.buy(item.id) == "money": _note = poor
	retuned.emit(); _preview()

func _pause(i: int) -> void:
	match PAUSE[i][0]:
		"resume": close()
		"garage": show_page("garage")
		"fix": close(); pressed.emit(KEY_R)
		"sound": pressed.emit(KEY_M); _line = i; redraw()

func key(code: Key, again := false) -> void:
	var up := code == KEY_UP or code == KEY_W; var down := code == KEY_DOWN or code == KEY_S; var go := code in [KEY_ENTER, KEY_KP_ENTER, KEY_SPACE]
	if again and not up and not down: return
	if code == KEY_ESCAPE or code == KEY_P: close(); return
	if open == "pause":
		if up or down: _line = posmod(_line + (-1 if up else 1), PAUSE.size()); redraw()
		elif go: _pause(_line)
		elif code == KEY_G: show_page("garage")
		return
	if code == KEY_G: close()
	elif up or down:
		if _in_items: _go_item(_pick + (-1 if up else 1))
		else: _go_tab(_tab + (-1 if up else 1))
	elif code == KEY_RIGHT or code == KEY_D:
		if not _in_items: _in_items = true; _preview()
	elif code in [KEY_LEFT, KEY_A, KEY_BACKSPACE]: _in_items = false; _preview()
	elif go:
		if _in_items: _act()
		else: _in_items = true; _preview()
	elif code == KEY_Q: _orbit(-90, 0)
	elif code == KEY_E: _orbit(90, 0)

# ---- mouse and trackpad, places in page pixels
func _under(p: Vector2) -> Dictionary:
	for i in range(_hits.size() - 1, -1, -1): if _hits[i].box.has_point(p): return _hits[i]
	return {}
func _in_list(p: Vector2) -> int:
	if open != "garage" or p.y < 76.0 or p.y >= page.y - 104.0: return -1
	return 0 if p.x < 250.0 else 1 if p.x >= page.x - 340.0 else -1
func mouse(e: InputEvent) -> void:
	if e is InputEventMouseMotion:
		var was := _under(_mouse); _mouse = e.position / Ui.k; var now := _under(_mouse)
		if _dragging: _orbit(e.relative.x / Ui.k * 2.0, e.relative.y / Ui.k * 2.0)
		if was.get("what") != now.get("what") or was.get("n") != now.get("n"): redraw()
		Input.set_default_cursor_shape(Input.CURSOR_POINTING_HAND if now else Input.CURSOR_DRAG if _dragging or open == "garage" and _in_list(_mouse) < 0 else Input.CURSOR_ARROW)
	elif e is InputEventPanGesture: _wheel(e.position / Ui.k, e.delta * 16.0)
	elif e is InputEventMouseButton:
		var p: Vector2 = e.position / Ui.k
		if e.button_index in [MOUSE_BUTTON_WHEEL_UP, MOUSE_BUTTON_WHEEL_DOWN] and e.pressed: _wheel(p, Vector2(0, (-40.0 if e.button_index == MOUSE_BUTTON_WHEEL_UP else 40.0) * maxf(e.factor, 0.1)))
		if e.button_index != MOUSE_BUTTON_LEFT: return
		if e.pressed: _held = _under(p); _dragging = _held.is_empty() and _in_list(p) < 0; return
		var up := _under(p); var was := _held; _held = {}; _dragging = false
		if up and was.get("what") == up.what and was.get("n") == up.n: _click(up.what, up.n)
func _wheel(p: Vector2, by: Vector2) -> void:
	var l := _in_list(p)
	if l < 0: _orbit(by.x, -by.y); return
	_slid[l] = clampf(_slid[l] + by.y, 0.0, maxf(0.0, _long[l] - (page.y - 180.0))); redraw()
func _click(what: String, n: int) -> void:
	match what:
		"pause": _pause(n)
		"tab": _in_items = true; _go_tab(n)
		"item": _in_items = true; _go_item(n)
		"act": _act()
		"close": close()

## Remembers a button and tells whether the mouse is on it.
func _button(what: String, n: int, r: Rect2) -> bool:
	_hits.append({ "what": what, "n": n, "box": r })
	return r.has_point(_mouse)
func _see(l: int, from: float, to: float) -> void: # scroll just far enough to show the chosen line
	var room := page.y - 180.0; var was: float = _slid[l]
	if from < _slid[l]: _slid[l] = from
	elif to > _slid[l] + room: _slid[l] = to - room
	if was != _slid[l]: redraw.call_deferred()

# ---- drawing
func _draw_back(c: Piece) -> void:
	if open == "pause": _draw_pause(c)
	elif open == "garage": _draw_frame(c)

func _draw_pause(c: Piece) -> void:
	var shade := func(a: float) -> Color: return Color(GROUND, a)
	var ends := [[0.0, 0.95], [360.0, 0.9], [620.0, 0.62], [900.0, 0.42], [maxf(page.x, 901.0), 0.42]]
	for i in 4:
		var a: float = ends[i][0] * Ui.k; var b: float = ends[i + 1][0] * Ui.k; var h := page.y * Ui.k
		c.draw_polygon([Vector2(a, 0), Vector2(b, 0), Vector2(b, h), Vector2(a, h)], [shade.call(ends[i][1]), shade.call(ends[i + 1][1]), shade.call(ends[i + 1][1]), shade.call(ends[i][1])])
	var y := (page.y - 311.0) / 2.0
	Ui.word(c, F.SHOP_BOLD, 56, Vector2(56, y + Ui.inset(F.SHOP_BOLD, 56, 56)), "Paused", INK)
	y += 78.0
	for i in PAUSE.size():
		var on := i == _line; var r := Rect2(42, y, 320, 48); var over := _button("pause", i, r)
		if on: Ui.box(c, r, INK)
		elif over: Ui.box(c, r, Color(1, 1, 1, 0.1))
		Ui.word(c, F.MEDIUM, 20, Vector2(56, y + 12.0), PAUSE[i][1], NIGHT if on else INK)
		var more: String = { "garage": Shop.usd(bank.money), "fix": fix_word, "sound": sound_word }.get(PAUSE[i][0], "")
		Ui.word(c, F.TEXT, 15, Vector2(348.0 - Ui.wide(F.TEXT, 15, more), y + 15.5), more, Color8(75, 80, 87) if on else DIM)
		y += 48.0
	Ui.word(c, F.TEXT, 15, Vector2(56, y + 22.0), Shop.usd(bank.earned) + " earned so far", DIM)

static func _part(v: float, lo: float, hi: float) -> float: return clampf((v - lo) / (hi - lo), 0.02, 1.0)
## name, the value in words, length of the bar, true when a longer bar is worse
static func _bars(s: Dictionary) -> Array:
	return [["Power", "%d hp" % Shop.whole(s.power), _part(s.power, 0, 620), false], ["Top speed", "%d mph" % Shop.whole(s.top), _part(s.top, 100, 225), false], ["Grip", "%.2f g" % s.grip, _part(s.grip, 0.6, 1.6), false],
		["Brakes, 100 to 0", "%d ft" % Shop.whole(s.stop * 3.28), _part(1.0 / s.stop, 1.0 / 190.0, 1.0 / 76.0), false], ["Weight", "%d kg" % Shop.whole(s.weight), _part(s.weight, 900, 1340), true], ["Drift", "%.1f" % s.drift, _part(s.drift, 0, 10), false]]

func _draw_frame(c: Piece) -> void:
	Ui.box(c, Rect2(0, 0, page.x, 76), GROUND)
	Ui.word(c, F.SHOP_BOLD, 40, Vector2(28, 10), "Garage", INK)
	var a := Ui.wide(F.TEXT, 15, "Back to the road"); var b := Ui.wide(F.TEXT, 13, "Esc"); var r := Rect2(page.x - 28.0 - a - b - 36.0, 19.5, a + b + 36.0, 37); var over := _button("close", 0, r)
	Ui.box(c, r, Color(1, 1, 1, 0.2 if over else 0.1))
	Ui.word(c, F.TEXT, 15, Vector2(r.position.x + 12.0, 29.5), "Back to the road", INK); Ui.word(c, F.TEXT, 13, Vector2(r.end.x - 12.0 - b, 29.9), "Esc", DIM)
	var m := Shop.usd(bank.money); Ui.word(c, F.SHOP_BOLD, 34, Vector2(r.position.x - 24.0 - Ui.wide(F.SHOP_BOLD, 34, m), 15), m, MARK)
	# the bars: what you have, and what the chosen part would change
	Ui.box(c, Rect2(0, page.y - 104.0, page.x, 104), GROUND)
	var now := _bars(Shop.measure(Shop.build(preset, bank.fitted))); var next := now
	if not _now().look and _in_items: next = _bars(Shop.measure(Shop.build(preset, bank.fitted.merged({ _now().id: _items()[_pick].id }, true), true)))
	var cell := (page.x - 56.0 - 130.0) / 6.0; var top := page.y - 104.0 + 22.825
	for i in 6:
		var x := 28.0 + i * (cell + 26.0); var from: String = now[i][1]; var to: String = next[i][1]; var p: float = now[i][2]; var q: float = next[i][2]; var tint := GOOD if (q < p if now[i][3] else q > p) else BAD
		Ui.word(c, F.TEXT, 14, Vector2(x, top + 1.0), now[i][0], DIM); Ui.word(c, F.SHOP, 23, Vector2(x, top + 17.6), from, INK)
		if to != from: Ui.word(c, F.SHOP, 23, Vector2(x + Ui.wide(F.SHOP, 23, from + " ") + 6.0, top + 17.6), to, tint)
		var y := top + 53.35; Ui.box(c, Rect2(x, y, cell, 5), Color(1, 1, 1, 0.16)); Ui.box(c, Rect2(x, y, cell * minf(p, q), 5), INK)
		if to != from: Ui.box(c, Rect2(x + cell * minf(p, q), y, cell * absf(q - p), 5), tint)

func _draw_nav(c: Piece) -> void:
	var shift := Vector2(0, 76); var y: float = 4.0 - _slid[0]; var group := ""; Ui.box(c, Rect2(0, 0, 250, page.y - 180.0), GROUND, shift)
	for i in tabs.size():
		var t := tabs[i]
		if t.group != group: group = t.group; Ui.word(c, F.SHOP, 15, Vector2(28, y + 9.0), group, DIM, 0.0, shift); y += 31.0
		var on := i == _tab and not _in_items; var r := Rect2(14, y, 222, 26); var over := _button("tab", i, Rect2(r.position + shift, r.size).intersection(Rect2(0, 76, 250, page.y - 180.0)))
		if on: Ui.box(c, r, INK, shift)
		elif over: Ui.box(c, r, Color(1, 1, 1, 0.1), shift)
		elif i == _tab: Ui.box(c, r, Color(1, 1, 1, 0.14), shift)
		Ui.word(c, F.MEDIUM, 15, Vector2(28, y + 3.5), t.name, NIGHT if on else INK, 0.0, shift)
		var has: String = Shop.looks[bank.wearing[t.id]].name if t.look else Shop.parts[bank.fitted[t.id]].name if bank.fitted.has(t.id) else "" if t.id == "body" else "Stock"
		has = Ui.cut(F.TEXT, 13, has, 194.0 - 12.0 - Ui.wide(F.MEDIUM, 15, t.name)) if has else ""
		Ui.word(c, F.TEXT, 13, Vector2(222.0 - Ui.wide(F.TEXT, 13, has), y + 4.9), has, Color8(75, 80, 87) if on else DIM, 0.0, shift)
		if on and _focus: _focus = false; _see(0, y + _slid[0], y + _slid[0] + 26.0)
		y += 26.0
	_long[0] = y + _slid[0] + 14.0

func _draw_list(c: Piece) -> void:
	var t := _now(); var left := page.x - 340.0; var shift := Vector2(left, 76); var y: float = 14.0 - _slid[1]; var seen_box := Rect2(left, 76, 340, page.y - 180.0)
	Ui.box(c, Rect2(0, 0, 340, page.y - 180.0), GROUND, shift)
	Ui.word(c, F.SHOP_BOLD, 26, Vector2(28, y), t.name, INK, 0.0, shift); y += 44.4
	var lead := "The police car keeps its own look. This goes on your RX-7." if t.look and preset.begins_with("cop") else "Your car already wears a wide body. Other bodies come later." if t.id == "body" else ""
	if lead:
		for l in Ui.lines(F.TEXT, 15, lead, 284): Ui.word(c, F.TEXT, 15, Vector2(28, y + 2.0), l, DIM, 0.0, shift); y += 21.0
		y += 10.0
	var items := _items()
	for i in items.size():
		var it: Dictionary = items[i]; var on := _on(it.id); var mine := _mine(it.id); var later := it.has("later"); var short: bool = not mine and bank.money < it.price; var here := i == _pick; var poor: bool = short or later
		var line := 26.0 if it.has("color") else 25.2; var row := Rect2(14, y + 1.0, 312, line + 22.0)
		# what is under the chosen one, and how high that makes it
		var about := Ui.lines(F.TEXT, 15, it.text, 284) if here and it.has("text") else PackedStringArray(); var needs := Ui.lines(F.TEXT, 14, "Needs new 3D parts: %s." % it.later.to_lower(), 284) if here and later else PackedStringArray()
		var act: String = "" if later or _note or on and t.look else "Take off" if on else "Put on" if mine else "Need %s more" % Shop.usd(ceilf(it.price - bank.money)) if short else "Buy for %s" % Shop.usd(it.price)
		var high := line + 23.0
		if here:
			var more := 0.0
			if about: more += about.size() * 21.0 + 25.0
			if later: more += 8.0 + needs.size() * 19.6
			elif _note: more += 21.0
			elif act: more += 56.6
			if more > 0.0: high += more + 14.0
			Ui.box(c, Rect2(14, y, 312, high), Color(1, 1, 1, 0.11), shift)
		Ui.box(c, Rect2(14, y, 312, 1), Color(1, 1, 1, 0.1), shift)
		var over := _button("item", i, Rect2(row.position + shift, row.size).intersection(seen_box))
		if over and not here: Ui.box(c, row, Color(1, 1, 1, 0.07), shift)
		if here and _in_items:
			Ui.box(c, Rect2(14, y + 1.0, 3, row.size.y), MARK, shift)
			if _focus: _focus = false; _see(1, y + _slid[1], y + _slid[1] + row.size.y + 1.0)
		var x := 28.0
		if it.has("color"): _swatch(c, Vector2(x, y + 12.0), Color(it.color as String)); x += 38.0
		Ui.word(c, F.MEDIUM, 15, Vector2(x, y + 13.0 + (line - 21.0) / 2.0), it.name, INK, 0.0, shift)
		var state := "Coming later" if later else "On the car" if on else "Yours" if mine else Shop.usd(it.price)
		Ui.word(c, F.SHOP, 18, Vector2(312.0 - Ui.wide(F.SHOP, 18, state), y + 12.0 + (line - 25.2) / 2.0), state, GOOD if on else DIM if poor else INK, 0.0, shift)
		var z := y + line + 23.0
		if here:
			for l in about: Ui.word(c, F.TEXT, 15, Vector2(28, z + 2.0), l, Color8(207, 210, 214), 0.0, shift); z += 21.0
			if about: Ui.word(c, F.TEXT, 15, Vector2(28, z + 6.0), "No extra weight" if it.kg == 0 else "%s%d kg" % ["+" if it.kg > 0 else "−", absi(int(it.kg))], DIM, 0.0, shift); z += 25.0
			if later:
				z += 8.0
				for l in needs: Ui.word(c, F.TEXT, 14, Vector2(28, z + 1.0), l, MARK, 0.0, shift); z += 19.6
			elif _note: Ui.word(c, F.SLANTED, 15, Vector2(28, z + 2.0), _note, INK, 0.0, shift)
			elif act:
				var b := Rect2(28, z + 12.0, 284, 44.6); var hot := _button("act", 0, Rect2(b.position + shift, b.size).intersection(seen_box))
				Ui.box(c, b, Color(1, 1, 1, 0.14) if short else Color.WHITE if hot else INK, shift)
				Ui.word(c, F.SHOP, 19, Vector2(170.0 - Ui.wide(F.SHOP, 19, act) / 2.0, z + 21.0), act, DIM if short else NIGHT, 0.0, shift)
		y += high
	_long[1] = y + _slid[1] + 20.0

func _swatch(c: Piece, at: Vector2, colour: Color) -> void:
	var mid := (at + Vector2(13, 13)) * Ui.k
	c.draw_circle(mid, 13.0 * Ui.k, colour, true, -1.0, true)
	c.draw_circle(mid, 12.5 * Ui.k, Color(1, 1, 1, 0.28), false, Ui.k, true)
