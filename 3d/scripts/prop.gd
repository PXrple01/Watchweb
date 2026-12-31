class_name Prop
extends SubViewportContainer
## Something of clay that belongs to a page: the name of the game, your rank, the tape of the pause.
## It has a small stage of its own and is only drawn again while something on it moves.

const WIDE := {"title": 700.0, "medal": 118.0, "tape": 312.0, "ring": 100.0} ## how much of it fits into its place, in its own points

var kind := ""
var stage := SubViewport.new()
var eye := Camera3D.new()
var holder := Node3D.new()
var key := ""
var time := 0.0
var spin := 0.0 ## the reels still turn a little when time stops
var reels: Array[Node3D] = []

func _init(what: String) -> void:
	kind = what
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	stretch = true
	stage.transparent_bg = true
	stage.own_world_3d = true
	stage.msaa_3d = Viewport.MSAA_4X
	stage.gui_disable_input = true
	add_child(stage)
	Portraits.light(stage, 1.5 if what == "title" else 1.15)
	eye.fov = 14
	eye.near = 10
	eye.far = 4000
	eye.keep_aspect = Camera3D.KEEP_WIDTH
	stage.add_child(eye)
	stage.add_child(holder)

## room: how much larger than its place it is, so that nothing is cut off · with: what it shows
func fill(room: Vector2, with: Array) -> void:
	var wide: float = WIDE[kind] * room.x
	eye.position = Vector3(0, 0, wide / 2 / tan(deg_to_rad(eye.fov) / 2))
	if str(with) == key:
		return
	key = str(with)
	for o in holder.get_children():
		holder.remove_child(o)
		o.queue_free()
	reels.clear()
	match kind:
		"title":
			var o := Bodies.make("title", "menus", 0)
			_line(o, 5.4)
			o.rotation.x = -0.16
			holder.add_child(o)
			# Every letter keeps its black line outside of the others as well
			var i := 0
			for part: MeshInstance3D in o.get_meta("parts").values():
				part.material_override = Bodies.calm(3 + i % 9, 6.0)
				i += 1
		"medal":
			_medal(with)
		"tape":
			_tape(with[0])
		"ring":
			var roll := MeshInstance3D.new()
			roll.mesh = coil(42, 1.7, deg_to_rad(212), deg_to_rad(-32), Color(with[0] as String).lerp(Color("#3d3578"), 0.45))
			roll.material_override = Bodies.paint(4)
			roll.set_instance_shader_parameter("rim", 1.3)
			holder.add_child(roll)
	stage.render_target_update_mode = SubViewport.UPDATE_ONCE

static func _line(o: Node3D, thick: float) -> void:
	for part: MeshInstance3D in o.get_meta("parts").values():
		part.set_instance_shader_parameter("rim", thick)

## with: [rank, how far to the next one, the next one, colour]
func _medal(with: Array) -> void:
	var o := Bodies.make("rank:" + with[0], "menus", 1)
	_line(o, 2.6)
	o.scale = Vector3.ONE * (1.04 if with[0] == "Iron" or with[0] == "Bronze" else 0.86)
	holder.add_child(o)
	# A roll of clay around it, and what you have reached already lies on top
	var from := deg_to_rad(225.0)
	var long := deg_to_rad(270.0)
	var part: float = clampf(with[1], 0, 1)
	for a: Array in [[1.0, 2.5, Color("#5a50a8"), 0.0, 4]] + ([[part, 3.3, _bright(with[3]), 1.6, 5]] if part > 0.004 else []):
		var roll := MeshInstance3D.new()
		roll.mesh = coil(46, a[1], from, from - long * a[0], a[2])
		roll.material_override = Bodies.paint(a[4])
		roll.set_instance_shader_parameter("rim", 2.3)
		roll.position.z = a[3]
		holder.add_child(roll)
	if with[2]:
		var next := Bodies.make("rank:" + with[2], "menus", 6)
		_line(next, 2.2)
		next.position = Vector3(cos(from - long) * 46 + 1, sin(from - long) * 46 - 2, 7)
		next.scale = Vector3.ONE * 0.27
		holder.add_child(next)

static func _bright(c: String) -> Color:
	var out := Color(c)
	return out.lightened(clampf(0.85 - out.v, 0, 0.5))

