extends Node
## Shows the things of clay that stand on the pages: godot res://tools/props.tscn -- out=/tmp/a.png title medal:Gold:0.4 tape:0.3
func _ready() -> void:
	var out := "/tmp/props.png"
	var back := ColorRect.new()
	back.color = Color("#2e285f")
	back.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(back)
	add_child(Portraits.new())
	var at := Vector2(10, 10)
	var tall := 0.0
	var ranks: Array = ["Iron", "Bronze", "Silver", "Gold", "Platinum", "Emerald", "Diamond", "Master", "Grandmaster", "Challenger"]
	var tones: Array = ["#55526a", "#8a4c2c", "#7589a8", "#f6cf69", "#7fe6d8", "#4fe39a", "#a8ccff", "#dba6ff", "#ff8d86", "#7fe9ff"]
	for a in OS.get_cmdline_user_args():
		if a.begins_with("out="):
			out = a.substr(4)
			continue
		var w := a.split(":")
		var size: Vector2 = {"title": Vector2(760, 210), "medal": Vector2(330, 330), "tape": Vector2(420, 170), "ring": Vector2(300, 300), "eyes": Vector2(960, 157)}.get(w[0], Vector2(150, 150))
		if at.x + size.x > get_viewport().get_visible_rect().size.x:
			at = Vector2(10, at.y + tall)
			tall = 0
		if w[0] in Prop.WIDE:
			var o := Prop.new(w[0])
			o.position = at
			o.size = size
			add_child(o)
			var i := ranks.find(w[1]) if w.size() > 1 else 0
			o.fill(Vector2(1.08, 1.08), [w[1], float(w[2]), ranks[i + 1] if i < 9 else "", tones[i]] if w[0] == "medal" else [float(w[1])] if w[0] == "tape" else ["#78f6df"] if w[0] == "ring" else [0])
		else:
			var p := TextureRect.new()
			p.draw.connect(func() -> void:
				var one := Portraits.picture(a.trim_suffix("*"), 157 if w[0] == "eyes" else 75, a.ends_with("*"), p)
				if p.texture != one:
					p.texture = one)
			p.position = at
			p.size = size
			add_child(p)
		at.x += size.x
		tall = maxf(tall, size.y)
	for i in 8:
		await get_tree().process_frame
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(out)
	get_tree().quit()
