extends Node3D
## Phase Shift in 3D. The rules run in rules/all.js, this puts everything together:
## it asks for one moment after the other and hands mouse and keys over.

const HIGH := 868.0 ## the pages are laid out for a window of about this height

var field := Field.new()
var rig := Rig.new()
var land := Land.new()
var marks := Marks.new()
var bars := Bars.new()
var pages := Pages.new()
var noise := Sounds.new()
var mode := ""
var scale_now := 1.0
var size := Vector2(960, 570)
var now: Variant = null
var pointer := Vector2(800, 400)
var store := {}
var store_dirty := false
var held := false
var started := false
var only_place := "" ## for checks: always this place

func _ready() -> void:
	get_tree().auto_accept_quit = false
	store = Store.read()
	if not Rules.start():
		push_error("The rules could not start")
		return
	add_child(land)
	add_child(field)
	add_child(rig)
	rig.make_current()
	for layer: Array in [[marks, 1], [bars, 2], [pages, 3]]:
		var c := CanvasLayer.new()
		c.layer = layer[1]
		add_child(c)
		c.add_child(layer[0])
	add_child(noise)
	marks.rig = rig
	pages.told.connect(func(what: String, values: Dictionary) -> void: Rules.ask(what, values))
	bars.told.connect(func(what: String, values: Dictionary) -> void: Rules.ask(what, values))
	_measure()
	var lang := "de" if OS.get_locale_language() == "de" else "en"
	Rules.ask("open", {"store": store, "lang": lang}.merged(_window()))
	get_viewport().size_changed.connect(_resized)
	started = true

func _window() -> Dictionary:
	return {"width": roundi(get_viewport().get_visible_rect().size.x), "height": roundi(get_viewport().get_visible_rect().size.y), "touch": Store.touch(), "calm": Store.calm()}

func _measure() -> void:
	var w := get_window()
	var real := Vector2(w.size)
	scale_now = clampf(minf(real.y / HIGH, real.x / 1240.0) if real.x > real.y else real.x / 480.0, 0.6, 4)
	w.content_scale_factor = scale_now
	Pages.sharp = scale_now

func _resized() -> void:
	_measure()
	Rules.ask("size", _window())
	_frame()

func _frame() -> void:
	var window := get_viewport().get_visible_rect().size
	rig.half = size * Bodies.U / 2
	var top := 96.0 / window.y
	var low := 90.0 / window.y
	rig.free = Rect2(0.06, top, 0.88, 1 - top - low)
	rig.frame(window)
	land.fit(rig.half)
	field.fit(rig.half)

func _process(dt: float) -> void:
	if not started:
		return
	dt = minf(dt, 0.1)
	var f: Variant = Rules.ask("frame")
	if not f is Dictionary:
		return
	mode = f.mode
	if f.scene:
		now = f.scene
		if only_place:
			now.place = only_place
		var fresh := Vector2(now.size[0], now.size[1])
		if fresh != size or rig.home == Vector3.ZERO:
			size = fresh
			_frame()
		field.show_moment(now, "", dt)
		land.go(now.place)
		marks.show_moment(now)
	field.visible = mode == "play" or mode == "pause" or mode == "shop"
	marks.visible = mode == "play"
	var window := get_viewport().get_visible_rect().size
	var drift := Vector2.ZERO
	if now and mode == "play" and not Store.calm():
		drift = Vector2(now.me.x / rig.half.x * 0.22, now.me.z / rig.half.y * 0.12)
	rig.follow(now.view if now and mode == "play" else null, size, dt, drift)
	bars.show_moment(f.hud, mode, dt)
	pages.take(f.pages, f.moves, f.orders, f.small, mode)
	_do(f.orders, f.loud)
	if store_dirty:
		store_dirty = false
		Store.write(store)
	_mouse_mode()
	if window.x < 1:
		return

func _do(orders: Array, loud: float) -> void:
	noise.loud(loud)
	for o: Array in orders:
		match o[0]:
			"sound", "sample":
				noise.play(o[1])
			"quiet":
				noise.quiet()
			"keep":
				if o[2] == null:
					store.erase(o[1])
				else:
					store[o[1]] = o[2]
				store_dirty = true
			"full":
				get_window().mode = Window.MODE_FULLSCREEN if o[1] else Window.MODE_WINDOWED
			"quit":
				_leave()

func _mouse_mode() -> void:
	var want := Input.MOUSE_MODE_CONFINED if mode == "play" and Store.hold() and not Store.touch() else Input.MOUSE_MODE_VISIBLE
	if Input.mouse_mode != want:
		Input.mouse_mode = want

func _notification(what: int) -> void:
	if not started:
		return
	if what == NOTIFICATION_WM_CLOSE_REQUEST:
		_leave()
	elif what == NOTIFICATION_APPLICATION_FOCUS_OUT or what == NOTIFICATION_WM_WINDOW_FOCUS_OUT:
		Rules.ask("blur")

func _leave() -> void:
	Rules.ask("leave")
	var f: Variant = Rules.ask("frame")
	if f is Dictionary:
		_do(f.orders, 0)
	Store.write(store)
	get_tree().quit()

# --- Mouse, keys and fingers ---

func _place(p: Vector2) -> Dictionary:
	var q := rig.under(p, size)
	return {"x": q.x, "y": q.y}

func _input(e: InputEvent) -> void:
	if not started:
		return
	if e is InputEventKey:
		_key(e)
	elif e is InputEventMouseMotion:
		pointer = e.position
		if mode == "play":
			Rules.ask("aim", _place(pointer))

func _key(e: InputEventKey) -> void:
	if e.echo or e.alt_pressed or e.ctrl_pressed or e.meta_pressed:
		return
	if pages.writes() and e.keycode != KEY_ESCAPE:
		return
	var code := ""
	var key := OS.get_keycode_string(e.keycode).to_lower()
	if e.physical_keycode >= KEY_1 and e.physical_keycode <= KEY_3:
		code = "Digit" + str(e.physical_keycode - KEY_0)
	elif e.physical_keycode >= KEY_KP_1 and e.physical_keycode <= KEY_KP_3:
		code = "Numpad" + str(e.physical_keycode - KEY_KP_0)
	if key == "f11" and e.pressed:
		Store.set_full(get_window().mode != Window.MODE_FULLSCREEN)
		pages.press_full()
		return
	if key == "escape" or code or key in ["q", "w", "e", "d", "r", "x"]:
		if mode == "play" or key == "escape":
			Rules.ask("key", {"key": key, "code": code, "down": e.pressed})
			get_viewport().set_input_as_handled()

func _unhandled_input(e: InputEvent) -> void:
	if not started or mode != "play":
		return
	if e is InputEventMouseButton and e.button_index in [MOUSE_BUTTON_LEFT, MOUSE_BUTTON_RIGHT]:
		var values := _place(e.position).merged({"button": 2 if e.button_index == MOUSE_BUTTON_RIGHT else 0, "touch": e.device == InputEvent.DEVICE_ID_EMULATION})
		Rules.ask("down" if e.pressed else "up", values)
