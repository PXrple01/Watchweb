// The world looks like a small model under a camera that is very close: what is far behind the field
// and right in front of it gets soft. The field itself always stays sharp.
shader_type canvas_item;
render_mode unshaded;

uniform sampler2D screen : hint_screen_texture, repeat_disable, filter_linear_mipmap;
uniform float way = 1.0; // 1: soft at the top, -1: soft at the bottom
uniform vec4 haze : source_color = vec4(1.0, 1.0, 1.0, 0.0); // a breath of light far away

void fragment() {
	float t = way > 0.0 ? 1.0 - UV.y : UV.y;
	float far = smoothstep(0.0, 0.9, t);
	vec2 step_of = SCREEN_PIXEL_SIZE * far * 5.0;
	float level = far * 2.2;
	vec3 c = textureLod(screen, SCREEN_UV, level).rgb * 2.0;
	for (int i = 0; i < 6; i++) {
		float a = float(i) * 1.0472 + 0.4;
		c += textureLod(screen, SCREEN_UV + vec2(cos(a), sin(a)) * step_of, level).rgb;
	}
	c /= 8.0;
	COLOR = vec4(mix(c, haze.rgb, haze.a * far), smoothstep(0.0, 0.12, t));
}
