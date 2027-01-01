class_name Rig
extends Camera3D
## The camera. It stands so far away that the whole field is always to be seen, with room for the world around it.

const TILT := 52.0 * PI / 180

var half := Vector2(12, 7.125) ## half of the field in the world
var free := Rect2(0, 0, 1, 1) ## the part of the window without the bars, as a share
var home := Vector3.ZERO
var far_off := 30.0
var lean := Vector2.ZERO
var push := 0.0 ## 0 to 1: an ultimate ability has just struck, and the camera leans in a little
var shake := 0.0
var time := 0.0
var film := 0.0 ## 1: it stands low in front of a boss that enters
var beat := 0.0 ## how long the film of a boss has been running
var side_way := 0.0 ## from which side it looks at the boss then
var foot := Vector2(0.7, 0.41) ## on the start menu: where the figure stands and how high it is, as parts of the window
var home_page := false ## the start menu is a picture of its own: the camera stands right above the ground
var low := 1.0 ## 0: the view of the game from above · 1: low in front of the field, for the menus

func _init() -> void:
	fov = 24
	near = 1
	far = 220
	rotation.x = -TILT

## Finds the place where the field fills the free part of the window
func frame(window: Vector2) -> void:
	var aspect := window.x / maxf(1, window.y)
	var up := tan(deg_to_rad(fov) / 2)
	var side := up * aspect
	var points: Array[Vector3] = []
	for x: float in [-half.x - 0.35, half.x + 0.35]:
		points.append(Vector3(x, 0, half.y + 0.35))
		points.append(Vector3(x, 0, -half.y - 0.35))
		points.append(Vector3(x, 1.0, -half.y)) # who stands at the back needs room for the head
	var low := 5.0
	var high := 190.0
	for i in 40:
		var d := (low + high) / 2
		var l := 1e9
		var r := -1e9
		var b := 1e9
		var t := -1e9
		for p in points:
			var q := p - Vector3(0, sin(TILT), cos(TILT)) * d
			var deep := -(q.y * sin(TILT) + q.z * cos(TILT))
			var y := (q.y * cos(TILT) - q.z * sin(TILT)) / deep / up
			var x := q.x / deep / side
			l = minf(l, x)
			r = maxf(r, x)
			b = minf(b, y)
			t = maxf(t, y)
		if r - l <= free.size.x * 2 and t - b <= free.size.y * 2:
			high = d
			# the middle of what is seen goes to the middle of the free part
			var mid := (t + b) / 2 - (1 - 2 * (free.position.y + free.size.y / 2))
			v_offset = 0
			home = Vector3(0, 0, -mid * up * d / sin(TILT))
		else:
			low = d
	far_off = high

## view: where the game wants to look, {x, y, k} in points of the rules, or nothing
## menu: the camera goes down and looks over the field into the land
func follow(view: Variant, size: Vector2, dt: float, drift: Vector2, menu: bool, calm: bool) -> void:
	time += dt
	low = float(menu) if calm else move_toward(low, float(menu), dt / (0.7 if menu else 0.4))
	lean = lean.lerp(drift, 1 - exp(-dt * 2.2))
	var at := home
	var d := far_off
	if view is Dictionary:
		var k: float = view.k
		var there := Vector3((view.x - size.x / 2) * Bodies.U, 0.4, (view.y - size.y / 2) * Bodies.U)
		var p := clampf((k - 1) / 0.75, 0, 1)
		at = home.lerp(there, clampf(p * 1.4, 0, 1) if k > 1 else 0.0)
		d = far_off / k
	d *= 1 - 0.03 * push
	film = view.get("film", 0.0) if view is Dictionary else 0.0
	at.x += lean.x
	at.z += lean.y
	if shake > 0:
		shake = maxf(0, shake - dt)
		at += Vector3(sin(time * 71), 0, cos(time * 63)) * shake * 0.35
	position = at + Vector3(0, sin(TILT), cos(TILT)) * d
	rotation = Vector3(-TILT, 0, 0)
	fov = 24
	h_offset = 0
	side_way = 0
	if film > 0 and view.who.wide == 0: # two of them are seen from above, or they would not fit
		_film(view, size)
	else:
		beat = 0
	if low > 0:
		var k := smoothstep(0.0, 1.0, low)
		var eye := Vector3(sin(time * 0.11) * 0.25, 3.4, half.y + 6.9)
		var to := eye.direction_to(Vector3(0, 1.5, -half.y + 1.1))
		if home_page:
			fov = 30
			h_offset = 0
			var off := 0.6 / (2 * tan(deg_to_rad(fov) / 2) * (foot.y * 0.5 + 0.055)) # so close that the black bar begins where the field ends
			position = Vector3(sin(time * 0.11) * 0.12, 0.8, half.y + off)
			var line := clampf(foot.x - foot.y * 0.5, 0.05, 0.6) # the end of the ground, half of the figure above its feet
			rotation = Vector3(-atan((1 - 2 * line) * tan(deg_to_rad(fov) / 2)), 0, 0)
			return
		position = position.lerp(eye, k)
		quaternion = quaternion.slerp(Quaternion(Basis.looking_at(to)), k)
		fov = lerpf(24, 34, k)

