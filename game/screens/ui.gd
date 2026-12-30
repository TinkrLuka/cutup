class_name Ui
extends RefCounted
## Draws words and boxes the way the browser lays them out: places in page pixels, the same system fonts, the same
## rounding. `k` is how many screen dots a page pixel has (2 on a Retina screen).

enum Face { TEXT, SLANTED, MEDIUM, BOLD, SHOP, SHOP_BOLD }
const PLAIN := "/System/Library/Fonts/HelveticaNeue.ttc"
const NARROW := "/System/Library/Fonts/Avenir Next Condensed.ttc"
## file, style name inside it, what to look for if the file is not there, thickness
const FACES := [[PLAIN, "Regular", "Helvetica Neue", 400], [PLAIN, "Italic", "Helvetica Neue", 400], [PLAIN, "Medium", "Helvetica Neue", 500], [PLAIN, "Bold", "Helvetica Neue", 700], [NARROW, "Demi Bold", "Avenir Next Condensed", 600], [NARROW, "Bold", "Avenir Next Condensed", 700]]

static var k := 2.0
## tests: every word and box that is drawn, null = off
static var seen: Variant = null
static var _fonts := {}
static var _blur: Array[Vector3] = []

static func font(face: Face) -> Font:
	if _fonts.has(face): return _fonts[face]
	var want: Array = FACES[face]
	var out: Font
	var file := FontFile.new()
	if FileAccess.file_exists(want[0]) and file.load_dynamic_font(want[0]) == OK:
		file.antialiasing = TextServer.FONT_ANTIALIASING_GRAY
		file.hinting = TextServer.HINTING_NONE
		file.subpixel_positioning = TextServer.SUBPIXEL_POSITIONING_ONE_QUARTER
		for i in file.get_face_count():
			var v := FontVariation.new()
			v.base_font = file; v.variation_face_index = i
			if v.get_font_style_name() == want[1]: v.opentype_features = { TextServerManager.get_primary_interface().name_to_tag("tnum"): 1 }; out = v; break
	if not out:
		var s := SystemFont.new()
		s.font_names = PackedStringArray([want[2], "Arial"]); s.font_weight = want[3]; s.font_italic = face == Face.SLANTED
		out = s
	_fonts[face] = out
	return out

static func _dots(size: float) -> int: return maxi(1, roundi(size * k))
static func rise(face: Face, size: float) -> float: return roundf(font(face).get_ascent(1000) / 1000.0 * size)
static func tall(face: Face, size: float) -> float: return rise(face, size) + roundf(font(face).get_descent(1000) / 1000.0 * size)
## where the words start inside a line this high
static func inset(face: Face, size: float, line: float) -> float: return floorf((line - tall(face, size)) / 2.0)
## measured sixteen times as big, because the engine rounds widths up to whole dots
static func wide(face: Face, size: float, text: String) -> float: return font(face).get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, _dots(size) * 16).x / 16.0 / k

## `at`: left end and top of the words. `shadow`: how dark the soft shadow is, 0 = none.
static func word(on: CanvasItem, face: Face, size: float, at: Vector2, text: String, colour: Color, shadow := 0.0, shift := Vector2.ZERO) -> void:
	if not text: return
	if colour.a > 0.0 and seen != null: seen.append(["word", text, at.x + shift.x, at.y + shift.y, wide(face, size, text), size, colour.to_html()])
	var spot := Vector2(at.x * k, roundf((at.y + rise(face, size)) * k)); var f := font(face); var dots := _dots(size)
	if shadow > 0.0: _soft(on, f, dots, spot, text, shadow)
	if colour.a > 0.0: on.draw_string(f, spot, text, HORIZONTAL_ALIGNMENT_LEFT, -1, dots, colour)

## 0 1px 3px: a blur one and a half pixels wide, made of a few faint copies
static func _soft(on: CanvasItem, f: Font, dots: int, spot: Vector2, text: String, dark: float) -> void:
	if _blur.is_empty():
		var sum := 0.0
		for ring in [[0.0, 1], [0.9, 6], [1.7, 10], [2.5, 12]]:
			for i in ring[1]: var a: float = TAU * (i + ring[0]) / ring[1]; var w := exp(-ring[0] * ring[0] / 2.0) * (0.9 if ring[1] < 12 else 0.7); _blur.append(Vector3(cos(a) * ring[0], sin(a) * ring[0], w)); sum += w
		for i in _blur.size(): _blur[i].z /= sum
	for b in _blur: on.draw_string(f, spot + Vector2(b.x * 1.5, 1.0 + b.y * 1.5) * k, text, HORIZONTAL_ALIGNMENT_LEFT, -1, dots, Color(0, 0, 0, 1.0 - pow(1.0 - dark, b.z)))

## Boxes end on whole screen dots, like in the browser.
static func box(on: CanvasItem, r: Rect2, colour: Color, shift := Vector2.ZERO) -> void:
	if r.size.x <= 0.0 or r.size.y <= 0.0: return
	if seen != null: seen.append(["box", "", r.position.x + shift.x, r.position.y + shift.y, r.size.x, r.size.y, colour.to_html()])
	var a := (r.position * k).round(); on.draw_rect(Rect2(a, (r.end * k).round() - a), colour)

## Breaks a text into lines no wider than `room`.
static func lines(face: Face, size: float, text: String, room: float) -> PackedStringArray:
	var out := PackedStringArray(); var now := ""
	for w in text.split(" "):
		var more := w if not now else now + " " + w
		if now and wide(face, size, more) > room: out.append(now); now = w
		else: now = more
	out.append(now)
	return out
## Too long: ends in three dots.
static func cut(face: Face, size: float, text: String, room: float) -> String:
	if wide(face, size, text) <= room: return text
	while text and wide(face, size, text + "…") > room: text = text.left(-1)
	return text.strip_edges(false) + "…"

## The browser's `ease`.
static func ease_page(x: float) -> float:
	var t := x
	for i in 6: var u := 1.0 - t; var at := 3.0 * u * u * t * 0.25 + 3.0 * u * t * t * 0.25 + t * t * t; var slope := 3.0 * u * u * 0.25 + 3.0 * t * t * 0.75; t = clampf(t - (at - x) / maxf(0.05, slope), 0.0, 1.0)
	return 3.0 * (1.0 - t) * (1.0 - t) * t * 0.1 + 3.0 * (1.0 - t) * t * t + t * t * t
