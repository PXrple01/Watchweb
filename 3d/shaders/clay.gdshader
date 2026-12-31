shader_type canvas_item;
// Everything on the pages goes through here. Letters and pictures stay as they are. Boxes that Draw.clay() puts down
// look like kneaded clay: round edges, light from the upper left, soft dents, a thick black line, a shadow below.
// COLOR.rgb holds whole numbers for them: how large, which colour, and corners, line, thickness, kind, which one.
render_mode blend_mix;

uniform sampler2D dents : repeat_enable, filter_linear; // from build.mjs: rg how the surface leans, ba how the edge bends
varying flat vec4 box; // width, height, corners, line
varying flat vec4 more; // thickness, kind, which one, is it clay
varying flat vec3 tone;

vec2 apart(float n) {
	return vec2(floor(n / 4096.0 + 0.0001), mod(n + 0.01, 4096.0));
}

void vertex() {
	box = vec4(0.0);
	more = vec4(0.0);
	tone = vec3(1.0);
	if (UV.x > 4000.0) {
		vec2 size = apart(COLOR.r);
		float c = COLOR.g, m = COLOR.b;
		tone = vec3(floor(c / 65536.0), mod(floor(c / 256.0), 256.0), mod(c, 256.0)) / 255.0;
		box = vec4(size, mod(m, 128.0), mod(floor(m / 128.0), 16.0) * 0.5);
		more = vec4(mod(floor(m / 2048.0), 16.0), mod(floor(m / 32768.0), 8.0), floor(m / 262144.0), 1.0);
	}
}

float edge(vec2 p, vec2 size, float r) {
	vec2 q = abs(p - size * 0.5) - size * 0.5 + r;
	return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r;
}

void fragment() {
	if (more.w > 0.5) {
		vec2 size = box.xy, p = UV - vec2(8192.0), seed = vec2(more.z * 0.371, more.z * 0.137);
		float small = min(size.x, size.y), r = min(box.z, small * 0.5), thick = more.x, line = box.w, kind = more.y, fade = COLOR.a;
		vec4 hand = texture(dents, p / clamp(small * 2.2, 160.0, 900.0) + seed);
		if (kind == 3.0) COLOR = vec4(tone, fade); // the table everything lies on: one clean colour
		else {
			// A roll that does not lie straight knows which way it points
			mat2 turned = mat2(1.0);
			if (kind == 4.0) { float a = more.z / 64.0 * TAU; turned = mat2(vec2(cos(a), sin(a)), vec2(-sin(a), cos(a))); }
			vec2 down = vec2(0.0, 1.0) * turned;
			// Nothing that is made by hand is perfectly straight
			vec2 q = p + (texture(dents, p / 520.0 + seed.yx).ba - 0.5) * (kind == 4.0 ? 3.0 : min(5.0, small * 0.06));
			float top = edge(q, size, r), body = min(top, edge(q - vec2(0.0, thick), size, r)), soft = fwidth(p.x) * 0.75;
			// The upper side is round at its edge: how much it leans there, and to which side
			float wide = kind > 1.5 ? small * 0.5 : clamp(small * 0.3, 2.0, 16.0) * (kind > 0.5 ? 0.8 : 1.0), round_r = min(max(r, wide * 1.4), small * 0.5);
			vec2 g = max(abs(q - size * 0.5) - size * 0.5 + round_r, vec2(0.0)) * sign(q - size * 0.5);
			float k = clamp(1.0 + edge(q, size, round_r) / wide, 0.0, 0.985), hard = kind > 1.5 ? 1.0 : 0.62;
			vec2 lean = g / max(length(g), 0.001) * k / sqrt(1.0 - k * k) * hard;
			if (kind == 1.0) lean = -lean;
			if (small < 90.0) lean += (hand.rg - 0.5) * 0.14; // small ones have a soft dent, large ones stay clean
			lean = turned * lean;
			vec3 n = normalize(vec3(lean, 1.0)); // y looks down on the page
			vec3 c = tone, dark = c * c * vec3(0.5, 0.4, 0.68) + c * vec3(0.32, 0.28, 0.4);
			dark = mix(dark, c * vec3(0.8, 0.72, 0.9), smoothstep(0.3, 0.8, dot(c, vec3(0.3, 0.55, 0.15)))); // pastel colours stay pastel in the shade
			float sun = dot(n, normalize(vec3(-0.42, -0.72, 0.8)));
			vec3 face = mix(dark, c, smoothstep(0.0, 0.62, sun));
			face += (c * 0.3 + 0.045) * smoothstep(0.72, 1.0, sun) * (kind == 1.0 ? 0.3 : 1.0);
			face += (c * 0.5 + vec3(0.02, 0.02, 0.05)) * 0.35 * smoothstep(0.35, 0.95, n.y); // light that comes back from below
			if (kind == 1.0) face = mix(face, dark * 0.8, (1.0 - smoothstep(-1.0, wide * 1.3, q.y)) * 0.55); // the edge throws a shadow into it
			else face += vec3(1.0, 0.97, 0.93) * pow(max(0.0, dot(n, normalize(vec3(-0.34, -0.6, 0.86)))), 70.0) * smoothstep(0.0, 0.5, k) * 0.28; // a gentle shine
			// The side that you see below when it is thick
			float under_it = edge(q - vec2(0.0, thick * 0.55), size, r);
			vec3 side = mix(dark, c * vec3(0.72, 0.64, 0.82), 0.5) + c * 0.13 * smoothstep(3.0, 0.0, abs(under_it));
			vec3 inside = mix(face, side, smoothstep(-soft, soft, top) * step(0.5, thick));
			float ink = line * (0.94 + 0.16 * hand.b), whole = 1.0 - smoothstep(ink - soft, ink + soft, body), paint = 1.0 - smoothstep(-soft, soft, body);
			if (line < 0.1) paint = 1.0;
			vec3 all = mix(vec3(0.02, 0.02, 0.047), inside, paint);
			// The shadow on the ground
			float reach = kind == 1.0 || line < 0.1 ? 0.0 : clamp(small * 0.22, 3.0, 22.0);
			float shade = reach > 0.0 ? 0.42 * (1.0 - smoothstep(-reach * 0.6, reach, edge(q - down * (thick + reach * 0.45), size, r) - line)) : 0.0;
			float a = whole + shade * (1.0 - whole);
			COLOR = vec4(mix(vec3(0.05, 0.03, 0.12), all, whole / max(a, 0.001)), a * fade);
		}
	}
}
