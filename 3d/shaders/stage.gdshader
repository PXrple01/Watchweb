// Behind the menus: the land gets soft the further it is away, and it is evening: a little darker and more violet than in the game, and just as clean.
shader_type canvas_item;
render_mode unshaded;

uniform sampler2D screen : hint_screen_texture, repeat_disable, filter_linear_mipmap;
uniform float much = 1.0; // 0: nothing at all, 1: everything

void fragment() {
	float far = smoothstep(0.66, 0.42, UV.y), near = smoothstep(0.86, 1.05, UV.y), soft = max(far, near * 0.7) * much;
	vec2 step_of = SCREEN_PIXEL_SIZE * soft * 2.4;
	float level = soft * 1.3;
	vec3 c = textureLod(screen, SCREEN_UV, level).rgb * 2.0;
	for (int i = 0; i < 6; i++) {
		float a = float(i) * 1.0472 + 0.4;
		c += textureLod(screen, SCREEN_UV + vec2(cos(a), sin(a)) * step_of, level).rgb;
	}
	c /= 8.0;
	c = mix(c, c * vec3(0.78, 0.72, 0.92) + vec3(0.02, 0.012, 0.04), much);
	COLOR = vec4(c, 1.0);
}
