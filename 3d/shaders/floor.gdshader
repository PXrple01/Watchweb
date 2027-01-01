// The field where you play: hewn slabs of stone. Their round edges, the joints between them and all that is carved
// are real, they come from make/slabs.mjs. Here the stone gets its colour, its rough surface and its light.
shader_type spatial;

#include "res://shaders/toy.gdshaderinc"

uniform vec3 bright : source_color;
uniform vec3 edge : source_color;
uniform vec2 half_field = vec2(12.0, 7.125);
uniform sampler2D stone : repeat_enable, filter_linear_mipmap_anisotropic; // rg leans, a brighter or darker
varying vec2 place;
varying vec3 way; // where the stone looks
varying float worn; // 1 is an edge that many feet have worn
varying float down; // how deep in a joint or a cut it is, 1 is the ground
varying vec4 how; // how much sky it sees, how much sun it gets, and two numbers that only this slab has

void vertex() {
	place = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
	way = CUSTOM0.xyz;
	worn = CUSTOM0.w;
	down = clamp((-0.02 - VERTEX.y) / 0.15, 0.0, 1.0);
	how = CUSTOM1;
}

void fragment() {
	// At the rim of a steep wall the card guesses beyond the end, that would be a glittering dot
	vec4 own = clamp(how, 0.0, 1.0);
	vec2 p = place, to = half_field - abs(p);
	float rim = min(to.x, to.y), sky = own.x;
	vec4 wide = texture(stone, p * 0.07); // large and soft: colours are not even
	vec4 cut = textureGrad(stone, p * 0.21 + own.zw * 7.0, dFdx(p) * 0.21, dFdy(p) * 0.21); // each slab shows another piece of it
	vec3 n = normalize(vec3(clamp(way.xz, -1.0, 1.0), clamp(way.y, 0.05, 1.0)).xzy);
	n = normalize(n + vec3((cut.r - 0.5) * 0.5 + (own.z - 0.5) * 0.07, 0.0, (cut.g - 0.5) * 0.5 + (own.w - 0.5) * 0.07) * n.y);
	NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz);

	// Colour: one calm tone, each stone a little different, paler where feet and hands have worn it
	vec3 c = mix(bright, edge, smoothstep(0.35, 1.45, length(p / half_field)) * 0.55);
	c *= 1.0 + 0.13 * (own.z - 0.5) + 0.05 * (cut.a - 0.5) + 0.08 * (wide.a - 0.5);
	c = mix(c, c * vec3(1.06, 0.97, 1.0), own.w - 0.3);
	c = richer(c, 1.12);
	c += (c * 0.22 + 0.003) * clamp(worn, 0.0, 1.0);
	// Little light gets down there
	vec3 v = in_world(INV_VIEW_MATRIX, VIEW);
	float open = sky * (1.0 - mix(0.8, 0.36, smoothstep(0.15, 0.45, v.y)) * clamp(down, 0.0, 1.0)); // who looks along the ground sees only the walls, they have to be dark
	c *= mix(vec3(0.38, 0.31, 0.5), vec3(1.0), smoothstep(0.1, 0.95, open));
	c *= mix(vec3(0.4, 0.33, 0.5), vec3(1.0), smoothstep(-0.05, 0.5, rim)); // the edge of the field throws a soft shadow
	ALBEDO = c;
	EMISSION = c * around(n) * 0.3 * open + mirrored(reflect(-v, n)) * 0.02 * open;
	AO = 1.0;
	SPECULAR = own.y;
	ROUGHNESS = 1.0;
}

void light() {
	float n = dot(NORMAL, LIGHT);
	if (LIGHT_IS_DIRECTIONAL) {
		float sun = ATTENUATION * clamp(how.y, 0.0, 1.0); // the walls of the joints stand in each other's way
		DIFFUSE_LIGHT += LIGHT_COLOR / PI * mix(shade_tint.rgb * 0.5, vec3(1.3), smoothstep(0.2, 1.0, n) * sun);
		SPECULAR_LIGHT += LIGHT_COLOR / PI * sun * pow(max(dot(NORMAL, normalize(LIGHT + VIEW)), 0.0), 18.0) * 0.05;
	} else DIFFUSE_LIGHT += LIGHT_COLOR / PI * ATTENUATION * 0.5;
}
