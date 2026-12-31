class_name Pages
extends Control
signal told(what: String, values: Dictionary)
static var sharp := 1.0
func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
func take(_a: Array, _b: Array, _c: Array, _d: Dictionary, _mode: String) -> void:
	pass
func writes() -> bool:
	return false
func press_full() -> void:
	pass
