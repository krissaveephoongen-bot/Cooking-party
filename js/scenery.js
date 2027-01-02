// วิวรอบด่าน: หาดกับเขาหินปูน ตลาดริมคลอง และทุ่งน้ำแข็งกลางภูเขาหิมะ อยู่ครบรอบทิศเพราะผู้เล่นหมุนกล้องได้
globalThis.CP = globalThis.CP || {};
{
  const T = THREE, PI = Math.PI, C = h => new T.Color(h), I = () => CP.isle, clamp = v => Math.max(0, Math.min(1, v)), ss = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
  const rnd = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, CX = 8, CZ = 5;
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), tone = new T.Color(), kept = {};
  function many(geo, mat, list, tint = 0.3, shade = true, farGeo) { // list = [x, y, z, ขนาด, หมุน]
    // แบ่งเป็นกลีบรอบครัว กลีบที่อยู่นอกจอไม่ถูกวาด และของไกลเกินแผนที่เงาไม่ต้องวาดเงา
    // farGeo = ทรงหยาบสำหรับของที่อยู่ไกล (d >= 30) เห็นเล็กบนจอแต่ใช้สามเหลี่ยมน้อยกว่าครึ่ง
    const g = new T.Group(), r = rnd(list.length + 3), box = {}, wide = list.length > 60;
    list.forEach(([x, y, z, s, a, h = 1]) => {
      M.compose(new T.Vector3(x, y, z), Q.setFromEuler(E.set((r() - 0.5) * 0.12, a, (r() - 0.5) * 0.12)), new T.Vector3(s, s * h, s)); const v = 1 - tint / 2 + r() * tint, d = Math.hypot(x - CX, z - CZ), k = farGeo && d >= 30 ? 'F' : (wide ? Math.floor((Math.atan2(z - CZ, x - CX) / PI + 1) * 6) : 0) + (d < 19 ? 'n' : 'f'); // ของไกลทรงหยาบ: ก้อนเดียวไม่แยกกลีบ (ลด draw call)
      (box[k] = box[k] || []).push([M.clone(), new T.Color(v * (0.94 + r() * 0.12), v, v * (0.94 + r() * 0.1))]);
    });
    for (const [k, l] of Object.entries(box)) { const m = new T.InstancedMesh(k.endsWith('F') ? farGeo : geo, mat, l.length); l.forEach(([a, c], i) => { m.setMatrixAt(i, a); m.setColorAt(i, c); }); m.castShadow = shade && k.endsWith('n'); m.receiveShadow = m.castShadow || !CP.LITE; m.computeBoundingSphere(); g.add(m); }
    return g;
  }
  function ring(r0, r1, n, k, height, color) { // ภูมิประเทศเป็นวงรอบครัว
    const P = [], ix = [], col = []; for (let j = 0; j <= k; j++) for (let i = 0; i < n; i++) { const a = i / n * PI * 2, r = r0 + (r1 - r0) * j / k, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r; P.push(x, height(x, z, j / k, a), z); }
    for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; ix.push(a, b, c, b, d, c); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); const N = g.attributes.normal; if (N.getY(n * (k >> 1)) < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.setIndex(ix); g.computeVertexNormals(); }
    for (let i = 0; i < P.length / 3; i++) color(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], g.attributes.normal.getY(i)).toArray(col, i * 3); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return g;
  }
  function islet(R, H, seed) { // เนินทรายเล็กขอบน้ำไม่กลม
    const { fbm } = I(), n = 56, k = 12, P = [0, H, 0], ix = [], col = [], s = C('#ead3a2'), w = C('#b3925f'); for (let j = 1; j <= k; j++) for (let i = 0; i < n; i++) { const a = i / n * PI * 2, u = j / k, e = 0.8 + 0.45 * fbm(Math.cos(a) * 1.4 + seed, Math.sin(a) * 1.4 + 5, 3), r = R * u * e; P.push(Math.cos(a) * r, H * (1 - u * u) - 0.35 * u ** 3 + (fbm(Math.cos(a) * r * 1.3 + seed, Math.sin(a) * r * 1.3, 3) - 0.47) * 0.16, Math.sin(a) * r); }
    for (let i = 0; i < n; i++) ix.push(0, 1 + (i + 1) % n, 1 + i); for (let j = 0; j < k - 1; j++) for (let i = 0; i < n; i++) { const a = 1 + j * n + i, b = 1 + j * n + (i + 1) % n; ix.push(a, b, a + n, b, b + n, a + n); }
    for (let i = 0; i < P.length / 3; i++) tone.copy(w).lerp(s, ss(0.02, 0.2, P[i * 3 + 1])).multiplyScalar(0.92 + 0.16 * fbm(P[i * 3] * 3, P[i * 3 + 2] * 3, 3)).toArray(col, i * 3);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  function pine(fine = true) { // สนหิมะ กิ่งเป็นชั้น มีใบเข็มทีละใบ หิมะเกาะด้านบน
    const p = [], n = [], c = [], r = rnd(19), G = C('#2c5138'), D = C('#183020'), S = C('#f3f7ff'), a = new T.Vector3(), b = new T.Vector3(), t = new T.Vector3(), d = new T.Vector3(), side = new T.Vector3(); const L = fine ? 15 : 9, J = fine ? 9 : 4;
    for (let l = 0; l < L; l++) { const u = l / (L - 1), y = 0.55 + u * 3.1, len = (1 - u) ** 0.8 * 1.15 + 0.12, m = Math.round((13 - u * 6) * (fine ? 1 : 0.75)); for (let i = 0; i < m; i++) { const an = i / m * PI * 2 + l * 0.7 + r() * 0.3, ll = len * (0.82 + r() * 0.3), at = k => new T.Vector3(d.x * ll * k, y - ll * 0.42 * k * (1.15 - k * 0.45), d.z * ll * k); d.set(Math.cos(an), 0, Math.sin(an)); side.set(-d.z, 0, d.x);
      for (let j = 0; j < J; j++) { const k = (j + 0.6) / J, w = (fine ? 0.26 : 0.36) * (1 - k * 0.72) * (0.6 + len * 0.5); a.copy(at(k - 0.63 / J)); b.copy(at(k + 0.8 / J)); for (const s of [-1, 1]) { t.copy(at(Math.min(1.05, k + 0.13))).addScaledVector(side, s * w); t.y -= w * 0.34; const snow = r() < 0.62; for (const [q, e] of [[a, 0.9], [b, 0.9], [t, 0.35]]) { p.push(q.x, q.y + (snow ? 0.012 : 0), q.z); n.push(d.x * 0.45 + side.x * s * 0.25, 0.8, d.z * 0.45 + side.z * s * 0.25); tone.copy(D).lerp(G, 0.3 + k * 0.7).lerp(S, snow ? e : 0.08).toArray(c, c.length); } } } } }
    const g = new T.BufferGeometry(); for (const [k, v] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(k, new T.Float32BufferAttribute(v, 3));
    return g;
  }
  function berg(seed, n = 14) { // ก้อนน้ำแข็ง ยอดหิมะ หน้าตัดสีฟ้า
    const { fbm } = I(), g0 = new T.IcosahedronGeometry(1, n), P = g0.attributes.position, v = new T.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const q = Math.abs(fbm(v.x * 1.5 + seed, v.z * 1.5 + v.y * 1.1, 4) * 2 - 0.95), f = 0.62 + 0.95 * fbm(v.x * 0.9 + seed * 3, v.z * 0.9 - v.y, 2) - q * 0.55; v.multiplyScalar(f); v.y = Math.round(v.y * 5) / 5 * 0.35 + v.y * 0.65; P.setXYZ(i, v.x, v.y, v.z); } g0.computeVertexNormals();
    const N = g0.attributes.normal, col = [], W = C('#f7fbff'), B = C('#7db7dc'), K = C('#3f86b8'); for (let i = 0; i < P.count; i++) tone.copy(B).lerp(K, ss(0.1, -0.35, P.getY(i))).lerp(W, ss(0.15, 0.6, N.getY(i))).lerp(W, 0.25 * fbm(P.getX(i) * 6, P.getY(i) * 9 + P.getZ(i) * 6, 3)).toArray(col, i * 3); g0.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return g0;
  }
  const mats = () => kept.m = kept.m || { land: I().detailed({ vertexColors: true, roughness: 0.95 }, '2.6', false), far: I().detailed({ vertexColors: true, roughness: 0.95 }, '1.1', false), bush: I().detailed({ vertexColors: true, roughness: 0.85 }, '6.5', true), leaf: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: T.DoubleSide }), ice: I().detailed({ vertexColors: true, roughness: 0.3 }, '2.1', false) };
  const LOOK = {
    island(g) {
      const X = mats(), P = [], B = []; [[-3.4, -2.6, 2.7, 1.16], [20, -3, 2.9, 1.3], [4.2, -6, 2.2, 1.06], [12.6, -6.6, 2.4, 1.2], [-5.4, 6.5, 2.6, 1.02], [21.8, 7.6, 2.7, 1.08]].forEach(([x, z, r, s], i) => { const m = new T.Mesh(islet(r, 0.62, i * 7 + 2), X.land); m.position.set(x, -1.05, z); m.castShadow = m.receiveShadow = true; g.add(m); const a = x < 8 ? PI * 0.95 + i : i * 0.6; P.push([x, -0.55, z, s, a]); if (i % 2 === 0) P.push([x + 0.9, -0.62, z - 0.7, s * 0.72, a + 2.2]); for (let k = 0; k < 4; k++) { const q = i * 1.7 + k * 1.9; B.push([x + Math.cos(q) * r * 0.86, -0.95, z + Math.sin(q) * r * 0.86, 0.18 + ((i * 3 + k * 5) % 7) * 0.05, q]); } });
      for (const [x, z, s] of [[-1.6, 10.8, 0.6], [18.4, 11, 0.7], [7.5, -2.6, 0.45], [19, 3.4, 0.5], [-2, 2.2, 0.45]]) B.push([x, -0.95, z, s, x * 3]); g.add(many(I().palm(true), X.leaf, P), many(I().boulder(true), X.land, B)); const w = new T.Group(); w.add(CP.islands().group); w.position.set(0, -1, 0); g.add(w);
    },
    market(g) { // ริมคลองมีป่าชายน้ำกับเนินไกล
      const X = mats(), { fbm } = I(), h = (x, z) => { const r = Math.hypot(x - CX, z - CZ), e = r - 25 - 5 * (fbm(x * 0.07 + 3, z * 0.07, 3) - 0.47) * 3; return e < 0 ? Math.max(-3, -1.2 + e * 0.4) : -1.2 + ss(0, 5, e) * 1.7 + ss(8, 46, e) * 13 * fbm(x * 0.045 + 8, z * 0.045, 4) * 1.4; }, S = C('#7d6a48'), G = C('#55743a'), K = C('#38562c');
      const m = new T.Mesh(ring(20, 72, 260, 40, h, (x, y, z) => new T.Color().copy(S).lerp(G, ss(-0.9, 0.1, y)).lerp(K, fbm(x * 0.2, z * 0.2, 3) * 0.9)), X.land); m.receiveShadow = true; g.add(m);
      const r = rnd(41), T0 = [[], [], []], P = [], R = []; for (let i = 0; i < 1500; i++) { const a = r() * PI * 2, d = 22 + r() ** 1.5 * 40, x = CX + Math.cos(a) * d, z = CZ + Math.sin(a) * d, y = h(x, z); if (y < -0.6) continue; if (y < 0.6 && r() < 0.22) P.push([x, y, z, 0.95 + r() * 0.6, r() * 6]); else if (y < -0.2 && r() < 0.3) R.push([x, y, z, 0.2 + r() * 0.5, r() * 6]); else T0[i % 3].push([x, y - 0.2, z, 0.8 + r() * 1.3, r() * 6, 0.9 + r() * 0.5]); }
      [1, 4, 9].forEach((s, i) => g.add(many(I().crown(s, false), X.bush, T0[i], 0.45, true, I().crown(s, false, false, true)))); g.add(many(I().palm(false), X.leaf, P, 0.3, true, I().palm(false, 1, true)), many(I().boulder(false), X.land, R, 0.3, true, I().boulder(false, true)));
      // บัวกับใบบัว
      const lily = new T.CircleGeometry(1, 26, 0.25, PI * 2 - 0.5).rotateX(-PI / 2), LP = []; for (let i = 0; i < 46; i++) { const a = i * 2.4, d = 11 + (i % 9) * 0.75 + r() * 2; LP.push([CX + Math.cos(a) * d, -0.965 + (i % 5) * 0.004, CZ + Math.sin(a) * d * 0.82, 0.2 + r() * 0.32, r() * 6]); } const lm = many(lily, new T.MeshStandardMaterial({ color: '#4f7f3a', roughness: 0.42, side: T.DoubleSide }), LP, 0.4, false); g.add(lm);
      const petal = new T.SphereGeometry(1, 8, 6).scale(0.075, 0.03, 0.2).translate(0, 0, 0.13).rotateX(-0.75), FL = []; LP.filter((_, i) => i % 5 === 1).forEach(([x, , z, s]) => { for (let k = 0; k < 12; k++) FL.push([x, -0.93, z, k > 6 ? 0.8 : 1.15, k * 0.9]); }); g.add(many(petal, new T.MeshStandardMaterial({ color: '#efb7c6', roughness: 0.5 }), FL, 0.12));
    },
    festival(g) { // ตลาดพลุยักษ์: ตลาดริมคลองฐานเดิม + กระทงลอยน้ำกับโคมจีนแดงรอบครัว
      LOOK.market(g);
      const r = rnd(97), glow = new T.MeshStandardMaterial({ color: '#ffe3a8', emissive: '#ff9a3c', emissiveIntensity: 1.3, roughness: 0.6 }), red = new T.MeshStandardMaterial({ color: '#d8322a', emissive: '#8a1a08', emissiveIntensity: 0.55, roughness: 0.45 }), K = [], H = [];
      for (let i = 0; i < 70; i++) { const a = r() * PI * 2, d = 11.6 + r() ** 0.7 * 13; K.push([CX + Math.cos(a) * d, -0.95, CZ + Math.sin(a) * d, 0.55 + r() * 0.6, r() * 6]); }
      for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2, d = 12.6 + (i % 3) * 0.6; H.push([CX + Math.cos(a) * d, 2.6 + r() * 1.6, CZ + Math.sin(a) * d, 0.8 + r() * 0.25, -a]); } // โคมแดงลอยล้อมครัว
      for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + 0.3; H.push([CX + Math.cos(a) * 19.5, 5.2 + r() * 1.2, CZ + Math.sin(a) * 19.5, 1.35, -a]); } // โคมยักษ์ชั้นนอก
      g.add(many(new T.CylinderGeometry(0.34, 0.2, 0.3, 10).translate(0, 0.15, 0), glow, K, 0.15));
      // โคมด้านหลังครัว (z > 15) อยู่ระหว่างกล้องห้องรอ (z ≈ 25) กับตัวละคร (z 17.4) จึงบังจอ  แยกก้อนไว้ให้ห้องรอซ่อน
      const sph = new T.SphereGeometry(0.36, 14, 10).scale(1, 0.78, 1), back = H.filter(q => q[2] > 15);
      g.add(many(sph, red, H.filter(q => q[2] <= 15), 0.2));
      if (back.length) { const m = many(sph, red, back, 0.2); m.traverse(o => { o.userData.front = true; }); g.add(m); }
    },
    ice(g) {
      const X = mats(), { fbm } = I(), h = (x, z, u) => { const f = 1 - Math.abs(fbm(x * 0.05 + 30, z * 0.05 + 7, 5) * 2 - 0.96), q = fbm(x * 0.02 + 4, z * 0.02 + 9, 2); return -2.2 + Math.sin(Math.min(1, u * 1.35) * PI * 0.5) * (4 + 20 * f * f * q * 1.6) - ss(0.85, 1, u) * 6 + (fbm(x * 0.35, z * 0.35, 3) - 0.47) * 1.6; }, W = C('#f4f8ff'), K = C('#59616e'), B = C('#a9c4de');
      const m = new T.Mesh(ring(33, 72, 340, 44, h, (x, y, z, ny) => new T.Color().copy(K).lerp(B, fbm(x * 0.3, y * 0.7, 3) * 0.6).lerp(W, ss(0.56, 0.78, ny + (fbm(x * 0.5, z * 0.5, 3) - 0.47) * 0.4))), X.far); m.receiveShadow = true; g.add(m);
      const r = rnd(7), PP = [], PT = pine(), trunk = new T.CylinderGeometry(0.05, 0.13, 3.4, 9).translate(0, 1.6, 0); for (const [x, z, s] of [[-2.4, -2.8, 1.05], [18.6, -2.8, 1.12], [-3, 10.6, 0.95], [19, 10.6, 1], [-4, -1.4, 0.7], [20.2, -1.2, 0.75], [-4.4, 11.4, 0.62], [20.4, 11.6, 0.66]]) PP.push([x, -0.75, z, s, x * 2]); const near = PP.length;
      for (let i = 0; i < 4; i++) { const [x, z] = [[-3, -2.2], [19.2, -2.1], [-3.6, 10.9], [19.6, 11]][i], q = new T.Mesh(islet(2.5, 0.62, 30 + i * 5), X.snow = X.snow || I().detailed({ vertexColors: true, roughness: 0.8, color: '#eaf4ff' }, '3.1', false)); const cl = q.geometry.attributes.color; for (let k = 0; k < cl.count; k++) { const y = q.geometry.attributes.position.getY(k); tone.copy(B).lerp(W, ss(-0.05, 0.25, y)); cl.setXYZ(k, tone.r, tone.g, tone.b); } q.position.set(x, -1.05, z); q.castShadow = q.receiveShadow = true; g.add(q); }
      for (let i = 0; i < 420; i++) { const a = r() * 6.28, u = 0.03 + r() * 0.3, d = 33 + u * 39, x = CX + Math.cos(a) * d, z = CZ + Math.sin(a) * d, y = h(x, z, u); if (y > -0.7 && y < 7) PP.push([x, y - 0.1, z, 0.55 + r() * 0.75, r() * 6]); }
      { const f = many(pine(false), X.leaf, PP.slice(near), 0.25, false); g.add(f); } g.add(many(PT, X.leaf, PP.slice(0, near), 0.25), many(trunk, new T.MeshStandardMaterial({ color: '#4b3a30', roughness: 0.95 }), PP.slice(0, near)));
      const L = [[-7, -8, 2.6], [3.2, -10.5, 2.9], [13.6, -9.4, 2.5], [23.5, -7.4, 2.7], [-8.5, 7.5, 1.9], [25, 8.5, 1.9], [-17, -13, 4.6], [31, -14, 5], [-15, 19, 3.6], [33, 20, 3.8], [8, 27, 2.4]]; for (let k = 0; k < 3; k++) g.add(many(berg(k * 11 + 2), X.ice, L.filter((_, i) => i % 3 === k).map(([x, z, s]) => [x, -0.95, z, s, x * 1.7]), 0.08));
      const F = []; for (let i = 0; i < 90; i++) { const a = r() * 6.28, d = 13.5 + r() * 17, s = 0.35 + r() * 0.9; F.push([CX + Math.cos(a) * d, -1.01, CZ + Math.sin(a) * d, s, r() * 6, 0.16]); } g.add(many(berg(5, 5), X.ice, F, 0.06)); // แผ่นน้ำแข็งลอย
    },
  };
  // ภูมิทัศน์ต่อ look สร้างครั้งเดียว (ขอบบัว ลูกก้อนหิน ปาล์ม ไม่ต้องคำนวณซ้ำ) ด่านที่ใช้ look เดียวกันได้สำเนาที่แชร์ geometry กัน
  // สำคัญ: สำเนาต้องแยกจากตัวหลัก ไม่งั้น setMap ของด่านหนึ่ง dispose ภูมิทัศน์ของอีกด่าน (เคยเป็นสาเหตุสามเหลี่ยมดำ)
  CP.scenery = (look, id) => {
    if (!LOOK[look]) return null; if (id === undefined) id = look;
    const B = look + '|*'; if (!kept[B]) { const g = new T.Group(); LOOK[look](g); if (look === 'island') g.children[g.children.length - 1].add(CP.islands().group); const N = id === 'street' ? '#4a5480' : '#ffffff'; g.traverse(o => { if (o.material && o.material.color) { const m = o.material; m.userData.c = m.userData.c || m.color.clone(); m.color.copy(m.userData.c).multiply(C(N)); } o.userData.keep = true; }); kept[B] = g; }
    const K = look + '|' + id; if (!kept[K]) kept[K] = id === look ? kept[B] : kept[B].clone(); const g = kept[K];
    g.traverse(o => { o.userData.keep = true; }); return g; };

}
