class_name Land
extends Node3D
## The world around the field. Each of the five places has its own land, its own light and its own weather.

const DEEP := -1.7
const LOOKS := {
	"dusk": {"sky": "#d9d6ff", "bright": "#5b5794", "edge": "#36335f", "low": "#3b3560", "high": "#4a4173", "deep": "#1f6f86", "shallow": "#2f9aa3", "shore": "#8ff0df", "far": "#17152f", "sun": "#ffe3d6", "tint": Color(0.42, 0.38, 0.74), "lamp": "#ffb765", "sign": 0},
	"frost": {"sky": "#dcefff", "bright": "#48698f", "edge": "#29425f", "low": "#6f8db8", "high": "#86a5cd", "deep": "#3d7cae", "shallow": "#6cb3da", "shore": "#eafaff", "far": "#14263d", "sun": "#eef6ff", "tint": Color(0.36, 0.47, 0.8), "lamp": "#7fdcff", "power": 0.9, "sign": 1},
	"moss": {"sky": "#dff5e4", "bright": "#416b5f", "edge": "#24453f", "low": "#2c5243", "high": "#3a6a4d", "deep": "#1c5a5c", "shallow": "#2f8a7c", "shore": "#a8f0b4", "far": "#0d2222", "sun": "#fff3d2", "tint": Color(0.34, 0.47, 0.62), "lamp": "#c4ff9a", "power": 0.75, "sign": 2},
	"ember": {"haze": 0.07, "sky": "#ffd9c9", "bright": "#6d4855", "edge": "#432a36", "low": "#33222b", "high": "#432c36", "deep": "#ff6a24", "shallow": "#ff9a35", "shore": "#ffe08a", "far": "#1a0f17", "sun": "#ffdcc0", "tint": Color(0.5, 0.33, 0.52), "lamp": "#ff8a3a", "power": 1.5, "sign": 3},
	"reef": {"haze": 0.05, "sky": "#d8ccff", "bright": "#50437f", "edge": "#322858", "low": "#150f33", "high": "#33236b", "deep": "#150f33", "shallow": "#33236b", "shore": "#d9c4ff", "far": "#0d0a22", "sun": "#f4e8ff", "tint": Color(0.42, 0.36, 0.82), "lamp": "#c98bff", "power": 0.9, "sign": 4}}

var place := ""
var half := Vector2.ZERO
var haze := Color(1, 1, 1, 0) ## the light in the air far away, for the lens
var ground := MeshInstance3D.new()
var floor_of := MeshInstance3D.new()
var sun := DirectionalLight3D.new()
var things := Node3D.new()
var weather := Weather.new()
var sky := Sky3.new()
var contact := Contact.new()
var lamps: Array[OmniLight3D] = []
var _rows := [] ## what _fill has laid out: [node, all places, their middles, how far each one reaches], for look()
var _seen := Transform3D() ## from where look() has looked last
var _open := 0.0
static var _lands := {}
const STONE := 768
const SIGN := 640
static var _stones := {}
static var _reliefs := PackedByteArray()

func _init() -> void:
	var plane := PlaneMesh.new()
	plane.size = Vector2(120, 120)
	ground.mesh = plane
	ground.position.y = DEEP
	ground.material_override = _paint("land")
	floor_of.mesh = PlaneMesh.new()
	floor_of.material_override = _paint("floor")
	for o: MeshInstance3D in [ground, floor_of]:
		o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(o)
	sun.rotation_degrees = Vector3(-50, -50, 0) # from the upper left, where the lamp in toy.gdshaderinc hangs and where the light on the pages comes from
	sun.light_energy = 1.0
	sun.shadow_enabled = true
	sun.shadow_blur = 1.5
	sun.shadow_bias = 0.03
	sun.shadow_normal_bias = 1.2
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = 60
	add_child(sun)
	add_child(things)
	add_child(contact)
	add_child(weather)
	sky.visible = false
	add_child(sky)

## In the menus you see the sky, and what is far away gets its colour
func show_sky(yes: bool) -> void:
	if sky.visible != yes:
		sky.visible = yes
		_far()

func _far() -> void:
	if place:
		ground.material_override.set_shader_parameter("far", Color(Sky3.TONES[place][1] as String).darkened(0.45) if sky.visible else Color(LOOKS[place].far as String))

static func _paint(file: String) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/%s.gdshader" % file)
	return m

func fit(size: Vector2) -> void:
	if size == half:
		return
	half = size
	(floor_of.mesh as PlaneMesh).size = half * 2
	for o: MeshInstance3D in [ground, floor_of]:
		o.material_override.set_shader_parameter("half_field", half)
	var old := place
	place = ""
	if old:
		go(old)

