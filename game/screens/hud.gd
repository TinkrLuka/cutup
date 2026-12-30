class_name Hud
extends Control
## What you see while driving. Ported from browser/src/hud.ts, index.html and style.css.

const F := Ui.Face
const INK := Color8(244, 245, 246)
const GOLD := Color8(255, 196, 107)
const BAD := Color8(255, 154, 128)
const DARK := 0.55
const HELP := [["W / Up", "Gas", ""], ["S / Down", "Brake, reverse", ""], ["A D / Left Right", "Steer", ""], ["Space", "Handbrake", ""], ["Shift", "Drift (hold while steering)", ""], ["E", "Nitro (hold with gas)", ""], ["B", "Look behind (hold)", ""], ["Two fingers", "Look around", ""],
	["C", "Car", "car"], ["F", "Siren and lights", "siren"], ["Q", "Handling", "feel"], ["R", "Reset and fix car", ""], ["G", "Garage", ""], ["Esc", "Pause", ""], ["M", "Sound", "sound"], ["V", "Rain", "rain"], ["H", "Hide this list", ""]]
const WORDS := { "near": "Near miss", "overtake": "Overtake", "drift": "Drift", "lost": "Combo lost" }

var page := Vector2(1470, 870)
var live := { "car": "", "siren": "", "feel": "", "sound": "", "rain": "" }
var _speed := Piece.new(_draw_speed)
var _perf := Piece.new(_draw_perf)
var _cash := Piece.new(_draw_cash)
var _paid := Piece.new(_draw_paid, false)
var _chain := Piece.new(_draw_chain, false)
var _toast := Piece.new(_draw_toast, false)
var _help := Piece.new(_draw_help)
# what is on the screen now
var _mph := 0
var _gear := 1
var _rev := 0
var _hot := false
var _hurt := 0
var _bottle := 200
var _flowing := false
var _fps := 0
var _worst := 0.0
var _money := 0
var _pay_text := ""
var _pay_small := false
var _pay_bad := false
var _times := 0
var _left := 0
var _message := ""
var _toast_for := 0.0
# money
var _wait := 0.0
var _shown_drift := -1
var _until := 0.0
var _kind := ""
var _sum := 0.0

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_preset(Control.PRESET_FULL_RECT)
	for p: Piece in pieces(): add_child(p)
func pieces() -> Array: return [_speed, _perf, _cash, _paid, _chain, _toast, _help]
func fit(size_now: Vector2) -> void:
	page = size_now
	for p: Piece in pieces(): p.queue_redraw()

func set_live(id: String, text: String) -> void:
	if live[id] == text: return
	live[id] = text; _help.queue_redraw()
func show_help(on: bool) -> void: _help.fade(on, 0.2)
func help_on() -> bool: return _help.is_on()

## Message that stays until cleared with "".
func hold(text: String) -> void:
	_toast_for = 0.0
	if text: _message = text; _toast.queue_redraw()
	_toast.fade(text != "", 0.25)
func toast(text: String) -> void:
	_message = text; _toast.queue_redraw(); _toast.fade(true, 0.25); _toast_for = 1.5

func update(mph: float, gear: int, rev: float, hot: bool, hurt: float, dt: float, bottle: float, flowing: bool) -> void:
	var now := [mini(499, roundi(mph)), gear, clampi(roundi(rev * 100.0), 0, 100), hot, mini(100, roundi(hurt * 100.0)), roundi(bottle * 200.0), flowing]
	if now != [_mph, _gear, _rev, _hot, _hurt, _bottle, _flowing]:
		_mph = now[0]; _gear = now[1]; _rev = now[2]; _hot = now[3]; _hurt = now[4]; _bottle = now[5]; _flowing = now[6]; _speed.queue_redraw()
	if _toast_for > 0.0:
		_toast_for -= dt
		if _toast_for <= 0.0: _toast.fade(false, 0.25)
	for p: Piece in pieces(): p.move(dt)

