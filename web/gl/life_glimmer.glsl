#include <life>
#include <sea_shape>
uniform vec4 uUnder, uTurned, uRing;
varying vec3 vWorld; varying vec2 vOff;
void main() {
  float down = max(-uUnder.z, 0.), size = uUnder.w; vec2 lean = vec2(0.); for (int i = 0; i < 3; i++) lean += texture(uSlopes, vec3((vWorld.xz + uDrift) / uTiles[i] + .5 / 128., float(i))).xy;
  // Every slope shows another part of what is below, so the shape swims and breaks.
  vec2 at = vOff + lean * (1.5 + down * .75), ahead = normalize(uTurned.xy + 1e-5), q = vec2(dot(at, vec2(-ahead.y, ahead.x)), dot(at, ahead)) / size; float blur = 1. + down * .16;
  // Multiplied out, because pow of a number below 0 may be anything, and on some cards it is no number and turns the sea black.
  float bow = (q.y + q.x * q.x * 1.2 - .02) * 7. / blur, tips = q.x * q.x * 4.41 / (blur * blur), fins = exp(-bow * bow - tips * tips), heart = exp(-dot(q, q) * 34. / (blur * blur)), wide = exp(-dot(q, q) * 2.6 / blur);
  float lens = .55 + 1.5 * smoothstep(-.06, .20, lean.x * .6 + lean.y * .8), up = max(uUnder.z, 0.), light = uTurned.z * mix(.10, 1., uNight) * exp(-down * .115) * exp(-up * .16);
  vec3 c = (PERIWINKLE * (fins * .55 / blur + wide * .10) + mix(PERIWINKLE, PEARL, .35) * heart * (.35 + .5 * uTurned.w) / blur) * lens * light * (up > 0. ? .45 : 1.);
  // Where it fell back a ring of light runs out.
  float old = uTime - uRing.z; if (old < 4.) { float r = distance(vWorld.xz, uRing.xy) / uRing.w, d = (r - .12 - old * .30) * 14. / (1. + old); c += PERIWINKLE * exp(-d * d) * exp(-old * 1.1) * .35 * lens * mix(.15, 1., uNight) + PERIWINKLE * exp(-r * r * 9.) * exp(-old * .9) * .5 * lens * mix(.1, 1., uNight); }
  vec2 edge = abs(vOff) / (size * 1.5 + 2.4 * down + 6.); c *= smoothstep(2., 1.5, max(edge.x, edge.y)); c *= smoothstep(.0, .10, normalize(uEye - vWorld).y);
  // It belongs to the skin of the sea: the picture's own depth says where that is.
  float here = metersAhead(gl_FragCoord.z), there = metersAhead(textureLod(uSceneDepth, gl_FragCoord.xy * uScreen.zw, 0.).x); c *= smoothstep(1. + here * .045, .3 + here * .015, abs(there - here));
  gl_FragColor = vec4(airGlow(c, vec3(vWorld.x, max(vWorld.y, 0.), vWorld.z)), 1.);
}
