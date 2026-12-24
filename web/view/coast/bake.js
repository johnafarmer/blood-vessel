// Sculpting on the card. A shape is a piece of GLSL that says where every point of a skin lies; it runs once at the start, and what comes back is a mesh and
// two pictures over the same skin that keep every detail the mesh is too coarse for.
//
//   skin({ code, size, mesh, uniforms, around, flip })
//     code      GLSL with `void place(vec2 q, out vec3 p, out vec4 look)`: q goes 0 to 1 across the skin, p is in meters, look is four numbers for the material
//     size      points of the pictures, across and along
//     mesh      faces of the mesh, across and along
//     around    the skin closes on itself across
//     flip      the outside is on the other side. A closed skin finds that out by itself
//   answers { shape, mid, far, normal, look }: the mesh, coarser ones for further away (`least` where both sides can be parted by eight), and the pictures (normal and how open to the sky, and the four numbers)
export function bakery({ kit, renderer }) {
  const { THREE } = kit, made = [];
  const picture = (w, h, type, count, mips, across) => {
    const t = new THREE.WebGLRenderTarget(w, h, { type, count, depthBuffer: false, generateMipmaps: mips, minFilter: mips ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter, magFilter: mips ? THREE.LinearFilter : THREE.NearestFilter, wrapS: across ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
    if (mips) for (const x of t.textures) x.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return t;
  };
  const once = (material, target) => { kit.pass(material, target); renderer.setRenderTarget(null); material.dispose(); };

  function skin({ code, size: [w, h], mesh: [across, along], uniforms = {}, around = true, flip, name = '' }) {
    const lay = (one) => `#include <noise>\n#include <rock_shape>\nuniform vec4 uGrid;\n${code}\nlayout(location = 1) out highp vec4 look_;\nvoid main() { vec3 p; vec4 k; place((floor(gl_FragCoord.xy) + uGrid.xy) * uGrid.zw, p, k); gl_FragColor = vec4(p, 1.); look_ = k; }`;
    const program = (grid) => kit.screen(lay(), { uniforms: { ...uniforms, uGrid: { value: new THREE.Vector4(...grid) } } });
    const corners = picture(across + 1, along + 1, THREE.FloatType, 2, false, false), many = (across + 1) * (along + 1), row = new Float32Array(many * 4);
    once(program([0, 0, 1 / across, 1 / along]), corners);
    renderer.readRenderTargetPixels(corners, 0, 0, across + 1, along + 1, row);
    corners.dispose();
    const at = new Float32Array(many * 3), uv = new Float32Array(many * 2);
    for (let i = 0; i < many; i++) {
      at[i * 3] = row[i * 4]; at[i * 3 + 1] = row[i * 4 + 1]; at[i * 3 + 2] = row[i * 4 + 2];
      uv[i * 2] = (i % (across + 1)) / across; uv[i * 2 + 1] = Math.floor(i / (across + 1)) / along;
    }
    // Which side is out: a closed skin holds more than nothing when it is the right way round.
    if (flip === undefined) {
      let holds = 0; const line = across + 1;
      for (let b = 0; b < along; b++) for (let a = 0; a < across; a++) {
        const p = (b * line + a) * 3, q = p + 3, r = p + line * 3;
        holds += at[p] * (at[q + 1] * at[r + 2] - at[q + 2] * at[r + 1]) + at[p + 1] * (at[q + 2] * at[r] - at[q] * at[r + 2]) + at[p + 2] * (at[q] * at[r + 1] - at[q + 1] * at[r]);
      }
      flip = holds < 0;
    }
    const maps = picture(w, h, THREE.HalfFloatType, 2, true, around);
    kit.once(() => {
      const places = picture(w, h, THREE.FloatType, 2, false, around);
      once(program([.5, .5, 1 / w, 1 / h]), places);
      once(kit.screen('#include <noise>\n#include <rock_shape>\n#include <rock_relief>', { uniforms: { uFrom: { value: places.textures[0] }, uLook: { value: places.textures[1] }, uStep: { value: new THREE.Vector4(1 / w, 1 / h, around ? 1 : 0, flip ? -1 : 1) } } }), maps);
      places.dispose();
    });

    const shape = (step) => {
      const faces = [], line = across + 1;
      for (let b = 0; b < along; b += step) for (let a = 0; a < across; a += step) {
        const p = b * line + a, q = p + step, r = Math.min(b + step, along) * line + a, s = r + step;
        if (flip) faces.push(p, r, q, q, r, s); else faces.push(p, q, r, q, s, r);
      }
      const g = new THREE.BufferGeometry().setAttribute('position', places_).setAttribute('uv', uvs_).setIndex(new THREE.BufferAttribute(new Uint32Array(faces), 1));
      g.computeBoundingSphere(); return g;
    };
    const places_ = new THREE.BufferAttribute(at, 3), uvs_ = new THREE.BufferAttribute(uv, 2);
    const it = { name, shape: shape(1), mid: shape(2), far: shape(4), least: along % 8 || across % 8 ? null : shape(8), normal: maps.textures[0], look: maps.textures[1], at, across, along };
    made.push(it); return it;
  }

  /** A picture that repeats, from GLSL that writes `gl_FragColor` for `vAt`. */
  function tile(code, size, sideways = 1) {
    const t = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
    t.texture.anisotropy = Math.min(sideways, renderer.capabilities.getMaxAnisotropy());
    kit.once(() => once(kit.screen(code), t)); return t.texture;
  }
  return { skin, tile, made };
}
