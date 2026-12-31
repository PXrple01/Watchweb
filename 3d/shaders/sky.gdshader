// The sky behind the menus: soft clay clouds, a few stars, and the moon you have chosen (new, half or full).
shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, shadows_disabled, cull_disabled;
#include "res://shaders/toy.gdshaderinc"
uniform vec3 top : source_color;
uniform vec3 low : source_color;
uniform vec3 cloud : source_color;
uniform vec3 moon = vec3(0.0, 0.0, 3.0); // middle and how large
uniform float foot = -1.7; // where the ground is
uniform float phase = 0.0; // 0 new, 1 half, 2 full
varying vec3 place;

void vertex() {
	place = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

// Round heaps that flow into each other: how far above their edge a point is, and where they look
float heaps(vec2 p, float wide, float seed, out vec2 n) {
	float all = 0.0, sum = 0.0, cell = floor(p.x / wide);
	n = vec2(0.0);
	for (float i = -2.0; i <= 2.0; i += 1.0) {
		float c = cell + i, k = dot_of(vec2(c, seed)), r = wide * (0.66 + 0.42 * k);
		vec2 q = p - vec2((c + 0.5 + (k - 0.5) * 0.4) * wide, (dot_of(vec2(seed, c)) - 0.8) * wide * 0.7);
		float d = r - length(q * vec2(1.0, 1.12)), much = exp(d / wide * 9.0);
		all += much * d;
		sum += much;
		n += much * q / r;
	}
	n /= sum;
	return all / sum;
}

void fragment() {
	vec2 p = place.xy;
	float up = clamp((p.y + 1.7) / 17.0, 0.0, 1.0);
	vec3 c = mix(low, top, smoothstep(0.0, 1.0, up));
	// Stars
	vec2 cell = floor(p * 0.9), q = fract(p * 0.9) - 0.5;
	float r = dot_of(cell);
	float star = step(0.8, r) * (1.0 - smoothstep(0.03, 0.05 + 0.05 * r, length(q - (vec2(dot_of(cell + 3.0), dot_of(cell + 9.0)) - 0.5) * 0.7)));
	c = mix(c, vec3(1.0, 0.98, 0.92), star * smoothstep(0.35, 0.8, up) * (0.6 + 0.25 * sin(TIME * 0.5 + r * 50.0)));
	// The moon: a flat ball of clay with a thick black line
	vec2 m = (p - moon.xy) / moon.z;
	float d = length(m) + (hills(m * 1.3 + 3.0) - 0.5) * 0.05, w = fwidth(d);
	c += mix(low, vec3(1.0, 0.9, 0.7), min(phase, 1.0)) * (0.05 + 0.08 * phase) * exp(-max(d - 1.0, 0.0) * 2.4);
	if (d < 1.2) {
		float z = sqrt(max(0.0, 1.0 - d * d));
		vec3 n = normalize(vec3(m, z * 0.9 + 0.12));
		float dent = 0.0, deep = 1.0;
		vec2 lean = vec2(0.0);
		vec3 holes[6] = vec3[](vec3(-0.36, 0.3, 0.2), vec3(0.3, 0.34, 0.15), vec3(-0.3, -0.36, 0.14), vec3(0.36, -0.22, 0.22), vec3(0.02, 0.0, 0.1), vec3(0.05, -0.62, 0.1));
		for (int i = 0; i < 6; i++) {
			vec2 h = (m - holes[i].xy) / holes[i].z;
			float l = length(h);
			dent = max(dent, 1.0 - smoothstep(0.75, 1.0, l));
			lean += h * smoothstep(1.25, 0.85, l) * smoothstep(0.2, 0.9, l) * 0.55;
		}
		vec2 bump = vec2(hills(m * 3.0 + 0.1) - hills(m * 3.0 - 0.1), hills(m * 3.0 + 7.1) - hills(m * 3.0 + 6.9)) * 1.6;
		n = normalize(n + vec3(-lean - bump, 0.0) * 0.8);
		vec3 bright = vec3(1.0, 0.9, 0.66), night = vec3(0.6, 0.5, 0.88);
		float day = smoothstep(-0.03, 0.03, m.x + 0.03 * sin(m.y * 5.0) - (1.0 - phase) * 1.15); // the light comes from the right
		vec3 tone = mix(night, bright, day);
		tone = mix(tone, tone * vec3(0.8, 0.68, 0.72), dent);
		float sun = smoothstep(-0.35, 1.0, dot(n, normalize(vec3(-0.5, 0.7, 0.6))));
		vec3 ball = tone * mix(vec3(0.5, 0.4, 0.66), vec3(1.12), sun) + tone * pow(sun, 8.0) * 0.12;
		ball += night * 0.25 * smoothstep(0.7, 1.0, d) * (1.0 - day);
		c = mix(c, vec3(0.02, 0.02, 0.047), 1.0 - smoothstep(1.085 - w, 1.085 + w, d));
		c = mix(c, ball, 1.0 - smoothstep(1.0 - w, 1.0 + w, d));
	}
	// Two rows of clouds, the front one brighter
	vec2 n1, n2;
	float a = heaps(vec2(p.x + TIME * 0.02, p.y - 2.7), 5.4, 3.0, n1), b = heaps(vec2(p.x - TIME * 0.03, p.y - 0.3), 4.0, 8.0, n2);
	float wa = fwidth(p.y) * 1.2;
	vec3 far = mix(low, cloud, 0.45) * (0.9 + 0.12 * smoothstep(-0.2, 1.0, n1.y - n1.x * 0.45));
	c = mix(c, mix(low, far, smoothstep(0.05, 0.3, up)), smoothstep(-wa, wa, a));
	vec3 near = mix(low, cloud, 0.8) * (0.9 + 0.12 * smoothstep(-0.2, 1.0, n2.y - n2.x * 0.45));
	c = mix(c, mix(low, near, smoothstep(0.0, 0.2, up)), smoothstep(-wa, wa, b));
	ALBEDO = c;
	ALPHA = smoothstep(foot, foot + 1.3, p.y);
}
