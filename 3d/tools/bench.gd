extends Node
## Measures how long a fight takes for every part of a picture, and can take pictures to compare. Only for checks:
## godot --headless --fixed-fps 60 res://tools/bench.tscn -- [rules=/rules.js] [frames=900] [skip=300] [out=/name shots=300,600] [page=1] [place=dusk]
## and cost=1: what one picture costs without this or that
var main: Node
var args := {}
var n := 0
var spent: PackedFloat64Array = []
var shots: PackedInt32Array = []
var busy := false
var drawn: Array[Vector2] = [] ## how long drawing took, and at which moment
var from_draw := 0

func _ready() -> void:
	seed(5)
	for a in OS.get_cmdline_user_args():
		args[a.get_slice("=", 0)] = a.get_slice("=", 1)
	if args.has("rules"):
		Rules.file = args.rules
	for s: String in str(args.get("shots", "")).split(",", false):
		shots.append(int(s))
	main = load("res://main.tscn").instantiate()
	main.only_place = args.get("place", "")
	add_child(main)
	main.set_process(false)
	RenderingServer.frame_pre_draw.connect(func() -> void: from_draw = Time.get_ticks_usec())
	RenderingServer.frame_post_draw.connect(func() -> void: drawn.append(Vector2((Time.get_ticks_usec() - from_draw) / 1000.0, n)))

func _process(_dt: float) -> void:
	if busy:
		return
	n += 1
	Rules.ask("clock", {"by": 1000.0 / 60})
	if n == 60 and not args.has("page"):
		Rules.ask("press", {"find": ["[data-act=continue]"]})
	if n > 120 and n % 40 == 0 and main.mode == "play": # it moves, looks around and uses what it has
		var a := n * 0.013
		Rules.ask("point", {"kind": "move", "x": 800, "y": 400, "fx": 480 + 260 * cos(a), "fy": 285 + 150 * sin(a * 1.3), "button": 0, "touch": false})
		for key: String in ["x", "q", "w", "e", "r"]:
			Rules.ask("key", {"key": key, "code": "", "down": true, "back": false})
			Rules.ask("key", {"key": key, "code": "", "down": false, "back": false})
		for kind: String in ["down", "up"]:
			Rules.ask("point", {"kind": kind, "x": 800, "y": 400, "fx": 480 + 200 * cos(a), "fy": 285 + 130 * sin(a), "button": 2 if n % 80 else 0, "touch": false})
	RenderingServer.render_loop_enabled = n in shots or n + 1 in shots or n + 2 in shots or args.has("draw")
	var from := Time.get_ticks_usec()
	main._process(1.0 / 60)
	if n > int(args.get("skip", "300" if int(args.get("frames", "900")) > 300 else "0")):
		spent.append((Time.get_ticks_usec() - from) / 1000.0)
	if n in shots:
		busy = true
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png("%s%d.png" % [args.out, n])
		print("shot ", n, " draws ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " triangles ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
		busy = false
	if n >= int(args.get("frames", "900")) and args.has("cost"):
		busy = true
		await _costs()
		get_tree().quit()
		return
	if n >= int(args.get("frames", "900")):
		drawn.sort_custom(func(a: Vector2, b: Vector2) -> bool: return a.x > b.x)
		if drawn.size() > 20:
			print("part drawing: middle %.1f ms, slowest " % drawn[drawn.size() / 2].x, drawn.slice(0, 24).map(func(v: Vector2) -> String: return "%d: %.0f" % [v.y, v.x]))
		spent.sort()
		var all := 0.0
		for t in spent:
			all += t
		print("mode ", main.mode, " foes ", main.now.foes.size() if main.now else 0, " mean %.2f ms, middle %.2f, slowest of 100 %.2f, slowest %.2f" % [all / spent.size(), spent[spent.size() / 2], spent[int(spent.size() * 0.99)], spent[-1]])
		get_tree().quit()

## What one picture costs without this or that. Nothing moves meanwhile.
func _costs() -> void:
	RenderingServer.render_loop_enabled = true
	var env: Environment = (main.find_children("*", "WorldEnvironment", true, false)[0] as WorldEnvironment).environment
	var view := get_viewport()
	var tries := {
		"everything": [func() -> void: pass, func() -> void: pass],
		"no pages": [func() -> void: main.pages.visible = false, func() -> void: main.pages.visible = true],
		"no marks": [func() -> void: main.marks.visible = false, func() -> void: main.marks.visible = true],
		"no lens": [func() -> void: main.lens.visible = false, func() -> void: main.lens.visible = true],
		"no glow": [func() -> void: env.glow_enabled = false, func() -> void: env.glow_enabled = true],
		"no msaa": [func() -> void: view.msaa_3d = Viewport.MSAA_DISABLED, func() -> void: view.msaa_3d = Viewport.MSAA_4X],
		"no shadow": [func() -> void: main.land.sun.shadow_enabled = false, func() -> void: main.land.sun.shadow_enabled = true],
		"no floor": [func() -> void: main.land.floor_of.visible = false, func() -> void: main.land.floor_of.visible = true],
		"no land": [func() -> void: main.land.ground.visible = false, func() -> void: main.land.ground.visible = true],
		"no things": [func() -> void: main.land.things.visible = false, func() -> void: main.land.things.visible = true],
		"no lamps": [func() -> void: for l in main.land.lamps: l.visible = false, func() -> void: for l in main.land.lamps: l.visible = true],
		"no weather": [func() -> void: main.land.weather.visible = false, func() -> void: main.land.weather.visible = true],
		"no field": [func() -> void: main.field.visible = false, func() -> void: main.field.visible = true],
		"no strokes": [func() -> void: main.field.ground.visible = false; main.field.air.visible = false, func() -> void: main.field.ground.visible = true; main.field.air.visible = true],
	}
	for k: String in tries:
		tries[k][0].call()
		var best := 1e9
		for i in 7:
			var t := Time.get_ticks_usec()
			RenderingServer.force_draw(false)
			RenderingServer.force_sync()
			if i > 1:
				best = minf(best, (Time.get_ticks_usec() - t) / 1000.0)
		var info := func(what: int) -> int: return RenderingServer.get_rendering_info(what)
		print("part %-12s %7.1f ms, %4d draws, %8d triangles, %d objects" % [k, best, info.call(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), info.call(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME), info.call(RenderingServer.RENDERING_INFO_TOTAL_OBJECTS_IN_FRAME)])
		tries[k][1].call()
