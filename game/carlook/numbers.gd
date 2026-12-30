class_name CarNumbers
extends RefCounted
## The numbers every car material shares, handed to the graphics chip once a picture instead of to 150 materials one by one.
## They must exist before the first car shader is loaded: call `begin` first.

const F := RenderingServer.GLOBAL_VAR_TYPE_FLOAT
const V2 := RenderingServer.GLOBAL_VAR_TYPE_VEC2
const V3 := RenderingServer.GLOBAL_VAR_TYPE_VEC3
const V4 := RenderingServer.GLOBAL_VAR_TYPE_VEC4
const CARS := 131 # you and 130 others
const NEAR := 28
enum Row { CAUGHT, CAUGHT_SOFT, TONES, CARS_NEAR, SIZES }

static var ready := false
static var lists := PackedFloat32Array()  ## 5 rows of 28 times 4
static var rides := PackedFloat32Array()  ## 3 rows of 131 times 4: place on the road, place in the world, paint
static var _lists: ImageTexture
static var _rides: ImageTexture

static func begin() -> void:
	if ready: return
	ready = true
	lists.resize(5 * NEAR * 4); rides.resize(3 * CARS * 4)
	_lists = ImageTexture.create_from_image(_picture(lists, NEAR, 5)); _rides = ImageTexture.create_from_image(_picture(rides, CARS, 3))
	var start := {
		car_s_car = [V2, Vector2()], car_s_ahead = [V2, Vector2(0, -1)], car_s_at = [V2, Vector2()], car_s_floor = [F, 0.0], car_s_tail = [V4, Vector4(0.6, 0.8, 2.1, 0)], car_s_streetSize = [V2, Vector2(6.2, 9.2)],
		car_s_glareMost = [F, 16.0], car_s_daylight = [F, 0.1], car_p_night = [V3, Vector3(0.62, 0.86, 0.5)], car_p_mirror = [V3, Vector3(1.05, 0.9, 0.7)], car_p_gloss = [F, 1.0],
		car_n_count = [RenderingServer.GLOBAL_VAR_TYPE_INT, 1], car_n_beacon = [V4, Vector4()], car_n_travel = [F, 0.0], car_n_mirrored = [F, 0.0], car_n_tunnel = [V2, Vector2(-1e6, -1e6)], car_n_street = [V2, Vector2(-1e6, -1e6)],
		car_n_neon = [V3, Vector3(0.3, 0.25, 0.36)], car_n_tube = [V3, Vector3(1, 0.5, 0.12)],
		car_env = [RenderingServer.GLOBAL_VAR_TYPE_SAMPLERCUBE, null], car_numbers = [RenderingServer.GLOBAL_VAR_TYPE_SAMPLER2D, _lists], car_rides = [RenderingServer.GLOBAL_VAR_TYPE_SAMPLER2D, _rides],
	}
	for i in 5:
		start["car_lamp_at%d" % i] = [V3, Vector3()]; start["car_lamp_light%d" % i] = [V3, Vector3()]
	for k: String in start: RenderingServer.global_shader_parameter_add(k, start[k][0], start[k][1])

static func _picture(a: PackedFloat32Array, w: int, h: int) -> Image:
	return Image.create_from_data(w, h, false, Image.FORMAT_RGBAF, a.to_byte_array())

static func put(what: String, value: Variant) -> void:
	RenderingServer.global_shader_parameter_set("car_" + what, value)

static func row(which: Row, i: int, v: Vector4) -> void:
	var o := (which * NEAR + i) * 4
	lists[o] = v.x; lists[o + 1] = v.y; lists[o + 2] = v.z; lists[o + 3] = v.w

static func send() -> void:
	_lists.update(_picture(lists, NEAR, 5)); _rides.update(_picture(rides, CARS, 3))
