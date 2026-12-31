class_name Field
extends Node3D
## Shows one moment of the game: figures, enemies, shots and everything that lies around.
## The main field uses it, and so do the small stages on the pages where you choose something.

const U := Bodies.U
const WHITE := Color(1, 1, 1, 0.78)
const TONES := [Color(1, 1, 1, 0), WHITE, Color(0.62, 0.93, 1, 0.55), Color(1, 0.86, 0.58, 0.72)]

var ground := Layer.new(-10)
var air := Layer.new(10)
var hero: Node3D
var hero_id := ""
var foes := {} ## number: node
var loose := {} ## kind: nodes that are used again and again
var stickers: Array[MeshInstance3D] = []
var stones: Array[Node3D] = []
var stone_key := ""
var place := ""
var beat := 0.0 ## the steps of your figure
var swing := 0.0
var facing := PI / 2
var time := 0.0

func _init() -> void:
	ground.position.y = 0.02
	add_child(ground)
	add_child(air)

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
	_show_foes(now.foes, dt)
	_show_loose(now.bodies)
	_show_stickers(now.stamps)
	_show_stones(now.rocks)

static func tone_of(v: Variant) -> Color:
	if v is String:
		var c := Color(v as String)
		c.a = 0.45
		return c
	return TONES[int(v)]

static func dye(node: Node3D, tone: Color) -> void:
	if node.get_meta("tone", TONES[0]) == tone:
		return
	node.set_meta("tone", tone)
	for m in node.get_children():
		if m is MeshInstance3D:
			m.set_instance_shader_parameter("tone", tone)

## The rules turn with the clock seen from above, 0 looks to the right
static func turned(a: float) -> float:
	return PI / 2 - a

func _show_hero(me: Dictionary, dt: float) -> void:
	if me.id != hero_id:
		if hero:
			hero.queue_free()
		hero_id = me.id
		hero = Bodies.make(hero_id)
		add_child(hero)
	facing = lerp_angle(facing, me.yaw, 1 - exp(-dt * 16))
	var run: float = clampf(me.run, 0, 1.6)
	beat += dt * (5.5 + 6.5 * run)
	swing = lerpf(swing, minf(1, run), 1 - exp(-dt * 12))
	pose(hero, beat, swing, 0.8 * U)
	hero.position = Vector3(me.x, me.y + absf(sin(beat)) * 0.1 * swing, me.z)
	hero.basis = Basis(Vector3.RIGHT, -0.2) * Basis(Vector3.UP, turned(facing)) * Basis(Vector3.RIGHT, 0.16 * swing) * Basis(Vector3.BACK, sin(beat) * 0.07 * swing)
	hero.scale = Vector3.ONE * 0.8 * U
	dye(hero, tone_of(me.tone))

## Arms, head and what floats around a figure
static func pose(node: Node3D, step: float, much: float, _size := 1.0) -> void:
	var calm := sin(step * 0.28)
	for m: Node3D in node.get_children():
		match m.name:
			&"left":
				m.rotation = Vector3(sin(step) * 0.55 * much, 0, 0.06 * calm)
			&"right":
				m.rotation = Vector3(-sin(step) * 0.55 * much, 0, -0.06 * calm)
			&"head":
				m.rotation = Vector3(-0.1 - 0.06 * much, 0, -sin(step) * 0.05 * much)
			&"orbit":
				m.rotation.y = step * 0.16
			&"dial":
				m.rotation.z = step * 0.05
			&"pet":
				m.position.y = m.get_meta("home", m.position.y) + sin(step * 0.4) * 1.4
				if not m.has_meta("home"):
					m.set_meta("home", m.position.y)

func _show_foes(list: Array, dt: float) -> void:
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
			node.set_meta("id", f.id)
			node.set_meta("yaw", float(f.yaw))
			node.set_meta("step", randf() * TAU)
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
		var step: float = node.get_meta("step") + dt * (3.0 + 6.0 * pace)
		node.set_meta("step", step)
		var yaw := lerp_angle(node.get_meta("yaw"), f.yaw, 1 - exp(-dt * 9))
		node.set_meta("yaw", yaw)
		var grown: float = f.k * U * float(f.born)
		var hop := absf(sin(step)) * 0.06 * much * float(f.k)
		node.position = Vector3(f.x, f.y + hop, f.z)
		# They lean back a little, so that you see their faces from above, and look to you
		node.basis = Basis(Vector3.RIGHT, -0.38) * Basis(Vector3.UP, clampf(wrapf(turned(yaw), -PI, PI), -1.15, 1.15) if not f.id in ["shield", "beetle"] else turned(yaw)) * Basis(Vector3.BACK, sin(step) * 0.07 * much)
		node.scale = Vector3(grown, grown * (1 + 0.02 * sin(step * 0.5)), grown)
		var wheel := node.get_node_or_null("wheel") as Node3D
		if wheel:
			wheel.rotation.z = step * 0.35
		dye(node, tone_of(f.tone))
	for key: String in foes.keys():
		if not here.has(key):
			foes[key].queue_free()
			foes.erase(key)

func _show_loose(list: Array) -> void:
	var used := {}
	for b: Dictionary in list:
		var pool: Array = loose.get_or_add(b.id, [])
		var at: int = used.get(b.id, 0)
		used[b.id] = at + 1
		if at >= pool.size():
			var fresh := Bodies.make(b.id)
			pool.append(fresh)
			add_child(fresh)
		var node: Node3D = pool[at]
		node.visible = true
		var grown: float = b.k * U * (1.0 if b.id in ["core", "heart"] else maxf(0.02, b.a if b.a < 0.5 else 1.0))
		node.position = Vector3(b.x, b.y, b.z)
		node.basis = Basis(Vector3.RIGHT, -0.3) * Basis(Vector3.UP, b.yaw if b.id in ["core", "heart"] else turned(b.yaw)) * Basis(Vector3.BACK, -b.roll)
		node.scale = Vector3.ONE * grown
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
	for k: Array in list:
		var turn := float(k[3])
		var kind := "stone:%s:%d" % [place, int(turn * 997) % 3]
		var o := Bodies.make(kind, "worlds")
		add_child(o)
		o.position = Vector3(k[0], 0, k[1])
		o.rotation.y = turn * TAU
		o.scale = Vector3.ONE * float(k[2])
		stones.append(o)
