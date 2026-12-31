class_name Stickers
extends RefCounted
## The pictures of the items as thick stickers with a golden frame that face the camera.

static var _pictures := {}
static var _shader: Shader

static func picture(id: String) -> Texture2D:
	if not _pictures.has(id):
		_pictures[id] = load("res://items/%s.webp" % id)
	return _pictures[id]

static func make() -> MeshInstance3D:
	if not _shader:
		_shader = load("res://shaders/sticker.gdshader")
	var o := MeshInstance3D.new()
	var square := QuadMesh.new()
	square.size = Vector2(2.3, 2.3)
	o.mesh = square
	var paint := ShaderMaterial.new()
	paint.shader = _shader
	paint.render_priority = 12
	o.material_override = paint
	o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return o

static func put(o: MeshInstance3D, id: String, alpha: float, flat: bool) -> void:
	if o.get_meta("id", "") != id:
		o.set_meta("id", id)
		o.material_override.set_shader_parameter("picture", picture(id))
	o.material_override.set_shader_parameter("alpha", alpha)
	o.rotation.x = -PI / 2 if flat else -Rig.TILT
