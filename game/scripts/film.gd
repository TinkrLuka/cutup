class_name Film
extends Compute
## Glow, colour and film curve over the finished picture.

const REACH := [6, 10, 14, 18, 22]
var time := 0.0
## tests: only the film curve
var raw := false
var _size := Vector2i.ZERO
var _whole := RID()
var _bright := RID()
var _glow: Array[RID] = []
var _half: Array[Vector2i] = []

func _init() -> void:
	super("res://shaders/film.glsl")

func _make(size: Vector2i) -> void:
	for t: RID in [_whole, _bright] + _glow:
		if t.is_valid(): rd.free_rid(t)
	_glow.clear()
	_half.clear()
	_size = size
	_whole = picture(size)
	var s := size / 2
	_bright = picture(s)
	for i in 5:
		_half.append(s)
		_glow.append(picture(s))
		_glow.append(picture(s))
		s = (s / 2).max(Vector2i.ONE)

func _given(way: Vector2, step: int, reach := 0) -> PackedByteArray:
	var b := PackedByteArray()
	b.resize(32)
	b.encode_float(0, way.x)
	b.encode_float(4, way.y)
	b.encode_s32(8, step)
	b.encode_s32(12, reach)
	b.encode_float(16, fmod(time, 1000.0))
	b.encode_float(20, 1.0 if raw else 0.0)
	return b

func _render_callback(_type: int, data: RenderData) -> void:
	if not ready: return
	var buffers: RenderSceneBuffersRD = data.get_render_scene_buffers()
	var size := buffers.get_internal_size()
	if size.x == 0 or size.y == 0: return
	if size != _size: _make(size)
	var colour := buffers.get_color_layer(0)
	var glows: Array[RDUniform] = []
	for i in 5: glows.append(look(i, _glow[i * 2 + 1]))
	draw(colour, _bright, _half[0], _given(Vector2.ZERO, 0), glows0())
	var from := _bright
	for i in 5:
		var one := Vector2.ONE / Vector2(_half[i])
		draw(from, _glow[i * 2], _half[i], _given(Vector2(one.x, 0), 1, REACH[i]), glows0())
		draw(_glow[i * 2], _glow[i * 2 + 1], _half[i], _given(Vector2(0, one.y), 1, REACH[i]), glows0())
		from = _glow[i * 2 + 1]
	draw(colour, _whole, size, _given(Vector2.ZERO, 2), glows)
	rd.texture_copy(_whole, colour, Vector3.ZERO, Vector3.ZERO, Vector3(size.x, size.y, 1), 0, 0, 0, 0)

## the steps before the last read none of these, but the program wants something in every place
func glows0() -> Array[RDUniform]:
	var l: Array[RDUniform] = []
	for i in 5: l.append(look(i, _whole))
	return l
