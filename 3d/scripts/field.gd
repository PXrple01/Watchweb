class_name Field
extends Node3D
## Shows one moment of the game: figures, enemies, shots and everything that lies around.
## The main field uses it, and so do the small stages on the pages where you choose something.

const U := Bodies.U
const WHITE := Color(1, 1, 1, 0.78)
const TONES := [Color(1, 1, 1, 0), WHITE, Color(0.62, 0.93, 1, 0.55), Color(1, 0.86, 0.58, 0.72)]

const FLAT := ["star", "splash"] ## these always look to the camera

var ground := Layer.new(-10)
var air := Layer.new(10)
var actor: Actor ## your figure
var foes := {} ## number: node
var loose := {} ## kind: nodes that are used again and again
var stickers: Array[MeshInstance3D] = []
var stones: Array[Node3D] = []
var stone_key := ""
var contact := Contact.new() ## below the stones
var shadow := Contact.new() ## below everyone who moves
var place := ""
var facing := PI / 2
var time := 0.0
var film := 0.0 ## 1: a boss enters and looks into the camera
var camera_side := 0.0 ## which stands there then
var shot := {} ## the film of a boss: kind, beat, land. See scene() in cinema.js

func _init() -> void:
	ground.position.y = 0.02
	add_child(ground)
	add_child(air)
	add_child(contact)
	add_child(shadow)

## half: how large the field is, nothing on the ground goes further
func fit(half: Vector2) -> void:
	ground.material_override.set_shader_parameter("room", half + Vector2(0.02, 0.02))

## now: what scene.js has written down · name: the start of the names of its layers
func show_moment(now: Dictionary, layers: String, dt: float) -> void:
	time += dt
	ground.show_rows(Rules.numbers(layers + "ground"), int(now.ground))
	air.show_rows(Rules.numbers(layers + "air"), int(now.air))
	place = now.place
	_show_hero(now.me, dt)
	var spots := actor.touches(0.8 * U)
	_show_foes(now.foes, dt, spots)
	shadow.show_spots(spots)
	_show_loose(now.bodies)
	_show_stickers(now.stamps)
	_show_stones(now.rocks)

static func tone_of(v: Variant) -> Color:
	if v is String:
		var c := Color(v as String)
		if len(v) < 9: # with two more signs it says itself how much
			c.a = 0.45
		return c
	return TONES[int(v)]

static func dye(node: Node3D, tone: Color) -> void:
	if node.get_meta("tone", TONES[0]) == tone:
		return
	node.set_meta("tone", tone)
	for m: MeshInstance3D in node.get_meta("parts").values():
		m.set_instance_shader_parameter("tone", tone)

## The rules turn with the clock seen from above, 0 looks to the right
static func turned(a: float) -> float:
	return PI / 2 - a

func _show_hero(me: Dictionary, dt: float) -> void:
	var id: String = me.id.get_slice(":", 1)
	if not actor or id != actor.id:
		if actor:
			actor.node.queue_free()
		actor = Actor.new(id)
		actor.large = 1.28
		add_child(actor.node)
		on_ground(actor.node)
		facing = me.yaw
		Portraits.picture("eyes:" + id, 158, false, null) # ready before R is pressed for the first time
	var before := facing
	facing = lerp_angle(facing, me.yaw, 1 - exp(-dt * (34 if me.do.on or me.do.cast < 0.2 else 17))) # faster to an enemy than into a new direction
	if me.hurts != actor.seen_hurts:
		if actor.seen_hurts >= 0:
			actor.hurt = 1.0
		actor.seen_hurts = me.hurts
	actor.move(dt, Vector2(me.vx, me.vz), turned(facing), angle_difference(before, facing), me.do)
	actor.stand(Vector3(me.x, me.y - sunk("hero:" + actor.id, turned(facing), 0.2) * 0.8 * U, me.z), turned(facing), 0.8 * U)
	dye(actor.node, tone_of(me.tone))

## Tells the paint where the ground is: it gets darker close to it, and the black line never runs into it
static func on_ground(node: Node3D, ground := Plane(Vector3.UP, 0)) -> void:
	for m: MeshInstance3D in node.get_meta("parts").values():
		m.set_instance_shader_parameter("ground", Vector4(ground.x, ground.y, ground.z, ground.d))

