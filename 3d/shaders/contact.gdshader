// The soft dark spot below something that stands on the ground, in the colour of the shadows.
shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, shadows_disabled;

global uniform vec4 shade_tint;

void fragment() {
	float d = length(UV * 2.0 - 1.0);
	ALBEDO = shade_tint.rgb * 0.08;
	ALPHA = 0.72 * (1.0 - smoothstep(0.55, 1.0, d));
}
