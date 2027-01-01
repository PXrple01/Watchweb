// The field where you play: hewn slabs of stone with worn edges, deep joints between them, a frame of long stones,
// and in the middle the sign of the place, cut into the stone. The stone and the signs come from make/floors.mjs.
shader_type spatial;

#include "res://shaders/toy.gdshaderinc"

uniform vec3 bright : source_color;
uniform vec3 edge : source_color;
uniform vec2 half_field = vec2(12.0, 7.125);
uniform sampler2D stone : repeat_enable, filter_linear_mipmap_anisotropic; // rg leans, b how deep, a brighter or darker
uniform sampler2D carved : repeat_disable, filter_linear_mipmap_anisotropic; // rg to the middle of the line, b how far inside
varying vec2 place;

const float FRAME = 0.86; // how wide the long stones at the edge are

void vertex() {
	place = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
}

// Where the joint between two stones of a row really is: nobody has cut them all to the same length
float joint(float i, float row, float count) {
	return i + (i < 0.5 || i > count - 0.5 ? 0.0 : (dot_of(vec2(i * 1.7 + 3.0, row * 2.3 + 7.0)) - 0.5) * 0.3);
}

void fragment() {
	vec2 p = place, dx = dFdx(p), dy = dFdy(p), to = half_field - abs(p);
	float rim = min(to.x, to.y), fine = length(dx) + length(dy);
	vec4 wide = texture(stone, p * 0.07); // large and soft: edges are not straight, colours are not even
	vec2 wob = (texture(stone, p * 0.16 + 0.37).ba - 0.5) * vec2(0.0, 0.07);
	vec2 q = p + wob.yx * 0.7 + (wide.a - 0.5) * vec2(0.05, -0.04);
	// Which stone is it, and where in it
	vec2 from, size, cell;
	float framed = step(rim, FRAME);
	if (framed > 0.5) {
		bool side = to.x < to.y;
		float along = side ? q.y : q.x, across = (side ? to.x : to.y) - FRAME * 0.5, whole = side ? half_field.y : half_field.x;
		float n = floor(whole * 2.0 / 2.6), one = whole * 2.0 / n, i = clamp(floor((along + whole) / one), 0.0, n - 1.0);
		from = vec2(along + whole - (i + 0.5) * one, across);
		size = vec2(one, FRAME);
		cell = vec2(i + 40.0, side ? sign(p.x) * 3.0 + 60.0 : sign(p.y) * 5.0 + 90.0);
		if (i < 0.5 || i > n - 1.5) { // the stones in the corners are cut slanting
			float out_by = (to.x - to.y) * 0.7071 * (side ? -1.0 : 1.0);
			from.x = (i < 0.5 ? -1.0 : 1.0) * (size.x * 0.5 - min(out_by, size.x * 0.5 - (i < 0.5 ? -1.0 : 1.0) * from.x));
		}
	} else {
		vec2 inner = half_field - FRAME;
		vec2 count = floor(inner * 2.0 / vec2(1.95, 1.34)), one = inner * 2.0 / count, g = (q + inner) / one;
		float row = clamp(floor(g.y), 0.0, count.y - 1.0), start = 0.5 * mod(row, 2.0), last = count.x + start, x = clamp(g.x + start, start + 0.001, last - 0.001), i = floor(x);
		if (x < joint(i, row, count.x)) i -= 1.0;
		else if (x >= joint(i + 1.0, row, count.x)) i += 1.0;
		float a = max(joint(i, row, count.x), start), b = min(joint(i + 1.0, row, count.x), last);
		size = vec2((b - a) * one.x, one.y);
		from = vec2((x - (a + b) * 0.5) * one.x, (g.y - row - 0.5) * one.y);
		cell = vec2(i, row);
		float r = dot_of(cell + 21.0);
		if (r > 0.86 && size.x > 1.5) { // here and there two small ones instead of a large one
			float half_x = size.x * 0.5, s = from.x < 0.0 ? -1.0 : 1.0;
			from.x -= s * half_x * 0.5;
			size.x = half_x;
			cell.x += s * 0.25 + 17.0;
		}
	}
	float own = dot_of(cell + 3.0), other = dot_of(cell + 11.0);
	// The stone itself. Each slab shows another piece of it
	vec4 cut = textureGrad(stone, p * 0.21 + vec2(own, other) * 7.0, dx * 0.21, dy * 0.21);
	cut.b *= step(0.74, dot_of(cell + 31.0)); // only a few of them have a crack
	// Round corners and a worn edge that is not the same everywhere
	float worn = 0.085 + 0.075 * cut.a, corner = 0.15;
	vec2 e = abs(from) - size * 0.5 + corner;
	float inside = length(max(e, vec2(0.0))) + min(max(e.x, e.y), 0.0) - corner + 0.02 * (cut.a - 0.5);
	vec2 out_way = (e.x > 0.0 && e.y > 0.0 ? normalize(e) : (e.x > e.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0))) * sign(from);
	if (framed > 0.5) out_way = to.x < to.y ? vec2(-out_way.y * sign(p.x), out_way.x) : vec2(out_way.x, -out_way.y * sign(p.y));
	float gap = smoothstep(-0.05 - fine * 0.5, -0.022 + fine * 0.2, inside); // the joint
	float bend = smoothstep(-0.05 - worn, -0.045, inside);
	float top = 1.0 - gap;
	vec2 lean = out_way * bend * 0.85 * top;
	lean += (cut.rg - 0.5) * 0.5 * top + (vec2(own, other) - 0.5) * 0.07;
	float deep = cut.b * top;
	// What is carved: the sign in the middle, and a line with small cuts along the frame
	float big = min(half_field.x, half_field.y) * 0.62, in_it = 0.0, floor_of = 0.0;
	vec2 wall = vec2(0.0);
	vec2 at = p / (big * 2.2) + 0.5;
	vec4 line = textureGrad(carved, at, dx / (big * 2.2), dy / (big * 2.2));
	float d = (line.b - 0.5) * 0.14 * big; // in the size of the world, above 0 inside
	in_it = smoothstep(-0.018 - fine * 0.4, 0.018 + fine * 0.4, d);
	floor_of = smoothstep(0.0, 0.2, d);
	wall = (line.rg - 0.5) * 2.0 * in_it * (1.0 - 0.45 * floor_of);
	float lip = smoothstep(-0.075, -0.012, d) * (1.0 - in_it); // the edge of the cut catches light
	if (framed > 0.5) {
		float across = rim - FRAME * 0.5, along = to.x < to.y ? p.y : p.x, l = abs(abs(across) - 0.17), ring = 0.022 - l;
		float unit = 0.52, k = (fract(along / unit) - 0.5) * unit, chip = 0.05 - abs(across) * 0.72 - abs(k) * 0.42, m = max(ring, chip);
		float calm = smoothstep(0.03, 0.12, -inside - 0.05), on = smoothstep(-0.012 - fine * 0.4, 0.012 + fine * 0.4, m) * calm;
		vec2 way = ring > chip ? vec2(0.0, -sign(abs(across) - 0.17) * sign(across)) : vec2(-sign(k) * 0.5, -sign(across) * 0.86);
		way = to.x < to.y ? vec2(-way.y * sign(p.x), way.x) : vec2(way.x, -way.y * sign(p.y));
		in_it = max(in_it, on);
		floor_of = max(floor_of, 0.25 * on);
		wall += way * on * 0.8;
		lip = max(lip, smoothstep(-0.05, -0.008, m) * (1.0 - on) * calm);
	}
	in_it *= top;
	lean = mix(lean, lean * 0.6 + wall * 0.62, in_it);
	vec3 n = normalize(vec3(lean.x, 1.0, lean.y));
	NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz);

	// Colour: one calm tone, each stone a little different, paler where feet and hands have worn it
	float r = length(p / half_field);
	vec3 c = mix(bright, edge, smoothstep(0.35, 1.45, r) * 0.55);
	c *= 1.0 + 0.13 * (own - 0.5) + 0.05 * (cut.a - 0.5) + 0.08 * (wide.a - 0.5);
	c = mix(c, c * vec3(1.06, 0.97, 1.0), other - 0.3);
	c = richer(c, 1.12);
	c += (c * 0.34 + 0.004) * bend * (1.0 - smoothstep(-0.075, -0.045, inside)) * top; // worn edges are paler
	c += (c * 0.22 + 0.003) * lip * top;
	// Little light gets down there. It starts a bit before the joint, so that the slabs lie heavily in the ground
	float close = smoothstep(-0.3, -0.03, inside);
	vec3 dark = vec3(0.44, 0.36, 0.56);
	c *= mix(vec3(1.0), vec3(0.8, 0.75, 0.88), close * (1.0 - bend * 0.7));
	c *= mix(vec3(1.0), dark, max(gap * 0.95, deep * 0.6));
	c *= mix(vec3(1.0), vec3(0.72, 0.66, 0.82), in_it * (0.55 + 0.45 * (1.0 - floor_of)));
	c *= mix(vec3(0.4, 0.33, 0.5), vec3(1.0), smoothstep(-0.05, 0.5, rim)); // the edge of the field throws a soft shadow
	float open = (1.0 - gap * 0.8) * (1.0 - deep * 0.6) * (1.0 - in_it * 0.25);
	vec3 v = in_world(INV_VIEW_MATRIX, VIEW);
	ALBEDO = c;
	EMISSION = c * around(n) * 0.3 * open + mirrored(reflect(-v, n)) * 0.02 * open;
	AO = 1.0;
	SPECULAR = open;
	ROUGHNESS = 1.0;
}

void light() {
	float n = dot(NORMAL, LIGHT);
	if (LIGHT_IS_DIRECTIONAL) {
		DIFFUSE_LIGHT += LIGHT_COLOR / PI * mix(shade_tint.rgb * 0.5, vec3(1.3), smoothstep(0.2, 1.0, n) * ATTENUATION);
		SPECULAR_LIGHT += LIGHT_COLOR / PI * ATTENUATION * pow(max(dot(NORMAL, normalize(LIGHT + VIEW)), 0.0), 18.0) * 0.05 * SPECULAR_AMOUNT;
	} else DIFFUSE_LIGHT += LIGHT_COLOR / PI * ATTENUATION * 0.5;
}
