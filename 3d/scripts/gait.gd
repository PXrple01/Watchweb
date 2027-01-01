class_name Gait
extends RefCounted
## How enemies walk. They are one piece of clay without legs, so the whole body does it.
## Everyone has two ways to walk that no other kind has, and those who come one after the other take turns.

## kind of enemy: [[gait, how fast, how large], [the same for the second one]]
const WAYS := {
	"brawler": [["wobble", 1.0, 1.0], ["swagger", 0.9, 1.0]],
	"jumper": [["hop", 1.0, 1.15], ["scuttle", 1.0, 1.1]],
	"fan": [["skip", 1.0, 1.0], ["sway", 1.1, 1.0]],
	"beam": [["hover", 1.0, 1.0], ["twist", 0.9, 0.9]],
	"dummy": [["rock", 0.8, 0.8], ["wobble", 0.8, 0.8]],
	"swarm": [["flap", 1.5, 0.9], ["swoop", 1.3, 0.8]],
	"dasher": [["gallop", 1.15, 1.0], ["scuttle", 1.25, 1.0]],
	"frost": [["twist", 1.1, 1.1], ["hover", 0.8, 1.1]],
	"fuse": [["hop", 1.3, 0.75], ["shiver", 1.0, 1.0]],
	"shield": [["march", 1.0, 1.0], ["shove", 1.0, 1.0]],
	"miner": [["sneak", 1.0, 1.0], ["waddle", 1.0, 0.9]],
	"thief": [["sneak", 1.45, 0.9], ["skip", 1.4, 0.9]],
	"whirl": [["swoop", 1.1, 0.8], ["hover", 1.3, 0.8]],
	"cannon": [["shove", 0.8, 1.2], ["stomp", 0.9, 0.9]],
	"healer": [["hover", 0.7, 1.25], ["bounce", 0.9, 0.8]],
	"splitter": [["squeeze", 1.1, 1.0], ["waddle", 1.2, 1.0]],
	"boomer": [["swagger", 1.1, 0.9], ["skip", 1.15, 0.85]],
	"poison": [["ooze", 1.0, 1.0], ["slither", 0.9, 0.9]],
	"grabber": [["scuttle", 0.9, 1.3], ["limp", 1.1, 1.0]],
	"drummer": [["march", 1.2, 1.15], ["bounce", 1.1, 0.85]],
	"seeker": [["swoop", 0.9, 1.0], ["gallop", 0.9, 0.8]],
	"twins": [["skip", 0.95, 1.1], ["twist", 1.3, 0.8]],
	"digger": [["ooze", 1.25, 1.1], ["waddle", 1.35, 1.1]],
	"sniper": [["sneak", 0.8, 1.15], ["sway", 0.9, 0.9]],
	"crystal": [["hover", 0.55, 0.8], ["shiver", 0.7, 0.5]],
	"beetle": [["scuttle", 0.8, 0.9], ["rock", 1.1, 0.9]],
	"summoner": [["glide", 0.9, 1.0], ["sway", 0.75, 1.1]],
	"imp": [["hop", 1.45, 0.85], ["skip", 1.6, 1.0]],
	"ghost": [["glide", 1.1, 1.3], ["slither", 1.1, 1.2]],
	"hound": [["gallop", 1.0, 1.2], ["sneak", 1.3, 1.1]],
	"weaver": [["scuttle", 1.1, 0.8], ["squeeze", 0.9, 0.9]],
	"crow": [["flap", 1.2, 1.25], ["swoop", 1.5, 1.1]],
	"warden": [["march", 0.8, 0.9], ["stomp", 1.0, 0.7]],
	"storm": [["hover", 0.9, 1.5], ["swoop", 0.75, 1.2]],
	"tower": [["rock", 0.6, 0.5], ["twist", 0.5, 0.6]],
	"clocker": [["tick", 1.0, 1.0], ["rock", 0.9, 1.1]],
	"giant": [["stomp", 0.7, 1.3], ["limp", 0.75, 1.1]],
	"juggler": [["skip", 1.25, 1.25], ["twist", 1.0, 1.3]],
	"nova": [["hover", 0.65, 1.0], ["twist", 0.7, 0.7]],
	"crown": [["hop", 0.75, 0.6], ["swagger", 0.7, 0.9]],
	"brood": [["ooze", 0.75, 0.9], ["waddle", 0.7, 0.8]],
	"egg": [["rock", 1.3, 0.9], ["shiver", 0.9, 0.8]],
	"clock": [["tick", 0.8, 0.8], ["rock", 0.7, 0.7]],
	"drake": [["flap", 0.8, 1.0], ["swoop", 0.65, 0.9]],
	"winter": [["glide", 0.7, 0.8], ["sway", 0.6, 0.8]],
	"puppeteer": [["sway", 0.65, 1.2], ["glide", 0.8, 0.6]],
	"doll": [["dangle", 1.0, 1.0], ["limp", 1.3, 1.2]],
	"kraken": [["slither", 0.7, 1.0], ["squeeze", 0.65, 0.8]],
	"stone": [["stomp", 0.6, 1.0], ["rock", 0.55, 0.8]],
	"sun": [["hover", 0.6, 0.7], ["rock", 0.65, 0.6]],
	"moon": [["swoop", 0.7, 0.6], ["glide", 0.6, 0.5]],
	"shadow": [["glide", 1.0, 0.7], ["sneak", 0.9, 0.7]],
	"echo": [["glide", 1.2, 0.9], ["sneak", 1.1, 0.9]],
	"zero": [["hover", 0.5, 0.6], ["glide", 0.5, 0.6]],
}
static var _turn := {}

