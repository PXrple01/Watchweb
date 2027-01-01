class_name Actor
extends RefCounted
## Moves one of the six figures: legs, arms, head, cape and hair. Nothing here changes the rules,
## it only looks at how the figure moves and what it is doing. That comes from phase-shift/pose.js.
##
## A hand is put where it belongs and the sleeve reaches for it, so a weapon always lies in the hand (see _hold).
## All places are seen from the figure: x to its left side, y up, z to the front, that is where it looks and shoots.
## An attack has three parts that follow from the time between two shots: get ready (draw), let go (hit) and swing out (out).
## The faster it attacks the smaller its moves get (calm), so that they still look like moves and not like a flicker.

const STEP := 15.0 ## how fast the legs go at full speed
const IDLE := {"on": false, "draw": 0.0, "since": 9.0, "gap": 1.0, "shots": 0, "big": 0, "act": "", "cast": 9.0, "long": 0.5, "hold": "", "slam": 9.0}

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
var act := "" ## what it does without the rules, like a greeting
var since := 99.0 ## seconds since then
var hurt := 0.0
var seen_hurts := -1
var lift := 0.0
var spin := 0.0
var surf := 0.0 ## 1: it stands on a disc that flies, see locker.gd
var yaw := 0.0
var how := IDLE ## what the rules say about it, see pose.js
var ready := 0.0 ## 0 relaxed, 1 stands as if it attacks, softly from one to the other
var hips := 0.0 ## how far the legs are turned away from where it looks
var back := false ## it walks backwards
var large := 1.0 ## how large the weapons are. In the fight everything is small, so they are larger there.
var was := {} ## where everything was a moment ago
var step := 0.0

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

## speed: in shares of the normal speed, x and z of the world · yaw: where it looks, in the angle of Godot · now: from pose.js
func move(dt: float, speed: Vector2, look: float, turned := 0.0, now := IDLE) -> void:
	time += dt
	since += dt
	yaw = look
	how = now
	step = dt
	hurt = maxf(0, hurt - dt * 5)
	ready = lerpf(ready, 1.0 if how.on else 0.0, 1 - exp(-dt * (38 if how.on and how.since < 0.2 else 16 if how.on else 11)))
	var fast := minf(1.6, speed.length()) * float(surf <= 0.0)
	run = lerpf(run, minf(1, fast), 1 - exp(-dt * 11))
	# the front of the figure is +z in its own space
	var own := Vector2(speed.x * cos(yaw) - speed.y * sin(yaw), speed.x * sin(yaw) + speed.y * cos(yaw))
	way = way.lerp(own.limit_length(1.3), 1 - exp(-dt * 10))
	# The legs walk where it goes while the rest of it looks somewhere else. Far behind it: it walks backwards.
	var to := atan2(way.x, way.y) if way.length() > 0.12 else 0.0
	if absf(to) > 1.95:
		back = true
	elif absf(to) < 1.35:
		back = false
	hips = lerp_angle(hips, wrapf(to + PI, -PI, PI) if back else to, 1 - exp(-dt * 16))
	beat += dt * STEP * (0.35 + 0.65 * fast) * (1 if fast > 0.03 else 0)
	turn = lerpf(turn, clampf(turned / maxf(dt, 0.004), -9, 9), 1 - exp(-dt * 9))
	# The cape is on a soft spring: it stays behind, swings over and comes to rest
	var want := Vector2(-way.x * 6 + turn * 0.7, -way.y * 8.5)
	pull += ((want - cloth) * 95 - pull * 11) * minf(dt, 0.033)
	cloth += pull * minf(dt, 0.033)
	_pose()

static func _soft(t: float) -> float:
	t = clampf(t, 0, 1)
	return t * t * (3 - 2 * t)

## A row of moments: [when, value], softly from one to the next
static func _along(t: float, row: Array) -> Variant:
	for i in range(1, row.size()):
		if t < row[i][0]:
			return lerp(row[i - 1][1], row[i][1], _soft((t - row[i - 1][0]) / (row[i][0] - row[i - 1][0])))
	return row[-1][1]

static func _tilt(x: float, y := 0.0, z := 0.0) -> Quaternion:
	return Quaternion.from_euler(Vector3(x, y, z))

## A weapon that points somewhere. edge: where its front looks
static func _point(to: Vector3, edge: Vector3) -> Quaternion:
	var y := to.normalized()
	var x := y.cross(edge).normalized()
	return Basis(x, y, x.cross(y)).get_rotation_quaternion()

func _home(part: String) -> Vector3:
	return parts[part].get_meta("home")

