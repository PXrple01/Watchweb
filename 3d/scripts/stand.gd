class_name Stand
extends SubViewportContainer
## The large figure in the menus: the same body as on the field, on a stage of its own.

var stage := SubViewport.new()
var eye := Camera3D.new()
var actor: Actor
var id := ""
var time := 0.0
var dim := false
var plinth: Node3D
var shadow := Contact.new()

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	stretch = true
	stage.transparent_bg = true
	stage.own_world_3d = true
	stage.msaa_3d = Viewport.MSAA_4X
	stage.handle_input_locally = false
	stage.gui_disable_input = true
	add_child(stage)
	eye.fov = 33.3 # 1.7 times as high as the place on the page, see live() in pages.gd
	eye.v_offset = -0.078
	stage.add_child(eye)
	var sun := DirectionalLight3D.new()
	sun.rotation = Vector3(-0.9, 0.6, 0)
	sun.light_color = Color("#fff0e6")
	sun.shadow_enabled = true
	sun.shadow_bias = 0.02
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = 9
	stage.add_child(sun)
	eye.position = Vector3(0, 1.0, 4.4)
	eye.rotation.x = -0.1
	plinth = Bodies.make("plinth", "menus", 2)
	plinth.scale = Vector3.ONE * Bodies.U
	for part: MeshInstance3D in plinth.get_meta("parts").values():
		part.set_instance_shader_parameter("rim", 0.03)
	stage.add_child(plinth)
	stage.add_child(shadow)

## faint: it is still locked, so it is made of grey clay that nobody has painted yet · c: the colour of the figure
func show_figure(name_of: String, faint: bool, c: String) -> void:
	dim = faint
	plinth.get_meta("parts").ring.set_instance_shader_parameter("tone", Color(Color(c), 1.0))
	if name_of == id:
		return
	id = name_of
	if actor:
		actor.node.queue_free()
	actor = Actor.new(id)
	stage.add_child(actor.node)
	for part: MeshInstance3D in actor.node.get_meta("parts").values():
		part.set_instance_shader_parameter("rim", 0.042)
	Field.on_ground(actor.node)
	Field.dye(actor.node, Color(0.8, 0.76, 0.88, 0.94) if dim else Color(1, 1, 1, 0))
	if not dim:
		actor.do_it("hello")

func _process(dt: float) -> void:
	time += dt
	if actor:
		var yaw := 0.35 + sin(time * 0.5) * 0.16
		actor.move(dt, Vector2.ZERO, yaw)
		actor.stand(Vector3.ZERO, yaw, Bodies.U, 0.0)
		shadow.show_spots(actor.touches(Bodies.U))
