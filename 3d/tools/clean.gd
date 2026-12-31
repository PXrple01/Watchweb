extends Node3D
## For make/clean.mjs: turns every figure, lets the heroes move and stores what the black line covers (red)
## and where you can look into a body because a side is missing (blue). Everything around it is green.
## godot --path 3d res://tools/clean.tscn -- folder id,id,…
const VIEWS := 8
const MOVES := preload("res://tools/moves.gd")

func _ready() -> void:
	var a := OS.get_cmdline_user_args()
	var line := Bodies.paint(1).next_pass as ShaderMaterial
	line.set_shader_parameter("ink", Color(1, 0, 0))
	var skin := Shader.new()
	skin.code = """shader_type spatial;
render_mode unshaded, cull_disabled;
stencil_mode write, compare_always, 1;
#include "res://shaders/flow.gdshaderinc"
void vertex() { VERTEX = flowing(VERTEX); }
void fragment() { ALBEDO = FRONT_FACING ? vec3(1.0) : vec3(0.0, 0.0, 1.0); }"""
	var paint := ShaderMaterial.new()
	paint.shader = skin
	paint.next_pass = line
	var cam := Camera3D.new()
	cam.projection = Camera3D.PROJECTION_ORTHOGONAL
	cam.far = 3000
	add_child(cam)
	RenderingServer.set_default_clear_color(Color(0, 1, 0))
	for id: String in a[1].split(","):
		var hero := id.begins_with("hero:")
		var rows: Array = ["stand", "run", "aa", "fast", "chase", "q", "r", "skill"] if hero else ["stand"]
		var made: Array[Node3D] = []
		for z in rows.size():
			for i in VIEWS:
				var yaw := i * TAU / VIEWS + 0.2
				var at := Vector3((i - (VIEWS - 1) * 0.5) * 84.0, 0, z * 112.0)
				var node: Node3D
				if hero:
					var actor := Actor.new(id.substr(5))
					actor.large = 1.28
					node = actor.node
					add_child(node)
					var way := Vector2(sin(yaw), cos(yaw)) if rows[z] == "run" else Vector2(1, 0) if rows[z] == "chase" else Vector2.ZERO
					for k in 40 + i * 3:
						actor.move(1.0 / 60, way, yaw)
					if z > 1:
						for k in 3 + i * 3:
							actor.move(1.0 / 60, way, yaw, 0.0, MOVES.say(rows[z], k / 60.0))
					actor.stand(at, yaw, 1.0, -0.42)
				else:
					node = Bodies.make(id, "figures", 1)
					add_child(node)
					node.position = at
					node.basis = Basis(Vector3.RIGHT, -0.42) * Basis(Vector3.UP, yaw)
				for m: MeshInstance3D in node.get_meta("parts").values():
					m.material_override = paint
					m.set_instance_shader_parameter("rim", 1.9)
				made.append(node)
		cam.size = rows.size() * 112 * 0.75 + 20
		var size := Vector2i(VIEWS * 240, int(cam.size * 240 / 84.0))
		get_window().size = size
		cam.position = Vector3(0, 400, (rows.size() - 1) * 56.0 + 335)
		cam.look_at(Vector3(0, 20, (rows.size() - 1) * 56.0))
		for f in 3:
			await RenderingServer.frame_post_draw
		var picture := get_viewport().get_texture().get_image()
		picture.convert(Image.FORMAT_RGB8)
		var out := FileAccess.open("%s/%s.raw" % [a[0], id.replace(":", "_")], FileAccess.WRITE)
		out.store_32(picture.get_width())
		out.store_32(picture.get_height())
		out.store_buffer(picture.get_data())
		out.close()
		for node in made:
			node.free()
	get_tree().quit()
