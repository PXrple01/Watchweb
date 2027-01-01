class_name Table
extends Node3D
## The map: the field you know, seen from above, with a plate for every room, the ways between them and the bosses at the end.
## Where everything is comes from the page, see table() in rules/main.js. So the signs of the page always stand right on the plates.

const RINGS := {"here": "#7ff0d8", "open": "#ffffff", "far": "#8f7bff", "off": "#4a4370", "been": "#3f9c8a"}
const WAYS := {"next": "#ffffff", "far": "#cdbfff", "off": "#4f4866", "been": "#5cc9b2", "on": "#b794ff"}
const WIDE := 0.34 ## how wide a way is, with its black line

const COLORS := {"warm": "#ffb98a", "gold": "#ffd66e", "lilac": "#c9a8ff", "soft": "#ffffff", "mint": "#86ead0", "red": "#ff8d9d"}

var plates: Array[Node3D] = []
var signs := {} ## number of the room: the sign that lies on its plate
var lifts: Array[float] = [] ## how far a plate has come up to you
var ways: Array[MeshInstance3D] = []
var guests := {} ## number of the room: the boss that waits there
var spots := Contact.new()
var actor: Actor
var who := ""
var was := Vector2.INF
var yaw := 0.9
var plate := AABB()
var body := AABB()
var paint := ShaderMaterial.new()

func _init() -> void:
	visible = false
	paint.shader = load("res://shaders/way.gdshader")
	add_child(spots)

## what: {look: {eye, tilt, size, off}, rooms, ways, me}
func lay(cam: Camera3D, what: Dictionary, dt: float) -> void:
	var look: Dictionary = what.look
	cam.projection = Camera3D.PROJECTION_FRUSTUM # the same eye all the time, the window only shows another part of what it sees
	cam.size = look.size * cam.near
	cam.frustum_offset = Vector2(look.off[0], look.off[1]) * cam.near
	cam.h_offset = 0
	cam.v_offset = 0
	cam.position = Vector3(look.eye[0], look.eye[1], look.eye[2])
	cam.rotation = Vector3(-look.tilt, 0, 0)
	var dark: Array = []
	_rooms(what.rooms, dark, dt)
	_ways(what.ways)
	_walk(what, dt, dark)
	spots.show_spots(dark)

func _rooms(list: Array, dark: Array, dt: float) -> void:
	while plates.size() < list.size():
		var p := Bodies.make("plinth", "menus", 2 + plates.size() % 3)
		_ready_for(p, 0.05)
		p.rotation.y = plates.size() * 0.6
		plates.append(p)
		lifts.append(0.0)
		if plate.size == Vector3.ZERO:
			plate = Shelf.whole(p)
	for i in plates.size():
		var r: Array = list[i] if i < list.size() else [0, 0, "off", 0, 0, "", 0, "", "", 0]
		var up := smoothstep(0.0, 1.0, float(r[6]))
		plates[i].visible = up > 0.01
		var k := (2.15 if r[3] else 1.68) / plate.size.x * up
		# The one you look at comes up a little, the one you have chosen a little more
		lifts[i] = lerpf(lifts[i], 0.3 if r[4] else 0.14 if r[9] and r[2] in ["far", "open"] else 0.0, 1 - exp(-dt * 11))
		var high := lifts[i] * up
		if up > 0.01:
			plates[i].scale = Vector3.ONE * k
			plates[i].position = Vector3(r[0], -plate.position.y * k + high, r[1])
			var ring := Color("#ff6f8b") if r[5] and r[5] != "?" and r[2] in ["far", "open"] else Color(RINGS[r[2]] as String)
			plates[i].get_meta("parts").ring.set_instance_shader_parameter("tone", Color("#b794ff") if r[4] else ring)
			dark.append(Contact.spot("plinth", Vector3(r[0], 0, r[1]), high, plates[i].rotation.y, k))
		_sign(i, r, k, high)
		_guest(i, r[5] if up > 0.01 and r[5] != "?" else "", Vector3(r[0], plate.size.y * k + high, r[1]), up, r[2] == "off")

