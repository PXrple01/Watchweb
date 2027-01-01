extends Node3D
## Phase Shift in 3D. The rules run in rules/all.js, this puts everything together:
## it asks for one moment after the other and hands mouse and keys over.

const HIGH := 868.0 ## the pages are laid out for a window of about this height

var field := Field.new()
var rig := Rig.new()
var land := Land.new()
var marks := Marks.new()
var pages := Pages.new()
var noise := Sounds.new()
var lens := Lens.new()
var shelf := Shelf.new()
var table := Table.new()
var locker := Locker.new()
var mode := ""
var scale_now := 1.0
var size := Vector2(960, 570)
var now: Variant = null
var pointer := Vector2(800, 400)
var store := {}
var store_dirty := false
var held := false
var started := false
var phase := 0.0
var fresh_page := true
var warm := false ## Warm gets everything ready that is drawn for the first time later
var night := Vector3.ZERO ## where the moon is on the start menu, and how large
var pictures := 0 ## since the last time they were counted
var counted := 0 ## when that was, in millionths of a second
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
	add_child(shelf)
	add_child(table)
	rig.make_current()
	for layer: Array in [[lens, 0], [locker, 1], [marks, 1], [pages, 2]]:
		var c := CanvasLayer.new()
		c.layer = layer[1]
		add_child(c)
		c.add_child(layer[0])
	add_child(noise)
	marks.rig = rig
	locker.sound.connect(noise.play)
	add_child(_air())
	pages.wrote.connect(func(id: int, text: String) -> void: Rules.ask("input", {"id": id, "value": text}))
	_measure()
	var lang := "de" if OS.get_locale_language() == "de" else "en"
	Rules.ask("open", {"store": store, "lang": lang, "own": not OS.has_feature("web"), "full": get_window().mode in [Window.MODE_FULLSCREEN, Window.MODE_EXCLUSIVE_FULLSCREEN]}.merged(_window()))
	get_viewport().size_changed.connect(_resized)
	started = true

## Bright things glow a little into the air around them
func _air() -> WorldEnvironment:
	var o := WorldEnvironment.new()
	o.environment = Environment.new()
	o.environment.background_mode = Environment.BG_CLEAR_COLOR
	o.environment.ambient_light_source = Environment.AMBIENT_SOURCE_DISABLED
	o.environment.glow_enabled = true
	o.environment.glow_intensity = 0.5
	o.environment.glow_bloom = 0.0
	o.environment.glow_hdr_threshold = 0.9
	o.environment.glow_blend_mode = Environment.GLOW_BLEND_MODE_SCREEN
	return o

func _window() -> Dictionary:
	return {"width": roundi(get_viewport().get_visible_rect().size.x), "height": roundi(get_viewport().get_visible_rect().size.y), "touch": Store.touch(), "calm": Store.calm(), "sharp": scale_now}

func _measure() -> void:
	var w := get_window()
	var real := Vector2(w.size)
	scale_now = clampf(minf(real.y / HIGH, real.x / 1240.0) if real.x > real.y else real.x / 480.0, 0.6, 4)
	scale_now = maxf(scale_now, 0.8 * DisplayServer.screen_get_scale(w.current_screen)) # letters stay large enough to read on a phone
	w.content_scale_factor = scale_now
	Pages.sharp = scale_now

func _resized() -> void:
	_measure()
	Rules.ask("size", _window())
	_frame()

func _frame() -> void:
	var window := get_viewport().get_visible_rect().size
	rig.half = size * Bodies.U / 2
	# On a phone that lies on its side the field needs every bit of the height
	var top := minf(84.0 / window.y, 0.145)
	var low := minf(78.0 / window.y, 0.13)
	rig.free = Rect2(0.06, top, 0.88, 1 - top - low)
	rig.frame(window)
	land.fit(rig.half)
	field.fit(rig.half)

