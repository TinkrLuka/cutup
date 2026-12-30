class_name Puddle
extends Compute
## Copies and smears of what the wet road mirrors, kept in textures the road reads.

signal changed # the road has to be told: it keeps holding on to the pictures of the old size
const DAMP := 0.115
const DRY := 0.22
const TALL := 0.563
const NAMES := ["p_mirror0", "p_mirror1", "p_mirror2", "p_mirror3", "p_side", "p_damp", "p_dry"]
var textures := {}
var _size := Vector2i.ZERO
var _made: Array[RID] = []
var _sizes: Array[Vector2i] = []

func _init() -> void:
	super("res://shaders/puddle.glsl")
	for n: String in NAMES: textures[n] = Texture2DRD.new()

func resize(size: Vector2i) -> void:
	if size == _size or not ready: return
	var old := _made.duplicate()
	_made.clear()
	_size = size
	var small := Vector2i(ceili(size.x / 8.0), ceili(size.y / 8.0))
	_sizes = [size, size / 2, size / 4, size / 8, small, small, small]
	for i in NAMES.size():
		_made.append(picture(_sizes[i]))
		textures[NAMES[i]].texture_rd_rid = _made[i]
	changed.emit()
	for t: RID in old: rd.free_rid(t)

func _render_callback(_type: int, data: RenderData) -> void:
	if _made.is_empty(): return
	var buffers: RenderSceneBuffersRD = data.get_render_scene_buffers()
	if buffers.get_internal_size() != _size: return
	var from := buffers.get_color_layer(0)
	var given := func(way: Vector2, taps := 0, spread := 1.0, most := 60000.0) -> PackedByteArray:
		var b := PackedFloat32Array([way.x, way.y, 0, spread, most, 0, 0, 0]).to_byte_array()
		b.encode_s32(8, taps)
		return b
	for i in 4:
		draw(from, _made[i], _sizes[i], given.call(Vector2.ZERO))
		from = _made[i]
	draw(_made[3], _made[4], _sizes[4], given.call(Vector2(_size.y * DAMP * TALL * 0.25 / 2.0 / _size.x, 0), 4, 2.0, 70.0))
	draw(_made[4], _made[5], _sizes[5], given.call(Vector2(0, DAMP * TALL / 5.0), 11, 5.0, 70.0))
	draw(_made[5], _made[6], _sizes[6], given.call(Vector2(0, sqrt(DRY * DRY - DAMP * DAMP) * TALL / 2.6), 6, 2.6, 70.0))
