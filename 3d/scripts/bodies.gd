class_name Bodies
extends RefCounted
## Gives out the bodies that build.mjs has made. Each one is a node with a child for every group that moves.

const U := 0.025 ## one point of the rules in the world
static var _files := {}
static var _paint: ShaderMaterial

## The two paints: flat colours, and after them the thick black line
static func paint() -> ShaderMaterial:
	if not _paint:
		_paint = ShaderMaterial.new()
		_paint.shader = load("res://shaders/comic.gdshader")
		var line := ShaderMaterial.new()
		line.shader = load("res://shaders/outline.gdshader")
		_paint.next_pass = line
	return _paint

## All meshes of a file: {name: [[group, mesh, place], ...]}
static func open(file: String) -> Dictionary:
	if _files.has(file):
		return _files[file]
	var packed := FileAccess.get_file_as_bytes("res://models/%s.bin" % file)
	var bytes := packed.slice(4).decompress(packed.decode_u32(0), FileAccess.COMPRESSION_GZIP)
	var head := bytes.decode_u32(0)
	var list: Dictionary = JSON.parse_string(bytes.slice(4, 4 + head).get_string_from_utf8())
	var start := 4 + head
	var out := {}
	var format := (Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT) | (Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT)
	for id: String in list:
		out[id] = []
		for g: Array in list[id]:
			var at := start + int(g[1])
			var n := int(g[2])
			var rows := []
			rows.resize(Mesh.ARRAY_MAX)
			for part: Array in [[Mesh.ARRAY_VERTEX, 12], [Mesh.ARRAY_NORMAL, 12], [Mesh.ARRAY_COLOR, 16], [Mesh.ARRAY_CUSTOM0, 16], [Mesh.ARRAY_CUSTOM1, 16]]:
				var piece := bytes.slice(at, at + n * int(part[1]))
				at += n * int(part[1])
				if part[0] == Mesh.ARRAY_COLOR:
					rows[part[0]] = piece.to_color_array()
				elif part[1] == 12:
					rows[part[0]] = piece.to_vector3_array()
				else:
					rows[part[0]] = piece.to_float32_array()
			var mesh := ArrayMesh.new()
			mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, rows, [], {}, format)
			mesh.surface_set_material(0, paint())
			out[id].append([g[0], mesh, Vector3(g[3], g[4], g[5]), g[6] if g.size() > 6 else ""])
	_files[file] = out
	return out

## A node with everything that belongs to one body. Some parts hang on another one, like long hair on a head.
static func make(id: String, file := "figures") -> Node3D:
	var node := Node3D.new()
	var parts := {}
	for g: Array in open(file).get(id, []):
		var part := MeshInstance3D.new()
		part.name = g[0]
		part.mesh = g[1]
		part.position = g[2]
		part.set_meta("home", g[2])
		parts[g[0]] = part
		(parts[g[3]] if g[3] else node).add_child(part)
	node.set_meta("parts", parts)
	return node
