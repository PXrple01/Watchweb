class_name Draw
extends RefCounted
## Draws boxes with round corners, soft shadows, gradients, letters and drawings the way a browser does.

static var _boxes := {}
static var _rounds := {}

static func colour(text: String) -> Color:
	if text.begins_with("rgba"):
		var n := text.substr(5, text.length() - 6).split(",")
		return Color(float(n[0]) / 255, float(n[1]) / 255, float(n[2]) / 255, float(n[3]))
	return Color(text)

static func _corner(r: Variant, i: int) -> float:
	return r[i] if r is Array else r

static func _style(r: Variant, what: String) -> StyleBoxFlat:
	var key := what + str(r)
	if _boxes.has(key):
		return _boxes[key]
	if _boxes.size() > 1500:
		_boxes.clear()
	var s := StyleBoxFlat.new()
	s.corner_radius_top_left = roundi(_corner(r, 0))
	s.corner_radius_top_right = roundi(_corner(r, 1))
	s.corner_radius_bottom_right = roundi(_corner(r, 2))
	s.corner_radius_bottom_left = roundi(_corner(r, 3))
	s.corner_detail = clampi(roundi(maxf(maxf(_corner(r, 0), _corner(r, 1)), maxf(_corner(r, 2), _corner(r, 3))) / 1.6), 3, 16)
	s.anti_aliasing_size = 0.8
	_boxes[key] = s
	return s

static func box(on: CanvasItem, c: Array, tone: Color) -> void:
	if tone.a <= 0:
		return
	if c[5] is float and c[5] < 0.5:
		on.draw_rect(Rect2(c[1], c[2], c[3], c[4]), tone)
		return
	var s := _style(c[5], "box" + str(c[6]))
	s.bg_color = tone
	on.draw_style_box(s, Rect2(c[1], c[2], c[3], c[4]))

## A piece of clay: [11, x, y, w, h, corners, colour, line, how thick, kind, which one]. The numbers go to shaders/clay.gdshader.
static func clay(on: CanvasItem, c: Array, clips: Array) -> void:
	var w: float = c[3]
	var h: float = c[4]
	if w < 1 or h < 1 or w > 4095 or h > 4095:
		return
	var tone := Color(c[6] as String)
	var from := Vector2(c[1], c[2])
	var room: float = c[7] + clampf(minf(w, h) * 0.22, 3, 22) * 1.5 + 4 if c[7] > 0 else 2.0
	var points := PackedVector2Array([from - Vector2(room, room), from + Vector2(w + room, -room), from + Vector2(w + room, h + room + c[8]), from + Vector2(-room, h + room + c[8])])
	if clips:
		points = cut(points, clips)
	if points.size() < 3:
		return
	var packed := Color(w * 4096 + h, tone.r8 * 65536 + tone.g8 * 256 + tone.b8, roundf(c[5]) + roundf(c[7] * 2) * 128 + roundf(c[8]) * 2048 + c[9] * 32768 + c[10] * 262144, 1)
	var places := PackedVector2Array()
	for p in points:
		places.append(p - from + Vector2(8192, 8192))
	var index := PackedInt32Array()
	for i in range(1, points.size() - 1):
		index.append_array([0, i, i + 1])
	RenderingServer.canvas_item_add_triangle_array(on.get_canvas_item(), index, points, _one(packed, points.size()), places)

## A roll of clay from one place to another: [13, x, y, x, y, how thick, colour]
static func rope(on: CanvasItem, c: Array) -> void:
	var from := Vector2(c[1], c[2])
	var to := Vector2(c[3], c[4])
	var h := roundf(c[5])
	var w := roundf(from.distance_to(to) + h)
	if w < 2 or w > 4095:
		return
	var tone := Color(c[6] as String)
	var turn := (to - from).angle()
	var along := (to - from).normalized()
	var down := Vector2(-along.y, along.x)
	var room := 12.0
	var points := PackedVector2Array()
	var places := PackedVector2Array()
	for p: Vector2 in [Vector2(-room, -room), Vector2(w + room, -room), Vector2(w + room, h + room), Vector2(-room, h + room)]:
		points.append(from + along * (p.x - h / 2) + down * (p.y - h / 2))
		places.append(p + Vector2(8192, 8192))
	# Which way it points goes along instead of its number, so that the light still comes from the upper left
	var packed := Color(w * 4096 + h, tone.r8 * 65536 + tone.g8 * 256 + tone.b8, floorf(h / 2) + 7 * 128 + 4 * 32768 + posmod(roundi(turn / TAU * 64), 64) * 262144, 1)
	RenderingServer.canvas_item_add_triangle_array(on.get_canvas_item(), PackedInt32Array([0, 1, 2, 0, 2, 3]), points, _one(packed, 4), places)

