// ด่านเรือยอชต์: ตัวเรือ เคบิน ราวกันตก และเกาะไกล ๆ (จังหวะคลื่นอยู่ที่ CP.tilt ใน js/sim.js ค่าปรับอยู่ที่ wave ใน js/data.js)
globalThis.CP = globalThis.CP || {};
{
  const T = THREE, PI = Math.PI;
  // ขอบเรือมองจากบน ไล่จากท้ายซ้ายวนขึ้นหัวเรือ แล้วสะท้อนไปอีกข้าง
  const HALF = [[1.5, 10.55], [0.45, 9.55], [-0.55, 8.5], [-0.62, 5], [-0.55, 2.5], [0.4, 0.5], [1.0, -1], [2.1, -3.4], [3.9, -5.8], [6.2, -7.6], [8, -8.2]];
  const EDGE = [...HALF, ...HALF.slice(0, -1).reverse().map(([x, z]) => [16 - x, z])];

  function wall(levels) { // ผนังเรือ: [y, ขยาย/หุบ] จากบนลงล่าง
    const P = [], at = (k, [y, s]) => { const [x, z] = EDGE[k % EDGE.length]; return [8 + (x - 8) * s, y, 3 + (z - 3) * s]; };
    for (let l = 0; l + 1 < levels.length; l++) for (let k = 0; k < EDGE.length; k++) { const a = at(k, levels[l]), b = at(k + 1, levels[l]), c = at(k, levels[l + 1]), d = at(k + 1, levels[l + 1]); P.push(...a, ...b, ...c, ...b, ...d, ...c); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
  }
  function rail(b, pts, h = 0.72) { // ราวสเตนเลสสองเส้น
    b.as('steel');
    for (let i = 0; i < pts.length; i++) {
      const [x, z] = pts[i]; b.cyl('#dfe6ec', x, h / 2 - 0.05, z, 0.035, 0.045, h, [0, 0, 0], 8); b.ball('#f4f8fb', x, h, z, 0.055); if (!i) continue;
      const [u, v] = pts[i - 1], l = Math.hypot(x - u, z - v), a = Math.atan2(x - u, z - v); for (const y of [h, h * 0.5]) b.cyl('#e8eef3', (x + u) / 2, y, (z + v) / 2, 0.03, 0.03, l, [PI / 2, 0, -a], 8);
    }
  }
  const buoy = (b, x, y, z, r) => { b.as('paint'); for (let i = 0; i < 8; i++) b.add(new T.TorusGeometry(0.26, 0.085, 8, 6, PI / 4), i % 2 ? '#ffffff' : '#f0532d', { p: [x, y, z], r: [r[0], r[1], i * PI / 4] }); };
  const barrel = (b, x, z) => { b.as('wood').add(new T.LatheGeometry([[0, 0], [0.3, 0], [0.39, 0.42], [0.3, 0.86], [0, 0.86]].map(v => new T.Vector2(...v)), 18), '#9a6233', { p: [x, 0, z] }); b.as('iron'); for (const y of [0.18, 0.68]) b.add(new T.TorusGeometry(0.35, 0.025, 6, 22), '#6f7883', { p: [x, y, z], r: [PI / 2, 0, 0] }); };

  CP.boatHull = function (b) {
    b.as('gloss').add(wall([[0.02, 1.0], [-0.1, 1.022], [-0.5, 1.022]]), '#ffffff'); b.add(wall([[-0.5, 1.018], [-0.85, 1.01]]), '#1f3563'); b.add(wall([[-0.85, 1.008], [-2.2, 0.97]]), '#fbfcfd'); b.add(wall([[-2.2, 0.968], [-6, 0.83]]), '#c4412f');
    const sh = new T.Shape(EDGE.map(([x, z]) => new T.Vector2(x, -z))); b.as('paint').add(new T.ShapeGeometry(sh), '#f3ece0', { p: [0, -0.03, 0], r: [-PI / 2, 0, 0] });
    b.as('wood'); for (let i = 0; i < 27; i++) { const x = 2.1 + i * 0.455, far = -0.7 - 6.6 * Math.sqrt(Math.max(0, 1 - ((x - 8) / 6.4) ** 2)) ; b.box(['#b97b45', '#a86c39', '#c48950'][i % 3], x, -0.03, (far - 0.5) / 2, 0.43, 0.05, Math.max(0.2, -0.5 - far), 0.01); }
    // เคบิน เตี้ยพอไม่บังครัว
    const cab = (y0, y1, w0, w1, zf, zb, c, m = 'gloss') => { // กล่องสอบ หน้าลาด
      const v = [[-w0, y0, zf], [w0, y0, zf], [w0 * 0.72, y0, zb], [-w0 * 0.72, y0, zb], [-w1, y1, zf - 0.42], [w1, y1, zf - 0.42], [w1 * 0.72, y1, zb + 0.2], [-w1 * 0.72, y1, zb + 0.2]].map(([x, y, z]) => [x + 8, y, z]);
      const P = []; for (const [i, j, k, l] of [[0, 1, 5, 4], [1, 2, 6, 5], [3, 0, 4, 7], [2, 3, 7, 6], [4, 5, 6, 7]]) P.push(...v[i], ...v[j], ...v[k], ...v[i], ...v[k], ...v[l]);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); b.as(m).add(g, c);
    };
    cab(0, 0.42, 4.9, 4.7, -1.35, -5.4, '#ffffff'); cab(0.42, 1.12, 4.45, 3.95, -1.72, -5.1, '#17233f', 'china'); b.as('gloss').box('#ffffff', 8, 1.2, -3.55, 8.5, 0.16, 3.1, 0.07); b.box('#1f3563', 8, 1.2, -1.98, 8.52, 0.06, 0.03, 0.01);
    b.as('steel'); for (let i = -2; i < 3; i++) b.box('#e8eef3', 8 + i * 1.62, 0.77, -1.9, 0.05, 0.86, 0.05, 0.01, [-0.54, 0, 0]);
    b.as('gloss').box('#ffffff', 8, 1.5, -3.9, 5.2, 0.5, 2, 0.14); b.as('cloth').box('#20386b', 8, 1.72, -3.8, 4.6, 0.12, 1.4, 0.05); for (const k of [-1, 1]) { b.box('#f4efe4', 8 + k * 1.3, 1.88, -3.7, 1.5, 0.22, 0.8, 0.08); b.box('#f4efe4', 8 + k * 1.3, 2.08, -4.15, 1.5, 0.5, 0.2, 0.08); }
    b.as('steel').cyl('#e8eef3', 8, 2.3, -4.6, 0.04, 0.05, 1.2, [0, 0, 0], 8); b.as('paint').ball('#ffffff', 8, 2.95, -4.6, 0.24, 0.14, 0.24); b.as('gloss').ball('#ff3b2e', 8, 1.36, -2.3, 0.12, 0.15, 0.12);
    // ราวเว้นช่องที่แถว 3 กับ 7 และช่วงท้ายเรือ ตกน้ำได้ตรงนั้น
    const L = [[[0.42, 0.45], [0.42, 1.5], [0.42, 2.45]], [[-0.62, 3.6], [-0.66, 4.5], [-0.66, 5.5], [-0.62, 6.4]], [[-0.6, 7.6], [-0.55, 8.4], [0.4, 9.45]], [[1.05, -0.9], [2.15, -3.3], [3.95, -5.65], [6.2, -7.4], [8, -8]]];
    for (const p of L) { rail(b, p); rail(b, p.map(([x, z]) => [16 - x, z])); }
    b.as('paint'); for (const x of [-0.4, 16.4]) for (const z of [3, 7]) for (let i = 0; i < 6; i++) b.box(i % 2 ? '#ffffff' : '#e23b2e', x, 0.012, z - 0.42 + i * 0.165, 0.16, 0.025, 0.165, 0.004);
    for (let i = 0; i < 26; i++) b.box(i % 2 ? '#ffffff' : '#e23b2e', 1.76 + i * 0.5, 0.012, 10.41, 0.5, 0.025, 0.14, 0.004);
    for (const k of [-1, 1]) { barrel(b, 8 + k * 6.05, -1.25); buoy(b, 8 + k * 8.75, 0.42, 5, [0, PI / 2, 0]); buoy(b, 8 + k * 7.66, 0.42, 1.5, [0, PI / 2, 0]); b.as('wood').box('#b87a3e', 8 + k * 5.25, 0.24, -0.95, 0.6, 0.5, 0.5, 0.04); b.as('leaf').ball('#7cc04e', 8 + k * 5.35, 0.58, -0.95, 0.2, 0.17, 0.2); b.as('wet').ball('#f0862a', 8 + k * 5.08, 0.55, -0.9, 0.09, 0.08, 0.2, [0.3, 0.5, 0]); }
    b.as('cloth'); for (let i = 0; i < 9; i++) for (const k of [-1, 1]) { const q = i / 8, x = 8 + k * (0.3 + q * 5.2), y = 2.75 - q * 1.6 - Math.sin(q * PI) * 0.25; b.add(new T.ConeGeometry(0.17, 0.32, 3), ['#e23b2e', '#ffffff', '#2f57b8', '#ffc93a'][i % 4], { p: [x, y, -4.4 + q * 2.2], r: [PI, 0, 0], s: [1, 1, 0.2] }); }
  };
  // ของที่อยู่กับทะเล ไม่เอียงไปกับเรือ
  CP.boatSea = function () {
    const b = new CP.Builder().as('sand');
    for (const [x, z, s] of [[-17, -19, 6], [33, -21, 7], [-20, 14, 3.4], [38, 10, 4]]) { b.as('sand').ball('#f3dfae', x, 0, z, s * 1.35, s * 0.16, s); b.as('leaf').ball('#4fae5c', x, 0.2, z - 0.4, s, s * 0.55, s * 0.7); b.ball('#7ccb72', x + s * 0.5, 0.2, z + 0.4, s * 0.6, s * 0.35, s * 0.5); }
    const m = CP.solidMesh(b, false); m.position.set(-8, 0, -5); return m;
  };
  // เรือเอียง: ตัวเรืออยู่กับที่ ทะเลกับกล้องหมุนรอบแทน ตำแหน่งในเกมและป้ายบนจอจึงใช้ค่าเดิมได้ คืนมุมที่กล้องต้องหมุน
  CP.boatRock = function (sea, w, t, on) {
    const l = on && w ? CP.tilt(w) : null, W = CP.MAPS.find(m => m.wave).wave, a = on ? (l ? l.dir * l.k * W.deg * PI / 180 : 0) + Math.sin(t * 0.8) * 0.012 : 0;
    sea.rotation.z = a; sea.position.y = Math.min(-1, -0.45 - Math.tan(Math.abs(a)) * 8.4); return a * (1 - (calm.matches ? 0.7 : W.cam));
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
}
