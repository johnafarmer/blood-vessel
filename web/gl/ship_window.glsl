// The sail as a window: the same skin and the same veins. Along the ribs it keeps its color and its network, lit from behind by the shafts, with an opal of its own in the dark. Between them it has
// thinned to a clear living film: next to no color, a few hairlines, and a soft sheen that slides over it as one looks.
vec4 web = texture2D(uVeins, vSt); vec3 to_ = normalize(cameraPosition - vWorld), n_ = normalize((vec4(normal, 0.) * viewMatrix).xyz); float edge = pow(1. - abs(dot(n_, to_)), 2.);
vec2 on = vSt * uWide; vec4 skin = texture2D(uGlass, on * .185), fine = texture2D(uGlass, on.yx * .43 + .3), sky_ = texture2D(uGlass, on * .052 + vec2(uTime * .010, uTime * -.004));
float thick = smoothstep(.16, .92, web.b * .8 + (skin.a - .5) * .45 + (fine.a - .5) * .22), pass_ = smoothstep(.15, .85, sky_.b), below = smoothstep(0., 4., -vWorld.y);
float glint = (pow(skin.r, 1.5) * .8 + pow(fine.r, 1.6) * .5 + pow(skin.g, 1.4) * .6) * (.3 + 1.2 * pass_) * (1. - web.r), vein = smoothstep(.06, .46, web.r);
vec3 opal = .5 + .5 * cos(6.2831853 * (web.b * 1.6 + skin.a * .8 + dot(to_, n_) * 1.5 + vec3(.60, .48, .30)));
// What stands behind it: the sky, or the blood with its shafts, paler than it is because the skin drinks the red.
vec3 shaft = uLightColor * lightReach(vWorld), sky = skyAround(vWorld, -n_) * mix(.8, 1.35, below), behind = sky + shaft * (.22 + .30 * pass_); behind *= mix(vec3(1.), paler(behind, .62), below);
vec3 pale = mix(vec3(1.02, .78, .88), vec3(.66, .36, .44), thick), color = mix(pale, vec3(.52, .13, .17), web.g * .62) * behind * (.85 + .7 * pass_) * (.8 + .4 * opal);
color += glint * (behind * 1.4 + vec3(.05, .055, .09) * uAlive) * mix(vec3(1.), opal * 1.5, .5);
color += uAlive * mix(vec3(.012, .010, .018), vec3(.034, .030, .052), pass_) * (.6 + .8 * opal) * (1. + 1.6 * uNight);
vec3 wine = mix(vec3(.34, .026, .046), vec3(.13, .007, .018), smoothstep(.45, 1., web.r)) * (behind * 1.15 + .012 + uAlive * .02);
diffuseColor.rgb = vec3(0.); totalEmissiveRadiance = mix(color, wine, vein);
// Its veins reach further out than its color, the strong ones furthest.
float rim = mix(1., vLook.y, uThin), near_ = smoothstep(.05, .95, rim * (1. + (skin.a - .5) * .45 + (web.b - .5) * .30)), net = smoothstep(.02, .60, rim * (1. + web.r * .9));
float body = (mix(.27, .46, thick) + web.g * .20 + edge * .22) * near_, line_ = mix(smoothstep(.72, .99, web.r) * .10, vein * .95, net);
totalEmissiveRadiance = mix(color, wine, max(vein * net, smoothstep(.72, .99, web.r)));
vec3 slide = reflect(-to_, n_); float sheen = pow(1. - abs(2. * texture2D(uGlass, slide.xy * .21 + slide.zx * .13 + on * .012).b - 1.), 7.) * (.35 + .65 * edge) * (1. - near_);
totalEmissiveRadiance = mix(totalEmissiveRadiance, (sky * .5 + shaft * .12 + vec3(.020, .021, .034) * uAlive) * (.55 + .9 * opal), sheen * (1. - vein * net));
diffuseColor.a = clamp(max(max(mix(.94, body, uThin), line_), .012 + .10 * sheen) + glint * .2 * near_, 0., 1.) * uShown; roughnessFactor = mix(.10, .24, near_);