## Where a hand is when the arm only swings from the shoulder
func _swing(arm: String, tool: String, r: Vector3) -> Vector3:
	return _home(arm) + Basis.from_euler(r) * (_home(tool) - _home(arm))

## How the whole figure stands: L and R are its hands, l and r how it holds what is in them,
## twist: how far the upper body is turned, lean: forward and to the side, up: above the ground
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
	var p := {"twist": -s * 0.16 * run, "lean": Vector2(0.2 * run * forward, -way.x * 0.12 + s * 0.035 * run), "up": absf(c) * 2.4 * run, "tall": 1 + 0.014 * breath * rest + 0.03 * absf(c) * run, "nod": 0.0, "grab": 0.0}
	var head := Vector3(0.03 * sin(time * 1.1) * rest + 0.05 * absf(c) * run - 0.1, 0.12 * sin(time * 0.6) * rest, 0.03 * sin(time * 0.8) * rest)
	if floats:
		p.up = 2.2 + 1.3 * sin(time * 2.1)
		p.twist = 0.0
		p.lean = Vector2(0.3 * run * forward, -way.x * 0.24)
		left = Vector3(0.45 * run * forward + 0.08 * breath, 0, 0.16 + 0.05 * breath)
		right = Vector3(0.45 * run * forward + 0.08 * breath, 0, -0.16 - 0.05 * breath)
	elif id == "dancer": # both blades stay behind her
		left = Vector3(0.75 * run - s * 0.25 * run, 0, 0.12 + 0.3 * run)
		right = Vector3(0.75 * run + s * 0.25 * run, 0, -0.12 - 0.3 * run)
	elif id == "bulwark": # he keeps his shield in front of him
		left.x *= 0.35
		p.lean.y += s * 0.05 * run
	elif id == "hunter":
		left.x *= 0.5
	p.L = _swing("left", "toolL", left)
	p.R = _swing("right", "toolR", right)
	p.l = Quaternion.from_euler(left * 0.8) * _rest("toolL")
	p.r = Quaternion.from_euler(right * 0.8) * _rest("toolR")
	if id == "hunter": # the bow lies across, so that it does not drag on the ground
		p.l = _tilt(0.35 + left.x, 0, 0.12)
	# Over that lies the attack, and over that what it does right now
	spin = 0.0
	if ready > 0.004:
		_mix(p, _attack(), _soft(ready))
	var cast := _cast()
	if cast:
		_mix(p, cast, cast.k)
	if surf > 0.01: # arms out, deep in the knees, like on a board
		var sway := sin(time * 5.0) * 0.12
		_mix(p, {"L": _swing("left", "toolL", Vector3(-0.25, 0, 1.2 + sway)), "R": _swing("right", "toolR", Vector3(0.25, 0, -1.2 + sway)), "lean": Vector2(0.16, -way.x * 0.2)}, surf)
		p.tall -= 0.07 * surf
	p.lean.x -= hurt * 0.22
	head.x -= hurt * 0.3
	_settle(p)
	lift = p.up

	# The upper body turns around the middle, the head keeps looking to the front
	var body := Basis(Vector3.UP, p.twist)
	var calm := Basis(Vector3.UP, p.twist * 0.3) # the dial is so large that it only turns a little
	for part: String in ["body", "cape", "wingL", "wingR", "pet", "dial"]:
		if parts.has(part):
			var b := calm if part == "dial" else body
			parts[part].transform = Transform3D(b, b * _home(part))
	var ends := _hold(p, body)
	parts.head.transform = Transform3D(Basis.from_euler(head + Vector3(-p.lean.x * 0.45, p.twist * 0.1, -p.lean.y * 0.5 + p.nod)), body * _home("head"))
	for l: Array in [["legL", s, c], ["legR", -s, -c]]:
		if parts.has(l[0]):
			var leg: Node3D = parts[l[0]]
			var off_ground := clampf(lift / 9.0 - 0.35, 0, 1)
			var hip := Basis(Vector3.UP, hips * run)
			var swing := Vector3(-l[1] * 0.85 * run * (-1.0 if back else 1.0) + off_ground * 0.5, 0, (0.26 if l[0] == "legL" else -0.26) * surf)
			leg.transform = Transform3D(hip * Basis.from_euler(swing), hip * _home(l[0]) + Vector3(0, maxf(0, l[2]) * 2.6 * run, 0))
	if parts.has("string1"):
		_string(p, ends)
	if parts.has("spell"):
		_light(p, ends)
	if parts.has("orbit"):
		parts.orbit.rotation.y = time * 0.9 + (sin(clampf(how.cast / 0.8, 0, 1) * PI) * 1.2 if how.act != "d" else 0.0)
		parts.orbit.position.y = _home("orbit").y + sin(time * 1.6)
	if parts.has("dial"): # with every attack it goes on by one hour
		var tick: float = how.shots + _soft(how.since / 0.12) - 1.0 if how.since < 0.12 else float(how.shots)
		parts.dial.basis = calm * Basis(Vector3.BACK, time * 0.35 + tick * TAU / 12 + (_soft(how.cast / 0.7) * TAU * 0.5 if how.act in ["q", "r"] and how.cast < 0.7 else 0.0))
	if parts.has("pet"):
		parts.pet.position.y += absf(sin(time * 2.4)) * 1.4 + absf(s) * 1.6 * run
	if parts.has("wingL"):
		var wide := 0.12 * run + 0.06 * breath + 0.7 * sin(clampf(how.cast / 0.45, 0, 1) * PI) + 0.09 * sin(time * 38) * run
		parts.wingL.basis = body * Basis(Vector3.BACK, wide)
		parts.wingR.basis = body * Basis(Vector3.BACK, -wide)
	if parts.has("feelers"):
		parts.feelers.rotation = Vector3(-cloth.y * 0.03 - 0.05 * c * run, 0, -cloth.x * 0.03 + 0.05 * sin(time * 2.3))
	var wave := 0.35 + 0.95 * run
	var hangs := cloth.rotated(p.twist) # the cape turns with the body, but it still stays behind
	_flow("cape", hangs, wave, time * (3 + 6 * run))
	_flow("body", hangs * (0.55 if floats else 0.3), wave * (0.9 if floats else 0.55), time * (2.6 + 6 * run))
	_flow("tail", cloth * (1.1 if id == "dancer" else 0.4), 0.8 * wave, time * (3 + 5 * run))
	_flow("tail2", cloth * 0.9, 0.8 * wave, time * (3 + 5 * run) + 1.4)
	node.set_meta("lean", p.lean)
	node.set_meta("tall", p.tall)

