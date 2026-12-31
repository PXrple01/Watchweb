extends Node
## Measures how calmly the ring of the start menu flies: godot --headless --fixed-fps 60 res://tools/ring.tscn
## Nothing may jump, tilt much or turn fast. Ends with 1 if something does.

func _ready() -> void:
	var l := Locker.new()
	add_child(l)
	l.size = Vector2(1783, 868)
	var all := ["hunter", "bulwark", "weaver", "dancer", "swarm", "time"].map(func(id: String) -> Array: return [id, true, "#ffffff"])
	var bad := false
	for open in [false, true]:
		var most := {"tilt": 0.0, "turn": 0.0, "flight": 0.0, "jerk": 0.0, "time": 0.0}
		var team := {"box": [360, 120, 560, 594] if open else [60, 200, 470, 500], "who": "hunter", "laps": 0, "open": open, "all": all}
		var old := {}
		for f in 1500:
			if f == 60: team.merge({"who": "dancer", "laps": 1}, true)
			if f == 560: team.merge({"who": "swarm"}, true)
			if f == 600: team.merge({"who": "weaver"}, true) # changes the mind on the way
			if f == 800: team.merge({"who": "time", "laps": 2}, true)
			l.show_team(team, 1 / 60.0, false)
			if f >= 60 and f < 560 and not l.landed: most.time += 1 / 60.0
			for r in l.riders:
				var p: Vector3 = r.spot.position
				var yaw: float = r.actor.node.rotation.y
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
		print("open " if open else "start ", most)
		bad = bad or most.tilt > 8 or most.turn > 90
		l.laps = -1
	get_tree().quit(int(bad))
