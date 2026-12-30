class_name Bank
extends RefCounted
## Money, what you own, what is on the car. Ported from browser/src/garage/bank.ts; saved in the same words in user://.

var money := 0.0
## everything ever earned, for the pause screen
var earned := 0.0
## ids, in the order you got them (the values mean nothing)
var owned := {}
var fitted := {}
var wearing: Dictionary = Shop.data.factory.duplicate()
## where it is saved, "" = nowhere
var path := ""
var _dirty := false

func _init(file := "") -> void:
	path = file
	if path and FileAccess.file_exists(path): read(FileAccess.get_file_as_string(path))

static func _cash(v: Variant) -> float: return maxf(0.0, v) if v is float and is_finite(v) else 0.0

## An unreadable or cheated file does no harm.
func read(text: String) -> void:
	var json := JSON.new()
	if json.parse(text) != OK or not json.data is Dictionary: return
	var f: Dictionary = json.data
	money = _cash(f.get("money")); earned = _cash(f.get("earned"))
	if f.get("owned") is Array:
		for id in f.owned:
			if id is String and (Shop.parts.has(id) and not Shop.parts[id].has("later") or Shop.looks.has(id)): owned[id] = true
	# only parts that exist, sit in their own slot and are paid for
	var parts: Dictionary = f.fitted if f.get("fitted") is Dictionary else {}
	var look: Dictionary = f.wearing if f.get("wearing") is Dictionary else {}
	for s in Shop.data.slots:
		var id: Variant = parts.get(s.id)
		if id is String and owned.has(id) and Shop.parts.has(id) and Shop.parts[id].slot == s.id: fitted[s.id] = id
	for k in Shop.data.kinds:
		var id: Variant = look.get(k.id)
		if id is String and has_look(id) and Shop.looks[id].kind == k.id: wearing[k.id] = id

func earn(amount: float) -> void: money += amount; earned += amount; _dirty = true
## Never goes below zero. Returns what was really paid.
func charge(amount: float) -> float:
	var paid := minf(floorf(money), maxf(0.0, Shop.whole(amount)))
	money -= paid
	if paid: _dirty = true
	return paid

## "ok", "money" (not enough) or "no"
func buy(id: String) -> String:
	var p: Dictionary = Shop.parts.get(id, {})
	if not p or p.has("later") or owned.has(id): return "no"
	if money < p.price: return "money"
	money -= p.price; owned[id] = true; fitted[p.slot] = id; _change()
	return "ok"
func fit(id: String) -> String:
	if not Shop.parts.has(id) or not owned.has(id): return "no"
	fitted[Shop.parts[id].slot] = id; _change()
	return "ok"
func remove(slot: String) -> void:
	if fitted.erase(slot): _change()

func has_look(id: String) -> bool: return Shop.looks.has(id) and (Shop.looks[id].price == 0 or owned.has(id))
## Buys the look if it is not yours yet, then puts it on.
func wear(id: String) -> String:
	if not Shop.looks.has(id): return "no"
	var l: Dictionary = Shop.looks[id]
	if not has_look(id):
		if money < l.price: return "money"
		money -= l.price; owned[id] = true
	wearing[l.kind] = id; _change()
	return "ok"

func _change() -> void: _dirty = true; save()
func text() -> String: return JSON.stringify({ "money": Shop.whole(money * 100.0) / 100.0, "earned": Shop.whole(earned), "owned": owned.keys(), "fitted": fitted, "wearing": wearing }, "", false, true)
## Writes only when something changed. A new file takes the place of the old one in one go, so a power cut cannot leave half of it.
func save() -> void:
	if not _dirty: return
	_dirty = false
	if not path: return
	var f := FileAccess.open(path + ".new", FileAccess.WRITE)
	if not f: push_warning("cannot save the garage"); return
	f.store_string(text()); f.close()
	DirAccess.rename_absolute(path + ".new", path)