func _rest(tool: String) -> Quaternion:
	if not parts[tool].has_meta("rest"):
		parts[tool].set_meta("rest", parts[tool].basis.get_rotation_quaternion())
	return parts[tool].get_meta("rest")

## Goes from one way to stand to another. What the second one does not say stays as it is.
static func _mix(p: Dictionary, q: Dictionary, k: float) -> void:
	for key: String in q:
		if p.has(key):
			p[key] = p[key].slerp(q[key], k) if p[key] is Quaternion else lerp(p[key], q[key], k)

## Nothing jumps: when a shot comes sooner than it looked, everything still gets there within two or three pictures
func _settle(p: Dictionary) -> void:
	if was:
		var k := 1 - exp(-step * 50)
		for key: String in ["L", "R", "l", "r", "twist", "lean", "up", "tall", "nod"]:
			p[key] = was[key].slerp(p[key], k) if p[key] is Quaternion else lerp(was[key], p[key], k)
	was = p

## The outermost corners of a weapon, so that it is quick to see how low it hangs
static func _corners(mesh: Mesh) -> PackedVector3Array:
	if not mesh.has_meta("corners"):
		var all: PackedVector3Array = mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]
		var out := PackedVector3Array()
		for x in [-1, 0, 1]:
			for y in [-1, 0, 1]:
				for z in [-1, 0, 1]:
					var to := Vector3(x, y, z)
					var best := all[0]
					for p in all:
						if p.dot(to) > best.dot(to):
							best = p
					if not best in out:
						out.append(best)
		mesh.set_meta("corners", out)
	return mesh.get_meta("corners")

const SLICE := 1.5 ## so high is one ring of a shape
const SIDES := 24

## How far a part of the body reaches to each side, ring by ring from the bottom to the top
static func _shape(mesh: Mesh) -> Dictionary:
	if not mesh.has_meta("shape"):
		var box := mesh.get_aabb()
		var rings := ceili(box.size.y / SLICE) + 1
		var far := PackedFloat32Array()
		far.resize(rings * SIDES)
		for p: Vector3 in mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]:
			var i := roundi((p.y - box.position.y) / SLICE) * SIDES + posmod(roundi(atan2(p.x, p.z) / TAU * SIDES), SIDES)
			far[i] = maxf(far[i], Vector2(p.x, p.z).length())
		for i in far.size(): # where no corner was
			if not far[i]:
				var a := i % SIDES
				far[i] = maxf(far[i - a + (a + 1) % SIDES], far[i - a + (a + SIDES - 1) % SIDES])
		mesh.set_meta("shape", {"far": far, "rings": rings, "low": box.position.y})
	return mesh.get_meta("shape")

