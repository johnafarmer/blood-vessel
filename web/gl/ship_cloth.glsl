// A smooth surface through the points of a cloth, which web/view/ship/cloth.js keeps in a picture.
#define CLOTH 17
uniform sampler2D uCloth; uniform float uClothRow;
vec4 pull_(float t) { float s = 1. - t; return vec4(s * s * s, 4. - 6. * t * t + 3. * t * t * t, 1. + 3. * t + 3. * t * t - 3. * t * t * t, t * t * t) / 6.; }
vec4 lean_(float t) { float s = 1. - t; return vec4(-s * s, -4. * t + 3. * t * t, 1. + 2. * t - 3. * t * t, t * t) * .5; }
void clothAt(vec2 at, out vec3 place, out vec3 normal_) {
  vec2 g = clamp(at, 0., 1.) * float(CLOTH - 1); ivec2 i = ivec2(min(floor(g), vec2(float(CLOTH - 2)))); vec2 f = g - vec2(i);
  vec4 x = pull_(f.x), y = pull_(f.y), dx = lean_(f.x), dy = lean_(f.y); vec3 p = vec3(0.), a = vec3(0.), b = vec3(0.); int down = int(uClothRow + .5) * (CLOTH + 2);
  for (int r = 0; r < 4; r++) for (int c = 0; c < 4; c++) { vec3 q = texelFetch(uCloth, i + ivec2(c, r + down), 0).xyz; p += q * x[c] * y[r]; a += q * dx[c] * y[r]; b += q * x[c] * dy[r]; }
  vec3 n = cross(a, b); place = p; normal_ = dot(n, n) > 1e-12 ? normalize(n) : vec3(0., 1., 0.);
}
