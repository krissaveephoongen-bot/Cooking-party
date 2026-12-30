// ตัวละคร 16 ตัว (ชุดแรก 8 ชุดสอง 8): ปั้นจากก้อนที่หลอมเข้าหากัน (SDF) ขนสั้นเป็นชั้นบาง ๆ ซ้อนกัน ตาลูกปัด และผ้าพันคอผืนพับ
// ทุกอย่างคำนวณในโค้ด ไม่ใช้ไฟล์โมเดลหรือไฟล์ภาพ  สีและความยาวขนของแต่ละส่วนวาดลงแผนที่เล็ก ๆ ครั้งเดียวแล้วเก็บไว้ใช้ซ้ำ
globalThis.CP = globalThis.CP || {};
{
  const T = THREE, PI = Math.PI, { abs, sin, cos, sqrt, hypot, min, max, exp } = Math;
  const sat = t => max(0, min(1, t)), sm = (a, b, t) => { t = sat((t - a) / (b - a)); return t * t * (3 - 2 * t); }, gau = (v, w) => exp(-((v / w) ** 2));
  const rgb = {}, C = h => rgb[h] || (rgb[h] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))); // ผสมสีในหน่วย sRGB ตรง ๆ
  const mix = (a, b, t) => { a = typeof a === 'string' ? C(a) : a; b = typeof b === 'string' ? C(b) : b; t = sat(t); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
  const h3 = (x, y, z) => { const v = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
  const n3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), e = q => q * q * (3 - 2 * q), a = e(x - i), b = e(y - j), c = e(z - k), L = (p, q, t) => p + (q - p) * t, h = (p, q, r) => h3(i + p, j + q, k + r); return L(L(L(h(0, 0, 0), h(1, 0, 0), a), L(h(0, 1, 0), h(1, 1, 0), a), b), L(L(h(0, 0, 1), h(1, 0, 1), a), L(h(0, 1, 1), h(1, 1, 1), a), b), c); };

  /* ---------- ก้อนหลอม ----------
     E = ลูกรี [x, y, z, rx, ry, rz, เอียงรอบแกน z], S = แท่งปลายมน [จุดเริ่ม, จุดจบ, รัศมีต้น, รัศมีปลาย]  k = ความนุ่มของรอยต่อ */
  const E = (x, y, z, rx, ry, rz, a = 0) => { const c = cos(a), s = sin(a); return (X, Y, Z) => { X -= x; Y -= y; Z -= z; const p = (X * c + Y * s) / rx, q = (Y * c - X * s) / ry, r = Z / rz, k0 = sqrt(p * p + q * q + r * r), k1 = sqrt((p / rx) ** 2 + (q / ry) ** 2 + (r / rz) ** 2); return k1 < 1e-6 ? -min(rx, ry, rz) : k0 * (k0 - 1) / k1; }; };
  const S = (a, b, ra, rb) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; return (X, Y, Z) => { const t = sat(((X - a[0]) * d[0] + (Y - a[1]) * d[1] + (Z - a[2]) * d[2]) / l); return hypot(X - a[0] - d[0] * t, Y - a[1] - d[1] * t, Z - a[2] - d[2] * t) - ra - (rb - ra) * t; }; };
  const both = (...f) => f.flatMap(([K, ...a]) => K === E ? [E(...a), E(-a[0], a[1], a[2], a[3], a[4], a[5], -(a[6] || 0))] : [S(...a), S([-a[0][0], a[0][1], a[0][2]], [-a[1][0], a[1][1], a[1][2]], a[2], a[3])]);
  const melt = (L, k = 0.06) => (x, y, z) => { let d = 9; for (const f of L) { const e = f(x, y, z), h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k / 4; } return d; };
  // ผิวนอกสุดของก้อนตามทิศ d จากจุด o
  const cast = (f, o, d) => { let t = 1.3; for (let i = 0; i < 70; i++) { const e = f(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t); if (e < 0.0006) break; t -= e * 0.85; if (t < 0.01) return 0.01; } return t; };
  const norm = (f, x, y, z) => { const e = 0.004, a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };

  /* ---------- ตาข่ายที่มี uv ----------
     P(u, v) => [x, y, z, nx, ny, nz]  comb = ทิศที่ขนลู่ (ถูกบังคับให้แนบผิว) */
  function sheet(nu, nv, P, comb) {
    const p = [], n = [], uv = [], I = [], q = [], W = nu + 1;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = P(i / nu, j / nv), N = a.slice(3, 6), c = comb(a[0], a[1], a[2]), d = c[0] * N[0] + c[1] * N[1] + c[2] * N[2], t = [c[0] - d * N[0], c[1] - d * N[1], c[2] - d * N[2]], l = hypot(...t) || 1, k = min(1, l * 1.6) / l; p.push(a[0], a[1], a[2]); n.push(...N); uv.push(i / nu, j / nv); q.push(t[0] * k, t[1] * k, t[2] * k, 1); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i; I.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
    let s = 0; for (let k = 0; k < I.length; k += 3) { const [a, b, c] = [I[k] * 3, I[k + 1] * 3, I[k + 2] * 3], u = [0, 1, 2].map(e => p[b + e] - p[a + e]), v = [0, 1, 2].map(e => p[c + e] - p[a + e]); s += (u[1] * v[2] - u[2] * v[1]) * n[a] + (u[2] * v[0] - u[0] * v[2]) * n[a + 1] + (u[0] * v[1] - u[1] * v[0]) * n[a + 2]; }
    if (s < 0) for (let k = 0; k < I.length; k += 3) { const t = I[k + 1]; I[k + 1] = I[k + 2]; I[k + 2] = t; }
    return { p, n, uv, q, I, nu, nv };
  }
  // ผิวก้อนหลอม: ขั้วของตาข่ายอยู่ที่ pole (หน้าหรือปลายแขน) จุดจึงถี่ตรงที่มีรายละเอียด
  function hull(f, o, pole, nu, nv, comb, g = 1.25) {
    const z = new T.Vector3(...pole).normalize(), x = new T.Vector3(0, 1, 0); if (abs(z.y) > 0.9) x.set(0, 0, 1); x.cross(z).normalize(); const y = z.clone().cross(x);
    return sheet(nu, nv, (u, v) => { const a = u * 2 * PI, b = PI * v ** g, s = sin(b), c = cos(b), sx = s * cos(a), sy = s * sin(a), d = [x.x * sx + y.x * sy + z.x * c, x.y * sx + y.y * sy + z.y * c, x.z * sx + y.z * sy + z.z * c], t = cast(f, o, d), P = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t]; return [...P, ...norm(f, ...P)]; }, comb);
  }
  const geoOf = (...L) => { // รวมหลายแผ่นที่ใช้แผนที่เดียวกัน
    const p = [], n = [], uv = [], q = [], I = [], C = []; for (const m of L) { const at = p.length / 3, W = m.nu + 1, fl = m.I[1] !== m.I[0] + 1; for (let j = 0; j < m.nv; j += 2) for (let i = 0; i < m.nu; i += 2) { const a = at + j * W + i, b = a + 2, c = a + 2 * W, d = c + 2; if (fl) C.push(a, c, b, b, c, d); else C.push(a, b, c, b, d, c); } // C = ตาข่ายหยาบเว้นจุดเว้นจุด ใช้ตอนตัวเล็กบนจอ
      for (const v of m.p) p.push(v); for (const v of m.n) n.push(v); for (const v of m.uv) uv.push(v); for (const v of m.q) q.push(v); for (const v of m.I) I.push(v + at); }
    const g = new T.BufferGeometry(), F = (k, a, s) => g.setAttribute(k, new T.Float32BufferAttribute(a, s)); g.setIndex([...I, ...C]); g.userData.lod = [I.length, C.length]; g.setDrawRange(0, I.length); F('position', p, 3); F('normal', n, 3); F('uv', uv, 2); F('aFur', q, 4); return g;
  };
  const flip = m => { const o = { ...m, p: m.p.map((v, i) => i % 3 ? v : -v), n: m.n.map((v, i) => i % 3 ? v : -v), q: m.q.map((v, i) => i % 4 ? v : -v), I: [] }; for (let k = 0; k < m.I.length; k += 3) o.I.push(m.I[k], m.I[k + 2], m.I[k + 1]); return o; };
  // แผนที่ผิว: RGB = สี, A = ความยาวขน 0-1  paint(x, y, z, nx, ny, nz) => [สี, ความยาว]
  function chart(m, w, h, paint) {
    const D = new Uint8Array(w * h * 4), W = m.nu + 1, at = (A, i, j, a, b, e) => { const k = (j * W + i) * 3 + e, r = W * 3; return (A[k] * (1 - a) + A[k + 3] * a) * (1 - b) + (A[k + r] * (1 - a) + A[k + r + 3] * a) * b; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = (x + 0.5) / w * m.nu, v = (y + 0.5) / h * m.nv, i = min(m.nu - 1, u | 0), j = min(m.nv - 1, v | 0), a = u - i, b = v - j, g = e => at(m.p, i, j, a, b, e), n = e => at(m.n, i, j, a, b, e), [c, l] = paint(g(0), g(1), g(2), n(0), n(1), n(2)), r = typeof c === 'string' ? C(c) : c, k = (y * w + x) * 4;
      D[k] = r[0]; D[k + 1] = r[1]; D[k + 2] = r[2]; D[k + 3] = sat(l) * 255;
    }
    const t = new T.DataTexture(D, w, h, T.RGBAFormat); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
  }

  /* ---------- ขน ---------- */
  const SHELLS = 18; let strands = null;
  // เส้นขนมองจากปลาย: R = สูงแค่ไหนตรงนี้ (กรวยแหลม), G = ความเข้มของเส้นนั้น  256 ช่องต่อด้าน ต่อขอบได้
  function strandMap() {
    if (strands) return strands; const n = 512, k = 72, D = new Uint8Array(n * n * 4), J = []; for (let i = 0; i < k * k; i++) J.push([h3(i, 1, 2), h3(i, 5, 3), 0.42 + 0.58 * h3(i, 7, 9), h3(i, 3, 8)]);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = x / n * k, v = y / n * k, i = u | 0, j = v | 0; let b = 0, tone = 0.5;
      for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) { const s = J[((j + q + k) % k) * k + (i + r + k) % k], d = hypot(i + r + s[0] - u, j + q + s[1] - v), h = s[2] * (1 - (d / 0.92) ** 1.5); if (h > b) { b = h; tone = s[3]; } }
      const o = (y * n + x) * 4; D[o] = b * 255; D[o + 1] = tone * 255; D[o + 3] = 255;
    }
    const t = strands = new T.DataTexture(D, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
  }
  // shell = ชั้นขน (วาดซ้อน SHELLS ครั้งในคำสั่งเดียว), ไม่ใช่ = ผิวข้างใต้  len = ความยาวขนจริง
  function furMat(map, len, shell, hide) {
    const m = new T.MeshStandardMaterial({ map, roughness: hide ? 0.46 : 1, metalness: 0, envMapIntensity: hide ? 0.7 : 0.5 });
    m.onBeforeCompile = s => {
      s.uniforms.uStrand = { value: strandMap() }; s.uniforms.uLen = { value: len }; s.uniforms.uN = m.userData.n = { value: SHELLS };
      s.vertexShader = `attribute vec4 aFur; uniform float uLen, uN; ${shell ? 'uniform sampler2D map;' : ''} varying float vS; varying vec3 vB; varying vec3 vBN;\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vB=position; vBN=normal; vS=0.;
        ${shell ? `vS=(float(gl_InstanceID)+1.)/uN; float fl=texture2D(map,uv).a*aFur.w; transformed+=normal*uLen*fl*vS*(1.-.3*vS*vS)+aFur.xyz*uLen*fl*vS*vS*.95;` : ''}`);
      s.fragmentShader = `varying float vS; varying vec3 vB; varying vec3 vBN; uniform sampler2D uStrand;\n` + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float bare=1.-texture2D(map,vMapUv).a; vec3 an=abs(vBN); vec2 fu=an.z>an.x&&an.z>an.y?vB.xy:an.x>an.y?vB.zy:vB.xz; vec4 st=texture2D(uStrand,fu*${hide ? '2.6' : '2.6'});
        ${shell ? 'if(bare>.96) discard; if(st.r<vS*.93) discard; diffuseColor.rgb*=mix(vec3(.82,.72,.64),vec3(1.1),pow(vS,.7))*(.9+.2*st.g);' : hide ? 'diffuseColor.rgb*=.9+.2*st.r;' : 'diffuseColor.rgb*=mix(.7,1.,bare);'}
        float lu=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)); diffuseColor.rgb=max(mix(vec3(lu),diffuseColor.rgb,${hide ? '1.' : '.98'}),0.)*${hide ? '1.05' : '1.2'};`)
        .replace('#include <normal_fragment_maps>', hide ? `#include <normal_fragment_maps>
        { vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx); float dt=dot(sx,r1)*faceDirection; normal=normalize(max(abs(dt),1e-9)*normal-sign(dt)*(dFdx(st.r)*r1+dFdy(st.r)*r2)*.0011); }` : '#include <normal_fragment_maps>')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        { float nl=dot(normal,directionalLights[0].direction),wr=max(0.,(nl+.55)/1.55)-max(0.,nl); reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*wr*.16; } // แสงซึมผ่านขนเลยขอบเงา
        #endif`)
        .replace('#include <opaque_fragment>', `float rim=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.4); outgoingLight+=(diffuseColor.rgb*.5+.05)*rim*${hide ? '.25' : '(.35+.65*vS)'}*max(0.,.65+.35*vNormal.y);
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'fur' + !!shell + !!hide; return m;
  }
  // ไกลจนขนยาวไม่กี่พิกเซล ใช้น้อยชั้นก็พอ
  const P1 = new T.Vector3(), P2 = new T.Vector3(), coarse = (g, on) => { const [a, b] = g.userData.lod; g.setDrawRange(on ? a : 0, on ? b : a); };
  function near(r, scene, cam, g, mat) { const h = r.getRenderTarget() ? r.getRenderTarget().height : r.domElement.height, d = P1.setFromMatrixPosition(this.matrixWorld).distanceTo(P2.setFromMatrixPosition(cam.matrixWorld)), px = h * cam.projectionMatrix.elements[5] / 2 / max(0.1, d); coarse(g, px < 170); return px; }
  function thin(r, scene, cam, g, mat) { const px = near.call(this, r, scene, cam, g, mat); this.count = max(3, min(SHELLS, Math.round(px * 0.045 + 1.5))); if (mat.userData.n) { mat.userData.n.value = this.count; mat.uniformsNeedUpdate = true; } }
  const store = {}; // แต่ละส่วนของแต่ละตัว: เรขาคณิตกับวัสดุ ใช้ร่วมกันทุกที่
  function part(key, len, make) { // make() => { m: [แผ่น…], w, h, paint, hide }
    const o = store[key] || (store[key] = (() => { const q = make(), map = chart(q.src || q.m[0], q.w || 256, q.h || 160, q.paint); const g = geoOf(...q.m); g.dispose = () => {}; /* ใช้ร่วมกันทุกฉาก ไม่ล้างทิ้ง */ return { g, a: furMat(map, len, false, q.hide), b: q.hide ? null : furMat(map, len, true) }; })());
    const m = new T.Mesh(o.g, o.a); m.castShadow = m.receiveShadow = true; m.onBeforeRender = near; m.onBeforeShadow = (r, o, cam, sc, g) => coarse(g, true);
    if (o.b) { const f = new T.InstancedMesh(o.g, o.b, SHELLS), I = new T.Matrix4(); for (let i = 0; i < SHELLS; i++) f.setMatrixAt(i, I); f.receiveShadow = true; f.castShadow = false; f.userData.fur = true; f.raycast = () => {}; f.onBeforeRender = thin; Object.defineProperty(f, 'castShadow', { get: () => false, set() {} }); m.add(f); } // ฉากอื่นสั่งเปิดเงาทั้งตัวได้ แต่ชั้นขนไม่ต้องทอดเงา
    return m;
  }

  /* ---------- หน้าตาแต่ละตัว ----------
     head = ก้อนหัว (จุดกลางหัว = 0,0,0 ยอดหัว 0.44), eye = [ครึ่งระยะตา, สูง, กว้าง, สูงของลูกตา], coat(x,y,z,...) = สีและความยาวขนที่หัว */
  const HEAD = 1.25, PIN = '#e98f86';
  const skull = (w = 0.475) => [E(0, 0.015, -0.01, w * 0.98, 0.385, 0.4), E(0, -0.11, 0.015, w, 0.265, 0.385)];
  const pale = (x, y, z, s = 30) => n3(x * s, y * s * 0.45, z * s) - 0.5; // ขอบสีแตกเป็นเส้นขน
  const bald = (x, y, L) => { let k = 1; for (const [a, b, r, q] of L) k = min(k, sm(r, r + q, hypot(abs(x) - a, y - b))); return k; }; // ที่โล่งรอบตา
  const ANIMAL = {
    cat: {
      fur: 0.04, 
      head: [...skull(), ...both([E, 0.075, -0.135, 0.335, 0.115, 0.085, 0.11]), E(0, -0.22, 0.31, 0.11, 0.07, 0.1)],
      coat(x, y, z) {
        const w = pale(x, y, z) * 0.12, muz = z > 0 ? sm(1.12, 0.72, hypot(x / 0.235, (y + 0.175) / 0.15) + w) : 0, chin = sm(-0.2, -0.36, y) * 0.6, a = abs(x), rows = [0.035, 0.105, 0.18], top = y > 0.14 && z > -0.1 ? max(...rows.map((r, i) => sm(0.024, 0.01, abs(a - r * (0.75 + (y - 0.14) * 0.9)) + w * 0.05) * sm(0.14 + i * 0.015, 0.19 + i * 0.015, y) * sm(0.42 - i * 0.03, 0.34 - i * 0.04, y))) : 0;
        const side = a > 0.29 ? max(...[0.03, -0.06, -0.15].map(h => sm(0.025, 0.009, abs(y - h - (a - 0.35) * 0.35 + w * 0.05)))) * sm(0.3, 0.37, a) : 0; return [mix(mix(mix('#e99a45', '#f3ad5e', n3(x * 5, y * 5, z * 5)), '#cd6f2b', max(top, side) * 0.85), '#f8dfbd', max(muz, chin)), bald(x, y, [[0.17, 0.065, 0.05, 0.04]]) * (1 - 0.6 * muz) * sm(0.03, 0.07, hypot(x, y + 0.045))];
      },
      ears: { at: [0.29, 0.31, -0.02], tilt: 0.3, f: [S([0, -0.1, 0], [0, 0.155, 0], 0.185, 0.04), E(0, -0.05, 0, 0.185, 0.13, 0.07)], flat: 0.27, inner: ['#f0aea6', 0.125, 0.165], out: ['#e99a45', '#df8c38'] },
      body: { main: '#e99a45', low: '#dc7826', belly: '#f8dfbd' }, arm: { main: '#e99a45', band: '#cd6f2b', paw: '#f1c08a' }, leg: { main: '#e28f3b', paw: '#f8dfbd' },
      tail(b) { return [[[0, 0.44, -0.28], [0.01, 0.455, -0.47], [0.13, 0.46, -0.6], [0.28, 0.54, -0.61], [0.33, 0.67, -0.57]], 0.066, (t) => sin(t * 20) > 0.3 ? '#cd6f2b' : '#e99a45']; },
      tailLow: [[0, 0.27, -0.3], [0.05, 0.15, -0.44], [0.14, 0.13, -0.54], [0.2, 0.22, -0.56]],
      face(f) { nose(f, PIN, 0, -0.045, 0.039, 0.028); whisk(f); },
    },
    shiba: {
      fur: 0.042, 
      head: [...skull(0.478), ...both([E, 0.27, -0.15, 0.09, 0.18, 0.15, 0.22]), E(0, -0.105, 0.38, 0.115, 0.09, 0.13), ...both([E, 0.055, -0.15, 0.4, 0.075, 0.055, 0.09])],
      coat(x, y, z) {
        const w = pale(x, y, z) * 0.1, a = abs(x), edge = -0.0 + 0.09 * sm(0.18, 0.45, a) - 0.05 * sm(0.2, 0, a) + 0, low = z > -0.25 ? sm(0.035, -0.045, y - edge + w * 0.6) : 0, brow = z > 0 ? sm(1.15, 0.8, hypot((a - 0.135) / 0.05, (y - 0.215) / 0.045) + w) : 0; return [mix(mix('#d79349', '#e2a75f', n3(x * 5, y * 5, z * 5)), '#fdf0dc', max(low, brow)), bald(x, y, [[0.165, 0.085, 0.045, 0.04]]) * (z > 0.34 ? 0.45 : 1) * sm(0.05, 0.085, hypot(x, y + 0.045, max(0, 0.42 - z)))];
      },
      ears: { at: [0.3, 0.33, -0.02], tilt: 0.2, f: [S([0, -0.1, 0], [0, 0.17, 0], 0.16, 0.036), E(0, -0.05, 0, 0.16, 0.13, 0.07)], flat: 0.28, inner: ['#e3cbbb', 0.11, 0.175], out: ['#d79349', '#c17d3a'] },
      body: { main: '#d79349', low: '#cf7a2e', belly: '#fdf0dc' }, arm: { main: '#d79349', paw: '#fdf0dc' }, leg: { main: '#d08b42', paw: '#fdf0dc' },
      tail() { return [[[0, 0.45, -0.28], [0, 0.49, -0.47], [0.01, 0.64, -0.55], [0.04, 0.74, -0.45], [0.07, 0.69, -0.36]], 0.092, t => t > 0.6 ? '#fdf0dc' : '#d79349']; },
      tailLow: [[0, 0.27, -0.34], [0.03, 0.2, -0.5], [0.1, 0.25, -0.6], [0.13, 0.36, -0.6]],
      face(f) { nose(f, '#1d1717', 0, -0.035, 0.066, 0.05, 1.05); },
    },
    panda: {
      fur: 0.042, 
      head: [...skull(0.478), E(0, -0.1, 0.36, 0.13, 0.095, 0.12)],
      coat(x, y, z) { const w = pale(x, y, z) * 0.1, a = abs(x), c = cos(0.62), s = sin(0.62), X = a - 0.21, Y = y - 0.03, p = X * c + Y * s, q = Y * c - X * s, patch = z > 0 ? sm(1.12, 0.86, hypot(p / 0.09, q / 0.135) + w) : 0; return [mix(mix('#ffffff', '#f3ece4', n3(x * 5, y * 5, z * 5)), '#322e31', patch), bald(x, y, [[0.165, 0.07, 0.04, 0.035]]) * (z > 0.36 ? 0.5 : 1) * (1 - 0.35 * patch) * sm(0.03, 0.07, hypot(x, y + 0.035, max(0, 0.42 - z)))]; },
      ears: { at: [0.33, 0.31, -0.04], tilt: 0.5, f: [E(0, 0.03, 0, 0.125, 0.125, 0.1)], flat: 0.75, inner: ['#39343c', 0.06, 0.08], out: ['#322e31', '#1f1c22'] },
      body: { main: '#322e31', low: '#fbf6ef', belly: '#fbf6ef', panda: true }, arm: { main: '#322e31', paw: '#2d292c' }, leg: { main: '#322e31', paw: '#2d292c' },
      tail() { return [[[0, 0.44, -0.33], [0, 0.45, -0.42], [0, 0.455, -0.44], [0, 0.46, -0.45]], 0.075, () => '#fbf6ef']; },
      tailLow: [[0, 0.3, -0.36], [0, 0.32, -0.44], [0, 0.33, -0.46], [0, 0.34, -0.47]],
      face(f) { nose(f, '#1d1a1e', 0, -0.03, 0.055, 0.036, 1.05); },
    },
    rabbit: {
      fur: 0.042,  iris: '#a03040',
      head: [E(0, 0.06, -0.01, 0.4, 0.36, 0.38), E(0, -0.12, 0.02, 0.475, 0.265, 0.39), ...both([E, 0.075, -0.13, 0.33, 0.125, 0.1, 0.12]), E(0, -0.05, 0.33, 0.08, 0.09, 0.11)],
      coat(x, y, z) { return [mix(mix('#ffffff', '#f3ebe6', n3(x * 5, y * 5, z * 5)), '#f9d9d4', z > 0.2 ? gau(hypot(x, y + 0.06), 0.07) * 0.6 : 0), bald(x, y, [[0.2, 0.09, 0.045, 0.035]]) * (z > 0.36 ? 0.55 : 1) * sm(0.025, 0.06, hypot(x, y + 0.06, max(0, 0.4 - z)))]; },
      ears: { at: [0.235, 0.33, -0.03], tilt: 0.17, f: [E(0, 0.27, 0, 0.135, 0.36, 0.08)], flat: 0.7, inner: ['#efb4b0', 0.078, 0.42, 0.2], out: ['#fffdfb', '#f3ebe6'] },
      body: { main: '#fbf6f2', low: '#f2e9e2', belly: '#ffffff' }, arm: { main: '#fbf6f2', paw: '#ffffff' }, leg: { main: '#f6eee8', paw: '#ffffff' },
      tail() { return [[[0, 0.43, -0.33], [0, 0.445, -0.43], [0, 0.455, -0.46], [0, 0.46, -0.48]], 0.1, () => '#ffffff']; },
      tailLow: [[0, 0.27, -0.36], [0, 0.28, -0.46], [0, 0.3, -0.48], [0, 0.31, -0.5]],
      face(f) { nose(f, '#eda49c', 0, -0.055, 0.038, 0.026, 1.02); for (const s of [-1, 1]) f.w.box('#fffdf6', s * 0.02, -0.183, at('rabbit', s * 0.02, -0.183) + 0.02, 0.038, 0.066, 0.022, 0.01); },
    },
    duck: {
      fur: 0.042, 
      head: [E(0, 0.01, -0.01, 0.46, 0.41, 0.42), E(0, -0.08, 0.01, 0.465, 0.31, 0.41)],
      coat(x, y, z) { return [mix(mix('#fbcb3a', '#fdd854', n3(x * 4, y * 4, z * 4)), '#f0a024', sm(-0.05, -0.38, y) * 0.75), bald(x, y, [[0.2, 0.04, 0.045, 0.035]]) * (z > 0 ? sm(0.75, 1.15, hypot(x / 0.24, (y + 0.12) / 0.1)) : 1)]; },
      body: { main: '#f9c93a', low: '#ef9a22', belly: '#ffe262' }, arm: { main: '#f9c93a', paw: '#f3bd28', wing: true }, leg: { bird: true },
      face(f) { bill(f); },
    },
    croc: {
      fur: 0,  hide: true, hat: [0, 0.37, -0.12],
      head: [E(0, 0.03, -0.04, 0.44, 0.34, 0.36), E(0, -0.1, -0.02, 0.47, 0.27, 0.37), ...both([E, 0.175, 0.25, 0.1, 0.14, 0.165, 0.16], [E, 0.31, -0.13, 0.08, 0.165, 0.175, 0.24]), E(0, 0.02, 0.3, 0.24, 0.13, 0.24), E(0, -0.04, 0.4, 0.235, 0.105, 0.17), ...both([E, 0.09, 0.055, 0.52, 0.062, 0.055, 0.06]), E(0, -0.235, 0.18, 0.33, 0.12, 0.29)],
      coat(x, y, z) {
        const a = abs(x), m = -0.142 + 0.62 * max(0, a - 0.17) ** 1.35, front = sm(-0.12, 0.05, z), jaw = sm(0.006, -0.012, y - m) * front + sm(-0.2, -0.28, y) * (1 - front), line = z > 0.02 ? gau(y - m, 0.0085) * sm(0.47, 0.42, a) : 0, hole = z > 0.4 ? gau(hypot(a - 0.085, (y - 0.07) * 1.15), 0.03) : 0, n = n3(x * 6, y * 6, z * 6), spot = sm(0.62, 0.72, n3(x * 9 + 3, y * 9, z * 9)) * sm(0.05, 0.25, y) * 0.4 * sm(-0.05, 0.12, z);
        return [mix(mix(mix(mix('#70ae4e', '#88c063', n), '#549440', spot + sm(0.1, -0.3, z) * 0.25), '#dfe58e', jaw), '#24381a', max(line * 0.95, min(1, hole * 1.4))), 0];
      },
      body: { main: '#70ae4e', low: '#64a146', belly: '#e3e893', rings: true }, arm: { main: '#70ae4e', paw: '#69a84a', claw: '#fbe9dc' }, leg: { main: '#69a84a', paw: '#70ae4e', claw: '#fdf3e6' },
      tail() { return [[[0.01, 0.23, -0.3], [0.07, 0.155, -0.55], [0.24, 0.1, -0.74], [0.44, 0.12, -0.78], [0.57, 0.2, -0.7]], 0.185, () => '#69a84a', 0.012]; },
      face(f) { const h = x => -0.142 + 0.62 * max(0, abs(x) - 0.17) ** 1.35; for (const [x, up] of [[-0.2, 0.95], [0.13, 1.1], [0.235, 1], [0.31, 0.85], [-0.3, 0.8]]) { const y = h(x); f.w.add(new T.ConeGeometry(0.028 * up, 0.075 * up, 14), '#fff3ea', { p: [x, y - 0.022 * up, at('croc', x, y - 0.012) + 0.012], r: [PI + 0.08, 0, 0] }); } },
    },
    capy: {
      fur: 0.04,  own: 'orange',
      head: [E(0, 0.07, -0.02, 0.4, 0.34, 0.39), E(0, -0.12, 0.01, 0.45, 0.27, 0.39), E(0, -0.03, 0.34, 0.2, 0.17, 0.18), E(0, -0.14, 0.33, 0.21, 0.14, 0.18)],
      coat(x, y, z) { const w = pale(x, y, z) * 0.12, a = abs(x), dark = z > 0.1 ? sm(1.12, 0.72, hypot(x / 0.215, (y + 0.075) / 0.205) + w) : 0, hole = z > 0.3 ? gau(hypot((a - 0.075) * 0.8, y - 0.02 - (a - 0.075) * 0.5), 0.0155) : 0; return [mix(mix(mix('#b67d4c', '#c48e5c', n3(x * 5, y * 5, z * 5)), '#785443', dark * 0.9), '#23130f', hole), bald(x, y, [[0.235, 0.09, 0.04, 0.035]]) * (1 - 0.8 * dark)]; },
      ears: { at: [0.33, 0.34, -0.07], tilt: 0.45, f: [E(0, 0.02, 0, 0.075, 0.095, 0.06)], flat: 0.7, inner: ['#6a4433', 0.042, 0.055], out: ['#9a6840', '#7f5232'] },
      body: { main: '#b67d4c', low: '#b06a38', belly: '#c48e5c' }, arm: { main: '#ab7646', paw: '#69493a', fade: true }, leg: { main: '#946642', paw: '#69493a', toes: true },
      face() {},
    },
    elephant: {
      fur: 0.03,
      head: [...skull(0.47), E(0, -0.03, 0.32, 0.12, 0.13, 0.14)],
      coat(x, y, z) { const a = abs(x), blush = z > 0 ? gau(hypot(a - 0.3, y + 0.05), 0.075) * 0.5 : 0, fold = z > 0.3 ? sm(0.4, 0.9, sin(y * 85)) * sm(0.14, 0.05, a) * sm(0.1, 0.03, y) * 0.3 : 0; return [mix(mix(mix('#9cb0d0', '#adbedb', n3(x * 5, y * 5, z * 5)), '#e9a7ad', blush), '#8498b6', fold), bald(x, y, [[0.2, 0.075, 0.045, 0.035]])]; },
      ears: { at: [0.62, 0.07, -0.08], tilt: 0.0, turn: 0.2, f: [E(0.03, 0.09, 0, 0.28, 0.27, 0.075), E(-0.01, -0.13, 0, 0.19, 0.24, 0.07), E(-0.16, 0.02, 0, 0.16, 0.18, 0.06)], flat: 0.8, big: true, inner: ['#f0b6b8'], out: ['#9cb0d0', '#95a9c6'] },
      body: { main: '#9cb0d0', low: '#8ca3ca', belly: '#b4c4da' }, arm: { main: '#9cb0d0', paw: '#9cb0d0', claw: '#fffdf8' }, leg: { main: '#9db1cd', paw: '#9cb0d0', claw: '#fffdf8' },
      tail() { return [[[0, 0.46, -0.3], [0, 0.455, -0.43], [0.01, 0.36, -0.505], [0.02, 0.22, -0.52]], 0.03, t => t > 0.8 ? '#6f83a3' : '#8ca3ca']; },
      tailLow: [[0, 0.34, -0.36], [0, 0.28, -0.47], [0.02, 0.2, -0.52], [0.03, 0.12, -0.53]],
      face(f) { for (const s of [-1, 1]) f.w.add(tubeGeo([[s * 0.15, -0.2, 0.32], [s * 0.185, -0.205, 0.43], [s * 0.225, -0.125, 0.475]], t => 0.05 * (1 - 0.45 * t) * sqrt(1 - max(0, (t - 0.8) / 0.2) ** 2)), '#fffaf0'); f.k = new CP.Builder().as('wet'); for (const s of [-1, 1]) f.k.ball('#7a3f3c', -0.02 + s * 0.024, -0.436, 0.722, 0.0135, 0.017, 0.012, [0.7, 0, 0]); },
      trunk: true,
    },
    /* ----- ชุด 2 ----- */
    fox: {
      fur: 0.041, iris: '#a8611c',
      head: [...skull(0.47), ...both([E, 0.28, -0.16, 0.08, 0.19, 0.14, 0.22]), E(0, -0.1, 0.38, 0.1, 0.085, 0.15), ...both([E, 0.05, -0.15, 0.4, 0.07, 0.05, 0.09])],
      coat(x, y, z) { const w = pale(x, y, z) * 0.12, a = abs(x), edge = -0.045 + 0.16 * sm(0.13, 0.42, a) - 0.06 * sm(0.14, 0, a), low = z > -0.2 ? sm(0.03, -0.04, y - edge + w * 0.6) : 0; return [mix(mix('#d9541f', '#ea6c2c', n3(x * 5, y * 5, z * 5)), '#fff4e6', low), bald(x, y, [[0.165, 0.075, 0.045, 0.04]]) * (z > 0.34 ? 0.45 : 1) * sm(0.05, 0.085, hypot(x, y + 0.04, max(0, 0.42 - z)))]; },
      ears: { at: [0.29, 0.33, -0.02], tilt: 0.24, f: [S([0, -0.1, 0], [0, 0.24, 0], 0.18, 0.028), E(0, -0.05, 0, 0.18, 0.13, 0.07)], flat: 0.27, inner: ['#fbe6d2', 0.12, 0.2], out: ['#d9541f', '#bf4517'], tip: ['#33211f', 0.12] },
      body: { main: '#dc5a22', low: '#c94c19', belly: '#fff4e6' }, arm: { main: '#dc5a22', paw: '#3a2624' }, leg: { main: '#cf5019', paw: '#3a2624' },
      tail() { return [[[0, 0.45, -0.28], [0.02, 0.42, -0.5], [0.12, 0.5, -0.72], [0.24, 0.72, -0.78], [0.28, 0.93, -0.66]], 0.15, t => t > 0.72 ? '#fff4e6' : '#dc5a22', 0.1]; },
      tailLow: [[0, 0.26, -0.36], [0.05, 0.2, -0.56], [0.17, 0.24, -0.74], [0.27, 0.4, -0.8]],
      face(f) { nose(f, '#1d1717', 0, -0.045, 0.05, 0.038, 1.05); },
    },
    redpanda: {
      fur: 0.041,
      head: [...skull(0.485), ...both([E, 0.075, -0.14, 0.34, 0.11, 0.08, 0.11]), E(0, -0.1, 0.35, 0.11, 0.09, 0.12)],
      coat(x, y, z) {
        const w = pale(x, y, z) * 0.12, a = abs(x), F = z > 0.02 ? 1 : 0, muz = sm(1.12, 0.75, hypot(x / 0.19, (y + 0.13) / 0.12) + w), brow = sm(1.15, 0.8, hypot((a - 0.15) / 0.07, (y - 0.205) / 0.045) + w), cheek = sm(1.12, 0.78, hypot((a - 0.36) / 0.1, (y + 0.03) / 0.13) + w), tear = sm(0.05, 0.02, abs(a - 0.2 - (0.02 - y) * 0.32) + w * 0.06) * sm(0.04, -0.02, y) * sm(-0.34, -0.26, y);
        return [mix(mix(mix(mix('#b9461d', '#cc5a28', n3(x * 5, y * 5, z * 5)), '#5b2417', sm(-0.18, -0.34, y) * 0.9), '#fff3e2', F * max(muz, brow, cheek)), '#7d2f17', F * tear * (1 - muz) * 0.85), bald(x, y, [[0.165, 0.07, 0.045, 0.04]]) * (z > 0.34 ? 0.5 : 1) * sm(0.04, 0.075, hypot(x, y + 0.04, max(0, 0.42 - z)))];
      },
      ears: { at: [0.32, 0.31, -0.03], tilt: 0.52, f: [S([0, -0.07, 0], [0, 0.1, 0], 0.15, 0.07)], flat: 0.4, inner: ['#5b2417', 0.09, 0.13], out: ['#fff3e2', '#f3dcc4'] },
      body: { main: '#c4501f', low: '#8a3115', belly: '#4b211a' }, arm: { main: '#7d2f17', paw: '#4b211a', fade: true }, leg: { main: '#5b2417', paw: '#3f1b15' },
      tail() { return [[[0, 0.45, -0.28], [0.02, 0.4, -0.52], [0.15, 0.4, -0.72], [0.34, 0.52, -0.76], [0.44, 0.72, -0.66]], 0.135, t => sin(t * 27) > 0.1 ? '#e79a5e' : '#b9461d', 0.09]; },
      tailLow: [[0, 0.26, -0.36], [0.05, 0.19, -0.55], [0.18, 0.2, -0.7], [0.32, 0.3, -0.72]],
      face(f) { nose(f, '#1d1717', 0, -0.045, 0.05, 0.035, 1.03); },
    },
    koala: {
      fur: 0.041,
      head: [...skull(0.475), E(0, -0.12, 0.35, 0.13, 0.08, 0.1)],
      coat(x, y, z) { const w = pale(x, y, z) * 0.1, chin = sm(-0.16, -0.3, y + w * 0.4) * 0.85; return [mix(mix('#98a0aa', '#aeb5be', n3(x * 5, y * 5, z * 5)), '#f6f3ee', chin), bald(x, y, [[0.19, 0.075, 0.045, 0.035]]) * sm(0.075, 0.12, hypot(x * 1.2, (y + 0.01) * 0.85, max(0, 0.4 - z)))]; },
      ears: { at: [0.44, 0.22, -0.05], tilt: 0.75, f: [E(0, 0.05, 0, 0.2, 0.19, 0.11)], flat: 0.6, round: true, inner: ['#f4eae6', 0.13, 0.135], out: ['#98a0aa', '#868e99'] },
      body: { main: '#9aa2ac', low: '#8a929d', belly: '#f6f3ee' }, arm: { main: '#9aa2ac', paw: '#868e99', claw: '#3b3f46' }, leg: { main: '#949ca7', paw: '#868e99', claw: '#3b3f46' },
      tail() { return [[[0, 0.44, -0.33], [0, 0.445, -0.42], [0, 0.45, -0.44], [0, 0.46, -0.45]], 0.07, () => '#e9e6e2']; },
      tailLow: [[0, 0.3, -0.36], [0, 0.32, -0.44], [0, 0.33, -0.46], [0, 0.34, -0.47]],
      face(f) { nose(f, '#26252b', 0, 0.0, 0.075, 0.1, 1.5); },
    },
    tiger: {
      fur: 0.042, iris: '#3f8fd0',
      head: [...skull(0.49), ...both([E, 0.085, -0.135, 0.34, 0.125, 0.09, 0.12]), E(0, -0.05, 0.34, 0.085, 0.1, 0.11), E(0, -0.23, 0.3, 0.12, 0.07, 0.1)],
      coat(x, y, z) {
        const w = pale(x, y, z) * 0.1, a = abs(x), top = y > 0.13 && z > -0.3 ? max(...[0.16, 0.235, 0.31].map((h, i) => sm(0.02, 0.008, abs(y - h - a * (0.42 - i * 0.05) + w * 0.05)) * sm(0.2 + i * 0.03, 0.13 + i * 0.03, a)), sm(0.016, 0.007, a + w * 0.04) * sm(0.13, 0.17, y)) : 0, side = a > 0.27 ? max(...[0.09, -0.01, -0.11, -0.2].map(h => sm(0.026, 0.01, abs(y - h - (a - 0.35) * 0.3 + w * 0.05)))) * sm(0.29, 0.36, a) : 0, back = z < -0.08 ? sm(0.35, 0.7, sin(y * 34 + sin(x * 9) * 0.8)) * sm(-0.05, -0.18, z) * 0.95 : 0;
        return [mix(mix('#ffffff', '#efeef0', n3(x * 5, y * 5, z * 5)), '#2a2830', max(top, side, back) * 0.95), bald(x, y, [[0.175, 0.07, 0.05, 0.04]]) * (z > 0.36 ? 0.55 : 1) * sm(0.03, 0.07, hypot(x, y + 0.04))];
      },
      ears: { at: [0.33, 0.31, -0.03], tilt: 0.5, f: [E(0, 0.03, 0, 0.13, 0.125, 0.09)], flat: 0.55, round: true, inner: ['#f3c5c0', 0.075, 0.08], out: ['#3a3740', '#2a2830'] },
      body: { main: '#fbfafa', low: '#ebe9ec', belly: '#ffffff', band: '#2a2830' }, arm: { main: '#fbfafa', band: '#2a2830', paw: '#ffffff' }, leg: { main: '#f4f2f4', paw: '#ffffff' },
      tail() { return [[[0, 0.44, -0.28], [0.01, 0.43, -0.48], [0.14, 0.44, -0.63], [0.3, 0.54, -0.64], [0.36, 0.72, -0.58]], 0.075, t => t > 0.88 || sin(t * 24) > 0.45 ? '#2a2830' : '#fbfafa']; },
      tailLow: [[0, 0.27, -0.3], [0.05, 0.15, -0.44], [0.14, 0.13, -0.54], [0.2, 0.22, -0.56]],
      face(f) { nose(f, '#dd8a86', 0, -0.045, 0.05, 0.034); whisk(f); },
    },
    penguin: {
      fur: 0.036, plump: true,
      head: [E(0, 0.02, -0.01, 0.455, 0.41, 0.415), E(0, -0.09, 0.01, 0.46, 0.3, 0.4)],
      coat(x, y, z) { const w = pale(x, y, z) * 0.1, a = abs(x), heart = z > 0.02 ? sm(1.05, 0.9, min(hypot((a - 0.165) / 0.2, (y - 0.03) / 0.235), hypot(x / 0.31, (y + 0.16) / 0.21)) + w * 0.7) : 0, blush = z > 0 ? gau(hypot(a - 0.3, y + 0.09), 0.055) * 0.55 : 0; return [mix(mix(mix('#2c3a5e', '#3a4a74', n3(x * 4, y * 4, z * 4)), '#ffffff', heart), '#ffb0a4', blush), bald(x, y, [[0.185, 0.05, 0.045, 0.035]]) * (z > 0 ? sm(0.75, 1.15, hypot(x / 0.13, (y + 0.09) / 0.09)) : 1)]; },
      body: { main: '#324168', low: '#2a3757', belly: '#ffffff' }, arm: { main: '#324168', paw: '#2a3757', wing: true }, leg: { bird: true },
      face(f) { beak(f); },
    },
    pig: {
      fur: 0.032, iris: '#5d3a2a',
      head: [...skull(0.485), S([0, -0.105, 0.31], [0, -0.105, 0.44], 0.125, 0.12)],
      coat(x, y, z) { const a = abs(x), blush = z > 0 ? gau(hypot(a - 0.31, y + 0.07), 0.07) * 0.6 : 0, disc = z > 0.44 ? sm(1.1, 0.9, hypot(x / 0.125, (y + 0.105) / 0.112)) : 0, hole = z > 0.47 ? sm(1.15, 0.8, hypot((a - 0.045) / 0.021, (y + 0.105) / 0.034)) : 0; return [mix(mix(mix(mix('#f8b3b8', '#fdc6c9', n3(x * 5, y * 5, z * 5)), '#f2818d', blush), '#ee929d', disc), '#8d3a4a', hole), bald(x, y, [[0.19, 0.08, 0.045, 0.035]]) * (z > 0.36 ? 0.1 : 1)]; },
      ears: { at: [0.335, 0.31, 0.0], tilt: 0.68, f: [S([0, -0.08, 0], [0, 0.13, 0.05], 0.15, 0.035), E(0, -0.05, 0, 0.15, 0.11, 0.07)], flat: 0.32, inner: ['#ee929d', 0.1, 0.14], out: ['#f8b3b8', '#f2a3ab'] },
      body: { main: '#f8b3b8', low: '#f2a0a8', belly: '#fdd3d3' }, arm: { main: '#f8b3b8', paw: '#e58a96' }, leg: { main: '#f4a8b0', paw: '#d9778a' },
      tail() { return [[[0, 0.45, -0.3], [0.0, 0.47, -0.46], [0.075, 0.5, -0.52], [0.06, 0.58, -0.5], [-0.02, 0.56, -0.52], [0.0, 0.49, -0.58], [0.08, 0.5, -0.62]], 0.034, () => '#f2a0a8']; },
      tailLow: [[0, 0.3, -0.36], [0, 0.27, -0.46], [0.04, 0.24, -0.5], [0.07, 0.28, -0.52]],
      face() {},
    },
    cow: {
      fur: 0.038,
      head: [...skull(0.47), E(0, -0.14, 0.28, 0.25, 0.155, 0.2)],
      coat(x, y, z) { const w = pale(x, y, z) * 0.1, a = abs(x), patch = sm(0.0, 0.05, n3(x * 3.1 + 7.3, y * 3.1 + 1.7, z * 3.1 + 4.1) - 0.56 + w * 0.3 + (z > 0 ? gau(hypot(x - 0.2, y - 0.13), 0.15) * 0.5 - gau(hypot(x + 0.17, y - 0.08), 0.13) * 0.5 : 0)), muz = z > 0.05 ? sm(1.08, 0.92, hypot(x / 0.255, (y + 0.155) / 0.15) + w * 0.5) : 0, hole = z > 0.35 ? sm(1.15, 0.8, hypot((a - 0.09) / 0.026, (y + 0.09) / 0.018)) : 0; return [mix(mix(mix('#fffdf9', '#f1ece4', n3(x * 5, y * 5, z * 5)), '#3a2c2b', patch * (1 - muz)), hole > 0.02 ? mix('#f3b4ac', '#7e3b3e', hole) : '#f3b4ac', max(muz, hole)), bald(x, y, [[0.18, 0.09, 0.045, 0.035]]) * (1 - 0.85 * muz)]; },
      ears: { at: [0.44, 0.17, -0.04], tilt: 1.35, f: [E(0, 0.08, 0, 0.1, 0.165, 0.07)], flat: 0.55, round: true, inner: ['#f3b4ac', 0.055, 0.12], out: ['#3a2c2b', '#2e2322'] },
      body: { main: '#fffdf9', low: '#f1ece4', belly: '#ffffff', patch: '#3a2c2b' }, arm: { main: '#fffdf9', paw: '#4b3a36' }, leg: { main: '#fffdf9', paw: '#4b3a36' },
      tail() { return [[[0, 0.46, -0.3], [0, 0.455, -0.44], [0.02, 0.35, -0.53], [0.03, 0.19, -0.55]], 0.036, t => t > 0.72 ? '#3a2c2b' : '#f6f1ea']; },
      tailLow: [[0, 0.34, -0.36], [0, 0.28, -0.47], [0.02, 0.2, -0.52], [0.03, 0.12, -0.53]],
      face(f) { for (const s of [-1, 1]) f.w.add(tubeGeo([[s * 0.25, 0.3, -0.03], [s * 0.315, 0.4, -0.02], [s * 0.3, 0.505, 0.0]], t => 0.05 * (1 - 0.62 * t) * sqrt(max(0, 1 - max(0, (t - 0.85) / 0.15) ** 2))), '#ecd9b4'); },
    },
    monkey: {
      fur: 0.042,
      head: [...skull(0.465), E(0, -0.12, 0.27, 0.23, 0.16, 0.17)],
      coat(x, y, z) { const w = pale(x, y, z) * 0.12, a = abs(x), F = z > 0.04 ? 1 : 0, mask = F * sm(1.06, 0.88, min(hypot((a - 0.135) / 0.17, (y - 0.075) / 0.16), hypot(x / 0.285, (y + 0.13) / 0.175)) + w * 0.6), hole = z > 0.3 ? sm(1.2, 0.8, hypot((a - 0.028) / 0.014, (y + 0.05) / 0.011)) : 0, blush = F * gau(hypot(a - 0.25, y + 0.07), 0.05) * 0.4; return [mix(mix(mix(mix('#7a4a2c', '#8f5a37', n3(x * 5, y * 5, z * 5)), '#f6cfa4', mask), '#f2947f', blush), '#6b3a26', hole), bald(x, y, [[0.16, 0.075, 0.045, 0.035]]) * (1 - 0.88 * mask)]; },
      ears: { at: [0.485, 0.03, -0.03], tilt: 1.2, f: [E(0, 0.03, 0, 0.13, 0.12, 0.08)], flat: 0.5, round: true, inner: ['#f6cfa4', 0.085, 0.09], out: ['#7a4a2c', '#6a3f25'] },
      body: { main: '#7f4e2f', low: '#6c4027', belly: '#f0c799' }, arm: { main: '#7f4e2f', paw: '#eabd90' }, leg: { main: '#744628', paw: '#eabd90' },
      tail() { return [[[0, 0.44, -0.28], [0.02, 0.4, -0.5], [0.17, 0.4, -0.68], [0.36, 0.56, -0.7], [0.36, 0.78, -0.62], [0.22, 0.84, -0.58], [0.17, 0.74, -0.6]], 0.045, () => '#7f4e2f']; },
      tailLow: [[0, 0.27, -0.32], [0.05, 0.16, -0.46], [0.16, 0.14, -0.56], [0.25, 0.24, -0.58]],
      face() {},
    },
  };
  const tubeGeo = (pts, R, seg = 24, round = 14) => { const m = pipe(pts, R, round, seg); const g = new T.BufferGeometry(); g.setIndex(m.I); g.setAttribute('position', new T.Float32BufferAttribute(m.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(m.n, 3)); return g; };
  // ท่อเรียว ปลายปิดมน
  function pipe(pts, R, nu, nv, comb = () => [0, -1, 0]) {
    const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), F = cv.computeFrenetFrames(nv), P = cv.getPoints(nv);
    return sheet(nu, nv, (u, v) => { const i = min(nv, Math.round(v * nv)), a = u * 2 * PI, r = max(0.0004, R(v)), N = F.normals[i], B = F.binormals[i], A = F.tangents[i], c = cos(a), s = sin(a), dr = (R(min(1, v + 0.01)) - R(max(0, v - 0.01))) / 0.02 / cv.getLength(), n = [0, 1, 2].map(k => { const q = 'xyz'[k]; return N[q] * c + B[q] * s - A[q] * max(-6, min(6, dr)); }), l = hypot(...n); return [P[i].x + (N.x * c + B.x * s) * r, P[i].y + (N.y * c + B.y * s) * r, P[i].z + (N.z * c + B.z * s) * r, n[0] / l, n[1] / l, n[2] / l]; }, comb);
  }
  const headOf = {}, headF = who => headOf[who] || (headOf[who] = melt(ANIMAL[who].head, who === 'croc' ? 0.075 : 0.07));
  // ผิวหน้าตามทิศ (จากกลางหัว) และความลึก z ของผิวหน้าที่ตำแหน่ง x, y ใช้วางตา แว่น จมูก ฟัน
  CP.headHit = (who, d) => cast(headF(who), [0, 0, 0], d);
  const at = (who, x, y) => { const f = headF(who); let z = 1.1; for (let i = 0; i < 60; i++) { const e = f(x, y, z); if (e < 0.0006) break; z -= e * 0.8; if (z < -0.3) break; } return z; };
  CP.headZ = at; CP.furAt = (who, x, y, z) => ANIMAL[who].fur * (z < 0 ? 1 : ANIMAL[who].coat(x, y, z, 0, 0, 1)[1]); // ขนตรงนั้นสูงเท่าไร
  function nose(f, c, x, y, w, h, out = 1) { // จมูกมันวาว สามเหลี่ยมมน
    const z = at(f.who, x, y), q = melt([E(0, h * 0.25, 0, w, h * 0.72, 0.032 * out), E(0, -h * 0.35, 0, w * 0.45, h * 0.6, 0.028 * out)], 0.02), m = hull(q, [0, 0, 0], [0, 0, 1], 28, 18, () => [0, -1, 0], 1), g = geoOf(m); g.deleteAttribute('uv'); g.deleteAttribute('aFur');
    f.as('wet').add(g, (X, Y) => { const k = gau(hypot((abs(X - x) - w * 0.42), Y - y + h * 0.05), w * 0.16); return '#' + mix(c, '#120a0a', k * 0.65).map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); }, { p: [x, y, z + 0.014], r: [-0.12, 0, 0] });
  }
  function whisk(f) { f.as('plain'); for (const s of [-1, 1]) for (const k of [-1, 0, 1]) f.add(tubeGeo([[s * 0.21, -0.12 + k * 0.035, at(f.who, 0.21, -0.12 + k * 0.035)], [s * 0.4, -0.1 + k * 0.05, 0.39], [s * 0.57, -0.125 + k * 0.08, 0.34]], t => 0.0045 * (1 - t * 0.75), 12, 6), '#fffdf8'); }
  function beak(f) { // จะงอยเพนกวิน: สั้นมน ปลายงุ้มนิด ๆ
    const up = melt([E(0, -0.085, 0.4, 0.1, 0.052, 0.13), E(0, -0.1, 0.5, 0.05, 0.036, 0.075)], 0.07), lo = melt([E(0, -0.135, 0.39, 0.078, 0.03, 0.12)], 0.03), strip = m => { const g = geoOf(m); g.deleteAttribute('uv'); g.deleteAttribute('aFur'); return g; };
    f.as('juicy').add(strip(hull(up, [0, -0.085, 0.42], [0, 0, 1], 48, 32, () => [0, -1, 0], 1)), (x, y) => mix2('#f28a1e', '#ffb347', sm(-0.11, -0.05, y))); f.j = new CP.Builder(); f.j.ball('#8a2432', 0, -0.118, 0.4, 0.06, 0.018, 0.09); f.j.as('juicy').add(strip(hull(lo, [0, -0.135, 0.39], [0, 0, 1], 32, 20, () => [0, -1, 0], 1)), '#e87f12');
  }
  function bill(f) { // ปากเป็ด: แผ่นบนโค้งงอนที่ริม กับริมฝีปากล่าง
    const up = melt([E(0, -0.115, 0.43, 0.225, 0.058, 0.19), E(0, -0.06, 0.4, 0.1, 0.1, 0.17), ...both([E, 0.2, -0.115, 0.41, 0.06, 0.036, 0.09, 0.25])], 0.09), lo = melt([E(0, -0.185, 0.39, 0.15, 0.036, 0.16), ...both([E, 0.12, -0.17, 0.39, 0.07, 0.03, 0.1, 0.3])], 0.05), strip = m => { const g = geoOf(m); g.deleteAttribute('uv'); g.deleteAttribute('aFur'); return g; }, hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
    f.as('juicy').add(strip(hull(up, [0, -0.1, 0.44], [0, 0.1, 1], 64, 40, () => [0, -1, 0], 1)), (x, y, z) => hex(mix(mix('#ea8f28', '#f0a43f', sm(-0.12, 0, y)), '#8a3d08', max(gau(hypot((abs(x) - 0.037) * 1.4, y + 0.005), 0.0105) * (z > 0.45 ? 0.75 : 0), sm(-0.15, -0.168, y) * 0.5)))); f.j = new CP.Builder(); f.j.ball('#7c1f2b', 0, -0.158, 0.4, 0.15, 0.03, 0.135); f.j.ball('#ff8585', 0, -0.142, 0.43, 0.075, 0.022, 0.09); f.j.as('juicy').add(strip(hull(lo, [0, -0.185, 0.4], [0, -0.1, 1], 40, 24, () => [0, -1, 0], 1)), (x, y) => hex(mix('#e87f12', '#a94c08', sm(-0.17, -0.15, y))));
  }

  // หูในพิกัดหัว (ทั้งสองข้าง) และปลายหู
  const earM = L => { const e = L.ears; return new T.Matrix4().compose(new T.Vector3(...e.at), new T.Quaternion().setFromEuler(new T.Euler(-0.06, -(e.turn || 0) + (e.big ? 0 : 0.1), -e.tilt)), new T.Vector3(1, 1, 1)); };
  const SHAPE = {}, tailPts = (L, low) => (low && L.tailLow) || L.tail()[0];
  // รูปร่างจริงของตัวละคร ให้ชุดตัดเย็บตามผิว  head/ear อยู่ในพิกัดหัว torso ในพิกัดตัว arm/leg ในพิกัดข้อต่อ
  CP.shape = who => {
    if (SHAPE[who]) return SHAPE[who]; const L = ANIMAL[who], q = { who, head: headF(who), torso: torsoF(who), arm: armF(who), leg: legF(who), cast, norm, fur: { head: L.fur, body: L.fur * 0.37, arm: L.fur * 0.8, leg: L.fur * 0.8 }, bird: !!L.leg.bird, headY: HEAD };
    if (L.ears) { const e = L.ears, g = melt(e.f, 0.06), M = earM(L), I = M.clone().invert(), v = new T.Vector3(); q.ear = (x, y, z) => { v.set(abs(x), y, z).applyMatrix4(I); return g(v.x, v.y, v.z / e.flat) * e.flat; }; const d = e.big ? [1, 0.3, 0] : [0, 1, 0], o = [0, 0.02, 0], t = cast((x, y, z) => g(x, y, z / e.flat) * e.flat, o, d.map(k => k / hypot(...d))); v.set(...o.map((k, i) => k + d[i] / hypot(...d) * t)).applyMatrix4(M); q.tip = [v.x, v.y, v.z]; }
    if (L.tail) { const [, r, , tip = 0.05] = L.tail(); q.tail = low => ({ pts: tailPts(L, low), r, at: t => tip < 0.05 ? r * (1 - t) + tip * t : r }); } return SHAPE[who] = q;
  };

  const down = () => [0, -1, 0], away = (x, y, z) => { const l = hypot(x, y + 0.05) || 1, k = z > 0 ? 1 : 0.35; return [x / l * k, (y + 0.05) / l * k * 0.6 - 0.45, -0.7]; };
  function headPart(who) {
    const L = ANIMAL[who]; return part(who + ':head', L.fur, () => ({ m: [hull(headF(who), [0, 0, 0], [0, -0.12, 1], who === 'croc' ? 112 : 72, who === 'croc' ? 84 : 52, away, 1.15)], w: 512, h: 320, paint: (...a) => { const q = L.coat(...a); return [q[0], a[2] < 0 && !L.hide ? 1 : q[1]]; }, hide: L.hide }));
  }
  function earPart(who) {
    const L = ANIMAL[who], e = L.ears; return part(who + ':ears', L.fur * (who === 'elephant' ? 0.8 : 0.6), () => {
      const g = melt(e.f, 0.06), f = (x, y, z) => g(x, y, z / e.flat) * e.flat, o = e.f.length > 2 ? [0, 0, 0] : [0, who === 'rabbit' ? 0.2 : 0, 0], m = hull(f, o, [0, 0, 1], e.big ? 56 : 40, e.big ? 36 : 28, (x, y) => [x * 2, y > 0 ? 1 : -0.4, -0.2], 1), [c, w, h, y0 = 0] = e.inner;
      const paint = (x, y, z, nx, ny, nz) => { const base = mix(e.out[0], e.out[1], n3(x * 9, y * 9, z * 9)); let q; if (e.big) q = sm(-0.045, -0.075, melt(e.f, 0.06)(x, y, 0)); else if (who === 'rabbit') q = sm(1.05, 0.8, hypot(x / w, (y - 0.25) / 0.27)); else if (who === 'panda' || who === 'capy' || e.round) q = sm(1.1, 0.7, hypot(x / w, (y - 0.015) / h)); else q = sm(0.012, -0.018, abs(x) - w * sat((h - y) / (h + 0.1)) ** 0.85) * sm(-0.15, -0.09, y); q *= nz > 0.1 ? 1 : 0; const deep = e.big ? 0.25 * n3(x * 7, y * 7, 1) : sm(0.1, -0.08, y) * 0.45; return [mix(e.tip ? mix(base, e.tip[0], sm(e.tip[1] - 0.02, e.tip[1] + 0.02, y)) : base, mix(c, '#b06a62', who === 'panda' || who === 'capy' || who === 'redpanda' || who === 'fox' ? 0 : deep), q), 1 - q * (e.big ? 0.94 : 0.97)]; };
      const put = m => { const M = earM(L), v = new T.Vector3(), o = { ...m, p: [...m.p], n: [...m.n], q: [...m.q] }; for (let i = 0; i < m.p.length / 3; i++) { v.set(m.p[i * 3], m.p[i * 3 + 1], m.p[i * 3 + 2]).applyMatrix4(M); o.p.splice(i * 3, 3, v.x, v.y, v.z); for (const [A, s] of [['n', 3], ['q', 4]]) { v.set(m[A][i * s], m[A][i * s + 1], m[A][i * s + 2]).transformDirection(M).multiplyScalar(hypot(m[A][i * s], m[A][i * s + 1], m[A][i * s + 2])); o[A][i * s] = v.x; o[A][i * s + 1] = v.y; o[A][i * s + 2] = v.z; } } return o; };
      const map = put(m); return { m: [map, flip(map)], src: m, w: 192, h: 128, paint }; // แผนที่หูคิดจากรูปหูก่อนเอียงไปติดหัว
    });
  }
  // ลำตัวลูกแพร์กับแก้มก้นสองลูก รอยต่อระหว่างแก้มแคบกว่ารอยต่อกับตัว ร่องกลางจึงยังเห็น
  const BUM = [0.142, 0.325, -0.235, 0.19, 0.178, 0.19], bum = who => who === 'duck' || who === 'penguin' ? melt([S([0, 0.37, -0.18], [0, 0.44, -0.36], 0.235, 0.13), S([0, 0.42, -0.32], [0, 0.515, -0.425], 0.12, 0.045)], 0.08) : who === 'croc' ? S([0, 0.33, -0.1], [0.02, 0.215, -0.36], 0.27, 0.165) : melt(both([E, ...BUM, 0.12]), 0.022); // เป็ดไม่มีหาง เป็นก้นฟูก้อนเดียวปลายงอนเชิด จระเข้มีแต่โคนหางใหญ่
  const torso = who => { const base = trunk(who), seat = bum(who); return (x, y, z) => { const a = base(x, y, z), b = z < 0.1 ? seat(x, y, z) : 9, K = who === 'duck' || who === 'penguin' || who === 'croc' ? 0.14 : 0.07, h = max(K - abs(a - b), 0) / K; return min(a, b) - h * h * K / 4; }; };
  const trunk = who => { return melt(who === 'duck' || who === 'penguin' ? [E(0, 0.41, 0, 0.42, 0.34, 0.4), E(0, 0.7, 0, 0.33, 0.29, 0.29)] : [E(0, 0.44, 0.02, 0.405, 0.325, 0.375), E(0, 0.71, 0, 0.34, 0.29, 0.29)], 0.1); };
  const TORSO = {}, torsoF = who => TORSO[who] || (TORSO[who] = torso(who));
  function bodyPart(who, dressed) {
    const L = ANIMAL[who], B = L.body; return part(who + ':body' + (dressed ? 1 : 0), L.fur * (dressed ? 0.35 : 1.05), () => ({
      m: [hull(torsoF(who), [0, 0.5, 0], [0, -0.05, 1], 76, 60, down, 1.0)], w: 384, h: 256, hide: L.hide,
      paint(x, y, z) {
        const round = who !== 'duck' && who !== 'croc' && who !== 'penguin', w = pale(x, y, z, 24) * 0.16, cheek = z < -0.2 && round ? sm(0.17, 0.02, hypot(abs(x) - 0.16, y - 0.33)) * sm(-0.2, -0.32, z) * 0.34 : 0, cleft = z < -0.2 && round ? gau(x, 0.011) * sm(0.5, 0.42, y) * 0.3 : 0, base = mix(mix(mix(B.main, B.low, sm(0.62, 0.12, y) * (B.panda ? 0 : 1)), B.rings ? '#b6dc7e' : '#ffc2ab', cheek), '#8a4a3a', cleft); if (B.panda) return [mix('#322e31', '#fbf6ef', sm(0.03, -0.03, y - 0.69 + 0.7 * x * x + (z > 0 ? 0 : 0.1) + w * 0.4)).map((v, i) => v + ([255, 194, 171][i] - v) * cheek * 0.9), sm(0.9, 0.78, y)];
        const e = hypot(x / 0.3, (y - 0.47) / 0.36), t = z > 0 ? sm(1.06, 0.78, e + w) : 0; if (B.rings) { const T2 = z > 0 ? sm(1.0, 0.96, e) : 0, r = max(...[0.22, 0.36, 0.5, 0.64].map(h => gau(y - h + x * x * 0.3, 0.007))) * T2 * 0.3; return [mix(mix(mix(base, '#549440', sm(0.6, 0.72, n3(x * 8, y * 8, z * 8)) * 0.4), B.belly, T2), '#8f9c4a', r), 0]; }
        if (B.band || B.patch) { const k = B.patch ? sm(0, 0.05, n3(x * 3.4 + 2.2, y * 3.4 + 5.1, z * 3.4 + 8.3) - 0.57 + w * 0.3) : sm(0.45, 0.75, sin(y * 36 + sin(x * 7) * 0.9)) * sm(0.16, 0.3, z > 0 ? abs(x) : 0.4); return [mix(mix(base, B.belly, t), B.band || B.patch, k * (1 - t) * 0.95), sm(0.9, 0.78, y)]; }
        return [mix(base, B.belly, t * (who === 'capy' || who === 'elephant' || who === 'duck' ? 0.55 : 1)), sm(0.9, 0.78, y)];
      },
    }));
  }
  // แขน: จุดหมุนที่ไหล่ (0,0,0) ห้อยลง  ขา: จุดหมุนที่สะโพก
  const once = (M, f) => who => M[who] || (M[who] = f(who));
  const armF = once({}, who => { const L = ANIMAL[who], A = L.arm; return melt(A.wing ? [S([0, -0.03, 0], [0.02, -0.28, 0.01], 0.11, 0.135), E(0.03, -0.37, 0.01, 0.095, 0.15, 0.11)] : [S([0, -0.02, 0], [0.025, -0.3, 0.01], 0.105, 0.143), E(0.01, -0.39, 0.02, 0.122, 0.112, 0.125), E(-0.085, -0.37, 0.085, 0.045, 0.07, 0.05, 0.3), ...(L.hide ? [] : [-0.045, 0.03].map(x => E(x, -0.43, 0.08, 0.05, 0.06, 0.06)))], 0.06); });
  const legF = once({}, who => { if (ANIMAL[who].leg.bird) return melt([S([0, 0.05, -0.01], [0, -0.2, -0.01], 0.055, 0.052)], 0.02); const f = melt([S([0, 0.06, -0.01], [0, -0.12, 0], 0.17, 0.15), E(0, -0.175, 0.05, 0.156, 0.075, 0.165), ...[-0.075, 0, 0.075].map(x => E(x, -0.185, 0.19 - abs(x) * 0.35, 0.046, 0.055, 0.05))], 0.035); return (x, y, z) => max(f(x, y, z), -0.243 - y); }); // ฝ่าเท้าแบน
  // sl = แขนเสื้อหรือขากางเกงคลุมถึงไหน ขนใต้ผ้าสั้นลงจะได้ไม่ทะลุ
  function armPart(who, sl = 0) {
    const L = ANIMAL[who], A = L.arm; return part(who + ':arm' + sl, L.fur * 0.8, () => {
      const f = armF(who);
      return { m: [hull(f, [0.015, -0.22, 0.01], [0, -1, 0.15], 36, 32, down, 0.95)], w: 192, h: 160, hide: L.hide, paint(x, y, z) {
        const w = pale(x, y, z, 24) * 0.1, t = A.fade ? sm(-0.14, -0.38, y + w * 0.4) : sm(-0.27, -0.32, y + w * 0.3); let c = mix(A.main, A.paw, t); if (A.band) c = mix(c, A.band, max(...[-0.1, -0.19, -0.28].map(h => sm(0.026, 0.01, abs(y - h + z * 0.12 + w * 0.1)))) * sm(-0.09, 0.03, x) * 0.8);
        if (L.hide) c = mix(c, '#549440', sm(0.6, 0.72, n3(x * 9, y * 9, z * 9)) * 0.45); const gap = y < -0.41 && z > 0.05 ? gau(x + 0.008, 0.007) * 0.35 : 0; return [mix(c, '#5a2f16', L.hide ? 0 : gap), (1 - 0.35 * t) * (0.25 + 0.75 * sm(0.04, -0.1, y)) * (sl ? sm(0.05 - sl, -sl - 0.01, y) : 1)]; } };
    });
  }
  function legPart(who, sl = 0) {
    const L = ANIMAL[who], A = L.leg; if (A.bird) return null; return part(who + ':leg' + sl, L.fur * 0.8, () => {
      const g = legF(who);
      return { m: [hull(g, [0, -0.1, 0.03], [0, -0.35, 1], 44, 30, down, 1)], w: 192, h: 128, hide: L.hide, paint(x, y, z) {
        const w = pale(x, y, z, 24) * 0.08, t = sm(-0.09, -0.13, y + w * 0.5 - z * 0.12), gap = z > 0.13 && y < -0.13 ? max(gau(x + 0.0375, 0.007), gau(x - 0.0375, 0.007)) * 0.45 : 0; return [mix(mix(A.main, A.paw, t), '#5a2f16', gap), (1 - 0.55 * t) * sm(-0.235, -0.2, y) * (sl ? sm(0.05 - sl, -sl - 0.01, y) : 1)]; } };
    });
  }
  function claws(b, list, c, r = 0.02) { b.as('china'); for (const [x, y, z] of list) b.ball(c, x, y, z, r, r * 0.95, r * 1.25); }
  function trunkPart() {
    const pts = [[0, 0.02, 0.36], [0, -0.09, 0.52], [-0.01, -0.24, 0.6], [-0.02, -0.37, 0.65], [-0.02, -0.43, 0.72]], R = t => (0.16 - 0.088 * sm(0, 0.85, t) + 0.006 * sm(0.86, 0.95, t)) * (t > 0.965 ? sqrt(max(0, 1 - ((t - 0.965) / 0.035) ** 2)) * 0.999 : 1);
    return part('elephant:trunk', 0.02, () => { const m = pipe(pts, R, 40, 64); let k = 0; return { m: [m], w: 128, h: 256, paint(x, y, z, nx, ny, nz) { const v = Math.floor(k++ / 128) / 256, tip = sm(0.955, 0.972, v), ring = sm(0.55, 0.95, sin(v * 70)) * sm(0.02, 0.1, v) * (1 - tip) * 0.35; return [mix(mix(mix('#a3b6d4', '#afc0dc', n3(x * 9, y * 9, z * 9)), '#8094b3', ring), '#e8a59f', tip), (1 - tip) * 0.9]; } }; });
  }

  /* ---------- ผ้าพันคอผืนสามเหลี่ยม หมวกเชฟ ---------- */
  const calm = c => '#' + mix(c, C(c)[2] > C(c)[0] ? '#24606e' : '#54363c', C(c)[2] > C(c)[0] ? 0.52 : 0.34).map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); // สีผ้าหม่นลงให้เหมือนผ้าฝ้าย
  function scarf(b, who, color, lift = 0) {
    color = calm(color); const f = torsoF(who), dark = '#' + mix(color, '#2a1a20', 0.34).map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
    b.as('cloth').skin(96, 26, (u, v) => {
      const a = (u - 0.5) * 2 * PI, k = max(0, cos(a * 0.5)) ** 3.2, top = 0.985 - 0.055 * k, bot = 0.865 - 0.26 * max(0, 1 - abs(a) / 1.45), y = top + (bot - top) * v, d = [sin(a), 0, cos(a)], w = 1 - v, r = cast((x, Y, z) => f(x, Y, z), [0, y, 0], d), neck = 0.345 - 0.012 * w;
      const fold = 0.017 * sin(v * 9.5 + abs(a) * 3.2 + 0.4) * sm(1.0, 0.5, v) * sm(0, 0.12, v) + 0.005 * sin(abs(a) * 7 + v * 4) * v, q = sm(0.72, 0.9, y), R = lift + (r + 0.05) * (1 - q) + max(r + 0.05, neck) * q + fold + 0.012 * sm(0.12, 0, v); return [d[0] * R, y - 0.01 * gau(v, 0.08), d[2] * R, mix2(color, dark, sm(0.003, -0.016, fold) * 0.75)];
    }, { th: 0.016, c: [0, 0.8, 0] });
    b.add(geoStrip(melt([E(0.0, 0.86, -0.4 - lift, 0.06, 0.05, 0.045)], 0.02), [0, 0.86, -0.4 - lift]), color); for (const s of [-1, 1]) b.skin(8, 10, (u, v) => { const x = (u - 0.5) * (0.05 + v * 0.07); return [s * (0.02 + v * 0.09) + x, 0.85 - v * 0.15, -0.42 - lift - 0.03 * sin(v * 3) - 0.01 * cos(x * 60), color]; }, { th: 0.012 }); // ปมด้านหลัง
  }
  const geoStrip = (f, o, pole = [0, 0, 1], nu = 28, nv = 18, g = 1) => { const q = geoOf(hull(f, o, pole, nu, nv, down, g)); q.deleteAttribute('uv'); q.deleteAttribute('aFur'); return q; };
  CP.ownHat = (idx, color) => {
    const who = CP.ANIMALS[idx].id, L = ANIMAL[who], b = new CP.Builder();
    if (L.own === 'orange') { // ผ้าพับกับส้มแมนดาริน
      b.as('cloth'); for (const [y, k, a] of [[0.452, 1, 0], [0.478, 0.96, 0.04]]) { const g = new T.BoxGeometry(0.46 * k, 0.024, 0.36 * k, 24, 2, 18), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, P.getY(i) * (1 - 0.5 * sm(0.2, 0.23, max(abs(x), abs(z) * 1.28) / k)) - 0.8 * x * x - 0.5 * z * z + 0.004 * sin(x * 26 + z * 9)); } g.computeVertexNormals(); b.add(g, calm(color), { p: [0, y, 0.02], r: [0, a, 0] }); }
      const o = [0, 0.585, 0.02]; b.as('juicy').skin(56, 36, (u, v) => { const a = u * 2 * PI, h = v * PI, p = 1 - 0.1 * gau(h, 0.3) - 0.05 * gau(PI - h, 0.3) + 0.004 * sin(a * 9) * gau(h, 0.6), k = p + 0.006 * (n3(cos(a) * sin(h) * 22, cos(h) * 22, sin(a) * sin(h) * 22) - 0.5); return [o[0] + cos(a) * sin(h) * 0.138 * k, o[1] + cos(h) * 0.112 * k, o[2] + sin(a) * sin(h) * 0.138 * k, n3(a * 14, h * 22, 3) > 0.72 ? '#f08a20' : '#fb9d2c']; }, { c: o });
      b.as('leaf').add(tubeGeo([[0, 0.685, 0.02], [-0.01, 0.715, 0.02], [-0.018, 0.74, 0.02]], t => 0.011 - 0.003 * t, 8, 8), '#4d7a2c'); b.skin(10, 18, (u, v) => { const w = 0.036 * sin(PI * v ** 0.8) * (u * 2 - 1); return [-0.005 + v * 0.15, 0.71 + 0.045 * sin(v * 2.2) + abs(w) * 0.35, 0.02 + w - v * 0.02, abs(u - 0.5) < 0.08 ? '#a5d86a' : '#5aad34']; }, { th: 0.005 }); return b;
    }
    const [X, Y, Z] = L.hat || [0, 0.37, -0.03], lob = Array.from({ length: 6 }, (_, i) => { const a = i * PI / 3 + PI / 2; return E(X + cos(a) * 0.165, Y + 0.275, Z + sin(a) * 0.165, 0.115, 0.115, 0.115); });
    b.as('cloth').cyl(calm(color), X, Y + 0.035, Z, 0.186, 0.182, 0.075, [0, 0, 0], 40); b.add(new T.LatheGeometry([[0.181, 0.07], [0.186, 0.075], [0.188, 0.13], [0.194, 0.2], [0.17, 0.25]].map(p => new T.Vector2(...p)), 48), '#fffefb', { p: [X, Y, Z] });
    b.add(geoStrip(melt([...lob, E(X, Y + 0.315, Z, 0.17, 0.115, 0.17)], 0.018), [X, Y + 0.27, Z], [0, 1, 0], 72, 44), '#fffefb'); if (who === 'rabbit') return new CP.Builder().merge(b, 0, Y * 0.32 + 0.035, 0, 0.68); return new CP.Builder().merge(b, X * 0.07, Y * 0.07, Z * 0.07, 0.93); // หมวกกระต่ายเล็กลงให้พอดีระหว่างหู
  };

  /* ---------- ตาลูกปัด ---------- */
  function bead(who, s) {
    const [x, y, w, h] = CP.FACE_AT[who].eye, b = new CP.Builder().as('gloss'), iris = ANIMAL[who].iris || '#8a4a24', g = new T.Group(); b.add(new T.SphereGeometry(1, 28, 20), (X, Y) => '#' + mix('#0c0706', iris, sm(0.25, -1, Y / h - abs(X / w) * 0.35) * 0.9).map(v => Math.round(v).toString(16).padStart(2, '0')).join(''), { s: [w, h, 0.034] });
    const m = CP.solidMesh(b); m.material = EYE; m.castShadow = false; g.add(m); const l = new T.Mesh(new T.SphereGeometry(1, 12, 8), SPARK); l.scale.set(w * 0.2, w * 0.22, 0.008); l.position.set(-w * 0.12, h * 0.5, 0.0285); g.add(l);
    const z = at(who, x, y), n = norm(headF(who), x, y, z); g.position.set(s * (x + n[0] * 0.008), y, z + 0.006); g.rotation.set(-Math.asin(n[1]) * 0.75, s * Math.atan2(n[0], n[2]) * 0.8, 0, 'YXZ'); return g;
  }
  const SPARK = new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  const TOOTH = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: '#fff4ea', emissiveIntensity: 0.3 });
  const LINEN = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, envMapIntensity: 0.75, emissive: '#fff', emissiveIntensity: 0.1 }), EYE = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.35 });
  const cloth = b => { const m = CP.solidMesh(b); m.material = CP.fabric; return m; };
  // ผ้าคลุมปลิว: ดันผ้าออกจากตัวอย่างเดียว คลื่นไล่จากคอลงชายผ้า จึงไม่มีทางทะลุหลังกับหาง  wind.x = เวลา, wind.y = แรงลม 0-1.6
  function capeMat() {
    const m = CP.fabric.clone(), old = CP.fabric.onBeforeCompile, w = m.userData.wind = { value: new T.Vector2() }; m.customProgramCacheKey = () => 'cape';
    m.onBeforeCompile = (s, r) => { old.call(m, s, r); s.uniforms.uWind = w; s.vertexShader = 'uniform vec2 uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float q = clamp((.86 - position.y) / .72, 0., 1.) * smoothstep(.15, -.2, position.z), a = atan(position.x, -position.z), f = q * q * (.35 + .65 * q), t = uWind.x;
        float v = .5 + .5 * sin(q * 6.5 - t * 1.9 + a * 1.3), v2 = .5 + .5 * sin(q * 11. - t * 3.1 - a * 3.5);
        vec2 o = normalize(position.xz + vec2(0., -.001)); float d = f * (.02 + uWind.y * .3 * cos(a * .8) + (.045 + .13 * uWind.y) * v + (.015 + .05 * uWind.y) * v2);
        transformed.xz += o * d; transformed.y += f * uWind.y * .16 + f * .02 * v2; transformed.x += f * (.02 + .06 * uWind.y) * sin(t * 1.3 + q * 4.); }`); };
    return m;
  }
  CP.makeAnimal = function (idx, team, wear) {
    const who = CP.ANIMALS[idx].id, L = ANIMAL[who], tc = CP.TEAMS[team], D = CP.dress(who, wear, tc.color), root = new T.Group(), body = new T.Group(), head = new T.Group(), inner = new T.Group();
    const fb = new CP.Builder().as('wet'); fb.who = who; fb.w = new CP.Builder(); L.face(fb); const fm = fb.p.length ? CP.solidMesh(fb) : new T.Group(); if (fb.p.length) { fm.material = CP.edible; fm.castShadow = false; }
    const hat = D.own ? CP.ownHat(idx, tc.color) : D.hat, face = CP.makeFace(who), eyes = [-1, 1].map(s => bead(who, s)), set = face.userData.set; let jaw = null, trunk = null;
    const sign = CP.makeSign(who, head); head.add(sign); face.userData.set = n => { set(n); sign.userData.set(n); const o = (CP.FACE_PNG[who] || {})[n] ? 0 : n in CP.EYE_OPEN ? CP.EYE_OPEN[n] : [1, 1, 1]; eyes.forEach((e, i) => { const k = o && o[i]; e.visible = !!k; if (k) e.scale.set(o[2], o[2] * k, 1); }); const J = CP.JAW[n] || 0; if (jaw) jaw.rotation.x = J * 0.62; if (trunk) trunk.rotation.x = -J * 1.05; };
    if (fb.j) { jaw = new T.Group(); const m = CP.solidMesh(fb.j), P = [0, -0.15, 0.27]; m.material = CP.edible; m.castShadow = false; m.position.set(-P[0], -P[1], -P[2]); jaw.position.set(...P); jaw.add(m); head.add(jaw); }
    if (fb.w.p.length) { const m = CP.solidMesh(fb.w); m.material = TOOTH; m.castShadow = false; head.add(m); }
    head.add(headPart(who), fm, face, ...eyes); if (L.ears) head.add(earPart(who)); if (L.trunk) { trunk = new T.Group(); const m = trunkPart(); trunk.position.set(0, 0, 0.36); m.position.z -= 0.36; trunk.add(m); if (fb.k) { const n = CP.solidMesh(fb.k); n.material = CP.edible; n.castShadow = false; n.position.z = -0.36; trunk.add(n); } head.add(trunk); } if (hat && hat.p.length) { const m = cloth(hat); if (D.own && !L.own) m.material = LINEN; head.add(m); } if (D.face) head.add(cloth(D.face)); head.position.y = HEAD;
    const tb = new CP.Builder(); if (!D.bare) scarf(tb, who, tc.color, D.lift); body.add(bodyPart(who, !!D.body), head); if (tb.p.length) body.add(cloth(tb));
    if (D.body) body.add(cloth(D.body));
    if (L.tail) { const [, r, c, tip = 0.05] = L.tail(), low = !!D.back && !!L.tailLow, pts = tailPts(L, low); body.add(part(who + ':tail' + low, L.fur * 0.8, () => { let k = 0; return { m: [pipe(pts, t => (r + (tip - r) * t * (tip < 0.05 ? 1 : 0.3)) * sqrt(max(0, 1 - max(0, (t - 0.86) / 0.14) ** 2)), 22, 36)], w: 32, h: 128, hide: L.hide, paint: () => [c(Math.floor(k++ / 32) / 128), 1] }; })); }
    let back = D.back && cloth(D.back); if (back && D.sway === 'cape') { back.position.y = -0.88; const g = new T.Group(); g.position.y = 0.88; g.add(back); back.traverse(o => { if (o.material === CP.fabric) o.material = root.wind = capeMat(); }); back = g; } if (back) body.add(back); // ผ้าคลุมแกว่งจากคอ
    const arms = [], legs = [];
    for (const s of [-1, 1]) {
      const a = new T.Group(), am = new T.Group(); am.add(armPart(who, D.sleeve)); am.scale.x = s; if (D.arm) am.add(cloth(D.arm)); const ab = new CP.Builder(); if (L.arm.claw) { claws(ab, L.hide ? [[-0.055, -0.462, 0.105], [0.015, -0.475, 0.115], [0.08, -0.455, 0.09]] : [[-0.05, -0.465, 0.13], [0.015, -0.472, 0.135], [0.08, -0.46, 0.12]], L.arm.claw, L.hide ? 0.017 : 0.025); const c = CP.solidMesh(ab); c.castShadow = false; am.add(c); }
      a.add(am); a.position.set(s * 0.33, 0.8, 0.0); a.rotation.set(-0.08, 0, s * CP.ARM); body.add(a); arms.push(a);
      const l = new T.Group(), lp = legPart(who, D.leg ? D.cuff : 0); if (lp) l.add(lp); const lb = new CP.Builder(); if (L.leg.bird) webbed(lb); if (L.leg.claw || L.leg.toes) claws(lb, [[-0.082, -0.212, 0.2], [0, -0.212, 0.235], [0.082, -0.212, 0.2]], L.leg.claw || '#4a3128', L.leg.toes ? 0.03 : L.hide ? 0.022 : 0.03);
      if (lb.p.length) { const c = CP.solidMesh(lb); l.add(c); } if (D.leg) l.add(cloth(D.leg)); l.position.set(s * (L.leg.bird ? 0.2 : 0.215), 0.245, 0); l.rotation.y = s * 0.14; root.add(l); legs.push(l);
    }
    const st = CP.dizzyStars(); inner.add(body, ...legs); root.add(inner, st);
    root.userData = { inner, body, head, face, arms, legs, stars: st, back, sway: D.sway, wind: root.wind && root.wind.userData.wind }; return root;
  };
  // เตรียมรูปร่างกับลายขนล่วงหน้าทีละชิ้น จะได้ไม่สะดุดตอนตัวละครโผล่ครั้งแรก
  CP.animalParts = idx => { const who = CP.ANIMALS[idx].id; return [() => headPart(who), () => ANIMAL[who].ears && earPart(who), () => bodyPart(who, false), () => armPart(who), () => legPart(who), () => CP.makeAnimal(idx, 0, CP.PLAIN)]; };
  CP.ARM = 0.3; // มุมแขนตอนยืนเฉย
  function webbed(b) { // เท้าเป็ด: แข้งเป็นปล้อง นิ้วหน้าสามนิ้วมีข้อกับเล็บ พังผืดบางเว้าระหว่างนิ้ว นิ้วหลังจิ๋วหนึ่งนิ้ว
    const TOE = [[-0.62, 0.3], [0, 0.345], [0.62, 0.3]], G = (v, w) => Math.exp(-((v / w) ** 2)), S = (a, c, t) => { t = max(0, min(1, (t - a) / (c - a))); return t * t * (3 - 2 * t); }, near = a => { let d = 9; for (const [t] of TOE) d = min(d, abs(a - t)); return d; };
    const edge = a => { let r = 0.225; for (const [t, l] of TOE) r = max(r, 0.225 + (l - 0.225) * G(a - t, 0.17)); const k = S(1.2, 0.78, abs(a)); return 0.075 + (r - 0.075) * k + 0.018 * G(PI - abs(a), 0.35); };
    b.as('juicy').skin(120, 30, (u, v) => { const a = (u * 2 - 1) * PI, r = edge(a) * sin(v * PI / 2) + 0.0002, d = near(a) * r, front = S(1.1, 0.8, abs(a)), bone = G(d, 0.027) * front * S(0.03, 0.1, r), joint = 1 + 0.16 * Math.cos(r * 58), boss = 0.075 * G(r, 0.068), rim = Math.sqrt(max(0, 1 - v ** 8)), h = (0.014 + 0.036 * bone * joint * (1 - 0.35 * v) + boss) * rim; return [sin(a) * r, -0.242 + h, cos(a) * r - 0.02, mix2(mix2('#ffb63c', '#e87f12', bone * 0.55), '#f7921c', (1 - front) * 0.6)]; }, { c: [0, -0.3, 0.05] });
    b.skin(20, 26, (u, v) => { const a = u * 2 * PI, y = 0.03 - 0.25 * v, r = 0.05 + 0.006 * Math.cos(v * 34) + 0.02 * S(0.75, 1, v); return [sin(a) * r, y, cos(a) * r - 0.02, mix2('#ffa62c', '#e27c12', 0.5 - 0.5 * Math.cos(v * 34))]; }, { c: [0, -0.1, -0.02] }); // ปล้องแข้ง
    b.as('gloss'); for (const [t, l] of TOE) b.ball('#8a4a14', sin(t) * (l - 0.012), -0.226, cos(t) * (l - 0.012) - 0.02, 0.014, 0.013, 0.02); b.ball('#8a4a14', 0, -0.226, -0.108, 0.01, 0.01, 0.014);
  }
  const mix2 = (a, b, t) => '#' + mix(a, b, t).map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
}