## How much a place has to go to the outside so that it is not in a shape any more
static func _inside(shape: Dictionary, at: Vector3) -> float:
	var high: float = (at.y - shape.low) / SLICE
	if high <= 0 or high >= shape.rings - 1:
		return 0.0
	var around := fposmod(atan2(at.x, at.z) / TAU * SIDES, SIDES)
	var r := int(high) * SIDES
	var a := int(around) % SIDES
	var b := (a + 1) % SIDES
	var k := around - int(around)
	var far: PackedFloat32Array = shape.far
	return lerpf(lerpf(far[r + a], far[r + b], k), lerpf(far[r + SIDES + a], far[r + SIDES + b], k), high - int(high)) - Vector2(at.x, at.z).length()

## Places all over a weapon, without the hand
static func _skin(mesh: Mesh) -> PackedVector3Array:
	if not mesh.has_meta("skin"):
		var out := PackedVector3Array()
		var seen := {}
		for p: Vector3 in mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]:
			var cell := (p / 3.4).round()
			if p.length() > 4.2 and not seen.has(cell):
				seen[cell] = true
				out.append(p)
		mesh.set_meta("skin", out)
	return mesh.get_meta("skin")

## The way a weapon has to go so that it is neither in the head nor in the body
func _free(tool: String, grip: Basis, end: Vector3, body: Basis) -> Vector3:
	var push := Vector3.ZERO
	var most := 0.0
	for part: Array in [["head", Basis(Vector3.UP, was.twist * 0.1)], ["body", Basis(Vector3.UP, was.twist)]]:
		var shape := _shape(parts[part[0]].mesh)
		var to: Basis = part[1].inverse()
		var from: Vector3 = to * (end - body * _home(part[0]))
		var turned := to * grip
		for p in _skin(parts[tool].mesh):
			var at := from + turned * p
			var deep := _inside(shape, at) + 0.8
			if deep > most:
				most = deep
				push = part[1] * Vector3(at.x, 0, at.z).normalized() * deep
	return push

## Puts the hands with their weapons in place and lets the sleeves reach for them. Answers where the hands really are.
func _hold(p: Dictionary, body: Basis) -> Array:
	var ends := []
	for a: Array in [["left", "toolL", p.L, p.l, "padL"], ["right", "toolR", p.R, p.r, "padR"]]:
		var from: Vector3 = body * _home(a[0])
		var rest: Vector3 = _home(a[1]) - _home(a[0])
		var line := rest.normalized()
		var grip := Basis(a[3]).scaled(Vector3.ONE * large)
		var low := 1e9 # how far the weapon hangs down below the hand
		for corner in _corners(parts[a[1]].mesh):
			low = minf(low, (grip * corner).y)
		var to: Vector3 = a[2] - from
		var far := 1.0
		var end := from
		for go in 4: # no weapon ever goes into the ground, the head or the body: the hand gives way as far as it has to
			far = clampf(to.length() / rest.length(), 0.7, 1.9) # clay can be stretched, but not without end
			end = from + to.normalized() * rest.length() * far
			var away := _free(a[1], grip, end, body) if go < 3 else Vector3.ZERO
			away.y += maxf(0, 2.2 - (end.y + low + p.up))
			if away == Vector3.ZERO:
				break
			to = end + away - from
		var along := Basis(Vector3(1 + (far - 1) * line.x * line.x, (far - 1) * line.x * line.y, (far - 1) * line.x * line.z), Vector3((far - 1) * line.x * line.y, 1 + (far - 1) * line.y * line.y, (far - 1) * line.y * line.z), Vector3((far - 1) * line.x * line.z, (far - 1) * line.y * line.z, 1 + (far - 1) * line.z * line.z))
		var turned := Quaternion(line, to.normalized())
		parts[a[0]].transform = Transform3D(Basis(turned) * along, from)
		parts[a[1]].transform = Transform3D(grip, end)
		ends.append(end)
		if parts.has(a[4]): # the plate on the shoulder only follows a little
			parts[a[4]].transform = Transform3D(body * Basis(Quaternion.IDENTITY.slerp(turned, 0.25)), from)
	return ends

func _flow(part: String, far: Vector2, wave: float, at: float) -> void:
	if parts.has(part):
		parts[part].set_instance_shader_parameter("flow", Vector4(far.x, minf(far.y, 3.0) if part == "cape" else far.y, wave, at))

