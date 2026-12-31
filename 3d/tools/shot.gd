extends Node
## Plays by itself and takes pictures. Only for checks:
## godot --fixed-fps 60 res://tools/shot.tscn -- out=/folder place=dusk wave=1 at=2,5
var main: Node
var args := {}
var time := 0.0
var shots: Array = []
var wait := 0.0

func _ready() -> void:
	for a in OS.get_cmdline_user_args():
		var k := a.split("=")
		args[k[0]] = k[1] if k.size() > 1 else ""
	for s: String in str(args.get("at", "3")).split(","):
		shots.append(float(s))
	main = load("res://main.tscn").instantiate()
	main.only_place = args.get("place", "")
	add_child(main)

func _process(dt: float) -> void:
	time += dt
	# Without a graphics card drawing is slow, so only the last pictures before a shot are drawn.
	# This needs --fixed-fps 60. It has to go if the game ever gets GPU particles.
	RenderingServer.render_loop_enabled = shots and time > shots[0] - 0.12
	if not main.started:
		get_tree().quit(1)
		return
	if main.mode in ["start", "shop"]:
		wait -= dt
		if wait < 0:
			wait = 0.25
			Rules.ask("press", {"find": ["[data-act=play]", "[data-do=take]", "[data-do=enter]", "[data-do=room][data-state=open]", "[data-do=next]", "[data-do=leave]", "[data-do=on]", "[data-do=choose]", "[data-do=give]", "button[data-at]"]})
	elif main.mode == "play" and args.has("fight"):
		wait -= dt
		if main.now and wait < 0:
			wait = 0.2
			var foe: Variant = main.now.foes[0] if main.now.foes else null
			var at: Vector2 = Vector2(foe.x, foe.z) / Bodies.U + main.size / 2 if foe else main.size / 2
			Rules.ask("aim", {"fx": at.x, "fy": at.y})
			Rules.ask("key", {"key": "q", "code": "KeyQ", "down": true})
			Rules.ask("key", {"key": "x", "code": "KeyX", "down": true})
	if shots and time > shots[0]:
		var n := str(shots.pop_front())
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png("%s/%s%s.png" % [args.out, args.get("name", "shot"), n])
		print("shot ", n, " fps ", Engine.get_frames_per_second(), " draws ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " tris ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
		if not shots:
			get_tree().quit()
