// The clear flesh of a lantern skate. A fin is a blade of crystal: the dark sea stands bent in it, there is light on its edges, along a few rays and in rare sparks, and little else.
#include <life>
#include <life_swim>
varying vec3 vWorld, vNormal2, vPlace, vHeart; varying vec4 vHow;
uniform vec2 uShine;
uniform float uSpan;
// Out of the sea 0 to 1, seconds since then, how wet it still is.
uniform vec4 uAir;

/** A line of a steady width, `thick` as part of the way between two lines, that fades before it is thinner than a pixel. */
float thread(float x, float thick) { float w = max(fwidth(x), 1e-4), f = abs(fract(x) - .5); return (1. - smoothstep(thick, thick + w * 1.3, f)) * min(thick * 2.6 / w, 1.); }
/** Five rays that leave the shoulder, bend back with the fin and fork once. y is how near a fork is. */
vec2 rays(float t, float v, float side) {
  float bend = v + .07 * sin(t * 3.4 + side) * t + (noise(vec2(t * 3., v * 2. + side)) - .5) * .09, x = bend * 3.6 + .16;
  float line = thread(x, mix(.017, .007, t)), fork = smoothstep(.34, .48, t), y = bend * 7.2 + .32 + (1. - fork) * .5; line += .7 * thread(y, .008) * fork;
  return vec2(line * smoothstep(.05, .14, v) * smoothstep(.99, .90, v), exp(-pow((t - .36) * 26., 2.)) + exp(-pow((t - .62) * 34., 2.)) * step(.5, noise(vec2(floor(y), side))));
}

