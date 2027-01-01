extends Node3D
## Shows what a figure does as rows of moments:
## godot --path 3d res://tools/moves.tscn -- out.png hunter[,bulwark] [look=0.57] [rows=aa,fast,q] [close=2]
const ROWS := {"run": 0.052, "aa": 0.0525, "fast": 0.0167, "chase": 0.0525, "q": 0.055, "quick": 0.02, "r": 0.095, "skill": 0.055}

## What pose.js would say: attacks with the same time between them, or an ability
static func say(what: String, t: float) -> Dictionary:
	var now := Actor.IDLE.duplicate()
	if what in ["aa", "fast", "chase"]:
		var gap := 0.15 if what == "fast" else 0.42
		now.merge({"on": true, "gap": gap, "shots": floori(t / gap), "since": fposmod(t, gap), "draw": clampf(1 - (gap - fposmod(t, gap)) / minf(0.26, gap * 0.55), 0, 1)}, true)
	elif what != "run":
		now.merge({"act": "q" if what == "quick" else what, "cast": t if t >= 0 else 9.0, "long": 0.16 if what == "quick" else 0.85 if what == "r" else 0.5}, true)
	return now

func _ready() -> void:
	var a := OS.get_cmdline_user_args()
	var more := {}
	for x in a:
		more[x.get_slice("=", 0)] = x.get_slice("=", 1)
	var look := float(more.get("look", "0.57"))
	var rows: PackedStringArray = more.get("rows", "run,aa,fast,chase,q,r,skill").split(",")
	var z := 0
	for id: String in a[1].split(","):
		for r in rows:
			for i in 9:
				var actor := Actor.new(id)
				actor.large = 1.28
				add_child(actor.node)
				# chase: it runs to the right and shoots to where it looks
				var speed := Vector2(sin(look), cos(look)) if r == "run" else Vector2(1, 0) if r == "chase" else Vector2.ZERO
				var t := -0.84
				while t < i * ROWS[r]:
					t += 1.0 / 120
					actor.move(1.0 / 120, speed, look, 0.0, say(r, t))
				actor.stand(Vector3((i - 4) * 66.0, 0, z * 92.0), look, 1.0, -0.42)
				for m: MeshInstance3D in actor.parts.values():
					m.set_instance_shader_parameter("rim", 1.9)
			z += 1
	var cam := Camera3D.new()
	cam.projection = Camera3D.PROJECTION_ORTHOGONAL
	cam.size = z * 92 * 0.75 + 20
	cam.far = 3000
	add_child(cam)
	cam.position = Vector3(0, 400, (z - 1) * 46.0 + 335)
	cam.look_at(Vector3(0, 20, (z - 1) * 46.0))
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-50, -50, 0) # the same light as in the game
	sun.light_color = Color("#ffe3d6")
	sun.shadow_enabled = true
	sun.shadow_bias = 0.6
	sun.shadow_normal_bias = 1.2
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = 1400
	add_child(sun)
	RenderingServer.set_default_clear_color(Color("#4a5488"))
	for f in 4:
		await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(a[0])
	get_tree().quit()
