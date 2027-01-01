// Everything solid looks like a small toy of varnished clay: soft light from above, small dents as if made by hand,
// a gentle shine, a bright edge, and dark where parts touch.
// The thick black line around it comes from outline.gdshader. Every figure leaves its number in the
// stencil (scripts/bodies.gd puts it here), so that its own black line can never be drawn on top of it.
shader_type spatial;
render_mode cull_back;
stencil_mode write, compare_always, 0;

instance uniform vec4 tone : source_color, instance_index(0) = vec4(1.0, 1.0, 1.0, 0.0); // a colour that lies over everything, a says how much
uniform float dents = 1.0; // how small the dents are
uniform float varnish = 1.0; // the land shines less than the figures

#include "res://shaders/toy.gdshaderinc"
#include "res://shaders/flow.gdshaderinc"

varying vec3 spot;
varying vec2 light_and_gloss; // how much light gets there (make/shade.mjs) and how much it shines
varying float open;
varying float above; // how far it is to the ground, in parts of the body

void vertex() {
	light_and_gloss = UV.yx;
	spot = VERTEX * dents;
#ifdef STILL
	above = 1000.0;
#else
	VERTEX = resting(flowing(VERTEX), MODEL_MATRIX, 0.02);
	above = (dot((MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz, ground.xyz) - ground.w) / max(length(MODEL_MATRIX[1].xyz), 0.0001);
#endif
}

void fragment() {
	float glow = COLOR.a, gloss = light_and_gloss.y;
	vec3 c = richer(COLOR.rgb, 1.14);
	c = mix(c, tone.rgb, tone.a);
	// Where little light gets in, the colour turns deeper, not grey
	open = smoothstep(0.1, 0.92, light_and_gloss.x);
	c *= mix(vec3(0.34, 0.25, 0.44), vec3(1.0), mix(1.0, open, 1.0 - glow));
	// The ground takes light away: whoever stands on it gets darker towards the feet, most where it looks down
	vec3 straight = in_world(INV_VIEW_MATRIX, NORMAL);
	float low = (1.0 - smoothstep(0.0, 15.0, above)) * (0.62 - 0.38 * straight.y) * (1.0 - glow);
	c *= mix(vec3(1.0), vec3(0.3, 0.22, 0.42), low * low * 0.35 + low * 0.55);
	open *= 1.0 - 0.6 * low;
	// Large soft dents and a few smaller ones
	vec3 p = spot + sin(spot.yzx * 0.23 + 1.3) * 2.6; // bent, or the dents would stand in rows
	vec3 bump = vec3(cos(p.y * 0.47 + p.z * 0.31), cos(p.z * 0.43 + p.x * 0.35), cos(p.x * 0.45 + p.y * 0.29)) * 0.085
		+ vec3(cos(p.z * 1.1 - p.y * 0.8), cos(p.x * 1.0 + p.z * 0.9), cos(p.y * 1.05 - p.x * 0.85)) * 0.03;
	NORMAL = normalize(NORMAL + bump * (1.0 - 0.7 * gloss));
	vec3 n = in_world(INV_VIEW_MATRIX, NORMAL), v = in_world(INV_VIEW_MATRIX, VIEW);
	float turned = 1.0 - clamp(dot(n, v), 0.0, 1.0);
	// The varnish: hardly anything from the front, more at the edges
	float mirror = (0.035 + 0.2 * gloss + (0.24 + 0.3 * gloss) * pow(turned, 3.0)) * varnish;
	vec3 shine = mirrored(reflect(-v, n)) * mirror * 0.8 * mix(0.25, 1.0, open);
	// A soft bright edge, as if some light came from behind
	float rim = pow(turned, 2.4) * smoothstep(-0.3, 0.8, n.y) * open;
	float bare = 1.0 - 0.7 * smoothstep(0.35, 0.95, dot(c, vec3(0.34))); // bright colours need no more light at their edge
	ALBEDO = c * (1.0 - glow);
	EMISSION = c * glow * 1.3 + (c * (around(n) * 0.27 + sky_tint.rgb * shade_tint.rgb * fill(n) * 0.14) * mix(0.35, 1.0, open) + shine + (c * 0.5 + 0.06) * rim * 0.2 * bare) * (1.0 - glow);
	ROUGHNESS = 1.0;
}

void light() {
	float n = dot(NORMAL, LIGHT), gloss = light_and_gloss.y;
	if (LIGHT_IS_DIRECTIONAL) {
		float shine = max(dot(NORMAL, normalize(LIGHT + VIEW)), 0.0);
		vec3 sun = mix(LIGHT_COLOR, vec3(dot(LIGHT_COLOR, vec3(0.34))), 0.35); // white stays nearly white
		float shadow = mix(0.22, 1.0, ATTENUATION), lit = smoothstep(-0.12, 1.0, n) * shadow;
		// Clay lets a little light in: the border between light and shadow glows in its own colour
		// Red light gets further into it than blue light, so the border is a bit warmer
		vec3 warm = (ALBEDO * vec3(0.42, 0.24, 0.24) + vec3(0.07, 0.014, 0.012)) * smoothstep(-0.35, 0.08, n) * (1.0 - smoothstep(0.08, 0.55, n)) * shadow;
		// Dark colours get more light than bright ones, so that white keeps its form
		float most = mix(1.02, 0.5, smoothstep(0.3, 0.95, dot(ALBEDO, vec3(0.34))));
		DIFFUSE_LIGHT += sun / PI * (mix(shade_tint.rgb * 0.34, vec3(most * 1.16), lit) + warm);
		// Clay is matt: a wide soft shine, and a small clear one only on what is polished
		SPECULAR_LIGHT += sun / PI * ATTENUATION * open * varnish * (pow(shine, 7.0) * 0.07 + pow(shine, 34.0) * (0.07 + 0.1 * gloss) + smoothstep(0.3, 0.8, pow(shine, 60.0)) * gloss * 0.75);
	} else DIFFUSE_LIGHT += LIGHT_COLOR / PI * min(ATTENUATION, 0.3) * (0.35 + 0.65 * smoothstep(-0.2, 0.7, n));
}
