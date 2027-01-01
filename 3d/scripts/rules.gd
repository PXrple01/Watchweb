class_name Rules
extends RefCounted
## The rules of the browser version. They run in a small engine of their own, on a web page in the browser itself.
## rules/all.js comes out of phase-shift/, so both versions always play the same.

static var file := "res://rules/all.js" ## the big test takes another one
static var _native: RefCounted
static var _page: JavaScriptObject

static func start() -> bool:
	var text := FileAccess.get_file_as_string(file)
	if OS.has_feature("web"):
		JavaScriptBridge.eval(text, true)
		_page = JavaScriptBridge.get_interface("phase3d")
		return _page != null
	if not ClassDB.class_exists("PhaseRules"):
		return false
	_native = ClassDB.instantiate("PhaseRules")
	if _native.load(text):
		return true
	push_error(_native.trouble())
	return false

## Does something or asks for something, see rules/main.js
static func ask(what: String, values: Dictionary = {}) -> Variant:
	var text := JSON.stringify(values)
	var answer := ""
	if _page:
		answer = str(_page.ask(what, text))
	else:
		answer = _native.ask(what, text)
		var wrong: String = _native.trouble()
		if wrong:
			push_error(what + ": " + wrong)
			return null
	return JSON.parse_string(answer)

## Throws away what the rules no longer need, if that has become more than so many megabytes. Takes a moment, so only where nobody sees it.
static func tidy(over: int) -> void:
	if _native:
		_native.tidy(over)

## The strokes of a layer as a row of numbers
static func numbers(layer: String) -> PackedFloat32Array:
	if _page:
		return JavaScriptBridge.js_buffer_to_packed_byte_array(_page.bytes(layer)).to_float32_array()
	return _native.numbers(layer)
