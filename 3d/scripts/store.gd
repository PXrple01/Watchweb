class_name Store
extends RefCounted
## What stays when the game is closed. On a web page it is the same place as for the browser version,
## so your progress is there in both.

const FILE := "user://phase-shift.json"
const OWN := "user://window.cfg"
static var _own: ConfigFile
static var _task := -1 ## writes in the background

static func read() -> Dictionary:
	if OS.has_feature("web"):
		var text := str(JavaScriptBridge.eval("JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.startsWith('phase-shift.') && k!=='phase-shift.files')))", true))
		var all: Variant = JSON.parse_string(text)
		return all if all is Dictionary else {}
	if not FileAccess.file_exists(FILE):
		return {}
	var old: Variant = JSON.parse_string(FileAccess.get_file_as_string(FILE))
	return old if old is Dictionary else {}

## Writes while the game goes on, so that no picture waits for the disk. Answers false when the last time is not finished yet: ask again later.
static func keep(store: Dictionary) -> bool:
	if OS.has_feature("web"):
		write(store)
		return true
	if _task >= 0:
		if not WorkerThreadPool.is_task_completed(_task):
			return false
		WorkerThreadPool.wait_for_task_completion(_task)
	_task = WorkerThreadPool.add_task(_save.bind(JSON.stringify(store)), false, "save")
	return true

## Writes right now, for the moment before the game closes
static func write(store: Dictionary) -> void:
	if OS.has_feature("web"):
		JavaScriptBridge.eval("try { for (const [k,v] of Object.entries(%s)) localStorage.setItem(k,v) } catch {}" % JSON.stringify(store), true)
		return
	if _task >= 0:
		WorkerThreadPool.wait_for_task_completion(_task)
		_task = -1
	_save(JSON.stringify(store))

static func _save(text: String) -> void:
	# First next to the old one, so that nothing is lost if the computer goes off right now
	var file := FileAccess.open(FILE + ".new", FileAccess.WRITE)
	if not file:
		return
	file.store_string(text)
	file.close()
	DirAccess.rename_absolute(ProjectSettings.globalize_path(FILE + ".new"), ProjectSettings.globalize_path(FILE))

static func _mine() -> ConfigFile:
	if not _own:
		_own = ConfigFile.new()
		_own.load(OWN)
	return _own

## The mouse stays in the window while you play
static func hold() -> bool:
	return _mine().get_value("window", "hold", true)

static func set_hold(on: bool) -> void:
	_mine().set_value("window", "hold", on)
	_own.save(OWN)

static func touch() -> bool:
	return DisplayServer.is_touchscreen_available() and (OS.has_feature("web_android") or OS.has_feature("web_ios") or OS.has_feature("mobile"))

static func calm() -> bool:
	if OS.has_feature("web"):
		return bool(JavaScriptBridge.eval("matchMedia('(prefers-reduced-motion:reduce)').matches", true))
	return false
