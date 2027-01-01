class_name Portraits
extends Node
## Small pictures of everything that is made of clay: figures, enemies, signs of the ranks, moons, trees.
## Each one is drawn once and then stays as a picture.

const WIDE := 60 / 9.8 ## how wide the picture of the eyes is, the strip in cinema.js has the same

static var all := {} ## name: [picture, how large]
static var making := {} ## name: [stage, how large, after how many drawn frames]
static var cutting := {} ## name: [task, its picture, how large]: drawn, and now made smaller in the background
static var home: Portraits
static var waiting: Array[CanvasItem] = [] ## drawn again as soon as their pictures are there

func _init() -> void:
	home = self
	making.clear()

## The stage is only there for a moment. Then a plain picture stays, which needs far less memory.
func _process(_dt: float) -> void:
	if making.is_empty() and cutting.is_empty():
		return
	for key: String in making.keys():
		var m: Array = making[key]
		if Engine.get_frames_drawn() < m[2] + 2:
			continue
		if cutting.has(key):
			_done(key)
		var image: Array[Image] = [m[0].get_texture().get_image()]
		cutting[key] = [WorkerThreadPool.add_task(_finish.bind(key, image, m[1])), image, m[1]]
		m[0].queue_free()
		making.erase(key)
	for key: String in cutting.keys():
		if WorkerThreadPool.is_task_completed(cutting[key][0]):
			_done(key)
	if making.is_empty() and cutting.is_empty():
		for o in waiting:
			if is_instance_valid(o):
				o.queue_redraw()
		waiting.clear()

static func _finish(key: String, image: Array[Image], want: int) -> void:
	if key.begins_with("eyes:"):
		image[0].resize(int(want * WIDE), want, Image.INTERPOLATE_LANCZOS)
	else:
		image[0] = _cut(image[0], want)
	image[0].generate_mipmaps()

static func _done(key: String) -> void:
	var c: Array = cutting[key]
	WorkerThreadPool.wait_for_task_completion(c[0])
	all[key] = [ImageTexture.create_from_image(c[1][0]), c[2]]
	cutting.erase(key)

## Drawn far too large, put exactly into the middle and then made smaller: that gives soft edges everywhere
static func _cut(image: Image, want: int) -> Image:
	var used := image.get_used_rect()
	var side := maxi(8, ceili(maxi(used.size.x, used.size.y) * 1.13))
	var out := Image.create_empty(side, side, false, image.get_format())
	out.blit_rect(image, used, (Vector2i(side, side) - used.size) / 2)
	out.resize(want, want, Image.INTERPOLATE_LANCZOS)
	return out

## id: hero:hunter, runner, rank:Iron, moon:half, world:blossom1, eyes:hunter (from close by, size is how high) · grey: clay that nobody has painted yet
## Gives nothing for the first moment. The page is drawn again when the picture is finished.
static func picture(id: String, size: float, grey: bool, page: CanvasItem) -> Texture2D:
	var key := id + ("*" if grey else "")
	var want := clampi(int(ceilf(size * Pages.sharp / 8.0)) * 8, 32, 420)
	var there: bool = all.has(key)
	if there and all[key][1] >= want:
		return all[key][0]
	if not (making.has(key) and making[key][1] >= want or cutting.has(key) and cutting[key][2] >= want):
		if making.has(key):
			making[key][0].queue_free()
		making[key] = [_stage(id, want, grey), want, Engine.get_frames_drawn()]
	if page and not page in waiting:
		waiting.append(page)
	return all[key][0] if there else null

## The same light for everything that stands on a page
static func light(stage: SubViewport, much := 1.0) -> void:
	var sun := DirectionalLight3D.new()
	sun.rotation = Vector3(-0.62, -0.5, 0)
	sun.light_color = Color("#fff0e6")
	sun.light_energy = much
	stage.add_child(sun)

static func _stage(id: String, want: int, grey: bool) -> SubViewport:
	if id.begins_with("eyes:"):
		return _close(id.substr(5), want)
	var stage := SubViewport.new()
	stage.size = Vector2i.ONE * mini(want * 4, 1200)
	stage.transparent_bg = true
	stage.own_world_3d = true
	stage.gui_disable_input = true
	stage.msaa_3d = Viewport.MSAA_4X
	var world := id.begins_with("world:")
	light(stage, 1.7 if world else 1.25)
	var pot := id.begins_with("pot:") # pot:10 · what lies on the left and on the right side already glows
	var body := Bodies.make("pot" if pot else id.trim_prefix("world:"), "worlds" if world else "menus" if id.begins_with("rank:") or id.begins_with("moon:") or pot else "figures", 1)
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
		Field.dye(body, Color(0.8, 0.76, 0.88, 0.94))
	var middle := box.get_center()
	if pot:
		for part: String in body.get_meta("parts"):
			var o: MeshInstance3D = body.get_meta("parts")[part]
			o.set_instance_shader_parameter("rim", 1.2)
			o.visible = part == "body" or part == "one" and id[4] == "1" or part == "two" and id[5] == "1" or part == "hot" and id.ends_with("11")
		body.position.z = 0
	var figure := not pot and not id.begins_with("rank:") and not id.begins_with("moon:")
	var turn := Node3D.new()
	turn.add_child(body)
	body.position = -middle
	if figure and not world:
		turn.rotation = Vector3(0.12, 0.38 if id.begins_with("hero:") else 0.22, 0)
	elif pot:
		turn.rotation.x = 0.3
	elif world:
		turn.rotation.x = 0.5
	stage.add_child(turn)
	var eye := Camera3D.new()
	eye.projection = Camera3D.PROJECTION_ORTHOGONAL
	eye.size = large * 1.5
	eye.near = 0.01
	eye.far = large * 8
	eye.position.z = large * 4
	stage.add_child(eye)
	stage.render_target_update_mode = SubViewport.UPDATE_ONCE
	home.add_child(stage)
	return stage

## Only the eyes of a figure, as large as in a comic. Nothing is in front of the face.
static func _close(id: String, want: int) -> SubViewport:
	var stage := SubViewport.new()
	stage.size = Vector2i(int(want * 2 * WIDE), want * 2)
	stage.transparent_bg = true
	stage.own_world_3d = true
	stage.gui_disable_input = true
	stage.msaa_3d = Viewport.MSAA_4X
	light(stage, 1.25)
	var body := Bodies.make("hero:" + id, "figures", 1)
	var parts: Dictionary = body.get_meta("parts")
	for part: String in parts:
		parts[part].set_instance_shader_parameter("rim", 0.6)
		if part in ["left", "right", "toolL", "toolR", "padL", "padR", "orbit", "pet"]:
			parts[part].visible = false
	stage.add_child(body)
	var eye := Camera3D.new()
	eye.projection = Camera3D.PROJECTION_ORTHOGONAL
	eye.size = 12.5
	eye.near = 0.01
	eye.far = 400
	eye.position = Vector3(0, parts.head.position.y + 0.4, 200)
	stage.add_child(eye)
	stage.render_target_update_mode = SubViewport.UPDATE_ONCE
	home.add_child(stage)
	return stage
