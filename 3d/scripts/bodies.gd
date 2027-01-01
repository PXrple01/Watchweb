class_name Bodies
extends RefCounted
## Gives out the bodies that build.mjs has made. Each one is a node with a child for every group that moves.

const U := 0.025 ## one point of the rules in the world
static var _files := {}
static var feet := {} ## where a thing of the land touches the ground: middle and half width, [x, z, x, z]
static var hulls := {} ## the outermost corners of a figure or a loose thing, see low()
static var _paints := {}
static var _next := 0
const LATER := ["arrow", "spell"] ## these only show while a figure needs them
const FOES := 9 ## that many numbers go around between the enemies

## The two paints: flat colours, and after them the thick black line.
## stamp: the number a figure leaves where it is drawn. Its own black line keeps away from there. 0 is none, below 0 is for the land.
static func paint(stamp := 0) -> ShaderMaterial:
	if not _paints.has(stamp):
		var one := ShaderMaterial.new()
		var number := stamp if stamp >= 0 else 11 - stamp # 1 and 2: you and loose things, 3 to 11: enemies, from 12: the land
		one.shader = _stamped("comic", number, stamp <= 0)
		one.next_pass = ShaderMaterial.new()
		one.next_pass.shader = _stamped("outline", number, stamp <= 0)
		one.next_pass.render_priority = 1
		one.set_shader_parameter("dents", 1.0 if stamp > 0 else 0.5 / U) # the land is built in the size of the world
		one.set_shader_parameter("varnish", 1.0 if stamp > 0 else 0.6)
		_paints[stamp] = one
	return _paints[stamp]

## The same for something large that is shown small: its dents are wider
static func calm(stamp: int, wide: float) -> ShaderMaterial:
	var key := "calm%d:%s" % [stamp, wide]
	if not _paints.has(key):
		_paints[key] = paint(stamp).duplicate()
		_paints[key].set_shader_parameter("dents", 1.0 / wide)
	return _paints[key]

## For very small things: the same clay without a black line, or there would be more line than thing
static func plain() -> ShaderMaterial:
	if not _paints.has("plain"):
		_paints["plain"] = paint().duplicate()
		_paints["plain"].next_pass = null
	return _paints["plain"]

## still: it is a part of the land. Nothing of it ever waves or lies down on something, so it does not have to be worked out
static func _stamped(name: String, stamp: int, still := false) -> Shader:
	var code: String = (load("res://shaders/%s.gdshader" % name) as Shader).code
	if still:
		code = code.replace("shader_type spatial;", "shader_type spatial;\n#define STILL")
	if not stamp:
		var plain := Shader.new()
		plain.code = code.replace("stencil_mode write, compare_always, 0;", "").replace("stencil_mode read, compare_not_equal, 0;", "").replace(", depth_draw_never", "")
		return plain
	var own := Shader.new()
	own.code = code.replace("compare_always, 0", "compare_always, %d" % stamp).replace("compare_not_equal, 0", "compare_not_equal, %d" % stamp)
	return own

## All meshes of a file: {name: [[group, mesh, place, parent, turn], ...]}
static func open(file: String) -> Dictionary:
	if _files.has(file):
		return _files[file]
	var packed := FileAccess.get_file_as_bytes("res://models/%s.bin" % file)
	var bytes := packed.slice(4).decompress(packed.decode_u32(0), FileAccess.COMPRESSION_GZIP)
	var head := bytes.decode_u32(0)
	var about: Dictionary = JSON.parse_string(bytes.slice(4, 4 + head).get_string_from_utf8())
	var list: Dictionary = about.bodies
	feet.merge(about.feet)
	for id: String in about.hulls:
		var row: Array = about.hulls[id]
		var corners := PackedVector3Array()
		for i in range(0, row.size(), 3):
			corners.append(Vector3(row[i], row[i + 1], row[i + 2]))
		hulls[id] = corners
	var start := 4 + head
	var out := {}
	for id: String in list:
		out[id] = []
		for g: Array in list[id]:
			var at := start + int(g[1])
			var n := int(g[2])
			var rows := []
			rows.resize(Mesh.ARRAY_MAX)
			for part: Array in [[Mesh.ARRAY_VERTEX, 12], [Mesh.ARRAY_NORMAL, 12], [Mesh.ARRAY_COLOR, 16], [Mesh.ARRAY_TEX_UV, 8]]:
				var piece := bytes.slice(at, at + n * int(part[1]))
				at += n * int(part[1])
				if part[0] == Mesh.ARRAY_COLOR:
					rows[part[0]] = piece.to_color_array()
				elif part[1] == 12:
					rows[part[0]] = piece.to_vector3_array()
				else:
					rows[part[0]] = piece.to_vector2_array()
			rows[Mesh.ARRAY_INDEX] = bytes.slice(at, at + int(g[3]) * 4).to_int32_array()
			var mesh := ArrayMesh.new()
			mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, rows)
			mesh.surface_set_material(0, paint())
			var turned := Basis(Vector3(g[8], g[9], g[10]), Vector3(g[11], g[12], g[13]), Vector3(g[14], g[15], g[16])) if g.size() > 8 else Basis.IDENTITY
			out[id].append([g[0], mesh, Vector3(g[4], g[5], g[6]), g[7] if g.size() > 7 else "", turned])
	_files[file] = out
	return out

## How far its lowest corner is below its own middle, turned and as large as it is now
static func low(id: String, turn: Basis) -> float:
	var up := Vector3(turn.x.y, turn.y.y, turn.z.y)
	var least := 0.0
	for p: Vector3 in hulls.get(id, PackedVector3Array()):
		least = minf(least, p.dot(up))
	return -least

## A node with everything that belongs to one body. Some parts hang on another one, like long hair on a head.
## stamp: see paint(). -1 takes the next free one, so that enemies next to each other have different ones.
static func make(id: String, file := "figures", stamp := -1) -> Node3D:
	if stamp < 0:
		_next = (_next + 1) % FOES
		stamp = _next + 3
	var node := Node3D.new()
	var parts := {}
	for g: Array in open(file).get(id, []):
		var part := MeshInstance3D.new()
		part.name = g[0]
		part.mesh = g[1]
		part.material_override = paint(stamp)
		part.position = g[2]
		part.basis = g[4]
		part.set_meta("home", g[2])
		part.visible = g[0] not in LATER
		parts[g[0]] = part
		(parts[g[3]] if g[3] else node).add_child(part)
	node.set_meta("parts", parts)
	return node
