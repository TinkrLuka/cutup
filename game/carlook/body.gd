class_name CarBody
extends Node3D
## One of your cars, the orange one or the police car: body, parts that can hang or fall off, wheels that steer, spin and blur, lamps.
## Stands where the browser game's `model.root` stands. Space: +x right, +y up, -z forward, metres.

const FLAT := ["left front", "right front", "left rear", "right rear"]
var id := ""
var info: Dictionary
var frame := Node3D.new()              ## heaves, dives and leans; the wheels do not hang on it
var parts: Array[Node3D] = []          ## hood, doors, bumpers: each turns around its own hinge
var pieces: Array[MeshInstance3D] = []
var wheels: Array[Node3D] = []
var struts: Array[Node3D] = []
var spinners: Array[Node3D] = []
var contact: MeshInstance3D
var tails: Array[MeshInstance3D] = []
var brake: ShaderMaterial
var flame: MeshInstance3D
var lamps: Array[Dictionary] = []      ## on the roof of the police car: { glow, level }
var stuff := {}                        ## this car's own materials by name
var gone := {}                         ## parts that fell off, by number
var _fading: Array[Dictionary] = []    ## per wheel: materials that fade while it spins fast
var _faded := PackedFloat32Array([-1, -1, -1, -1])
var _cabin: Array[MeshInstance3D] = []
## seen in the wet road as well; the rest makes no difference there
const MIRRORED := "^(orange|white|black|hoodblack|gloss|plastic|underside|rubber|tire|chrome|red|tail|flash|lens_red|wheel|plate|glass_rear)"

func _init(which: String) -> void:
	id = which; info = CarLook.shape(which); name = which
	add_child(frame); var seen := RegEx.create_from_string(MIRRORED)
	for p: Dictionary in info.parts:
		var o := Node3D.new(); o.name = p.name; frame.add_child(o); parts.append(o)
	for p: Dictionary in info.pieces:
		var m := paint(p.material); var o := CarLook.node(CarLook.mesh(p, m, 0.6), 3 if seen.search(p.material.get_slice(".", 1)) else 1)
		(parts[p.part] if p.part >= 0 else frame).add_child(o); pieces.append(o)
		if p.cabin: _cabin.append(o)
	for w: Dictionary in info.wheels:
		var o := Node3D.new(); var strut := Node3D.new(); var spin := Node3D.new(); o.position = w.at
		add_child(o); o.add_child(strut); strut.add_child(spin); wheels.append(o); struts.append(strut); spinners.append(spin)
		var fade := { turning = [], letters = [], tire = [], disc = null, all = [] }
		for l: Dictionary in w.list:
			var m := CarLook.material(l.material, true) if l.spins else paint(l.material); var n: String = l.material.get_slice(".", 1)
			var t := CarLook.node(CarLook.mesh(l, m, 0.05), 3 if seen.search(n) else 1); (spin if l.spins else strut).add_child(t)
			if l.spins: fade.all.append(m); t.set_meta("material", l.material)
			if n == "spoke_blur": fade.disc = t
			elif n == "decal_spoke": fade.letters.append(m)
			elif n.begins_with("decal_tire"): fade.tire.append(m)
			elif m.render_priority == 0: fade.turning.append(t)
		_fading.append(fade)
	contact = CarLook.node(CarLook.mesh(info.contact, CarLook.material(info.contact.material))); add_child(contact)
	brake = paint(info.brakeLamp)
	for k in [-1, 1]:
		var s := CarLook.flare(Vector3(1, 0.06, 0.03)); s.position = Vector3(k * info.tail.x, info.tail.y, info.tail.z + 0.12); s.scale = Vector3.ONE * 0.75; frame.add_child(s); tails.append(s)
	for g: Dictionary in info.glow:
		var s := CarLook.flare(Vector3(0.08, 0.2, 1) if g.blue else Vector3(1, 0.05, 0.02)); s.position = g.at; s.visible = false; frame.add_child(s); lamps.append({ glow = s, level = 0.0 })
	var f: Dictionary = CarLook.shape("bits").flame
	flame = CarLook.node(CarLook.mesh(f, CarLook.material(f.material), 0.3)); flame.position = Vector3(-0.52 if id == "cop" else 0.6, 0.27, 2.12); flame.visible = false; add_child(flame)
	for i in 4: blur(i, 0.0)

## a material of this car alone, so its paint and lamps change nobody else's
func paint(what: String) -> ShaderMaterial:
	if not stuff.has(what): stuff[what] = CarLook.material(what, true)
	return stuff[what]

func in_cabin(on: bool) -> void:
	for o in _cabin: o.visible = on

## Spokes melt into a silver disc when the wheel turns too far from one 60th of a second to the next.
func blur(i: int, turned: float) -> void:
	var t := clampf((absf(turned) - 0.26) / 0.3, 0, 1); var f := roundf(t * t * (3 - 2 * t) * 100) / 100
	if f == _faded[i]: return
	_faded[i] = f; var w := _fading[i]
	w.disc.visible = f > 0; w.disc.mesh.surface_get_material(0).set_shader_parameter("u0", f)
	for o: MeshInstance3D in w.turning: o.visible = f < 1; o.mesh.surface_get_material(0).set_shader_parameter("u0", f)
	for m: ShaderMaterial in w.letters: m.set_shader_parameter("m_opacity", 1 - f)
	for m: ShaderMaterial in w.tire: m.set_shader_parameter("m_opacity", 1 - 0.8 * f)

func braking(on: bool, left: bool, right: bool) -> void:
	brake.set_shader_parameter("m_emissiveIntensity", 60.0 if on else 13.0)
	for i in 2: tails[i].visible = [left, right][i]; tails[i].scale = Vector3.ONE * (1.85 if on else 0.75)
	var t: Vector3 = info.tail; CarNumbers.put("s_tail", Vector4(t.x, t.y, t.z, (0.222 if on else 0.022) if left or right else 0.0))

## The roof lamps: the left three flash twice, then the right three. Together they colour the road and the walls. Gives what `n_beacon` wants.
func flash(on: bool, clock: float, dt: float) -> Vector4:
	var beat := int(clock / 0.085) % 8; var red := 0.0; var blue := 0.0; var bar := true
	for i in info.parts.size(): if info.parts[i].name == "lightbar" and gone.has(i): bar = false
	for i in lamps.size():
		var l := lamps[i]; var want := 1.0 if on and (beat == 0 or beat == 2 if i < 3 else beat == 4 or beat == 6) else 0.0
		l.level = 1.0 if want > l.level else l.level * exp(-dt * 22); if l.level < 0.01: l.level = 0.0 # instant on, fades like a coil
		l.glow.visible = l.level > 0.04 and bar; l.glow.scale = Vector3.ONE * (0.7 + l.level * 0.9)
		if i == 4: blue += l.level
		else: red += l.level
	return Vector4(red * 0.5, blue * 1.6, fmod(clock * 7.5, TAU * 100), 0)
