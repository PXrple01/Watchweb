extends Node3D
## Shows how enemies walk as rows of moments, two rows for everyone:
## godot --path 3d res://tools/gaits.tscn -- out.png brawler[,ghost]
func _ready() -> void:
	var a := OS.get_cmdline_user_args()
	var z := 0
	for id: String in a[1].split(","):
		for gait: Array in Gait.WAYS[id]:
			for i in 9:
				var s: float = i / 8.0 * TAU
				var o := Bodies.make(id)
				var go := Gait.step(gait[0], s, gait[2])
				add_child(o)
				var body := o.get_node("body") as MeshInstance3D
				var box := body.get_aabb()
				body.set_instance_shader_parameter("hang", Vector2(box.end.y - box.size.y * 0.25, box.size.y * 0.75))
				body.set_instance_shader_parameter("flow", Vector4(go.flow.x, -go.flow.y, go.wave, s))
				o.position = Vector3((i - 4) * 66.0 + go.side / Bodies.U, go.up / Bodies.U, z * 78.0)
				o.basis = Basis(Vector3.RIGHT, -0.38) * Basis(Vector3.UP, 0.4 + go.yaw) * Basis(Vector3.BACK, go.roll) * Basis(Vector3.RIGHT, go.pitch)
				o.scale = Vector3(1 / sqrt(go.tall), go.tall, 1 / sqrt(go.tall))
				for m: MeshInstance3D in o.get_meta("parts").values():
					m.set_instance_shader_parameter("rim", 1.9)
			z += 1
	var cam := Camera3D.new()
	cam.projection = Camera3D.PROJECTION_ORTHOGONAL
	cam.size = z * 78 * 0.75 + 20
	cam.far = 3000
	add_child(cam)
	cam.position = Vector3(0, 400, (z - 1) * 39.0 + 335)
	cam.look_at(Vector3(0, 20, (z - 1) * 39.0))
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-50, -50, 0)
	sun.light_color = Color("#ffe3d6")
	add_child(sun)
	RenderingServer.set_default_clear_color(Color("#4a5488"))
	for f in 4:
		await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(a[0])
	get_tree().quit()