## part: how much of the run is over
func _tape(part: float) -> void:
	var o := Bodies.make("tape", "menus", 1)
	_line(o, 4.6)
	for p: MeshInstance3D in o.get_meta("parts").values():
		p.material_override = Bodies.calm(1, 6.0)
	holder.add_child(o)
	var both := Bodies.make("tape:reel", "menus", 0)
	var parts: Dictionary = both.get_meta("parts")
	for side in 2:
		var much := 1 - part if side == 0 else part
		var r := sqrt(15.0 * 15 + (31.0 * 31 - 15 * 15) * much)
		var x := -98.0 if side == 0 else 98.0
		var reel := MeshInstance3D.new()
		reel.mesh = parts.reel.mesh
		reel.scale = Vector3(r / 30, r / 30, 1)
		var hub := MeshInstance3D.new()
		hub.mesh = parts.hub.mesh
		for p: Array in [[reel, 13.0, 4 + side], [hub, 20.0, 6 + side]]:
			var one: MeshInstance3D = p[0]
			one.material_override = Bodies.paint(p[2])
			one.set_instance_shader_parameter("rim", 3.2)
			one.position = Vector3(x, 0, p[1])
			holder.add_child(one)
			reels.append(one)
	both.free()
	spin = 0.0 if Store.calm() else 1.0

func _process(dt: float) -> void:
	time += dt
	if kind == "medal" and not Store.calm():
		# It turns to the light and back, very slowly
		holder.rotation = Vector3(sin(time * 0.5) * 0.05, sin(time * 0.62) * 0.2, 0)
		stage.render_target_update_mode = SubViewport.UPDATE_ONCE
	elif spin > 0:
		spin = maxf(0, spin - dt / 1.9)
		for o in reels:
			o.rotation.z = -pow(spin, 3.0) * 11.0
		stage.render_target_update_mode = SubViewport.UPDATE_ONCE

## A roll of clay that is bent into a part of a circle. from, to: angles · r: how thick it is
static func coil(big: float, r: float, from: float, to: float, c: Color) -> ArrayMesh:
	var rows := []
	rows.resize(Mesh.ARRAY_MAX)
	var at := PackedVector3Array()
	var way := PackedVector3Array()
	var tone := PackedColorArray()
	var more := PackedVector2Array()
	var index := PackedInt32Array()
	var round_it := 14
	var paint := Color(c, 0.0) # a says how much it glows
	var steps := maxi(2, roundi(absf(to - from) * 14))
	var list: Array = []
	for i in range(5, 0, -1): # a round end
		list.append([from, sqrt(1 - pow(i / 5.0, 2)), -i / 5.0])
	for i in steps + 1:
		list.append([lerpf(from, to, i / float(steps)), 1.0, 0.0])
	for i in range(1, 6):
		list.append([to, sqrt(1 - pow(i / 5.0, 2)), i / 5.0])
	var turn := signf(to - from)
	for k in list.size():
		var a: float = list[k][0]
		var out_of := Vector3(cos(a), sin(a), 0)
		var along := Vector3(-sin(a), cos(a), 0) * turn
		var thick: float = r * list[k][1] * (1 + 0.05 * sin(a * 7.0) + 0.035 * sin(a * 17.0 + 1.0))
		for i in round_it:
			var b := TAU * i / round_it
			var n := out_of * cos(b) + Vector3(0, 0, 1) * sin(b)
			at.append(out_of * big + n * thick + along * list[k][2] * r)
			way.append((n * maxf(0.02, list[k][1]) + along * list[k][2]).normalized())
			tone.append(paint)
			more.append(Vector2(0.35, 1.0))
			if k:
				var p := (k - 1) * round_it + i
				var q := (k - 1) * round_it + (i + 1) % round_it
				index.append_array([p, p + round_it, q, q, p + round_it, q + round_it] if turn < 0 else [p, q, p + round_it, q, q + round_it, p + round_it])
	rows[Mesh.ARRAY_VERTEX] = at
	rows[Mesh.ARRAY_NORMAL] = way
	rows[Mesh.ARRAY_COLOR] = tone
	rows[Mesh.ARRAY_TEX_UV] = more
	rows[Mesh.ARRAY_INDEX] = index
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, rows)
	return mesh