## Who leans back would stand on the back edge of its sole. That far it has to go down, so that the front edge touches the ground.
static func sunk(id: String, yaw: float, lean: float) -> float:
	var foot: Array = Bodies.feet.get(id, [])
	if foot.size() < 9:
		return 0.0
	var c := cos(yaw)
	var s := sin(yaw)
	return maxf(0, foot[6] * c - foot[5] * s + Vector2(foot[7] * s, foot[8] * c).length()) * sin(lean)

func _show_foes(list: Array, dt: float, spots: Array) -> void:
	var here := {}
	for f: Dictionary in list:
		var key: String = str(f.n)
		here[key] = true
		var node: Node3D = foes.get(key)
		if node and node.get_meta("id") != f.id:
			node.queue_free()
			node = null
		if not node:
			node = Bodies.make(f.id)
			on_ground(node)
			node.set_meta("id", f.id)
			node.set_meta("yaw", float(f.yaw))
			node.set_meta("step", randf() * TAU)
			node.set_meta("gait", Gait.pick(f.id))
			node.set_meta("own", randf_range(0.92, 1.08)) # nobody keeps exactly the same time as the others
			for part: MeshInstance3D in node.get_meta("parts").values(): # the lower half can stay behind
				if part.name == "body":
					var box := part.get_aabb()
					part.set_instance_shader_parameter("hang", Vector2(box.end.y - box.size.y * 0.25, box.size.y * 0.75))
			node.set_meta("x", float(f.x))
			node.set_meta("z", float(f.z))
			foes[key] = node
			add_child(node)
		var way := Vector2(f.x - node.get_meta("x"), f.z - node.get_meta("z"))
		node.set_meta("x", float(f.x))
		node.set_meta("z", float(f.z))
		var pace := clampf(way.length() / maxf(dt, 0.004) / 2.2, 0, 1.5)
		var much: float = lerpf(node.get_meta("much", 0.0), minf(pace, 1), 1 - exp(-dt * 9))
		node.set_meta("much", much)
		var gait: Array = node.get_meta("gait")
		var step: float = node.get_meta("step") + dt * (3.0 + 6.0 * pace) * gait[1] * node.get_meta("own")
		node.set_meta("step", step)
		var yaw := lerp_angle(node.get_meta("yaw"), f.yaw, 1 - exp(-dt * 9))
		node.set_meta("yaw", yaw)
		var grown: float = f.k * U * float(f.born)
		var go := Gait.step(gait[0], step, much * gait[2])
		var hop: float = go.up * float(f.k)
		# They lean back a little, so that you see their faces from above, and look to you. In its film a boss looks right at you
		var shy: float = 1 - film if f.boss else 1.0
		var lean := 0.38 * (0.45 + 0.55 * shy)
		var look: float = clampf(wrapf(turned(yaw), -PI, PI), -1.15, 1.15) * shy + camera_side * (1 - shy) if not f.id in ["shield", "beetle"] else turned(yaw)
		node.position = Vector3(f.x + go.side * float(f.k), f.y + hop - (0.0 if f.y > 0 else sunk(f.id, look, lean) * grown), f.z)
		node.basis = Basis(Vector3.RIGHT, -lean) * Basis(Vector3.UP, look + go.yaw) * Basis(Vector3.BACK, go.roll) * Basis(Vector3.RIGHT, go.pitch)
		if node.has_node("body"):
			(node.get_node("body") as MeshInstance3D).set_instance_shader_parameter("flow", Vector4(go.flow.x, -go.flow.y, go.wave, step))
		var tall: float = (1 + 0.02 * sin(step * 0.5)) * go.tall
		var up: float = f.y + hop
		if f.has("act") and shot.has("beat"):
			grown = f.k * U
			tall = _act(node, shot.beat, shot.beat - shot.land, shot.land, grown)
			up = node.position.y
			tall = clampf(tall, 0.6, 1.5)
		spots.append(Contact.spot(f.id, node.position, up, look, grown))
		node.scale = Vector3(grown / sqrt(tall), grown * tall, grown / sqrt(tall))
		if f.has("reel"): # a very strong hit has knocked it off balance: soft clay that sways on its feet
			var r: Dictionary = f.reel
			node.basis = Basis(Vector3(sin(r.a), 0, -cos(r.a)), r.lean) * Basis.from_scale(Vector3(r.wide, r.tall, r.wide)) * node.basis
		var wheel := node.get_node_or_null("wheel") as Node3D
		if wheel:
			wheel.rotation.z = step * 0.35
		dye(node, tone_of(f.tone))
	for key: String in foes.keys():
		if not here.has(key):
			foes[key].queue_free()
			foes.erase(key)

