// Everything solid: flat colours in two steps of light, thin black lines on the edges.
// The thick line around it comes from outline.gdshader.
shader_type spatial;
render_mode specular_disabled, cull_back;

instance uniform vec4 tone : source_color, instance_index(0) = vec4(1.0, 1.0, 1.0, 0.0); // a colour that lies over everything, a says how much
instance uniform float line_width : instance_index(1) = 0.5;
uniform vec4 ink : source_color = vec4(0.02, 0.02, 0.047, 1.0);
global uniform vec4 shade_tint;

varying vec3 edges;
varying float line_on;

void vertex() {
	edges = CUSTOM1.xyz;
	line_on = CUSTOM1.w;
}

void fragment() {
	float glow = COLOR.a;
	vec3 c = COLOR.rgb;
	float d = min(edges.x, min(edges.y, edges.z)), soft = max(fwidth(d), 0.0001);
	float line = (1.0 - smoothstep(line_width * line_on - soft, line_width * line_on + soft * 0.5, d)) * step(0.01, line_on) * clamp(line_width / soft, 0.0, 1.0);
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
