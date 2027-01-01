class_name Warm
extends Node3D
## The graphics card has to learn every paint once before it can use it, and the picture stands still for a moment while it does.
## So everything that only shows up later is drawn once at the very start, far too small to be seen.

var left := 3 ## that many pictures it stays
var flat := Control.new() ## the same for what is flat

## page: what lies flat behind the pages
func _init(rig: Rig, page: Node) -> void:
	var tiny := Vector3.ONE * 0.00001
	var mid := rig.position - rig.basis.z * (rig.near + 1)
	# For who stands next to a lamp and for who does not, the same paint is two different ones
	for lit: bool in [false, true]:
		var at := mid + rig.basis.x * (0.1 if lit else -0.1)
		var list: Array[Node3D] = []
		for stamp in range(1, Bodies.FOES + 3):
			var star := Bodies.make("star", "figures", stamp)
			for part: MeshInstance3D in star.get_meta("parts").values():
				part.set_instance_shader_parameter("rim", 0.0)
			list.append(star)
		list.append(Stickers.make())
		var way := MeshInstance3D.new() # between the rooms of the map
		way.mesh = PlaneMesh.new()
		way.material_override = _paint("way")
		list.append(way)
		for o in list:
			o.position = at
			o.scale = tiny
			add_child(o)
		if lit:
			var lamp := OmniLight3D.new()
			lamp.light_energy = 0
			lamp.omni_range = 0.05
			lamp.position = at
			add_child(lamp)
	var strokes := Layer.new(0)
	var row := PackedFloat32Array()
	row.resize(20)
	for i in 3:
		row[i * 4 + 3] = mid[i]
	strokes.show_rows(row, 1)
	add_child(strokes)
	var spot := Contact.new()
	spot.show_spots([[mid, 0.0, 0.00001, 0.00001, 0.0, 0.0]])
	add_child(spot)
	for file: String in ["lens", "stage", "night"]:
		var o := ColorRect.new()
		o.size = Vector2.ONE * 0.01
		o.material = _paint(file)
		flat.add_child(o)
	flat.mouse_filter = Control.MOUSE_FILTER_IGNORE
	flat.draw.connect(func() -> void: flat.draw_colored_polygon([Vector2.ZERO, Vector2.RIGHT * 0.01, Vector2.DOWN * 0.01], Color.BLACK))
	page.add_child(flat)
	RenderingServer.frame_post_draw.connect(_drawn)

static func _paint(file: String) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/%s.gdshader" % file)
	return m

func _drawn() -> void:
	left -= 1
	if left == 0:
		flat.queue_free()
		queue_free()
