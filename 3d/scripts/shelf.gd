class_name Shelf
extends Node3D
## The shop: you stand on the field beside six plates. The page says where in the window each of them has to be,
## so the pictures of the items always stand right on them, in every window.

const FOV := 26.0
const LINE := 0.0062 ## how thick the black line is at a distance of one
const EYE := 1.1 ## how high the camera stands

var plates: Array[Node3D] = []
var actor: Actor
var spots := Contact.new()
var who := ""
var at := Vector3.ZERO
var large := 1.0
var key := ""
var plate := AABB()
var body := AABB()

func _init() -> void:
	visible = false
	add_child(spots)

## what: {me: [name, x, y of the feet, height, size], stands: [[x, y, width, chosen]]}, all as parts of the window
## back: where the field ends
func aim(cam: Camera3D, what: Dictionary, back: float, dt: float) -> void:
	# The ground ends a little above the plates, whatever the window looks like
	var first := 1.0
	for s: Array in what.stands:
		first = minf(first, s[1])
	var up := tan(deg_to_rad(FOV) / 2)
	var line := clampf(minf(first - 0.21, what.me[2] - 0.09), 0.02, 0.5)
	cam.fov = FOV
	cam.h_offset = 0
	cam.v_offset = 0
	var down := atan((1 - 2 * line) * up)
	# So close that the edge of the field is always below the last row, just above the black bar
	back += minf(5.3, EYE / tan(down + atan(0.55 * up)))
	cam.position = Vector3(0, EYE, back)
	cam.rotation = Vector3(-down, 0, 0)
	var window := get_viewport().get_visible_rect().size
	var now := str(what, window, back)
	if now != key:
		key = now
		_place(cam, what, window, up)
	if actor:
		var yaw := 0.95
		actor.move(dt, Vector2.ZERO, yaw)
		actor.stand(at, yaw, Bodies.U * large, 0.0)
		var list := actor.touches(Bodies.U * large)
		for p in plates:
			if p.visible:
				list.append(Contact.spot("plinth", p.position, 0, p.rotation.y, p.scale.x))
		spots.show_spots(list)

func _place(cam: Camera3D, what: Dictionary, window: Vector2, up: float) -> void:
	while plates.size() < what.stands.size():
		var p := Bodies.make("plinth", "menus", 2 + plates.size() % 3)
		_ready_for(p, 0.05)
		p.rotation.y = plates.size() * 0.6
		plates.append(p)
		if plate.size == Vector3.ZERO:
			plate = whole(p)
	var wide := 2 * up * window.aspect() # how much one window shows at a distance of one
	for i in plates.size():
		plates[i].visible = i < what.stands.size()
		if not plates[i].visible:
			continue
		var s: Array = what.stands[i]
		var way := _way(cam, s[0], s[1], window)
		# As far away as it has to be, so that it stands on the ground and is as wide as the page wants it
		var k: float = s[2] * wide / maxf(plate.size.x, plate.size.z)
		var far := EYE / maxf(0.02, k * plate.size.y - way.y)
		plates[i].position = Vector3(way.x * far, -plate.position.y * k * far, cam.position.z + way.z * far)
		plates[i].scale = Vector3.ONE * k * far
		for part: MeshInstance3D in plates[i].get_meta("parts").values(): # the black line is as thick on the screen in every row
			part.set_instance_shader_parameter("rim", LINE * far)
		plates[i].get_meta("parts").ring.set_instance_shader_parameter("tone", Color("#d9c6ff") if s[3] else Color("#7a68d8"))
	var me: Array = what.me
	if who != me[0]:
		who = me[0]
		if actor:
			actor.node.queue_free()
		actor = Actor.new(who)
		_ready_for(actor.node, 0.05)
		body = whole(actor.node)
	var to := _way(cam, me[1], me[2], window)
	var off := EYE / maxf(0.02, -to.y)
	for part: MeshInstance3D in actor.node.get_meta("parts").values():
		part.set_instance_shader_parameter("rim", LINE * 1.25 * off)
	at = Vector3(to.x * off, 0, cam.position.z + to.z * off)
	large = me[3] * minf(1, 0.88 * me[4]) * 2 * up * off / (body.size.y * Bodies.U)

## The way from the camera through a point of the window, one step deep
func _way(cam: Camera3D, x: float, y: float, window: Vector2) -> Vector3:
	var way := cam.project_ray_normal(Vector2(x, y) * window)
	return way / way.dot(-cam.global_basis.z)

func _ready_for(o: Node3D, rim: float) -> void:
	Field.on_ground(o)
	for part: MeshInstance3D in o.get_meta("parts").values():
		part.set_instance_shader_parameter("rim", rim)
	add_child(o)

static func whole(o: Node3D) -> AABB:
	var box := AABB()
	var some := false
	for part: MeshInstance3D in o.get_meta("parts").values():
		var place := Transform3D()
		var p: Node3D = part
		while p != o:
			place = p.transform * place
			p = p.get_parent()
		var own := place * part.get_aabb()
		box = box.merge(own) if some else own
		some = true
	return box
