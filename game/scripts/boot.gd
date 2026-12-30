extends Node
## The loading page. A Mac prepares every material once, the first time the game starts; that takes a while, so it goes one by one and the bar keeps moving.

const FOLDERS := ["res://roads/shaders/", "res://carlook/shaders/"]
var part := 0.0
var stuck := 0
var word := "Loading"
var page := Control.new()
var over := CanvasLayer.new()

func _ready() -> void:
	over.layer = 100
	add_child(over)
	over.add_child(page)
	page.set_anchors_preset(Control.PRESET_FULL_RECT)
	page.draw.connect(_draw_page)
	AudioServer.set_bus_mute(0, true)
	_note("page")
	for i in 3: await _next(0.0)
	var files := PackedStringArray()
	for f: String in FOLDERS:
		for n in ResourceLoader.list_directory(f): if n.ends_with(".gdshader"): files.append(f + n)
	var began := Time.get_ticks_msec()
	var all: Array[Shader] = []
	for f in files: # all cores start on them at once
		all.append(load(f))
		await _next(0.1 * all.size() / files.size())
	_note("materials")
	var world: Node = load("res://scripts/world.gd").new()
	world.name = "World"
	world.waiting = true
	world.stage.connect(func(what: String, much: float) -> void:
		_note(what)
		if Time.get_ticks_msec() - began > 5000: word = "Getting your Mac ready, only this first time"
		part = 0.1 + 0.6 * much
		page.queue_redraw())
	add_child(world)
	if not world.built: await world.done
	_note("world")
	# the first pictures are made behind the page: that prepares the rest
	var calm := 0
	for i in 400:
		var t := Time.get_ticks_msec()
		await _next(0.7 + 0.3 * (1.0 - exp(-i / 40.0)))
		calm = calm + 1 if Time.get_ticks_msec() - t < 40 else 0
		if i > 20 and calm > 15: break
	_note("ready")
	part = 1.0
	page.queue_redraw()
	world.waiting = false
	AudioServer.set_bus_mute(0, false)
	var fade := create_tween()
	fade.tween_property(page, "modulate:a", 0.0, 0.3)
	fade.tween_callback(over.queue_free)

func _next(to: float) -> void:
	part = to
	page.queue_redraw()
	var t := Time.get_ticks_msec()
	await get_tree().process_frame
	stuck = maxi(stuck, Time.get_ticks_msec() - t)

func _note(what: String) -> void:
	if OS.get_cmdline_user_args().size(): print("start: ", what, " after ", Time.get_ticks_msec(), " ms, longest stop ", stuck, " ms")
	stuck = 0

func _draw_page() -> void:
	var size := page.size
	Ui.k = maxf(1.0, DisplayServer.screen_get_scale())
	var wide := size.x / Ui.k
	var y := size.y / Ui.k / 2.0 - 20.0
	Ui.box(page, Rect2(0, 0, wide, size.y / Ui.k), Color8(12, 13, 17))
	Ui.word(page, Ui.Face.TEXT, 16, Vector2((wide - Ui.wide(Ui.Face.TEXT, 16, word)) / 2.0, y), word, Color8(225, 228, 232))
	Ui.box(page, Rect2(wide / 2.0 - 100, y + 36, 200, 4), Color(1, 1, 1, 0.16))
	Ui.box(page, Rect2(wide / 2.0 - 100, y + 36, 200 * part, 4), Color8(232, 89, 12))
