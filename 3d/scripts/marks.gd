class_name Marks
extends Control
## Everything that is written over the field: life bars, numbers and the names of the bosses.

const BACK := Color("#322d54")
const LOST: Array[Color] = [Color("#fff4cf"), Color("#ffc457"), Color("#ff8a3d"), Color("#d8433f"), Color("#8c1f3b")]
const PALE := Color("#f4e9ff")

var rig: Rig
var now := {}
var night := ColorRect.new()

func _init() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	var paint := ShaderMaterial.new()
	paint.shader = load("res://shaders/night.gdshader")
	night.material = paint
	night.show_behind_parent = true
	night.set_anchors_preset(Control.PRESET_FULL_RECT)
	night.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(night)

func show_moment(moment: Dictionary) -> void:
	now = moment
	queue_redraw()

func _spot(p: Array) -> Vector2:
	return rig.spot(Vector3(p[0], p[1], p[2]))

func _draw() -> void:
	if now.is_empty():
		return
	var unit := rig.point_size()
	night.visible = now.dark > 0
	if night.visible:
		var mid := rig.spot(Vector3(now.me.x, 0.4, now.me.z))
		night.material.set_shader_parameter("middle", mid)
		night.material.set_shader_parameter("reach", now.dark / Bodies.U * unit)
	for t: Dictionary in now.tags:
		_tag(t, unit)
	for b: Dictionary in now.bars:
		_bar(b, clampf(unit, 0.8, 2.2))
	for w: Dictionary in now.words:
		_word(w, unit)

func _word(w: Dictionary, unit: float) -> void:
	var size := maxi(9, roundi(w.size * clampf(unit, 0.85, 2)))
	var font := Look.font(700)
	var p := _spot(w.p)
	var c := Color(w.c as String)
	c.a *= w.a
	var ink := Look.INK
	ink.a = w.a
	var wide := font.get_string_size(w.text, HORIZONTAL_ALIGNMENT_LEFT, -1, size).x
	p.x -= wide / 2
	draw_string_outline(font, p, w.text, HORIZONTAL_ALIGNMENT_LEFT, -1, size, maxi(4, roundi(size * 0.32)), ink)
	draw_string(font, p, w.text, HORIZONTAL_ALIGNMENT_LEFT, -1, size, c)

