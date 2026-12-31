class_name Sky3
extends MeshInstance3D
## What is behind the land when the camera stands low, in the menus. In the game it cannot be seen.

const TONES := {
	"dusk": ["#1c1a48", "#7257b4", "#a58be6"], "frost": ["#123456", "#5a9ccb", "#a9d3f0"], "moss": ["#0c2a30", "#3d8f78", "#86cfa6"],
	"ember": ["#2a0f1c", "#b8492f", "#e8834a"], "reef": ["#0b0828", "#4b329c", "#8a63dc"]}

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
