// The land around the field: soft ground as if pressed with the fingers, and water, ice, lava or stars in it.
shader_type spatial;

#include "res://shaders/toy.gdshaderinc"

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

void vertex() {
	place = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

float cut(float edge, float v) {
	float w = fwidth(v);
	return smoothstep(edge - w, edge + w, v);
}

// How high the ground is, only for its light
float ground(vec2 p) {
	return hills(p * 0.42) * 0.9 + hills(p * 1.15 + 7.0) * 0.32;
}

// A net of soft bright lines that drifts slowly, as light does in shallow water
float net(vec2 p, float t) {
	float a = 1.0 - abs(hills(p + vec2(t, t * 0.6)) * 2.0 - 1.0), b = 1.0 - abs(hills(p * 1.27 + vec2(5.0 - t * 0.7, t * 0.5)) * 2.0 - 1.0);
	return smoothstep(0.82, 1.0, a * 0.5 + b * 0.5 + 0.04);
}

void fragment() {
	vec2 p = place.xz;
	// The light on hills and dents
	const vec2 e = vec2(0.09, 0.0);
	float here = ground(p);
	vec2 lean = vec2(here - ground(p + e.xy), here - ground(p + e.yx)) / e.x * 0.36;
	float patch_of = hills(p * 0.3 + 11.0) * 0.6 + hills(p * 0.85 + 7.0) * 0.4;
	vec3 c = mix(low, high, smoothstep(0.32, 0.68, patch_of));
	c = mix(c, high * 1.16, smoothstep(0.6, 0.78, hills(p * 1.4 + 19.0)) * 0.5);
	float glow = 0.0, polish = 0.0;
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
	if (cracks > 0.0) { // glowing cracks with soft dark edges
		float v = abs(hills(p * 0.55 + 20.0) + hills(p * 1.3) * 0.35 - 0.66), wide = 0.034 * cracks;
		float in_it = 1.0 - smoothstep(wide * 0.75, wide * 1.15, v);
		c *= mix(vec3(0.3, 0.2, 0.24), vec3(1.0), smoothstep(wide, wide * 3.4, v));
		c = mix(c, mix(shallow, shore, 1.0 - smoothstep(0.0, wide * 0.8, v)), in_it);
		glow = max(glow, in_it * shine);
	}
	float reach = 9.0, uneven = (hills(p * 0.9 + 4.0) - 0.5) * 0.7;
	for (int i = 0; i < 4; i++) {
		if (pools[i].z < 0.01) continue;
		vec2 q = (p - pools[i].xy) / pools[i].zw;
		reach = min(reach, (length(q) - 1.0) * min(pools[i].z, pools[i].w) + uneven);
	}
	if (reach < 0.6) {
		// The ground bends down to the water and gets darker there
		float bank = 1.0 - smoothstep(0.0, 0.42, reach), wet = smoothstep(0.02, -0.02 - fwidth(reach), reach);
		c = mix(c, high * 1.2, bank * smoothstep(0.1, 0.3, reach) * 0.55);
		c *= mix(vec3(1.0), vec3(0.46, 0.36, 0.52), (1.0 - smoothstep(0.0, 0.13, reach)) * (1.0 - wet));
		float t = TIME * 0.09, depth = smoothstep(0.0, 1.5, -reach);
		vec3 water = mix(shallow * 1.12, deep, depth);
		water = mix(water, mix(water, shore, 0.6), net(p * 1.15, t) * (1.0 - depth * 0.55) * smoothstep(0.1, 0.35, -reach));
		float foam = 0.13 + 0.05 * sin(TIME * 0.5 + hills(p * 1.6) * 9.0);
		water = mix(shore, water, smoothstep(foam - 0.05, foam + 0.05, -reach));
		water *= mix(vec3(0.72, 0.7, 0.8), vec3(1.0), smoothstep(0.0, 0.1, -reach)); // the bank throws a shadow
		c = mix(c, water, wet);
		lean = mix(lean, (vec2(hills(p * 1.3 + t * 2.0), hills(p * 1.3 + 40.0 - t * 2.0)) - 0.5) * 0.22, wet);
		glow = max(glow * (1.0 - wet), wet * shine);
		polish = wet * (1.0 - step(0.8, shine));
	}
	// darker right next to the stage, and far away one calm colour
	vec2 out_of = max(abs(p) - half_field - 0.5, vec2(0.0));
	float gap = length(out_of);
	c *= mix(vec3(0.42, 0.36, 0.52), vec3(1.0), smoothstep(-0.1, 1.7, gap));
	float haze = smoothstep(5.0, 15.0, gap);
	c = mix(richer(c, 1.12), far, haze);
	vec3 n = normalize(vec3(lean.x, 1.0, lean.y)), v = in_world(INV_VIEW_MATRIX, VIEW);
	NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz);
	float own = max(glow, haze * 0.6);
	ALBEDO = c * (1.0 - own);
	EMISSION = c * own + c * around(n) * 0.34 * (1.0 - own) + mirrored(reflect(-v, n)) * (0.012 + 0.3 * polish) * (1.0 - haze);
	SPECULAR = polish;
	ROUGHNESS = 1.0;
}

void light() {
	float n = dot(NORMAL, LIGHT);
	if (LIGHT_IS_DIRECTIONAL) {
		DIFFUSE_LIGHT += LIGHT_COLOR / PI * mix(shade_tint.rgb * 0.5, vec3(1.2), smoothstep(0.1, 1.0, n) * ATTENUATION);
		SPECULAR_LIGHT += LIGHT_COLOR / PI * ATTENUATION * pow(max(dot(NORMAL, normalize(LIGHT + VIEW)), 0.0), 60.0) * SPECULAR_AMOUNT * 0.5;
	} else DIFFUSE_LIGHT += LIGHT_COLOR / PI * ATTENUATION * 0.8;
}
