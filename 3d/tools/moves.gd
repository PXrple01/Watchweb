extends Node3D
## Shows what a figure does as rows of moments: godot --path 3d res://tools/moves.tscn -- out.png hunter[,bulwark]
func _ready() -> void:
	var a := OS.get_cmdline_user_args()
	var rows := [["run", 9, 0.052], ["aa", 9, 0.045], ["q", 9, 0.06], ["r", 9, 0.1]]
	var z := 0
	for id: String in a[1].split(","):
		for r: Array in rows:
			for i in int(r[1]):
				var actor := Actor.new(id)
				add_child(actor.node)
				var runs: bool = r[0] == "run"
				for k in 60:
					actor.move(1.0 / 60, Vector2(0.55, 0.85) if runs else Vector2.ZERO, 0.57)
				if not runs:
					actor.do_it(r[0])
				var left: float = i * r[2]
				while left > 0:
					actor.move(minf(left, 1.0 / 60), Vector2(0.55, 0.85) if runs else Vector2.ZERO, 0.57)
					left -= 1.0 / 60
				actor.stand(Vector3((i - 4) * 62.0, 0, z * 88.0), 0.57, 1.0, -0.42)
				for m: MeshInstance3D in actor.parts.values():
					m.set_instance_shader_parameter("rim", 1.9)
			z += 1
	var cam := Camera3D.new()
	cam.projection = Camera3D.PROJECTION_ORTHOGONAL
	cam.size = z * 88 * 0.75 + 20
	cam.far = 3000
	add_child(cam)
	cam.position = Vector3(0, 400, (z - 1) * 44.0 + 335)
	cam.look_at(Vector3(0, 20, (z - 1) * 44.0))
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-58, 34, 0) # the same light as in the game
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