## The string goes from both ends of the bow to the hand that draws it, and swings when it is let go. The arrow lies on it.
func _string(p: Dictionary, ends: Array) -> void:
	var bow: Transform3D = parts.toolL.transform
	var hand := bow.affine_inverse() * (ends[1] as Vector3)
	var free := Vector3(0, 0, -3.5 + 1.6 * sin(how.since * 95) * exp(-how.since * 16))
	var nock := hand + Vector3(0, 0, 1.6) if p.grab > 0.5 and hand.z < -3.5 else free
	var bend := clampf((-3.5 - nock.z) / 14, 0, 1) # the harder it is drawn the more the bow bends
	parts.toolL.transform = bow.scaled_local(Vector3(1, 1 - 0.1 * bend, 1 + 0.22 * bend))
	for i in [1, 2]:
		var part: Node3D = parts["string%d" % i]
		var tip := _home("string%d" % i)
		var y := (tip - nock) / 12.3 * (1 if i == 1 else -1)
		var x := y.cross(Vector3.BACK).normalized()
		part.transform = Transform3D(Basis(x, y, x.cross(y.normalized())), tip)
	# The next arrow comes when the hand is back at the string
	var size := _soft((p.grab - 0.5) * 2) if ready > 0.5 else 0.0
	parts.arrow.visible = size > 0.02
	if parts.arrow.visible:
		var from := bow * nock
		var aim := Basis.looking_at((ends[0] as Vector3) + Vector3(0, 1.2, 0) - from, Vector3.UP, true)
		parts.arrow.transform = Transform3D(aim.scaled_local(Vector3(size, size, 0.5 + 0.5 * size) * large), from)

## The light in the hand of the weaver grows until she throws it
func _light(p: Dictionary, ends: Array) -> void:
	var size: float = 1.2 * large * p.grab * ready
	if how.act in ["q", "r"] and how.cast < how.long * 0.5:
		size = maxf(size, 1.6 * large * _soft(how.cast / 0.05) * (1 - _soft((how.cast / how.long - 0.16) / 0.2)))
	parts.spell.visible = size > 0.03
	if parts.spell.visible:
		var hand: Vector3 = ends[1 if int(how.shots) % 2 == 0 else 0] if how.cast > how.long * 0.5 else (ends[0] + ends[1]) * 0.5
		parts.spell.transform = Transform3D(Basis(Vector3.UP, time * 5) * Basis(Vector3.RIGHT, 0.5 + time * 3) * Basis.from_scale(Vector3.ONE * size), hand + Vector3(0, 1.5, 4.4))

