class_name Locker
extends SubViewportContainer
## The six figures. The start menu shows only the one you have chosen. In the locker the other five come out from behind it:
## everyone rides on a disc of clay, all discs fly on one round track, and the one you choose comes to the front and lands.

const FOV := 30.0
const LEAN := 0.09 ## how far the discs lean while they fly, about five degrees
const TALL := 1.42 ## how high a figure is in the world
const LONG := 0.55 ## how gently the ring starts and stops, in seconds
const TEMPO := 1.7 ## so many figures pass by in a second, never more

signal sound(id: String)

class Rider:
	var id := ""
	var spot := Node3D.new()
	var disc: Node3D
	var shadow := Contact.new()
	var actor: Actor
	var yaw := 0.0
	var squash := 0.0 ## a soft spring for the landing
	var push := 0.0
	var free := true

var stage := SubViewport.new()
var eye := Camera3D.new()
var riders: Array[Rider] = []
var at := 0.0 ## which one is in front, as a number that never jumps
var fast := 0.0
var flight := 0.0 ## fast, but softer: 1 is full speed
var goal := 0.0
var who := ""
var laps := -1
var time := 0.0
var wide := 0.0 ## 0: the start menu, only the chosen one is there · 1: the locker, the ring is as wide as it gets
var spread := 0.0 ## the same, but it starts and stops softly
var box := Rect2()
var drift := Rect2() ## how fast the box moves and grows
var landed := true
var early := 0
var show_off := 6.0

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_preset(Control.PRESET_FULL_RECT)
	stretch = true
	visible = false
	stage.transparent_bg = true
	stage.own_world_3d = true
	stage.msaa_3d = Viewport.MSAA_4X
	stage.handle_input_locally = false
	stage.gui_disable_input = true
	add_child(stage)
	eye.fov = FOV
	eye.near = 0.5
	eye.far = 60
	stage.add_child(eye)
	var sun := DirectionalLight3D.new()
	sun.rotation = Vector3(-0.9, 0.6, 0)
	sun.light_color = Color("#fff0e6")
	sun.shadow_enabled = true
	sun.shadow_bias = 0.02
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = 24
	stage.add_child(sun)

func _fill(all: Array) -> void:
	for h: Array in all:
		var r := Rider.new()
		var n := riders.size()
		r.id = h[0]
		r.disc = Bodies.make("plinth", "menus", 3 + n)
		r.disc.scale = Vector3.ONE * Bodies.U
		r.disc.get_meta("parts").ring.set_instance_shader_parameter("tone", Color(Color(h[2] as String), 1.0))
		r.actor = Actor.new(r.id, 9 + n)
		for part: MeshInstance3D in r.disc.get_meta("parts").values() + r.actor.node.get_meta("parts").values():
			part.set_instance_shader_parameter("rim", 0.036)
		r.spot.add_child(r.disc)
		r.spot.add_child(r.shadow)
		r.spot.add_child(r.actor.node)
		stage.add_child(r.spot)
		riders.append(r)

## team: what rules/locker.js says · calm: no large movements, the ring is simply there
func show_team(team: Variant, dt: float, calm: bool) -> void:
	visible = team is Dictionary
	stage.render_target_update_mode = SubViewport.UPDATE_ALWAYS if visible else SubViewport.UPDATE_DISABLED
	if not visible:
		laps = -1
		return
	if riders.is_empty():
		_fill(team.all)
	for n in riders.size():
		riders[n].free = team.all[n][1]
	time += dt
	# The small pictures below are ready before you open it
	if early < riders.size() * 8:
		if early % 8 == 0:
			Portraits.picture("hero:" + riders[early / 8].id, 104, not riders[early / 8].free, null)
		early += 1
	var here := Rect2(team.box[0], team.box[1], team.box[2], team.box[3])
	var fresh := laps < 0 # the menu has just opened: everything is already in its place
	if fresh or calm:
		box = here
		drift = Rect2()
		wide = float(team.open)
	else:
		# The same soft pull for the place on the screen: it starts gently and stops gently
		var b := 2.0 / 0.38
		var g := exp(-b * dt)
		var off_p := box.position - here.position
		var off_s := box.size - here.size
		var pull_p := (drift.position + b * off_p) * dt
		var pull_s := (drift.size + b * off_s) * dt
		drift = Rect2((drift.position - b * pull_p) * g, (drift.size - b * pull_s) * g)
		box = Rect2(here.position + (off_p + pull_p) * g, here.size + (off_s + pull_s) * g)
		wide = move_toward(wide, float(team.open), dt / 0.9)
	spread = smoothstep(0.0, 1.0, wide)
	_choose(team.who if team.who else riders[0].id, int(team.laps), team.open, fresh or calm)
	# A soft pull to the goal that never swings over and never gets too fast
	var a := 2.0 / LONG
	var x := a * dt
	var e := 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
	var off := clampf(at - goal, -TEMPO * LONG, TEMPO * LONG)
	var from := at - off
	var pull := (fast + a * off) * dt
	fast = (fast - a * pull) * e
	at = from + (off + pull) * e
	flight = lerpf(flight, clampf(fast / TEMPO, -1, 1), 1 - exp(-dt * 4))
	if not landed and absf(at - goal) < 0.03:
		_land()
	for n in riders.size():
		_ride(riders[n], n, dt)
	show_off -= dt
	if show_off < 0 and wide > 0.9 and landed and not calm: # in the locker they show what they can do from time to time
		show_off = 9.0
		var r := _front()
		if r.free:
			r.actor.do_it("hello")

