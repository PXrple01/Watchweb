extends Node
## Does one step after the other and takes pictures. Only for checks:
## godot --fixed-fps 60 res://tools/steps.tscn -- out=/folder steps='[["shot","start"],["press","[data-act=book]"],["wait",1],["shot","book"]]'
var main: Node
var args := {}
var steps: Array = []
var wait := 0.6
var busy := false

func _ready() -> void:
	for a in OS.get_cmdline_user_args():
		var at := a.find("=")
		args[a.left(at)] = a.substr(at + 1)
	steps = JSON.parse_string(args.steps)
	main = load("res://main.tscn").instantiate()
	add_child(main)

func _process(dt: float) -> void:
	if busy:
		return
	Rules.ask("clock", {"by": dt * 1000})
	wait -= dt
	RenderingServer.render_loop_enabled = steps and steps[0][0] == "shot" and wait < 0.1
	if wait > 0:
		return
	if not steps:
		get_tree().quit()
		return
	var s: Array = steps.pop_front()
	match s[0]:
		"wait":
			wait = s[1]
		"press":
			print(s[1], " ", Rules.ask("press", {"find": [s[1]]}))
			wait = 0.05
		"move":
			var e := InputEventMouseMotion.new()
			e.position = Vector2(s[1], s[2])
			Input.parse_input_event(e)
			wait = 0.05
		"down", "up", "wheel": # ["down", x, y, 2 for the right button] · ["wheel", x, y, how far]
			var e := InputEventMouseButton.new()
			e.position = Vector2(s[1], s[2])
			e.pressed = s[0] != "up"
			e.button_index = (MOUSE_BUTTON_RIGHT if s.size() > 3 else MOUSE_BUTTON_LEFT) if s[0] != "wheel" else MOUSE_BUTTON_WHEEL_DOWN if s[3] > 0 else MOUSE_BUTTON_WHEEL_UP
			Input.parse_input_event(e)
			if s[0] == "wheel" and absf(s[3]) > 1:
				steps.push_front(["wheel", s[1], s[2], s[3] - signf(s[3])])
			wait = 0.05
		"key": # ["key", "Escape"]
			for on: bool in [true, false]:
				var e := InputEventKey.new()
				e.keycode = OS.find_keycode_from_string(s[1])
				e.physical_keycode = e.keycode
				e.pressed = on
				Input.parse_input_event(e)
			wait = 0.05
		"type":
			var e := InputEventKey.new()
			e.unicode = s[1].unicode_at(0)
			e.keycode = OS.find_keycode_from_string(s[1][0])
			e.pressed = true
			Input.parse_input_event(e)
			if s[1].length() > 1:
				steps.push_front(["type", s[1].substr(1)])
			wait = 0.05
		"play": # on through gifts, map and rooms until a fight begins
			if main.mode != "play" and int(s[1]) > 0:
				Rules.ask("press", {"find": ["[data-act=play]", "[data-do=take]", "[data-do=enter]", "[data-do=room][data-state=open]", "[data-do=next]", "[data-do=leave]", "[data-do=on]", "[data-do=choose]", "[data-do=give]", "button[data-at]"]})
				wait = 0.25
				steps.push_front(["play", s[1] - 1])
		"film": # ["film", "name", how many pictures]: one picture after the other, 30 for every second
			busy = true
			RenderingServer.render_loop_enabled = true
			for i in int(s[2]):
				RenderingServer.render_loop_enabled = false # every second picture is not needed
				Rules.ask("clock", {"by": 1000.0 / 60})
				await get_tree().process_frame
				await get_tree().process_frame
				RenderingServer.render_loop_enabled = true
				Rules.ask("clock", {"by": 1000.0 / 60})
				await RenderingServer.frame_post_draw
				get_viewport().get_texture().get_image().save_jpg("%s/%s.%03d.jpg" % [args.out, s[1], i], 0.9)
			busy = false
		"shot":
			busy = true
			await RenderingServer.frame_post_draw
			await RenderingServer.frame_post_draw
			get_viewport().get_texture().get_image().save_png("%s/%s.png" % [args.out, s[1]])
			print("shot ", s[1], " draws ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
			busy = false
			wait = 0.02