## Ready, let go, swing out. Everything here is a share of the time between two shots.
func _attack() -> Dictionary:
	var gap: float = how.gap
	var calm := _soft((0.34 - gap) / 0.2) # 1: more than six attacks a second
	var amp := 1 - 0.45 * calm
	var draw: float = _soft(how.draw) * amp
	var stroke := minf(0.08, gap * 0.4)
	var hit := clampf(how.since / stroke, 0, 1) # how far the stroke has come
	var out := 1 - _soft((how.since - stroke * 0.7) / minf(0.3, gap * 0.5)) # 1: it has just let go
	out *= (1 - _soft(how.draw * 2.5)) * amp
	var sway := sin(time * 2.0) * 0.4
	var side := 1.0 if int(how.shots) % 2 == 0 else -1.0 # the hand that attacks next, for those who use both
	match id:
		"hunter":
			return _shoot(draw, out, sway)
		"bulwark":
			if how.hold == "oath": # everything bounces off his shield
				var shake := sin(time * 31) * 0.25
				return {"L": Vector3(2.5, 15.5 + shake, 13), "R": Vector3(-13, 14, -2), "l": _tilt(-0.12, 0, 0), "r": _tilt(-0.5, 0, 0.5), "twist": 0.25, "lean": Vector2(0.16, 0), "tall": 0.93}
			# over the shoulder, then down in front of him
			var ready_r := Vector3(-12.5, 16.5, 5)
			var up := Vector3(-13, 26, -3)
			var down := Vector3(-6.5, 15, 13.5)
			var p := {"L": Vector3(8, 13.6, 8), "R": ready_r.lerp(up, draw), "l": _tilt(0, 0.12, 0), "r": _tilt(0.1).slerp(_tilt(-0.85, 0, -0.15), draw), "twist": 0.1 - 0.42 * draw, "lean": Vector2(0.03 - 0.12 * draw, 0), "tall": 1 + 0.03 * draw}
			if out > 0:
				var swing := _tilt(lerpf(-0.6, 1.55, hit), 0.25 * hit, 0)
				_mix(p, {"R": up.lerp(Vector3(-10, 25, 9), hit * 2) if hit < 0.5 else Vector3(-10, 25, 9).lerp(down, hit * 2 - 1), "r": swing, "twist": 0.42 * hit, "lean": Vector2(0.24 * hit, 0), "tall": 1 - 0.05 * hit}, out)
			return p
		"weaver": # one hand after the other: it gathers the light and pushes it away
			var near := Vector3(-10.5, 20, 5)
			var far := Vector3(-3.5, 18.5, 16.5)
			var other := Vector3(-9, 14.5 + sway, 10)
			var one := other.lerp(near, draw)
			var two := other.lerp(far, out * (0.5 + 0.5 * hit))
			var flip := Vector3(side, 1, 1)
			return {"R" if side > 0 else "L": one * flip, "L" if side > 0 else "R": two * Vector3(-side, 1, 1), "twist": side * (0.3 * out * hit - 0.32 * draw), "lean": Vector2(0.13 * out * hit - 0.1 * draw, 0), "grab": _soft(how.draw)}
		"dancer": # one blade after the other
			if how.hold == "cuts":
				out = maxf(out, 0.75)
			var guard := Vector3(-9.5, 15, 7)
			var wait := _point(Vector3(-0.55, 0.35, 1), Vector3(-0.6, 0, -0.4))
			var one := {"at": guard.lerp(Vector3(-13, 22, -1), draw), "blade": wait.slerp(_point(Vector3(-0.8, 0.9, -0.5), Vector3(-0.4, -0.2, 0.9)), draw)}
			# the stroke: from the side around the front to the other side
			var a := lerpf(-1.9, 1.25, hit)
			var ahead := Vector3(sin(a), 0.32 - 0.5 * hit, cos(a))
			var two := {"at": guard.lerp(Vector3(-1.5 + 6.5 * sin(a), 18.5 - 3.5 * hit, 7 + 7 * maxf(0, cos(a * 0.7))), out), "blade": wait.slerp(_point(ahead, Vector3(cos(a), 0, -sin(a))), out)}
			var right: Dictionary = one if side > 0 else two
			var left: Dictionary = two if side > 0 else one
			return {"R": right.at, "L": left.at * Vector3(-1, 1, 1), "r": right.blade, "l": _flipped(left.blade), "twist": side * (0.5 * out * (hit * 2 - 1) * -1 - 0.35 * draw), "lean": Vector2(0.1 + 0.08 * out * hit, 0)}
		"swarm": # the staff goes back and tips forward, the other hand shows them where to fly
			var p := {"L": Vector3(9.5, 14.5, 7).lerp(Vector3(11, 19.5, 0), draw), "l": _tilt(0.05).slerp(_tilt(-0.5, 0, -0.1), draw), "R": Vector3(-9, 13, 7).lerp(Vector3(-7.5, 17, 11), draw), "twist": 0.1 + 0.3 * draw, "lean": Vector2(-0.07 * draw, 0)}
			if out > 0:
				_mix(p, {"L": Vector3(4.5, 17.5, 14), "l": _tilt(0.2 + 0.7 * hit), "R": Vector3(-12, 13, 3), "twist": -0.32 * hit, "lean": Vector2(0.16 * hit, 0)}, out)
			return p
		_: # the hand of the clock: up like at twelve, then it points at the enemy
			var p := {"R": Vector3(-10, 15.5, 7).lerp(Vector3(-12, 21, 1), draw), "r": _tilt(0.15).slerp(_tilt(-0.6, 0, 0.1), draw), "L": Vector3(9, 13.5, 7).lerp(Vector3(7.5, 17.5, 10.5), draw), "twist": -0.1 - 0.28 * draw, "lean": Vector2(-0.06 * draw, 0)}
			if out > 0:
				_mix(p, {"R": Vector3(-5.5, 17, 14), "r": _tilt(lerpf(0.0, 1.5, hit), 0, 0), "L": Vector3(12, 13, 1), "twist": 0.34 * hit, "lean": Vector2(0.14 * hit, 0)}, out)
			return p

static func _flipped(q: Quaternion) -> Quaternion:
	return Quaternion(q.x, -q.y, -q.z, q.w)

## The bow: sideways to the enemy, one hand holds it out, the other one draws the string beside the chest
func _shoot(draw: float, out: float, sway: float) -> Dictionary:
	var big: float = how.big
	var away := maxf(0, -cos(yaw)) # he turns his back to you: then he holds it further out, or his head would hide it
	var line := Vector3(-10 - 4.5 * away, 16.6 + 4.0 * away + sway * 0.3, 0) # the arrow lies on this line
	var hand := 12.2 + 4.0 * draw + 2.2 * out
	var nock := lerpf(hand - 3.6 * large, 0.6, draw)
	# Seen from above a bow that stands upright is only a line, so he tips it over, away from you or to the side
	var over := -0.5 * sin(yaw) + 0.85 * cos(yaw) * cos(yaw)
	var p := {"L": line + Vector3(0, 0, hand), "l": _tilt(-0.3 * out * (1 + big), 0, over), "R": line + Vector3(0, 0, nock - 1.6), "r": Quaternion.IDENTITY, "twist": -0.5 - 0.72 * draw - 0.55 * out, "lean": Vector2(0.02 - 0.07 * out * (1 + 1.5 * big), 0.05), "nod": 0.09 * draw, "grab": 1.0}
	if out > 0.02: # the hand flies back and comes for the next arrow
		p.R = p.R.lerp(Vector3(-10.5, 18.5 + 2 * big, -8), _soft(out * 1.5))
		p.grab = 1 - _soft(out * 3)
	if how.since < 0.02:
		p.grab = 0.0
	return p

