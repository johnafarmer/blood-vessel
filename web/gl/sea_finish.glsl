// The finished picture out of the one with real light in it.
#include <shared>
#include <noise>
#include <sea_grain>
uniform sampler2D uFrom, uBloom;
// How far the eye is under the surface, how much of the sheet has run off, 1 when it went down.
uniform vec4 uSheet;
varying vec2 vAt;

/** A film curve. What is very bright turns pale before it turns flat, so a red never ends in a patch of one color. */
vec3 film(vec3 x) {
  float most = max(x.r, max(x.g, x.b)); x += max(most - .55, 0.) * vec3(.035, .060, .055);
  x *= .98; return clamp((x * (2.35 * x + .035)) / (x * (2.28 * x + .62) + .135), 0., 1.);
}

/** How thick the blood stands on the view at a place, 0 to 1. */
float sheetAt(vec2 p) {
  float wide = uScreen.x * uScreen.w, x = p.x * wide, lanes = (noise(vec2(x * 7., p.y * 1.3 + 3.)) * .6 + noise(vec2(x * 19., p.y * 2.1)) * .4 - .5) * .62, wave = noise(vec2(x * 3.1, uTime * .8)) - .5;
  if (uSheet.z > .5) return smoothstep(1., .0, uSheet.y + lanes * .8 + (p.y - .5) * .45);
  // Coming up it runs down in lanes. Before going down it stands before the lower part of the view and rises.
  float edge = 1.06 - uSheet.y * 1.42 + lanes * 1.5 * smoothstep(0., .25, uSheet.y) * (1.3 - uSheet.y) + wave * .16, run = uSheet.y < 1.2 ? smoothstep(.22, -.08, p.y - edge) * smoothstep(1.2, .75, uSheet.y) : 0.;
  float stands = smoothstep(.02, -.05, p.y - (1.12 + uSheet.x / .55 * 1.2) + wave * .22);
  return max(run, stands * smoothstep(-.6, -.45, uSheet.x));
}

void main() {
  vec2 at = vAt; float thick = 0.;
  if (uSheet.y < 1.3 || abs(uSheet.x) < .6) {
    vec2 e = vec2(.004, 0.); thick = sheetAt(vAt); vec2 lean = vec2(sheetAt(vAt + e.xy) - thick, sheetAt(vAt + e.yx) - thick); float grain = texture2D(uGrain, vAt * vec2(.5, .16) + vec2(0., uTime * .05)).a - .5;
    at = clamp(vAt - lean * .16 + thick * vec2(grain, grain * .6) * .05, 0., 1.);
    vec3 c = texture2D(uFrom, at).rgb; float light = max(c.r, max(c.g, c.b));
    vec3 blood = (uSeaLight + uSkyLow * .25) * vec3(.105, .0030, .0072) * (.30 + .9 * vAt.y + grain * 1.6) + vec3(.62, .030, .045) * light * exp(-thick * 1.5) * .30;
    c = mix(c, c * exp(-thick * vec3(1.5, 4.8, 4.2)) + blood * thick, smoothstep(0., .2, thick)) + (uSkyLow + uLightColor * .3) * smoothstep(.01, .09, abs(lean.y) + abs(lean.x)) * .05;
    gl_FragColor.rgb = c;
  } else gl_FragColor.rgb = texture2D(uFrom, at).rgb;
  vec3 c = gl_FragColor.rgb + texture2D(uBloom, at).rgb * .055 * (1. - thick * .7);
  vec2 q = (vAt - .5) * vec2(uScreen.x * uScreen.w, 1.); c *= 1. - .38 * smoothstep(.35, 1.15, length(q));
  c = pow(film(c), vec3(1. / 2.2));
  // Grain, less of it where it is bright.
  c += (hash(gl_FragCoord.xy + fract(uTime * 7.) * 97.) - .5) * mix(.018, .008, max(c.r, c.g));
  gl_FragColor = vec4(c, 1.);
}
