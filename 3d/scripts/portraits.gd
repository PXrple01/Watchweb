class_name Portraits
extends Node
## Small pictures of everything that is made of clay: figures, enemies, signs of the ranks, moons, trees.
## Each one is drawn once and then stays as a picture.

static var all := {} ## name: [stage, how large]
static var home: Portraits

func _init() -> void:
	home = self

## The same light for everything that stands on a page
static func light(stage: SubViewport, much := 1.0) -> void:
	var sun := DirectionalLight3D.new()
	sun.rotation = Vector3(-0.62, -0.5, 0)
	sun.light_color = Color("#fff0e6")
	sun.light_energy = much
	stage.add_child(sun)

## id: hero:hunter, runner, rank:Iron, moon:half, world:blossom1 · grey: clay that nobody has painted yet
static func picture(id: String, size: float, grey: bool) -> Texture2D:
	var key := id + ("*" if grey else "")
	var want := clampi(int(ceilf(size * Pages.sharp * 2 / 32.0)) * 32, 64, 640)
	if all.has(key) and all[key][1] >= want:
		return all[key][0].get_texture()
	if all.has(key):
		all[key][0].queue_free()
	var stage := SubViewport.new()
	stage.size = Vector2i(want, want)
	stage.transparent_bg = true
	stage.own_world_3d = true
	stage.gui_disable_input = true
	stage.msaa_3d = Viewport.MSAA_4X
	light(stage)
	var world := id.begins_with("world:")
	var body := Bodies.make(id.trim_prefix("world:"), "worlds" if world else "menus" if id.begins_with("rank:") or id.begins_with("moon:") else "figures", 1)
	var box := AABB()
	var some := false
	for part: MeshInstance3D in body.get_meta("parts").values():
		var place := Transform3D()
		var o: Node3D = part
		while o != body:
			place = o.transform * place
			o = o.get_parent()
		var own := place * part.get_aabb()
		box = box.merge(own) if some else own
		some = true
	var large := maxf(box.size.x, box.size.y)
	for part: MeshInstance3D in body.get_meta("parts").values():
		part.set_instance_shader_parameter("rim", large * 0.05)
		if world:
			part.material_override = Bodies.paint(-1)
	if grey:
		Field.dye(body, Color(0.6, 0.58, 0.66, 0.92))
	var middle := box.get_center()
	var figure := not id.begins_with("rank:") and not id.begins_with("moon:")
	var turn := Node3D.new()
	turn.add_child(body)
	body.position = -middle
	if figure and not world:
		turn.rotation = Vector3(0.12, 0.38 if id.begins_with("hero:") else 0.22, 0)
	elif world:
		turn.rotation.x = 0.5
	stage.add_child(turn)
	var eye := Camera3D.new()
	eye.projection = Camera3D.PROJECTION_ORTHOGONAL
	eye.size = large * 1.2
	eye.near = 0.01
	eye.far = large * 8
	eye.position.z = large * 4
	stage.add_child(eye)
	stage.render_target_update_mode = SubViewport.UPDATE_ONCE
	home.add_child(stage)
	all[key] = [stage, want]
	return stage.get_texture()
