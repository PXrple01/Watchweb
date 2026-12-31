class_name Small
extends SubViewportContainer
## A small stage on a page where you choose something: it shows what the choice does.

var stage := SubViewport.new()
var field := Field.new()
var rig := Rig.new()
var size_now := Vector2.ZERO

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	stretch = true
	stage.transparent_bg = true
	stage.own_world_3d = true
	stage.msaa_3d = Viewport.MSAA_2X
	stage.gui_disable_input = true
	add_child(stage)
	stage.add_child(field)
	stage.add_child(rig)

func show_moment(now: Dictionary, layers: String, dt: float) -> void:
	var fresh := Vector2(now.size[0], now.size[1])
	if fresh != size_now:
		size_now = fresh
		rig.half = fresh * Bodies.U / 2
		rig.free = Rect2(-0.02, -0.02, 1.04, 1.04)
		rig.frame(size)
		field.fit(rig.half * 1.3)
	field.show_moment(now, layers, dt)
	rig.follow(null, fresh, dt, Vector2.ZERO, false, true)
