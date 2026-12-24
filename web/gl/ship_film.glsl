// The sail once it is drawn over the ribs: a clear living film. Its veins stay, its cells turn to thin nacre that catches light, and from the wheel only its edges are seen.
vec4 web = texture2D(uVeins, vSt); vec3 to_ = normalize(cameraPosition - vWorld), n_ = normalize((vec4(normal, 0.) * viewMatrix).xyz); vec3 at = (uShipBack * vec4(vWorld, 1.)).xyz;
float edge = pow(1. - abs(dot(n_, to_)), 2.2), thick = smoothstep(.25, .8, web.b), clear_ = uClear;
float fiber = noise(vec2(vSt.x * 7. + vSt.y * 3., vSt.y * 90. - vSt.x * 40.)), fold_ = fbm(vec2(vSt.x * 2.6 + vSt.y * 1.4, vSt.y * 5. - vSt.x * 1.5) + vPlace.z * .31), sheen = (pow(1. - abs(2. * fold_ - 1.), 16.) * .9 + smoothstep(.62, .85, fold_) * .5) * smoothstep(.35, .7, fbm(vSt * vec2(2.1, 1.6) + vPlace.z * .7 + 4.)) * (.25 + 1.1 * fiber);
vec3 opal = .5 + .5 * cos(6.2831853 * (web.b * 1.7 + dot(to_, n_) * .9 + fiber * .16 + vec3(.62, .52, .30)));
float hem = smoothstep(.045, .0, min(vHem.x, vHem.y));
float vein = max(web.r, hem * .85);
vec3 sky = skyAround(vWorld, n_) + skyAround(vWorld, -n_) * .7, bloom_ = sky + uLightColor * lightReach(vWorld) * (.25 + .6 * abs(dot(n_, uLightDir)));
{ float deep_ = smoothstep(0., 6., -vWorld.y); bloom_ *= paler(bloom_, deep_ * .92) * mix(1., 1.25, deep_); }
vec3 flesh = mix(vec3(.56, .54, .66), vec3(.40, .29, .38), thick); flesh = mix(flesh, vec3(.40, .085, .11), web.g * .8);
vec3 lit = flesh * bloom_ * 1.05, wine = mix(vec3(.30, .018, .034), vec3(.20, .008, .018), clear_) * (bloom_ * 1.1 + .015);
// Light of its own, very fine: the opal of a thing that lives in the dark.
vec3 own = mix(vec3(.45, .48, .95), opal, .45) * sheen * (.20 + .42 * edge) * (.35 + uAlive);
vec3 spread, mirror; amberOn(at, mat3(uShipBack) * -n_, mat3(uShipBack) * to_, .4, spread, mirror);
lit += (flesh + vec3(.25, .12, .02)) * spread * .8; wine += vec3(.50, .06, .05) * spread * .7;
diffuseColor.rgb = vec3(0.);
float body = mix(mix(.03, .13, thick) + edge * .50 + web.g * .16, .012 + edge * .20 + web.g * .05, clear_);
body *= mix(.35, 1., smoothstep(.10, .60, vSt.y));
float veil = clamp(max(body, vein * mix(.94, .60, clear_)) + sheen * .16 * (1. - clear_), 0., 1.);
diffuseColor.a = mix(veil, 1., uShut) * uShown * smoothstep(.0, .12, vShut);
totalEmissiveRadiance = (1. - uShut) * (mix(lit, wine, vein) + own * (1. - vein * .6) * mix(1., .5, clear_));
roughnessFactor = .22;
