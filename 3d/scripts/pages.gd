class_name Pages
extends Control
## The menus and the bars around the fight. rules/view.js lays them out like a browser and sends what there is
## to draw. Here every group is a node of its own, and only what is different is drawn again.

signal wrote(id: int, text: String)

static var sharp := 1.0 ## how many real points one point of the pages has
static var art := {} ## number: [drawing as text, width, height, picture, how large it was made]

static var surface: ShaderMaterial ## what makes clay out of boxes

var groups := {} ## name: Group
var spots := {} ## what lives on the pages: small stages, the large figure, the search field
var layers: Array[Control] = [] ## the bars, the shop, the menu
var strip := {} ## the boxes of the life bar

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(Portraits.new())
	for i in 3:
		var c := Control.new()
		c.mouse_filter = Control.MOUSE_FILTER_IGNORE
		layers.append(c)
		add_child(c)

static func key(v: Variant) -> String:
	return v if v is String else str(int(v))

## page: what rules/view.js has found out · small: moments for the small stages
func take(page: Dictionary, gauge: Variant, small: Dictionary, dt: float) -> void:
	for a: Array in page.art:
		art[int(a[0])] = [a[1], float(a[2]), float(a[3]), null, 0.0]
	for id: Variant in page.gone:
		var old: Group = groups.get(key(id))
		if old:
			groups.erase(key(id))
			old.leave(self)
	for id: String in page.set:
		if not groups.has(id):
			groups[id] = Group.new()
	for id: String in page.set:
		groups[id].build(page.set[id], self)
	for i in 3:
		var g: Group = groups.get("r%d" % i)
		if g and g.get_parent() != layers[i]:
			if g.get_parent():
				g.get_parent().remove_child(g)
			layers[i].add_child(g)
		layers[i].visible = ("r%d" % i) in page.on
	for m: Array in page.moves:
		var g: Group = groups.get(key(m[0]))
		if g:
			g.look(m[1], m.slice(2))
	for r: Array in page.rolls:
		var g: Group = groups.get(key(r[0]))
		if g:
			if r[1] >= 0:
				g.roll(r[1])
			else:
				g.stick(r[2])
	if gauge:
		strip = gauge
		if spots.has("canvas" + key(gauge.id)):
			spots["canvas" + key(gauge.id)].queue_redraw()
	for id: String in small:
		var s: Variant = spots.get("canvas" + id)
		if s is Small:
			s.show_moment(small[id], id, dt)

## Something that lives on a page. It stays the same when the page around it is drawn again.
func live(leaf: Leaf, c: Array) -> void:
	var what: String = c[5]
	var id := what + (key(c[6]) if what != "figure" else "")
	var node: Control = spots.get(id)
	if not node or not is_instance_valid(node):
		match what:
			"figure":
				node = Stand.new()
			"title", "medal", "tape", "ring":
				node = Prop.new(what)
			"search":
				node = _search(c)
			_:
				node = Gauge.new() if strip and key(strip.get("id", 0)) == key(c[6]) else Small.new()
		spots[id] = node
	if node is Gauge:
		node.pages = self
	if node.get_parent() != leaf:
		if node.get_parent():
			node.get_parent().remove_child(node)
		leaf.add_child(node)
	node.position = Vector2(c[1], c[2])
	node.size = Vector2(c[3], c[4])
	if node is Stand:
		# Room above and beside it for hats, jumps and the thick line
		node.position -= Vector2(0.2 * c[3], 0.3 * c[4])
		node.size *= Vector2(1.4, 1.7)
		node.show_figure(c[6], c[7] > 0, c[8])
	elif node is Prop:
		var room: Vector2 = {"title": Vector2(1.08, 2.2), "medal": Vector2(1.24, 1.24), "tape": Vector2(1.1, 1.34), "ring": Vector2(1.1, 1.1)}[what]
		node.position -= node.size * (room - Vector2.ONE) / 2
		node.size *= room
		node.fill(room, c[7])
	leaf.lives.append(id)

func drop(leaf: Leaf) -> void:
	for id: String in leaf.lives:
		var node: Variant = spots.get(id)
		if is_instance_valid(node) and node.get_parent() == leaf:
			leaf.remove_child(node)
			node.queue_free()
			spots.erase(id)
	leaf.lives.clear()

func _search(c: Array) -> LineEdit:
	var e := LineEdit.new()
	e.add_theme_font_override("font", Look.font(int(c[10])))
	e.add_theme_font_size_override("font_size", roundi(c[9]))
	e.add_theme_color_override("font_color", Color(c[12] as String))
	e.add_theme_color_override("font_placeholder_color", Color(Color(c[12] as String), 0.8))
	e.add_theme_color_override("caret_color", Color(c[12] as String))
	e.add_theme_constant_override("minimum_character_width", 0)
	for s: String in ["normal", "focus", "read_only"]:
		var none := StyleBoxEmpty.new()
		none.content_margin_left = c[11]
		none.content_margin_right = c[11]
		e.add_theme_stylebox_override(s, none)
	e.placeholder_text = c[8]
	e.text = c[7]
	e.context_menu_enabled = false
	e.text_changed.connect(func(text: String) -> void: wrote.emit(int(c[6]), text))
	return e

