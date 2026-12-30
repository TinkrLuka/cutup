class_name CarView
extends Node3D
## Shows the stand-in car and moves its parts the way the driving code says.

const WHEELS := ["wheel_FL", "wheel_FR", "wheel_RL", "wheel_RR"]
const CALIPERS := ["caliper_FL", "caliper_FR", "caliper_RL", "caliper_RR"]
var body := Node3D.new()
var _wheels: Array[Node3D] = []
var _calipers: Array[Node3D] = []
var _rest: Array[Transform3D] = []
var _rest_caliper: Array[Transform3D] = []
var _tail: Array[OmniLight3D] = []

func _init(scene: PackedScene) -> void:
	add_child(body)
	var car := scene.instantiate()
	body.add_child(car)
	for i in 4:
		var wheel: Node3D = car.find_child(WHEELS[i], true, false)
		var caliper: Node3D = car.find_child(CALIPERS[i], true, false)
		_wheels.append(wheel); _rest.append(_place(wheel, car))
		_calipers.append(caliper); _rest_caliper.append(_place(caliper, car))
		for n: Node3D in [wheel, caliper]:
			n.get_parent().remove_child(n); n.owner = null; add_child(n)
	for side in [-1.0, 1.0]:
		var beam := SpotLight3D.new()
		beam.position = Vector3(side * 0.65, 0.66, -2.05); beam.rotation.x = -0.055
		beam.spot_range = 75; beam.spot_angle = 26; beam.spot_attenuation = 0.9; beam.light_energy = 14; beam.light_color = Color(1, 0.95, 0.86); beam.shadow_enabled = side < 0
		body.add_child(beam)
		var tail := OmniLight3D.new()
		tail.position = Vector3(side * 0.6, 0.75, 2.5); tail.light_color = Color(1, 0.06, 0.03); tail.omni_range = 5; tail.light_energy = 0.4
		body.add_child(tail); _tail.append(tail)

static func _place(n: Node3D, top: Node) -> Transform3D:
	var t := n.transform
	var p := n.get_parent()
	while p != top and p is Node3D:
		t = p.transform * t
		p = p.get_parent()
	return (top as Node3D).transform * t if top is Node3D else t

func show_frame(v: PackedFloat64Array) -> void:
	position = Vector3(v[Driving.X], 0, v[Driving.Z])
	rotation = Vector3(0, -v[Driving.YAW], 0)
	body.position.y = v[Driving.HEAVE]
	body.rotation = Vector3(v[Driving.PITCH], 0, v[Driving.ROLL])
	for i in 4:
		var turn := Basis(Vector3.UP, -v[Driving.STEER] if i < 2 else 0.0)
		var spin := Basis(Vector3.RIGHT, -fmod(v[Driving.SPIN + i], TAU))
		_wheels[i].transform = Transform3D(turn * spin * _rest[i].basis, _rest[i].origin)
		_calipers[i].transform = Transform3D(turn * _rest_caliper[i].basis, _rest[i].origin + turn * (_rest_caliper[i].origin - _rest[i].origin))
	for t in _tail: t.light_energy = 2.2 if v[Driving.STOPPING] > 0.5 else 0.4
