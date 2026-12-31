// Everything solid: flat colours in two steps of light, thin black lines on the edges.
// The thick line around it comes from outline.gdshader.
shader_type spatial;
render_mode specular_disabled, cull_back;

instance uniform vec4 tone : source_color, instance_index(0) = vec4(1.0, 1.0, 1.0, 0.0); // a colour that lies over everything, a says how much
instance uniform float line_width : instance_index(1) = 0.5;
uniform vec4 ink : source_color = vec4(0.02, 0.02, 0.047, 1.0);
global uniform vec4 shade_tint;

#include "flow.gdshaderinc"

varying vec4 edges;

void vertex() {
	edges = CUSTOM1;
	VERTEX = flowing(VERTEX);
}

void fragment() {
	float glow = COLOR.a;
	vec3 c = COLOR.rgb;
	float d = min(min(edges.x, edges.y), min(edges.z, edges.w)), soft = max(fwidth(d), 0.0001);
	float line = (1.0 - smoothstep(line_width - soft, line_width + soft * 0.5, d)) * clamp(line_width / soft, 0.0, 1.0);
	c = mix(c, tone.rgb, tone.a);
	c = mix(c, ink.rgb, line * 0.85 * (1.0 - tone.a));
	ALBEDO = c * (1.0 - glow);
	EMISSION = c * glow * 1.15;
	ROUGHNESS = 1.0;
}

void light() {
	float n = dot(NORMAL, LIGHT);
	float lit = smoothstep(0.0, 0.07, n) * 0.62 + smoothstep(0.52, 0.6, n) * 0.38;
	if (LIGHT_IS_DIRECTIONAL) DIFFUSE_LIGHT += LIGHT_COLOR / PI * mix(shade_tint.rgb, vec3(1.0), lit * ATTENUATION);
	else DIFFUSE_LIGHT += LIGHT_COLOR / PI * ATTENUATION * (0.35 + 0.65 * smoothstep(-0.2, 0.5, n));
}
