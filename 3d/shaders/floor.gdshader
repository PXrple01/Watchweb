// The field where you play: very calm stone tiles, a faint sign of the place in the middle.
shader_type spatial;
render_mode specular_disabled;

uniform vec3 bright : source_color;
uniform vec3 edge : source_color;
uniform vec2 half_field = vec2(12.0, 7.125);
uniform int sign_of = 0;
varying vec2 place;

float dot_of(vec2 p) {
	p = fract(p * vec2(123.34, 345.45));
	p += dot(p, p + 34.345);
	return fract(p.x * p.y);
}

void vertex() {
	place = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
}

float ring(float d, float r, float w) {
	float s = fwidth(d);
	return 1.0 - smoothstep(w - s, w + s, abs(d - r));
}

// A star with n points, long ones and short ones
float star(vec2 p, float n, float r, float inner) {
	float a = atan(p.x, -p.y), part = TAU / n;
	a = abs(mod(a + part * 0.5, part) - part * 0.5);
	vec2 q = length(p) * vec2(cos(a), sin(a)), u = vec2(r, 0.0), v = inner * vec2(cos(part * 0.5), sin(part * 0.5)), e = v - u;
	float s = (e.x * (q.y - u.y) - e.y * (q.x - u.x)) / length(e);
	return s; // above 0: inside
}

void fragment() {
	vec2 p = place;
	// Rows of tiles, every second one is moved
	const vec2 size = vec2(1.78125, 1.425);
	float row = floor((p.y + half_field.y) / size.y);
	vec2 g = vec2((p.x + half_field.x) / size.x + 0.5 * mod(row, 2.0), (p.y + half_field.y) / size.y), f = fract(g), cell = vec2(floor(g.x), row);
	vec2 away = min(f, 1.0 - f) * size;
	float seam = min(away.x, away.y), w = fwidth(p.x) + fwidth(p.y);
	float r = length(p / half_field);
	vec3 c = mix(bright, edge, smoothstep(0.35, 1.45, r) * 0.6);
	c *= 0.965 + 0.07 * dot_of(cell);
	c = mix(c * 0.74, c, smoothstep(0.018, 0.018 + w, seam));
	c = mix(c * 1.09, c, smoothstep(0.05, 0.05 + w, seam + step(f.y, 0.5) * 9.0 * 0.0 + step(0.5, f.y)));
	// The sign: just a little brighter than the stone
	float d = length(p), m = 0.0, big = min(half_field.x, half_field.y) * 0.62;
	m = max(m, ring(d, big, 0.035) * 0.8);
	m = max(m, ring(d, big * 0.94, 0.014));
	float s = 0.0, fine = fwidth(d);
	if (sign_of == 0) { // a compass
		s = max(smoothstep(-fine, fine, star(p, 4.0, big * 0.9, big * 0.17)), smoothstep(-fine, fine, star(mat2(vec2(0.7071, 0.7071), vec2(-0.7071, 0.7071)) * p, 4.0, big * 0.56, big * 0.15)) * 0.6);
	} else if (sign_of == 1) { // a flake
		float a = atan(p.x, -p.y), part = TAU / 6.0;
		a = abs(mod(a + part * 0.5, part) - part * 0.5);
		vec2 q = d * vec2(cos(a), sin(a));
		s = (1.0 - smoothstep(0.05, 0.05 + fine, q.y)) * step(q.x, big * 0.86);
		for (int i = 1; i < 4; i++) {
			float at = big * (0.2 + 0.18 * float(i)), l = abs((q.y) - (q.x - at) * 0.9) * 0.74;
			s = max(s, (1.0 - smoothstep(0.04, 0.04 + fine, l)) * step(at, q.x) * step(q.y, big * (0.24 - 0.04 * float(i))));
		}
	} else if (sign_of == 2) { // a leaf
		vec2 q = p / big;
		float side = abs(q.x), leaf = 0.42 * cos(clamp(q.y * 1.75, -1.57, 1.57));
		s = 0.75 * smoothstep(-0.01, 0.01, leaf - side);
		s *= smoothstep(0.012, 0.02, side);
		s *= smoothstep(0.012, 0.02, abs(fract((q.y + side * 0.7) * 5.0) - 0.5) * 0.2);
	} else if (sign_of == 3) { // a flame in a sun
		s = 0.7 * smoothstep(-fine, fine, star(p, 12.0, big * 0.88, big * 0.55));
		s *= smoothstep(big * 0.42, big * 0.42 + fine, d);
		s = max(s, smoothstep(-fine, fine, star(p, 3.0, big * 0.34, big * 0.12)));
	} else { // the way of a planet
		vec2 q = mat2(vec2(0.94, 0.34), vec2(-0.34, 0.94)) * p;
		s = smoothstep(big * 0.3, big * 0.3 - fine, d) * 0.8;
		float e = length(q * vec2(1.0, 2.9));
		s = max(s, ring(e, big * 0.82, 0.05) * step(big * 0.3, d));
		s = max(s, 1.0 - smoothstep(0.16, 0.16 + fine, length(q - vec2(big * 0.62, -big * 0.19))));
	}
	m = max(m, s);
	c += (c * 0.17 + 0.0035) * m;
	// a thin line inside of the golden edge
	vec2 to = half_field - abs(p);
	float rim = min(to.x, to.y);
	c = mix(c, c * 1.32 + 0.006, ring(rim, 0.3, 0.022) * step(1.25, max(to.x, to.y)));
	c *= mix(0.7, 1.0, smoothstep(0.0, 0.16, rim));
	ALBEDO = c;
	ROUGHNESS = 1.0;
}

void light() {
	float lit = smoothstep(0.0, 0.07, dot(NORMAL, LIGHT));
	if (LIGHT_IS_DIRECTIONAL) DIFFUSE_LIGHT += LIGHT_COLOR / PI * mix(vec3(0.42, 0.4, 0.6), vec3(1.0), lit * ATTENUATION);
	else DIFFUSE_LIGHT += LIGHT_COLOR / PI * ATTENUATION * 0.55;
}