void main() {
  vec3 v = normalize(uEye - vWorld), n = normalize(vNormal2); if (dot(n, v) < 0.) n = -n;
  float kind = floor(vHow.y + .5), near = uShine.y, glow = uShine.x, dying = uMood.x, open = uSwim.z, hurt = uSwim.w, isFin = kind == 1. ? 1. : 0.;
  float t = clamp(vHow.z, 0., 1.), chord = clamp(vHow.w, 0., 1.), side = sign(vPlace.x) * 3.;
  // Crystal has a grain: long shallow waves that run out along the fin and turn the light.
  float grain = noise(vec3(t * 5. - chord * 2.2, chord * 6.5 + t * 1.5, side)) - .5, grain2 = noise(vec3(chord * 5., t * 11., side + 9.)) - .5;
  vec3 along = normalize(cross(n, vec3(0., 1., .2)) + 1e-4), m = isFin > .5 ? normalize(n + (along * grain + cross(n, along) * grain2) * .65) : n;
  float nv = clamp(dot(n, v), 0., 1.), rim = pow(1. - nv, 4.), soft = pow(1. - nv, 1.5);
  float from = length((vPlace - uPearl) * vec3(1., 1., .8)), edge = (1. - dying * 1.25) * .62, dead = step(.001, dying);
  float lit = 1. - smoothstep(.0, .12, from - edge) * dead, front = exp(-pow((from - edge) * 42., 2.)) * dead * (1. - dying);

  // What is behind, bent as by a lens that is thick in front and thin behind. The picture already has the blood in it.
  vec2 at = gl_FragCoord.xy * uScreen.zw; float here = metersAhead(gl_FragCoord.z);
  vec2 lean = (viewMatrix * vec4(m, 0.)).xy * clamp(uSpan * .11 / here, .006, .085) * mix(.55, 1., soft), bent = at - lean * vec2(uScreen.w / uScreen.z, 1.);
  if (metersAhead(textureLod(uSceneDepth, bent, 0.).x) < here) bent = at;
  vec3 behind = textureLod(uScene, bent, 0.).rgb;

  float lead_ = smoothstep(.06, .0, chord); vec3 sheen = mix(PERIWINKLE, LAVENDER, .5 + .5 * sin(t * 4. + chord * 3. + grain * 5. + nv * 3.)), c; float cover, bend;
  if (isFin > .5) {
    vec2 ray = rays(t, chord, side); float lead = smoothstep(.075, .0, chord), trail = smoothstep(.972, 1., chord), root = smoothstep(.22, .0, t);
    c = sheen * (.010 + .060 * soft + .030 * smoothstep(.30, .0, chord) + .035 * root);
    c += mix(vec3(.62, .56, .96), vec3(.92, .52, .58), .45 * ray.y) * ray.x * ((.10 + .75 * pow(noise(vec2(t * 9. + side, chord * 5.)), 4.)) * (1. - .5 * t) + .55 * ray.y) * mix(.35, 1., near);
    // Light lies in streaks along the front and moves as the fin turns.
    float look = dot(m, normalize(v + vec3(0., 1., 0.))), glint = smoothstep(.72, 1., look) * smoothstep(.03, .10, chord) * smoothstep(.75, .1, chord), hair = noise(vec2(t * 4., chord * 46. + t * 9. + side)) * noise(vec2(t * 7. + 3., chord * 19. + side));
    c += vec3(.62, .70, 1.) * glint * smoothstep(.34, .72, hair) * .75;
    // The edges: ivory in front, a thread of blue behind.
    c += mix(vec3(.94, .72, .62), vec3(.78, .78, 1.), t) * lead * .15 + vec3(.66, .66, 1.) * trail * .55 + mix(vec3(.72, .68, 1.), WARM, .20) * rim * .40;
    // Rare sparks that come and go.
    vec2 g = vec2(t * 26., chord * 11.), id = floor(g), spot = fract(g) - .5 - (hash2(id + side) - .5) * .7; spot *= vec2(1., .9); float pick = hash(id + 7. + side);
    c += vec3(.80, .88, 1.) * exp(-dot(spot, spot) * 130.) * step(.88, pick) * pow(max(.5 + .5 * sin(uTime * (.7 + pick) + pick * 60.), 0.), 4.) * 1.5 * near;
    cover = .035 + .10 * soft + .05 * root; bend = .80;
  } else {
    // The body: skin of mauve pearl drawn in long folds around the socket of the pearl, which stays clear.
    vec3 d = vPlace - uPearl; float socket = length(d * vec3(1., 1.25, .62)), skin = smoothstep(.034, .062, socket), turn = fbm(vec3(vPlace.xy * 22., vPlace.z * 9.));
    float fold = pow(1. - abs(2. * fract(socket * 24. - vPlace.y * 9. + turn * 1.6) - 1.), 7.), lid = exp(-pow((socket - .050) * 75., 2.));
    c = mix(vec3(.36, .27, .56), vec3(.50, .46, .82), smoothstep(-.3, .7, n.y)) * (.030 + .16 * soft) * skin + vec3(.96, .76, .68) * fold * skin * (.05 + .12 * soft) * mix(.3, 1., near) + vec3(.94, .74, .66) * lid * .10;
    c += mix(vec3(.76, .72, 1.), WARM, .35) * rim * .62; cover = (.06 + .36 * soft) * skin + .015; bend = .22;
    if (kind == 2.) { c = vec3(.62, .34, .52) * (.10 + .5 * soft + 1.1 * uSwim.y * (.25 + .75 * open) * glow) + vec3(.80, .60, .66) * rim * .35; cover = .55; bend = .1; }
  }
  // Whatever way it is seen from, it is clear in front of the pearl.
  vec3 to = vHeart - uEye; float beside = length(to + v * dot(to, v)) / uSpan, clear_ = smoothstep(.040, .078, beside); if (isFin < .5) { c *= mix(.12, 1., clear_); cover *= clear_; bend *= clear_; if (!gl_FrontFacing) { c *= .35; cover *= .35; bend = 0.; } }
  if (isFin > .5) c /= 1. + 1.1 * max(c.r, max(c.g, c.b)) * (1. - lead_);
  c *= .45 + .70 * glow;
  // The pearl lights the flesh from inside, and near parts of the fins.
  float reach = exp(-from * from * 95.), last = 1. - smoothstep(.55, .75, dying); c += mix(vec3(.80, .74, 1.), WARM, .5) * reach * (.012 + .055 * open + .22 * dying * last) * (.4 + soft);
  // Far off it is little more than its light.
  c *= 1. + 1.3 * (1. - near); c += sheen * (1. - near) * .10 * glow * isFin; c *= lit;
  c += vec3(.80, .86, 1.) * front * 1.5;
  // A hit sends one thin ripple of light out through the fins, brightest on the rays.
  float ring = exp(-pow((from - .06 - (1. - hurt) * .72) * 46., 2.)) * smoothstep(.06, .16, from); c += min(hurt * 1.6, 1.) * step(.001, hurt) * mix(PERIWINKLE, vec3(.80, .86, 1.), .5) * ring * isFin * (.42 + .5 * smoothstep(.55, .9, noise(vec2(t * 5., chord * 34.) + side)));
  c += wetLight(vWorld, m, v, 220.) * (.003 + .22 * rim) * vec3(.85, .82, 1.);

  // In the air it is crystal against the light: the moon stands through it, and blood runs off it in strings.
  float film = 0.;
  if (uAir.x > 0.) {
    float open_ = uAir.x, behind_ = pow(max(dot(-v, uLightDir), 0.), 4.), run = isFin > .5 ? noise(vec3(t * 17. + chord * 4., chord * 2.6 - uTime * 2.6, side)) * .5 + noise(vec3(t * 46. + chord * 9., chord * 3.5 - uTime * 3.6, side)) * .3 + noise(vec3(t * 120., chord * 5. - uTime * 4.4, side)) * .2 : noise(vec3(vPlace.xz * vec2(60., 14.), uTime * 2.));
    c += (uLightColor * (behind_ * (.5 + 1.4 * soft) + pow(max(dot(m, normalize(uLightDir + v)), 0.), 44.) * 2.4) + skyLight(reflect(-v, m), .1) * (.05 + .8 * rim)) * open_ * vec3(.90, .92, 1.);
    film = smoothstep(1. - uAir.z * .80, 1.12 - uAir.z * .80, run + .16 * chord) * open_; c = mix(c, (uLightColor * (.35 + 1.6 * behind_) + uSkyLow) * vec3(.20, .005, .010), film * .94);
  }
  float keep = mix(.97, .58, soft), bendKeep = 1.; cover = mix(cover * mix(1., .55, dying), .72, film);
  // At the very end nothing is left of it but a stain that comes apart.
  float gone = smoothstep(.42, .72, dying); if (gone > 0.) { bendKeep = smoothstep(gone * 1.25 - .2, gone * 1.25, .02 + noise(vPlace * 34.) * .96); if (bendKeep < .01) discard; cover *= bendKeep; c *= bendKeep; }
  vec4 own = living(c, cover, vWorld); bend *= bendKeep; vec3 tint = mix(vec3(.93, .88, 1.), vec3(.66, .56, .86), soft);
  // Most of what is behind comes bent, the rest straight, so that bones, pearl and trail still show through.
  gl_FragColor = vec4(own.rgb + behind * tint * bend * keep * (1. - own.a), 1. - (1. - own.a) * (1. - bend * (isFin > .5 ? .55 : 1.)));
}
