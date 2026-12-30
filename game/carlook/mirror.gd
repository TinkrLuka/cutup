class_name CarMirror
extends SubViewport
## What the paint mirrors: a small live picture of the street around your car, one of its six sides every other picture, softer copies once per round.
## The same as `render` in browser/src/world/tokyo.ts. The road shows itself to it on visual layer 4.

const SIZE := 256
const LEVELS := 9
const LOOK := [[Vector3.RIGHT, Vector3.UP], [Vector3.LEFT, Vector3.UP], [Vector3.UP, Vector3.FORWARD], [Vector3.DOWN, Vector3.BACK], [Vector3.BACK, Vector3.UP], [Vector3.FORWARD, Vector3.UP]]
var texture := TextureCubemapRD.new()
var caught := PackedVector3Array()   ## where the car was when each side was drawn
var soft := PackedVector3Array()     ## the same for the softer copies
var filled := false                  ## all six sides are there
var _eye := Camera3D.new()
var _copy: Copy
var _side := 5
var _todo := 0
var _turn := false
var _last := Vector3.INF

func _init() -> void:
	size = Vector2i(SIZE, SIZE); use_hdr_2d = true; msaa_3d = Viewport.MSAA_DISABLED; render_target_update_mode = SubViewport.UPDATE_DISABLED; positional_shadow_atlas_size = 0
	caught.resize(6); soft.resize(6); _copy = Copy.new(); texture.texture_rd_rid = _copy.cube
	_eye.fov = 90; _eye.near = 0.3; _eye.far = 900; _eye.cull_mask = 4
	var plain := Environment.new(); plain.background_mode = Environment.BG_COLOR; plain.background_color = Color.BLACK; plain.tonemap_mode = Environment.TONE_MAPPER_LINEAR; _eye.environment = plain
	_eye.compositor = Compositor.new(); _eye.compositor.compositor_effects = [_copy]; add_child(_eye)

func _ready() -> void:
	world_3d = get_parent().get_viewport().find_world_3d(); _eye.make_current()

func draw(at: Vector3) -> void:
	if at.distance_to(_last) > 12: _todo = 6; filled = false # put somewhere else: all sides, one after the other
	_last = at; _turn = not _turn
	if not _turn and _todo <= 0: return
	_todo -= 1; _side = (_side + 1) % 6; caught[_side] = at
	_eye.look_at_from_position(at, at + LOOK[_side][0], LOOK[_side][1]); _copy.side = _side
	if _side == 5: soft = caught.duplicate()
	if _todo == 0: filled = true
	render_target_update_mode = SubViewport.UPDATE_ONCE

func shift(by: Vector3) -> void:
	for i in 6: caught[i] += by; soft[i] += by
	_last += by

class Copy extends Compute:
	var side := 0
	var cube := RID()
	var _parts: Array[RID] = [] # side * LEVELS + level
	func _init() -> void:
		super("res://carlook/cube.glsl")
		if not ready: return
		var f := RDTextureFormat.new(); f.format = RenderingDevice.DATA_FORMAT_R16G16B16A16_SFLOAT; f.width = SIZE; f.height = SIZE; f.array_layers = 6; f.mipmaps = LEVELS; f.texture_type = RenderingDevice.TEXTURE_TYPE_CUBE
		f.usage_bits = RenderingDevice.TEXTURE_USAGE_SAMPLING_BIT | RenderingDevice.TEXTURE_USAGE_STORAGE_BIT | RenderingDevice.TEXTURE_USAGE_CAN_COPY_TO_BIT | RenderingDevice.TEXTURE_USAGE_CAN_COPY_FROM_BIT
		cube = rd.texture_create(f, RDTextureView.new()); rd.texture_clear(cube, Color.BLACK, 0, LEVELS, 0, 6)
		for s in 6: for l in LEVELS: _parts.append(rd.texture_create_shared_from_slice(RDTextureView.new(), cube, s, l))
	func _render_callback(_type: int, data: RenderData) -> void:
		if not ready: return
		var buffers: RenderSceneBuffersRD = data.get_render_scene_buffers()
		draw(buffers.get_color_layer(0), _parts[side * LEVELS], Vector2i(SIZE, SIZE), PackedInt32Array([0, 0, 0, 0]).to_byte_array())
		if side != 5: return
		for s in 6: for l in range(1, LEVELS): draw(_parts[s * LEVELS + l - 1], _parts[s * LEVELS + l], Vector2i(SIZE >> l, SIZE >> l), PackedInt32Array([1, 0, 0, 0]).to_byte_array())
