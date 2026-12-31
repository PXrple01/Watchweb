class_name Look
extends RefCounted
## Colours and letters that everything on the screen shares.

const INK := Color("#05050c")
const BAR := Color("#262350")
const MINT := Color("#78f6df")
const LILAC := Color("#c6a9ff")
const GOLD := Color("#ffdc94")
const SOFT := Color("#d0cce8")
const DEEP := Color("#17152f")

static var _fonts := {}

## Manrope in one thickness. The digits all have the same width, so that numbers do not jump.
static func font(weight := 700, italic := false) -> Font:
	var key := weight * 2 + int(italic)
	if not _fonts.has(key):
		var f := FontVariation.new()
		var file: FontFile = load("res://fonts/manrope.woff2")
		file.hinting = TextServer.HINTING_NONE # every letter exactly where it belongs, also small ones
		file.subpixel_positioning = TextServer.SUBPIXEL_POSITIONING_ONE_QUARTER
		f.base_font = file
		var signs: FontFile = load("res://fonts/signs.ttf") # star, dice and a few more that these letters do not have
		signs.hinting = TextServer.HINTING_NONE
		signs.allow_system_fallback = false
		f.fallbacks = [signs]
		var tag := TextServerManager.get_primary_interface()
		f.variation_opentype = {tag.name_to_tag("wght"): weight}
		f.opentype_features = {tag.name_to_tag("tnum"): 1}
		if italic:
			f.variation_transform = Transform2D(Vector2(1, 0.25), Vector2(0, 1), Vector2.ZERO)
		_fonts[key] = f
	return _fonts[key]
