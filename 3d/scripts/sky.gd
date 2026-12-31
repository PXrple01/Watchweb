class_name Sky3
extends MeshInstance3D
## What is behind the land when the camera stands low, in the menus. In the game it cannot be seen.

const TONES := {
	"dusk": ["#1f1950", "#8a5bc4", "#b98ae6"], "frost": ["#14305c", "#5f93cc", "#a9cdf0"], "moss": ["#0f2c3c", "#3f8f86", "#86cfb4"],
	"ember": ["#34123a", "#c0543f", "#ea9058"], "reef": ["#120c3a", "#5b3bb0", "#9a72e4"]}

func _init() -> void:
	mesh = QuadMesh.new()
	(mesh as QuadMesh).size = Vector2(150, 50)
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	material_override = ShaderMaterial.new()
	material_override.shader = load("res://shaders/sky.gdshader")
	material_override.render_priority = -30

func go(place: String, half: Vector2) -> void:
	position = Vector3(0, 13.0, -half.y - 24)
	material_override.set_shader_parameter("foot", -12.0 if place == "reef" else -1.7)
	for i in 3:
		material_override.set_shader_parameter(["top", "low", "cloud"][i], Color(TONES[place][i] as String))

## at: where the moon is, in the world · which: 0 new, 1 half, 2 full
func moon(at: Vector2, large: float, which: float) -> void:
	material_override.set_shader_parameter("moon", Vector3(at.x, at.y, large))
	material_override.set_shader_parameter("phase", which)
