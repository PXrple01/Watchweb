class_name Actor
extends RefCounted
## Moves one of the six figures: legs, arms, head, cape and hair. Nothing here changes the rules,
## it only looks at how the figure moves and what it has just done.

const STEP := 15.0 ## how fast the legs go at full speed

var node: Node3D
var id := ""
var parts := {}
var time := randf() * 10
var beat := 0.0
var run := 0.0 ## 0 stands, 1 runs, softly from one to the other
var way := Vector2.ZERO ## where it moves, seen from the figure: x to its left side, y to the front
var cloth := Vector2.ZERO ## how far the end of the cape is away from its place
var pull := Vector2.ZERO
var turn := 0.0 ## how fast it turns around
var act := ""
var since := 99.0 ## seconds since it has done something
var side := 1.0
var hurt := 0.0
var seen_acts := -1
var seen_hurts := -1
var lift := 0.0
var spin := 0.0
var surf := 0.0 ## 1: it stands on a disc that flies, see locker.gd

func _init(name_of: String, stamp := 1) -> void:
	id = name_of
	node = Bodies.make("hero:" + id, "figures", stamp)
	parts = node.get_meta("parts")
	_cloth("cape", 0.0)
	_cloth("tail", 0.0)
	_cloth("tail2", 0.0)
	_cloth("body", 20.0)

## Tells the paint where a cloth is fixed and how long it is
func _cloth(part: String, top: float) -> void:
	if parts.has(part):
		var box: AABB = parts[part].mesh.get_aabb()
		var long := top - box.position.y
		if part == "tail" and id == "weaver": # the tip of her hood stands up
			top = 0.0
			long = -box.end.y
		parts[part].set_instance_shader_parameter("hang", Vector2(top, long))

func do_it(what: String) -> void:
	act = what
	since = 0.0
	side = -side

## speed: in shares of the normal speed, x and z of the world · yaw: where it looks, in the angle of Godot
func move(dt: float, speed: Vector2, yaw: float, turned := 0.0) -> void:
	time += dt
	since += dt
	hurt = maxf(0, hurt - dt * 5)
	var fast := minf(1.6, speed.length()) * float(surf <= 0.0)
	run = lerpf(run, minf(1, fast), 1 - exp(-dt * 11))
	# the front of the figure is +z in its own space
	var own := Vector2(speed.x * cos(yaw) - speed.y * sin(yaw), speed.x * sin(yaw) + speed.y * cos(yaw))
	way = way.lerp(own.limit_length(1.3), 1 - exp(-dt * 10))
	beat += dt * STEP * (0.35 + 0.65 * fast) * (1 if fast > 0.03 else 0)
	turn = lerpf(turn, clampf(turned / maxf(dt, 0.004), -9, 9), 1 - exp(-dt * 9))
	# The cape is on a soft spring: it stays behind, swings over and comes to rest
	var want := Vector2(-way.x * 6 + turn * 0.7, -way.y * 8.5)
	pull += ((want - cloth) * 95 - pull * 11) * minf(dt, 0.033)
	cloth += pull * minf(dt, 0.033)
	_pose()