func go(to: String) -> void:
	if to == place:
		return
	place = to
	if half == Vector2.ZERO:
		return
	if _lands.is_empty():
		_lands = JSON.parse_string(FileAccess.get_file_as_string("res://models/lands.json"))
	var look: Dictionary = LOOKS[place]
	var land: Dictionary = _lands[place + (":wide" if half.x > half.y else ":tall")]
	sky.go(place, half)
	_far()
	for k: String in ["low", "high", "deep", "shallow", "shore"]:
		ground.material_override.set_shader_parameter(k, Color(look[k] as String))
	for k: String in ["bright", "edge"]:
		floor_of.material_override.set_shader_parameter(k, Color(look[k] as String))
	floor_of.material_override.set_shader_parameter("stone", _stone(0))
	floor_of.material_override.set_shader_parameter("carved", _stone(1 + int(look.sign)))
	var pools: Array[Vector4] = []
	for i in 4:
		pools.append(Vector4(land.water[i][0], land.water[i][1], land.water[i][2], land.water[i][3]) if i < land.water.size() else Vector4.ZERO)
	ground.material_override.set_shader_parameter("pools", pools)
	ground.material_override.set_shader_parameter("cracks", 1.0 if place == "ember" else 0.0)
	ground.material_override.set_shader_parameter("shine", 0.9 if place == "ember" else 0.35)
	ground.material_override.set_shader_parameter("stars", 1.0 if place == "reef" else 0.0)
	ground.position.y = -9.0 if place == "reef" else DEEP
	RenderingServer.global_shader_parameter_set("shade_tint", look.tint)
	RenderingServer.global_shader_parameter_set("sky_tint", Color(look.sky as String))
	RenderingServer.global_shader_parameter_set("ground_tint", Color(look.high as String).lightened(0.25))
	RenderingServer.set_default_clear_color(Color(look.far as String))
	sun.light_color = Color(look.sun as String)
	haze = Color(look.sky as String, look.get("haze", 0.16))
	_fill(land.things)
	_light(land.lights, Color(look.lamp as String))
	weather.go(place, half)

## 0: the stone of the slabs · from 1: the sign that is carved into them, one for each place. See make/floors.mjs
static func _stone(i: int) -> ImageTexture:
	if not _stones.has(i):
		if _reliefs.is_empty():
			var packed := FileAccess.get_file_as_bytes("res://models/floors.bin")
			_reliefs = packed.slice(4).decompress(packed.decode_u32(0), FileAccess.COMPRESSION_GZIP)
		var wide := STONE if i == 0 else SIGN
		var start := 0 if i == 0 else (STONE * STONE + (i - 1) * SIGN * SIGN) * 4
		var image := Image.create_from_data(wide, wide, false, Image.FORMAT_RGBA8, _reliefs.slice(start, start + wide * wide * 4))
		image.generate_mipmaps()
		_stones[i] = ImageTexture.create_from_image(image)
	return _stones[i]

## All things of one kind are drawn in one go
func _fill(list: Array) -> void:
	for o in things.get_children():
		o.queue_free()
	var kinds := {}
	for t: Array in list:
		kinds.get_or_add(t[0], []).append(t)
	kinds["podium:%s:%s" % [place, "wide" if half.x > half.y else "tall"]] = [["", 0, 0, 0, 0, 1]]
	_rows.clear()
	_open = 0
	var bodies := Bodies.open("worlds")
	contact.show_list(list.filter(func(t: Array) -> bool: return not t[0] in ["step", "lily"]) if place != "reef" else [])
	for kind: String in kinds:
		var many := MultiMesh.new()
		many.transform_format = MultiMesh.TRANSFORM_3D
		many.mesh = bodies[kind][0][1]
		many.instance_count = kinds[kind].size()
		var places: Array[Transform3D] = []
		var middles := PackedVector3Array()
		var reach := PackedFloat32Array()
		var box := many.mesh.get_aabb()
		for i in many.instance_count:
			var t: Array = kinds[kind][i]
			places.append(Transform3D(Basis(Vector3.UP, t[4]).scaled(Vector3.ONE * float(t[5])), Vector3(t[1], t[2], t[3])))
			many.set_instance_transform(i, places[i])
			middles.append(places[i] * box.get_center())
			reach.append(box.size.length() / 2 * float(t[5]) + 0.1)
		many.custom_aabb = many.get_aabb().grow(0.1)
		var o := MultiMeshInstance3D.new()
		o.multimesh = many
		o.name = kind.replace(":", "_")
		# Its own number for the stencil, so that the black line only runs around the whole thing
		o.material_override = Bodies.paint(-1 - things.get_child_count() % 8)
		if kind.begins_with("sprig"):
			o.material_override = Bodies.plain()
			o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		things.add_child(o)
		_rows.append([o, places, middles, reach])

## Only what the camera can see is drawn, and what throws its shadow into the picture. Looks again when the camera has moved a bit.
func look(cam: Camera3D) -> void:
	const SPARE := 1.6 # that far outside of the picture everything is still there
	if _rows.is_empty():
		return
	var at := cam.global_transform
	if _open == cam.fov + cam.size and at.origin.distance_squared_to(_seen.origin) < 0.25 and at.basis.z.distance_squared_to(_seen.basis.z) < 0.0002 and at.basis.x.distance_squared_to(_seen.basis.x) < 0.0002:
		return
	_seen = at
	_open = cam.fov + cam.size
	var sides := cam.get_frustum()
	var way := -sun.global_transform.basis.z
	for row: Array in _rows:
		var places: Array[Transform3D] = row[1]
		var middles: PackedVector3Array = row[2]
		var reach: PackedFloat32Array = row[3]
		var many: MultiMesh = row[0].multimesh
		var n := 0
		for i in places.size():
			var m := middles[i]
			var far := reach[i] + SPARE
			var low := m + way * ((m.y + reach[i] - DEEP + 1) / -way.y) # where its shadow ends
			var seen := true
			for side in sides:
				if side.distance_to(m) > far and side.distance_to(low) > far:
					seen = false
					break
			if seen:
				many.set_instance_transform(n, places[i])
				n += 1
		many.visible_instance_count = n
		row[0].visible = n > 0

func _light(list: Array, c: Color) -> void:
	for o in lamps:
		o.queue_free()
	lamps.clear()
	for p: Array in list:
		var o := OmniLight3D.new()
		o.light_color = c
		o.light_energy = LOOKS[place].get("power", 1.5)
		o.omni_range = 4.6
		o.omni_attenuation = 1.3
		o.position = Vector3(p[0], DEEP + 2.0, p[1])
		add_child(o)
		lamps.append(o)