## The sign of a room: a thick piece of clay that lies on its plate, just as flat as the plate itself
func _sign(i: int, r: Array, k: float, high: float) -> void:
	var id: String = r[7]
	var o: Node3D = signs.get(i)
	if o and o.get_meta("id") != id:
		o.queue_free()
		signs.erase(i)
		o = null
	if not id:
		return
	if not o:
		o = Bodies.make("sign:" + id, "menus", 5 + i % 4)
		_ready_for(o, 0.045)
		o.set_meta("id", id)
		o.set_meta("foot", Shelf.whole(o).position.y)
		signs[i] = o
	o.visible = r[6] > 0.01
	o.scale = Vector3.ONE * maxf(k, 0.001)
	o.position = Vector3(r[0], (plate.size.y - float(o.get_meta("foot"))) * k + 0.025 + high, r[1]) # just above its plate, so that the black line goes all around
	Field.dye(o, Color("#8d86ad") if r[2] in ["off", "been"] else Color(COLORS.get(r[8], "#ffffff") as String))

## A boss stands on the last plate of its way
func _guest(i: int, id: String, at: Vector3, up: float, pale: bool) -> void:
	id = id.trim_prefix("scar:")
	var o: Node3D = guests.get(i)
	if o and o.get_meta("id") != id:
		o.queue_free()
		guests.erase(i)
		o = null
	if not id:
		return
	if not o:
		o = Bodies.make(id, "figures", 5 + i % 4)
		_ready_for(o, 0.06)
		o.set_meta("id", id)
		var box := Shelf.whole(o)
		o.set_meta("k", minf(1.9 / box.size.y, 1.9 / maxf(box.size.x, 0.01)))
		o.set_meta("foot", box.position.y)
		guests[i] = o
	var k: float = o.get_meta("k") * up
	o.basis = Basis(Vector3.RIGHT, -0.3) * Basis(Vector3.UP, -0.3) * Basis.from_scale(Vector3.ONE * k)
	o.position = at - o.basis * Vector3(0, o.get_meta("foot"), 0)
	Field.dye(o, Color(0.16, 0.13, 0.28, 0.62) if pale else Color(1, 1, 1, 0))

func _ways(list: Array) -> void:
	while ways.size() < list.size():
		var w := MeshInstance3D.new()
		w.mesh = PlaneMesh.new()
		w.material_override = paint
		w.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(w)
		ways.append(w)
	for i in ways.size():
		ways[i].visible = i < list.size() and list[i][5] > 0.01
		if not ways[i].visible:
			continue
		var w: Array = list[i]
		var a := Vector2(w[0], w[1])
		var b := Vector2(w[2], w[3])
		var mid := (a + b) / 2
		ways[i].mesh.size = Vector2(a.distance_to(b) + WIDE, WIDE)
		ways[i].position = Vector3(mid.x, 0.04, mid.y)
		ways[i].rotation.y = -(b - a).angle()
		ways[i].set_instance_shader_parameter("long", ways[i].mesh.size.x / WIDE)
		ways[i].set_instance_shader_parameter("tone", Color(WAYS[w[4]] as String, w[5]))

func _walk(what: Dictionary, dt: float, dark: Array) -> void:
	if who != what.me[0]:
		who = what.me[0]
		if actor:
			actor.node.queue_free()
		actor = Actor.new(who)
		_ready_for(actor.node, 0.05)
		body = Shelf.whole(actor.node)
	var at := Vector2(what.me[1], what.me[2])
	var way := at - was if was != Vector2.INF and at.distance_to(was) < 2 else Vector2.ZERO
	was = at
	var goes := way.length() > 0.0005
	yaw = lerp_angle(yaw, atan2(way.x, way.y) if goes else 0.9, 1 - exp(-dt * 12))
	var high := 0.0 # it steps down from its plate and up onto the next one
	for p in plates:
		if p.visible:
			var k := p.scale.x
			high = maxf(high, plate.size.y * k * (1 - smoothstep(plate.size.x * k * 0.44, plate.size.x * k * 0.6, Vector2(p.position.x, p.position.z).distance_to(at))))
	var large := 1.85 / body.size.y
	actor.move(dt, way / maxf(dt, 0.004) if goes else Vector2.ZERO, yaw)
	actor.stand(Vector3(at.x, high, at.y), yaw, large)
	dark.append_array(actor.touches(large, high))

func _ready_for(o: Node3D, rim: float) -> void:
	for part: MeshInstance3D in o.get_meta("parts").values():
		part.set_instance_shader_parameter("rim", rim)
	add_child(o)