## What it does right now besides attacking. k: how much it counts against everything else
func _cast() -> Dictionary:
	if act == "hello" and since < 2.0: # a calm greeting: one arm goes up and waves, the feet stay where they are
		var t := since / 2.0
		var wave := Vector3(-0.35, 0, -2.25 + 0.2 * sin(since * 6.5))
		return {"k": _soft(since / 0.4) * (1 - _soft((t - 0.66) / 0.34)), "R": _swing("right", "toolR", wave), "r": _tilt(0.1, 0, -0.25 + 0.2 * sin(since * 6.5)), "L": _swing("left", "toolL", Vector3(0, 0, 0.22)), "twist": 0.0, "lean": Vector2(0.07 * sin(t * PI), 0.05)}
	# The landslide: before every quake he lifts the hammer, then it comes down. The payback ends with one of these.
	if id == "bulwark" and how.slam > -0.24 and how.slam < 0.3 and not (how.act == "q" and how.cast < 0.2):
		return _smash(how.slam, 0.24, 0.3, 9.0)
	var long: float = how.long
	if how.cast >= long:
		return {}
	var t: float = how.cast / long
	var k := minf(1, how.cast / 0.035) * (1 - _soft((t - 0.55) / 0.45))
	var leap := sin(t * PI)
	if how.act == "d": # stretched out in the direction, then back to its size
		return {"k": k, "L": _swing("left", "toolL", Vector3(0.9, 0, 0.4)), "R": _swing("right", "toolR", Vector3(0.9, 0, -0.4)), "lean": Vector2(0.35, 0), "tall": _along(t, [[0.0, 1.3], [0.45, 0.88], [1.0, 1.0]])}
	if how.act == "skill": # holds something up with the hand that is free
		var up := Vector3(-9.5, 25 + leap * 2, 8)
		if id in ["time", "dancer"]:
			return {"k": k, "L": up * Vector3(-1, 1, 1), "twist": -0.2, "lean": Vector2(-0.08, 0)}
		return {"k": k, "R": up, "r": _tilt(0.1), "twist": 0.2, "lean": Vector2(-0.08, 0)}
	var ult: bool = how.act == "r"
	match id:
		"hunter":
			if how.hold or how.big: # his ultimate abilities are shots, see _attack
				return {}
			var draw := 1 - _soft((how.cast - 0.04) / 0.03)
			var p := _shoot(draw, 1 - draw, 0.0)
			p.k = k
			p.lean = Vector2(-0.24 * (1 - draw), 0.05)
			p.up = sin(minf(1, t * 2.2) * PI) * 2.6
			return p
		"bulwark":
			if ult and how.hold == "fort":
				return {}
			var p := _smash(how.cast - minf(0.09, long * 0.25), 0.09, long * 0.8, 4.5)
			p.k = minf(p.k, k * 1.6)
			return p
		"weaver":
			if ult:
				return {"k": k, "L": Vector3(14, 25 + leap, 5), "R": Vector3(-14, 25 + leap, 5), "twist": 0.0, "lean": Vector2(-0.2, 0), "up": 2 + leap * 12}
			var push := _soft((how.cast - 0.03) / 0.06)
			return {"k": k, "L": Vector3(7, 26, 4).lerp(Vector3(4, 19, 16.5), push), "R": Vector3(-7, 26, 4).lerp(Vector3(-4, 19, 16.5), push), "twist": 0.0, "lean": Vector2(lerpf(-0.2, 0.22, push), 0)}
		"dancer":
			if ult:
				var up := _point(Vector3(-0.5, 1, 0.1), Vector3(-0.4, 0, 1))
				return {"k": k, "R": Vector3(-11, 25, 4), "L": Vector3(11, 25, 4), "r": up, "l": _flipped(up), "twist": 0.0, "lean": Vector2(-0.12, 0), "up": leap * 9}
			# through them: both blades stay behind her, then they open like scissors
			var open := _soft((t - 0.32) / 0.16)
			var trail := _point(Vector3(-0.5, 0.05, -1), Vector3(-1, 0, 0.4)).slerp(_point(Vector3(-1, 0.1, 0.35), Vector3(-0.3, 0, -1)), open)
			var at := Vector3(-10, 16, -3).lerp(Vector3(-13, 17, 6), open)
			return {"k": k, "R": at, "L": at * Vector3(-1, 1, 1), "r": trail, "l": _flipped(trail), "twist": 0.0, "lean": Vector2(lerpf(0.42, 0.05, open), 0), "up": leap * 2}
		"swarm":
			return {"k": k, "L": Vector3(8.5, 24 + leap, 8), "l": _tilt(0.15, 0, -0.1), "R": Vector3(-12, 20 if ult else 16, 8), "twist": 0.0, "lean": Vector2(-0.16, 0), "up": leap * (9 if ult else 2.5)}
		_:
			if ult:
				return {"k": k, "R": Vector3(-13.5, 27 + leap, 9), "r": _tilt(0.12, 0, 0.1), "L": Vector3(13, 19, 6), "twist": 0.0, "lean": Vector2(-0.16, 0), "up": leap * 10}
			var push := _soft((how.cast - 0.02) / 0.05)
			return {"k": k, "R": Vector3(-6, lerpf(22, 18, push), lerpf(5, 16, push)), "r": _tilt(lerpf(0.0, 1.5, push)), "L": Vector3(12, 16, 1), "twist": 0.35 * push, "lean": Vector2(lerpf(-0.1, 0.18, push), 0)}
	return {}

