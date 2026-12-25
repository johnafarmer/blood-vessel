// The sign that a shot is good, on one small card before the pearl: two old gold points that hold it between them, and a warm glint in it.
// Measured in hundredths of its width at rest. The pearl is in the middle, up is up in the picture.
#include <life>
varying vec3 vWorld; varying vec2 vAt;
// Meters to one hundredth, how far it has come up, how far the points stand further out than at rest, how far the glint reaches.
uniform vec4 uSign;
/** How far it is to the edge of the left point, less than 0 inside. It looks to the right: a long tail, two barbs, a tip. */
float point(vec2 p) {
  vec2 v[6] = vec2[6](vec2(-49., 0.), vec2(-35., 2.), vec2(-38., 6.), vec2(-22., 0.), vec2(-38., -6.), vec2(-35., -2.));
  float d = dot(p - v[0], p - v[0]), s = 1.;
  for (int i = 0, j = 5; i < 6; j = i, i++) {
    vec2 e = v[j] - v[i], w = p - v[i], b = w - e * clamp(dot(w, e) / dot(e, e), 0., 1.); d = min(d, dot(b, b));
    bvec3 c = bvec3(p.y >= v[i].y, p.y < v[j].y, e.x * w.y > e.y * w.x); if (all(c) || all(not(c))) s = -s;
  }
  return s * sqrt(d);
}
void main() {
  // One pixel, in hundredths.
  float px = max(fwidth(vAt.x), 1e-4), d = point(vec2(uSign.z - abs(vAt.x), vAt.y)), edge = max(1., px * .8), down = clamp(.5 - vAt.y / 12., 0., 1.);
  float gold = 1. - smoothstep(-.5 * px, .5 * px, d), dark = (1. - smoothstep(edge - .5 * px, edge + .5 * px, d)) * .85;
  vec3 c = mix(mix(vec3(1., .82, .58), vec3(1., .64, .22), smoothstep(0., .51, down)), vec3(.57, .21, .048), smoothstep(.51, 1., down));
  c = c * 1.05 * gold + vec3(.022, .006, .007) * dark * (1. - gold); float cover = max(gold, dark);
  c += vec3(1., .42, .10) * .16 * exp(-max(d, 0.) * .42) * (1. - cover);
  // From nearly white over ivory to amber, and out to nothing.
  float r = length(vAt), k = r / uSign.w, much = mix(1., .85, smoothstep(.18, .38, k)); much = mix(mix(much, .26, smoothstep(.38, .66, k)), 0., smoothstep(.66, 1., k));
  vec3 warm = mix(mix(vec3(1.5, 1.42, 1.15), vec3(1.35, 1.10, .72), smoothstep(0., .18, k)), vec3(1., .46, .10), smoothstep(.18, .42, k));
  warm += vec3(.7, .66, .5) * (1. - smoothstep(.12, .22, k));
  c = mix(c, warm, much); cover = mix(cover, 1., much * .8);
  // It is for the eye at the guns, so the blood takes less of it than of the skate.
  c = mix(c, airGlow(c, vWorld), .3);
  gl_FragColor = vec4(c, cover) * uSign.y;
}