func writes() -> bool:
	return get_viewport().gui_get_focus_owner() is LineEdit

## A part of a page that can move, fade or scroll by itself
class Group:
	extends Control
	var base := Vector2.ZERO
	var share := Vector2.ZERO
	var dy := 0.0
	var inner: Control ## what scrolls
	var turned: Array = []

	func _init() -> void:
		mouse_filter = Control.MOUSE_FILTER_IGNORE

	func build(d: Dictionary, pages: Pages) -> void:
		base = Vector2(d.x, d.y)
		size = Vector2(d.w, d.h)
		share = size
		var to: Control = self
		if d.has("clip"):
			clip_contents = true
			if not inner:
				inner = Control.new()
				inner.mouse_filter = Control.MOUSE_FILTER_IGNORE
				add_child(inner)
			to = inner
			roll(d.roll)
		if d.has("ox"):
			pivot_offset = Vector2(d.ox, d.oy)
		look(d.o, d.get("t", []))
		# The same order as in the list. Leaves are used again.
		var old: Array[Node] = []
		for k in to.get_children():
			if k is Leaf:
				old.append(k)
		var at := 0
		for p: Variant in d.parts:
			var node: Control
			if p is Array:
				node = old.pop_front() if old else null
				if not node:
					node = Leaf.new()
					to.add_child(node)
				node.put(p, pages)
			else:
				var name_of := Pages.key(p)
				if not pages.groups.has(name_of):
					continue
				node = pages.groups[name_of]
				if node.get_parent() != to:
					if node.get_parent():
						node.get_parent().remove_child(node)
					to.add_child(node)
			to.move_child(node, at)
			at += 1
		for k: Leaf in old:
			pages.drop(k)
			k.queue_free()

	func look(alpha: float, t: Array) -> void:
		modulate.a = alpha
		visible = alpha > 0.004
		turned = t
		_place()

	func _place() -> void:
		if turned.size() < 7:
			position = base + Vector2(0, dy)
			return
		position = base + Vector2(turned[0] + turned[2] * share.x, turned[1] + turned[3] * share.y + dy)
		scale = Vector2(turned[4] if absf(turned[4]) > 0.0001 else 0.0001, turned[5] if absf(turned[5]) > 0.0001 else 0.0001)
		rotation = turned[6]

	func roll(y: float) -> void:
		if inner:
			inner.position.y = -y

	func stick(y: float) -> void:
		dy = y
		_place()

	func leave(pages: Pages) -> void:
		# Groups that are still needed somewhere else have been given to their new place already
		for k in (inner if inner else self).get_children():
			if k is Leaf:
				pages.drop(k)
		if get_parent():
			get_parent().remove_child(self)
		for id: String in pages.groups:
			var g: Group = pages.groups[id]
			if is_ancestor_of(g):
				g.get_parent().remove_child(g)
		queue_free()

