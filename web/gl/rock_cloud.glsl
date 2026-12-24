// A cloud that repeats, once, for every piece of mist to be cut from.
varying vec2 vAt;
#include <noise>
float grid(vec2 p, float n, float s) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); vec2 e = vec2(0., 1.);
  return mix(mix(hash(mod(i, n) + s), hash(mod(i + e.yx, n) + s), f.x), mix(hash(mod(i + e.xy, n) + s), hash(mod(i + 1., n) + s), f.x), f.y); }
void main() {
  vec2 q = vAt + .05 * vec2(grid(vAt * 4., 4., 1.), grid(vAt * 4., 4., 2.)); float h = 0., a = .5, n = 4.;
  for (int i = 0; i < 6; i++) { h += a * grid(q * n, n, float(i) * 5.3); n *= 2.; a *= .52; }
  gl_FragColor = vec4(vec3(clamp(h, 0., 1.)), 1.);
}
