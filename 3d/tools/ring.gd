extends Node
## Measures how calmly the ring of the locker flies: godot --headless --fixed-fps 60 res://tools/ring.tscn
## Nothing may tilt much or turn fast, and the start menu shows only the one you have chosen. Ends with 1 if something is wrong.

func _ready() -> void:
	var l := Locker.new()
	add_child(l)
	l.size = Vector2(1783, 868)
	var all := ["hunter", "bulwark", "weaver", "dancer", "swarm", "time"].map(func(id: String) -> Array: return [id, true, "#ffffff"])
	var most := {"tilt": 0.0, "turn": 0.0, "flight": 0.0, "jerk": 0.0, "time": 0.0}
	var wrong := 0
	var team := {"box": [60, 200, 470, 500], "who": "hunter", "laps": 0, "open": false, "all": all}
	var old := {}
	for f in 1500:
		if f == 60: team.merge({"open": true, "box": [360, 120, 560, 594]}, true)
		if f == 160: team.merge({"who": "dancer", "laps": 1}, true)
		if f == 560: team.merge({"who": "swarm"}, true)
		if f == 600: team.merge({"who": "weaver"}, true) # changes the mind on the way
		if f == 800: team.merge({"who": "time", "laps": 2}, true)
		if f == 860: team.merge({"open": false, "box": [60, 200, 470, 500]}, true) # closed while the ring is still turning
		l.show_team(team, 1 / 60.0, false)
		if f >= 160 and f < 560 and not l.landed: most.time += 1 / 60.0
		if f < 60 or f > 960:
			for r in l.riders:
				wrong += int(r.spot.visible != (r.id == team.who))
		for r in l.riders:
			var p: Vector3 = r.spot.position
			var yaw: float = r.actor.node.rotation.y
			if not r.spot.visible:
				old.erase(r.id)
				continue
			most.tilt = maxf(most.tilt, rad_to_deg(absf(r.spot.rotation.z)))
			if old.has(r.id):
				var o: Array = old[r.id]
				var v: Vector3 = (p - o[0]) * 60
				most.turn = maxf(most.turn, rad_to_deg(absf(angle_difference(o[1], yaw))) * 60)
				most.flight = maxf(most.flight, v.length())
				most.jerk = maxf(most.jerk, (v - o[2]).length() * 60 if o[2] != Vector3.INF else 0.0)
				old[r.id] = [p, yaw, v]
			else:
				old[r.id] = [p, yaw, Vector3.INF]
	print("ring ", most, " wrong ", wrong)
	get_tree().quit(int(most.tilt > 8 or most.turn > 90 or wrong > 0))