func _front() -> Rider:
	return riders[posmod(roundi(goal), riders.size())]

func _choose(id: String, now: int, open: bool, still: bool) -> void:
	var n := riders.size()
	var i := 0
	for k in n:
		if riders[k].id == id:
			i = k
	var whole := open and laps >= 0 and now != laps # a click in the locker: everyone flies by once
	laps = now
	if id == who and not whole:
		return
	who = id
	var step := wrapf(i - goal, -n / 2.0, n / 2.0)
	if step == -n / 2.0:
		step = n / 2.0
	if whole: # the long way around, so that nearly everyone comes by
		step = float(n) if step == 0 else step - signf(step) * n
	goal = roundf(goal + step)
	if still:
		at = goal
		fast = 0
		flight = 0
		landed = true
		return
	landed = false
	sound.emit("tick")

func _land() -> void:
	landed = true
	show_off = 9.0
	var r := _front()
	r.push = -1.1
	if r.free:
		r.actor.do_it("hello")
	sound.emit("settle")

## Where a point of the window lies in the world, so far away from the eye
func _out(p: Vector2, far: float) -> Vector3:
	var up := tan(deg_to_rad(FOV) / 2) * far
	return Vector3((p.x * 2 - 1) * up * size.x / maxf(1, size.y), (1 - p.y * 2) * up, -far)

## The track. u: how many places away from the front, -3 to 3
func _track(u: float) -> Vector3:
	var n := riders.size()
	var angle := u / n * TAU
	var k := cos(angle)
	var share := box.size.y / maxf(1, size.y)
	var near := clampf(TALL / maxf(0.02, share * 2 * tan(deg_to_rad(FOV) / 2)), 4.5, 26)
	var foot := Vector2(box.get_center().x / maxf(1, size.x), box.end.y / maxf(1, size.y))
	var tall := size.y > size.x
	# As long as the locker is closed the ring is so small that everyone is hidden behind the one in front
	var far := near + 6.4 * spread * (1 - k)
	# Who is further behind stands closer to the middle, so that everyone can be seen between the two in front of them
	var reach := (0.42 if tall else 0.262) * spread * lerpf(1.0, 0.74 if tall else 0.45, smoothstep(0.5, 1.5, 1 - k))
	var high := lerpf(foot.y, 0.3 if tall else 0.42, spread * smoothstep(0.0, 2.0, 1 - k))
	var p := Vector2(foot.x + sin(angle) * reach, high)
	return _out(p, far)

func _ride(r: Rider, n: int, dt: float) -> void:
	var u := wrapf(n - at, -riders.size() / 2.0, riders.size() / 2.0)
	var p := _track(u)
	r.push += (-r.squash * 160 - r.push * 14) * minf(dt, 0.033)
	r.squash += r.push * minf(dt, 0.033)
	var here := 1.0 if r == _front() else smoothstep(0.0, 1.0, wide * 1.3 - absf(u) * 0.1)
	r.spot.visible = here > 0.02
	r.spot.scale = Vector3.ONE * maxf(here, 0.02)
	# In the start menu it stands on the ground. In the locker its disc comes out of it and lifts it up.
	var up_there := smoothstep(0.0, 0.5, spread)
	r.disc.visible = up_there > 0.01
	r.disc.scale = Vector3.ONE * maxf(up_there, 0.01) * Bodies.U # the same in every direction, or else its black line grows into a tall bar
	for part: MeshInstance3D in r.disc.get_meta("parts").values():
		part.set_instance_shader_parameter("rim", 0.036 * up_there)
	r.spot.position = p + Vector3(0, sin(time * 0.9 + n * 1.7) * 0.045 * up_there + r.squash * 0.5 * up_there, 0)
	# Everything follows the speed of the whole ring, not of one disc: they lean a little into the flight, all alike
	r.spot.rotation = Vector3(0.17 * up_there, 0, flight * LEAN * up_there)
	# They always look out to you and turn only a little with the ring
	r.yaw = -sin(u / riders.size() * TAU) * 0.4 - flight * 0.2 + sin(time * 0.4 + n) * 0.1
	r.actor.surf = absf(flight) * 0.75
	r.actor.move(dt, Vector2(-flight * 0.5, 0), r.yaw)
	r.actor.stand(Vector3(0, r.squash * 0.2, 0), r.yaw, Bodies.U, 0.0)
	r.actor.node.scale.y *= 1 + r.squash * 0.9
	if r.spot.visible:
		r.shadow.show_spots(r.actor.touches(Bodies.U))
		var up := r.spot.basis.y.normalized()
		Field.on_ground(r.actor.node, Plane(up, up.dot(r.spot.position)))
	# Who waits far behind stands in the evening light
	var dusk := clampf((1 - cos(u / riders.size() * TAU)) * 0.24 - 0.08, 0, 0.4)
	var tone := Color(0.8, 0.76, 0.88, 0.94) if not r.free else Color(1, 1, 1, 0)
	if dusk > 0.02:
		tone = Color(Color("#3a2c78").lerp(Color(tone, 1), 1 - dusk) if not r.free else Color("#3a2c78"), maxf(tone.a, snappedf(dusk, 0.02)))
	Field.dye(r.actor.node, tone)