## A line all around on the inside of the box: [2, x, y, w, h, corners, how wide, colour]
static func ring(on: CanvasItem, c: Array) -> void:
	var s := _style(c[5], "ring%s%s" % [c[6], c[7]])
	s.draw_center = false
	s.border_color = Color(c[7] as String)
	# Styles only know whole numbers, so thin lines are drawn larger and brought back
	var wide: float = c[6]
	var k := 1.0
	if absf(wide - roundf(wide)) > 0.05 and wide < 4:
		k = roundf(wide * 2) / 2 / wide
	if k != 1.0 or absf(wide - roundf(wide)) > 0.05:
		_line(on, outline(c), wide, s.border_color)
		return
	s.set_border_width_all(roundi(wide))
	on.draw_style_box(s, Rect2(c[1], c[2], c[3], c[4]))

static func _line(on: CanvasItem, points: PackedVector2Array, wide: float, tone: Color) -> void:
	var inner := inset(points, wide / 2)
	inner.append(inner[0])
	on.draw_polyline(inner, tone, wide, true)

## The points of a box with round corners, always the same way around
static func outline(c: Array) -> PackedVector2Array:
	var points := PackedVector2Array()
	var x: float = c[1]
	var y: float = c[2]
	var w: float = c[3]
	var h: float = c[4]
	for i in 4:
		var r := minf(_corner(c[5], i), minf(w, h) / 2)
		var mid := Vector2(x + r if i in [0, 3] else x + w - r, y + r if i < 2 else y + h - r)
		if r < 0.5:
			points.append(Vector2(x if i in [0, 3] else x + w, y if i < 2 else y + h))
			continue
		var n := clampi(ceili(r / 1.8), 3, 14)
		for j in n + 1:
			var a := PI + i * PI / 2 + PI / 2 * j / n
			points.append(mid + Vector2(cos(a), sin(a)) * r)
	return points

## Only what lies inside of all of these: boxes [x, y, w, h, corners] or rows of points
static func cut(points: PackedVector2Array, clips: Array) -> PackedVector2Array:
	for c: Array in clips:
		var other := PackedVector2Array()
		if c[0] is Array:
			for p: Array in c:
				other.append(Vector2(p[0], p[1]))
		else:
			other = outline([0, c[0], c[1], c[2], c[3], c[4]])
		var left := Geometry2D.intersect_polygons(points, other)
		if not left:
			return PackedVector2Array()
		points = left[0]
	return points

static func _side(points: PackedVector2Array) -> float:
	var sum := 0.0
	for i in points.size():
		var a := points[i]
		var b := points[(i + 1) % points.size()]
		sum += a.x * b.y - b.x * a.y
	return 1.0 if sum > 0 else -1.0

## Moves the edge inwards
static func inset(points: PackedVector2Array, far: float) -> PackedVector2Array:
	var out := PackedVector2Array()
	var n := points.size()
	var side := _side(points)
	for i in n:
		var a := (points[i] - points[(i - 1 + n) % n]).normalized()
		var b := (points[(i + 1) % n] - points[i]).normalized()
		var q := (a + b).normalized() if a.dot(b) > -0.99 else a
		var up := Vector2(-q.y, q.x) * side
		out.append(points[i] + up * far / maxf(0.35, up.dot(Vector2(-b.y, b.x) * side)))
	return out

## A shape without holes and dents, with a soft edge. tones: one colour for each point, or one for all
static func mesh(on: CanvasItem, points: PackedVector2Array, tones: PackedColorArray, spots := PackedVector2Array(), picture: Texture2D = null, shift := Callable()) -> void:
	var n := points.size()
	if n < 3:
		return
	var edge := 0.5 / maxf(0.5, Pages.sharp)
	var inner := inset(points, edge)
	var outer := inset(points, -edge)
	var all := PackedVector2Array(inner)
	all.append_array(outer)
	var dye := PackedColorArray(tones)
	for t in tones:
		dye.append(Color(t.r, t.g, t.b, 0))
	var index := PackedInt32Array()
	for i in range(1, n - 1):
		index.append_array([0, i, i + 1])
	for i in n:
		var j := (i + 1) % n
		index.append_array([i, j, n + j, i, n + j, n + i])
	if shift.is_valid():
		spots = PackedVector2Array()
		for p in all:
			spots.append(shift.call(p))
	RenderingServer.canvas_item_add_triangle_array(on.get_canvas_item(), index, all, dye, spots, PackedInt32Array(), PackedFloat32Array(), picture.get_rid() if picture else RID())

static func _one(tone: Color, n: int) -> PackedColorArray:
	var row := PackedColorArray()
	row.resize(n)
	row.fill(tone)
	return row

