// Blood in the air as a thin sheet: nearly black where it is thick, clear ruby where light comes through, wet on its edges.
#ifndef OCEAN_THIN
#define OCEAN_THIN
vec4 thin(vec3 world, vec3 normal_, float thick, vec3 inside, float a) {
  vec3 v = normalize(uEye - world), n = normalize(normal_); if (dot(n, v) < 0.) n = -n; float nv = max(dot(n, v), 0.);
  vec3 all = uSkyLow * .6 + uSkyHigh * .4, ruby = exp(-thick * vec3(1.5, 6., 5.2)); float through = pow(max(dot(-v, uLightDir), 0.), 3.) * 1.7 + .10;
  vec3 c = ruby * (all + uLightColor * through) * vec3(.26, .015, .024) + skyLight(reflect(-v, n), .2) * (.03 + .9 * pow(1. - nv, 4.)) * vec3(1., .80, .84);
  c += uLightColor * pow(max(dot(n, normalize(uLightDir + v)), 0.), 60.) * 1.5 + inside * mix(ruby, vec3(1.), .55);
  a *= mix(.42, .95, clamp(thick * 1.6, 0., 1.)); return vec4(airAbove(c, world) * a, a);
}
#endif