## A row of things to draw. The numbers are the same as in rules/paint.js.
class Leaf:
	extends Control
	var list: Array = []
	var lives: Array[String] = []

	func _init() -> void:
		mouse_filter = Control.MOUSE_FILTER_IGNORE
		texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
		if not Pages.surface:
			Pages.surface = ShaderMaterial.new()
			Pages.surface.shader = load("res://shaders/clay.gdshader")
			var bumps := Image.create_from_data(128, 128, false, Image.FORMAT_RGBA8, FileAccess.get_file_as_bytes("res://models/dents.bin"))
			Pages.surface.set_shader_parameter("dents", ImageTexture.create_from_image(bumps))
		material = Pages.surface

	func put(rows: Array, pages: Pages) -> void:
		list = rows
		var before := lives.duplicate()
		lives.clear()
		for c: Array in rows:
			if c[0] == 9:
				pages.live(self, c)
		for id: String in before:
			if not id in lives and is_instance_valid(pages.spots.get(id)) and pages.spots[id].get_parent() == self:
				pages.spots[id].queue_free()
				pages.spots.erase(id)
		queue_redraw()

	## Tells Godot how large this is, so that it only leaves it out when it really cannot be seen.
	## Every control does this for itself just before it is drawn, so it has to be done after that.
	func _measure() -> void:
		var all := Rect2()
		var some := false
		for c: Array in list:
			var r := Rect2()
			match int(c[0]):
				4:
					var long: float = c[4] * String(c[3]).length()
					if c.size() > 9 and c[9]:
						long = maxf(long, c[9][-1] + c[4] * 2)
					r = Rect2(c[1] - c[4], c[2] - c[4] * 1.3, long + c[4] * 2, c[4] * 2)
				13:
					r = Rect2(c[1], c[2], c[3] - c[1], c[4] - c[2]).abs().grow(c[5] + 14)
				7:
					r = Rect2(c[1][0][0], c[1][0][1], 0, 0)
					for p: Array in c[1]:
						r = r.expand(Vector2(p[0], p[1]))
				8, 9:
					continue
				11:
					r = Rect2(c[1], c[2], c[3], c[4]).grow(c[7] + 40)
				10:
					r = Rect2(c[1], c[2], 0, 0).expand(Vector2(c[3], c[4])).grow(c[5])
				_:
					r = Rect2(c[1], c[2], c[3], c[4]).grow(c[6] + 2 if c[0] == 3 else 2.0)
			all = all.merge(r) if some else r
			some = true
		RenderingServer.canvas_item_set_custom_rect(get_canvas_item(), some, all)

	func _draw() -> void:
		_measure()
		var clips: Array = []
		for c: Array in list:
			match int(c[0]):
				0:
					if clips:
						Draw.fill(self, Draw.cut(Draw.outline(c), clips), Color(c[6] as String))
					else:
						Draw.box(self, c, Color(c[6] as String))
				1:
					Draw.blend(self, Draw.cut(Draw.outline(c), clips), Rect2(c[1], c[2], c[3], c[4]), c[6])
				2:
					Draw.ring(self, c)
				3:
					Draw.haze(self, c)
				4:
					Draw.text(self, c)
				5:
					var shape := Draw.cut(Draw.outline([0, c[1], c[2], c[3], c[4], c[6]]), clips)
					Draw.image(self, shape, Rect2(c[1], c[2], c[3], c[4]), Stickers.picture(c[5]))
				6:
					var t := Draw.drawing(int(c[5]), float(c[3]), float(c[4]))
					if t:
						draw_texture_rect(t, Rect2(c[1], c[2], c[3], c[4]), false)
				7:
					var points := PackedVector2Array()
					for p: Array in c[1]:
						points.append(Vector2(p[0], p[1]))
					draw_colored_polygon(points, Color(c[2] as String))
				8:
					clips = c[1]
				11:
					Draw.clay(self, c, clips)
				12:
					var one := Portraits.picture(c[5], minf(c[3], c[4]) if c[5].begins_with("eyes") else maxf(c[3], c[4]), c[6] > 0, self)
					if one:
						draw_texture_rect(one, Rect2(c[1], c[2], c[3], c[4]), false, Color(c[7] as String))
				13:
					Draw.rope(self, c)
				10:
					var a := Vector2(c[1], c[2])
					var b := Vector2(c[3], c[4])
					draw_line(a, b, Color(c[6] as String), c[5], true)
					draw_circle(a, c[5] / 2, Color(c[6] as String), true, -1, true)
					draw_circle(b, c[5] / 2, Color(c[6] as String), true, -1, true)

## The life bar below the field: the browser version says which boxes it is made of. Here it is a tray of clay
## with a roll in it, and a thin one for the way to the next level.
class Gauge:
	extends Control
	var tall := 1.18 ## a bit larger than in the browser, but not on a low window
	var pages: Pages
	func _init() -> void:
		mouse_filter = Control.MOUSE_FILTER_IGNORE
	func _ready() -> void:
		material = Pages.surface
	func _roll(r: Array, tone: String, line: float, kind: int) -> void:
		Draw.clay(self, [11, roundf(r[0]), roundf(r[1] * tall), roundf(r[2]), roundf(r[3] * tall), 30, tone, line, 0, kind, 5], [])
	func _draw() -> void:
		tall = 1.0 if get_viewport_rect().size.y <= 510 else 1.18
		var all: Array = pages.strip.get("rects", [])
		if all.size() < 3:
			return
		var tray: Array = all[1]
		for n in range(1, all.size()):
			var r: Array = all[n]
			var tone := Draw.colour(r[4])
			if n == 1:
				_roll(r, "#221b47", 3.5, 1)
			elif r[1] > 22: # the way to the next level
				if r[3] > 5:
					_roll([r[0] + 2, r[1] + 1, r[2] - 4, r[3] - 1], "#221b47", 2.5, 1)
				elif r[2] > 3:
					_roll([r[0], r[1], r[2], r[3] + 1], "#ffc65c", 0, 2)
			elif r[4] == "#ffffff4d" or tone.a < 0.02: # clay shines by itself
				continue
			elif r[3] > tray[3] - 1 and tone.a > 0.99 and r[2] > 3 and r[0] <= tray[0] + 3 and tone.v > 0.3:
				_roll(r, "#" + tone.to_html(false), 0, 2)
			else:
				var from := maxf(r[0], tray[0] + 2)
				draw_rect(Rect2(from, r[1] * tall, minf(r[0] + r[2], tray[0] + tray[2] - 2) - from, r[3] * tall), tone)
