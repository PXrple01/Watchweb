extends Node
## Looks if a weapon goes into the body or the head of the figure that holds it, in every move and at every moment.
## godot --headless --path 3d res://tools/pierce.tscn [-- id,id,…]   0 at the end: nothing goes through anything
const MOVES := preload("res://tools/moves.gd")
const ACTS := ["stand", "run", "back", "aa", "fast", "chase", "q", "r", "skill"]
const FREE := 1.3 ## that deep is a touch, not a hole
const WAYS: Array[Vector3] = [Vector3.RIGHT, Vector3.LEFT, Vector3.UP, Vector3.DOWN, Vector3.BACK, Vector3.FORWARD]

func _ready() -> void:
	var a := OS.get_cmdline_user_args()
	var bad := 0
	for id: String in (a[0].split(",") if a else "hunter,bulwark,weaver,dancer,swarm,time".split(",")):
		for large: float in [1.0, 1.28]:
			for act: String in ACTS:
				var worst := look(id, act, large)
				for pair: String in worst:
					bad += 1
					print("%-8s x%.2f %-6s %-14s %4.1f deep at %.2f s, at %s of the weapon" % [id, large, act, pair, worst[pair][0], worst[pair][1], worst[pair][2]])
	print("%d weapons go through something" % bad if bad else "no weapon goes through anything")
	get_tree().quit(1 if bad else 0)

## The deepest place for each pair of a weapon and a part, but only what is deeper than a touch
func look(id: String, act: String, large: float) -> Dictionary:
	var out := {}
	var actor := Actor.new(id)
	actor.large = large
	var way := Vector2(0, 1) if act == "run" else Vector2(0, -1) if act == "back" else Vector2(1, 0) if act == "chase" else Vector2.ZERO
	for k in 40:
		actor.move(1.0 / 60, way, 0.0)
	for k in 66:
		if act in ["stand", "run", "back"]:
			actor.move(1.0 / 60, way, 0.0)
		else:
			actor.move(1.0 / 60, way, 0.0, 0.0, MOVES.say(act, k / 60.0))
		if k % 3:
			continue
		for tool: String in ["toolL", "toolR"]:
			var from: Transform3D = actor.parts[tool].transform
			for part: String in ["head", "body"]:
				var to: Transform3D = actor.parts[part].transform.affine_inverse() * from
				var solid := _solid(actor.parts[part].mesh)
				var box: AABB = actor.parts[part].mesh.get_aabb()
				for p in _points(actor.parts[tool].mesh):
					var at := to * p
					if box.has_point(at):
						var deep := _deep(solid, at)
						if deep > FREE and deep > out.get(tool + "-" + part, [0.0])[0]:
							out[tool + "-" + part] = [deep, k / 60.0, p.snappedf(0.1)]
	actor.node.free()
	return out

static func _solid(mesh: Mesh) -> TriangleMesh:
	if not mesh.has_meta("solid"):
		mesh.set_meta("solid", mesh.generate_triangle_mesh())
		mesh.get_meta("solid").set_meta("faces", mesh.get_faces())
	return mesh.get_meta("solid")

## A few hundred places all over the weapon, without the hand itself
static func _points(mesh: Mesh) -> PackedVector3Array:
	if not mesh.has_meta("points"):
		var out := PackedVector3Array()
		var seen := {}
		for p: Vector3 in mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]:
			var cell := (p / 1.2).round()
			if p.length() > 4.2 and not seen.has(cell):
				seen[cell] = true
				out.append(p)
		mesh.set_meta("points", out)
	return mesh.get_meta("points")

## How far it is to the outside. 0: it is outside.
static func _deep(solid: TriangleMesh, at: Vector3) -> float:
	var faces: PackedVector3Array = solid.get_meta("faces")
	var best := 1e9
	var inside := 0
	for way in WAYS:
		var hit := solid.intersect_ray(at, way)
		if not hit:
			return 0.0
		# Godot always turns the normal towards the ray, so which side it is comes from the corners (they go around clockwise)
		var f: int = hit.face_index * 3
		if (faces[f + 2] - faces[f]).cross(faces[f + 1] - faces[f]).dot(way) > 0:
			inside += 1
			best = minf(best, at.distance_to(hit.position))
	return best if inside > 3 else 0.0