## who: {x, y, r, me}: where the boss stands, how large it is, and where you are
func _film(view: Dictionary, size: Vector2) -> void:
	var who: Dictionary = view.who
	if view.beat >= view.land and beat < view.land: # it lands, or bursts
		shake = 0.5
	beat = view.beat
	var window := get_viewport().get_visible_rect().size
	var up := tan(deg_to_rad(fov) / 2)
	var side := up * window.aspect()
	var tall: float = who.r * 3.0 * Bodies.U
	var wide := window.x > window.y # then the name has the left side for itself
	var d := maxf(tall / (1.05 * up), tall / ((0.8 if wide else 1.5) * side))
	var at := Vector3((who.x - size.x / 2) * Bodies.U, tall * 0.42, (who.y - size.y / 2) * Bodies.U)
	# Low in front of it, so that it looks huge. The camera never stands still: slowly around it, and closer and closer.
	var gone := clampf(beat / (3.3 if view.kind == "enter" else 1.7), 0, 1)
	var tilt := 0.3 if view.kind == "enter" else 0.4
	side_way = _beside(who, tall)
	side_way += signf(side_way) * lerpf(0.34, -0.06, gone)
	d *= lerpf(1.1, 0.74, gone)
	var to := Quaternion(Vector3.UP, side_way) * Quaternion(Vector3.RIGHT, -tilt)
	position = position.lerp(at + to * Vector3(0, 0, d), film)
	quaternion = quaternion.slerp(to, film)
	h_offset = -0.42 * side * d * film if wide else 0.0
	position += to * Vector3(sin(time * 71), cos(time * 63), 0) * shake * 0.3

## From which side the camera looks, so that your figure does not stand in the way: seen from there it has to be left or right of the boss
func _beside(who: Dictionary, tall: float) -> float:
	var me := Vector2(who.me.x - who.x, who.me.y - who.y) * Bodies.U
	var best := 0.0
	var most := -1.0
	for a: float in [-0.42, 0.42, -0.2, 0.2]:
		var off := minf(absf(me.x * cos(a) - me.y * sin(a)), tall)
		if off > most + 0.2:
			most = off
			best = a
	return best

## Where something of the world is in the window
func spot(p: Vector3) -> Vector2:
	return unproject_position(p)

## Which point of the field lies under a point of the window
func under(p: Vector2, size: Vector2) -> Vector2:
	var from := project_ray_origin(p)
	var way := project_ray_normal(p)
	if way.y > -0.01:
		way.y = -0.01
	var q := from - way * (from.y / way.y)
	return Vector2(q.x, q.z) / Bodies.U + size / 2

## How many points of the window one point of the rules has in the middle of the field
func point_size() -> float:
	return get_viewport().get_visible_rect().size.y / (2 * tan(deg_to_rad(fov) / 2) * maxf(1, far_off)) * Bodies.U
