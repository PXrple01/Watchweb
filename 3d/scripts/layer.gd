class_name Layer
extends MultiMeshInstance3D
## One layer of strokes: everything flat that is painted on the ground or floats in the air.

static var _square: ArrayMesh

func _init(first: int) -> void:
	if not _square:
		var rows := []
		rows.resize(Mesh.ARRAY_MAX)
		rows[Mesh.ARRAY_VERTEX] = PackedVector3Array([Vector3(-1, -1, 0), Vector3(1, -1, 0), Vector3(1, 1, 0), Vector3(-1, 1, 0)])
		rows[Mesh.ARRAY_INDEX] = PackedInt32Array([0, 2, 1, 0, 3, 2])
		_square = ArrayMesh.new()
		_square.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, rows)
	var paint := ShaderMaterial.new()
	paint.shader = load("res://shaders/strokes.gdshader")
	paint.render_priority = first
	material_override = paint
	multimesh = MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.use_colors = true
	multimesh.use_custom_data = true
	multimesh.mesh = _square
	multimesh.custom_aabb = AABB(Vector3(-40, -4, -40), Vector3(80, 30, 80))
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func show_rows(rows: PackedFloat32Array, n: int) -> void:
	var room := rows.size() / 20
	if room != multimesh.instance_count:
		multimesh.instance_count = room
	if room:
		multimesh.buffer = rows
	multimesh.visible_instance_count = mini(n, room)
