class_name CarCrowd
extends Node3D
## The other cars. All of one kind are drawn at once; a car hit for the first time swaps to a copy that can bend (see wrecks.gd).
## Row of a car in `cars`: SPLIT.md. The colours, plates and dress of a car come out of its number and its birthday, as in browser/src/render/trafficMesh.ts.

const ROW := 24
const MANY := 130
const NEAR := 26.0 ## metres to the eye inside which the fine model is drawn
enum C { LIVE, X, Y, Z, QX, QY, QZ, QW, S, D, SPEED, HALF_LEN, HALF_WID, HEIGHT, SHADE, MODEL, KIND, BORN, LAMP, BRAKING, HURT, WRECK, FLASH, LEVEL }

var kinds: Array[Dictionary] = []
var hidden := {}                      ## cars drawn by a breakable copy instead
var look: Array = []                  ## per car: [born, model, kind, paint]
var where: Array[Transform3D] = []
var _sets: Array[Dictionary] = []     ## near ones 0..7, light ones 8..10
var _lit: Dictionary
var _frame: Dictionary
var _beams: Dictionary

func _init() -> void:
	name = "Crowd"
	for i in 8: var d := CarLook.shape("street%d" % i); kinds.append(d); _sets.append(_many(d.crowd, 3))
	for i in range(5, 8): _sets.append(_many(kinds[i].away, 3))
	var bits := CarLook.shape("bits")
	_lit = _many(bits.signLit, 1); _frame = _many(bits.signFrame, 1); _beams = _many(bits.beams, 1)
	look.resize(MANY); where.resize(MANY)

func _many(d: Dictionary, layers: int) -> Dictionary:
	var m := MultiMesh.new(); m.transform_format = MultiMesh.TRANSFORM_3D; m.use_custom_data = true
	m.mesh = CarLook.mesh(d, CarLook.material(d.material)); m.instance_count = MANY; m.visible_instance_count = 0; m.custom_aabb = AABB(Vector3(-400, -60, -400), Vector3(800, 120, 800))
	var o := MultiMeshInstance3D.new(); o.multimesh = m; o.layers = layers; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(o)
	var list := PackedFloat32Array(); list.resize(MANY * 16)
	return { many = m, node = o, list = list, count = 0 }

static func _put(s: Dictionary, b: Basis, at: Vector3, c: Color) -> void:
	var l: PackedFloat32Array = s.list; var o: int = s.count * 16; s.count += 1
	var x := b.x; var y := b.y; var z := b.z
	l[o] = x.x; l[o + 1] = y.x; l[o + 2] = z.x; l[o + 3] = at.x
	l[o + 4] = x.y; l[o + 5] = y.y; l[o + 6] = z.y; l[o + 7] = at.y
	l[o + 8] = x.z; l[o + 9] = y.z; l[o + 10] = z.z; l[o + 11] = at.z
	l[o + 12] = c.r; l[o + 13] = c.g; l[o + 14] = c.b; l[o + 15] = c.a

## which everyday car stands for this one, and what it wears
func _wear(i: int, born: float, model: int, kind: int, half_len: float, high: float) -> Array:
	var k := 4 + model if model > 0 else 4 if kind == 1 else 3 if half_len > 2.8 else 0 if high < 1.47 else 1 if high < 1.58 else 2
	var v := sin(i * 12.9 + born * 78.2) * 43758.5; v -= floorf(v); var d := kinds[k]
	if k < 5: var c: Array = d.paints[int(v * d.paints.size())]; return [born, model, k, Color(c[0], c[1], c[2], 0)]
	var sum := 0.0; for l: Dictionary in d.dress: sum += l.share
	var t := v * sum; var n := 0
	while n < d.dress.size() - 1 and t > d.dress[n].share: t -= d.dress[n].share; n += 1
	var plate: int = int(d.plates[0]) + int(fmod(v * 977.3, 1.0) * (d.plates[1] - d.plates[0])); var c: Array = d.dress[n].colours[0]
	return [born, model, k, Color(c[0], c[1], c[2], plate + 32 * (n + 32 * int(fmod(v * 331.7, 1.0) * 3)))]