## A boss in its film. It falls from the sky, lands like a heavy lump of clay and draws itself up.
## Or it cowers and trembles, and then bursts with new power. Answers how tall it is.
func _act(node: Node3D, t: float, after: float, land: float, size: float) -> float:
	if shot.kind == "enter":
		if after < 0:
			node.position.y += 11.0 * (1 - pow(t / land, 2.0))
			return 1.12
		return 1 - 0.36 * exp(-after * 6) * cos(after * 15) + 0.17 * sin(PI * clampf((after - 0.85) / 0.75, 0, 1))
	if after < 0:
		var k := smoothstep(0.0, land, t)
		node.position.x += sin(t * 75) * 1.1 * size * k
		return 1 - 0.27 * k
	return 1 + 0.36 * exp(-after * 4.5) * cos(after * 12)

func _show_loose(list: Array) -> void:
	var used := {}
	for b: Dictionary in list:
		var pool: Array = loose.get_or_add(b.id, [])
		var at: int = used.get(b.id, 0)
		used[b.id] = at + 1
		if at >= pool.size():
			var fresh := Bodies.make(b.id, "figures", 3 + at * 4 % Bodies.FOES if at else 2) # each its own number, so that there is a line between two that overlap
			if not b.id in FLAT:
				on_ground(fresh)
			pool.append(fresh)
			add_child(fresh)
		var node: Node3D = pool[at]
		node.visible = true
		var grown: float = b.k * U * (1.0 if b.id in ["core", "heart"] else maxf(0.02, b.a if b.a < 0.5 else 1.0))
		node.position = Vector3(b.x, b.y, b.z)
		node.basis = Basis(Vector3.RIGHT, -0.3) * Basis(Vector3.UP, b.yaw if b.id in ["core", "heart"] else turned(b.yaw)) * Basis(Vector3.BACK, -b.roll)
		if b.id == "arrow": # points to where it flies
			node.basis = Basis(Vector3.UP, turned(b.yaw))
		if b.id in FLAT:
			node.basis = Basis(Vector3.RIGHT, -Rig.TILT) * Basis(Vector3.BACK, -b.roll)
		node.scale = Vector3.ONE * grown
		if b.has("flat"):
			node.scale = Vector3(1 / sqrt(b.flat), b.flat, 1 / sqrt(b.flat)) * grown
		if b.y < grown * 60: # whatever lies, rolls or tumbles rests on the ground and never runs into it
			node.position.y = maxf(b.y, Bodies.low(b.id, node.basis) + 0.02)
		dye(node, tone_of(b.tone))
	for id: String in loose:
		for i in range(used.get(id, 0), loose[id].size()):
			loose[id][i].visible = false

func _show_stickers(list: Array) -> void:
	for i in list.size():
		if i >= stickers.size():
			stickers.append(Stickers.make())
			add_child(stickers[i])
		var s: Array = list[i]
		var o := stickers[i]
		o.visible = true
		Stickers.put(o, s[0], s[5], s.size() > 6)
		o.position = Vector3(s[1], s[2] + 0.02, s[3])
		o.scale = Vector3.ONE * maxf(0.01, s[4])
	for i in range(list.size(), stickers.size()):
		stickers[i].visible = false

func _show_stones(list: Array) -> void:
	var key := place + str(list)
	if key == stone_key:
		return
	stone_key = key
	for o in stones:
		o.queue_free()
	stones.clear()
	var spots := []
	for k: Array in list:
		var turn := float(k[3])
		var kind := "stone:%s:%d" % [place, int(turn * 997) % 3]
		var o := Bodies.make(kind, "worlds")
		add_child(o)
		o.position = Vector3(k[0], 0, k[1])
		o.rotation.y = turn * TAU
		o.scale = Vector3.ONE * float(k[2])
		stones.append(o)
		spots.append([kind, k[0], 0.0, k[1], turn * TAU, k[2]])
	contact.show_list(spots)
