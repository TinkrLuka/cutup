class_name Piece
extends Control
## One part of the screen. Drawn again only when something on it changed; fades like in the browser.

var paint: Callable
var _from := 1.0
var _to := 1.0
var _t := 1.0
var _long := 0.18

func _init(how: Callable, shown := true) -> void:
	paint = how
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_preset(Control.PRESET_FULL_RECT)
	if not shown: _from = 0.0; _to = 0.0; modulate.a = 0.0
func _draw() -> void: if _to > 0.5 or modulate.a > 0.0: paint.call(self)

func fade(on: bool, seconds: float) -> void:
	if on == (_to > 0.5): return
	if on: queue_redraw()
	_from = modulate.a; _to = 1.0 if on else 0.0; _t = 0.0; _long = seconds
func is_on() -> bool: return _to > 0.5
func move(dt: float) -> void:
	if _t >= 1.0: return
	_t = minf(1.0, _t + dt / _long)
	modulate.a = lerpf(_from, _to, Ui.ease_page(_t))
