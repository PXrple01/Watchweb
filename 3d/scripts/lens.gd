class_name Lens
extends Control
## Makes the land behind and in front of the field soft, as in a photo of a small model.

var back := ColorRect.new()
var front := ColorRect.new()
var stage := ColorRect.new() ## the whole picture, behind the menus

func _init() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	for o: ColorRect in [back, front]:
		o.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var paint := ShaderMaterial.new()
		paint.shader = load("res://shaders/lens.gdshader")
		paint.set_shader_parameter("way", 1.0 if o == back else -1.0)
		o.material = paint
		add_child(o)
	stage.set_anchors_preset(Control.PRESET_FULL_RECT)
	stage.mouse_filter = Control.MOUSE_FILTER_IGNORE
	stage.material = ShaderMaterial.new()
	stage.material.shader = load("res://shaders/stage.gdshader")
	add_child(stage)

## scene: what stands behind the page. On the start menu everything is sharp, behind a pause nothing is.
func look(rig: Rig, haze: Color, scene: String) -> void:
	var still := scene == "still"
	stage.visible = still or rig.low > 0 and scene != "menu"
	stage.material.set_shader_parameter("still", 1.0 if still else 0.0)
	back.visible = not still and rig.low == 0
	front.visible = back.visible
	stage.material.set_shader_parameter("much", smoothstep(0.0, 1.0, rig.low))
	if not back.visible:
		return
	var window := get_viewport().get_visible_rect().size
	var top := minf(rig.spot(Vector3(-rig.half.x, 0.5, -rig.half.y - 0.6)).y, rig.spot(Vector3(rig.half.x, 0.5, -rig.half.y - 0.6)).y)
	var low := rig.spot(Vector3(0, -0.6, rig.half.y + 0.7)).y
	back.visible = top > 6
	back.size = Vector2(window.x, maxf(1, top))
	front.visible = low < window.y - 6
	front.position.y = low
	front.size = Vector2(window.x, maxf(1, window.y - low))
	back.material.set_shader_parameter("haze", haze)