static func fill(on: CanvasItem, points: PackedVector2Array, tone: Color) -> void:
	if points.size() < 3 or tone.a <= 0:
		return
	if _dented(points):
		on.draw_colored_polygon(points, tone)
		return
	mesh(on, points, _one(tone, points.size()))

static func _dented(points: PackedVector2Array) -> bool:
	var side := _side(points)
	var n := points.size()
	for i in n:
		var a := points[(i + 1) % n] - points[i]
		var b := points[(i + 2) % n] - points[(i + 1) % n]
		if a.cross(b) * side < -0.05:
			return true
	return false

static func image(on: CanvasItem, points: PackedVector2Array, where: Rect2, picture: Texture2D) -> void:
	if points.size() < 3 or not picture:
		return
	mesh(on, points, _one(Color.WHITE, points.size()), PackedVector2Array(), picture, func(p: Vector2) -> Vector2: return (p - where.position) / where.size)

## g: [round, x0, y0, x1, y1, [[place, colour], ...]] with places as shares of the box
static func blend(on: CanvasItem, points: PackedVector2Array, where: Rect2, g: Array) -> void:
	if points.size() < 3:
		return
	var stops: Array = g[5]
	if g[0] > 0:
		var key := str(stops)
		if not _rounds.has(key):
			var ramp := Gradient.new()
			ramp.offsets = PackedFloat32Array(stops.map(func(s: Array) -> float: return clampf(s[0], 0, 1)))
			ramp.colors = PackedColorArray(stops.map(func(s: Array) -> Color: return Color(s[1] as String)))
			var t := GradientTexture2D.new()
			t.gradient = ramp
			t.width = 256
			t.height = 256
			t.fill = GradientTexture2D.FILL_RADIAL
			t.fill_from = Vector2(0.5, 0.5)
			t.fill_to = Vector2(1, 0.5)
			_rounds[key] = t
		var mid := where.position + Vector2(g[1], g[2]) * where.size
		var far := Vector2(g[3], g[4]) * where.size
		mesh(on, points, _one(Color.WHITE, points.size()), PackedVector2Array(), _rounds[key], func(p: Vector2) -> Vector2: return Vector2(0.5, 0.5) + (p - mid) / far * 0.5)
		return
	# Cut into bands, one between every two colours
	var from := where.position + Vector2(g[1], g[2]) * where.size
	var way := where.position + Vector2(g[3], g[4]) * where.size - from
	var long := way.length_squared()
	var far_off := way.normalized() * 9999
	var across := Vector2(-way.y, way.x).normalized() * 9999
	for i in stops.size() + 1:
		var a: float = stops[i - 1][0] if i > 0 else -99.0
		var b: float = stops[i][0] if i < stops.size() else 99.0
		if b - a < 0.0001:
			continue
		var c0 := Color(stops[maxi(0, i - 1)][1] as String)
		var c1 := Color(stops[mini(i, stops.size() - 1)][1] as String)
		if c0.a <= 0 and c1.a <= 0:
			continue
		var band := points
		if i > 0 or stops.size() > 0:
			var p0 := from + way * a if i > 0 else from - far_off
			var p1 := from + way * b if i < stops.size() else from + far_off
			var parts := Geometry2D.intersect_polygons(points, PackedVector2Array([p0 - across, p1 - across, p1 + across, p0 + across]))
			if not parts:
				continue
			band = parts[0]
		var tones := PackedColorArray()
		for p in band:
			var t := (p - from).dot(way) / long
			tones.append(c0.lerp(c1, clampf((t - a) / (b - a), 0, 1)) if i > 0 and i < stops.size() else c0)
		# no soft edge between two bands, otherwise you would see a line there
		var index := PackedInt32Array()
		for j in range(1, band.size() - 1):
			index.append_array([0, j, j + 1])
		if index:
			RenderingServer.canvas_item_add_triangle_array(on.get_canvas_item(), index, band, tones)
	# The soft edge of the whole shape
	var rim := PackedColorArray()
	for p in points:
		rim.append(_tone(stops, (p - from).dot(way) / long))
	var edge := 0.6 / maxf(0.5, Pages.sharp)
	var outer := inset(points, -edge)
	var n := points.size()
	var all := PackedVector2Array(points)
	all.append_array(outer)
	var row := PackedColorArray(rim)
	for c in rim:
		row.append(Color(c.r, c.g, c.b, 0))
	var list := PackedInt32Array()
	for i in n:
		var j := (i + 1) % n
		list.append_array([i, j, n + j, i, n + j, n + i])
	RenderingServer.canvas_item_add_triangle_array(on.get_canvas_item(), list, all, row)

