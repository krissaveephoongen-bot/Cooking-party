// เกาะรอบเรือยอชต์: เขาหินปูน เกาะป่า และหาดทราย ปั้นจากสนามความสูงชุดเดียวกับที่น้ำใช้คิดน้ำตื้นกับฟองซัดฝั่ง (0 = ระดับน้ำ)
globalThis.CP = globalThis.CP || {};
{
  const T = THREE, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
  const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
  const fbm = (x, y, n = 5) => { let r = 0, a = 0.5; for (let i = 0; i < n; i++) { r += a * vn(x, y); [x, y] = [1.6 * x - 1.2 * y + 3.1, 1.2 * x + 1.6 * y - 1.7]; a *= 0.5; } return r; };
  // hill = เกาะป่ามีหาด, karst = แท่งหินปูนชัน, cay = เนินทรายเตี้ย
  const LAND = CP.ISLANDS = [
    { x: -33, z: -36, r: 17, h: 9.5, k: 'hill' }, { x: 60, z: -44, r: 19, h: 13, k: 'hill' }, { x: -9, z: -62, r: 7.5, h: 19, k: 'karst' }, { x: 27, z: -62, r: 6, h: 14, k: 'karst' }, { x: -19, z: -52, r: 4, h: 10, k: 'karst' }, { x: 40, z: -57, r: 3.6, h: 9, k: 'karst' },
    { x: -27, z: 15, r: 7.5, h: 1.5, k: 'cay' }, { x: 58, z: 15, r: 9, h: 2.1, k: 'cay' }, { x: -47, z: -4, r: 6, h: 15, k: 'karst' }, { x: 66, z: -8, r: 5, h: 11, k: 'karst' },
  ];
  const DEEP = -6;
  function rise(L, x, z) {
    const D = Math.hypot(x - L.x, z - L.z) / L.r; if (D > 1.75) return DEEP;
    const e = D + (fbm(x * 0.13 + 9, z * 0.13 + L.x, 3) - 0.47) * 0.75; if (e > 1) return Math.max(DEEP, -(e - 1) * (L.k === 'karst' ? 16 : 7));
    if (L.k === 'karst') { const top = 0.38 + 1.15 * fbm(x * 0.42 + 4, z * 0.42, 4), wall = 0.72 * ss(1, 0.66, e) + 0.28 * ss(0.8, 0.05, e); return L.h * wall * top + (fbm(x * 1.1, z * 1.1, 3) - 0.45) * 1.5 * wall; }
    const beach = Math.min(1, (1 - e) / 0.24) * 0.62; if (L.k === 'cay') return beach + L.h * ss(0.8, 0.1, e) * (0.6 + 0.6 * fbm(x * 0.3, z * 0.3, 3));
    const rid = 1 - Math.abs(fbm(x * 0.14 + 30, z * 0.14, 5) * 2 - 1), k = ss(0.8, 0, e); return beach + L.h * k * (0.28 + 0.85 * rid * rid) + k * (fbm(x * 0.7, z * 0.7, 4) - 0.45) * 1.6;
  }
  const height = CP.landHeight = (x, z) => { let h = DEEP; for (const L of LAND) h = Math.max(h, rise(L, x, z)); return h; };

  const C = h => new T.Color(h), SAND = C('#ecd6a4'), WET = C('#b99a68'), ROCK = C('#a39a8a'), ROCK2 = C('#5f5a52'), RUST = C('#b98a5e'), GRASS = C('#5d8a3a'), MOSS = C('#35602c');
  function terrain(L, seen) {
    const n = L.k === 'karst' ? 130 : 200, R = L.r * 1.5, P = new Float32Array((n + 1) ** 2 * 3), col = new Float32Array(P.length), I = [], at = (i, j) => j * (n + 1) + i;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = L.x + (i / n * 2 - 1) * R, z = L.z + (j / n * 2 - 1) * R; P.set([x, rise(L, x, z), z], at(i, j) * 3); }
    const y = k => P[k * 3 + 1]; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); if (Math.max(y(a), y(b), y(c), y(d)) > -2 && seen(P[a * 3], P[a * 3 + 2])) I.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal, c = new T.Color(), q = new T.Color();
    for (let k = 0; k < P.length / 3; k++) {
      const x = P[k * 3], h = y(k), z = P[k * 3 + 2], ny = N.getY(k), f = fbm(x * 1.7, z * 1.7, 4), big = fbm(x * 0.25, z * 0.25, 3);
      c.copy(GRASS).lerp(MOSS, ss(0.3, 0.6, big)).multiplyScalar(0.55 + 0.7 * f);
      const streak = fbm((x + z) * 2.2, h * 0.22, 4), band = fbm(h * 1.3, (x - z) * 0.12, 3); q.copy(ROCK).lerp(ROCK2, ss(0.42, 0.68, streak)).lerp(RUST, ss(0.5, 0.75, band) * 0.55).multiplyScalar(0.72 + 0.6 * f); // หน้าผา: คราบน้ำไหลเป็นทางตั้งกับชั้นหิน
      c.lerp(q, L.k === 'karst' ? ss(0.86, 0.66, ny) : ss(0.72, 0.5, ny)); if (L.k === 'karst') c.lerp(C('#4b4a43'), ss(1.1, 0.2, h) * 0.75); // รอยน้ำกัดเซาะโคนเขา
      else c.lerp(q.copy(SAND).multiplyScalar(0.9 + 0.2 * f), ss(0.95, 0.6, h + (big - 0.45) * 0.8)).lerp(WET, ss(0.2, 0.05, h));
      c.toArray(col, k * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3)); return g;
  }
  const merge = parts => { // รวมชิ้นย่อย [geometry, สีบน, สีล่าง]
    const p = [], n = [], c = [], u = new T.Color(); for (let [g, a, b] of parts) { if (g.index) g = g.toNonIndexed(); g.computeBoundingBox(); const { min, max } = g.boundingBox, P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); u.set(b).lerp(C(a), clamp((P.getY(i) - min.y) / (max.y - min.y + 1e-6))); c.push(u.r, u.g, u.b); } }
    const g = new T.BufferGeometry(); for (const [k, v] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(k, new T.Float32BufferAttribute(v, 3)); return g;
  };
  function crown(seed, fine, tiny, far) { // พุ่มไม้ใหญ่ ก้อนใบซ้อนกันผิวขรุขระ  far = พุ่มไกล: ทรงหยาบสุด (80 สามเหลี่ยม)
    const parts = []; for (let i = 0; i < 4; i++) {
      const g = new T.IcosahedronGeometry(1, far ? 0 : tiny ? (i ? 0 : 1) : fine ? 2 : 1), P = g.attributes.position, a = i * 2.4 + seed, r = i ? 0.5 : 0, s = i ? 0.6 + hash(i, seed) * 0.2 : 0.78, v = new T.Vector3(); // ผิวแต่ละจุดขยับตามตำแหน่ง ขอบจึงไม่แยก
      for (let k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k); const d = 0.74 + 0.42 * fbm(v.x * 3.2 + seed + i * 5, v.y * 3.2 + v.z * 2.7, 3) + 0.16 * vn(v.x * 11 + 40, v.z * 11 + v.y * 9 + 40); v.multiplyScalar(d * s); P.setXYZ(k, v.x + Math.cos(a) * r, v.y * 0.8 + 0.55 + (i ? hash(seed, i) * 0.35 - 0.1 : 0.2), v.z + Math.sin(a) * r); }
      g.computeVertexNormals(); const N = g.attributes.normal; for (let k = 0; k < P.count; k++) { v.set(P.getX(k), P.getY(k) - 0.35, P.getZ(k)).normalize(); v.x = mix(v.x, N.getX(k), 0.55); v.y = mix(v.y, N.getY(k), 0.55); v.z = mix(v.z, N.getZ(k), 0.55); v.normalize(); N.setXYZ(k, v.x, v.y, v.z); }
      parts.push([g, '#7fae48', '#1d3a1b']);
    } return merge(parts);
  }
  function palm(fine, step = 1, far) { // step = ข้ามใบย่อยแล้วขยายใบที่เหลือ ใช้กับต้นที่อยู่ไกล  far = ต้นไกล: ลำต้นหยาบ (เกือบ 300 สามเหลี่ยม) // มะพร้าวลำต้นโค้ง ทางใบมีใบย่อยทีละใบ
    const curve = new T.CatmullRomCurve3([[0, -0.3, 0], [0.18, 0.8, 0], [0.5, 1.9, 0.05], [0.95, 2.9, 0.1]].map(v => new T.Vector3(...v))), top = new T.Vector3(0.95, 2.9, 0.1), parts = [[new T.TubeGeometry(curve, far ? 5 : fine ? 16 : 7, 0.06, far ? 3 : fine ? 8 : 5), '#a08864', '#6d573d']], up = new T.Vector3(0, 1, 0);
    if (fine) for (let i = 0; i < 9; i++) { const q = curve.getPoint(0.1 + i * 0.1), r = new T.TorusGeometry(0.06, 0.012, 4, 8); r.rotateX(Math.PI / 2); r.translate(q.x, q.y, q.z); parts.push([r, '#6a5439', '#6a5439']); }
    const pos = [], tip = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), side = new T.Vector3(); for (let i = 0; i < 17; i++) {
      const an = i * 2.4, lift = 0.75 - (i % 4) * 0.33, len = 1.35 + (i % 3) * 0.16, d = new T.Vector3(Math.cos(an), 0, Math.sin(an)), at = k => new T.Vector3(top.x + d.x * len * k, top.y + lift * k - 1.25 * k * k * (0.8 + (i % 4) * 0.12), top.z + d.z * len * k); side.crossVectors(d, up);
      for (let j = 1; j < 26; j += step) { const k = j / 26, l = 0.42 * Math.sin(Math.PI * Math.min(1, k * 0.86 + 0.12)); a.copy(at(k - 0.018 * step)); b.copy(at(k + 0.018 * step)); for (const s of [-1, 1]) { tip.copy(at(k)).addScaledVector(side, s * l).addScaledVector(d, l * 0.42); tip.y -= l * 0.42; pos.push(...a.toArray(), ...b.toArray(), ...tip.toArray()); } }
    }
    const f = new T.BufferGeometry(); f.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); f.setAttribute('normal', new T.Float32BufferAttribute(pos.map((v, i) => i % 3 === 1 ? 1 : (v - [0.95, 0, 0.1][i % 3]) * 0.25), 3)); parts.push([f, '#8fc04a', '#3c7030']);
    for (let i = 0; i < 5; i++) { const g = new T.SphereGeometry(0.1, far ? 4 : fine ? 8 : 5, far ? 3 : fine ? 6 : 4); g.translate(top.x + Math.cos(i * 1.26) * 0.13, top.y - 0.12, top.z + Math.sin(i * 1.26) * 0.13); parts.push([g, '#8fa24a', '#5b4a2a']); } return merge(parts);
  }
  function boulder(fine, far) { const g = new T.IcosahedronGeometry(1, far ? 1 : fine ? 5 : 2), P = g.attributes.position; for (let k = 0; k < P.count; k++) { const x = P.getX(k), y = P.getY(k), z = P.getZ(k), d = 0.65 + 0.6 * fbm(x * 1.6 + 8, z * 1.6 + y * 1.9 + 8, 4); P.setXYZ(k, x * d, y * d * 0.7, z * d); } g.computeVertexNormals(); return merge([[g, '#b1a794', '#4c4840']]); }

  // เติมรายละเอียดระดับพิกเซล: ใบไม้เป็นช่อขอบขาดแหว่ง หินและทรายมีผิวขรุขระ
  function detailed(o, k, leafy) {
    const m = new T.MeshStandardMaterial(o); m.customProgramCacheKey = () => 'isle' + k; m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=position;\n#ifdef USE_INSTANCING\nvD=(instanceMatrix*vec4(position,1.)).xyz;\n#endif');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vD;float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
        float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
        float dt(vec3 p){return n3(p)*.55+n3(p*2.3+5.)*.3+n3(p*5.1+9.)*.15;}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        float dn=dt(vD*${k}); diffuseColor.rgb*=${leafy ? 'mix(.30,1.65,smoothstep(.28,.72,dn))' : 'mix(.72,1.28,dn)'};${leafy ? 'diffuseColor.rgb+=vec3(.05,.06,.0)*smoothstep(.6,.8,dn);' : ''}`)
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        ${CP.LITE ? `{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dd=dot(sx,r1),h=dn*${leafy ? '.85' : '.40'}/${k};normal=normalize(max(abs(dd),1e-9)*normal-sign(dd)*(dFdx(h)*r1+dFdy(h)*r2));` : `{vec3 P=vD*${k};float e=.18;vec3 gr=vec3(dt(P+vec3(e,0,0))-dn,dt(P+vec3(0,e,0))-dn,dt(P+vec3(0,0,e))-dn)/e; normal=normalize(normal-(viewMatrix*vec4(gr,0.)).xyz*${leafy ? '.85' : '.40'});`}
        ${leafy ? 'float edge=1.-abs(dot(normalize(vNormal),normalize(vViewPosition))); if(dn<edge*edge*.62) discard;' : ''}}`);
    }; return m;
  }
  CP.isle = { fbm, crown, palm, boulder, detailed };
  // จุดที่กล้องไปถึงได้จริง: หน้าแรก กล้องบินจอนอนและจอตั้ง มุมเล่นตอนเรือตรงและเอียง [x, y เหนือน้ำ, z]
  const EYES = [[8, 4, 28], [8, 9, 42]];
  for (let i = 0; i <= 5; i++) { const f = i / 5; for (const [a, R, y] of [[0.45 + f * 2.1, 31, 10], [0.2 + f * 0.45, 54, 30]]) EYES.push([8 + Math.sin(a) * R, y + (1 - f) * 7, -5 + Math.cos(a) * R]); }
  for (const r of [-0.28, 0, 0.28]) for (const d of [16, 30]) { const x = 0.2 * d, y = 0.72 * d + 1; EYES.push([8 + x * Math.cos(r) - y * Math.sin(r), y * Math.cos(r) + x * Math.sin(r), 5 + 0.65 * d]); }
  function sight(L, at) { // ช่องไหนของเกาะที่ไม่มีมุมกล้องใดเห็น (หลังเขา) ไม่ต้องปั้นและไม่ต้องปลูกต้นไม้
    const n = 40, R = L.r * 1.5, c = 2 * R / n, raw = new Uint8Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = L.x - R + (i + 0.5) * c, z = L.z - R + (j + 0.5) * c, y = Math.max(at(x, z), at(x - c / 2, z - c / 2), at(x + c / 2, z - c / 2), at(x - c / 2, z + c / 2), at(x + c / 2, z + c / 2)) + 1; if (y < -2) continue;
      raw[j * n + i] = EYES.some(e => { const D = Math.hypot(e[0] - x, e[2] - z), ux = (e[0] - x) / D, uz = (e[2] - z) / D, uy = (e[1] - y) / D; for (let s = c; s < Math.min(D, 45) && y + uy * s < 24; s += 0.6) if (at(x + ux * s, z + uz * s) > y + uy * s) return false; return true; }) ? 1 : 0;
    }
    return (x, z) => { const i = Math.floor((x - L.x + R) / c), j = Math.floor((z - L.z + R) / c); for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) if (a >= 0 && b >= 0 && a < n && b < n && raw[b * n + a]) return true; return false; };
  }
  let kept = null; // ปั้นครั้งเดียว ใช้ซ้ำทุกครั้งที่กลับมาฉากเรือ
  CP.islands = function () {
    if (kept) return kept; const o = new T.Group(), solid = detailed({ vertexColors: true, roughness: 0.95 }, '2.6', false), bush = detailed({ vertexColors: true, roughness: 0.85 }, '6.5', true), leaf = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: T.DoubleSide });
    // แผนที่ความสูงให้น้ำ: คลื่นเบาลงใกล้ฝั่ง น้ำตื้นใส ฟองซัดหาด
    const n = 512, size = 170, cx = 10, cz = -22, H = new Float32Array(n * n), d = new Uint16Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) d[j * n + i] = T.DataUtils.toHalfFloat(H[j * n + i] = height(cx + (i / (n - 1) - 0.5) * size, cz + (j / (n - 1) - 0.5) * size));
    const map = new T.DataTexture(d, n, n, T.RedFormat, T.HalfFloatType); map.minFilter = map.magFilter = T.LinearFilter; map.needsUpdate = true;
    const at = (x, z) => { const i = Math.round(((x - cx) / size + 0.5) * (n - 1)), j = Math.round(((z - cz) / size + 0.5) * (n - 1)); return i < 0 || j < 0 || i >= n || j >= n ? DEEP : H[j * n + i]; };
    // แต่ละเกาะแยกชิ้นกัน เกาะที่อยู่นอกจอจึงไม่ถูกวาด เกาะไกลใช้โมเดลเบา
    let seed = 1; const rnd = () => hash(seed++, 77), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), tone = new T.Color();
    // สามระดับ เลือกทีละต้นจากขนาดที่เห็นบนจอจริง (พิกเซลแนวตั้งบนจอสูง 1200) ต้นที่เห็นเล็กจึงไม่เปลืองสามเหลี่ยม
    // ระดับไกลสุด (ต้นเล็กไม่ถึง 80 พิกเซล) ใช้ทรงหยาบสุด: พุ่ม 80 สามเหลี่ยม หิน 80 ลำมะพร้าว 5 ท่อน
    const kit = (fine, far) => [['palm', far ? palm(false, 4, true) : palm(fine, fine ? 1 : 2), leaf], ['rock', boulder(fine, far), solid], ['c0', crown(1, fine, far, far), bush], ['c1', crown(4, fine, far, far), bush], ['c2', crown(9, fine, far, far), bush]], KIT = [kit(true), kit(false), kit(false, true)];
    const tier = (k, [x, y, z, s]) => { const px = 1850 * s / Math.min(...EYES.map(e => Math.hypot(e[0] - x, e[1] - y, e[2] - z))); return k === 'palm' ? (px > 70 ? 0 : px > 30 ? 1 : 2) : px > 80 ? 0 : px > 38 ? 1 : 2; };
    for (const L of LAND) {
      const seen = sight(L, at), put = {}, add = (k, x, z, v) => { if (seen(x, z)) { const q = k + (L.k === 'hill' ? (x > L.x ? 'e' : 'w') + (z > L.z ? 's' : 'n') : ''); const t = q + '|' + tier(k, v); (put[t] = put[t] || []).push(v); } };
      for (const g of CP.split(terrain(L, seen), L.k === 'hill' ? 3 : 1)) o.add(new T.Mesh(g, solid)); const tries = Math.round(L.r * L.r * (L.k === 'hill' ? 17 : L.k === 'karst' ? 34 : 5));
      for (let i = 0; i < tries; i++) {
        const a = rnd() * 6.283, r = Math.sqrt(rnd()) * L.r * 1.25, x = L.x + Math.cos(a) * r, z = L.z + Math.sin(a) * r, h = rise(L, x, z), sl = Math.hypot(rise(L, x + 0.25, z) - h, rise(L, x, z + 0.25) - h) * 4, k = rnd();
        if (L.k !== 'karst' && h > 0.45 && h < 1.5 && sl < 0.9 && k < (L.k === 'cay' ? 0.22 : 0.17)) add('palm', x, z, [x, h, z, 0.62 + rnd() * 0.4, rnd() * 6.28]);
        else if (h > (L.k === 'cay' ? 1.5 : 1.15) && sl < (L.k === 'karst' ? 2.6 : 1.9)) add('c' + i % 3, x, z, [x, h - 0.2, z, (L.k === 'karst' ? 0.24 : 0.42) + rnd() ** 2 * 0.6, k * 6.28]);
        else if (h > -0.35 && h < 0.5 && k < (L.k === 'karst' ? 0.35 : 0.05)) add('rock', x, z, [x, h - 0.05, z, 0.22 + rnd() ** 3 * 0.95, k * 60]);
      }
      for (const [q, P] of Object.entries(put)) {
        const [, geo, mat] = KIT[+q.split('|')[1]].find(k => q.startsWith(k[0])), m = new T.InstancedMesh(geo, mat, P.length);
        P.forEach(([x, y, z, s, a], i) => { M.compose(new T.Vector3(x, y, z), Q.setFromEuler(E.set((hash(i, 3) - 0.5) * 0.2, a, (hash(i, 5) - 0.5) * 0.2)), new T.Vector3(s, s * (0.85 + hash(i, 7) * 0.4), s)); m.setMatrixAt(i, M); const v = 0.75 + hash(i, 11) * 0.5; m.setColorAt(i, tone.setRGB(v * (0.85 + hash(i, 13) * 0.4), v, v * 0.9)); }); m.computeBoundingSphere(); o.add(m);
      }
    }
    return kept = { group: o, map, box: [cx, cz, size] };
  };
}
