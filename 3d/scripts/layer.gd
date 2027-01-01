class_name Layer
extends MultiMeshInstance3D
## One layer of strokes: everything flat that is painted on the ground or floats in the air.

static var _square: ArrayMesh

func _init(first: int) -> void:
	if not _square:
		_square = _shape()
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

## A square that strokes.gdshader can turn into a ring with a real hole in it, because a large ring is nearly empty inside
## and what is empty should not be painted. Two points for every direction: one at the edge, and one in the middle with z = 1.
static func _shape() -> ArrayMesh:
	const SIDES := 16
	var points := PackedVector3Array()
	var ways := PackedVector2Array()
	var order := PackedInt32Array()
	for i in SIDES:
		var way := Vector2.from_angle(TAU * i / SIDES)
		var far := maxf(absf(way.x), absf(way.y))
		var at := (way / far).snappedf(0.0000001)
		if i % 4 == 2:
			at = Vector2(signf(way.x), signf(way.y))
		points.append_array([Vector3(at.x, at.y, 0), Vector3(0, 0, 1)])
		ways.append_array([way, way])
		var a := i * 2
		var b := (i + 1) % SIDES * 2
		order.append_array([a, a + 1, b, b, a + 1, b + 1])
	var rows := []
	rows.resize(Mesh.ARRAY_MAX)
	rows[Mesh.ARRAY_VERTEX] = points
	rows[Mesh.ARRAY_TEX_UV] = ways
	rows[Mesh.ARRAY_INDEX] = order
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, rows)
	return mesh

func show_rows(rows: PackedFloat32Array, n: int) -> void:
	var room := rows.size() / 20
	if room != multimesh.instance_count:
		multimesh.instance_count = room
	if room:
		multimesh.buffer = rows
	multimesh.visible_instance_count = mini(n, room)
