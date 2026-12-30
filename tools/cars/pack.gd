extends SceneTree
## Packs what shapes.mjs and convert.mjs took out of the browser game into files the engine loads.
##   Godot --headless --path game -s "$PWD/tools/cars/pack.gd" -- <folder>          (after an --import, so the pictures are known)
var from := ""
var all: Dictionary
var table: Dictionary
var bin: FileAccess
const OUT := "res://carlook/data/"

func _initialize() -> void:
	from = OS.get_cmdline_user_args()[0]
	all = JSON.parse_string(FileAccess.get_file_as_string(from + "/shapes.json")); table = JSON.parse_string(FileAccess.get_file_as_string(from + "/table.json"))
	bin = FileAccess.open(from + "/shapes.bin", FileAccess.READ)
	materials()
	for id: String in all.cars: save(car(all.cars[id]), id)
	for i in all.kinds.size(): save(street(all.kinds[i]), "street%d" % i)
	var bits := {}
	for k: String in all.bits: bits[k] = simple(all.bits[k])
	save(bits, "bits")
	cube(all.street, "standin"); cube(all.sky, "sky")
	var l: Dictionary = all.light; save({ numbers = l.numbers, caught = l.caught, caughtSoft = l.caughtSoft, tones = l.tones, cars = l.cars, sizes = l.sizes, lamps = l.lamps, s = l.s, place = floats(l.place) }, "../test/light")
	quit()

func bytes(o: Variant) -> PackedByteArray:
	if o is String: return Marshalls.base64_to_raw(o) if o != "" else PackedByteArray()
	bin.seek(int(o.at)); return bin.get_buffer(int(o.bytes))
func floats(o: Variant) -> PackedFloat32Array:
	return PackedFloat32Array(o) if o is Array else bytes(o).to_float32_array()
func vec3s(o: Variant) -> PackedVector3Array:
	var f := floats(o); var v := PackedVector3Array(); v.resize(f.size() / 3)
	for i in v.size(): v[i] = Vector3(f[i * 3], f[i * 3 + 1], f[i * 3 + 2])
	return v
func vec2s(o: Variant) -> PackedVector2Array:
	var f := floats(o); var v := PackedVector2Array(); v.resize(f.size() / 2)
	for i in v.size(): v[i] = Vector2(f[i * 2], f[i * 2 + 1])
	return v
## corners of every face the other way round: this engine calls clockwise the front
func faces(o: Variant, count: int, add := 0) -> PackedInt32Array:
	var n := bytes(o).to_int32_array()
	if n.is_empty(): n = PackedInt32Array(range(count))
	for i in range(0, n.size(), 3):
		var b := n[i + 1]; n[i] += add; n[i + 1] = n[i + 2] + add; n[i + 2] = b + add
	return n
func v3(a: Array) -> Vector3: return Vector3(a[0], a[1], a[2])
func vec(a: Array) -> Variant: return Vector2(a[0], a[1]) if a.size() == 2 else v3(a) if a.size() == 3 else Vector4(a[0], a[1], a[2], a[3]) if a.size() == 4 else a
func save(info: Dictionary, name: String) -> void:
	var r := CarShape.new(); r.info = info
	var e := ResourceSaver.save(r, OUT + name + ".res", ResourceSaver.FLAG_COMPRESS); if e: print("CANNOT SAVE ", name, e)

## a mesh that never bends
func simple(d: Dictionary) -> Dictionary:
	var out := { material = d.get("material", ""), order = int(d.get("order", 0)), max = int(d.get("max", 0)) }
	if d.has("at"): out.at = v3(d.at)
	if d.has("spins"): out.spins = d.spins
	if d.has("centre"): out.centre = v3(d.centre)
	if not d.has("position"): return out
	out.position = vec3s(d.position); out.index = faces(d.get("index", ""), out.position.size())
	for k: String in ["normal", "own", "color"]: if d.has(k): out[k] = vec3s(d[k])
	if d.has("uv"): out.uv = vec2s(d.uv)
	for k: String in ["_ao", "aCover", "core"]: if d.has(k): out[k] = floats(d[k])
	return out