## Hammer and shield go up together and hit the ground. at: seconds until (below 0) or since the ground shakes
func _smash(at: float, before: float, after: float, high: float) -> Dictionary:
	var up := _soft(1 + at / before)
	var down := _soft(at / 0.05 + 1) if at > -0.05 else 0.0
	return {"k": _soft((1 + at / before) * 3) * (1 - _soft((at / after - 0.4) / 0.6)),
		"R": Vector3(-11, 27, -2).lerp(Vector3(-7, 15, 13), down), "r": _tilt(-0.8).slerp(_tilt(1.9), down),
		"L": Vector3(10, 18, 8).lerp(Vector3(8, 12.5, 8.5), down), "l": _tilt(-0.35 * (1 - down)),
		"twist": 0.15 * down, "lean": Vector2(lerpf(-0.2, 0.34, down), 0), "up": sin(up * (1 - down) * PI * 0.5) * high, "tall": 1.05 - 0.19 * down * (1 - _soft(at / 0.22))}

## Where it touches the ground: a soft spot below the body and a dark one below each foot that stands, see contact.gd
func touches(size: float, y := 0.0) -> Array:
	var up := node.position.y - y
	var out := [Contact.spot("hero:" + id, node.position, maxf(0, up), node.basis.get_euler().y, size)]
	if not parts.has("legL"):
		return out
	for i in [2, 3]: # its robe is wider than its feet
		out[0][i] = maxf(out[0][i] * 1.3, 14.5 * size)
	out[0][5] *= 0.6
	for leg: String in ["legL", "legR"]:
		var box: AABB = parts[leg].mesh.get_aabb()
		var at: Transform3D = node.transform * parts[leg].transform
		var sole: Vector3 = at * Vector3(box.get_center().x, box.position.y, box.get_center().z)
		var near := 1 - smoothstep(0.02, 0.22, sole.y - y)
		if near > 0.01:
			out.append([Vector3(sole.x, y + 0.013, sole.z), node.basis.get_euler().y, box.size.x * size * 0.85 + 0.03, box.size.z * size * 0.8 + 0.03, 0.85 * near, 1.0])
	return out

## Puts the figure where it stands. size: how large one of its points is
func stand(at: Vector3, look: float, size: float, tip := -0.2) -> void:
	var lean: Vector2 = node.get_meta("lean")
	# Who runs towards you bends down less, otherwise you would only see hats.
	# And the time walker always, or the dial behind her hides everything from the back.
	lean.x -= maxf(0, lean.x) * (0.7 if id == "time" else 0.7 * maxf(0, cos(look)))
	var tall: float = node.get_meta("tall")
	node.position = at + Vector3(0, lift * size, 0)
	node.basis = Basis(Vector3.RIGHT, tip) * Basis(Vector3.UP, look + spin) * Basis(Vector3.RIGHT, lean.x) * Basis(Vector3.BACK, lean.y)
	node.scale = Vector3(size * (2 - tall) if tall < 1 else size / sqrt(tall), size * tall, size * (2 - tall) if tall < 1 else size / sqrt(tall))
