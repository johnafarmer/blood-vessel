// The surface of the blood: one dark wet body with the sky, the light and the ship mirrored in it, ruby where a crest is thin, and froth like lace.
#include <air>
#include <sea_skin>
#include <sea_light>
varying vec3 vWorld; varying vec2 vFlat;
uniform float uHigh;
void main() {
  vec3 to = uEye - vWorld; float far = length(to); vec3 v = to / far;

  // How the waves lean, how rough they are where the eye no longer sees each one, and how near to folding over.
  vec2 lean = vec2(0.), p = vFlat + uDrift; float froth = 0., rough = 0.; vec3 roll = rollersLean(p); float fold = roll.z;
  for (int i = 0; i < 3; i++) {
    vec3 at = vec3(p / uTiles[i] + .5 / 128., float(i)); vec4 s = texture(uSlopes, at);
    lean += s.xy; froth = max(froth, s.z); rough += max(s.w - dot(s.xy, s.xy), 0.);
    if (i < 2) fold += texture(uPlaces, at).w - 1.;
  }
  lean += roll.xy; vec2 waves = lean;
  float high = (vWorld.y + seaFall(vFlat)) / uHigh;
  if (uDrain > 0.) { const float e = 5.; lean += vec2(seaFall(vFlat - vec2(e, 0.)) - seaFall(vFlat + vec2(e, 0.)), seaFall(vFlat - vec2(0., e)) - seaFall(vFlat + vec2(0., e))) / (2. * e); }

  // The wake lies over the waves.
  vec4 wake = vec4(0.), way = vec4(0.); vec2 inWake = (vWorld.xz - uWakeAt.xy) * uWakeAt.z; bool hers = max(abs(inWake.x), abs(inWake.y)) < .5;
  if (hers) {
    float e = max(uWakeAt.w, far * .0012), lod = log2(e / uWakeAt.w); wake = wakeAt(vWorld.xz, lod);
    lean = lean * (1. - .35 * wake.w) + vec2(wakeAt(vWorld.xz + vec2(e, 0.), lod).x - wakeAt(vWorld.xz - vec2(e, 0.), lod).x, wakeAt(vWorld.xz + vec2(0., e), lod).x - wakeAt(vWorld.xz - vec2(0., e), lod).x) / (2. * e);
  }

  // The skin on them. The ship is mirrored by the waves alone, or her image would fall apart.
  vec2 broad = lean, wind = normalize(uWind + vec2(-.001, 0.)); float calm = mix(.30, 1., smoothstep(.02, .3, uSwell));
  Skin skin = skinAt(p, wind, far, calm, v, waves);
  way = textureLod(uWakeWay, inWake + .5, 0.); skinWake(skin, way, hers ? smoothstep(.0, .5, wake.w) : 0., vWorld.xz, p, far);
  if (uDrain > 0.) skinDrain(skin, vFlat, far);
  lean += skin.lean; rough += skin.rough;
  vec3 n = normalize(vec3(-lean.x, 1., -lean.y));
  if (uEyeUnder > 0.) { gl_FragColor = vec4(seaFromBelow(vWorld, -v, n, far, skin.fibre), 1.); return; }

  float nv = clamp(dot(n, v), .015, 1.), a = sqrt(clamp(rough, 0., .12) + .0008), dist = smoothstep(140., 1200., far);
  float f = .030 + .970 * pow(1. - nv, 5. * exp(-2.0 * a)) / (1. + 9. * pow(a, 1.5)), close = smoothstep(260., 30., far);
  // Close by, a face that is seen from above shows its own dark, and only what tips away carries the sky.
  f *= mix(1., smoothstep(.46, .10, nv) * .86 + .14, close);
  // Far off only the faces that look this way are seen, and they hold the pale sky.
  f = mix(f, .80, smoothstep(130., 1300., far) * .92);
  vec3 r = reflect(-v, n); r.y = sqrt(r.y * r.y + .012) + a * .25; r = normalize(r);
  // Near the eye the blood is a black mirror: the sky in it is sharp, and its bright and dark parts stand further apart than above.
  vec3 mirror = skyLight(r, mix(.04 + a * 1.2, .012 + a * .35, close)); float bright = dot(mirror, vec3(.33)) / max(dot(uSkyLow, vec3(.33)), 1e-4);
  mirror *= mix(1., clamp(pow(bright, 2.8) * 2.1, .05, 2.8), close) * mix(vec3(.93, .80, .86), mix(vec3(.80, .30, .36), vec3(.96, .78, .84), smoothstep(.45, 1.15, bright)), close);
  // The burning part of the sky is the road's to show, and not every fibre's.
  mirror = min(mirror, uSkyLow * mix(1.06, 1.7, close) + .004);
  // It lies on the faces in long streaks along the waves, with dark between them, and the finest of them glint.
  float streak = smoothstep(.50, .72, skin.streak); mirror *= mix(1., .16 + 1.5 * streak * streak + .3 * streak, smoothstep(170., 25., far) * (1. - .7 * wake.w));
  // Low rays meet another wave before they meet the sky.
  mirror *= mix(1., mix(.30, 1., smoothstep(.02, .34, r.y)) * mix(.55, 1., smoothstep(-.40, .15, high)), close);
  // Around the sun or the moon the sky is brightest, and the faces that look there carry a broad sheen of it.
  float toward = max(dot(r, uLightDir), 0.); toward *= toward; toward *= toward; mirror += uLightColor * mix(vec3(.80, .56, .52), vec3(.95), uNight) * (toward * toward * .07 + pow(toward, 9.) * .42) * mix(1., 1.6, uNight);
  // By night too it hands back the light as wine, and only the road of the moon stays silver.
  mirror *= mix(vec3(1.), vec3(1.06, .60, .78), uNight);
  if (uEyeMode > 0. && far < 130. && uFold < .98) mirror = mix(mirror, shipMirror(mirror, vWorld, r, a), 1. - .85 * smoothstep(.1, .6, wake.z));

  // What is under the surface, seen through the blood between.
  vec2 screen = gl_FragCoord.xy * uScreen.zw, bent = screen + n.xz * vec2(.05, .03) / (1. + far * .05);
  float here = metersAhead(gl_FragCoord.z), there = metersAhead(texture2D(uSceneDepth, bent).x);
  if (there < here) { bent = screen; there = metersAhead(texture2D(uSceneDepth, bent).x); }
  vec3 left = exp(-vec3(1.1, 4.6, 4.2) * max(there - here, 0.));
  float shade = 1.;
  // The edge of her shadow is soft on something that light goes into.
  if (far < 130.) { shade = 0.; for (int i = 0; i < 2; i++) shade += .5 * shipShadow(vWorld + vec3(float(i) - .5, 0., .5 - float(i)) * 1.1); }

  // The body is nearly black. Only where a crest is thin does light come through from the other side, as clear ruby that is gone a meter or two further down.
  float thick = far < 190. && high > -.06 ? seaThick(vFlat, vWorld, v, waves) : 12.;
  float thin = exp(-max(thick - .25, 0.) * 1.1) * smoothstep(.02, .30, high) * smoothstep(190., 90., far), back = pow(max(dot(-v, normalize(uLightDir + n * .35)), 0.), 2.);
  thin = max(thin, wake.z * .22 * smoothstep(.9, 2.4, wake.x)) * (.25 + 1.1 * smoothstep(.42, .74, skin.fibre));
  vec3 body = uSeaLight * (vec3(.0260, .0005, .0012) + vec3(.135, .0022, .0052) * smoothstep(-.1, .55, high) * (.35 + 1.3 * smoothstep(.0, .22, dot(waves, normalize(v.xz)))) + vec3(.66, .0120, .0260) * thin * 1.05);
  body += uLightColor * shade * vec3(.70, .0170, .0340) * thin * (.10 + back * .62);
  vec3 c = mix(texture2D(uScene, bent).rgb * left + body * (1. - left), mirror, clamp(f, 0., 1.));

  // Where the wake and the drain have drawn the skin into strands, their edges catch the sky.
  float strands = max(hers ? wake.w * .8 : 0., uDrain * .40), edge = pow(smoothstep(.60, .78, skin.fibre), 1.5) * (.35 + .65 * smoothstep(-.05, .25, dot(lean, normalize(-v.xz)) + .1)) * strands * exp(-far / 420.);
  c += (uSkyLow * .55 + uLightColor * shade * .16) * vec3(.80, .32, .37) * edge * .58;

  // The road of light: a narrow row of dashes under the sun or moon, each a face that leans just so.
  c += seaRoad(v, mix(broad, lean, .5), vWorld, far, a, shade);

  // Froth: a dark pink lace that thickens to pale pink beads. By night what was just torn glows.
  float crest = smoothstep(.95, .25, fold) * smoothstep(.12, .5, high), much = max(max(smoothstep(.12, 1., froth) * .62, wake.y), crest * mix(.16, .72, uStorm));
  much = max(much, uDrain > 0. ? uDrain * (.10 + .34 * smoothstep(.0, .5, high)) * exp(-far / 700.) : 0.) * mix(1., .55, smoothstep(150., 900., far));
  much = min(much, .92); float foam = smoothstep(1.02 - much, 1.50 - much * .62, skin.lace * 1.15 + .14) * smoothstep(.02, .2, much), beads = smoothstep(1.02 - much * .42, 1.25 - much * .42, skin.lace);
  vec3 white = uSeaLight * .85 + uSkyLow * .25 + uLightColor * shade * .42;
  c = mix(c, white * mix(vec3(.40, .070, .105), vec3(.90, .56, .61), clamp(foam * foam * .75 + beads * .6, 0., 1.)), clamp(foam * .62 + beads * .38, 0., 1.) * mix(1., .55, uNight));
  c += vec3(.26, .32, .92) * uNight * (1. - uLightLoss) * wake.z * (foam * .22 + beads * .60);
  gl_FragColor = vec4(seaHaze(c, vWorld, v, far), 1.);
}
