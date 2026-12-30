class_name Compute
extends CompositorEffect
## What the two picture effects share: running a small program on the graphics chip over a picture.

var rd: RenderingDevice
var shader := RID()
var pipeline := RID()
var smooth := RID()
var ready := false

func _init(path: String) -> void:
	effect_callback_type = CompositorEffect.EFFECT_CALLBACK_TYPE_POST_TRANSPARENT
	rd = RenderingServer.get_rendering_device()
	if not rd: return
	shader = rd.shader_create_from_spirv((load(path) as RDShaderFile).get_spirv())
	pipeline = rd.compute_pipeline_create(shader)
	var s := RDSamplerState.new()
	s.min_filter = RenderingDevice.SAMPLER_FILTER_LINEAR
	s.mag_filter = RenderingDevice.SAMPLER_FILTER_LINEAR
	s.repeat_u = RenderingDevice.SAMPLER_REPEAT_MODE_CLAMP_TO_EDGE
	s.repeat_v = RenderingDevice.SAMPLER_REPEAT_MODE_CLAMP_TO_EDGE
	smooth = rd.sampler_create(s)
	ready = pipeline.is_valid()

func picture(size: Vector2i) -> RID:
	var f := RDTextureFormat.new()
	f.format = RenderingDevice.DATA_FORMAT_R16G16B16A16_SFLOAT
	f.width = maxi(1, size.x)
	f.height = maxi(1, size.y)
	f.usage_bits = RenderingDevice.TEXTURE_USAGE_SAMPLING_BIT | RenderingDevice.TEXTURE_USAGE_STORAGE_BIT | RenderingDevice.TEXTURE_USAGE_CAN_COPY_FROM_BIT | RenderingDevice.TEXTURE_USAGE_CAN_COPY_TO_BIT
	return rd.texture_create(f, RDTextureView.new())

func look(binding: int, texture: RID) -> RDUniform:
	var u := RDUniform.new()
	u.uniform_type = RenderingDevice.UNIFORM_TYPE_SAMPLER_WITH_TEXTURE
	u.binding = binding
	u.add_id(smooth)
	u.add_id(texture)
	return u

func draw(from: RID, to: RID, size: Vector2i, given: PackedByteArray, more: Array[RDUniform] = []) -> void:
	var out := RDUniform.new()
	out.uniform_type = RenderingDevice.UNIFORM_TYPE_IMAGE
	out.binding = 1
	out.add_id(to)
	var list := rd.compute_list_begin()
	rd.compute_list_bind_compute_pipeline(list, pipeline)
	rd.compute_list_bind_uniform_set(list, UniformSetCacheRD.get_cache(shader, 0, [look(0, from), out]), 0)
	if more: rd.compute_list_bind_uniform_set(list, UniformSetCacheRD.get_cache(shader, 1, more), 1)
	rd.compute_list_set_push_constant(list, given, given.size())
	rd.compute_list_dispatch(list, ceili(size.x / 8.0), ceili(size.y / 8.0), 1)
	rd.compute_list_end()

func _notification(what: int) -> void:
	if what == NOTIFICATION_PREDELETE and shader.is_valid():
		rd.free_rid(shader)
		rd.free_rid(smooth)
