class_name Contact
extends MultiMeshInstance3D
## Soft dark spots on the ground, right where something stands on it. Without them things seem to float.

func _init() -> void:
	var square := PlaneMesh.new()
	square.size = Vector2(2, 2)
	multimesh = MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.use_custom_data = true
	multimesh.custom_aabb = AABB(Vector3(-60, -6, -60), Vector3(120, 12, 120))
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
		multimesh.set_instance_custom_data(i, Color(0, 0, 1))

## The same for what moves. list: [middle, turn, half width, half depth, how dark, how tight]
func show_spots(list: Array) -> void:
	if multimesh.instance_count < list.size():
		multimesh.instance_count = list.size() + 16
	multimesh.visible_instance_count = list.size()
	for i in list.size():
		var s: Array = list[i]
		multimesh.set_instance_transform(i, Transform3D(Basis(Vector3.UP, s[1]) * Basis.from_scale(Vector3(s[2], 1, s[3])), s[0]))
		multimesh.set_instance_custom_data(i, Color(s[4], s[5], 0))

## A body that stands or floats. up: how high above the ground, size: how large one of its points is
static func spot(id: String, at: Vector3, up: float, turn: float, size: float) -> Array:
	var foot: Array = Bodies.feet.get(id, [0, 0, 9, 9, 0])
	var high := up + float(foot[4]) * size
	var near := 1 / (1 + 2.6 * maxf(0, high)) # who flies has a paler, softer shadow
	var k := size * lerpf(1.3, 1.55, near)
	return [Vector3(at.x, 0.012, at.z) + Basis(Vector3.UP, turn) * Vector3(foot[0], 0, foot[1]) * size, turn, foot[2] * k + 0.16, foot[3] * k + 0.16, 0.86 * near, smoothstep(0.55, 1.0, near)]
