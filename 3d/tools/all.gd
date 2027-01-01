extends Node
## The big test in Godot: plays every item, combo, upgrade, ultimate ability, enemy, boss, wave, room and place once.
## node make/check.mjs write /folder/test.js
## godot --fixed-fps 60 res://tools/all.tscn -- rules=/folder/test.js out=/folder part=0 parts=3 [group=items] [only=id,id] [pictures=1] [film=the last picture] [from=the first picture] [near=how wide around your figure]
## moments=file.json: only these pictures of a film, {id: [[number, x, z, name], ...]}, with x and z in the world as the middle, null: your figure
## sink=1: says how deep everything goes into the ground at most, and where that was
const HERE := 0.5 ## the picture is taken after this share of the time

var main: Node
var args := {}
var cases: Array = []
var left: Array = []
var out: FileAccess
var known := {} ## every model there is
var busy := false
var moments := {}
var deepest := {} ## kind: [how deep, how deep in front where you see it, in which case]
var hulls := {} ## mesh: its outermost corners

func _ready() -> void:
	for a in OS.get_cmdline_user_args():
		var at := a.find("=")
		args[a.left(at)] = a.substr(at + 1)
	Rules.file = args.rules
	main = load("res://main.tscn").instantiate()
	add_child(main)
	main.set_process(false)
	main.set_process_input(false)
	main.pages.visible = false
	main.field.visible = true
	main.marks.visible = true
	cases = Rules.ask("cases")
	var only: PackedStringArray = args.get("only", "").split(",", false)
	var parts := int(args.get("parts", "1"))
	for n in cases.size():
		var c: Dictionary = cases[n]
		if (not args.has("group") or c.group == args.group) and (only.is_empty() or c.id in only) and n % parts == int(args.get("part", "0")):
			left.append(n)
	if args.has("moments"):
		moments = JSON.parse_string(FileAccess.get_file_as_string(args.moments))
		left = left.filter(func(n: int) -> bool: return moments.has(cases[n].id))
		args.film = "9999"
	out = FileAccess.open("%s/all%s.txt" % [args.out, args.get("part", "0")], FileAccess.WRITE)
	RenderingServer.render_loop_enabled = false

func _process(_dt: float) -> void:
	if busy:
		return
	if left.is_empty():
		for k: String in deepest:
			print("sink %-22s %.3f front %.3f %s" % ([k] + deepest[k]))
		get_tree().quit()
		return
	busy = true
	var n: int = left.pop_front()
	print("case ", cases[n].group, " ", cases[n].id)
	Rules.ask("begin", {"n": n})
	var steps := 0
	var shown := false
	var all: float = cases[n].seconds * 60
	while true:
		var stride := 2 if args.has("film") else 12 # a film: one picture after the other, 30 for every second
		var s: Variant = Rules.ask("go", {"steps": stride})
		if not s is Dictionary:
			break
		steps += stride
		if s.has("foes"):
			_show(s, stride / 60.0)
			if args.has("sink"):
				for id: String in main.field.foes:
					_sink("foe:" + str(main.field.foes[id].get_meta("id", "")), main.field.foes[id], str(cases[n].id))
				for id: String in main.field.loose:
					for o: Node3D in main.field.loose[id]:
						_sink("loose:" + id, o, str(cases[n].id))
				_sink("you", main.field.actor.node, str(cases[n].id))
			if moments:
				await _moments(cases[n].id, steps / stride)
			elif args.has("film") and steps / stride <= int(args.film) and steps / stride >= int(args.get("from", "0")):
				RenderingServer.render_loop_enabled = true
				await RenderingServer.frame_post_draw
				var image := get_viewport().get_texture().get_image()
				if args.has("near"):
					var part := Vector2i(int(args.near), int(args.near))
					var spot := Vector2i(main.rig.unproject_position(Vector3(s.me.x, 0.6, s.me.z)) * main.scale_now)
					image = image.get_region(Rect2i((spot - part / 2).clamp(Vector2i.ZERO, image.get_size() - part), part))
				image.save_jpg("%s/%s.%03d.jpg" % [args.out, cases[n].id, steps / stride], 0.92)
				RenderingServer.render_loop_enabled = false
			if not shown and steps >= all * HERE:
				shown = true
				if args.has("pictures"):
					RenderingServer.render_loop_enabled = true
					await RenderingServer.frame_post_draw
					var image := get_viewport().get_texture().get_image()
					RenderingServer.render_loop_enabled = false
					var foe: Variant = s.foes[0] if s.foes else null
					var spot := main.rig.unproject_position(Vector3(s.me.x + (foe.x if foe else s.me.x), 0.8, s.me.z + (foe.z if foe else s.me.z)) * Vector3(0.5, 1, 0.5)) * main.scale_now as Vector2
					var part := Vector2i(image.get_size().x / 2, image.get_size().y / 2)
					image = image.get_region(Rect2i((Vector2i(spot) - part / 2).clamp(Vector2i.ZERO, image.get_size() - part), part))
					image.save_jpg("%s/%s.%s.jpg" % [args.out, cases[n].group, str(cases[n].id).replace(":", "_")], 0.86)
		if s.done or moments and moments[cases[n].id].all(func(m: Array) -> bool: return m[0] <= steps / stride) or args.has("film") and steps / stride >= int(args.film):
			break
	var r: Variant = Rules.ask("end")
	if r is Dictionary:
		out.store_line(JSON.stringify(r))
		out.flush()
	busy = false