func performance(fps: float, worst: float) -> void:
	var f := mini(499, roundi(fps)); var w := minf(199.9, roundf(worst * 10.0) / 10.0)
	if f != _fps or w != _worst: _fps = f; _worst = w; _perf.queue_redraw()

## One short line for what just paid. Several quick overtakes add up in the same line.
func pay(kind: String, amount: float) -> void:
	if kind == "overtake" and _until > 0.0 and _kind != "overtake": return # never covers a near miss or a drift
	_sum = _sum + amount if kind == "overtake" and _kind == kind and _until > 0.0 else amount
	_kind = kind; _until = 0.9 if kind == "overtake" else 1.5; _shown_drift = -1
	_line(("Combo lost" if amount else "Drift lost") if kind == "lost" else "%s +$%d" % [WORDS[kind], _sum], kind == "overtake", kind == "lost")
func _line(text: String, small: bool, bad: bool) -> void:
	if _pay_small != small: _chain.queue_redraw()
	_pay_text = text; _pay_small = small; _pay_bad = bad; _paid.queue_redraw(); _paid.fade(true, 0.18)

func cash(balance: float, e: Earner, dt: float) -> void:
	_wait -= dt
	if _wait <= 0.0:
		_wait = 0.2
		if int(balance) != _money: _money = int(balance); _cash.queue_redraw()
		var d := int(e.drift * e.multiplier())
		if d > 1 and d != _shown_drift: _shown_drift = d; _kind = "drift"; _until = 0.6; _line("Drift $%d" % d, false, false)
	if _until > 0.0:
		_until -= dt
		if _until <= 0.0: _paid.fade(false, 0.18)
	var t := mini(12, e.chain); var l := clampi(ceili(e.left / Earner.PAY.wait * 100.0), 0, 100) if t else 0
	if t != _times or l != _left:
		_left = l
		if t: _times = t # keeps its last words while it fades out
		elif _chain.is_on(): _times = maxi(_times, 1)
		_chain.fade(t > 0, 0.18); _chain.queue_redraw()

# ---- drawing. Places are those of the page, measured from the edge they hang on.
func _draw_speed(c: Piece) -> void:
	var right := page.x - 32.0; var low := page.y; var row := 18.2 if _hurt > 0 else 18.0
	var unit := Ui.wide(F.TEXT, 14, "mph"); var wheel := maxf(34.0, Ui.wide(F.BOLD, 34, _gear_text())); var left := right - wheel - 18.0 - unit - 6.0 - 112.0
	var top := low - 26.0 - 16.8 - 8.0 - 12.0 - row - 68.6 # of the line with the speed
	# the big numbers sit a little closer together than the font wants
	var text := str(_mph); var step := Ui.wide(F.BOLD, 64, "0") - 1.92; var x := left + 112.0 - step * text.length()
	for ink: Array in [[Color.TRANSPARENT, DARK], [INK, 0.0]]: # all shadows first, so none falls on the next number
		for i in text.length(): Ui.word(c, F.BOLD, 64, Vector2(x + step * i, top - 0.18), text[i], ink[0], ink[1])
	Ui.word(c, F.TEXT, 14, Vector2(left + 118.0, top + 48.82), "mph", Color(INK, 0.85), DARK * 0.85)
	Ui.word(c, F.BOLD, 34, Vector2(right - wheel / 2.0 - Ui.wide(F.BOLD, 34, _gear_text()) / 2.0, top + 28.52), _gear_text(), INK, DARK)
	if _hurt > 0: var d := "Damage %d%%" % _hurt; Ui.word(c, F.TEXT, 13, Vector2(right - Ui.wide(F.TEXT, 13, d), low - 79.98), d, INK, DARK)
	Ui.box(c, Rect2(left, low - 54.8, right - left, 4), Color(0, 0, 0, 0.32))
	Ui.box(c, Rect2(left, low - 54.8, (right - left) * _rev / 100.0, 4), Color8(255, 90, 60) if _hot else INK)
	Ui.word(c, F.TEXT, 12, Vector2(left, low - 41.8), "Nitro", INK, DARK)
	var from := left + Ui.wide(F.TEXT, 12, "Nitro") + 8.0
	Ui.box(c, Rect2(from, low - 36.91, right - from, 5), Color(0, 0, 0, 0.32))
	Ui.box(c, Rect2(from, low - 36.91, (right - from) * _bottle / 200.0, 5), Color8(214, 236, 255) if _flowing else Color8(89, 180, 255))
