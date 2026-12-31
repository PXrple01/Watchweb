class_name Weather
extends MultiMeshInstance3D
## What drifts through the air: petals, snow, fireflies, sparks or stardust. Few and slow.

const LOOKS := {
	"dusk": {"n": 46, "c": ["#f7b3cd", "#ea93bb", "#ffe3ef"], "size": 0.085, "fall": -0.42, "way": Vector2(0.55, 0.12), "spin": 1.1, "glow": false},
	"frost": {"n": 80, "c": ["#ffffff", "#dcecff"], "size": 0.05, "fall": -0.5, "way": Vector2(0.28, 0.1), "spin": 0.4, "glow": false},
	"moss": {"n": 40, "c": ["#d8ff8a", "#9dffb4"], "size": 0.05, "fall": 0.05, "way": Vector2(0.08, 0.05), "spin": 0.0, "glow": true},
	"ember": {"n": 54, "c": ["#ffb13d", "#ff7a2e"], "size": 0.045, "fall": 0.62, "way": Vector2(0.14, -0.05), "spin": 0.0, "glow": true},
	"reef": {"n": 46, "c": ["#d9c4ff", "#8fe3ff", "#ffc4e6"], "size": 0.045, "fall": 0.12, "way": Vector2(0.1, 0.0), "spin": 0.0, "glow": true}}

func _init() -> void:
	multimesh = MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.use_colors = true
	multimesh.use_custom_data = true
	var square := QuadMesh.new()
	square.size = Vector2(2, 2)
	multimesh.mesh = square
	var paint := ShaderMaterial.new()
	paint.shader = load("res://shaders/weather.gdshader")
	material_override = paint
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func go(place: String, half: Vector2) -> void:
	var look: Dictionary = LOOKS[place]
	var dice := RandomNumberGenerator.new()
	dice.seed = 7
	var room := Vector3(half.x + 7, 7.0, half.y + 6)
	multimesh.instance_count = 0
	multimesh.instance_count = 0 if Store.calm() else look.n
	custom_aabb = AABB(Vector3(-room.x, -3, -room.z), room * Vector3(2, 1, 2) + Vector3(0, 4, 0))
	for i in multimesh.instance_count:
		multimesh.set_instance_transform(i, Transform3D(Basis(), Vector3(dice.randf() * 2 - 1, dice.randf(), dice.randf() * 2 - 1)))
		multimesh.set_instance_color(i, Color(look.c[i % look.c.size()] as String))
		multimesh.set_instance_custom_data(i, Color(dice.randf(), dice.randf(), 0.6 + dice.randf() * 0.7, 0))
	for k: Array in [["room", room], ["size", look.size], ["fall", look.fall], ["way", look.way], ["spin", look.spin], ["glow", 1.0 if look.glow else 0.0]]:
		material_override.set_shader_parameter(k[0], k[1])
