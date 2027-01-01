// The soft dark spot below something that stands on the ground, in the colour of the shadows.
shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, shadows_disabled;

global uniform vec4 shade_tint;

varying flat vec4 how; // how dark, and how much of it lies tightly around the foot

void vertex() {
	how = INSTANCE_CUSTOM;
}

void fragment() {
	float d = length(UV * 2.0 - 1.0);
	ALBEDO = shade_tint.rgb * 0.08;
	float wide = 1.0 - smoothstep(0.0, 1.0, d);
	ALPHA = how.z > 0.5 ? 0.72 * (1.0 - smoothstep(0.55, 1.0, d)) : how.x * mix(wide * wide, 1.0 - pow(smoothstep(0.42, 1.0, d), 0.55), how.y);
}
