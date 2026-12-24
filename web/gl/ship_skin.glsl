// What every material of the ship knows besides the air: its skin, the amber lights near it, and the light that falls through the sails.
#ifndef OCEAN_SHIP
#define OCEAN_SHIP
#define LIGHTS 22
const vec3 AMBER = vec3(1., .40, .085);
uniform sampler2D uSkin, uStain;
/** The amber lights: where on the ship, and how strong now. */
uniform vec4 uGlow[LIGHTS];
uniform float uWet, uGone, uShut, uInside;
varying vec4 vLook; varying vec2 vSt;

/** A thing that fades is left out point by point. */
bool gone() { return uGone > 0. && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) < uGone; }

/** Leans a normal the way a skin does. Both are seen from the eye. */
vec3 leaned(vec3 n, vec3 at, vec2 st, vec2 lean) {
  vec3 a = cross(dFdy(at), n), b = cross(n, dFdx(at)); vec2 s = dFdx(st), t = dFdy(st);
  vec3 u = a * s.x + b * t.x, v = a * s.y + b * t.y; float most = max(dot(u, u), dot(v, v));
  return most == 0. ? n : normalize(n - (u * lean.x + v * lean.y) * inversesqrt(most));
}

/** Below, light is red and the blood takes the rest. These give a thing of the ship most of its own color back: in the light that falls on it, and on the way to the eye. */
vec3 paler(vec3 light, float deep) { float l = dot(light, vec3(.46, .32, .22)); return mix(vec3(1.), l * vec3(2.24, 1.56, 1.52) / max(light, vec3(1e-5)), deep); }
vec3 kept(vec3 world, float much) {
  if (uEyeUnder <= 0.) return vec3(1.);
  // What the air lets through is told by the difference between white and black seen through it.
  vec3 left = airBelow(vec3(1.), uEye, world) - airBelow(vec3(0.), uEye, world);
  return min(pow(max(left, vec3(.004)), vec3(-much)), vec3(6.));
}

/** What the sails and the membrane let through on the way to a place. */
vec3 sailLight(vec3 world) {
  vec4 p = uShadowMatrix * vec4(world, 1.);
  return any(lessThan(p.xy, vec2(0.))) || any(greaterThan(p.xy, vec2(1.))) ? vec3(1.) : texture2D(uStain, p.xy).rgb;
}

/** Amber on a place of the ship: spread, and mirrored. All of it in the ship's own directions. */
void amberOn(vec3 p, vec3 n, vec3 to, float rough, out vec3 spread, out vec3 mirror) {
  float d = 0., s = 0., a = max(rough * rough, .012), sharp = 2. / (a * a); vec3 r = reflect(-to, n); sharp = min(sharp, 600.);
  for (int i = 0; i < LIGHTS; i++) {
    if (uGlow[i].w <= 0.) continue;
    vec3 way = uGlow[i].xyz - p; float far = dot(way, way); if (far > 64.) continue;
    // A row of windows is wide: the mirrored one is the nearest place of it.
    vec3 wide = way + vec3(0., 0., clamp(dot(r, way) * r.z - way.z, -.45, .45)); vec3 l = way * inversesqrt(far + .0001);
    float rest = 1. - far / 64., fall = uGlow[i].w * rest * rest / (.35 + far);
    d += fall * max(dot(n, l) * .85 + .15, 0.);
    s += fall * pow(max(dot(r, normalize(wide)), 0.), sharp) * (sharp + 2.) * .02 * step(0., dot(n, l));
  }
  // Shut, all the small lights together fill her from inside: on what lies between the bulwarks, and on what looks inward.
  if (uInside > 0.) d += uInside * smoothstep(2.6, 3.4, p.y) * smoothstep(5.3, 4.5, abs(p.x)) * clamp(.75 - n.x * sign(p.x) * smoothstep(2.5, 4.4, abs(p.x)) * 1.5, 0., 1.) * exp(-max(p.y - 4., 0.) * .22);
  spread = AMBER * d; mirror = AMBER * s;
}
#endif
