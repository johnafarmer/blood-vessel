// Two things light does at the surface: the ship mirrored in it, and the sky seen through it from below.
#ifndef OCEAN_LIGHT
#define OCEAN_LIGHT
#include <air>

/** The ship as the sea near her mirrors her: her hull as a dark shape and her sails as two pale ones, all of them standing in the plane of her keel. Soft at the edges, as
    the waves would have it, and with nothing to look up. `a` is how rough the water is. */
vec3 shipMirror(vec3 mirror, vec3 world, vec3 r, float a) {
  vec3 o = (uShipBack * vec4(world, 1.)).xyz, d = mat3(uShipBack) * r; float t = -o.x / (abs(d.x) < .02 ? .02 : d.x);
  if (t <= 0. || t > 90.) return mirror;
  vec2 at = (o + d * t).yz; float soft = .35 + t * (.03 + a * .35), open = 1. - uFold;
  float hull = smoothstep(soft, -soft, abs(at.y) - 21.) * smoothstep(soft, -soft, at.x - 4.6 - .009 * at.y * at.y);
  float fore = smoothstep(soft, -soft, at.y + 3.) * smoothstep(soft, -soft, 6.5 - at.x) * smoothstep(soft, -soft, at.x - 27. - (at.y + 3.) * 1.12);
  float aft = smoothstep(soft, -soft, abs(at.y - 5.) - 7.) * smoothstep(soft, -soft, 9. - at.x) * smoothstep(soft, -soft, at.x - 20. + abs(at.y - 8.) * .7);
  float near = smoothstep(90., 25., t);
  mirror = mix(mirror, uSkyLow * vec3(.85, .62, .62) + uLightColor * vec3(.16, .10, .10), max(fore, aft) * open * .55 * near);
  return mix(mirror, uSkyLow * vec3(.16, .055, .06), hull * .8 * near);
}

/** The sun or the moon in the sea. Across, it is a narrow road that widens a little toward the eye. Along, every face that leans just so gives a flat dash. */
vec3 seaRoad(vec3 v, vec2 lean, vec3 world, float far, float a, float shade) {
  vec2 go = normalize(uLightDir.xz), side = vec2(-go.y, go.x); vec3 h = normalize(uLightDir + v); float steep = uLightDir.y, dusk = (1. - uNight) * smoothstep(.36, .10, steep) * step(12., uHour);
  // How far this face is from the one that would send the light here, along the road and beside it.
  float miss = dot(lean, go) + dot(h.xz, go) / h.y, beside = atan(dot(-v.xz, side), dot(-v.xz, go)) + dot(lean, side) * .10, wide = (.040 + .045 * exp(-far / 90.)) * (1. + 7. * steep * steep * steep) * (1. + 1.5 * dusk);
  // Dashes finer than the waves that are left at this distance: noise on the water, squeezed as the eye sees it, handed on from one size to the next.
  vec2 p = vec2(dot(world.xz + uDrift, go) - uTime * .6, dot(world.xz + uDrift, side)); float size = log2(max(far, 16.) / 16.), k = floor(size), t = size - k; float dash = 0.;
  for (int i = 0; i < 2; i++) { float s = exp2(k + float(i)); dash += textureLod(uGrain, vec2(p.y / (72. * s), p.x / (13. * s * sqrt(s))) + k * .31 + float(i) * .31, 0.).b * (i == 0 ? 1. - t : t); }
  float w = .040 + a * .55, road = exp(-beside * beside / (wide * wide)), glint = exp(-miss * miss / (w * w)) * smoothstep(.50, .66, dash + road * .05) + .05 * exp(-miss * miss / (w * w * 5.));
  float shine = road * glint * mix(smoothstep(20., 240., far), smoothstep(6., 60., far) * 1.5, dusk) * mix(1.25, .9, smoothstep(50., 900., far)) * mix(1., .55, uOvercast) * (1. - uLightLoss * .85);
  vec3 light = uLightColor * mix(vec3(1., .70, .62), vec3(1.), uNight) * mix(mix(2.6, 1., smoothstep(.08, .40, uLightDir.y)), 2.2, uNight);
  return light * mix(shade, 1., .6 * dusk) * shine * .72;
}

/** Over the far sea lies pale light, and then the air itself, until nothing says where the one ends and the other begins. */
vec3 seaHaze(vec3 c, vec3 world, vec3 v, float far) {
  vec3 sky = skyLight(normalize(vec3(-v.x, .012, -v.z)), .22); float open = 1. - .8 * uStorm;
  c = mix(c, sky * vec3(.76, .62, .70), (1. - exp(-pow(far / 950., 1.5))) * .66 * open);
  c = airAbove(c, world);
  return mix(c, sky, (1. - exp(-pow(far / 2100., 1.6))) * open);
}

/** The surface from below: a bright torn window overhead, and past its edge the dark blood mirrored. `d` looks up from the eye. */
vec3 seaFromBelow(vec3 world, vec3 d, vec3 n, float far, float thread) {
  n = normalize(mix(n, vec3(0., 1., 0.), smoothstep(15., 130., far) * .8)); vec3 l = lightUnder(); float up = dot(d, n), window = smoothstep(.42, .86, up);
  float sun = max(dot(refract(d, -n, 1.33), uLightDir), 0.); if (up < .66) sun *= .25;
  float torn = smoothstep(.20, .95, shaftAt(world, 1.5) * .5 + thread * .8);
  vec3 c = uSeaLight * (vec3(.030, .0014, .0030) + vec3(.62, .040, .052) * window * (.40 + .6 * torn));
  c += (uLightColor + uSeaLight * .3) * vec3(1.6, .20, .17) * (pow(sun, 7.) * .55 + pow(sun, 60.) * 2.2) * (.35 + .65 * torn);
  c += uSeaLight * vec3(.36, .014, .024) * pow(max(1. - abs(up), 0.), 3.) * .35;
  return c;
}
#endif