func _pose() -> void:
	var s := sin(beat)
	var c := cos(beat)
	var floats := not parts.has("legL")
	var forward := clampf(way.y, -1, 1)
	var breath := sin(time * 1.9)
	var rest := 1 - run
	# What the body does while it stands or runs
	var left := Vector3(s * 0.55 * run + 0.04 * breath * rest, 0, 0.1 + 0.04 * breath * rest + 0.1 * run)
	var right := Vector3(-s * 0.8 * run - 0.03 * breath * rest, 0, -0.1 - 0.04 * breath * rest - 0.1 * run)
	var body := Vector3(0.2 * run * forward, -s * 0.16 * run, -way.x * 0.12 + s * 0.035 * run)
	var head := Vector3(0.03 * sin(time * 1.1) * rest + 0.05 * absf(c) * run, s * 0.12 * run + 0.12 * sin(time * 0.6) * rest, 0.03 * sin(time * 0.8) * rest)
	lift = absf(c) * 2.4 * run
	spin = 0.0
	var tall := 1 + 0.014 * breath * rest + 0.03 * absf(c) * run
	if floats:
		lift = 2.2 + 1.3 * sin(time * 2.1)
		body = Vector3(0.3 * run * forward, 0, -way.x * 0.24)
		left = Vector3(0.45 * run * forward + 0.08 * breath, 0, 0.16 + 0.05 * breath)
		right = Vector3(0.45 * run * forward + 0.08 * breath, 0, -0.16 - 0.05 * breath)
	elif id == "dancer": # both blades stay behind her
		left = Vector3(0.75 * run - s * 0.25 * run, 0, 0.12 + 0.3 * run)
		right = Vector3(0.75 * run + s * 0.25 * run, 0, -0.12 - 0.3 * run)
	elif id == "bulwark": # he keeps his shield in front of him
		left.x *= 0.35
		body.z += s * 0.05 * run
	elif id == "hunter":
		left.x *= 0.5
	# What it is doing right now lies over that
	var all := _doing()
	if all:
		var k: float = all.k
		left = left.lerp(all.left, k)
		right = right.lerp(all.right, k)
		body = body.lerp(body * 0.4 + all.body, k)
		lift += all.up * k
		spin = all.spin
		tall += all.tall * k
	if surf > 0.01: # arms out, deep in the knees, like on a board
		var sway := sin(time * 5.0) * 0.12
		left = left.lerp(Vector3(-0.25, 0, 1.2 + sway), surf)
		right = right.lerp(Vector3(0.25, 0, -1.2 + sway), surf)
		body = body.lerp(Vector3(0.16, 0, -way.x * 0.2), surf)
		tall -= 0.07 * surf
	head.x += -hurt * 0.3
	body.x += -hurt * 0.22
	_turn("left", left)
	_turn("right", right)
	_turn("head", head - Vector3(0, body.y * 0.6, body.z * 0.5) + Vector3(-0.1 - body.x * 0.45, 0, 0))
	for l: Array in [["legL", s, c], ["legR", -s, -c]]:
		if parts.has(l[0]):
			var leg: Node3D = parts[l[0]]
			var off_ground := clampf(lift / 9.0 - 0.35, 0, 1)
			leg.rotation = Vector3(-l[1] * 0.85 * run * (forward if absf(forward) > 0.25 else 0.4) + off_ground * 0.5, 0, l[1] * way.x * 0.4 * run + (0.26 if l[0] == "legL" else -0.26) * surf)
			leg.position = leg.get_meta("home") + Vector3(0, maxf(0, l[2]) * 2.6 * run, 0)
	if parts.has("orbit"):
		parts.orbit.rotation.y = time * 0.9 + (0.0 if since > 0.8 else sin(since / 0.8 * PI) * 1.2)
		parts.orbit.position.y = parts.orbit.get_meta("home").y + sin(time * 1.6)
	if parts.has("dial"):
		parts.dial.rotation.z = time * 0.35 + (_soft(since / 0.7) * TAU * 0.5 if act in ["q", "r"] and since < 0.7 else 0.0)
	if parts.has("pet"):
		parts.pet.position.y = parts.pet.get_meta("home").y + absf(sin(time * 2.4)) * 1.4 + absf(s) * 1.6 * run
	if parts.has("wingL"):
		var wide := 0.12 * run + 0.06 * breath + (0.7 * sin(minf(1, since / 0.45) * PI) if act != "aa" and since < 0.45 else 0.0) + 0.09 * sin(time * 38) * run
		parts.wingL.rotation.z = wide
		parts.wingR.rotation.z = -wide
	if parts.has("feelers"):
		parts.feelers.rotation = Vector3(-cloth.y * 0.03 - 0.05 * c * run, 0, -cloth.x * 0.03 + 0.05 * sin(time * 2.3))
	var wave := 0.35 + 0.95 * run
	_flow("cape", cloth, wave, time * (3 + 6 * run))
	_flow("body", cloth * (0.55 if floats else 0.3), wave * (0.9 if floats else 0.55), time * (2.6 + 6 * run))
	_flow("tail", cloth * (1.1 if id == "dancer" else 0.4), 0.8 * wave, time * (3 + 5 * run))
	_flow("tail2", cloth * 0.9, 0.8 * wave, time * (3 + 5 * run) + 1.4)
	node.set_meta("lean", body)
	node.set_meta("tall", tall)

func _turn(part: String, r: Vector3) -> void:
	if parts.has(part):
		parts[part].rotation = r

func _flow(part: String, far: Vector2, wave: float, at: float) -> void:
	if parts.has(part):
		parts[part].set_instance_shader_parameter("flow", Vector4(far.x, minf(far.y, 3.0) if part == "cape" else far.y, wave, at))

static func _soft(t: float) -> float:
	t = clampf(t, 0, 1)
	return t * t * (3 - 2 * t)

## A row of moments: [when, value], softly from one to the next
static func _along(t: float, row: Array) -> Variant:
	for i in range(1, row.size()):
		if t < row[i][0]:
			return lerp(row[i - 1][1], row[i][1], _soft((t - row[i - 1][0]) / (row[i][0] - row[i - 1][0])))
	return row[-1][1]

