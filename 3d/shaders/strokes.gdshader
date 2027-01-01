// Warnings, shots, rings and effects: thousands of small flat pieces in one go.
// INSTANCE_CUSTOM.x says what a piece is, the same numbers as in rules/brush.js.
shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled;

uniform vec2 room = vec2(1000.0); // nothing is painted outside of the field

varying flat vec4 what;
varying vec2 there;
varying vec2 at;
varying flat vec2 large; // how long its two sides are in the world

const float EDGE = 0.065; // how thick the black line around the shapes of an ultimate ability is

void vertex() {
	what = INSTANCE_CUSTOM;
	large = vec2(length(MODEL_MATRIX[0].xyz), length(MODEL_MATRIX[1].xyz));
	int kind = int(what.x + 0.5);
	bool middle = VERTEX.z > 0.5;
	VERTEX.z = 0.0;
	if (!middle && (kind <= 1 || kind == 4 || kind == 6 || kind == 8 || kind == 9)) VERTEX.xy = UV * 1.05; // what is round needs no corners
	if (middle && (kind == 1 || kind == 9)) { // and a ring has a hole. Some points of the screen away from it, so that its edge stays soft
		float away = -(MODELVIEW_MATRIX * vec4(UV * what.y, 0.0, 1.0)).z;
		VERTEX.xy = UV * max(0.0, what.y - 6.0 * away * 2.0 / (abs(PROJECTION_MATRIX[1][1]) * VIEWPORT_SIZE.y) / max(large.x, 0.0001));
	}
	at = VERTEX.xy;
	there = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
	NORMAL = vec3(0.0, 1.0, 0.0);
}

// Half the thickness of a leaf at x from -1 to 1. thin: how thick it is compared to its length
float leaf(float x, float thin, float drop) {
	if (abs(x) >= 1.0) return 0.0;
	if (drop < 0.5) return 1.0 - x * x;
	float head = 1.0 - thin, r = (x - head) / max(thin, 0.001);
	return x > head ? sqrt(max(0.0, 1.0 - r * r)) : pow((x + 1.0) / (head + 1.0), 0.8);
}

void fragment() {
	if (abs(there.x) > room.x || abs(there.y) > room.y) discard;
	int kind = int(what.x + 0.5);
	vec3 c = COLOR.rgb;
	float a = COLOR.a;
	const vec3 ink = vec3(0.0015, 0.0015, 0.0037);
	if (kind == 0) { // a disc
		float d = length(at), w = fwidth(d);
		a *= 1.0 - smoothstep(1.0 - w, 1.0, d);
	} else if (kind == 1) { // a ring or a part of it. y: how far inside it starts, z: from where, w: how much of it
		float d = length(at), w = fwidth(d);
		a *= (1.0 - smoothstep(1.0 - w, 1.0, d)) * smoothstep(what.y - w * 0.5, what.y + w * 0.5, d);
		if (what.w < 0.9999) {
			float turn = mod(atan(-at.y, at.x) - what.z, TAU) / TAU;
			a *= step(turn, what.w);
		}
	} else if (kind == 2 || kind == 5) { // a line with round ends. y: how thick it is compared to its length
		float far = 1.0 / max(what.y, 0.0001);
		vec2 p = vec2(max(abs(at.x) * far - far + 1.0, 0.0), at.y);
		float d = length(p), w = fwidth(d);
		a *= 1.0 - smoothstep(1.0 - w, 1.0, d);
		if (kind == 5) {
			c = mix(mix(c * vec3(0.55, 0.5, 0.66), c * 1.06, smoothstep(-0.75, 0.45, at.y / max(what.z, 0.01))), ink, smoothstep(what.z - w * 0.5, what.z + w * 0.5, d));
		}
	} else if (kind == 3) { // a triangle
		if (at.x + at.y > 0.0) discard;
	} else if (kind == 4) { // a ball with a black line around it. y: how large it is inside of the line
		float d = length(at), w = fwidth(d);
		vec2 p = at / max(what.y, 0.01);
		vec3 n = vec3(p, sqrt(max(0.0, 1.0 - dot(p, p))));
		float light = dot(n, normalize(vec3(-0.5, 0.7, 0.55)));
		// the soft light of the clay around it: a violet shade below, a little shine above
		vec3 body = mix(c * vec3(0.4, 0.34, 0.54), c, smoothstep(-0.55, 0.62, light));
		body += vec3(1.0, 0.97, 0.92) * (0.5 * smoothstep(0.9, 0.99, light) + 0.1 * smoothstep(0.55, 1.0, light));
		c = mix(body, ink, smoothstep(what.y - w, what.y, d));
		a *= 1.0 - smoothstep(1.0 - w, 1.0, d);
	} else if (kind == 6) { // light
		float d = clamp(1.0 - length(at), 0.0, 1.0);
		a *= d * d;
	} else if (kind == 8) { // the soft shadow right below something
		float d = length(at);
		a *= 1.0 - smoothstep(0.12, 1.0, d);
	} else if (kind == 9) { // a wave: light that gets stronger up to its front. y: where it begins
		float d = length(at), w = fwidth(d), k = smoothstep(what.y, 1.0, d);
		a *= k * k * (1.0 - smoothstep(1.0 - w * 1.5, 1.0, d));
	} else if (kind == 10) { // a crescent with a black line. y: how thick it is, z: where its middle is, w: how much of the circle
		float rim = EDGE / large.x, d = length(at), w = fwidth(d), far = 1.0 - rim, wide = max(what.w * PI, 0.01);
		float turn = abs(mod(atan(-at.y, at.x) - what.z + PI, TAU) - PI), side = min(turn / wide, 1.0);
		float inner = far - what.y * (1.0 - side * side);
		float off = max(d - far, inner - d);
		if (turn > wide) off = length(vec2((turn - wide) * far, d - far));
		c = mix(mix(c, vec3(1.0), 0.7 * smoothstep(0.3, 1.0, (d - inner) / max(far - inner, 0.01))), ink, smoothstep(-w * 0.5, w * 0.5, off));
		a *= 1.0 - smoothstep(rim - w, rim, off);
	} else if (kind == 11) { // a leaf with a black line, pointed at both ends. y: 1 has a round end in front, like a drop
		vec2 rim = EDGE / large, q = at / (1.0 - rim);
		float w = fwidth(at.y), body = leaf(q.x, large.y / large.x, what.y) * (1.0 - rim.y) - abs(at.y), all = leaf(at.x, large.y / large.x, what.y) - abs(at.y);
		c = mix(ink, mix(c, vec3(1.0), 0.6 * smoothstep(0.35, 0.9, body / max(0.01, 1.0 - rim.y))), smoothstep(-w * 0.5, w * 0.5, body));
		a *= smoothstep(0.0, w, all);
		if (what.y > 1.5) { // 2: a trail. No line, and it fades to its end and to its sides
			c = COLOR.rgb;
			float half_way = leaf(at.x, large.y / large.x, 1.0);
			a = COLOR.a * smoothstep(-1.0, 0.9, at.x) * smoothstep(0.0, 0.75, 1.0 - abs(at.y) / max(0.001, half_way)) * step(abs(at.y), half_way);
		}
	}
	ALBEDO = c;
	ALPHA = a;
}