## Which of the two a new one gets
static func pick(id: String) -> Array:
	var n: int = _turn.get(id, randi() % 2)
	_turn[id] = n + 1
	return WAYS.get(id, WAYS.brawler)[n % 2]

## name: of the gait · s: where in the step it is, two steps are one whole turn · k: how large the steps are, 0 stands still
## up, side: how far the body moves, in the world · roll, pitch, yaw: how it turns · tall: soft clay gets longer and shorter
## flow: how far its lower end stays behind, to the side and to the back · wave: how much that end waves
static func step(name: String, s: float, k: float) -> Dictionary:
	var o := {"up": 0.0, "side": 0.0, "roll": 0.0, "pitch": 0.0, "yaw": 0.0, "tall": 1.0, "flow": Vector2.ZERO, "wave": 0.0}
	var a := sin(s)
	var b := absf(a) # 0 when it touches the ground
	match name:
		"wobble":
			o.up = b * 0.06
			o.roll = a * 0.07
		"swagger": # broad shoulders: it turns with every step and leans far over
			o.up = b * 0.05
			o.roll = a * 0.12
			o.yaw = -a * 0.24
			o.side = a * 0.05
		"waddle": # like a penguin
			o.up = b * 0.045
			o.roll = a * 0.19
			o.flow = Vector2(-a * 3.5, 0)
		"sway":
			o.roll = sin(s * 0.5) * 0.13
			o.side = sin(s * 0.5) * 0.09
			o.yaw = cos(s * 0.5) * 0.12
			o.flow = Vector2(-sin(s * 0.5 - 0.7) * 5, 2)
		"hop": # crouches, jumps, lands soft
			var j := fposmod(s / PI, 1.0)
			var air := clampf((j - 0.22) / 0.6, 0, 1)
			o.up = 4 * air * (1 - air) * 0.3
			o.tall = 1 + 0.12 * sin(PI * air) - 0.17 * (pow(maxf(0, cos((j - 0.02) * TAU)), 3.0))
			o.pitch = 0.1 * sin(TAU * air)
		"bounce": # like a ball, it never really stops
			o.up = b * 0.17
			o.tall = 1 + 0.13 * (b - 0.5)
		"skip": # from one foot to the other
			o.up = pow(b, 0.8) * 0.15
			o.roll = a * 0.14
			o.yaw = a * 0.1
			o.tall = 1 + 0.07 * (b - 0.5)
		"scuttle": # very small quick steps
			o.up = absf(sin(s * 2.4)) * 0.03
			o.yaw = sin(s * 2.4) * 0.11
			o.roll = sin(s * 2.4 + 1.1) * 0.04
			o.pitch = 0.06
		"gallop":
			o.up = maxf(0, a) * 0.17
			o.pitch = cos(s) * 0.17
			o.tall = 1 + 0.07 * a
		"stomp": # heavy: it lifts one side slowly and drops it
			var lift := pow(b, 0.6)
			o.up = lift * 0.06
			o.roll = signf(a) * lift * 0.12
			o.tall = 1 - 0.09 * pow(1 - b, 4.0)
		"march": # stiff, straight up and down
			o.up = pow(b, 0.5) * 0.08
			o.roll = signf(a) * pow(b, 0.5) * 0.045
			o.pitch = -0.05
		"limp": # one long step, one short
			var long := maxf(0, a)
			o.up = long * 0.1 + maxf(0, -a) * 0.025
			o.pitch = long * 0.16
			o.roll = a * 0.08 - 0.04
		"sneak": # bent forward and low, with a long pause in every step
			var slow := sin(s + 0.5 * sin(2 * s))
			o.pitch = 0.16 + 0.05 * absf(slow)
			o.tall = 0.94 + 0.05 * absf(slow)
			o.yaw = slow * 0.13
			o.up = absf(slow) * 0.03
			o.flow = Vector2(-slow * 3, 2)
		"shove": # pushes itself along the ground
			o.pitch = 0.05 + 0.09 * a
			o.tall = 1 - 0.05 * a
			o.flow = Vector2(0, 3 + 3 * a)
		"ooze": # like a snail, it pulls itself along
			o.tall = 1 + 0.12 * a
			o.pitch = 0.07 * cos(s)
			o.flow = Vector2(sin(s * 0.5) * 2, 3 - 4 * cos(s))
		"squeeze":
			o.tall = 1 + 0.15 * sin(s * 1.2)
			o.up = maxf(0, sin(s * 1.2)) * 0.06
			o.roll = sin(s * 0.6) * 0.07
		"slither": # in waves, from side to side
			o.side = a * 0.07
			o.yaw = cos(s) * 0.2
			o.flow = Vector2(-sin(s - 0.9) * 7, 2)
			o.wave = 1.2
		"rock": # like a rocking chair
			o.pitch = a * 0.15
			o.up = b * 0.03
		"tick": # stops after every move, like the hand of a clock
			var t := clampf(a * 3.2, -1, 1)
			o.roll = t * 0.11
			o.up = (1 - absf(t)) * 0.07
		"twist":
			o.yaw = a * 0.34
			o.up = b * 0.05
			o.roll = cos(s) * 0.03
		"shiver": # trembles all the time
			o.side = sin(s * 5.3) * 0.016
			o.roll = a * 0.06 + sin(s * 4.7) * 0.025
			o.up = b * 0.035
		"hover": # above the ground, up and down like a balloon
			o.up = 0.11 + 0.06 * sin(s * 0.6)
			o.roll = sin(s * 0.45) * 0.07
			o.pitch = 0.05
		"glide": # leans into its way, and its end stays behind
			o.up = 0.06 + 0.025 * sin(s * 0.5)
			o.pitch = 0.12
			o.roll = sin(s * 0.4) * 0.04
			o.flow = Vector2(sin(s * 0.5) * 3, 6)
			o.wave = 1.6
		"swoop": # flies in lying eights
			o.up = 0.1 + 0.06 * sin(s)
			o.side = sin(s * 0.5) * 0.15
			o.roll = -cos(s * 0.5) * 0.2
		"flap": # every beat of the wings lifts it
			o.up = 0.12 + 0.1 * a
			o.tall = 1 - 0.12 * cos(s)
			o.pitch = 0.07 + 0.05 * cos(s)
		"dangle": # somebody else pulls its strings
			o.up = 0.07 + 0.06 * absf(sin(s * 0.9))
			o.roll = sin(s * 0.55) * 0.17
			o.yaw = sin(s * 0.37) * 0.2
			o.flow = Vector2(-sin(s * 0.55 - 0.8) * 7, 3 * cos(s * 0.9))
	for key: String in o:
		if key != "tall":
			o[key] *= k
	o.tall = 1 + (o.tall - 1) * k
	return o