static func _tone(stops: Array, t: float) -> Color:
	if t <= stops[0][0]:
		return Color(stops[0][1] as String)
	for i in range(1, stops.size()):
		if t <= stops[i][0]:
			return Color(stops[i - 1][1] as String).lerp(Color(stops[i][1] as String), (t - stops[i - 1][0]) / maxf(0.0001, stops[i][0] - stops[i - 1][0]))
	return Color(stops[-1][1] as String)

## A soft shadow around the box, or along its inner edge: [3, x, y, w, h, corners, blur, colour, how far inside]
static func haze(on: CanvasItem, c: Array) -> void:
	var tone := Color(c[7] as String)
	var blur: float = c[6]
	if c[8] > 0:
		var a: float = maxf(0, c[8] - blur / 2)
		var b: float = c[8] + blur / 2
		var from := outline(c)
		var steps := 6
		var last := from
		var old := tone
		for i in steps + 1:
			var far := a + (b - a) * i / steps
			var next := inset(from, far) if far > 0 else from
			var now := tone
			now.a *= 1 - smoothstep(0, 1, float(i) / steps)
			var all := PackedVector2Array(last)
			all.append_array(next)
			var tones := _one(old, last.size())
			tones.append_array(_one(now, next.size()))
			var index := PackedInt32Array()
			var n := from.size()
			for j in n:
				var k := (j + 1) % n
				index.append_array([j, k, n + k, j, n + k, n + j])
			RenderingServer.canvas_item_add_triangle_array(on.get_canvas_item(), index, all, tones)
			last = next
			old = now
		return
	var s := _style(c[5], "haze%s%s" % [blur, c[7]])
	s.draw_center = false
	s.shadow_size = maxi(1, roundi(blur * 0.8))
	s.shadow_color = Color(tone.r, tone.g, tone.b, tone.a * 0.55)
	on.draw_style_box(s, Rect2(c[1], c[2], c[3], c[4]))

## Where every letter of a line stands, for size 1. Godot itself puts small letters on whole points, which looks uneven.
static var _rows := {}
static func _letters(font: Font, words: String) -> Array:
	var key := str(font.get_instance_id()) + words
	if not _rows.has(key):
		if _rows.size() > 6000:
			_rows.clear()
		var line := TextLine.new()
		line.add_string(words, font, 200)
		var out: Array = []
		var x := 0.0
		for g: Dictionary in TextServerManager.get_primary_interface().shaped_text_get_glyphs(line.get_rid()):
			for i: int in g.repeat:
				if g.index > 0:
					out.append([g.font_rid, g.index, (x + g.offset.x) / 200, g.start])
				x += g.advance
		_rows[key] = out
	return _rows[key]

## [4, x, y, text, size, weight, slanted, colour, black line, places of the letters]
static func text(on: CanvasItem, c: Array) -> void:
	var font := Look.font(int(c[5]), c[6] > 0)
	var size: float = c[4]
	if size < 1:
		return
	# Godot only knows whole sizes, so the rest is done by stretching, with letters that are made exactly for it
	var whole := maxi(1, roundi(size))
	var k := size / whole
	var fine := k * Pages.sharp
	var tone := Color(c[7] as String)
	on.draw_set_transform(Vector2(c[1], c[2]), 0, Vector2(k, k))
	var ink := Look.INK
	ink.a = tone.a
	var line := maxi(1, roundi(whole * 0.3)) # Godot counts four for one point on each side
	var ts := TextServerManager.get_primary_interface()
	var here := on.get_canvas_item()
	var row := _letters(font, c[3])
	var far: Array = c[9] if c.size() > 9 else []
	for black: bool in [true, false] if c[8] > 0 else [false]:
		for g: Array in row:
			var at := Vector2(far[g[3]] / k if far else g[2] * whole, 0)
			if black:
				ts.font_draw_glyph_outline(g[0], here, whole, line, at, g[1], ink, fine)
			else:
				ts.font_draw_glyph(g[0], here, whole, at, g[1], tone, fine)
	on.draw_set_transform(Vector2.ZERO)

## A drawing as a picture, sharp enough for how large it is shown
static func drawing(id: int, w: float, h: float) -> Texture2D:
	var a: Array = Pages.art.get(id, [])
	if not a:
		return null
	var want: float = clampf(maxf(w / a[1], h / a[2]) * Pages.sharp * 1.15, 0.05, 2400 / maxf(a[1], a[2]))
	for t: Array in a[3]: # the same sign can be on a page in several sizes, so none of them may be thrown away
		if t[1] >= want * 0.86 and t[1] <= want * 2.2:
			return t[0]
	var image := Image.new()
	if image.load_svg_from_string(a[0], want) != OK or image.is_empty():
		return null
	image.fix_alpha_edges()
	image.generate_mipmaps()
	if a[3].size() > 7:
		a[3].pop_front()
	a[3].append([ImageTexture.create_from_image(image), want])
	return a[3][-1][0]
