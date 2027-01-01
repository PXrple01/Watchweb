// Warnings, shots, rings and effects: thousands of small flat pieces in one go.
// INSTANCE_CUSTOM.x says what a piece is, the same numbers as in rules/brush.js.
shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled;

uniform vec2 room = vec2(1000.0); // nothing is painted outside of the field

varying flat vec4 what;
varying vec2 there;
varying vec2 at;

void vertex() {
	what = INSTANCE_CUSTOM;
	at = VERTEX.xy;
	there = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
	NORMAL = vec3(0.0, 1.0, 0.0);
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
	}
	ALBEDO = c;
	ALPHA = a;
}
