// The land around the field: two calm tones with hard edges like in a comic, and water, ice, lava or stars in it.
shader_type spatial;
render_mode specular_disabled;

uniform vec3 low : source_color;
uniform vec3 high : source_color;
uniform vec3 deep : source_color; // the water
uniform vec3 shallow : source_color;
uniform vec3 shore : source_color;
uniform vec3 far : source_color; // the colour everything gets far away
uniform vec4 pools[4]; // middle and size
uniform float cracks = 0.0; // how many glowing cracks are in the ground
uniform float shine = 0.0; // how much the water shines by itself
uniform float stars = 0.0;
uniform vec2 half_field = vec2(12.0, 7.125);
varying vec3 place;

float dot_of(vec2 p) {
	p = fract(p * vec2(123.34, 345.45));
	p += dot(p, p + 34.345);
	return fract(p.x * p.y);
}

float hills(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(dot_of(i), dot_of(i + vec2(1.0, 0.0)), f.x), mix(dot_of(i + vec2(0.0, 1.0)), dot_of(i + vec2(1.0, 1.0)), f.x), f.y);
}

void vertex() {
	place = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

float cut(float edge, float v) {
	float w = fwidth(v);
	return smoothstep(edge - w, edge + w, v);
}

void fragment() {
	vec2 p = place.xz;
	const vec3 ink = vec3(0.0015, 0.0015, 0.0037);
	float n = hills(p * 0.32) * 0.65 + hills(p * 0.9 + 7.0) * 0.35;
	vec3 c = mix(low, high, cut(0.5, n));
	c = mix(c, high * 1.13, cut(0.68, n));
	float glow = 0.0;
	if (stars > 0.0) { // no ground at all: soft clouds and little stars
		float cloud = hills(p * 0.14 + 3.0) * 0.6 + hills(p * 0.4) * 0.4;
		c = mix(low, high, smoothstep(0.35, 0.8, cloud));
		vec2 cell = floor(p * 1.6), q = fract(p * 1.6) - 0.5;
		float r = dot_of(cell);
		vec2 shift = (vec2(dot_of(cell + 3.0), dot_of(cell + 9.0)) - 0.5) * 0.7;
		float d = length(q - shift);
		c += vec3(0.75, 0.75, 1.0) * step(0.72, r) * (1.0 - smoothstep(0.02, 0.02 + 0.05 * r, d)) * (0.6 + 0.4 * sin(TIME * 0.6 + r * 40.0));
		glow = 1.0;
	}
	if (cracks > 0.0) {
		float v = abs(hills(p * 0.55 + 20.0) + hills(p * 1.3) * 0.35 - 0.66);
		float near = 1.0 - smoothstep(0.0, 0.035 * cracks, v);
		c = mix(c, ink, 1.0 - cut(0.052 * cracks, v));
		c = mix(c, mix(shallow, shore, near), 1.0 - cut(0.03 * cracks, v));
		glow = max(glow, (1.0 - cut(0.03 * cracks, v)) * shine);
	}
	float reach = 9.0;
	for (int i = 0; i < 4; i++) {
		if (pools[i].z < 0.01) continue;
		vec2 q = (p - pools[i].xy) / pools[i].zw;
		reach = min(reach, (length(q) - 1.0) * min(pools[i].z, pools[i].w) + (hills(p * 0.9 + 4.0) - 0.5) * 0.7);
	}
	if (reach < 0.2) {
		float wave = sin(reach * 7.0 + TIME * 0.35 + hills(p * 0.7 + TIME * 0.05) * 5.0);
		vec3 water = mix(shallow, deep, cut(0.55, -reach));
		water = mix(water, mix(water, shore, 0.45), cut(0.965, wave) * cut(0.35, -reach));
		water = mix(shore, water, cut(0.13, -reach));
		float wet = cut(0.0, -reach);
		c = mix(c, ink, cut(-0.075, -reach));
		c = mix(c, water, wet);
		glow = max(glow * (1.0 - wet), wet * shine);
	}
	// darker right next to the stage, and far away one calm colour
	vec2 out_of = max(abs(p) - half_field - 0.5, vec2(0.0));
	float gap = length(out_of);
	c *= mix(0.62, 1.0, smoothstep(0.0, 1.5, gap));
	float haze = smoothstep(3.5, 13.0, gap);
	c = mix(c, far, haze);
	ALBEDO = c * (1.0 - max(glow, haze * 0.6));
	EMISSION = c * max(glow, haze * 0.6);
	ROUGHNESS = 1.0;
}

void light() {
	float lit = smoothstep(0.0, 0.07, dot(NORMAL, LIGHT));
	if (LIGHT_IS_DIRECTIONAL) DIFFUSE_LIGHT += LIGHT_COLOR / PI * mix(vec3(0.42, 0.4, 0.66), vec3(1.0), lit * ATTENUATION);
	else DIFFUSE_LIGHT += LIGHT_COLOR / PI * ATTENUATION * 0.9;
}
