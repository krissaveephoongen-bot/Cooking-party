// ระบบแฟชั่น: รายการของแต่งตัว รหัสชุด และโมเดล 3D ของแต่ละชิ้น
// รหัสชุด = 8 ตัวอักษรฐาน 36: [หมวก แว่น ชุด หลัง] + [สีของแต่ละช่อง] ส่งในห้องออนไลน์ได้ทั้งก้อน
globalThis.CP = globalThis.CP || {};
{
  // need = เหรียญรวมจากโหมดเล่นคนเดียวที่ต้องมีก่อน, c = สีเดิมของชิ้นนั้น
  const WEAR = CP.WEAR = [
    { id: 'hat', name: 'หมวก', items: [
      { id: 'own', name: 'ประจำตัว', fixed: true }, { id: 'none', name: 'ไม่ใส่', fixed: true }, { id: 'beret', name: 'เบเรต์', c: '#d8342c' }, { id: 'cap', name: 'หมวกแก๊ป', c: '#2f8fe0' }, { id: 'beanie', name: 'ไหมพรม', c: '#ff8a3d' }, { id: 'straw', name: 'หมวกฟาง', c: '#e9bd62' },
      { id: 'party', name: 'ปาร์ตี้', c: '#ff6fa5' }, { id: 'sprout', name: 'ต้นอ่อน', c: '#5fbf3f' }, { id: 'flowers', name: 'มงกุฎดอกไม้', c: '#ff8fb8' }, { id: 'cowboy', name: 'คาวบอย', c: '#9a5b2c', need: 2 }, { id: 'wizard', name: 'พ่อมด', c: '#5b3fc0', need: 6 }, { id: 'crown', name: 'มงกุฎทอง', c: '#ffc62e', need: 12 }] },
    { id: 'face', name: 'แว่น', items: [
      { id: 'none', name: 'ไม่ใส่', fixed: true }, { id: 'round', name: 'แว่นกลม', c: '#3a2a22' }, { id: 'shades', name: 'แว่นดำ', c: '#1c1a22' }, { id: 'heart', name: 'แว่นหัวใจ', c: '#ff4f7d' }, { id: 'goggles', name: 'แว่นว่ายน้ำ', c: '#2aa7c9' }, { id: 'star', name: 'แว่นดาว', c: '#ffc62e', need: 4 }] },
    { id: 'body', name: 'ชุด', items: [
      { id: 'none', name: 'ไม่ใส่', fixed: true }, { id: 'apron', name: 'ผ้ากันเปื้อน', c: '#fffaf0' }, { id: 'tee', name: 'เสื้อลายทาง', c: '#2f6fd0' }, { id: 'hawaii', name: 'เสื้อฮาวาย', c: '#18a7a0' }, { id: 'overalls', name: 'เอี๊ยมยีน', c: '#3f6fae' }, { id: 'pakama', name: 'ผ้าขาวม้า', c: '#c9302c' },
      { id: 'jacket', name: 'เสื้อเชฟ', c: '#fffaf0' }, { id: 'tutu', name: 'กระโปรงฟู', c: '#ff9ec4' }, { id: 'tux', name: 'ทักซิโด้', c: '#26232d', need: 8 }] },
    { id: 'back', name: 'ติดหลัง', items: [
      { id: 'none', name: 'ไม่ใส่', fixed: true }, { id: 'pack', name: 'เป้', c: '#e8703a' }, { id: 'cape', name: 'ผ้าคลุม', c: '#e0322b' }, { id: 'shell', name: 'กระดองเต่า', c: '#4f9a4a' }, { id: 'angel', name: 'ปีกนางฟ้า', c: '#ffffff', need: 5 }, { id: 'fly', name: 'ปีกผีเสื้อ', c: '#ff8a2e', need: 10 }] },
  ];
  // สี 0 = สีเดิมของชิ้นนั้น
  const TINTS = CP.TINTS = [['', 'สีเดิม'], ['#e23b30', 'แดง'], ['#ff8f2b', 'ส้ม'], ['#ffd23f', 'เหลือง'], ['#4fae4a', 'เขียว'], ['#36a3e6', 'ฟ้า'], ['#3d52e0', 'น้ำเงิน'], ['#8a5bd6', 'ม่วง'], ['#ff8fb8', 'ชมพู'], ['#fffaf0', 'ขาว'], ['#2f2a35', 'ดำ']];
  // ความหายากตามเหรียญที่ต้องใช้ ใช้ทำกรอบสีในตู้เสื้อผ้า
  CP.wearRank = it => !it.need ? 0 : it.need < 6 ? 1 : it.need < 10 ? 2 : 3; CP.RANKS = ['ธรรมดา', 'หายาก', 'พิเศษ', 'ตำนาน'];
  const PLAIN = CP.PLAIN = '00000000';
  // แปลงรหัส (อาจมาจากเครื่องอื่น) เป็นเลขที่ใช้ได้แน่นอน
  const parse = CP.wearParse = s => { s = typeof s === 'string' && s.length === 8 ? s : PLAIN; return Array.from({ length: 8 }, (_, i) => { const n = parseInt(s[i], 36), max = i < 4 ? WEAR[i].items.length : TINTS.length; return n >= 0 && n < max ? n : 0; }); };
  CP.wearCode = a => parse(a.map(n => n.toString(36)).join('')).map(n => n.toString(36)).join('');
  CP.wearOpen = (it, medals) => !it.need || medals >= it.need;
  CP.wearRoll = (medals, rnd = Math.random) => { const any = n => Math.floor(rnd() * n); return CP.wearCode([...WEAR.map(c => { const ok = c.items.map((it, i) => i).filter(i => CP.wearOpen(c.items[i], medals)); return ok[any(ok.length)]; }), ...WEAR.map(() => any(TINTS.length))]); };

  /* ---------- โมเดล: หน่วยเดียวกับตัวละครใน models.js (หัวเป็นวงรี .5/.44/.45 จุดศูนย์กลางหัวคือ 0) ---------- */
  const T = globalThis.THREE, PI = Math.PI;
  if (T && T.BufferGeometry) {
    const poly = (pts, d) => { const s = new T.Shape(); pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); };
    const starG = (d = 0.3) => poly(Array.from({ length: 10 }, (_, i) => { const a = i * PI / 5, r = i % 2 ? 0.48 : 1; return [Math.sin(a) * r, Math.cos(a) * r]; }), d);
    const heartG = (d = 0.3) => poly(Array.from({ length: 28 }, (_, i) => { const t = i / 28 * PI * 2; return [Math.sin(t) ** 3, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16 + 0.12].map((v, k) => k ? v : -v); }).reverse(), d);
    const tube = (pts, r, n = 16) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n, r, 8);
    const ring = (R, r, a = 28) => new T.TorusGeometry(R, r, 8, a), FLAT = [PI / 2, 0, 0];
    const dome = (th, seg = 26) => new T.SphereGeometry(1, seg, 10, 0, PI * 2, 0, th);
    const shade = (c, k) => '#' + new T.Color(c).multiplyScalar(k).getHexString(), mix = (a, b, k) => '#' + new T.Color(a).lerp(new T.Color(b), k).getHexString();
    // ผ้าแนบลำตัว: ชิ้นของทรงรีที่ใหญ่กว่าตัวเล็กน้อย half = ครึ่งมุมที่คลุมจากด้านหน้า
    const K = [0.45, 0.455, 0.41], cloth = (b, c, t0, t1, half = PI, k = 1, seg = 36) => b.add(new T.SphereGeometry(1, seg, 14, PI / 2 - half, half * 2, t0, t1 - t0), c, { p: [0, 0.5, 0], s: K.map(v => v * k) });
    const on = (x, y, k = 1) => { const u = x / (K[0] * k), v = (y - 0.5) / (K[1] * k); return [x, y, K[2] * k * Math.sqrt(Math.max(0, 1 - u * u - v * v))]; }; // จุดบนเสื้อด้านหน้า
    const flower = (b, x, y, z, r, c, up = 0) => { for (let i = 0; i < 5; i++) { const a = i * 1.257, dx = Math.cos(a) * r * 0.62, dy = Math.sin(a) * r * 0.62; b.ball(c, x + dx, y + (up ? 0 : dy), z + (up ? dy : 0), r * 0.5, up ? r * 0.25 : r * 0.5, up ? r * 0.5 : r * 0.25); } b.ball('#ffd23f', x, y + (up ? r * 0.2 : 0), z + (up ? 0 : r * 0.2), r * 0.32); };
    const button = (b, x, y, c, k = 1) => { const p = on(x, y, k); b.ball(c, p[0], p[1], p[2] + 0.008, 0.024, 0.024, 0.014); };

    const HAT = {
      beret(b, c, tc) { b.as('cloth').add(ring(0.25, 0.035), tc, { p: [0, 0.4, 0], r: FLAT }); b.ball(c, 0.07, 0.475, 0, 0.36, 0.1, 0.33, [0, 0, -0.16]); b.cyl(c, 0.07, 0.59, 0, 0.014, 0.02, 0.07); },
      cap(b, c, tc) { b.as('cloth').add(dome(1.05), c, { p: [0, 0.02, -0.02], s: [0.56, 0.55, 0.53] }); b.add(new T.CylinderGeometry(0.3, 0.3, 0.03, 24, 1, false, -PI / 2, PI), tc, { p: [0, 0.29, 0.38], r: [0.12, 0, 0], s: [1.15, 1, 1.1] }); b.ball(tc, 0, 0.575, -0.02, 0.04, 0.025, 0.04); b.ball('#fffaf0', 0, 0.4, 0.4, 0.09, 0.08, 0.03, [-0.75, 0, 0]); },
      beanie(b, c, tc) { b.as('cloth').add(dome(1.0, 34), (x, y, z) => Math.sin(Math.atan2(z, x) * 17) > 0 ? c : shade(c, 0.82), { s: [0.57, 0.56, 0.53] }); b.add(ring(1, 0.12, 34), tc, { p: [0, 0.31, 0], r: FLAT, s: [0.47, 0.44, 0.55] }); for (let i = 0; i < 9; i++) { const a = i * 2.4; b.ball('#fffaf0', Math.cos(a) * 0.05, 0.63 + (i % 3) * 0.035, Math.sin(a) * 0.05, 0.075); } },
      straw(b, c, tc) { b.as('grain'); for (let i = 0; i < 5; i++) b.add(ring(0.28 + i * 0.062, 0.036, 34), i % 2 ? shade(c, 0.88) : c, { p: [0, 0.4 - i * 0.008, 0], r: FLAT, s: [1, 1, 0.55] }); b.add(dome(PI / 2), (x, y) => Math.sin(y * 90) > 0 ? c : shade(c, 0.88), { p: [0, 0.4, 0], s: [0.29, 0.24, 0.29] }); b.as('cloth').add(ring(0.285, 0.032), tc, { p: [0, 0.45, 0], r: FLAT, s: [1, 1, 1.4] }); },
      party(b, c, tc) { b.as('paint').add(new T.ConeGeometry(0.2, 0.46, 24, 12, true), (x, y) => Math.sin(y * 42) > 0.1 ? c : '#fffaf0', { p: [0, 0.62, 0] }); b.as('cloth').add(ring(0.2, 0.03), tc, { p: [0, 0.4, 0], r: FLAT }); for (let i = 0; i < 7; i++) b.ball('#ffd23f', Math.cos(i * 2.4) * 0.035, 0.85 + (i % 3) * 0.025, Math.sin(i * 2.4) * 0.035, 0.05); },
      sprout(b, c, tc) { b.as('leaf').add(tube([[0, 0.4, 0], [0.02, 0.55, 0], [0, 0.68, 0]], 0.022), shade(c, 0.8)); for (const s of [-1, 1]) b.ball(c, s * 0.13, 0.73, 0, 0.15, 0.03, 0.085, [0, 0, s * 0.45]); b.as('cloth').add(ring(0.07, 0.03), tc, { p: [0, 0.45, 0], r: FLAT }); },
      flowers(b, c) { b.as('leaf').add(ring(1, 0.07, 30), '#4f9a3c', { p: [0, 0.3, 0], r: FLAT, s: [0.42, 0.38, 0.6] }); b.as('plain'); for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.35; flower(b, Math.cos(a) * 0.43, 0.345, Math.sin(a) * 0.39, 0.1, i % 3 ? (i % 3 === 1 ? '#fffaf0' : mix(c, '#ffffff', 0.35)) : c, 1); } },
      cowboy(b, c, tc) { b.as('cloth').ball(c, 0, 0.41, 0, 0.54, 0.035, 0.42); for (const s of [-1, 1]) b.ball(c, s * 0.47, 0.47, 0, 0.1, 0.045, 0.33, [0, 0, s * 0.75]); b.add(dome(PI / 2), c, { p: [0, 0.42, 0], s: [0.27, 0.3, 0.25] }); for (const s of [-1, 1]) b.ball(c, s * 0.1, 0.69, 0, 0.1, 0.06, 0.19); b.add(ring(0.262, 0.03), tc, { p: [0, 0.46, 0], r: FLAT }); b.as('gloss').add(starG(), '#ffd23f', { p: [0, 0.5, 0.27], s: [0.055, 0.055, 0.05] }); },
      wizard(b, c, tc) { b.as('cloth').ball(c, 0, 0.4, 0, 0.5, 0.03, 0.44); b.add(new T.ConeGeometry(0.27, 0.42, 26, 1, true), c, { p: [0, 0.6, 0] }); b.add(new T.ConeGeometry(0.125, 0.34, 18, 1, true), c, { p: [0.075, 0.84, -0.02], r: [0, 0, -0.55] }); b.add(ring(0.262, 0.035), tc, { p: [0, 0.44, 0], r: FLAT }); b.as('gloss'); for (const [a, y, s] of [[0.2, 0.56, 0.05], [1.1, 0.66, 0.036], [-0.8, 0.6, 0.042], [2.6, 0.58, 0.045], [-2.2, 0.66, 0.04]]) { const r = 0.27 * (0.81 - y) / 0.42 + 0.012; b.add(starG(), '#ffe27a', { p: [Math.sin(a) * r, y, Math.cos(a) * r], r: [0, a, 0], s }); } },
      crown(b, c, tc) { b.as('gloss').cyl(c, 0, 0.46, 0, 0.27, 0.25, 0.13, [0, 0, 0], 28); b.add(ring(0.262, 0.026), shade(c, 0.85), { p: [0, 0.4, 0], r: FLAT }); for (let i = 0; i < 7; i++) { const a = i * PI * 2 / 7, x = Math.sin(a) * 0.255, z = Math.cos(a) * 0.255; b.add(new T.ConeGeometry(0.075, 0.17, 10), c, { p: [x, 0.59, z] }); b.ball('#fffaf0', x, 0.69, z, 0.032); b.ball(i % 2 ? '#36a3e6' : tc, x * 1.05, 0.465, z * 1.05, 0.036); } b.as('cloth').ball(tc, 0, 0.51, 0, 0.21, 0.09, 0.21); },
    };
    // หัวจระเข้มีเบ้าตานูน หมวกจึงเล็กลงและถอยไปด้านหลัง
    const FIT = { croc: [0, 0.13, -0.1, 0.74] };

    // แว่น: วางตามตำแหน่งตาจริงของแต่ละตัว (CP.eyeSpot ใน faces.js)
    const lens = (b, who, f, lift) => { for (const s of [-1, 1]) { const e = CP.eyeSpot(who, s, lift); f(e.p, [e.r[0], e.r[1], e.r[2]], s); } };
    const arms = (b, c, who, w, lift, r = 0.02) => {
      const E = [-1, 1].map(s => CP.eyeSpot(who, s, lift).p), m = CP.eyeSpot(who, 0, lift).p, k = w / Math.max(0.01, E[1][0] - E[0][0]);
      b.add(tube([[E[0][0] * (1 - k), E[0][1], E[0][2]], [0, m[1] + 0.02, Math.max(m[2], E[0][2])], [E[1][0] * (1 - k), E[1][1], E[1][2]]], r, 10), c);
      for (const s of [-1, 1]) { const p = E[s > 0 ? 1 : 0], y = p[1], side = z => { const l = Math.hypot(1, y * 2, z * 2); return CP.headHit(who, [1 / l, y * 2 / l, z * 2 / l]) / l + 0.03; }; b.add(tube([[p[0] + s * w * 0.85, y, p[2] - w * 0.45], [s * Math.max(side(0.2), Math.abs(p[0]) + w * 0.7), y, 0.2], [s * side(0), y, 0], [s * side(-0.15), y - 0.03, -0.15]], r, 14), c); } // ขาแว่นแนบข้างหัว
    };
    const FACE = {
      round(b, c, who) { b.as('gloss'); lens(b, who, (p, r) => b.add(ring(0.145, 0.022, 30), c, { p, r }), 0.05); arms(b, c, who, 0.145, 0.05); },
      shades(b, c, who) { b.as('gloss'); lens(b, who, (p, r) => { b.add(new T.CylinderGeometry(0.155, 0.13, 0.03, 28).rotateX(PI / 2), c, { p, r, s: [1.06, 0.86, 1] }); b.ball('#ffffff', p[0] - 0.05, p[1] + 0.05, p[2] + 0.03, 0.03, 0.014, 0.008, [r[0], r[1], 0.6]); }, 0.06); arms(b, c, who, 0.15, 0.06, 0.026); },
      heart(b, c, who) { b.as('gloss'); lens(b, who, (p, r) => { b.add(heartG(0.18), shade(c, 0.8), { p, r, s: 0.165 }); b.add(heartG(0.3), c, { p, r, s: 0.135 }); }, 0.06); arms(b, shade(c, 0.8), who, 0.13, 0.06); },
      star(b, c, who) { b.as('gloss'); lens(b, who, (p, r) => { b.add(starG(0.16), shade(c, 0.8), { p, r, s: 0.2 }); b.add(starG(0.28), c, { p, r, s: 0.16 }); }, 0.06); arms(b, shade(c, 0.8), who, 0.12, 0.06); },
      goggles(b, c, who) { lens(b, who, (p, r) => { b.as('gloss').add(new T.CylinderGeometry(0.14, 0.15, 0.05, 28).rotateX(PI / 2), mix(c, '#ffffff', 0.45), { p, r }); b.as('paint').add(ring(0.15, 0.036, 28), c, { p, r }); }, 0.05); arms(b.as('cloth'), shade(c, 0.6), who, 0.15, 0.04, 0.034); },
    };

    // ชุด: body = ตัว, arm = แขนเสื้อ (จุดหมุนอยู่ที่ไหล่), leg = ขากางเกง
    const sleeve = (b, c, len = 0.17, trim) => { b.as('cloth').cyl(c, 0, 0.01 - len / 2, 0, 0.12, 0.15, len, [0, 0, 0], 20); b.ball(c, 0, 0.01, 0, 0.125, 0.09, 0.125); if (trim) b.add(ring(0.142, 0.02, 22), trim, { p: [0, 0.01 - len, 0], r: FLAT }); };
    const BODY = {
      apron: { body(b, c) { const t = c === '#fffaf0' ? '#e23b30' : '#fffaf0'; b.as('cloth'); cloth(b, c, 0.8, 2.35, 0.95); cloth(b, t, 1.5, 1.62, PI, 1.015); cloth(b, t, 2.27, 2.36, 0.95, 1.012); const p = on(0, 0.37, 1.02); b.box(t, p[0], p[1], p[2] - 0.004, 0.2, 0.11, 0.03, 0.012, [0.3, 0, 0]); for (const s of [-1, 1]) { b.ball(t, s * 0.09, 0.51, -0.45, 0.1, 0.06, 0.035, [0, 0, s * 0.35]); b.ball(t, s * 0.05, 0.4, -0.44, 0.035, 0.1, 0.02, [0, 0, s * 0.3]); } b.ball(t, 0, 0.51, -0.46, 0.04); } },
      tee: { body(b, c) { b.as('cloth'); cloth(b, (x, y) => Math.sin(y * 44) > 0 ? c : '#fffaf0', 0.4, 1.95, PI, 1, 40); cloth(b, c, 1.9, 2.0, PI, 1.02); }, arm(b, c) { sleeve(b, '#fffaf0', 0.15, c); } },
      hawaii: { body(b, c) { b.as('cloth'); cloth(b, c, 0.4, 1.95); for (const [a, t, f] of [[0.55, 1.75, 0], [-0.6, 1.45, 1], [1.5, 1.5, 0], [-1.45, 1.8, 1], [2.4, 1.7, 1], [-2.4, 1.4, 0], [3.1, 1.2, 1], [0.9, 1.15, 1], [-1.1, 1.05, 0], [3.0, 1.85, 0]]) { const n = [Math.sin(a) * Math.sin(t), Math.cos(t), Math.cos(a) * Math.sin(t)], q = new T.Matrix4().makeRotationY(a), g = new CP.Builder(); flower(g, 0, 0, 0, 0.075, f ? '#fff3d6' : '#ff8f6b'); g.turn(0, a, 0); b.merge(g, n[0] * K[0] * 1.01, 0.5 + n[1] * K[1], n[2] * K[2] * 1.01); } for (const y of [0.5, 0.4]) button(b, 0, y, '#fffaf0'); }, arm(b, c) { sleeve(b, c, 0.16, shade(c, 0.8)); } },
      overalls: { body(b, c) { const d = shade(c, 0.8); b.as('cloth'); cloth(b, c, 1.45, 2.75); cloth(b, d, 1.42, 1.52, PI, 1.015); cloth(b, c, 0.95, 1.5, 0.6); const p = on(0, 0.55, 1.02); b.box(d, p[0], p[1], p[2] - 0.002, 0.17, 0.1, 0.025, 0.01); for (const s of [-1, 1]) { b.add(tube([on(s * 0.2, 0.74, 1.01), [s * 0.27, 0.87, 0.12], [s * 0.24, 0.84, -0.22], [s * 0.12, 0.56, -0.41]], 0.032), d); const q = on(s * 0.2, 0.72, 1.05); b.as('gloss').ball('#ffd23f', q[0], q[1], q[2] + 0.01, 0.034, 0.034, 0.02); b.as('cloth'); } }, leg(b, c) { b.as('cloth').cyl(c, 0, -0.04, 0, 0.145, 0.16, 0.16, [0, 0, 0], 20); b.add(ring(0.155, 0.02, 22), mix(c, '#ffffff', 0.4), { p: [0, -0.12, 0], r: FLAT }); } },
      pakama: { body(b, c) { const plaid = (x, y, z) => { const a = Math.sin(Math.atan2(x, z) * 13) > 0.15, q = Math.sin(y * 62) > 0.1; return a && q ? shade(c, 0.62) : a || q ? c : '#fff0dc'; }; b.as('cloth'); cloth(b, plaid, 1.4, 2.12, PI, 1.03, 96); b.ball(c, 0.12, 0.47, 0.45, 0.075, 0.06, 0.05); for (const [x, r] of [[0.07, -0.18], [0.19, 0.22]]) b.box(plaid, x, 0.33, 0.455, 0.1, 0.24, 0.025, 0.01, [0.12, 0, r]); } },
      jacket: { body(b, c) { const d = c === '#fffaf0' ? '#e23b30' : '#fffaf0'; b.as('cloth'); cloth(b, c, 0.35, 2.05); cloth(b, d, 1.97, 2.08, PI, 1.02); cloth(b, shade(c, 0.93), 0.9, 2.0, 0.42, 1.02); for (const x of [-0.1, 0.1]) for (const y of [0.54, 0.44, 0.35]) button(b, x, y, d, 1.03); }, arm(b, c) { sleeve(b, c, 0.22, c === '#fffaf0' ? '#e23b30' : '#fffaf0'); } },
      tutu: { body(b, c) { b.as('cloth'); cloth(b, c, 0.5, 1.7); const L = mix(c, '#ffffff', 0.45); for (let k = 0; k < 3; k++) for (let i = 0; i < 16; i++) { const a = i * 0.3927 + k * 0.2, R = 0.46 - k * 0.02; b.ball(k % 2 ? L : c, Math.sin(a) * R, 0.36 + k * 0.045, Math.cos(a) * R * 0.94, 0.125, 0.03, 0.13, [0.35 * Math.cos(a), 0, -0.35 * Math.sin(a)]); } cloth(b, L, 1.5, 1.62, PI, 1.03); const p = on(0, 0.47, 1.06); for (const s of [-1, 1]) b.ball(L, s * 0.06, p[1], p[2], 0.065, 0.045, 0.03, [0, 0, s * 0.3]); b.ball(c, 0, p[1], p[2] + 0.02, 0.028); } },
      tux: { body(b, c) { b.as('cloth'); cloth(b, c, 0.35, 2.1); cloth(b, '#fffaf0', 0.6, 1.95, 0.3, 1.015); for (const s of [-1, 1]) b.add(tube([on(s * 0.2, 0.74, 1.02), on(s * 0.17, 0.6, 1.03), on(s * 0.09, 0.38, 1.03)], 0.03), shade(c, 1.5)); for (const y of [0.5, 0.41]) button(b, 0, y, c, 1.03); const p = on(0.28, 0.6, 1.02); b.ball('#e23b30', p[0], p[1], p[2], 0.045, 0.045, 0.03); for (const s of [-1, 1]) b.ball(c, s * 0.13, 0.26, -0.42, 0.1, 0.17, 0.03, [0.35, 0, s * 0.15]); }, arm(b, c) { sleeve(b, c, 0.23, '#fffaf0'); } },
    };
    const BACK = {
      pack(b, c) { b.as('cloth').box(c, 0, 0.56, -0.53, 0.42, 0.46, 0.24, 0.1); b.box(shade(c, 0.85), 0, 0.46, -0.67, 0.3, 0.2, 0.08, 0.035); b.box(shade(c, 0.75), 0, 0.72, -0.56, 0.44, 0.1, 0.26, 0.05); b.as('gloss').ball('#ffd23f', 0, 0.55, -0.715, 0.025); b.as('cloth'); for (const s of [-1, 1]) b.add(tube([[s * 0.17, 0.76, -0.42], [s * 0.27, 0.9, -0.1], [s * 0.31, 0.8, 0.24], [s * 0.38, 0.55, 0.2], [s * 0.3, 0.36, -0.34]], 0.034, 22), shade(c, 0.75)); },
      cape(b, c, tc) { const g = () => new T.CylinderGeometry(0.37, 0.65, 0.7, 26, 6, true, PI - 1.05, 2.1), f = m => (x, y, z) => { const s = Math.sin(Math.atan2(x, -z) * 11); return y < 0.21 ? '#ffd23f' : shade(m, 0.92 + 0.08 * s); }; b.as('cloth').add(g(), f(c), { p: [0, 0.5, -0.03] }); b.add(g(), f(shade(c, 0.7)), { p: [0, 0.5, -0.02], s: [-1, 1, 0.985] }); for (const s of [-1, 1]) b.as('gloss').ball('#ffd23f', s * 0.27, 0.83, 0.12, 0.045); },
      shell(b, c) { b.as('juicy').ball((x, y, z) => c, 0, 0.55, -0.36, 0.36, 0.4, 0.25); b.add(ring(1, 0.1, 30), '#f2dfa4', { p: [0, 0.55, -0.37], s: [0.35, 0.39, 0.5] }); const d = shade(c, 0.68); for (const [x, y, r] of [[0, 0.57, 0.12], [-0.19, 0.67, 0.075], [0.19, 0.67, 0.075], [-0.19, 0.45, 0.075], [0.19, 0.45, 0.075], [0, 0.8, 0.07], [0, 0.33, 0.07]]) { const z = -0.36 - 0.25 * Math.sqrt(Math.max(0, 1 - (x / 0.36) ** 2 - ((y - 0.55) / 0.4) ** 2)); b.ball(d, x, y, z, r, r, 0.022, [(y - 0.55) * 1.4, -x * 1.6, 0]); } },
      angel(b, c) { b.as('cloth'); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const k = i / 6, a = 0.95 - k * 1.75, L = 0.34 - k * 0.13; b.ball(i % 2 ? shade(c, 0.94) : c, s * (0.2 + Math.cos(a) * L * 0.9), 0.68 + Math.sin(a) * L * 0.9, -0.46 - k * 0.03, L * 0.72, 0.075, 0.035, [0, s * 0.25, s * a]); } for (const s of [-1, 1]) b.ball(c, s * 0.14, 0.68, -0.44, 0.13, 0.11, 0.06); },
      fly(b, c) { const d = '#2b1a1e', w = (s, x, y, rx, ry, r) => { b.ball(d, s * x, y, -0.47, rx, ry, 0.022, [0, s * 0.3, s * r]); b.ball(c, s * x, y, -0.475, rx * 0.84, ry * 0.8, 0.026, [0, s * 0.3, s * r]); b.ball(mix(c, '#ffffff', 0.6), s * x * 1.12, y * 1.02, -0.48, rx * 0.34, ry * 0.34, 0.03, [0, s * 0.3, s * r]); }; b.as('paint'); for (const s of [-1, 1]) { w(s, 0.34, 0.84, 0.31, 0.2, 0.6); w(s, 0.28, 0.46, 0.22, 0.16, -0.5); } b.ball(d, 0, 0.62, -0.46, 0.045, 0.22, 0.045); },
    };
    const colorOf = (it, t) => t ? TINTS[t][0] : it.c;
    // คืนชิ้นส่วนทั้งหมดของชุดหนึ่ง ให้ makeAnimal เอาไปประกอบ
    CP.dress = (who, code, tc) => {
      const v = parse(code), it = WEAR.map((c, i) => c.items[v[i]]), col = it.map((x, i) => colorOf(x, v[4 + i])), out = { own: v[0] === 0, sway: it[3].id }, mk = f => { const b = new CP.Builder(); f(b); return b; };
      if (HAT[it[0].id]) { const h = mk(b => HAT[it[0].id](b, col[0], tc)), f = FIT[who]; out.hat = f ? new CP.Builder().merge(h, ...f) : h; }
      if (FACE[it[1].id]) out.face = mk(b => FACE[it[1].id](b, col[1], who));
      const B = BODY[it[2].id]; if (B) { out.body = mk(b => B.body(b, col[2])); if (B.arm) out.arm = mk(b => B.arm(b, col[2])); if (B.leg) out.leg = mk(b => B.leg(b, col[2])); }
      if (BACK[it[3].id]) out.back = mk(b => BACK[it[3].id](b, col[3], tc)); return out;
    };
    // ภาพไอคอนในตู้เสื้อผ้า คีย์ wear:ช่อง:ลำดับ:สี (หมวกประจำตัวใช้ wear:0:0:ตัวละคร)
    CP.wearB = key => { const [, c, i, t = 0] = key.split(':').map(Number), a = [1, 0, 0, 0, 0, 0, 0, 0]; if (!c && !i) return CP.ownHat(t, '#e23b30'); a[c] = i; a[4 + c] = t; const o = CP.dress('cat', CP.wearCode(a), '#e23b30'), b = new CP.Builder(); if (o.body && o.arm) for (const s of [-1, 1]) { const g = new CP.Builder().merge(o.arm); g.turn(0, 0, s * 0.45); b.merge(g, s * 0.38, 0.72, 0.03); } if (o.leg) for (const s of [-1, 1]) b.merge(o.leg, s * 0.18, 0.2, 0); return b.merge(o.hat || o.face || o.body || o.back); };
  }
}
