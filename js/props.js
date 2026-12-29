// ของประกอบฉากที่ใช้หลายที่: ร่มผ้ามีซี่โครงกับชายระบาย และเรือสำปั้นขายของในคลอง (b = CP.Builder ที่กำลังปั้นฉาก)
globalThis.CP = globalThis.CP || {};
{
  const T = THREE, PI = Math.PI, UP = new T.Vector3(0, 1, 0);
  // ผืนผิวจากสมการ f(u, v) โดย u, v = 0-1  flip = หันอีกด้าน
  function sheet(nu, nv, f, flip) {
    const p = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...f(i / nu, j / nv));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (flip) ix.push(a, b, c, b, d, c); else ix.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  function rod(b, c, p, q, r0, r1 = r0, seg = 8) { // แท่งกลมจากจุด p ไป q
    const d = new T.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.normalize()));
    return b.cyl(c, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, r1, r0, l, [e.x, e.y, e.z], seg);
  }

  /* ร่ม: y = ระดับชายร่ม foot = โคนเสา R = รัศมี H = ความสูงโดม n = จำนวนซี่ c = สีสลับกลีบ
     thatch = ร่มใบไม้ซ้อนชั้น ไม่มีชายระบาย */
  CP.parasol = function (b, x, y, z, { R = 1.2, H = 0.42, n = 8, c = ['#e23b2e', '#ffffff'], foot = 0, drop = 0.13, pole = '#f4ede0', mat = 'paint', thick = 0.035, thatch = false, low = false }) {
    if (low) { b.as('cloth').add(new T.ConeGeometry(R, H, 8), c[0], { p: [x, y + H / 2, z] }); return; }
    const W = 2 * PI / n, at = (i, u, v, k, up, sag) => { const a = (i + u) * W, s = Math.sin(PI * u) * sag, r = v * k * (1 - s * 0.055 * v); return [x + Math.sin(a) * r, y + up + H * (k / R) * (1 - v ** 1.4) - s * 0.045 * R * v, z + Math.cos(a) * r]; };
    const layers = thatch ? [[R, 0], [R * 0.74, H * 0.36], [R * 0.44, H * 0.7]] : [[R, 0], [R * 0.3, H * 0.76]]; // ร่มผ้ามีฝาครอบช่องลมบนยอด
    for (const [k, up] of layers) for (let i = 0; i < n; i++) {
      b.as(thatch ? 'leaf' : 'cloth'); const col = c[i % c.length], nv = k === R ? 7 : 3, rag = thatch ? 0.05 + ((i * 7) % 5) * 0.022 : 0, top = (u, v) => { const q = at(i, u, v, k, up, thatch ? 0.4 : 1); q[1] -= rag * v ** 6; return q; };
      b.add(sheet(6, nv, top), col); if (k === R || thatch) b.add(sheet(6, nv, (u, v) => { const q = top(u, v); q[1] -= 0.014; return q; }, true), col);
      if (!thatch) { const d = k === R ? drop : drop * 0.4, hem = (u, v) => { const q = top(u, 1), s = Math.sin(PI * u) ** 0.7; return [x + (q[0] - x) * (1 + v * 0.012), q[1] - v * d * (0.5 + 0.5 * s), z + (q[2] - z) * (1 + v * 0.012)]; }; b.add(sheet(8, 2, hem), col); if (k === R) b.add(sheet(8, 2, hem, true), col); }
    }
    b.as(mat); const hub = y + H * 0.9, run = y - R * 0.12;
    for (let i = 0; i < Math.min(n, 12); i++) { const a = i * W * (n > 12 ? n / 12 : 1), s = Math.sin(a), k = Math.cos(a), h = v => y + H * (1 - v ** 1.4) - 0.03; for (const [v0, v1] of [[0.04, 0.5], [0.5, 0.99]]) rod(b, pole, [x + s * R * v0, h(v0), z + k * R * v0], [x + s * R * v1, h(v1), z + k * R * v1], 0.011, 0.011, 5); rod(b, pole, [x + s * thick, run, z + k * thick], [x + s * R * 0.5, h(0.5), z + k * R * 0.5], 0.009, 0.009, 5); }
    b.cyl(pole, x, (foot + y + H) / 2, z, thick * 0.85, thick, y + H - foot, undefined, 14).cyl(pole, x, run, z, thick * 1.9, thick * 1.9, 0.07, undefined, 14).cyl(pole, x, hub, z, thick * 1.7, thick * 1.7, 0.06, undefined, 14);
    b.cyl(pole, x, y + H * 1.05 + 0.03, z, 0.012, thick, 0.1, undefined, 10).ball(pole, x, y + H * 1.05 + 0.1, z, thick * 1.15);
  };

  /* ผลไม้ในตะกร้า: รูปทรงและสีจริงต่อชนิด */
  const FRUIT = {
    mango: (b, x, y, z, a) => b.as('baked').ball(['#f2a92c', '#eebb3a', '#d9b23c'][a % 3], x, y, z, 0.066, 0.056, 0.094, [0.3, a * 1.9, 0.2]),
    lime: (b, x, y, z, a) => b.as('baked').ball(['#6fa83a', '#84b844', '#5b9234'][a % 3], x, y, z, 0.062, 0.058, 0.062, [0, a, 0]),
    tomato: (b, x, y, z, a) => { b.as('gloss').ball(['#d8372a', '#e2492f', '#c92f28'][a % 3], x, y, z, 0.07, 0.06, 0.07); b.as('leaf').add(new T.ConeGeometry(0.03, 0.02, 5), '#4d8a35', { p: [x, y + 0.062, z], r: [0.1, a, 0] }); },
    coconut: (b, x, y, z, a) => b.as('grit').ball(['#7a5434', '#6a4529', '#86603c'][a % 3], x, y, z, 0.105, 0.1, 0.105, [0, a, 0]),
    dragon: (b, x, y, z, a) => { b.as('baked').ball('#d8386c', x, y, z, 0.075, 0.095, 0.075, [0.5, a, 0]); b.as('leaf'); for (let i = 0; i < 4; i++) b.add(new T.ConeGeometry(0.018, 0.08, 4), '#9cc04a', { p: [x + Math.sin(a + i * 1.57) * 0.07, y + 0.03, z + Math.cos(a + i * 1.57) * 0.07], r: [Math.cos(a + i * 1.57) * 0.7, 0, -Math.sin(a + i * 1.57) * 0.7] }); },
  };
  function basket(b, x, y, z, r, fruit) { // กระบุงสาน: ตอกแนวนอนสลับสีรอบตอกยืน ผลไม้พูนขึ้นเป็นกอง
    const N = 5, h = r * 0.72; b.as('wood'); for (let i = 0; i < N; i++) { const k = i / (N - 1), R = r * (0.72 + 0.28 * k); b.add(new T.TorusGeometry(R, h / N * 0.62, 5, 20).rotateX(PI / 2), ['#c79a5a', '#a97c42'][i % 2], { p: [x, y + h * (k * 0.86 + 0.08), z] }); }
    for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; rod(b, '#8f6635', [x + Math.sin(a) * r * 0.76, y, z + Math.cos(a) * r * 0.76], [x + Math.sin(a) * r * 1.05, y + h, z + Math.cos(a) * r * 1.05], 0.012, 0.012, 4); }
    b.add(new T.TorusGeometry(r * 1.03, 0.024, 6, 22).rotateX(PI / 2), '#7a5630', { p: [x, y + h, z] }); b.as('soil').cyl('#5a4326', x, y + h * 0.55, z, r * 0.92, r * 0.8, h * 0.5, undefined, 16);
    const big = fruit === 'coconut'; let n = 0; for (const [R, m, dy] of big ? [[0.62, 5, 0.86], [0, 1, 1.5]] : [[0.76, 8, 0.86], [0.42, 5, 1.12], [0, 1, 1.42]]) for (let i = 0; i < m; i++, n++) { const a = i / m * 2 * PI + dy * 3; FRUIT[fruit](b, x + Math.sin(a) * r * R, y + h * dy, z + Math.cos(a) * r * R, n); }
  }
  const bananas = (b, x, y, z, a0) => { // เครือกล้วย ลูกโค้งเรียงจากขั้วเดียวกัน
    b.as('baked'); for (let i = 0; i < 9; i++) { const a = a0 + (i % 5 - 2) * 0.26, u = i > 4 ? 0.055 : 0, c = Math.sin(a), k = Math.cos(a), P = [0, 0.09, 0.18, 0.26].map((d, j) => new T.Vector3(x + c * d, y + u + [0.1, 0.075, 0.075, 0.12][j], z + k * d)); b.add(new T.TubeGeometry(new T.CatmullRomCurve3(P), 7, 0.026, 6), (X, Y, Z) => Math.hypot(X - x, Z - z) < 0.05 ? '#8a9a3c' : Math.hypot(X - x, Z - z) > 0.25 ? '#6b4c22' : '#f0c437'); } b.ball('#6b6a2c', x, y + 0.12, z, 0.036);
  };
  const greens = (b, x, y, z) => { b.as('leaf'); for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 0.03 + (i / 22) * 0.17; b.ball(['#5d9a3a', '#7ab44a', '#4a8433'][i % 3], x + Math.sin(a) * r, y + 0.13 - i * 0.004, z + Math.cos(a) * r, 0.075, 0.018, 0.05, [Math.cos(a) * 0.6, a, -Math.sin(a) * 0.6]); } b.as('cloth').ball('#e9ecd2', x, y + 0.05, z, 0.07, 0.06, 0.07); };

  /* เรือสำปั้น: L = ครึ่งความยาว กระดานข้างเรือซ้อนเกล็ดสี่แผ่น หัวท้ายเชิด สี = แถบกราบเรือ r = หมุนรอบแกนตั้ง */
  CP.sampan = function (b, Builder, x, y, z, r, paint, load, shade, low) {
    const L = 1.95, wide = t => 0.5 * Math.max(0, 1 - Math.abs(t) ** 2.7) ** 0.72 + 0.035, rim = t => 0.2 + 0.36 * Math.abs(t) ** 2.6, keel = t => -0.27 + 0.62 * Math.abs(t) ** 3.4, B = new Builder().as('wood');
    if (low) B.box(paint, 0, 0, 0, L * 1.7, 0.4, 0.9, 0.05);
    else {
      const pt = (t, s, o) => { const k = Math.sin(s * PI / 2); return [t * L * (1 + 0.05 * s), keel(t) + (rim(t) - keel(t)) * (1 - Math.cos(s * PI / 2)) ** 0.9, (wide(t) * k + o)]; };
      const S = 4, WOOD = ['#6b452a', '#8a5c37', '#9a6a40', '#a3744a'];
      for (const side of [1, -1]) {
        for (let j = 0; j < S; j++) { // แผ่นบนเหลื่อมทับแผ่นล่าง ขอบล่างจึงยื่นออกเป็นเส้นเงาตลอดลำ
          const f = (u, v) => { const q = pt(u * 2 - 1, (j + v) / S, (1 - v) * 0.022 * (j ? 1 : 0)); q[2] *= side; return q; }, col = j === S - 1 ? paint : WOOD[j]; B.as(j === S - 1 ? 'paint' : 'wood').add(sheet(28, 2, f, side > 0), col);
          if (j) B.as('wood').add(sheet(28, 1, (u, v) => { const a = f(u, 0); a[2] -= side * v * 0.024; return a; }, side < 0), '#3d2717');
        }
        B.as('wood').add(sheet(28, 6, (u, v) => { const q = pt(u * 2 - 1, v, -0.035); q[1] = Math.max(-0.045, q[1] + 0.03 * (1 - v)); q[2] = Math.max(0, q[2]) * side; return q; }, side < 0), '#7d5434'); // ผิวด้านใน ท้องเรือยกพ้นระดับน้ำ น้ำจึงไม่ลอดขึ้นมา
        const G = []; for (let i = 0; i <= 26; i++) { const t = i / 13 - 1; G.push(new T.Vector3(t * L * 1.05, rim(t) + 0.012, wide(t) * side)); } B.add(new T.TubeGeometry(new T.CatmullRomCurve3(G), 40, 0.034, 7), '#c08a52'); // กราบเรือ
        for (let i = -4; i <= 4; i++) { const t = i * 0.17, P = [0.15, 0.4, 0.65, 0.92].map(s => { const q = pt(t, s, -0.05); return new T.Vector3(t * L, q[1] + 0.02, q[2] * side); }); B.add(new T.TubeGeometry(new T.CatmullRomCurve3(P), 6, 0.018, 5), '#5e3d25'); } // กงเรือ
      }
      for (const k of [-1, 1]) { const P = [0, 0.4, 0.8, 1].map(q => new T.Vector3(k * L * (1.0 + 0.07 * q), keel(1) - 0.06 + (rim(1) - keel(1) + 0.16) * q, 0)); B.add(new T.TubeGeometry(new T.CatmullRomCurve3(P), 6, 0.05, 8), '#6b452a'); B.ball('#6b452a', P[3].x, P[3].y, 0, 0.055); } // ทวนหัวกับท้าย
      for (let i = 0; i < 5; i++) B.box(['#a3764a', '#94683f'][i % 2], 0, -0.035, -0.2 + i * 0.1, L * [0.62, 0.95, 1.12, 0.95, 0.62][i], 0.03, 0.095, 0.01); // พื้นเรือ
      for (const t of [-0.74, -0.02, 0.72]) B.box('#b98450', t * L, rim(t) - 0.06, 0, 0.2, 0.035, wide(t) * 1.9, 0.012); // กระทง
      const at = [-0.95, -0.45, 0.42]; load.forEach((f, i) => { const X = at[i % 3]; if (f === 'banana') { bananas(B, X - 0.05, -0.02, -0.12, 0.7); bananas(B, X + 0.1, 0.02, 0.06, 2.2); bananas(B, X, 0.1, 0, 4.1); } else if (f === 'greens') { greens(B, X - 0.08, 0.0, -0.12); greens(B, X + 0.1, 0.0, 0.1); greens(B, X, 0.1, 0); } else basket(B, X, -0.03, 0, 0.27, f); });
      rod(B.as('wood'), '#c79a62', [-1.55, 0.38, 0.33], [0.25, 0.3, 0.45], 0.02, 0.02, 7); B.add(new T.SphereGeometry(1, 12, 8), '#b98a52', { p: [-1.72, 0.39, 0.32], r: [0.3, 0.07, 0.04], s: [0.24, 0.02, 0.085] }); // ไม้พายพาดกราบ
      B.as('cloth').add(new T.ConeGeometry(0.21, 0.13, 20, 3), (X, Y) => Math.round(Y * 60) % 2 ? '#dcb878' : '#c9a05c', { p: [1.44, 0.36, 0], r: [0.08, 0, 0.12] }); // งอบวางบนกระทงท้าย
    }
    if (shade) CP.parasol(B, 0.98, 1.92, -0.02, { R: 0.92, H: 0.36, n: 8, c: shade, foot: -0.08, drop: 0.12, pole: '#a87848', mat: 'wood', thick: 0.026, low });
    B.turn(0, r, 0); if (Math.abs(Math.sin(r)) > 0.7) for (let i = 2; i < B.m.length; i += 4) if (B.m[i] === 1 || B.m[i] === 2) B.m[i] = 3 - B.m[i]; // เสี้ยนไม้หมุนตามลำเรือ
    b.merge(B, x, y, z, 1.12);
  };
}
