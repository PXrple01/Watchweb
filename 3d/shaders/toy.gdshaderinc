// The light of a small toy world on a table: a large soft lamp above it, bright sky from everywhere,
// colour that comes back from the ground, and surfaces that shine a little, like varnished clay.
global uniform vec4 shade_tint; // the colour of the shadows
global uniform vec4 sky_tint; // what comes from above
global uniform vec4 ground_tint; // what comes back from below

vec3 in_world(mat4 back, vec3 way) {
	return normalize((back * vec4(way, 0.0)).xyz);
}

// Light from all sides. n: where the surface looks, in the world
vec3 around(vec3 n) {
	return mix(ground_tint.rgb * 0.75, sky_tint.rgb, smoothstep(-0.7, 0.9, n.y));
}

// What a smooth surface mirrors: a wide lamp from the left, the sky, and the dark table below
vec3 mirrored(vec3 r) {
	float lamp = smoothstep(0.72, 0.98, dot(r, normalize(vec3(-0.53, 0.72, 0.45))));
	return mix(ground_tint.rgb * 0.35, sky_tint.rgb, smoothstep(-0.35, 0.75, r.y)) * 0.8 + vec3(1.0, 0.97, 0.93) * lamp * 0.9;
}

// A little cool light from the other side, so that what the lamp does not reach keeps its form
float fill(vec3 n) {
	return smoothstep(0.0, 1.0, dot(n, vec3(0.77, 0.3, -0.56)));
}

vec3 richer(vec3 c, float much) {
	return max(mix(vec3(dot(c, vec3(0.3, 0.55, 0.15))), c, much), vec3(0.0));
}

float dot_of(vec2 p) {
	p = fract(p * vec2(123.34, 345.45));
	p += dot(p, p + 34.345);
	return fract(p.x * p.y);
}

// Soft hills, 0 to 1
float hills(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
	return mix(mix(dot_of(i), dot_of(i + vec2(1.0, 0.0)), f.x), mix(dot_of(i + vec2(0.0, 1.0)), dot_of(i + vec2(1.0, 1.0)), f.x), f.y);
}