func _process(dt: float) -> void:
	if not started:
		return
	_count()
	var f: Variant = Rules.ask("frame", {"by": dt * 1000})
	dt = minf(dt, 0.1)
	if not f is Dictionary:
		return
	if mode != f.mode: # a page has just opened or closed
		Rules.tidy(96)
	mode = f.mode
	if f.scene:
		now = f.scene
		if only_place:
			now.place = only_place
		var fresh := Vector2(now.size[0], now.size[1])
		if fresh != size or rig.home == Vector3.ZERO:
			size = fresh
			_frame()
		field.film = now.view.get("film", 0.0) if mode == "play" and now.view else 0.0
		field.shot = now.view if now.view and now.view.has("beat") else {}
		field.camera_side = rig.side_way
		field.show_moment(now, "", dt)
		marks.show_moment(now)
	elif rig.home == Vector3.ZERO:
		_frame()
	var scene: String = f.stage.scene if f.stage else "" # what stands behind a page
	var still := scene == "still" # the fight you have left: the camera stays, and everything is out of focus
	var map := scene == "map" # the field from above, with the rooms on it
	var menu := scene != "" and not still and not map # you stand in front of the field and look into the land
	if f.stage:
		_stage(f.stage)
	elif now:
		land.go(now.place)
	var shop := scene == "shop"
	field.visible = mode == "play" or rig.low < 0.3 and not shop and not map
	marks.visible = mode == "play"
	marks.modulate.a = 1 - minf(1, field.film * 4)
	# Behind the other pages nobody sees the land, so nothing has to be drawn there
	get_viewport().disable_3d = mode == "shop" and scene == ""
	var window := get_viewport().get_visible_rect().size
	var drift := Vector2.ZERO
	if now and mode == "play" and not Store.calm():
		drift = Vector2(now.me.x / rig.half.x * 0.22, now.me.z / rig.half.y * 0.12)
	if f.stage and scene == "menu":
		rig.foot = Vector2(f.stage.foot[0], f.stage.foot[1])
	rig.home_page = scene == "menu"
	rig.projection = Camera3D.PROJECTION_PERSPECTIVE
	rig.push = float(now.push) if now and mode == "play" and now.has("push") else 0.0
	rig.follow(now.view if now and (mode == "play" or still) else null, size, dt, drift, menu, Store.calm() or fresh_page or map)
	fresh_page = false
	land.look(rig)
	shelf.visible = shop
	table.visible = map
	if map:
		table.lay(rig, f.stage.map, dt)
	if shop:
		shelf.aim(rig, f.stage.shelf, rig.half.y, dt)
	land.show_sky(rig.low > 0)
	lens.visible = not get_viewport().disable_3d and not shop
	if lens.visible:
		lens.look(rig, land.haze, scene)
	locker.show_team(f.team if mode == "start" else null, dt, Store.calm())
	pages.take(f.pages, f.gauge, f.small, dt)
	if not warm:
		warm = true
		add_child(Warm.new(rig, lens.get_parent()))
	_do(f.orders, f.loud)
	if store_dirty:
		store_dirty = not Store.keep(store)
	_mouse_mode()
	if window.x < 1:
		return

## How many pictures a second there really are
func _count() -> void:
	pictures += 1
	var at := Time.get_ticks_usec()
	if at - counted < 500000:
		return
	Rules.ask("fps", {"n": roundi(pictures * 1e6 / (at - counted))})
	pictures = 0
	counted = at

## what: {place, moon}: where the menu takes place, and which moon you have chosen
func _stage(what: Dictionary) -> void:
	if what.map and size != Vector2(what.map.size[0], what.map.size[1]):
		size = Vector2(what.map.size[0], what.map.size[1])
		_frame()
	land.go(only_place if only_place else what.place if what.place else now.place if now else "dusk")
	phase = what.moon
	# Between the figure and the card there is room for the moon, on a phone it stands behind the figure
	var wide := get_viewport().get_visible_rect().size.aspect()
	if what.scene == "shop":
		land.sky.moon(Vector2(-60, 20), 1, phase) # the points shine there
		return
	if what.scene == "soft": # beside the panes, below the black bar
		land.sky.moon(Vector2(18.5 * minf(1, wide / 2.05), 7.0) if wide > 1 else Vector2(3.4, 9.2), 1.7, phase)
		return
	if what.scene == "menu": # behind your rank
		var window := get_viewport().get_visible_rect().size
		var to := Vector3(what.night[0], what.night[1], what.night[2])
		night = to if fresh_page or night == Vector3.ZERO or Store.calm() else night.lerp(to, 1 - exp(-get_process_delta_time() * 4)) # on the way into the locker it glides
		var at := rig.project_ray_normal(Vector2(night.x, night.y) * window)
		var far := (land.sky.position.z - rig.position.z) / minf(-0.01, at.z)
		var p := rig.position + at * far - land.sky.position
		land.sky.moon(Vector2(p.x, p.y + land.sky.position.y), night.z * 2 * tan(deg_to_rad(rig.fov) / 2) * absf(land.sky.position.z - rig.position.z), phase)

