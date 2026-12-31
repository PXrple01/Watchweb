class_name Contact
extends MultiMeshInstance3D
## Soft dark spots on the ground, right where something stands on it. Without them things seem to float.

func _init() -> void:
	var square := PlaneMesh.new()
	square.size = Vector2(2, 2)
	multimesh = MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.mesh = square
	material_override = ShaderMaterial.new()
	material_override.shader = load("res://shaders/contact.gdshader")
	material_override.render_priority = -20
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

## list: [name of the body, x, y, z, turn, size], the same as in models/lands.json
func show_list(list: Array) -> void:
	var rows: Array[Transform3D] = []
	for t: Array in list:
		var foot: Variant = Bodies.feet.get(t[0])
		if not foot or foot[2] < 0.01:
			continue
		var turn := Basis(Vector3.UP, t[4])
		var k: float = t[5]
		var more := 0.16 + 0.1 * minf(1, foot[2] * k)
		var at := Vector3(t[1], t[2] + 0.012, t[3]) + turn * Vector3(foot[0], 0, foot[1]) * k
		rows.append(Transform3D(turn * Basis.from_scale(Vector3(foot[2] * k * 1.18 + more, 1, foot[3] * k * 1.18 + more)), at))
	multimesh.instance_count = rows.size()
	for i in rows.size():
		multimesh.set_instance_transform(i, rows[i])