# Follows bar() in phase-shift/life.js
func _bar(b: Dictionary, k: float) -> void:
	var s: Dictionary = b.life
	var w: float = b.w * k
	var h: float = b.h * k
	var p := _spot(b.p)
	var line := (2.4 if b.has("me") else 2.0) * k
	var share_of := float(b.max) / maxf(b.max, b.hp + b.guard)
	var left: float = p.x - w / 2 + (sin(s.flash * 31) * s.flash * s.flash * 2.6 * k if s.flash > 0 else 0.0)
	var px := func(share: float) -> float: return w * clampf(share * share_of, 0, 1)
	draw_rect(Rect2(left - line, p.y - line, w + line * 2, h + line * 2), Look.INK)
	draw_rect(Rect2(left, p.y, w, h), BACK)
	var life: float = px.call(s.now)
	var pop: float = clampf((s.flash - 0.5) / 0.5, 0, 1) * minf(3 * k, h * 0.28) if s.strong else 0.0
	if s.old > s.now:
		var old: float = px.call(s.old)
		if pop > 0.2:
			draw_rect(Rect2(left + life - line, p.y - pop - line, old - life + 2 * line, h + 2 * pop + 2 * line), Look.INK)
		if s.strong:
			for i in 5:
				var to: float = px.call(s.old - (s.old - s.now) * i / 5.0)
				draw_rect(Rect2(left + life, p.y - pop, to - life, h + 2 * pop), LOST[4 - i])
			var white := clampf((s.flash - 0.74) / 0.26, 0, 1)
			if white > 0:
				draw_rect(Rect2(left + life, p.y - pop, old - life, h + 2 * pop), Color(1, 1, 1, white))
		else:
			draw_rect(Rect2(left + life, p.y, old - life, h), PALE)
	draw_rect(Rect2(left, p.y, life, h), Color(b.c as String))
	draw_rect(Rect2(left, p.y, life, h * 0.34), Color(1, 1, 1, 0.3))
	if s.glow > 0 and s.get("from", s.now) < s.now:
		var from: float = px.call(s.from)
		draw_rect(Rect2(left + from, p.y, life - from, h), Color(1, 1, 1, 0.75 * s.glow))
	var end := life
	if b.guard > 0:
		end = minf(w, life + w * b.guard / maxf(b.max, b.hp + b.guard))
		draw_rect(Rect2(left + life, p.y, end - life, h), Color("#eef6ff"))
	if b.has("me"):
		var all: float = maxf(b.max, b.hp + b.guard)
		for m: Array in [[100, 0.9, 0.5], [1000, 1.9, 1.0]]:
			var far: float = w * m[0] / all
			if far < 3.1 * k:
				continue
			var i := 1
			while i * far < end - 1:
				if m[0] > 100 or i % 10:
					draw_rect(Rect2(left + i * far - m[1] * k / 2, p.y, m[1] * k, h * m[2]), Look.INK)
				i += 1
		if b.slow > 0:
			draw_rect(Rect2(left, p.y + h + line + 1.5 * k, w * b.slow, 2.5 * k), Color("#9fe4ff"))
		# your level, left of the bar
		var box := 17.0 * k
		var at := Vector2(left - box * 0.62, p.y + h / 2)
		draw_circle(at, box * 0.62, Look.INK, true, -1, true)
		draw_circle(at, box * 0.62 - line * 0.9, Color("#3b3570"), true, -1, true)
		var font := Look.font(700)
		var size := roundi(11.5 * k)
		var text := str(int(b.level))
		var wide := font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, size).x
		draw_string(font, at + Vector2(-wide / 2, size * 0.36), text, HORIZONTAL_ALIGNMENT_LEFT, -1, size, Color.WHITE)
	for i in int(b.get("dots", 0)):
		var at := Vector2(left + (3 + i * 8) * k, p.y - 6.5 * k)
		draw_circle(at, 4 * k, Look.INK, true, -1, true)
		draw_circle(at, 2.5 * k, Look.GOLD, true, -1, true)

# The name of a boss lies on the ground, in front of its life ring
func _tag(t: Dictionary, unit: float) -> void:
	if t.a < 0.01 or t.text == "":
		return
	var font := Look.font(700)
	var size := 48
	var high := clampf(15.0, 12.0 / unit, 24) * Bodies.U # how large the letters are in the world
	var k := high / size
	var gap := 0.06 * size
	var wide := -gap
	for ch: String in t.text:
		wide += font.get_string_size(ch, HORIZONTAL_ALIGNMENT_LEFT, -1, size).x + gap
	var r: float = t.r + high * 0.8
	var a := PI / 2 + wide * k / r / 2 # from the left to the right in front of it
	var c := Color(t.c as String)
	c.a = t.a
	var ink := Look.INK
	ink.a = t.a
	var glyphs := []
	for ch: String in t.text:
		var w := font.get_string_size(ch, HORIZONTAL_ALIGNMENT_LEFT, -1, size).x
		var mid := a - w * k / r / 2
		var o := Vector3(t.x + cos(mid) * r, 0.03, t.z + sin(mid) * r)
		var along := Vector3(sin(mid), 0, -cos(mid))
		var out := Vector3(cos(mid), 0, sin(mid))
		var p := rig.spot(o)
		var x := (rig.spot(o + along * 0.25) - p) / 0.25 * k
		var y := (rig.spot(o + out * 0.25) - p) / 0.25 * k
		glyphs.append([Transform2D(x, y, p), ch, w])
		a -= (w + gap) * k / r
	for step in 2:
		for g: Array in glyphs:
			draw_set_transform_matrix(g[0])
			if step == 0:
				draw_string_outline(font, Vector2(-g[2] / 2, size * 0.36), g[1], HORIZONTAL_ALIGNMENT_LEFT, -1, size, 17, ink)
			else:
				draw_string(font, Vector2(-g[2] / 2, size * 0.36), g[1], HORIZONTAL_ALIGNMENT_LEFT, -1, size, c)
	draw_set_transform_matrix(Transform2D())
