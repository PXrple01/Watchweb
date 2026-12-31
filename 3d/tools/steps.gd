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
		"move", "down", "up":
			Rules.ask("point", {"kind": s[0], "x": s[1], "y": s[2], "fx": 0, "fy": 0, "button": 0})
			wait = 0.05
		"wheel":
			Rules.ask("wheel", {"x": s[1], "y": s[2], "by": s[3]})
			wait = 0.05
		"key":
			Rules.ask("key", {"key": s[1], "code": "", "down": true})
			wait = 0.05
		"play": # on through gifts, map and rooms until a fight begins
			if main.mode != "play" and int(s[1]) > 0:
				Rules.ask("press", {"find": ["[data-act=play]", "[data-do=take]", "[data-do=enter]", "[data-do=room][data-state=open]", "[data-do=next]", "[data-do=leave]", "[data-do=on]", "[data-do=choose]", "[data-do=give]", "button[data-at]"]})
				wait = 0.25
				steps.push_front(["play", s[1] - 1])
		"shot":
			busy = true
			await RenderingServer.frame_post_draw
			await RenderingServer.frame_post_draw
			get_viewport().get_texture().get_image().save_png("%s/%s.png" % [args.out, s[1]])
			print("shot ", s[1], " draws ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
			busy = false
			wait = 0.02