func _do(orders: Array, loud: float) -> void:
	noise.loud(loud)
	for o: Array in orders:
		match o[0]:
			"sound":
				noise.play(o[1], mode != "play")
			"sample": # so that you hear how loud a fight is
				noise.play(o[1])
			"quiet":
				noise.quiet()
			"keep":
				if o[2] == null:
					store.erase(o[1])
				else:
					store[o[1]] = o[2]
				store_dirty = true
			"hold":
				held = true
			"full":
				# On Windows the game has the screen for itself: nothing lays the picture together once more, so it comes sooner and more evenly
				var large := Window.MODE_EXCLUSIVE_FULLSCREEN if OS.has_feature("windows") else Window.MODE_FULLSCREEN
				get_window().mode = large if o[1] else Window.MODE_WINDOWED
			"quit":
				_leave()

func _mouse_mode() -> void:
	if mode != "play":
		held = false
	var want := Input.MOUSE_MODE_CONFINED if held and not Store.touch() and not OS.has_feature("web") else Input.MOUSE_MODE_VISIBLE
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
		_point("move", e.position, 0, e.device == InputEvent.DEVICE_ID_EMULATION)
	elif e is InputEventMouseButton:
		var finger: bool = e.device == InputEvent.DEVICE_ID_EMULATION
		if e.button_index in [MOUSE_BUTTON_LEFT, MOUSE_BUTTON_RIGHT]:
			if e.pressed and pages.writes() and not (get_viewport().gui_get_focus_owner() as Control).get_global_rect().has_point(e.position):
				get_viewport().gui_release_focus()
			_point("down" if e.pressed else "up", e.position, 2 if e.button_index == MOUSE_BUTTON_RIGHT else 0, finger)
		elif e.pressed and e.button_index in [MOUSE_BUTTON_WHEEL_UP, MOUSE_BUTTON_WHEEL_DOWN]:
			Rules.ask("wheel", {"x": e.position.x, "y": e.position.y, "by": (-110 if e.button_index == MOUSE_BUTTON_WHEEL_UP else 110) * maxf(0.2, e.factor)})
	elif e is InputEventPanGesture:
		Rules.ask("wheel", {"x": pointer.x, "y": pointer.y, "by": e.delta.y * 40})

func _point(kind: String, at: Vector2, button: int, finger: bool) -> void:
	var on := _place(at)
	Rules.ask("point", {"kind": kind, "x": at.x, "y": at.y, "fx": on.x, "fy": on.y, "button": button, "touch": finger})

const NAMES := {KEY_TAB: "Tab", KEY_ENTER: "Enter", KEY_KP_ENTER: "Enter", KEY_SPACE: " ", KEY_ESCAPE: "Escape", KEY_UP: "ArrowUp", KEY_DOWN: "ArrowDown", KEY_LEFT: "ArrowLeft", KEY_RIGHT: "ArrowRight", KEY_PAGEUP: "PageUp", KEY_PAGEDOWN: "PageDown", KEY_HOME: "Home", KEY_END: "End"}

func _key(e: InputEventKey) -> void:
	if e.alt_pressed or e.ctrl_pressed or e.meta_pressed:
		return
	if pages.writes():
		if e.pressed and e.keycode in [KEY_ESCAPE, KEY_ENTER, KEY_TAB]:
			get_viewport().gui_release_focus()
			get_viewport().set_input_as_handled()
		return
	if e.echo and not e.keycode in [KEY_UP, KEY_DOWN, KEY_PAGEUP, KEY_PAGEDOWN]:
		return
	if e.keycode == KEY_F11:
		if e.pressed:
			Rules.ask("full")
		return
	var key: String = NAMES.get(e.keycode, OS.get_keycode_string(e.keycode).to_lower())
	var code := ""
	if e.physical_keycode >= KEY_1 and e.physical_keycode <= KEY_3:
		code = "Digit" + str(e.physical_keycode - KEY_0)
	elif e.physical_keycode >= KEY_KP_1 and e.physical_keycode <= KEY_KP_3:
		code = "Numpad" + str(e.physical_keycode - KEY_KP_0)
	Rules.ask("key", {"key": key, "code": code, "down": e.pressed, "back": e.shift_pressed})
	if key in NAMES.values():
		get_viewport().set_input_as_handled()