func paint_of(i: int) -> Color: return look[i][3] if look[i] else Color(0.5, 0.5, 0.5)

func show_cars(a: PackedFloat32Array, time: float, eye: Vector3, flat: Transform3D) -> void:
	for s in _sets: s.count = 0
	_lit.count = 0; _frame.count = 0; _beams.count = 0
	var lit := fmod(time, 0.72) < 0.4; var rides := CarNumbers.rides; var second := CarNumbers.CARS * 4; var third := second * 2
	for i in a.size() / ROW:
		var o := i * ROW
		if a[o] < 0.5: continue
		var model := int(a[o + C.MODEL]); var hot := model >= 16; model &= 15
		var l: Variant = look[i]
		if l == null or l[0] != a[o + C.BORN] or l[1] != model: l = _wear(i, a[o + C.BORN], model, int(a[o + C.KIND]), a[o + C.HALF_LEN], a[o + C.HEIGHT]); look[i] = l
		var b := Basis(Quaternion(a[o + 4], a[o + 5], a[o + 6], a[o + 7])); var at := Vector3(a[o + 1], a[o + 2], a[o + 3]); where[i] = Transform3D(b, at)
		var h := a[o + C.HEIGHT]; var size := Vector3(a[o + C.HALF_WID] * 2, h, a[o + C.HALF_LEN] * 2)
		var wreck := int(a[o + C.WRECK]); var warn := wreck > 0 or a[o + C.HURT] > 0.1
		# place on the road, which way it points, brake lamps; place in the world and blinker; paint
		var n := (i + 1) * 4; var spot := flat * at; var c: Color = l[3]
		rides[n] = a[o + C.S]; rides[n + 1] = a[o + C.D]; rides[n + 2] = atan2(-b.z.x, b.z.z); rides[n + 3] = -0.15 if wreck == 3 else 0.0 if warn else a[o + C.BRAKING]
		rides[second + n] = spot.x; rides[second + n + 1] = spot.y; rides[second + n + 2] = spot.z; rides[second + n + 3] = 0.0 if not lit or wreck == 3 else 2.0 if warn else a[o + C.LAMP]
		rides[third + n] = c.r; rides[third + n + 1] = c.g; rides[third + n + 2] = c.b; rides[third + n + 3] = c.a
		if not hidden.has(i):
			var k: int = l[2]; if k > 4 and Vector2(at.x - eye.x, at.z - eye.z).length_squared() > NEAR * NEAR: k += 3
			_put(_sets[k], Basis(b.x * size.x, b.y * size.y, b.z * size.z), at, Color(i + 1, 0, 0, 0))
		if hot: _sign(i, b, at, h, size.z, _heat(wreck, a[o + C.LEVEL], a[o + C.HURT], time))
		if a[o + C.FLASH] > 0.5 and _beams.count < 2:
			var high := 1.7 if int(a[o + C.KIND]) == 1 else h; _put(_beams, Basis(b.x * size.x * 1.01, b.y * high, b.z * size.z * 1.012), at, Color.WHITE)
	for s: Dictionary in _sets + [_lit, _frame, _beams]:
		var m: MultiMesh = s.many; m.visible_instance_count = s.count; s.node.visible = s.count > 0
		if s.count > 0: m.buffer = s.list

## How bright the sign on this roof is: dark on a wreck, a low red while calm, blazing and flickering once the driver is after you.
func _heat(wreck: int, level: float, hurt: float, time: float) -> float:
	if wreck == 3: return 0.05
	if level <= 0: return 0.8
	return (2.1 + 0.75 * sin(time * (17.0 if level > 2 else 8.0))) * (0.2 if hurt > 0.5 and sin(time * 31) + sin(time * 47) > 1.9 - hurt * 1.6 else 1.0)

func _sign(_i: int, b: Basis, at: Vector3, high: float, long: float, heat: float) -> void:
	var p := at + b.y * (high - 0.012) + b.z * long * 0.07; var f := 0.45 + 0.4 * heat
	_put(_lit, b, p, Color(heat, heat, heat)); _put(_frame, b, p, Color(f, f, f))
