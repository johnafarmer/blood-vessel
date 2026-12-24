// What the coast is made of. Every material of the coast includes this and calls rockSkin() first.
#ifndef OCEAN_ROCK_LOOK
#define OCEAN_ROCK_LOOK
#include <noise>
#include <rock_cold>
varying vec2 vSkin;
uniform mat3 normalMatrix;
uniform sampler2D uSkinNormal, uSkinLook, uStoneGrain;
struct Rock { vec3 n; float open; vec4 look; };
/** How uneven the skin is inside one point of the picture. Far away it makes a surface dull instead of glittering. */
float uneven = 0.;
Rock rockSkin() { vec4 a = texture2D(uSkinNormal, vSkin, .8); float l = clamp(length(a.xyz), .3, 1.); uneven = clamp((1. - l) / l * 1.6 + .02, 0., 1.); return Rock(a.xyz / l, a.w, texture2D(uSkinLook, vSkin)); }
float dulled(float rough) { return min(sqrt(sqrt(rough * rough * rough * rough + uneven)), 1.); }

/** The grain laid on from three sides. Turns `n`, answers how high it stands and how much crust there is. */
vec2 rockGrain(vec3 p, inout vec3 n, float wide, float much) {
  vec3 w = pow(abs(n), vec3(5.)); w /= w.x + w.y + w.z; p /= wide;
  vec4 a = texture2D(uStoneGrain, p.zy), b = texture2D(uStoneGrain, p.xz), c = texture2D(uStoneGrain, p.xy);
  vec3 lean = vec3(0., a.y - .5, a.x - .5) * w.x + vec3(b.x - .5, 0., b.y - .5) * w.y + vec3(c.x - .5, c.y - .5, 0.) * w.z;
  n = normalize(n + lean * 2. * much);
  return vec2(a.z * w.x + b.z * w.y + c.z * w.z, a.w * w.x + b.w * w.y + c.w * w.z);
}

struct Skin { vec3 color; float rough; };
/** Black basalt: `p` in meters where it stood in the morning, sea level at 0. */
Skin stone(vec3 p, inout vec3 n, Rock r) {
  vec2 big = rockGrain(p, n, 61., .55), small = rockGrain(p, n, 13., .75);
  float grain = big.x * .5 + small.x * .5, blotch = drift(p * vec3(.021, .013, .021) + 4.);
  vec3 c = mix(vec3(.016, .014, .018), vec3(.205, .180, .174), pow(clamp(r.look.x * .95 - .08 + (grain - .45) * 1.2 + (blotch - .47) * .9, 0., 1.), 1.35));
  c = mix(c, vec3(.120, .088, .072), smoothstep(.50, .74, drift(p * vec3(.05, .012, .05) + 31.)) * .35);
  // What lies on top of ledges is paler.
  c = mix(c, vec3(.185, .168, .163), smoothstep(.35, .85, n.y) * .55 * r.open);
  // Lichen, in patches that keep to the weather side.
  c = mix(c, vec3(.27, .265, .225), smoothstep(.54, .66, blotch * .7 + small.x * .35) * smoothstep(-.3, .5, n.x + n.z * .3) * .5 * r.open);
  float rough = .86 - .16 * small.x;
  // Near the sea: a pale crust, then black and wet, stained by the blood.
  float edge = p.y + (blotch - .5) * 26.;
  float crust = small.y * smoothstep(52., 22., edge) * smoothstep(9., 17., edge);
  c = mix(c, vec3(.36, .32, .29), crust * .8);
  float wet = smoothstep(21., 11., edge);
  c = mix(c, c * vec3(.46, .27, .28) + vec3(.010, .0006, .001), wet); rough = mix(rough, mix(.40, .62, smoothstep(-20., -60., p.y)), wet * .8);
  c *= mix(.16, 1., r.open) * (1. - .75 * r.look.y);
  return Skin(c, rough);
}
#endif
