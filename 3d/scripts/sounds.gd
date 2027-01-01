class_name Sounds
extends Node
## Plays the sounds. They are recordings of the ones in phase-shift/sounds.js, see make/sounds.mjs.

const MOST := 20 ## so many at once
const SOFT := -11.0 ## in the menus everything is much quieter than in a fight, in decibels
const GENTLE := ["tick", "settle"] ## these are quiet already
const FILM := ["dead", "won", "clear"] ## these belong to the run, even if a page is open by then
var players: Array[AudioStreamPlayer] = []
var next := 0
var last := {}
var files := {}

func _ready() -> void:
	if not OS.has_feature("web"): # holds back when a lot happens at once
		AudioServer.add_bus_effect(0, AudioEffectHardLimiter.new())
	for i in MOST:
		var p := AudioStreamPlayer.new()
		players.append(p)
		add_child(p)

func loud(v: float) -> void:
	var db := linear_to_db(maxf(0.0001, v))
	if absf(AudioServer.get_bus_volume_db(0) - db) > 0.05:
		AudioServer.set_bus_volume_db(0, db)

func play(id: String, menu := false) -> void:
	var now := Time.get_ticks_msec()
	if now - int(last.get(id, -1000)) < 45: # never twice within a moment, even if ten enemies are hit at once
		return
	last[id] = now
	if not files.has(id):
		var path := "res://sounds/%s.wav" % id
		files[id] = load(path) if ResourceLoader.exists(path) else null
	if not files[id]:
		return
	var p := players[next]
	next = (next + 1) % MOST
	p.stream = files[id]
	p.volume_db = SOFT if menu and id not in GENTLE and id not in FILM else 0.0
	p.play()

func quiet() -> void:
	for p in players:
		p.stop()
