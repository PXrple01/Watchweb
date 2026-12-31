extends Node3D
## Shows all bodies in rows and stores a picture: godot --path 3d res://tools/sheet.tscn -- figures out.png [columns] [turn] [only,these]
func _ready() -> void:
	var a := OS.get_cmdline_user_args()
	var columns := int(a[2]) if a.size() > 2 else 10
	var turned := float(a[3]) if a.size() > 3 else 0.0
	var all := Bodies.open(a[0])
	var ids: Array = Array(a[4].split(",")) if a.size() > 4 else all.keys()
	var i := 0
	for id: String in ids:
		var o := Bodies.make(id, a[0])
		add_child(o)
		o.position = Vector3((i % columns - (columns - 1) * 0.5) * 74, 0, floor(i / columns) * 84.0)
		o.basis = Basis(Vector3.RIGHT, -0.42) * Basis(Vector3.UP, turned)
		for m: MeshInstance3D in o.get_meta("parts").values():
			if m.name == "head":
				m.rotation.x = -0.2
			m.set_instance_shader_parameter("rim", 1.9)
			m.set_instance_shader_parameter("line_width", 0.5)
		i += 1
	var rows := ceilf(float(i) / columns)
	var cam := Camera3D.new()
	cam.projection = Camera3D.PROJECTION_ORTHOGONAL
	cam.size = rows * 84 * 0.75 + 30
	cam.far = 2000
	add_child(cam)
	cam.position = Vector3(0, 400, (rows - 1) * 42.0 + 335)
	cam.look_at(Vector3(0, 18, (rows - 1) * 42.0))
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-58, 34, 0) # the same light as in the game
	sun.light_color = Color("#ffe3d6")
	sun.shadow_enabled = true
	sun.shadow_bias = 0.6
	sun.shadow_normal_bias = 1.2
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = 1400
	add_child(sun)
	var env := WorldEnvironment.new()
	env.environment = Environment.new()
	env.environment.background_mode = Environment.BG_COLOR
	env.environment.background_color = Color("#4a5488")
	env.environment.ambient_light_source = Environment.AMBIENT_SOURCE_DISABLED
	add_child(env)
	for f in 4:
		await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(a[1])
	get_tree().quit()
