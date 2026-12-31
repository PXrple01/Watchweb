extends Node
## Draws saved pages one after the other. Only for checks: res://tools/pages.tscn -- list=/file.json out=/folder
var list: Array = []
var args := {}

func _ready() -> void:
	for a in OS.get_cmdline_user_args():
		var at := a.find("=")
		args[a.left(at)] = a.substr(at + 1)
	list = JSON.parse_string(FileAccess.get_file_as_string(args.list))
	var back := ColorRect.new()
	back.color = Color("#17152f")
	back.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(back)
	var pages: Pages = null
	for p: Array in list:
		if pages:
			pages.queue_free()
		pages = Pages.new()
		add_child(pages)
		pages.take(p[3], null, {}, 0)
		for i in 4:
			await get_tree().process_frame
		if args.has("tree"):
			tell(pages, 0)
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png("%s/%s.png" % [args.out, p[0]])
	get_tree().quit()

func tell(n: Node, deep: int) -> void:
	if n is Control:
		print(" ".repeat(deep), n.get_class(), " ", n.position, " ", n.size, " ", n.scale, " ", n.modulate.a, " ", n.visible, " ", n.list.size() if n is Pages.Leaf else -1)
	for k in n.get_children():
		tell(k, deep + 1)
