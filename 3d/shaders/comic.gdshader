// Everything solid looks like clay: matt, softly lit, with small dents as if made by hand, and dark where parts touch.
// Edges of the land get a thin line in a darker shade of their own colour, never black.
// The thick black line around it comes from outline.gdshader. Every figure leaves its number in the
// stencil (scripts/bodies.gd puts it here), so that its own black line can never be drawn on top of it.
shader_type spatial;
render_mode specular_disabled, cull_back;
stencil_mode write, compare_always, 0;

instance uniform vec4 tone : source_color, instance_index(0) = vec4(1.0, 1.0, 1.0, 0.0); // a colour that lies over everything, a says how much
instance uniform float line_width : instance_index(1) = 0.5;
uniform float dents = 1.0; // how small the dents are
global uniform vec4 shade_tint;

#include "res://shaders/flow.gdshaderinc"

varying vec4 edges;
varying vec3 spot;
varying vec2 light_and_gloss; // how much light gets there (make/shade.mjs) and how much it shines

void vertex() {
	edges = CUSTOM1;
	light_and_gloss = UV.yx;
	spot = VERTEX * dents;
	VERTEX = flowing(VERTEX);
}

void fragment() {
	float glow = COLOR.a;
	vec3 c = COLOR.rgb;
	float d = min(min(edges.x, edges.y), min(edges.z, edges.w)), soft = max(fwidth(d), 0.0001);
	float line = (1.0 - smoothstep(line_width - soft, line_width + soft * 0.5, d)) * clamp(line_width / soft, 0.0, 1.0);
	c = mix(c, tone.rgb, tone.a);
	c *= mix(vec3(1.0), vec3(0.42, 0.38, 0.5), line * 0.8 * (1.0 - tone.a));
	// Where little light gets in, the colour turns deeper, not grey
	float open = smoothstep(0.1, 0.92, light_and_gloss.x);
	c *= mix(vec3(0.36, 0.27, 0.46), vec3(1.0), mix(1.0, open, 1.0 - glow));
	// Large soft dents and a few smaller ones
	vec3 p = spot;
	vec3 bump = vec3(cos(p.y * 0.62 + p.z * 0.41), cos(p.z * 0.57 + p.x * 0.45), cos(p.x * 0.6 + p.y * 0.39)) * 0.075
		+ vec3(cos(p.z * 1.7 - p.y * 1.1), cos(p.x * 1.5 + p.z * 1.3), cos(p.y * 1.6 - p.x * 1.2)) * 0.04;
	NORMAL = normalize(NORMAL + bump * (1.0 - 0.7 * light_and_gloss.y));
	// A soft bright edge, as if some light came from behind
	float edge = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.6);
	float up = (INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).y * 0.5 + 0.5;
	ALBEDO = c * (1.0 - glow);
	EMISSION = c * glow * 1.15 + (c * 0.6 + 0.1) * edge * up * open * 0.3 * (1.0 - glow);
	ROUGHNESS = 1.0;
}

void light() {
	float n = dot(NORMAL, LIGHT);
	vec3 between = normalize(LIGHT + VIEW);
	float shine = max(dot(NORMAL, between), 0.0), gloss = light_and_gloss.y;
	if (LIGHT_IS_DIRECTIONAL) {
		vec3 sun = mix(LIGHT_COLOR, vec3(dot(LIGHT_COLOR, vec3(0.34))), 0.45); // white stays nearly white
		float lit = smoothstep(-0.45, 1.0, n) * mix(0.3, 1.0, ATTENUATION);
		// Clay lets a little light in: the border between light and shadow is warm
		vec3 warm = vec3(0.16, 0.05, 0.03) * smoothstep(-0.35, 0.1, n) * (1.0 - smoothstep(0.1, 0.6, n));
		// Dark colours get more light than bright ones, so that white keeps its form
		float most = mix(1.2, 0.93, smoothstep(0.45, 0.95, dot(ALBEDO, vec3(0.34))));
		DIFFUSE_LIGHT += sun / PI * (mix(shade_tint.rgb * 0.86, vec3(most), lit) + warm);
		SPECULAR_LIGHT += sun / PI * ATTENUATION * light_and_gloss.x * (pow(shine, 12.0) * 0.1 + smoothstep(0.35, 0.9, pow(shine, 46.0)) * gloss * 0.9);
	} else DIFFUSE_LIGHT += LIGHT_COLOR / PI * min(ATTENUATION, 0.3) * (0.35 + 0.65 * smoothstep(-0.2, 0.7, n));
}
