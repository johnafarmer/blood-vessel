// Draws four pictures of a torn sheet of drops into one texture: rg how each drop is rounded, a how late it goes as the sheet tears.
#include <noise>
varying vec2 vAt;
void main() {
  vec2 cell = floor(vAt * 2.), q = fract(vAt * 2.); float seed = cell.x * 3. + cell.y * 7. + 1.; vec2 lean = vec2(0.); float hold = 0.;
  // Webs of blood that still hang together, then drops of three sizes, fewer of the large ones.
  vec2 w = q * 9. + seed * 11.; w += vec2(fbm(w * .7), fbm(w * .7 + 9.)) * 2.4; float web = 1. - abs(fbm(w) * 2. - 1.) * 3.2; web = smoothstep(.45, 1., web) * smoothstep(.62, .12, length(q - vec2(.40, .5)));
  hold = web * .60; lean = vec2(dFdx(web), dFdy(web)) * -30. * step(.05, web);
  for (int k = 0; k < 3; k++) {
    float many = k == 0 ? 25. : k == 1 ? 47. : 80.; vec2 p = q * many, i = floor(p), f = p - i;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 o = i + vec2(x, y), r = hash2(o + seed * 17. + float(k) * 5.); float size = mix(.10, .46, pow(hash(o + seed + 31.), 3.)); vec2 d = (f - vec2(x, y) - .15 - .7 * r) / size; float l = dot(d, d);
      vec2 at = (o + .5) / many - .5; float here = step(.38 + 1.1 * dot(at, at) * 2., hash(o * 1.7 + seed)) * step(max(abs(at.x), abs(at.y)), .47);
      if (l < 1. && here > 0.) { float h = sqrt(1. - l) * (.45 + .55 * hash(o + 3.7 + seed)); if (h > hold) { hold = h; lean = d; } }
    }
  }
  gl_FragColor = vec4(lean * .5 + .5, 0., hold);
}