## How far one thing goes below the ground
func _sink(kind: String, node: Node3D, where: String) -> void:
	if not node or not node.visible:
		return
	var low := 0.0
	var front := 0.0
	for o: MeshInstance3D in node.find_children("*", "MeshInstance3D", true, false):
		if not o.is_visible_in_tree() or not o.mesh:
			continue
		var at := o.global_transform
		for p: Vector3 in _hull(o.mesh):
			var q := at * p
			low = minf(low, q.y)
			if q.z > node.global_position.z:
				front = minf(front, q.y)
	var was: Array = deepest.get_or_add(kind, [0.0, 0.0, ""])
	if -low > was[0]:
		deepest[kind] = [-low, maxf(was[1], -front), where]
	was = deepest[kind]
	was[1] = maxf(was[1], -front)

func _hull(mesh: Mesh) -> PackedVector3Array:
	if not hulls.has(mesh):
		var all: PackedVector3Array = mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]
		var out := {}
		for i in 160:
			var y := 1 - (i + 0.5) / 80.0
			var way := Vector3(cos(i * 2.39996) * sqrt(1 - y * y), y, sin(i * 2.39996) * sqrt(1 - y * y))
			var best := all[0]
			for p in all:
				if p.dot(way) > best.dot(way):
					best = p
			out[best] = true
		hulls[mesh] = PackedVector3Array(out.keys())
	return hulls[mesh]

## Pictures that were asked for
func _moments(id: String, at: int) -> void:
	for m: Array in moments[id]:
		if m[0] != at:
			continue
		RenderingServer.render_loop_enabled = true
		await RenderingServer.frame_post_draw
		await RenderingServer.frame_post_draw
		var image := get_viewport().get_texture().get_image()
		RenderingServer.render_loop_enabled = false
		var part := Vector2i(int(args.near), int(args.near))
		var spot := Vector2i(main.rig.unproject_position(Vector3(m[1], 0.5, m[2]) if m[1] != null else Vector3(main.now.me.x, 0.5, main.now.me.z)) * main.scale_now)
		image.get_region(Rect2i((spot - part / 2).clamp(Vector2i.ZERO, image.get_size() - part), part)).save_jpg("%s/%s.jpg" % [args.out, m[3]], 0.92)

func _show(now: Dictionary, dt := 0.2) -> void:
	main.now = now
	var fresh := Vector2(now.size[0], now.size[1])
	if fresh != main.size or main.rig.home == Vector3.ZERO:
		main.size = fresh
		main._frame()
	for i in 6: # in small steps, so that everything swings as in the game
		main.field.show_moment(now, "", dt / 6)
	main.land.go(now.place)
	main.marks.show_moment(now)
	main.rig.follow(null, main.size, dt, Vector2.ZERO, false, true)
	main.lens.look(main.rig, main.land.haze, "")
	for b: Dictionary in now.foes:
		if not main.field.foes.has(str(b.n)):
			push_error("no body for " + str(b.id))