## Everything a figure can do. k says how much it counts against running and standing.
func _doing() -> Dictionary:
	var long := {"aa": 0.36, "q": 0.5, "r": 0.85, "d": 0.3, "skill": 0.5, "hello": 2.0}.get(act, 0.0) as float
	if since >= long:
		return {}
	var t := since / long
	var out := {"k": minf(1, since / 0.045) * (1 - _soft((t - 0.6) / 0.4)), "left": Vector3(0, 0, 0.1), "right": Vector3(0, 0, -0.1), "body": Vector3.ZERO, "up": 0.0, "spin": 0.0, "tall": 0.0}
	if act == "d": # stretched out in the direction, then back to its size
		out.left = Vector3(0.9, 0, 0.4)
		out.right = Vector3(0.9, 0, -0.4)
		out.body = Vector3(0.35, 0, 0)
		out.tall = _along(t, [[0.0, 0.3], [0.45, -0.12], [1.0, 0.0]])
		return out
	if act == "skill": # holds something up
		out.left = Vector3(-2.5, 0, 0.25)
		out.right = Vector3(0.3, 0, -0.3)
		out.body = Vector3(-0.1, 0.2, 0)
		out.up = sin(t * PI) * 2
		return out
	if act == "hello": # a calm greeting: one arm goes up and waves, the feet stay where they are
		out.k = _soft(since / 0.4) * (1 - _soft((t - 0.66) / 0.34))
		out.right = Vector3(-0.35, 0, -2.25 + 0.2 * sin(since * 6.5))
		out.left = Vector3(0, 0, 0.22)
		out.body = Vector3(0.07 * sin(t * PI), 0.0, 0.05)
		return out
	match id:
		"hunter":
			if act == "aa": # the arrow has just left the bow
				out.left = Vector3(-1.45, -0.4, 0)
				out.right = _along(t, [[0.0, Vector3(-1.1, -0.6, -0.2)], [0.3, Vector3(0.35, -0.7, -0.5)], [1.0, Vector3(-0.2, 0, -0.2)]])
				out.body = Vector3(-0.06, _along(t, [[0.0, -0.3], [0.3, -0.55], [1.0, -0.2]]), 0)
			elif act == "q":
				out.left = Vector3(-1.5, -0.45, 0)
				out.right = _along(t, [[0.0, Vector3(-1.2, -0.5, -0.2)], [0.25, Vector3(0.9, -0.6, -0.7)], [1.0, Vector3(0, 0, -0.2)]])
				out.body = Vector3(_along(t, [[0.0, 0.1], [0.25, -0.34], [1.0, 0.0]]), -0.45, 0)
				out.up = _along(t, [[0.0, 0.0], [0.25, 2.5], [0.6, 0.0]])
			else: # he jumps and shoots all around
				out.left = Vector3(-1.9, 0.3, 0.2)
				out.right = Vector3(-1.5 + 0.7 * sin(since * 40), -0.4, -0.3)
				out.body = Vector3(-0.2, 0, 0)
				out.up = sin(minf(1, t * 1.25) * PI) * 13
				out.spin = _soft(t * 1.15) * TAU
		"bulwark":
			if act == "aa":
				out.right = _along(t, [[0.0, Vector3(-2.7, 0, -0.2)], [0.3, Vector3(-0.35, 0.5, -0.1)], [1.0, Vector3(0, 0.2, -0.1)]])
				out.body = Vector3(_along(t, [[0.0, -0.12], [0.3, 0.26], [1.0, 0.0]]), _along(t, [[0.0, -0.4], [0.3, 0.45], [1.0, 0.0]]), 0)
			else:
				var high := 5.0 if act == "q" else 15.0
				var down := 0.22 if act == "q" else 0.45
				out.right = _along(t, [[0.0, Vector3(-3.0, 0, -0.3)], [down, Vector3(-3.1, 0, -0.3)], [down + 0.12, Vector3(-0.3, 0.3, 0)], [1.0, Vector3(-0.2, 0.2, 0)]])
				out.left = _along(t, [[0.0, Vector3(-0.9, 0, 0.5)], [down + 0.12, Vector3(0.1, 0, 0.3)], [1.0, Vector3(0, 0, 0.1)]])
				out.body = Vector3(_along(t, [[0.0, -0.25], [down, -0.3], [down + 0.12, 0.42], [1.0, 0.1]]), 0, 0)
				out.up = sin(clampf(t / (down + 0.1), 0, 1) * PI) * high
				out.tall = _along(t, [[0.0, 0.05], [down + 0.1, 0.05], [down + 0.2, -0.16], [1.0, 0.0]])
		"weaver":
			if act == "aa":
				out.right = _along(t, [[0.0, Vector3(-0.4, 0, -0.3)], [0.25, Vector3(-1.35, 0.25, 0)], [1.0, Vector3(-0.8, 0, 0)]])
				out.left = Vector3(0.2, 0, 0.4)
				out.body = Vector3(0.05, 0.3, 0)
			elif act == "q":
				out.left = _along(t, [[0.0, Vector3(-2.4, 0, 0.5)], [0.3, Vector3(-1.3, -0.2, 0.1)], [1.0, Vector3(-1.2, 0, 0.2)]])
				out.right = _along(t, [[0.0, Vector3(-2.4, 0, -0.5)], [0.3, Vector3(-1.3, 0.2, -0.1)], [1.0, Vector3(-1.2, 0, -0.2)]])
				out.body = Vector3(_along(t, [[0.0, -0.25], [0.3, 0.2], [1.0, 0.0]]), 0, 0)
			else:
				out.left = Vector3(-1.2, 0, 1.5)
				out.right = Vector3(-1.2, 0, -1.5)
				out.body = Vector3(-0.22, 0, 0)
				out.up = sin(t * PI) * 12
		"dancer":
			if act == "aa": # one blade after the other
				var cut: Vector3 = _along(t, [[0.0, Vector3(-1.9, 0.9, 0)], [0.35, Vector3(-0.9, -1.3, 0)], [1.0, Vector3(0.2, -0.4, 0)]])
				if side > 0:
					out.right = cut * Vector3(1, -1, 1)
					out.left = Vector3(0.8, 0, 0.7)
				else:
					out.left = cut
					out.right = Vector3(0.8, 0, -0.7)
				out.body = Vector3(0.15, _along(t, [[0.0, -0.5], [0.35, 0.6], [1.0, 0.0]]) * side, 0)
			else:
				out.left = Vector3(-0.3, 0, 1.45)
				out.right = Vector3(-0.3, 0, -1.45)
				out.body = Vector3(0.12, 0, 0)
				out.spin = _soft(t * 1.15) * TAU * (1 if act == "q" else 3) * side
				out.up = sin(t * PI) * (3 if act == "q" else 11)
		"swarm":
			if act == "aa":
				out.left = _along(t, [[0.0, Vector3(0.3, 0, 0.2)], [0.25, Vector3(-1.0, 0, 0)], [1.0, Vector3(-0.3, 0, 0.1)]])
				out.body = Vector3(_along(t, [[0.0, -0.08], [0.25, 0.16], [1.0, 0.0]]), -0.3, 0)
			else:
				out.left = Vector3(-1.9, 0, 0.35)
				out.right = Vector3(-1.7 if act == "r" else -0.9, 0, -0.9)
				out.body = Vector3(-0.2, 0, 0)
				out.up = sin(t * PI) * (3 if act == "q" else 10)
		_: # the time walker
			if act == "aa":
				out.right = _along(t, [[0.0, Vector3(-0.6, 0, -0.2)], [0.28, Vector3(-1.7, 0.2, 0)], [1.0, Vector3(-0.7, 0, -0.1)]])
				out.body = Vector3(_along(t, [[0.0, -0.08], [0.28, 0.16], [1.0, 0.0]]), 0.35, 0)
			else:
				out.right = Vector3(-2.9, 0, -0.2)
				out.left = Vector3(-0.5, 0, 1.2)
				out.body = Vector3(-0.2, 0, 0)
				out.up = sin(t * PI) * (2.5 if act == "q" else 11)
	return out

## Puts the figure where it stands. size: how large one of its points is
func stand(at: Vector3, yaw: float, size: float, back := -0.2) -> void:
	var lean: Vector3 = node.get_meta("lean")
	# Who runs towards you bends down less, otherwise you would only see hats.
	# And the time walker always, or the dial behind her hides everything from the back.
	lean.x -= maxf(0, lean.x) * (0.7 if id == "time" else 0.7 * maxf(0, cos(yaw)))
	var tall: float = node.get_meta("tall")
	node.position = at + Vector3(0, lift * size, 0)
	node.basis = Basis(Vector3.RIGHT, back) * Basis(Vector3.UP, yaw + spin + lean.y) * Basis(Vector3.RIGHT, lean.x) * Basis(Vector3.BACK, lean.z)
	node.scale = Vector3(size * (2 - tall) if tall < 1 else size / sqrt(tall), size * tall, size * (2 - tall) if tall < 1 else size / sqrt(tall))
