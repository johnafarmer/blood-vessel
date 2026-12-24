// The pearl of a skate and the light around it, on one card that faces the eye. It is a round opal: clouds of color lie at several depths in it, and a hot heart far inside.
#include <life>
varying vec3 vWorld; varying vec2 vAt;
// How much of the card the pearl itself takes, open, glow, dying.
uniform vec4 uPearlShow;
void main() {
  float r = length(vAt), k = r / uPearlShow.x, open = uPearlShow.y, glow = uPearlShow.z, dying = uPearlShow.w, w = fwidth(k) * 1.3;
  float body = 1. - smoothstep(1. - w, 1. + w * .2, k), up = sqrt(max(1. - k * k, 0.)), last = 1. - smoothstep(.50, .56, dying), full = (.10 + .90 * open + 1.1 * dying) * last; vec3 c = vec3(0.);
  // Near the eye it is a thing to look into, and far off a light to steer by.
  float close = 1. - smoothstep(.008, .07, w);
  if (body > 0.) {
    vec3 n = vec3(vAt / uPearlShow.x, up), look = (vec4(n, 0.) * viewMatrix).xyz;
    // Three shells of cloud, each further in, so they slide over each other as the eye moves.
    float a = fbm(look * 1.9 + vec3(0., uTime * .05, 0.)), b = fbm(look * 1.3 + n.z * .8 + 7. - uTime * .04), d = fbm(vec3(n.xy * .8, n.z * .4 + uTime * .06) + look * .6 + 19.);
    vec3 shell = opal(a * 1.7 + up * .35), deep = mix(vec3(.52, .60, 1.), vec3(1., .66, .62), smoothstep(.35, .65, d));
    // It is milk all through, lit from its middle, and colors stand in it like in oil.
    vec3 milk = mix(vec3(.62, .60, .92), vec3(1., .84, .80), smoothstep(.30, .70, a)), fire = .5 + .5 * cos(6.2831853 * (b * 2.4 + up * .5 + vec3(.05, .40, .66)));
    c = (milk * (.55 + .45 * up) + (fire - .45) * mix(.42, .85, close) * smoothstep(.25, .60, d) + deep * .22 * up) * (.16 + mix(.80, .40, close) * full) + shell * smoothstep(.55, .78, a) * .10;
    float heart = exp(-dot(n.xy - vec2(.10, -.08), n.xy - vec2(.10, -.08)) * mix(9., 3.6, clamp(full, 0., 1.))); c += vec3(1., .95, .90) * heart * (.06 + mix(1.6, .62, close) * full);
    // Its own dark edge, then a thin bright rim, and a window of light above.
    c *= mix(.72, 1., smoothstep(.0, .5, up)); c += vec3(.78, .80, 1.) * pow(1. - up, 5.) * (.22 + .5 * full);
    vec2 win = (n.xy - vec2(-.34, .46)) * mat2(.8, .6, -.6, .8); c += vec3(1.) * (1. - smoothstep(.09, .16, length(win * vec2(.7, 1.5)))) * .30;
    c *= body * last * (.55 + .55 * glow);
  }
  float out_ = max(k - 1., 0.) * step(.0, k), fade = pow(max(1. - r, 0.), 2.), beat = .92 + .08 * sin(uTime * 1.7);
  vec3 halo = vec3(.92, .84, .96) * exp(-out_ * 2.6) * .75 + mix(PERIWINKLE, LAVENDER, .35) * exp(-out_ * .62) * .42;
  c += halo * fade * (full * mix(.95, .30, close) + .05 * glow * last) * beat * (1. - body);
  gl_FragColor = vec4(airGlow(c, vWorld), body * .94 * last);
}