## pieces that always go together, of one material, become one
func joined(d: Dictionary, detailed: bool) -> Dictionary:
	var part := {}; var pane := {}; var where := []; var sets := {}; var list: Array[Dictionary] = []
	for i in d.parts.size(): for s: float in d.parts[i].skins: part[int(s)] = i
	for i in d.panes.size(): for s: float in d.panes[i].skins: pane[int(s)] = i
	for i in d.skins.size():
		var s: Dictionary = d.skins[i]; var cabin := false
		for n: String in s.chain: if n in ["windshield", "interior", "steering"]: cabin = true
		var key := "%d|%d|%s|%s|%s|%s|%s" % [part.get(i, -1), pane.get(i, -1), s.material, s.order, s.glass, s.lining, cabin]
		if s.name == "inside": key += "inside"
		if not sets.has(key):
			sets[key] = list.size(); list.append({ part = part.get(i, -1), pane = pane.get(i, -1), material = s.material, order = int(s.order), glass = s.glass, lining = s.lining, cabin = cabin, groups = 0, name = s.name,
				rest = PackedVector3Array(), normal = PackedVector3Array(), group = PackedInt32Array(), index = PackedInt32Array(), uv = PackedVector2Array(), _ao = PackedFloat32Array(), color = PackedVector3Array(), paneAt = PackedVector2Array() })
		var g: Dictionary = list[sets[key]]; var at: int = g.rest.size(); where.append(Vector2i(sets[key], at))
		g.rest.append_array(vec3s(s.rest)); g.normal.append_array(vec3s(s.normal)); g.index.append_array(faces(s.index, int(s.count), at))
		var gr := bytes(s.group).to_int32_array()
		for k in gr.size(): gr[k] += g.groups
		g.group.append_array(gr); g.groups += int(s.groups)
		var n := int(s.count)
		if s.has("uv"): g.uv.append_array(vec2s(s.uv))
		else:
			var e := PackedVector2Array(); e.resize(n); g.uv.append_array(e)
		if s.has("_ao"): g._ao.append_array(floats(s._ao))
		elif detailed:
			var e := PackedFloat32Array(); e.resize(n); e.fill(1.0); g._ao.append_array(e)
		if s.has("color"): g.color.append_array(vec3s(s.color))
		if s.has("paneAt"): g.paneAt.append_array(vec2s(s.paneAt))
	var out := { bounds = [v3(d.bounds[0]), v3(d.bounds[1])], fold = d.fold, pieces = list, parts = [], panes = [], wheels = [] }
	for p: Dictionary in d.parts: out.parts.append({ name = p.name, limit = p.limit, centre = v3(p.centre), low = v3(p.box[0]), high = v3(p.box[1]), hinge = p.hinge, size = p.size })
	for p: Dictionary in d.panes:
		var q := { low = v3(p.box[0]), high = v3(p.box[1]), centre = v3(p.centre) }
		for k: String in ["kind", "broken"]: if p.has(k): q[k] = p[k]
		if p.has("kind"):
			for k: String in ["u", "v", "n", "o", "up", "facing"]: q[k] = vec(p[k])
			q.top = p.top; var f := floats(p.spots) # which corner each spot of the pane hangs on
			for i in range(0, f.size(), 9):
				var w: Vector2i = where[int(f[i])]; f[i] = w.x
				for k in range(1, 4): f[i + k] += w.y
			q.spots = f
		out.panes.append(q)
	return out

func car(d: Dictionary) -> Dictionary:
	var out := joined(d, true)
	out.contact = simple(d.contact); out.brakeLamp = d.brakeLamp; out.brakeGlow = d.brakeGlow; out.tail = v3(d.tail); out.crumbs = simple(d.crumbs); out.glow = []
	for g: Dictionary in d.glow: out.glow.append({ at = v3(g.at), blue = g.blue })
	for w: Dictionary in d.rolls: out.wheels.append({ at = v3(w.at), list = w.list.map(simple) })
	print(d.skins.size(), " pieces became ", out.pieces.size()); return out

func street(d: Dictionary) -> Dictionary:
	var out := joined(d, false); out.looks = d.looks; out.name = d.name; out.size = v3(d.size); out.truck = d.truck; out.paints = d.paints; out.copies = int(d.copies)
	out.wheels = d.wheels.map(simple); out.crowd = simple(d.crowd)
	if d.has("away"): out.away = simple(d.away); out.dress = d.dress; out.plates = d.plates
	return out

func cube(d: Dictionary, name: String) -> void:
	var list: Array[Image] = []; var size := int(d.size); var levels := int(d.levels)
	for f in 6:
		var a := PackedByteArray()
		for l in levels: a.append_array(bytes(d.sides[f * levels + l]))
		var i := Image.create_from_data(size, size, true, Image.FORMAT_RGBAH, a); i.convert(Image.FORMAT_RGBE9995); list.append(i)
	save({ kind = "cube", wide = size, high = size, mips = true, format = Image.FORMAT_RGBE9995, list = list.map(func(i: Image) -> PackedByteArray: return i.get_data()) }, name)

func materials() -> void:
	var pictures := {}; var out := {}; var layers := 0
	for id: String in all.files:
		var f: Dictionary = all.files[id]; var path := ""
		if f.has("file"):
			var n: String = f.file.get_basename().replace("mine-veil", "mine-bumper")
			for e: String in [".webp", ".png"]: if FileAccess.file_exists("res://carlook/pictures/" + n + e): path = "res://carlook/pictures/" + n + e
			if path == "": print("NO PICTURE ", f.file)
		elif f.kind == "target": path = "marks"
		elif f.kind == "cube": path = "sky"
		elif int(f.deep) > 1:
			var list := []; var b := bytes(f.raw); var one := int(f.wide) * int(f.high) * 4
			for i in int(f.deep): var p := Image.create_from_data(int(f.wide), int(f.high), false, Image.FORMAT_RGBA8, b.slice(i * one, (i + 1) * one)); p.generate_mipmaps(); list.append(p.get_data())
			path = ["patterns", "letters"][layers]; layers += 1; save({ kind = "layers", wide = int(f.wide), high = int(f.high), mips = true, format = Image.FORMAT_RGBA8, list = list }, path)
		elif int(f.wide) == 16:
			path = "lut"; save({ kind = "flat", wide = 16, high = 16, mips = false, format = Image.FORMAT_RGH, list = [bytes(f.raw)] }, "lut")
		else: path = "black" # light on the ground of a map that is not in this version
		pictures[id] = path
	for name: String in table:
		var m: Dictionary = table[name]; var set := {}
		for k: String in m.params:
			var p: Dictionary = m.params[k]
			if p.has("picture"): set[k] = pictures.get(p.picture, "missing")
			elif not p.has("value"): print("NO VALUE ", name, " ", k)
			elif p.value is Array:
				set[k] = vec(p.value)
			else: set[k] = p.value
		out[name] = { shader = m.shader, order = m.order, transparent = m.transparent, set = set }
	save(out, "materials")