func _gear_text() -> String: return "R" if _gear < 0 else str(_gear)

func _draw_perf(c: Piece) -> void: Ui.word(c, F.TEXT, 12, Vector2(16, 13), "%d fps %.1f ms worst" % [_fps, _worst], INK, DARK)
func _draw_cash(c: Piece) -> void: var t := Shop.usd(_money); Ui.word(c, F.SHOP_BOLD, 32, Vector2(page.x - 32.0 - Ui.wide(F.SHOP_BOLD, 32, t), 12), t, INK, 0.6)

func _draw_paid(c: Piece) -> void:
	var face := F.SHOP if _pay_small else F.SHOP_BOLD; var size_now := 21.0 if _pay_small else 30.0
	Ui.word(c, face, size_now, Vector2((page.x - Ui.wide(face, size_now, _pay_text)) / 2.0, page.y * 0.055 + Ui.inset(face, size_now, size_now * 1.1)), _pay_text, BAD if _pay_bad else INK, 0.6)
func _draw_chain(c: Piece) -> void:
	if not _times: return
	var t := "x" + str(1.0 + _times / 4.0).trim_suffix(".0"); var w := Ui.wide(F.SHOP_BOLD, 21, t); var x := (page.x - w - 9.0 - 96.0) / 2.0; var y := page.y * 0.055 + ((23.1 if _pay_small else 33.0) if _pay_text else 0.0) + 4.0
	Ui.word(c, F.SHOP_BOLD, 21, Vector2(x, y), t, GOLD, 0.6)
	Ui.box(c, Rect2(x + w + 9.0, y + 12.7, 96, 4), Color(0, 0, 0, 0.4)); Ui.box(c, Rect2(x + w + 9.0, y + 12.7, 0.96 * _left, 4), GOLD)
func _draw_toast(c: Piece) -> void: Ui.word(c, F.BOLD, 20, Vector2((page.x - Ui.wide(F.BOLD, 20, _message)) / 2.0, page.y * 0.17 + 2.0), _message, INK, DARK)

func _draw_help(c: Piece) -> void:
	var keys := 0.0; var words := 0.0; var gap := Ui.wide(F.TEXT, 12, " ") + 4.0
	for h in HELP:
		keys = maxf(keys, Ui.wide(F.BOLD, 12, h[0])); words = maxf(words, Ui.wide(F.TEXT, 12, h[1]) + (gap + Ui.wide(F.BOLD, 12, live[h[2]]) if h[2] else 0.0))
	var high := HELP.size() * 18.8 - 2.0 + 20.0; var top := page.y - 26.0 - high
	# one soft-cornered plate
	if Ui.seen != null: Ui.seen.append(["box", "", 24.0, top, 28.0 + keys + 12.0 + words, high, Color8(20, 22, 25, 140).to_html()])
	var plate := StyleBoxFlat.new(); plate.bg_color = Color(20 / 255.0, 22 / 255.0, 25 / 255.0, 0.55); plate.set_corner_radius_all(int(6 * Ui.k)); plate.corner_detail = 8
	c.draw_style_box(plate, Rect2(Vector2(24, top) * Ui.k, Vector2(28.0 + keys + 12.0 + words, high) * Ui.k))
	for i in HELP.size():
		var h: Array = HELP[i]; var y := top + 10.0 + i * 18.8; var x := 38.0 + keys + 12.0
		Ui.word(c, F.BOLD, 12, Vector2(38, y), h[0], INK); Ui.word(c, F.TEXT, 12, Vector2(x, y + 1.0), h[1], INK)
		if h[2]: Ui.word(c, F.BOLD, 12, Vector2(x + Ui.wide(F.TEXT, 12, h[1]) + gap, y), live[h[2]], INK)
