// The stone of the hooks. As the coast rises it lets go of the ivory under it, from the tip and the inner edge on.
#include <rock_ivory>
#ifdef THORN
varying vec4 vTurn; varying vec3 vSide; uniform mat4 uLeft, uRight, uBack;
#else
varying float vBow;
#endif
// How much of the thing can come bare, how far in from the inner edge, and how far down from the tip.
uniform vec3 uBare;
void hook(inout vec3 color, inout float rough, inout vec3 normal_, inout vec3 glow) {
  Rock r = rockSkin(); vec3 n = r.n;
  Skin s = stone(vPlace, n, r);
  float bare = 0.;
  if (uBare.x * uRise > 0.) {
    // Up from the inner edge and down from the tip, torn along the fibres where the rock still holds.
    float in_ = min(vSkin.x, 1. - vSkin.x) * 2.; vec4 long_ = texture2D(uThreads, vec2(vSkin.x * 3., vSkin.y * .55)), fine = texture2D(uThreads, vec2(vSkin.x * 11., vSkin.y * 1.7));
    float hold = max((uBare.y - in_) / uBare.y, (vSkin.y - 1. + uBare.z * .34) / (uBare.z * .34)) - 1. + uRise * 1.25 * smoothstep(.45 - uBare.z * .5, .75, vSkin.y);
    bare = smoothstep(-.02, .16, hold + (long_.b - .5) * .55 + (fine.r - .5) * .22);
    vec4 wide = texture2D(uSkinNormal, vSkin, 4.5); vec3 w = normalize(wide.xyz), along_ = normalize(cross(w, vec3(0., 0., 1.)) + 1e-4);
    Skin i = ivory(vPlace, long_.r * .55 + fine.r * .45, wide.w);
    s.color = mix(s.color, i.color, bare); s.rough = mix(s.rough, i.rough, bare); uneven *= 1. - bare * .8;
    n = normalize(mix(n, normalize(w + cross(along_, w) * ((long_.g - .5) + (fine.g - .5)) * .8), bare));
  }
#ifdef THORN
  n += 2. * cross(vTurn.xyz, cross(vTurn.xyz, n) + vTurn.w * n);
  n = (mat3(uLeft) * vSide.x + mat3(uBack) * vSide.y + mat3(uRight) * vSide.z) * n;
#else
  float c = cos(vBow), d = sin(vBow); n = vec3(c * n.x + d * n.y, c * n.y - d * n.x, n.z);
#endif
  normal_ = normalize(normalMatrix * n);
  if (uRise > 0.) {
    vec3 out_ = normalize((vec4(normal_, 0.) * viewMatrix).xyz), cold = coldOn(out_, normalize(uEye - vWorld), mix(14., 60., bare));
    glow += coldAt(vWorld) * COLD * mix(r.open, 1., bare) * (s.color * cold.x * mix(1.5, 1.35, bare) + cold.y * mix(.05, .5, bare) + cold.z * mix(.15, .75, bare));
  }
  glow += gapOn(vWorld, normalize((vec4(normal_, 0.) * viewMatrix).xyz), normalize(uEye - vWorld), s.color, bare) * r.open;
  glow -= veiled(vWorld);
  color = s.color; rough = dulled(s.rough);
}
