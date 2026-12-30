// ฉากร้านในโหมดเนื้อเรื่อง: เริ่มจากลานร้างหลังพายุ แล้วโตทีละชิ้นตามงานใน CP.TASKS จนเต็มร้าน แล้วไปต่อร้านถัดไป
// พิกัด: ห้องกว้าง x -8..8 ลึก z -5..4 เปิดด้านหน้า (z บวก) ให้กล้องมองเข้ามา พื้นอยู่ที่ y = 0
globalThis.CP = globalThis.CP || {};
{
  const T = THREE, V = new T.Vector3(), PI = Math.PI, GOLD = '#f2c14a', WOOD = '#a5693a', DARK = '#6d4025', ease = k => 1 - (1 - k) ** 3;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const cube = (b, c, x, y, z, w, h, d) => b.add(new T.BoxGeometry(w, h, d), c, { p: [x, y, z] }); // กล่องเหลี่ยม ใช้กับของที่ซ้ำเยอะ
  const ring = (b, c, x, y, z, r, t, rot = [PI / 2, 0, 0], arc = PI * 2) => b.add(new T.TorusGeometry(r, t, 8, 36, arc), c, { p: [x, y, z], r: rot });
  const rnd = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const mix = (a, b, k) => '#' + new T.Color(a).lerp(new T.Color(b), k).getHexString();

  function stool(b, x, z, c, leg, y = 0) { b.as('wood').cyl(leg, x, y + 0.2, z, 0.07, 0.2, 0.4, undefined, 14); b.as('cloth').cyl(c, x, y + 0.42, z, 0.36, 0.33, 0.12, undefined, 24); b.as('steel'); ring(b, GOLD, x, y + 0.37, z, 0.34, 0.022); }
  function tableB(b, x, z, s, y = 0) { // โต๊ะกลมสองที่นั่ง หน้าโต๊ะสูง 0.86
    const seat = ['#d9553f', '#3d6fd0', '#e7a6b8'][s]; for (const k of [-1, 1]) stool(b, x + k * 1.12, z, seat, DARK, y);
    if (s === 0) { b.as('wood').cyl('#c98a4d', x, y + 0.8, z, 0.76, 0.76, 0.1, undefined, 30).cyl(DARK, x, y + 0.4, z, 0.1, 0.13, 0.75).cyl(DARK, x, y + 0.04, z, 0.4, 0.46, 0.08, undefined, 24); ring(b, '#8a5730', x, y + 0.8, z, 0.76, 0.035); }
    else if (s === 1) { b.as('cloth').cyl('#fffaf0', x, y + 0.8, z, 0.78, 0.78, 0.1, undefined, 32); b.add(new T.CylinderGeometry(0.79, 0.92, 0.5, 32, 1, true), (px, py, pz) => (Math.floor((Math.atan2(pz - z, px - x) + PI) * 16 / (2 * PI) + 0.01) % 2 ? '#e0523f' : '#fffaf0'), { p: [x, y + 0.56, z] }); b.as('wood').cyl(DARK, x, y + 0.2, z, 0.12, 0.3, 0.4); ring(b.as('cloth'), '#e0523f', x, y + 0.855, z, 0.58, 0.02); }
    else { b.as('stone').cyl('#fbf6f2', x, y + 0.81, z, 0.78, 0.74, 0.1, undefined, 36); b.as('steel').cyl(GOLD, x, y + 0.4, z, 0.06, 0.06, 0.75).cyl(GOLD, x, y + 0.04, z, 0.38, 0.44, 0.06, undefined, 28); ring(b, GOLD, x, y + 0.8, z, 0.77, 0.022); }
  }
  function pot(b, x, z, h, c, seed = 7) { // ไม้กระถาง
    const r = rnd(seed); b.as('china').cyl(c, x, 0.28, z, 0.34, 0.24, 0.56, undefined, 24); ring(b, c, x, 0.55, z, 0.33, 0.045); b.as('plain').cyl('#5a3a26', x, 0.54, z, 0.3, 0.3, 0.04);
    b.as('leaf'); for (let i = 0; i < 24; i++) { const a = i * 2.4, k = 0.35 + r() * 0.85, l = h * (0.45 + r() * 0.5); b.ball(['#4c7f3e', '#6a9348', '#376a38'][i % 3], x + Math.cos(a) * 0.34 * k, 0.55 + l * 0.5, z + Math.sin(a) * 0.34 * k, 0.022, l * 0.52, 0.12, [Math.sin(a) * 0.5 * k, -a, -Math.cos(a) * 0.5 * k]); }
  }
  /* ตัวปั้นของฉากนี้: หลอดไฟเปล่งแสงจริง และก้อนใบไม้กลายเป็นพุ่มใบเล็ก ๆ (ภาพย่อในเมนูยังใช้ CP.Builder ธรรมดา) */
  class RB extends CP.Builder {
    as(name, dir) { this.lf = name === 'leaf'; return super.as(name === 'glow' ? 'lamp' : name, dir); }
    bush(c, x, y, z, rx, ry, rz, n) { (this.fol = this.fol || []).push([x, y, z, rx, ry, rz, c, Math.round(n * (CP.LITE ? 0.6 : 1))]); super.ball(mix(c, '#1c2f14', 0.6), x, y, z, rx * 0.66, ry * 0.66, rz * 0.66); return this; }
    ball(c, x, y, z, rx, ry = rx, rz = rx, r) { return this.lf && !r && Math.max(rx, ry, rz) > 0.1 ? this.bush(leafy(c), x, y, z, rx, ry, rz, 26 + rx * 90) : super.ball(c, x, y, z, rx, ry, rz, r); }
  }
  const leafy = c => mix(c, '#58752f', 0.5);
  function tree(b, x, z, s, c) { // ลำต้นมีกิ่ง ทรงพุ่มเป็นใบจริง
    const r = rnd(Math.abs(x * 31 + z * 17 | 0) + 5); b.as('bark').add(new T.CylinderGeometry(0.1 * s, 0.24 * s, 1.9 * s, 12, 5), '#7d6650', { p: [x, 0.85 * s, z] }); for (let i = 0; i < 6; i++) b.cyl('#7d6650', x + Math.cos(i * 1.05) * 0.34 * s, 0.02, z + Math.sin(i * 1.05) * 0.34 * s, 0.05 * s, 0.09 * s, 0.6 * s, [Math.sin(i * 1.05) * 1.25, 0, -Math.cos(i * 1.05) * -1.25], 7);
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + r(), l = 0.95 * s, k = 0.62; b.cyl('#75604b', x + Math.cos(a) * l * 0.28, 1.95 * s, z + Math.sin(a) * l * 0.28, 0.035 * s, 0.075 * s, l, [Math.sin(a) * k, 0, -Math.cos(a) * k], 8); }
    for (let i = 0; i < 9; i++) { const a = i * 2.4, q = i ? 0.42 + r() * 0.36 : 0; b.bush(mix(leafy(c), i % 2 ? '#3a5a26' : '#8a9a3c', 0.35 * r()), x + Math.cos(a) * q * s, (2 + r() * 1.05) * s, z + Math.sin(a) * q * s, (0.52 + r() * 0.24) * s, (0.42 + r() * 0.2) * s, (0.52 + r() * 0.22) * s, 120); }
  }
  const BLADE = new T.ConeGeometry(0.028, 1, 3).translate(0, 0.5, 0);
  function tuft(b, x, z, s, c = '#6fae4a') { b.as('plain'); for (let i = 0; i < 13; i++) { const a = i * 2.4 + x, k = 0.12 + (i % 5) * 0.11; b.add(BLADE, mix(leafy(c), '#b9ab5a', (i % 4) * 0.16), { p: [x + Math.cos(a) * 0.09 * s, -0.08, z + Math.sin(a) * 0.09 * s], r: [Math.sin(a) * k, 0, -Math.cos(a) * k], s: [s, (0.34 + (i % 3) * 0.1) * s, s] }); } }
  function pane(b, x, y, z, w, h, arch) { // กระจกมองเห็นสวนข้างนอก
    const q = (px, py) => { const v = (py - y) / h + 0.5, t = 0.42 + 0.1 * Math.sin(px * 3.1) + 0.05 * Math.sin(px * 9.7 + 1) + 0.03 * Math.sin(px * 23); return v > t ? mix('#dfeaf0', '#8fbbe0', Math.min(1, (v - t) * 1.1)) : mix('#8fa35c', '#3f5a2c', Math.min(1, (t - v) * 2.6 + 0.2 * Math.sin(px * 31 + py * 27))); };
    b.as('sky').add(new T.PlaneGeometry(w, h, 26, 22), q, { p: [x, y, z] }); if (arch) b.add(new T.CircleGeometry(w / 2, 28, 0, PI), q, { p: [x, y + h / 2, z] });
  }
  const words = (text, w, h, paint) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const go = () => { g.clearRect(0, 0, w, h); paint(g, w, h, text); t.needsUpdate = true; }; go(); if (document.fonts) document.fonts.load(`700 100px Mitr`).then(go, () => 0); return t; };

  /* ---------- ชิ้นส่วนของร้าน: id ตรงกับ CP.TASKS, s = แบบที่เลือก, r = Resto ---------- */
  const PART = {
    floor(b, s) {
      if (s === 0) b.as('deck', 0).box('#d19a5e', 0, -0.1, -0.5, 16.4, 0.2, 9.2, 0.04);
      else { const n = s === 1 ? 1 : 2; b.as('marble'); for (let x = -8; x < 8; x += n) for (let z = -5; z < 4; z += n) { const d = Math.min(n, 4 - z), q = (x / n + (z + 5) / n) % 2; cube(b, s === 1 ? (q ? '#efe6d8' : '#9a4a38') : ['#ecdcd6', '#d3ddd8'][Math.abs(q)], x + n / 2, -0.1, z + d / 2, n - 0.03, 0.2, d - 0.03); } cube(b.as('grit'), '#8d8378', 0, -0.13, -0.5, 16.2, 0.2, 9.1); }
      b.as('wood').box(DARK, 0, -0.09, 4.14, 16.7, 0.24, 0.22, 0.05).box(DARK, -8.28, -0.09, -0.5, 0.2, 0.24, 9.4, 0.05).box(DARK, 8.28, -0.09, -0.5, 0.2, 0.24, 9.4, 0.05);
    },
    stove(b) { // เตาถ่านก่ออิฐกับกระทะใบแรก
      const x = -5.4, z = -3.9; b.as('grit').box('#9a8474', x, 0.42, z, 1.5, 0.84, 1.1, 0.03).box('#f3e3cb', x, 0.88, z, 1.64, 0.12, 1.22, 0.05); for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) b.box(['#a9583f', '#8d4531', '#b76a4c'][(i * 2 + k) % 3], x - 0.56 + k * 0.37 + (i % 2) * 0.05, 0.18 + i * 0.23, z + 0.55, 0.33, 0.19, 0.06, 0.02);
      b.as('plain').box('#2b1a1e', x, 0.3, z + 0.565, 0.62, 0.42, 0.07, 0.1); b.as('glow').ball('#ff8a2a', x, 0.2, z + 0.58, 0.22, 0.09, 0.05); b.as('iron').cyl('#3b3a42', x, 1.02, z, 0.5, 0.3, 0.18, undefined, 28); ring(b, '#55545e', x, 1.11, z, 0.5, 0.03); b.cyl('#3b3a42', x + 0.75, 1.1, z, 0.035, 0.035, 0.55, [0, 0, PI / 2]);
    },
    table(b, s) { tableB(b, -3.2, 1, s); },
    tables(b, s, r) { const k = r.style('table'); for (const [x, z] of [[2.6, 1.5], [-5.7, 3], [2.4, -1.2]]) tableB(b, x, z, k); },
    walls(b, s) {
      const C = ['#efe2c8', '#b9a897', '#a9c7b6'][s], P = ['#c98a4d', '#8a3f2e', '#ffffff'][s], H = 4.4, side = (x, f) => { f(x); };
      b.as('plaster').box(C, 0, H / 2, -5.15, 16.6, H, 0.3, 0.04); for (const x of [-8.15, 8.15]) b.box(C, x, H / 2, -0.75, 0.3, H, 9.2, 0.04);
      if (s === 1) { b.as('grit'); const r = rnd(9), brick = () => ['#a5553c', '#8f4631', '#b5684a', '#7d3f30'][r() * 4 | 0]; for (let j = 0; j < 14; j++) { for (let i = 0; i < 22; i++) cube(b, brick(), -7.85 + i * 0.75 - (j % 2) * 0.2 + 0.1, 0.17 + j * 0.31, -4.99, 0.7, 0.26, 0.06); for (const x of [-7.99, 7.99]) for (let i = 0; i < 12; i++) cube(b, brick(), x, 0.17 + j * 0.31, -4.6 + i * 0.75 - (j % 2) * 0.2, 0.06, 0.26, 0.7); } }
      else { b.as(s ? 'paint' : 'wood'); const q = mix(P, '#2a1a10', s ? 0.35 : 0.6); cube(b, q, 0, 0.62, -4.99, 16, 1.16, 0.04); for (const x of [-7.99, 7.99]) cube(b, q, x, 0.62, -0.6, 0.04, 1.16, 8.6); for (let i = 0; i < 21; i++) b.box(P, -7.8 + i * 0.78, 0.62, -4.96, 0.7, 1.16, 0.08, 0.03); for (const x of [-7.96, 7.96]) for (let i = 0; i < 11; i++) b.box(P, x, 0.62, -4.5 + i * 0.78, 0.08, 1.16, 0.7, 0.03); }
      b.as('wood'); const t = s === 2 ? '#e9f7f0' : DARK; b.box(t, 0, 1.26, -4.94, 16, 0.12, 0.14, 0.03).box(t, 0, H, -5.1, 16.8, 0.22, 0.5, 0.05); for (const x of [-1, 1]) b.box(t, x * 7.94, 1.26, -0.6, 0.14, 0.12, 8.8, 0.03).box(t, x * 8.1, H, -0.6, 0.5, 0.22, 9.2, 0.05).box(t, x * 8.15, H / 2, 3.9, 0.46, H, 0.46, 0.06);
    },
    roof(b, s) { // หลังคาฝั่งหลัง หันลาดมาทางกล้อง มีต่อชั้นสองเมื่อไรขยับขึ้นตาม
      const c = ['#b8593c', '#f4efe6', '#5d8f80'][s], d = ['#96452f', '#c24a3a', '#457266'][s], tilt = 0.62;
      for (let j = 0; j < 6; j++) for (let i = 0; i < 34; i++) { const y = 4.62 + j * 0.2, z = -3.95 - j * 0.28; if (s === 1) { if (i < 24) b.as('cloth').box(i % 2 ? c : d, -8.35 + i * 0.726, y, z, 0.74, 0.06, 0.4, 0.02, [tilt, 0, 0]); } else b.as('grit').add(new T.CylinderGeometry(0.27, 0.27, 0.42, 10, 1, false, -PI / 2, PI), (i + j) % 3 ? c : d, { p: [-8.5 + i * 0.515, y - 0.12, z], r: [tilt - PI / 2, 0, 0], s: [1, 1, 0.62] }); }
      if (s === 1) for (let i = 0; i < 24; i++) b.as('cloth').ball(i % 2 ? c : d, -8.35 + i * 0.726, 4.5, -3.77, 0.36, 0.2, 0.05);
      b.as('wood').box(DARK, 0, 4.5, -4.7, 17.2, 0.12, 1.4, 0.04); b.as('steel').box(s === 1 ? '#fff6e0' : GOLD, 0, 5.72, -5.4, 17.6, 0.2, 0.26, 0.09); for (const x of [-8.8, 8.8]) b.ball(GOLD, x, 5.8, -5.4, 0.2);
    },
    lamps(b) { for (const x of [-4.6, 0, 4.6]) { b.as('wood').box(DARK, x, 4.42, -1.4, 0.2, 0.2, 7.2, 0.04); for (const z of x ? [-1.4, 1.4] : [-2.6]) { b.as('iron').cyl('#3a3134', x, 3.85, z, 0.015, 0.015, 1); b.as('paint').add(new T.SphereGeometry(0.4, 24, 12, 0, PI * 2, 0, PI / 2), '#e8694a', { p: [x, 3.12, z], s: [1, 0.85, 1] }); b.as('glow').ball('#fff2c4', x, 3.08, z, 0.17); } } },
    kitchen(b, s) {
      const base = ['#b9793f', '#cfd6dc', '#ffffff'][s], top = ['#fff3dc', '#eef2f5', '#fff8ec'][s], m = ['wood', 'steel', 'china'][s];
      const unit = (x, z, w, d) => { b.as(m).box(base, x, 0.5, z, w, 1, d, 0.05); b.as('marble').box(top, x, 1.04, z, w + 0.14, 0.12, d + 0.14, 0.04); }; unit(-2.7, -4.3, 3, 0.9); unit(-7.2, -4.3, 0.9, 0.9); unit(-3.9, -2.55, 5.4, 0.8);
      for (let i = 0; i < 7; i++) { const x = -6.2 + i * 0.77; if (s === 2) for (let j = 0; j < 3; j++) cube(b.as('china'), (i + j) % 2 ? '#4f8fd0' : '#ffffff', x, 0.2 + j * 0.31, -2.14, 0.72, 0.28, 0.04); else { b.as(m).box(s ? '#dfe5ea' : '#cf9152', x, 0.5, -2.13, 0.68, 0.78, 0.05, 0.03); b.as('steel').box(s ? '#8b98a5' : GOLD, x, 0.78, -2.08, 0.26, 0.04, 0.05, 0.02); } }
      b.as('iron').cyl('#474650', -3, 1.16, -4.3, 0.34, 0.34, 0.1, undefined, 26).cyl('#474650', -2, 1.16, -4.3, 0.34, 0.34, 0.1, undefined, 26); b.as('enamel').cyl('#e0523f', -3, 1.4, -4.3, 0.32, 0.3, 0.42, undefined, 26); ring(b, '#fff0dc', -3, 1.6, -4.3, 0.32, 0.03); b.as('steel').cyl('#e8edf2', -2, 1.33, -4.3, 0.33, 0.24, 0.2, undefined, 26);
      b.as('wood').box('#d99a55', -5.4, 1.13, -2.5, 0.9, 0.07, 0.55, 0.03); b.as('juicy').ball('#e8352a', -5.6, 1.26, -2.5, 0.12).ball('#e8352a', -5.36, 1.26, -2.42, 0.12); b.as('leaf').ball('#7cc95a', -5.12, 1.28, -2.55, 0.16, 0.13, 0.16);
    },
    shelf(b) { // ราวแขวนหม้อทองแดง
      b.as('wood').box(DARK, -4.4, 3.25, -4.75, 5, 0.12, 0.5, 0.03); b.as('steel').cyl(GOLD, -4.4, 2.82, -4.55, 0.03, 0.03, 4.8, [0, 0, PI / 2]); for (const x of [-6.7, -2.1]) b.box(GOLD, x, 3.02, -4.6, 0.05, 0.42, 0.05, 0.01);
      for (let i = 0; i < 6; i++) { const x = -6.3 + i * 0.76, r = 0.2 + (i * 7 % 4) * 0.03; b.as('steel').cyl('#d98246', x, 2.35, -4.5, r, r * 0.92, 0.14, [PI / 2, 0, 0], 24).box('#b5672f', x, 2.64, -4.5, 0.045, 0.36, 0.03, 0.01); ring(b, '#f0a869', x, 2.35, -4.43, r, 0.018, [0, 0, 0]); }
      for (let i = 0; i < 9; i++) b.as(i % 3 ? 'china' : 'glow').cyl(['#ffcf5a', '#e86a4a', '#8fd0a0', '#fff6e6'][i % 4], -6.6 + i * 0.55, 3.48, -4.72, 0.15, 0.13, 0.34 - (i % 2) * 0.08, undefined, 18);
    },
    cake(b, s) {
      const c = ['#ff9ec4', '#9a6236', '#fff6e6'][s], m = ['paint', 'wood', 'china'][s], x = 2.4, z = -4.1; b.as(m).box(c, x, 0.4, z, 2.5, 0.8, 1, 0.07); b.as('steel').box(s ? GOLD : '#fff', x, 0.8, z, 2.6, 0.06, 1.08, 0.02); b.as('china').box('#fffaf4', x, 1.3, z - 0.06, 2.3, 0.05, 0.74, 0.02);
      b.as('steel'); for (const i of [-1, 1]) for (const k of [-1, 1]) b.box(s ? GOLD : '#fff', x + i * 1.2, 1.28, z + k * 0.46, 0.06, 0.96, 0.06, 0.02); b.as(m).box(c, x, 1.8, z, 2.6, 0.12, 1.08, 0.05); b.as('cloth'); for (let i = 0; i < 8; i++) b.ball(i % 2 ? '#ffffff' : ['#ff7fb0', '#d9553f', GOLD][s], x - 1.13 + i * 0.323, 1.76, z + 0.55, 0.165, 0.13, 0.04);
    },
    window(b, s) { for (const [x, w] of [[5.4, 2.1], [0, 1.5]]) { const y = s === 0 ? 2.45 : 2.75, h = s === 0 ? 1.5 : 2.1, F = ['#fff6e6', DARK, GOLD][s]; pane(b, x, y, -4.93, w, h, s === 0); b.as('wood');
      if (s === 2) { const C = ['#ff8a7a', '#ffd35c', '#7fd6a8', '#7fbdf5', '#c79bf0']; b.as('gloss'); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) cube(b, C[(i * 3 + j * 2) % 5], x - w / 2 + (i + 0.5) * w / 4, y - h / 2 + (j + 0.5) * h / 5, -4.92, w / 4 - 0.05, h / 5 - 0.05, 0.03); b.as('steel'); }
      else b.box(F, x, y, -4.89, 0.07, h, 0.06, 0.02).box(F, x, y, -4.89, w, 0.07, 0.06, 0.02);
      for (const k of [-1, 1]) b.box(F, x + k * w / 2, y, -4.88, 0.14, h + 0.14, 0.14, 0.03); b.box(F, x, y - h / 2 - 0.04, -4.82, w + 0.4, 0.14, 0.3, 0.04); if (s === 0) ring(b, F, x, y + h / 2, -4.88, w / 2, 0.07, [0, 0, 0], PI); else b.box(F, x, y + h / 2 + 0.04, -4.86, w + 0.24, 0.16, 0.18, 0.04);
      b.as('leaf'); for (let i = 0; i < 6; i++) b.ball(['#58b45a', '#3f9a4c'][i % 2], x - w / 2 + 0.2 + i * (w - 0.4) / 5, y - h / 2 + 0.1, -4.72, 0.14, 0.12, 0.1); b.as('juicy'); for (let i = 0; i < 5; i++) b.ball(['#ff7a8a', '#ffd35c'][i % 2], x - w / 2 + 0.3 + i * (w - 0.6) / 4, y - h / 2 + 0.2, -4.66, 0.065); } },
    plants(b) { pot(b, -7.3, 1.7, 1.5, '#fff6e6', 11); pot(b, 7.3, 3.5, 1.3, '#e8694a', 23); pot(b, 4.1, -4.5, 1.1, '#5f9fd0', 37); b.as('wood').box(DARK, -7.86, 3.1, 1.6, 0.3, 0.08, 1.6, 0.02); b.as('leaf'); for (let i = 0; i < 9; i++) b.ball(i % 2 ? '#58b45a' : '#3f9a4c', -7.72, 3.1 - (i % 3) * 0.28, 0.95 + i * 0.17, 0.12, 0.2, 0.13); },
    bar(b, s) {
      const c = ['#e2b679', '#3a3640', '#2f86b5'][s], top = ['#f6dcae', '#6b6573', '#e9fbff'][s]; b.as(s ? 'marble' : 'wood').box(c, 6.55, 0.56, -2, 0.9, 1.12, 3.7, 0.06); b.box(top, 6.4, 1.17, -2, 1.3, 0.12, 3.9, 0.04); b.as('steel').cyl(GOLD, 5.95, 0.3, -2, 0.035, 0.035, 3.6, [PI / 2, 0, 0]);
      if (s === 2) for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) b.as('china').ball((i + j) % 2 ? '#7fd6e8' : '#ffffff', 6.09, 0.25 + j * 0.3, -3.6 + i * 0.4 + (j % 2) * 0.2, 0.05, 0.17, 0.19);
      for (const z of [-3.3, -2, -0.7]) stool(b, 5.2, z, ['#c04a3a', GOLD, '#ffffff'][s], DARK);
      b.as('wood').box(DARK, 7.8, 2.4, -2, 0.36, 0.08, 3.4, 0.02).box(DARK, 7.8, 3.2, -2, 0.36, 0.08, 3.4, 0.02); b.as('gloss'); for (let i = 0; i < 14; i++) { const y = i < 7 ? 2.44 : 3.24, z = -3.5 + (i % 7) * 0.5, q = ['#3f9a4c', '#c0392b', '#f2c14a', '#5f9fd0', '#8a4fd0'][i * 3 % 5]; b.cyl(q, 7.78, y + 0.2, z, 0.1, 0.1, 0.4, undefined, 14).cyl(q, 7.78, y + 0.48, z, 0.035, 0.07, 0.2, undefined, 12); }
      b.as('gloss').box('#cfeefa', 6.7, 1.42, -2, 0.5, 0.36, 2.2, 0.08); b.as('juicy'); for (let i = 0; i < 6; i++) b.ball(['#ff8a6a', '#ffb0a0', '#e84a3a'][i % 3], 6.55, 1.34, -2.8 + i * 0.32, 0.24, 0.07, 0.12);
    },
    terrace(b, s) {
      b.as('deck', 1).box('#c89058', -5, -0.1, 7.1, 5.6, 0.2, 5, 0.04).box('#c89058', 5, -0.1, 7.1, 5.6, 0.2, 5, 0.04);
      for (const x of [-5, 5]) { const z = 6.9, C = [['#e0523f', '#fffaf0'], ['#2f86b5', '#e9fbff'], ['#c9a45c', '#b18a45']][s]; tableB(b, x, z, 0); const u = z - 1.15; b.as('paint').cyl(DARK, x, 0.08, u, 0.3, 0.36, 0.16); CP.parasol(b, x, 2.8, u, { R: 1.55, H: 0.6, n: s === 2 ? 28 : 10, c: C, thatch: s === 2, drop: 0.18, thick: 0.05, pole: s === 2 ? '#8a6238' : '#f4ede0', mat: s === 2 ? 'wood' : 'paint' }); }
      for (const x of [-7.6, 7.6]) { b.as('wood').box('#a5693a', x, 0.28, 7.1, 0.45, 0.56, 4.6, 0.05); b.as('leaf'); for (let i = 0; i < 12; i++) b.ball(i % 2 ? '#58b45a' : '#3f9a4c', x + (i % 3 - 1) * 0.08, 0.68, 5 + i * 0.38, 0.27, 0.25, 0.27); b.as('juicy'); for (let i = 0; i < 9; i++) b.ball(['#ff7a8a', '#ffffff', '#ffd35c'][i % 3], x - Math.sign(x) * 0.18, 0.86, 5.1 + i * 0.5, 0.075); }
    },
    fairy(b) {
      const P = [[-7.9, 4.2, 4], [-7.9, 3.4, 9.4], [0, 3.9, 9.9], [7.9, 3.4, 9.4], [7.9, 4.2, 4]], C = ['#ffd35c', '#ff8a7a', '#8fe0c0', '#9fc8ff', '#ffb0e0']; b.as('wood'); for (const [x, y, z] of [P[1], P[3]]) b.cyl('#fff6e6', x, y / 2, z, 0.07, 0.09, y);
      let n = 0; for (let k = 0; k < 4; k++) if (k === 0 || k === 3) for (let i = 1; i < 12; i++) { const f = i / 12, q = a => P[k][a] + (P[k + 1][a] - P[k][a]) * f, y = q(1) - Math.sin(f * PI) * 0.55; b.as('glow').ball(C[n++ % 5], q(0), y, q(2), 0.085, 0.11, 0.085); }
      for (let i = 1; i < 32; i++) { const f = i / 32, y = 3.4 - Math.abs(Math.sin(f * PI * 2)) * 0.6; b.as('glow').ball(C[n++ % 5], -7.9 + 15.8 * f, y, 9.4, 0.085, 0.11, 0.085); }
    },
    art(b) { b.as('steel').box(GOLD, -1.35, 2.85, -4.9, 0.95, 1.2, 0.1, 0.05).box(GOLD, 2.4, 2.95, -4.9, 2.1, 1.35, 0.1, 0.05).box(GOLD, 7.1, 3, -4.9, 0.8, 1, 0.1, 0.05); },
    music(b, s) {
      const c = ['#2a2730', '#fffaf2', '#c8372d'][s], x = 6, z = 2.5; b.as('wood').cyl('#c98a4d', x, 0.09, z, 1.55, 1.62, 0.18, undefined, 40); b.as('steel'); ring(b, GOLD, x, 0.17, z, 1.56, 0.035);
      b.as('gloss').box(c, x + 0.45, 0.92, z - 0.1, 0.95, 0.42, 1.7, 0.08).ball(c, x + 0.75, 0.92, z - 0.55, 0.62, 0.205, 0.55).box(c, x + 0.75, 1.52, z - 0.25, 0.06, 1, 1.4, 0.03, [0, 0, -0.5]); b.as('wood'); for (const [i, k] of [[0.1, -0.8], [0.1, 0.65], [1, -0.5]]) b.cyl(c, x + i, 0.45, z + k, 0.05, 0.07, 0.6);
      b.as('china').box('#ffffff', x - 0.1, 0.99, z - 0.1, 0.32, 0.05, 1.5, 0.02); b.as('plain'); for (let i = 0; i < 9; i++) cube(b, '#1f1c22', x - 0.02, 1.03, z - 0.74 + i * 0.16, 0.18, 0.04, 0.06); b.as('cloth').cyl('#d9553f', x - 0.85, 0.55, z - 0.1, 0.3, 0.3, 0.12, undefined, 22); b.as('steel').cyl(GOLD, x - 0.85, 0.36, z - 0.1, 0.05, 0.12, 0.36);
    },
    hearth(b, s) {
      const c = ['#c8644a', '#fbf6f2', '#8a5730'][s], x = -7.6, z = -0.7; b.as(['bricks', 'marble', 'wood'][s]).box(c, x, 0.75, z - 0.75, 0.7, 1.5, 0.5, 0.05).box(c, x, 0.75, z + 0.75, 0.7, 1.5, 0.5, 0.05).box(c, x, 1.4, z, 0.7, 0.4, 2, 0.05).box(c, x - 0.12, 3, z, 0.42, 2.8, 1.3, 0.06); b.as('wood').box(s === 1 ? GOLD : DARK, x + 0.08, 1.7, z, 0.95, 0.16, 2.4, 0.05);
      b.as('plain').box('#241518', x - 0.2, 0.62, z, 0.3, 1.24, 1.1, 0.02); b.as('stone').box('#7d6a66', x + 0.35, 0.05, z, 1.1, 0.1, 2.3, 0.03); b.as('wood').cyl('#6d4025', x + 0.12, 0.2, z - 0.05, 0.1, 0.1, 0.8, [PI / 2, 0, 0.2]).cyl('#7d4b2c', x + 0.16, 0.34, z + 0.05, 0.09, 0.09, 0.7, [PI / 2, 0, -0.3]); b.as('glow').ball('#ff7a1f', x + 0.12, 0.3, z, 0.12, 0.1, 0.36);
      b.as('china').cyl('#5f9fd0', x + 0.1, 1.95, z - 0.8, 0.12, 0.09, 0.34).cyl('#ffd35c', x + 0.1, 1.95, z + 0.8, 0.12, 0.09, 0.34); b.as('gloss').ball('#f3e3cb', x + 0.12, 2.02, z, 0.09, 0.24, 0.24);
    },
    rug(b, s) { const [a, c, d] = [['#b9303a', GOLD, '#7f1f2c'], ['#2f4fa0', '#f3e3cb', '#1f3370'], ['#4f9a5a', '#f6e7b0', '#2f6f42']][s]; b.as('cloth').box(a, 0, 0.02, 2.5, 4.4, 0.05, 2.7, 0.02).box(d, 0, 0.03, 2.5, 3.8, 0.05, 2.1, 0.02).box(a, 0, 0.04, 2.5, 3.5, 0.05, 1.8, 0.02); for (let i = 0; i < 12; i++) { const q = i * PI / 6; b.ball(c, Math.cos(q) * 1.15, 0.065, 2.5 + Math.sin(q) * 0.6, 0.16, 0.012, 0.08, [0, -q, 0]); } b.ball(c, 0, 0.065, 2.5, 0.36, 0.014, 0.3); for (let i = 0; i < 23; i++) for (const k of [-1, 1]) cube(b, c, k * 2.24, 0.02, 1.23 + i * 0.115, 0.1, 0.03, 0.05); },
    chandelier(b, s) {
      const z = 0.8, c = [GOLD, '#d98246', '#fff6e6'][s]; b.as('wood').box(DARK, 0, 4.42, -0.4, 0.2, 0.2, 5, 0.04); b.as('steel').cyl(c, 0, 3.95, z, 0.03, 0.03, 0.9); for (const [r, y, n] of [[0.95, 3.35, 10], [0.55, 3.68, 6]]) { ring(b.as('steel'), c, 0, y, z, r, 0.04); for (let i = 0; i < n; i++) { const q = i * PI * 2 / n, x = Math.cos(q) * r, k = z + Math.sin(q) * r; if (s === 1) b.as('steel').cyl('#d98246', x, y - 0.12, k, 0.16, 0.13, 0.1, undefined, 18); if (s === 2) for (let j = 0; j < 5; j++) b.as('gloss').ball(['#ffb0c8', '#ffe9a0', '#bfe5ff'][i % 3], x + Math.cos(j * 1.257) * 0.09, y + 0.02, k + Math.sin(j * 1.257) * 0.09, 0.075, 0.04, 0.075); b.as('china').cyl('#fffaf0', x, y + 0.13, k, 0.035, 0.035, 0.2, undefined, 10); b.as('glow').ball('#fff0b8', x, y + 0.29, k, 0.05, 0.085, 0.05); if (s === 0) for (let j = 0; j < 3; j++) b.as('gloss').ball('#e4f6ff', x, y - 0.12 - j * 0.12, k, 0.045 - j * 0.008, 0.06, 0.045 - j * 0.008); } }
      b.as('gloss').ball(s === 1 ? '#f0a869' : '#ffe9bd', 0, 3.12, z, 0.16, 0.22, 0.16);
    },
    loft(b, s, r) {
      const w = r.style('walls'), C = ['#efe2c8', '#a65d44', '#a9c7b6'][w], y = 4.42; b.as(w === 1 ? 'bricks' : 'plaster').box(C, 0, y + 1.6, -5.15, 16.6, 3.2, 0.3, 0.04); for (const x of [-8.15, 8.15]) b.box(C, x, y + 1.6, -3.9, 0.3, 3.2, 2.6, 0.04);
      b.as('deck', 0).box('#d19a5e', 0, y + 0.05, -3.75, 16.2, 0.2, 2.6, 0.04); b.as('wood').box(DARK, 0, y, -2.45, 16.4, 0.36, 0.18, 0.05); b.as('steel').box(GOLD, 0, y + 0.95, -2.5, 16, 0.09, 0.11, 0.04); for (let i = 0; i <= 40; i++) b.cyl(GOLD, -7.9 + i * 0.395, y + 0.55, -2.5, 0.025, 0.025, 0.75, undefined, 8);
      for (const x of [-6, -2, 2, 6]) { pane(b, x, y + 1.65, -4.93, 1.5, 1.4, true); b.as('steel').box(GOLD, x, y + 1.65, -4.89, 0.06, 1.4, 0.05, 0.02); ring(b, GOLD, x, y + 2.35, -4.89, 0.75, 0.05, [0, 0, 0], PI); for (const k of [-1, 1]) b.box(GOLD, x + k * 0.75, y + 1.65, -4.89, 0.09, 1.44, 0.08, 0.02); b.box(GOLD, x, y + 0.93, -4.87, 1.7, 0.09, 0.14, 0.03); }
      tableB(b, -4, -3.7, 2, y + 0.15); tableB(b, 4, -3.7, 2, y + 0.15); for (const x of [-7, 0, 7]) { b.as('china').cyl('#fff6e6', x, y + 0.4, -3.9, 0.26, 0.2, 0.5, undefined, 20); b.as('leaf').ball('#3f9a4c', x, y + 1, -3.9, 0.36, 0.46, 0.36).ball('#58b45a', x + 0.12, y + 1.15, -3.75, 0.24, 0.3, 0.24); }
      for (const x of [-9.35, 9.35]) { // หอคอยโดมทองสองข้าง
        b.as(w === 1 ? 'bricks' : 'plaster').cyl(C, x, 4.2, -4.3, 1.12, 1.2, 8.4, undefined, 32); for (const h of [0.12, 4.4, 8.4]) { b.as('stone').cyl('#fff6e6', x, h, -4.3, 1.3, 1.34, 0.26, undefined, 32); ring(b.as('steel'), GOLD, x, h + 0.12, -4.3, 1.3, 0.04); }
        b.as('gloss').add(new T.SphereGeometry(1.2, 32, 14, 0, PI * 2, 0, PI / 2), GOLD, { p: [x, 8.5, -4.3], s: [1, 1.25, 1] }).cyl(GOLD, x, 10.35, -4.3, 0.03, 0.05, 1).ball(GOLD, x, 10, -4.3, 0.15); b.as('cloth').box('#ea3b2e', x + 0.36, 10.62, -4.3, 0.7, 0.4, 0.03, 0.01);
        for (const h of [2.2, 6.4]) { pane(b, x, h, -3.1, 0.8, 1.3, true); b.as('steel'); ring(b, GOLD, x, h + 0.65, -3.08, 0.4, 0.05, [0, 0, 0], PI); for (const k of [-0.4, 0, 0.4]) b.box(GOLD, x + k, h, -3.07, 0.07, 1.3, 0.06, 0.02); b.box(GOLD, x, h - 0.68, -3.05, 1, 0.1, 0.16, 0.03); }
      }
      for (let i = 0; i < 15; i++) { const q = i * 0.48 + 1.2; b.as('wood').box('#c98a4d', 4.3 + Math.cos(q) * 0.42, 0.28 + i * 0.29, -3.1 + Math.sin(q) * 0.42, 0.85, 0.07, 0.34, 0.02, [0, -q, 0]); b.as('steel').cyl(GOLD, 4.3 + Math.cos(q) * 0.8, 0.62 + i * 0.29, -3.1 + Math.sin(q) * 0.8, 0.02, 0.02, 0.68, undefined, 8); } b.as('steel').cyl(GOLD, 4.3, 2.3, -3.1, 0.06, 0.06, 4.6);
    },
    gate(b, s) {
      const c = ['#f2c14a', '#fff6e6', '#f6f1ec'][s], z = 4.7, r = rnd(51); for (const x of [-1.9, 1.9]) { b.as(s ? 'stone' : 'steel').box(c, x, 0.16, z, 0.72, 0.32, 0.72, 0.05).cyl(c, x, 1.55, z, 0.2, 0.24, 2.6, undefined, 24).box(c, x, 2.92, z, 0.62, 0.2, 0.62, 0.05); }
      b.as(s ? 'stone' : 'steel'); ring(b, c, 0, 2.95, z, 1.9, 0.14, [0, 0, 0], PI); if (s !== 1) { b.ball(GOLD, 0, 4.95, z, 0.24); for (let i = 1; i < 8; i++) { const q = i * PI / 8; b.as('glow').ball('#fff0b8', Math.cos(q) * 1.9, 2.95 + Math.sin(q) * 1.9, z + 0.17, 0.07); } }
      else { for (let i = 0; i < 70; i++) { const q = r() * PI, o = (r() - 0.5) * 0.34; b.as(i % 3 ? 'leaf' : 'juicy').ball(i % 3 ? ['#58b45a', '#3f9a4c'][i % 2] : ['#ff8ab0', '#ffffff', '#ffd35c'][i % 9 / 3 | 0], Math.cos(q) * (1.9 + o), 2.95 + Math.sin(q) * (1.9 + o), z + (r() - 0.5) * 0.4, i % 3 ? 0.17 : 0.12); } for (const x of [-1.9, 1.9]) for (let i = 0; i < 20; i++) { const q = i * 2.4; b.as('leaf').ball(i % 2 ? '#58b45a' : '#3f9a4c', x + Math.cos(q) * 0.24, 0.5 + i * 0.12, z + Math.sin(q) * 0.24, 0.13); } }
      b.as('cloth').box('#b9303a', 0, 0.02, 6.1, 2.3, 0.05, 3.6, 0.02).box(GOLD, -1.08, 0.03, 6.1, 0.08, 0.05, 3.6, 0.01).box(GOLD, 1.08, 0.03, 6.1, 0.08, 0.05, 3.6, 0.01); for (const x of [-1.55, 1.55]) for (const k of [5.9, 7.7]) { b.as('steel').cyl(GOLD, x, 0.5, k, 0.04, 0.04, 0.95).cyl(GOLD, x, 0.05, k, 0.18, 0.2, 0.07).ball(GOLD, x, 1.02, k, 0.08); }
    },
    board(b) { // กระดานดำตั้งพื้น
      for (const k of [-1, 1]) { b.as('wood').box('#a5693a', 2.5, 0.72, 9.3 + k * 0.24, 1.15, 1.5, 0.08, 0.04, [-k * 0.3, 0, 0]); b.as('plain').box('#2c4a40', 2.5, 0.75, 9.3 + k * 0.285, 0.95, 1.2, 0.05, 0.02, [-k * 0.3, 0, 0]); }
      b.as('plain'); for (let i = 0; i < 4; i++) { const y = 1.12 - i * 0.24, z = 9.3 + 0.325 + (0.75 - y) * 0.31; b.box(['#ffd75e', '#ffffff', '#ff9d8a', '#ffffff'][i], 2.5 - (i ? 0.1 : 0), y, z, [0.6, 0.55, 0.45, 0.5][i], 0.07, 0.02, 0.01, [-0.3, 0, 0]); } b.as('leaf').ball('#58b45a', 2.02, 1.5, 9.3, 0.16, 0.12, 0.14).ball('#ff7a8a', 2.16, 1.55, 9.36, 0.09);
    },
    scooter(b, s) { // รถส่งอาหาร หันหัวไปทางซ้าย
      const c = ['#e23b32', '#f5b52a', '#3f8fd8'][s], x = 10.8, z = 6.4; for (const k of [-0.95, 0.85]) { b.as('plain').add(new T.TorusGeometry(0.32, 0.12, 12, 28), '#2b2a30', { p: [x + k, 0.42, z] }); b.as('steel').cyl('#dfe5ea', x + k, 0.42, z, 0.2, 0.2, 0.12, [PI / 2, 0, 0], 20); }
      b.as('gloss').box(c, x - 0.1, 0.5, z, 1.1, 0.16, 0.5, 0.07).box(c, x + 0.62, 0.78, z, 0.95, 0.56, 0.56, 0.2).box(c, x - 0.72, 0.92, z, 0.18, 1, 0.56, 0.08, [0, 0, -0.28]).ball(c, x - 0.95, 0.72, z, 0.36, 0.16, 0.2); b.as('cloth').box('#4a2c22', x + 0.5, 1.12, z, 0.8, 0.16, 0.46, 0.08);
      b.as('steel').cyl('#dfe5ea', x - 0.62, 1.5, z, 0.04, 0.04, 0.86, [PI / 2, 0, 0]).ball('#fff2c4', x - 0.86, 1.34, z, 0.15); for (const k of [-1, 1]) { b.as('plain').cyl('#2b2a30', x - 0.62, 1.5, z + k * 0.42, 0.06, 0.06, 0.2, [PI / 2, 0, 0]); b.as('steel').cyl('#dfe5ea', x - 0.62, 1.66, z + k * 0.32, 0.02, 0.02, 0.3).ball('#eef6ff', x - 0.62, 1.86, z + k * 0.34, 0.04, 0.12, 0.12); }
      b.as('paint').box('#fffaf0', x + 1.05, 1.55, z, 0.8, 0.72, 0.8, 0.07).box(c, x + 1.05, 1.93, z, 0.86, 0.12, 0.86, 0.05); b.as('plain').ball('#ffcb2e', x + 1.05, 1.52, z + 0.4, 0.2, 0.2, 0.03);
    },
    balloon(b, s) { // บอลลูนผูกเชือกไว้หลังร้าน
      const P = [['#e5473a', '#fff6e6'], ['#3f8fd8', '#f5c445'], ['#e5473a', '#f59a2e', '#f8d648', '#58b45a', '#3f8fd8', '#8a5fd0']][s], x = -12.2, y = 7.4, z = -2.4;
      for (let i = 0; i < 12; i++) b.as('cloth').add(new T.SphereGeometry(2.3, 4, 22, i * PI / 6, PI / 6, 0, PI * 0.82), P[i % P.length], { p: [x, y, z], s: [1, 1.12, 1] }); b.as('cloth').cyl(P[0], x, y - 2.2, z, 1.24, 0.6, 0.55, undefined, 32); ring(b, P[0], x, y - 2.46, z, 0.6, 0.06);
      b.as('wood').box('#b9793f', x, y - 3.9, z, 1.1, 0.8, 1.1, 0.12).box(DARK, x, y - 3.5, z, 1.22, 0.14, 1.22, 0.06); for (const i of [-1, 1]) for (const k of [-1, 1]) b.cyl(DARK, x + i * 0.48, y - 2.95, z + k * 0.48, 0.025, 0.025, 1.1); b.cyl('#d8c3a0', x, y - 5.7, z, 0.03, 0.03, 3.2); b.as('stone').box('#b8b2a8', x, 0.18, z, 0.7, 0.36, 0.7, 0.08);
    },
    statue(b) { // ยายสีทองถือทัพพีบนแท่นหิน
      const x = -10.8, z = 6.2; b.as('stone').box('#f6efe6', x, 0.2, z, 2, 0.4, 2, 0.06).box('#fffaf4', x, 0.75, z, 1.5, 0.8, 1.5, 0.06).box('#f6efe6', x, 1.2, z, 1.72, 0.16, 1.72, 0.05); b.as('gloss'); const G = '#f0b93a', g = (...a) => b.ball(G, ...a);
      g(x, 1.98, z, 0.6, 0.7, 0.55); g(x, 2.86, z, 0.5, 0.46, 0.46); g(x, 2.74, z + 0.4, 0.26, 0.2, 0.2); for (const k of [-1, 1]) { g(x + k * 0.38, 3.2, z, 0.13, 0.13, 0.1); g(x + k * 0.28, 1.42, z + 0.18, 0.24, 0.16, 0.34); g(x + k * 0.58, 2.16 + (k > 0 ? 0.2 : 0), z + 0.12, 0.16, 0.36, 0.17, [0, 0, k * (k > 0 ? 2.2 : 0.5)]); ring(b, '#fff0b8', x + k * 0.19, 2.94, z + 0.45, 0.13, 0.025, [0, 0, 0]); }
      b.cyl(G, x, 3.36, z, 0.3, 0.27, 0.26, undefined, 24); for (let i = 0; i < 5; i++) g(x + Math.cos(i * 1.26) * 0.2, 3.58, z + Math.sin(i * 1.26) * 0.2, 0.2); b.cyl('#fff0b8', x + 0.86, 2.85, z + 0.14, 0.04, 0.04, 1.1).ball('#fff0b8', x + 0.86, 3.42, z + 0.14, 0.2, 0.17, 0.12); b.as('plain').box('#c9973a', x, 0.76, z + 0.77, 0.9, 0.34, 0.05, 0.03);
    },
    fountain(b) { const z = 9.4; b.as('stone').cyl('#f6efe6', 0, 0.2, z, 1.5, 1.6, 0.44, undefined, 40); ring(b, '#fffaf4', 0, 0.42, z, 1.42, 0.13); b.as('gloss').cyl('#58c4e0', 0, 0.4, z, 1.34, 1.34, 0.12, undefined, 36); b.as('stone').cyl('#f6efe6', 0, 0.75, z, 0.16, 0.24, 0.9).cyl('#fffaf4', 0, 1.16, z, 0.72, 0.3, 0.2, undefined, 32); b.as('gloss').cyl('#58c4e0', 0, 1.25, z, 0.62, 0.62, 0.06, undefined, 28); b.as('steel').ball(GOLD, 0, 1.5, z, 0.2, 0.24, 0.2).cyl(GOLD, 0, 1.75, z, 0.17, 0.1, 0.12); },
  };
  // จุดนั่งของแขก: [งานที่ต้องมี, x, y, z, มุมหัน]
  Object.assign(PART, CP.annex({ cube, ring, rnd, mix, tuft, GOLD, WOOD, DARK, stool }));
  const TWO = CP.shop2({ cube, ring, rnd, mix, pane, pot, tableB, stool, house, tree, GOLD, WOOD, DARK }); Object.assign(PART, TWO.parts);
  { const L = PART.lantern; PART.lantern = (b, s, r) => { L(b, s, r); if (!(r && r.icon)) for (const x of [-7.9, -1.95, 1.95, 7.9]) { b.as('wood').cyl('#6d4025', x, 1.95, 4.42, 0.05, 0.07, 3.95, undefined, 12); b.as('steel').ball(GOLD, x, 3.98, 4.42, 0.09); } }; PART.riverlight = b => { PART.fairy(b); b.as('wood'); for (const x of [-7.9, 7.9]) b.cyl('#fff6e6', x, 2.1, 4, 0.07, 0.09, 4.2); }; }
  const MOVE = { aquarium: [-9.05, 0, 2.1] }, DEP = { tables: ['table'], loft: ['walls'], u1: ['f2'], u2: ['f2'], u3: ['f2'], f2: ['u1', 'u2', 'u3'] }; // MOVE = ของที่ย้ายที่จากพิกัดเดิม, DEP = ชิ้นที่ต้องปั้นใหม่เมื่อชิ้นอื่นเปลี่ยน
  const SEAT = [['table', -4.32, 0.3, 1, PI / 2], ['table', -2.08, 0.3, 1, -PI / 2], ['tables', 1.48, 0.3, 1.5, PI / 2], ['tables', 3.72, 0.3, 1.5, -PI / 2], ['bar', 5.2, 0.3, -2, PI / 2], ['music', 5.12, 0.4, 2.4, PI / 2], ['terrace', -6.12, 0.3, 6.9, PI / 2], ['terrace', 6.12, 0.3, 6.9, -PI / 2], ['loft', -5.12, 4.87, -3.7, PI / 2], ['loft', 5.12, 4.87, -3.7, -PI / 2], ['tea', -6.62, 0.38, 10, PI / 2], ['tea', -4.78, 0.38, 10, -PI / 2], ['dine', -6.12, 0.3, 6.9, PI / 2], ['dine', 6.12, 0.3, 6.9, -PI / 2], ['bake', -6.72, 0.3, 1.4, PI / 2], ['seabar', 6.72, 0.3, 1.6, -PI / 2], ['balcony', 6.62, 4.68, -3, -PI / 2]];
  const PLATE = [['table', -3.2, 0.86, 1], ['tables', 2.6, 0.86, 1.5], ['tables', -5.7, 0.86, 3], ['tables', 2.4, 0.86, -1.2], ['bar', 6.05, 1.24, -2.6], ['bar', 6.05, 1.24, -1.4], ['terrace', -5, 0.86, 6.9], ['terrace', 5, 0.86, 6.9], ['loft', -4, 5.42, -3.7], ['loft', 4, 5.42, -3.7], ['dine', -5, 0.86, 6.9], ['dine', 5, 0.86, 6.9], ['bake', -5.6, 0.86, 1.4], ['seabar', 5.6, 0.86, 1.6], ['balcony', 5.5, 5.24, -3]];

  const prism = (w, h, d) => { // หลังคาจั่ว หันหน้าจั่วไปด้านข้าง
    const a = w / 2, e = d / 2, P = [[-a, 0, e, a, 0, e, a, h, 0, -a, h, 0], [a, 0, -e, -a, 0, -e, -a, h, 0, a, h, 0]], p = [], g = new T.BufferGeometry(); for (const q of P) for (const k of [0, 1, 2, 0, 2, 3]) p.push(q[k * 3], q[k * 3 + 1], q[k * 3 + 2]); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
  const gable = (w, h, d) => { const a = w / 2, e = d / 2, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([a, 0, e, a, 0, -e, a, h, 0, -a, 0, -e, -a, 0, e, -a, h, 0], 3)); g.computeVertexNormals(); return g; };
  function house(b, x, z, w, h, d, c, R, k, r) {
    b.as(k % 4 === 1 ? 'bricks' : 'plaster').box(c, x, h / 2 - 0.1, z, w, h, d, 0.03).add(gable(w, d * 0.42, d), c, { p: [x, h - 0.1, z] }); b.as('slab').box('#a9a196', x, 0.12, z, w + 0.12, 0.5, d + 0.12, 0.03);
    b.as('tiles').add(prism(w + 0.5, d * 0.49, d + 0.75), R, { p: [x, h - 0.2, z] }); b.as('wood').box('#e9e2d4', x, h - 0.2, z + d / 2 + 0.36, w + 0.52, 0.16, 0.07, 0.02); b.as('iron').cyl('#5a5f63', x, h - 0.3, z + d / 2 + 0.44, 0.07, 0.07, w + 0.5, [0, 0, PI / 2], 10).cyl('#5a5f63', x + w / 2 - 0.12, h / 2 - 0.1, z + d / 2 + 0.07, 0.05, 0.05, h - 0.4, undefined, 8);
    b.as('bricks').box('#9a5b45', x + w * 0.28, h + d * 0.36, z - 0.4, 0.55, 1.5, 0.5, 0.02); b.as('slab').box('#8d877f', x + w * 0.28, h + d * 0.36 + 0.78, z - 0.4, 0.68, 0.1, 0.62, 0.02);
    const F = z + d / 2, T0 = ['#f1ece1', '#e7e0d2', '#51443a'][k % 3], S = ['#4f6b5c', '#5a6f86', '#7a4a3a', '#6b6456'][k % 4], n = w > 4.2 ? 3 : 2;
    for (let f = 0; f < (h > 4.4 ? 2 : 1); f++) for (let i = 0; i < n; i++) { const wx = x - w / 2 + w * (i + 0.5) / n, y = 1.55 + f * 1.95; if (!f && i === k % n) { b.as('wood', 2).box(S, wx, 0.95, F + 0.03, 0.86, 1.9, 0.08, 0.02); b.as('mirror').box('#8d9ba3', wx, 1.5, F + 0.075, 0.5, 0.42, 0.02, 0.01); b.as('steel').ball('#c9a45c', wx + 0.32, 0.92, F + 0.12, 0.05); b.as('slab').box('#a9a196', wx, 0, F + 0.35, 1.3, 0.2, 0.6, 0.03); b.as('tiles').box(R, wx, 2.12, F + 0.3, 1.3, 0.07, 0.7, 0.02, [0.35, 0, 0]); continue; }
      b.as('mirror').box('#9fb0ba', wx, y, F + 0.005, 0.8, 1.12, 0.04, 0.01); b.as('wood'); for (const q of [-1, 1]) b.box(T0, wx + q * 0.43, y, F + 0.05, 0.1, 1.26, 0.1, 0.02).box(T0, wx, y + q * 0.6, F + 0.05, 0.96, 0.1, 0.1, 0.02); b.box(T0, wx, y, F + 0.045, 0.05, 1.12, 0.06, 0.01).box(T0, wx, y + 0.12, F + 0.045, 0.8, 0.05, 0.06, 0.01).box(T0, wx, y - 0.68, F + 0.12, 1.12, 0.08, 0.26, 0.02);
      for (const q of [-1, 1]) { b.box(S, wx + q * 0.7, y, F + 0.04, 0.38, 1.22, 0.05, 0.02); for (let l = 0; l < 7; l++) cube(b, S, wx + q * 0.7, y - 0.48 + l * 0.16, F + 0.075, 0.3, 0.05, 0.03); }
      if ((i + k) % 2) { b.box('#6d4025', wx, y - 0.78, F + 0.2, 0.9, 0.2, 0.24, 0.02); for (let l = 0; l < 3; l++) b.bush('#55703a', wx - 0.28 + l * 0.28, y - 0.62, F + 0.22, 0.17, 0.14, 0.15, 24); b.as('plain'); for (let l = 0; l < 7; l++) b.ball(['#c8485a', '#e9dfd0', '#d99a3c'][l % 3], wx - 0.36 + l * 0.12, y - 0.52 + r() * 0.08, F + 0.32, 0.035); b.as('wood'); } }
  }
  function town(b) { // เมืองเล็กรอบร้าน อยู่ครบตั้งแต่วันแรก
    b.as('lawn').cyl('#6d7d3f', 0, -0.3, 0, 60, 60, 0.4, undefined, 72); const r = rnd(77);
    b.as('slab'); for (let i = 0; i < 44; i++) b.box(['#b3aca1', '#a59e94', '#bbb5aa'][r() * 3 | 0], -34.4 + i * 1.6, -0.05, 11.95, 1.56, 0.16, 1.55, 0.03); b.as('grit').box('#8f8b85', 0, -0.06, 12.86, 72, 0.16, 0.22, 0.03); b.as('grit').box('#4c4b4d', 0, -0.09, 15.6, 72, 0.06, 5.3, 0.01); b.as('grit'); for (let i = -12; i < 13; i++) cube(b, '#cfc6a8', i * 2.8, -0.055, 15.3, 1.3, 0.01, 0.14);
    // เนินไกลสองชั้น จางเข้าหมอก
    for (const [R, H, c] of [[46, 5.5, '#61743c'], [56, 10, '#58703f']]) { const g = new T.CylinderGeometry(R + 8, R, 1, 96, 3, true), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), k = P.getY(i) + 0.5, h = H * (0.6 + 0.3 * Math.sin(a * 3 + R) + 0.22 * Math.sin(a * 7.3 + 1 + R) + 0.1 * Math.sin(a * 17)); P.setY(i, -0.6 + k * h); } const s = g.index.array; for (let i = 0; i < s.length; i += 3) { const q = s[i]; s[i] = s[i + 1]; s[i + 1] = q; } g.computeVertexNormals(); b.as('lawn').add(g, c); }
    const W = ['#e6d3b8', '#a8644c', '#c9cfc4', '#e2cf9f', '#b9b4ad', '#d3b3a0'], R = ['#8d4a38', '#5f5a58', '#7a4536', '#6d5a48'];
    for (let i = 0; i < 13; i++) { const x = -31 + i * 5.2 + r(), z = -14.5 - r() * 2.5, h = 3.1 + r() * 2.4, w = 3.8 + r() * 0.9; house(b, x, z, w, h, 3.8, W[i % 6], R[i % 4], i, r); }
    for (const [x, z, s] of [[-11.5, -7, 1.35], [-16.5, -3.5, 1.1], [11.8, -6.5, 1.45], [14.5, -1, 1.15], [-15, 8, 1.05], [15.5, 9.5, 1.1], [-18, 3, 1.3], [18, 4, 1.35], [-8, -9.5, 1.2], [3, -10, 1.3], [9, -10.5, 1.1], [-20, -8, 1.5], [21, -9, 1.5], [-2.5, -11, 1]]) tree(b, x, z, s, ['#6fb84f', '#58a84a', '#8cc455'][Math.abs(x | 0) % 3]);
    for (let i = 0; i < 26; i++) { const x = -34 + i * 2.7 + r(), z = -11.6 - r() * 0.6, q = 0.5 + r() * 0.35; b.bush(mix('#4f6b34', '#6f8040', r()), x, 0.25, z, q * 1.2, q * 0.8, q, 70); }
    b.as('slab'); for (let i = 0; i < 44; i++) b.box(['#b3aca1', '#a59e94'][i % 2], -34.4 + i * 1.6, -0.06, 18.75, 1.56, 0.16, 0.8, 0.03); for (let i = 0; i < 24; i++) { const q = 0.38 + r() * 0.3; b.bush(mix('#4f6b34', '#6f8040', r()), -26 + i * 2.3 + r(), 0.2, 20.2 + r() * 5, q * 1.3, q * 0.8, q, 60); }
    for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = 38 + r() * 5, q = 1.4 + r() * 1.3; if (Math.sin(a) < 0.45) b.bush(mix('#48622f', '#66793c', r()), Math.cos(a) * d, q * 0.9, Math.sin(a) * d, q, q * 1.1, q, 60); }
    b.as('slab'); for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 46, z = -9 + r() * 19; if (Math.abs(x) > 9.5 || z < -6.5) b.ball(['#8f8a82', '#a49d92'][i % 2], x, -0.08, z, 0.1 + r() * 0.16, 0.07 + r() * 0.08, 0.1 + r() * 0.12); }
    b.as('plain'); for (let i = 0; i < 150; i++) { const x = (r() - 0.5) * 40, z = -8 + r() * 18, h = 0.12 + r() * 0.12; if (Math.abs(x) > 9.2 && z < 10.8) { b.add(BLADE, '#6b7f3c', { p: [x, -0.1, z], s: [0.5, h + 0.1, 0.5] }).ball(['#f0ead8', '#e0b23c', '#c9566a', '#8d7ac0'][i % 4], x, h, z, 0.035, 0.022, 0.035); } }
  }
  function dirt(b) { // ลานดินขอบไม่เรียบ มีกรวดประปราย
    const lump = (cx, cz, w, d, y, c, k) => { const n = 90, g = new T.CylinderGeometry(1, 1.06, 0.1, n, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), a = Math.atan2(z, x), q = Math.hypot(x, z); if (q < 0.01) continue; const e = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), u = Math.min(1.36, e) * (1 + 0.035 * Math.sin(a * 5 + k) + 0.022 * Math.sin(a * 13 + k * 2) + 0.014 * Math.sin(a * 31)); P.setX(i, Math.cos(a) * q * u * w); P.setZ(i, Math.sin(a) * q * u * d); } g.computeVertexNormals(); b.as('soil').add(g, c, { p: [cx, y, cz] }); };
    lump(0, -0.5, 8.5, 4.95, -0.12, '#94755a', 1); lump(0, 7.6, 1.32, 3.7, -0.125, '#9c7f63', 4); const r = rnd(61); b.as('slab'); for (let i = 0; i < 130; i++) { const p = i % 3 ? [(r() - 0.5) * 17, -5 + r() * 9.2] : [(r() - 0.5) * 2.6, 4 + r() * 7]; b.ball(['#8b8278', '#a2988b', '#6f675e'][i % 3], p[0], -0.065, p[1], 0.03 + r() * 0.06, 0.03 + r() * 0.03, 0.03 + r() * 0.05); }
  }
  function wreck(b) { // ซากหลังพายุ
    const r = rnd(33); for (let i = 0; i < 46; i++) tuft(b, -7.6 + r() * 15.2, -4.6 + r() * 8.4, 0.9 + r() * 1.1, ['#7fae4a', '#a5b04e', '#5f9a44'][i % 3]);
    b.as('wood'); for (let i = 0; i < 16; i++) b.box(['#8a6a50', '#a07a58', '#6f5442'][i % 3], -6.5 + r() * 13, 0.08 + r() * 0.12, -4 + r() * 7, 0.9 + r() * 1.7, 0.08, 0.24, 0.02, [r() * 0.25, r() * 3, r() * 0.25]);
    b.as('grit'); for (let i = 0; i < 26; i++) b.box(['#a05840', '#874534', '#a59a8e'][i % 3], -7 + r() * 14, 0.08, -4.6 + r() * 8, 0.36, 0.2, 0.24, 0.04, [r(), r() * 3, r()]);
    b.as('plaster').box('#d3c4ab', -5.6, 0.7, -4.7, 3.2, 1.7, 0.28, 0.06, [0, 0, 0.05]).box('#d3c4ab', -7.9, 0.5, -3, 0.28, 1.2, 2.4, 0.06, [0.06, 0, 0]).box('#c8b89e', 5.8, 0.42, -4.7, 2.2, 1, 0.28, 0.06, [0, 0, -0.08]);
    b.as('wood').box('#8a5730', 3.4, 0.42, 0.6, 1.7, 0.1, 1.1, 0.03, [0.5, 0.4, 0.25]).cyl('#6d4025', 2.7, 0.3, 1.2, 0.06, 0.06, 1, [1.2, 0, 0.6]).cyl('#8a5730', -3.4, 0.36, 1.9, 0.42, 0.42, 0.75, [PI / 2, 0, 0.5], 18); b.as('iron'); ring(b, '#6b5a50', -3.3, 0.36, 2.12, 0.43, 0.035, [0, 0.5, 0]);
    b.as('iron').cyl('#5a5058', 5.6, 0.22, 2.2, 0.55, 0.34, 0.22, [0.5, 0, 0.35], 24); b.as('wood').cyl('#7a5236', 0.2, 0.55, -2, 0.09, 0.12, 1.5, [0, 0, 0.32]);
  }

  // ภาพย่อของงานแต่ละแบบ ใช้ในรายการงานและตัวเลือกแบบ
  CP.partB = key => { const [, id, s] = key.split(':'), b = new CP.Builder(); if (id === 'shop') for (const k of +s ? ['u1', 'u2', 'u3', 'f2', 'k1', 'bake', 'seabar'] : ['floor', 'walls', 'roof', 'kitchen', 'table', 'tables', 'window']) PART[k](b, k === 'u2' ? 1 : k === 'u3' ? 2 : 0, { style: q => ({ u2: 1, u3: 2 })[q] || 0, has: q => q === 'f2' }); else if (id === 'clear') wreck(b); else if (id === 'sign') b.as('wood').box('#7d4b2c', 0, 0, 0, 7.2, 1.9, 0.24, 0.12).as('paint').box('#ea3b2e', 0, 0, 0.1, 6.7, 1.4, 0.2, 0.1).as('steel').box(GOLD, 0, 0.98, 0, 7.4, 0.12, 0.34, 0.04).box(GOLD, 0, -0.98, 0, 7.4, 0.12, 0.34, 0.04); else PART[id](b, +s, { style: () => 0, icon: true }); return b; };

  const PAINT = { // ภาพวาดบนผนัง
    gran: (c, w, h) => { c.fillStyle = '#ffdf9e'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8694a'; c.beginPath(); c.arc(w / 2, h * 1.12, w * 0.46, 0, 7); c.fill(); c.fillStyle = '#c99566'; c.beginPath(); c.ellipse(w / 2, h * 0.52, w * 0.27, w * 0.25, 0, 0, 7); c.fill(); for (const k of [-1, 1]) { c.beginPath(); c.arc(w / 2 + k * w * 0.22, h * 0.36, w * 0.07, 0, 7); c.fill(); } c.fillStyle = '#f3ece6'; c.beginPath(); c.arc(w / 2, h * 0.3, w * 0.15, 0, 7); c.arc(w / 2, h * 0.16, w * 0.09, 0, 7); c.fill(); c.strokeStyle = '#2b1a1e'; c.lineWidth = w * 0.022; c.lineCap = 'round'; for (const k of [-1, 1]) { c.beginPath(); c.arc(w / 2 + k * w * 0.11, h * 0.51, w * 0.045, PI, 0); c.stroke(); c.beginPath(); c.arc(w / 2 + k * w * 0.11, h * 0.51, w * 0.085, 0, 7); c.stroke(); } c.beginPath(); c.arc(w / 2, h * 0.58, w * 0.06, 0.3, PI - 0.3); c.stroke(); },
    sea: (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffd9a0'); g.addColorStop(0.5, '#ffb79a'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(w * 0.68, h * 0.42, h * 0.16, 0, 7); c.fill(); c.fillStyle = '#2f9fb5'; c.fillRect(0, h * 0.52, w, h); c.fillStyle = '#4fc0cc'; for (let i = 0; i < 9; i++) c.fillRect((i * 37 % 100) / 100 * w, h * (0.58 + i * 0.045), w * 0.16, h * 0.015); c.fillStyle = '#fffaf0'; c.beginPath(); c.moveTo(w * 0.3, h * 0.2); c.lineTo(w * 0.3, h * 0.6); c.lineTo(w * 0.12, h * 0.6); c.fill(); c.fillStyle = '#c8372d'; c.fillRect(w * 0.12, h * 0.62, w * 0.28, h * 0.07); },
    fruit: (c, w, h) => { c.fillStyle = '#cfe9dc'; c.fillRect(0, 0, w, h); c.fillStyle = '#a5693a'; c.fillRect(0, h * 0.74, w, h); for (const [x, y, r, q] of [[0.34, 0.6, 0.17, '#ffb81f'], [0.62, 0.62, 0.15, '#e8352a'], [0.48, 0.46, 0.14, '#7cc95a'], [0.78, 0.68, 0.09, '#ff7a8a'], [0.18, 0.68, 0.09, '#8a4fd0']]) { c.fillStyle = q; c.beginPath(); c.arc(w * x, h * y, h * r, 0, 7); c.fill(); c.fillStyle = '#ffffff66'; c.beginPath(); c.arc(w * x - h * r * 0.35, h * y - h * r * 0.35, h * r * 0.22, 0, 7); c.fill(); } },
  };
  const art = {}; CP.artIcon = s => art[s] = art[s] || words('', 260, 200, PAINT[['gran', 'sea', 'fruit'][s]]).image.toDataURL();

  // ที่ตั้งของแต่ละร้าน ลำดับเดียวกับ CP.SHOPS
  const LOT = [{ town, edge: -99, bulbs: [[-4.6, 2.75, 0.2], [4.6, 2.75, 0.2], [0, 2.9, 0.6]] }, { town: TWO.town, river: TWO.river, edge: -5.9, bulbs: [[-5.5, 2.8, -1.7], [5.5, 2.8, -1.7], [0, 2.8, -1.7]] }];

  class Resto {
    constructor(view) {
      this.v = view; const s = this.scene = new T.Scene(); this.parts = {}; this.walk = { i: 0, x: -0.6, z: 2.4, d: 1, wait: 1 }; this.grid = new CP.WalkGrid(); this.mine = false; s.background = CP.Real.skyOf(view.r).rt.texture; s.fog = new T.Fog('#c3d3df', 42, 95);
      this.hemi = new T.HemisphereLight('#dcebff', '#8a7355', 0.3); const l = this.sun = new T.DirectionalLight('#ffe0b4', 4.2); l.position.copy(CP.SUN).multiplyScalar(26); l.target.position.set(0, 0, 1); l.castShadow = true; l.shadow.mapSize.setScalar(CP.LITE ? 2048 : 4096); l.shadow.normalBias = 0.035; l.shadow.bias = -0.0005; Object.assign(l.shadow.camera, { left: -14, right: 14, top: 13, bottom: -13, near: 1, far: 48 }); s.add(this.hemi, l, l.target); this.bulbs = [[-4.6, 2.75, 0.2], [4.6, 2.75, 0.2], [0, 2.9, 0.6]].map(p => { const q = new T.PointLight('#ffb765', 0, 11, 1.7); q.position.set(...p); s.add(q); return q; }); this.post = view.post; this.glass = new CP.Real.Floor();
      this.fx = new CP.Soft(s); this.t = 0; this.built = {}; this.parts = {}; this.cast = {}; this.plates = []; this.pops = []; this.eye = new T.Vector3(); this.look = new T.Vector3(); this.snap = true; this.yaw = 0; this.focus = null; this.show = 0; this.last = -1;
      const put = f => { const m = this.solid(f); s.add(m); return m; }; this.lawn = CP.Real.lawn(); s.add(this.lawn); this.dirt = put(dirt); this.wild = put(wreck); this.use(0); this.dishes = [];
    }
    solid(f) { // ปั้นแล้วได้กลุ่มเดียว: เนื้อแข็งหนึ่งชิ้นกับใบไม้หนึ่งชุด
      const b = new RB(), g = new T.Group(); f(b); const m = new T.Mesh(b.geo(), CP.Real.material(this.v.r)); m.castShadow = m.receiveShadow = true; m.userData.own = true; g.add(m); if (b.fol) { const l = CP.Real.foliage(b.fol, b.fol.length + 9); l.userData.own = true; g.add(l); } return g;
    }
    // สลับร้าน: ฉากเดียวกัน ทิ้งของร้านเดิมทั้งหมดก่อนปั้นร้านใหม่ จึงหนักเท่าร้านเดียวเสมอ
    use(sh) {
      if (this.shop === sh) return; this.shop = sh; for (const id in this.parts) this.drop(this.parts[id]); this.parts = {}; this.built = {}; this.pops = []; this.pk = ''; if (this.town) this.drop(this.town); if (this.river) { this.drop(this.river); this.river.userData.mat.dispose(); this.river = null; }
      this.town = this.solid(LOT[sh].town); this.scene.add(this.town); if (LOT[sh].river) this.scene.add(this.river = LOT[sh].river()); CP.Real.edge.value = LOT[sh].edge; (this.old || []).forEach(g => this.drop(g)); this.old = sh ? Object.keys(TWO.X).map(id => { const g = this.solid(b => TWO.old(b, id)); g.userData.id = id; this.scene.add(g); return g; }) : []; this.bulbs.forEach((q, i) => q.position.set(...LOT[sh].bulbs[i])); this.snap = true; this.tick = 0;
      this.mine = false; this.path = []; Object.assign(this.walk, { i: 0, x: -0.6, z: 2.4, wait: 1, load: false }); if (this.tray) { this.scene.remove(this.tray); this.tray = null; }
    }
    style(id) { return this.built[id] || 0; }
    has(id) { return id in this.built; }
    enter(story, me, team = 0, wear) { this.v.swapQ('shop'); this.snap = true; this.yaw = 0; this.mine = false; this.path = []; this.relight(); this.me = me; this.pal = CP.ANIMALS[me].id === 'capy' ? CP.ANIMALS.findIndex(a => a.id === 'elephant') : CP.ANIMALS.findIndex(a => a.id === 'capy'); this.wear = wear; this.sync(story); }
    relight() { if (this.env) this.env.dispose(); this.env = null; this.env = CP.Real.env(this.v.r); this.scene.environment = this.env.texture; CP.sss.value.set('#ffb27a'); }
    drop(o) { this.scene.remove(o); o.traverse(q => { if (q.geometry && q.userData.own) { q.geometry.dispose(); if (q.dispose) q.dispose(); else if (q.material.map) { q.material.map.dispose(); q.material.dispose(); } } }); }
    part(id) { // สร้างชิ้นใหม่ตามแบบที่เลือกอยู่
      const old = this.parts[id]; if (old) this.drop(old); delete this.parts[id]; if (!this.has(id) || id === 'clear') return; const g = this.parts[id] = new T.Group(), s = this.style(id);
      if (MOVE[id]) g.position.set(...MOVE[id]); if (PART[id]) g.add(this.solid(b => PART[id](b, s, this)));
      const pic = (tex, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex, roughness: 0.6 })); m.position.set(x, y, z); m.userData.own = true; g.add(m); return m; };
      if (id === 'sign') { g.add(this.solid(b => { b.as('wood').box('#7d4b2c', 0, 5.35, -3.5, 7.2, 1.35, 0.24, 0.12); b.as('steel').box(GOLD, 0, 6.02, -3.48, 7.3, 0.09, 0.3, 0.04).box(GOLD, 0, 4.68, -3.48, 7.3, 0.09, 0.3, 0.04); for (const x of [-3, 3]) b.as('iron').box('#3a3134', x, 5.2, -3.9, 0.1, 0.1, 0.9, 0.02); b.as('glow'); for (let i = 0; i < 15; i++) for (const y of [4.68, 6.02]) b.ball('#fff0b8', -3.5 + i * 0.5, y, -3.3, 0.06); }));
        pic(words('Cooking Party', 1024, 180, (c, w, h, t) => { c.fillStyle = '#ea3b2e'; c.fillRect(0, 0, w, h); c.font = '700 122px Mitr, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 26; c.strokeStyle = '#2b1a1e'; c.strokeText(t, w / 2, h / 2 + 6); c.fillStyle = '#ffe9a0'; c.fillText(t, w / 2, h / 2 + 6); }), 0, 5.35, -3.365, 6.8, 1.14); }
      if (id === 'sign2') pic(words('Cooking Party', 1024, 150, (c, w, h, t) => { c.fillStyle = '#7a2f22'; c.fillRect(0, 0, w, h); c.font = '700 104px Mitr, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffe2a0'; c.fillText(t, w / 2, h / 2 + 5); }), 0, 4.68, -0.69, 4.8, 0.7);
      if (id === 'bake') { const m = new T.Mesh(new T.BoxGeometry(3.66, 0.66, 0.8), new T.MeshStandardMaterial({ color: '#dff6ff', transparent: true, opacity: 0.14, roughness: 0.05 })); m.position.set(-5.5, 1.23, -2.1); m.userData.own = true; g.add(m); ['eggtart', 'berrycake', 'crepe', 'pudding', 'berrycake'].forEach((k, i) => { const f = CP.makeFood('plate:' + k); f.position.set(-6.9 + i * 0.7, 0.9, -2.05); f.scale.setScalar(0.72); g.add(f); }); }
      if (id === 'art') this.pictures(pic, s);
      if (id === 'cake') { const m = new T.Mesh(new T.BoxGeometry(2.36, 0.92, 0.92), new T.MeshStandardMaterial({ color: '#dff6ff', transparent: true, opacity: 0.16, roughness: 0.05 })); m.position.set(2.4, 1.29, -4.1); m.userData.own = true; g.add(m); ['eggtart', 'berrycake', 'pudding', 'mangorice', 'berrycake', 'eggtart'].forEach((k, i) => { const f = CP.makeFood('plate:' + k); f.position.set(1.6 + (i % 3) * 0.8, i < 3 ? 0.86 : 1.34, -3.95 - (i < 3 ? 0 : 0.1)); f.scale.setScalar(0.72); g.add(f); }); }
      this.scene.add(g); this.top();
    }
    top() { const y = this.has('loft') ? 3.2 : 0; for (const id of ['roof', 'sign']) if (this.parts[id]) this.parts[id].position.y = y; for (const g of this.old) g.visible = !this.has(g.userData.id); const p = this.parts, hi = this.has('f2'); if (p.star) { p.star.position.y = this.high(); p.star.visible = this.has('u1'); } if (p.sign2) p.sign2.position.set(0, hi ? 0.12 : 0, hi ? 0.98 : 0); }
    high() { return this.has('f2') ? 3.9 : -0.9; } // ดาวบนยอดร้านสอง ตั้งบนดาดฟ้าหรือสันหลังคา
    pictures(pic, s) { // ภาพวาดบนผนัง
      const o = [['gran', 'sea', 'fruit'], ['sea', 'gran', 'fruit'], ['fruit', 'gran', 'sea']][s], at = [[2.4, 2.95, 1.9, 1.15], [-1.35, 2.85, 0.78, 1.03], [7.1, 3, 0.64, 0.84]];
      at.forEach(([x, y, w, h], i) => pic(words('', Math.round(w * 200), Math.round(h * 200), PAINT[o[i]]), x, y, -4.84, w, h));
    }
    sync(story) { // ทำให้ฉากตรงกับเซฟ สร้างใหม่เฉพาะชิ้นที่เปลี่ยน
      this.use(story.at || 0); const now = {}, was = this.built, mine = CP.TASKS.filter(k => CP.shopOf(k.ch) === this.shop); for (const k of mine) if (k.id in story.built) now[k.id] = story.built[k.id]; this.built = now; this.wild.visible = !this.shop && !('clear' in now); this.level = story.level; this.home = !!(story.seen && story.seen.bz); // จบเรื่องแล้วยายอยู่ที่ร้านด้วย
      for (const k of mine) if (now[k.id] !== was[k.id] || (k.id in now && (DEP[k.id] || []).some(q => now[q] !== was[q]))) this.part(k.id); this.top();
      const got = CP.MAPS.flatMap((m, c) => m.menu.filter(r => story.has(c, r))).map(r => r.id), key = got.length + JSON.stringify(Object.keys(now)); if (key !== this.pk) { this.pk = key; this.plates.forEach(p => this.scene.remove(p)); this.plates = PLATE.filter(p => this.has(p[0])).map(([, x, y, z], i) => { const f = CP.makeFood('plate:' + (got[(got.length * 5 - 1 - i * 5) % got.length] || 'bbqshrimp')); f.position.set(x, y, z); f.scale.setScalar(1.05); this.scene.add(f); return f; }); } this.crowd(); this.lay();
    }
    // เขตเดิน: ลานหน้าร้านเปิดเมื่อมีของตั้งอยู่ข้างหน้าแล้ว  ของทุกชิ้นขวางตามรูปทรงจริง จึงไม่ต้องจดขนาดเองเวลาเพิ่มของใหม่
    lay() {
      const key = this.shop + JSON.stringify(this.built); if (key === this.laid) return; this.laid = key; const solid = new Set(), G = this.grid;
      const add = o => { if (!o || !o.visible) return; if (!o.userData.cells) { const L = new Set(); o.updateWorldMatrix(true, true); o.traverse(m => { if (!m.isMesh || m.isInstancedMesh) return; const p = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : p.count, P = new Float32Array(n * 3); for (let i = 0; i < n; i++) { V.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(m.matrixWorld); P[i * 3] = V.x; P[i * 3 + 1] = V.y; P[i * 3 + 2] = V.z; } G.cells(P, 0.32, 1.6, L); }); o.userData.cells = L; } for (const k of o.userData.cells) solid.add(k); };
      add(this.town); add(this.wild); this.old.forEach(add); for (const id in this.parts) if (id !== 'floor' && id !== 'rug') add(this.parts[id]);
      const post = (x, z, r) => { for (let a = -r; a <= r; a += 0.1) for (let c = -r; c <= r; c += 0.1) if (a * a + c * c <= r * r) { const k = G.at(x + a, z + c); if (k >= 0) solid.add(k); } };
      SEAT.forEach(([, x, y, z], i) => { if (this.cast['s' + i] && y < 1) post(x, z, 0.3); }); post(1.1, 2.7, 0.35); if (this.cast.gran) post(this.shop ? 2.1 : 2.7, this.shop ? 3.5 : 3, 0.35);
      this.yard = CP.TASKS.some(k => this.has(k.id) && k.at[2] > 4.5 && Math.abs(k.at[0]) < 8); G.build([[-7.9, -4.8, 7.9, 4], this.yard ? [-7.9, 4, 7.9, 10.8] : [-1, 4, 1, 5.2]], solid, 0.42, [-0.6, 2.4]);
      if (this.mine) this.settle();
    }
    settle() { const w = this.walk, G = this.grid; if (!G.free(w.x, w.z)) { const k = G.near(w.x, w.z); if (k >= 0) [w.x, w.z] = G.pos(k); } }
    take() { if (this.mine) return; this.mine = true; this.rest = 0; this.walk.load = false; this.walk.vx = this.walk.vz = 0; this.settle(); } // ผู้เล่นเริ่มคุมเอง ท่าเดินเสิร์ฟอัตโนมัติหยุด
    goto(px, py) { // แตะพื้นตรงไหนก็เดินไปตรงนั้น
      const c = this.v.cam, ray = new T.Ray(c.position.clone(), new T.Vector3(px / this.v.w * 2 - 1, 1 - py / this.v.h * 2, 0.5).unproject(c).sub(c.position).normalize()), p = ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), new T.Vector3()); if (!p || p.z < -9 || Math.abs(p.x) > 14) return;
      this.take(); this.path = this.grid.path(this.walk.x, this.walk.z, p.x, p.z); const e = this.path[this.path.length - 1]; if (e) this.fx.burst(10, { x: e[0], y: 0.12, z: e[1], s: 0.16, c: ['#ffffff', '#ffe14a'], a: 1, add: 0.6, shape: 'star', life: 0.5, drag: 2 }, 1.6, 1);
    }
    drive(o, dt) { // o = ทิศจากปุ่ม จอย หรือวงล้อ (หมุนตามกล้องแล้ว)
      const w = this.walk; if (!o) { this.path = []; w.vx = w.vz = 0; return; } let x = o.x, z = o.z, m = Math.hypot(x, z); if (m > 1) { x /= m; z /= m; m = 1; } if (m) { this.take(); this.path = []; } if (!this.mine) return; this.rest = m || this.path.length ? 0 : this.rest + dt;
      const top = 3.4 * CP.ANIMALS[this.me].speed; if (!m) while (this.path.length) { const [a, b] = this.path[0], d = Math.hypot(a - w.x, b - w.z); if (d < 0.12) { this.path.shift(); continue; } const s = this.path.length > 1 ? 1 : Math.min(1, d / 0.5 + 0.15); x = (a - w.x) / d * s; z = (b - w.z) / d * s; break; }
      const k = 1 - Math.exp(-14 * dt); w.vx = (w.vx || 0) + (x * top - (w.vx || 0)) * k; w.vz = (w.vz || 0) + (z * top - (w.vz || 0)) * k; if (Math.hypot(w.vx, w.vz) < 0.08 && !x && !z) w.vx = w.vz = 0;
      const [X, Z] = this.grid.step(w.x, w.z, w.vx * dt, w.vz * dt); if (dt) { const go = Math.hypot(X - w.x, Z - w.z) / dt; if (go < 0.05 && this.path.length) { w.stuck = (w.stuck || 0) + dt; if (w.stuck > 0.4) this.path = []; } else w.stuck = 0; w.go = go; } if (x || z) w.d = Math.atan2(x, z); w.x = X; w.z = Z;
    }
    actor(key, animal, team, wear) { const k = animal + ':' + team + ':' + wear, a = this.cast[key]; if (a && a.k === k) return a; if (a) this.scene.remove(a.m); const m = CP.makeAnimal(animal, team, wear); m.traverse(o => { if (o.isMesh) o.castShadow = true; }); m.scale.setScalar(0.92); m.userData.ring = new T.Object3D(); m.userData.stars.visible = false; this.scene.add(m); return this.cast[key] = { m, k, ry: 0, lx: 0, lz: 0, pop: 1, blink: Object.keys(this.cast).length * 1.37, step: 0, chop: 0 }; }
    crowd() { // ลูกค้ามาเพิ่มตามที่นั่งที่มี
      this.actor('me', this.me, 0, this.wear); this.actor('pal', this.pal, 1); if (this.home) this.actor('gran', CP.ANIMALS.findIndex(a => a.id === CP.CAST.g.animal), 0, CP.castWear('g')); else if (this.cast.gran) { this.scene.remove(this.cast.gran.m); delete this.cast.gran; } const pool = CP.ANIMALS.map((_, i) => i).filter(i => i !== this.me && i !== this.pal);
      SEAT.forEach((s, i) => { const on = this.has(s[0]) && (i < 8 || !this.v.plain); if (on) this.actor('s' + i, pool[(i * 5 + 1) % pool.length], i % 2, CP.wearRoll(undefined, rnd(i * 97 + 13))); else if (this.cast['s' + i]) { this.scene.remove(this.cast['s' + i].m); delete this.cast['s' + i]; } });
    }
    pop(id) { const g = this.parts[id], [x, y, z] = this.spot(CP.TASKS.find(q => q.id === id)); this.pops.push({ g, t: 0 }); for (let i = 0; i < 5; i++) this.fx.burst(9, { x: x + (Math.random() - 0.5) * 3, y: y * Math.random() + 0.2, z: z + 0.4, s: 0.45, grow: 2.2, c: ['#ffffff', '#f3e3cb'], a: 0.85, life: 0.9, shape: 'puff', drag: 2 }, 3, 1.4); this.fx.burst(26, { x, y: y + 0.4, z: z + 0.6, s: 0.26, c: ['#ffffff', '#ffe14a', '#ff9fc0'], a: 1, add: 0.9, shape: 'star', life: 1.2, drag: 1.5 }, 3.4, 3); }
    party() { this.show = 9; }
    project(p) { V.set(...p).project(this.v.cam); return [(V.x * 0.5 + 0.5) * this.v.w, (0.5 - V.y * 0.5) * this.v.h]; }
    spot(k) { const p = [...k.at]; if (this.has('loft') && ['roof', 'sign'].includes(k.id)) p[1] += 3.2; if (k.id === 'star') p[1] += this.high(); return p; }
    camera(dt, wide) { // wide = สัดส่วนจอที่ว่างจริง [ซ้าย, ขวา, บน, ล่าง] (0-1) เว้นที่ให้แผงข้อความ
      const cam = this.v.cam, tan = Math.tan(cam.fov * PI / 360), f = this.focus && CP.TASKS.find(k => k.id === this.focus), [l, r, t, b] = wide, vw = 1 - l - r, vh = 1 - t - b; let c, half, tall, up = 0.42;
      if (f) { const p = this.spot(f), big = ['floor', 'walls', 'roof', 'loft', 'tables', 'clear', 'fairy', 'terrace', 'u1', 'u2', 'u3', 'f2', 'dine', 'pier', 'balcony', 'riverlight', 'lantern'].includes(f.id); c = [p[0] * (big ? 0.35 : 0.85), Math.max(1.2, p[1] * 0.75), p[2] * 0.7]; if (f.id === 'f2' || f.id === 'balcony') c = [0, 4.6, -1]; half = big ? 8.2 : 4.3; tall = big ? 4.6 : 2.9; }
      else { const L = this.level, out = this.has('terrace') || this.has('fairy') || this.has('dine') ? 1 : 0, hi = this.has('loft') || this.has('f2') ? 1 : 0; c = [0, 1.7 + (this.has('roof') || this.has('u1') ? 0.5 : 0) + hi * 1.75 - out * 0.3, 0.6 + out * 2]; const far = CP.TASKS.reduce((n, k) => (k.ch >= CP.PART_ONE && this.has(k.id) && k.id !== 'truck' ? Math.max(n, Math.abs(k.at[0])) : n), 0); half = Math.max(hi ? 10.4 : L ? 9.1 : 8.6, Math.min(cam.aspect < 0.8 ? 11.2 : 14.5, far + 1)); /* ของต่อเติมนอกตัวร้าน กล้องถอยให้เห็น */ tall = 4.3 + (this.has('roof') || this.has('u1') ? 0.6 : 0) + out * 1 + hi * 1.9 + (this.has('star') ? 0.9 : 0) + (this.has('truck') ? 0.7 : 0); if (this.has('truck')) c[2] += 1.8; }
      if (this.mine && !f && this.rest < 8) { half = Math.min(half, cam.aspect < 0.8 ? 4.6 : 6.6); tall = Math.min(tall, 2.9); c = [this.walk.x * 0.86, 1.3, this.walk.z * 0.9]; } /* เดินอยู่: กล้องเข้าใกล้และตามตัว หยุดนิ่ง 8 วินาทีถอยให้เห็นทั้งร้าน */ const d = Math.max(half / (tan * cam.aspect * vw), tall / (tan * vh)), yaw = this.camYaw = this.yaw + (f ? Math.max(-0.35, Math.min(0.35, -f.at[0] * 0.05)) : still.matches ? 0 : this.mine ? 0 : Math.sin(this.t * 0.12) * 0.05), n = V.set(Math.sin(yaw), up, Math.cos(yaw)).normalize().clone(), right = new T.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), upv = n.clone().cross(right), look = new T.Vector3(...c).addScaledVector(right, (r - l) * d * tan * cam.aspect).addScaledVector(upv, (t - b) * d * tan);
      this.scene.fog.near = d + 22; this.scene.fog.far = d + 75; // จอแนวตั้งกล้องอยู่ไกล หมอกต้องไม่บังร้าน
      const eye = look.clone().addScaledVector(n, d), a = this.snap ? 1 : 1 - Math.exp(-3.2 * dt); this.snap = false; this.eye.lerp(eye, a); this.look.lerp(look, a); cam.up.set(0, 1, 0); cam.position.copy(this.eye); cam.lookAt(this.look); cam.updateMatrixWorld();
    }
    stand(key, x, z, face, dt, o = {}) { // ใช้ท่าทางเดียวกับในเกม แต่ฝุ่นและเงาไปอยู่ในฉากนี้
      const a = this.cast[key], v = this.v; if (!a) return; const f = v.fx, t = v.t, sc = v.scare; v.fx = this.fx; v.t = this.t; v.scare = null;
      v.pose(a, { x, y: 0, z, vx: o.vx || 0, vz: o.vz || 0, fx: Math.sin(face), fz: Math.cos(face), stun: 0, walk: o.walk || 0, dashT: 0, inv: 0, gone: o.y > 1 ? 1e-9 : 0 }, dt, { noRing: true, face: o.mood || 'Happy', wave: o.wave, cheer: o.cheer, hold: o.hold, hop: o.hop || 0 }); if (o.y) a.m.position.y = o.y; v.fx = f; v.t = t; v.scare = sc;
    }
    update(dt, wide, talk) { // talk = { who, mood } คนที่กำลังพูด
      if (this.plain !== this.v.plain) { this.plain = this.v.plain; this.relight(); }
      this.t += dt; const t = this.t, v = this.v, fx = this.fx, H = id => this.has(id); this.camera(dt, wide); v.g.clearRect(0, 0, v.w, v.h); const fun = this.show > 0; if (fun) this.show -= dt;
      for (const q of [...this.pops]) { q.t += dt; const k = Math.min(1, q.t / 0.75); if (q.g) { const s = ease(k) * (1 + Math.sin(k * PI) * 0.09); q.g.scale.set(1, Math.max(0.01, s), 1); } if (k >= 1) { if (q.g) q.g.scale.set(1, 1, 1); this.pops.splice(this.pops.indexOf(q), 1); } }
      // เจ้าของร้านเดินเสิร์ฟ พี่เลี้ยงยืนรับแขก
      const L = this.shop ? H('k1') ? [[-1, -3], [0, -0.6], [0.2, 2.6], [0, -0.6]] : [[-1.1, 2.6]] : H('table') && H('stove') ? [[-4.6, -1.4], [-0.7, -1.1], [-0.7, 2.6], [-0.7, -1.1]] : [[-1.1, 2.6]], w = this.walk, to = L[w.i % L.length], dx = to[0] - w.x, dz = to[1] - w.z, far = Math.hypot(dx, dz), sp = 1.7; let vx = 0, vz = 0;
      if (this.mine && !talk) { vx = w.go > 0.05 ? w.vx : 0; vz = w.go > 0.05 ? w.vz : 0; } else if (talk) { w.x += (-1.1 - w.x) * Math.min(1, dt * 6); w.z += (2.6 - w.z) * Math.min(1, dt * 6); w.i = 0; w.wait = 1; w.load = false; } else if (w.wait > 0) w.wait -= dt; else if (far < 0.06) { if (w.i % L.length === 0) w.load = L.length > 1; if (w.i % L.length === 2) w.load = false; w.wait = w.i % 2 ? 0 : 1.6; w.i++; } else { vx = dx / far * sp; vz = dz / far * sp; w.x += vx * Math.min(dt, far / sp); w.z += vz * Math.min(dt, far / sp); w.d = Math.atan2(dx, dz); }
      w.walk = (w.walk || 0) + (vx || vz ? (this.mine ? Math.hypot(vx, vz) : sp) * dt : 0); const idle = !vx && !vz; this.stand('me', w.x, w.z, talk ? 0.35 : this.mine ? w.d : idle && w.i % L.length === 1 ? PI : idle ? 0.2 : w.d, dt, { vx, vz, walk: w.walk, hold: w.load, mood: talk && talk.who === 'me' ? talk.mood : fun ? 'Laugh' : 'Happy', cheer: fun, hop: talk && talk.who === 'me' ? Math.abs(Math.sin(t * 7)) * 0.05 : 0 });
      if (w.load && !this.tray) { this.tray = CP.makeFood('plate:' + (CP.RECIPES[Math.random() * CP.RECIPES.length | 0].id)); this.scene.add(this.tray); } else if (!w.load && this.tray) { this.scene.remove(this.tray); this.tray = null; } if (this.tray) { const r = this.cast.me.ry; this.tray.position.set(w.x + Math.sin(r) * 0.52, 0.55, w.z + Math.cos(r) * 0.52); }
      this.stand('pal', 1.1, 2.7, talk ? -0.35 : Math.sin(t * 0.4) * 0.5, dt, { mood: talk && talk.who === 'b' ? talk.mood : fun ? 'Loved' : this.level ? 'Happy' : 'Neutral', wave: !talk && !fun && t % 9 < 1.6, cheer: fun, hop: talk && talk.who === 'b' ? Math.abs(Math.sin(t * 7)) * 0.05 : 0 });
      if (this.cast.gran) this.stand('gran', this.shop ? 2.1 : 2.7, this.shop ? 3.5 : 3, -0.3 + Math.sin(t * 0.35) * 0.3, dt, { mood: talk && talk.who === 'g' ? talk.mood : 'Loved', cheer: fun });
      this.guests(dt, fun);
      // แสงไฟ ไอน้ำ เปลวไฟ น้ำพุ
      const glow = (x, y, z, s, a, c = '#ffd98a') => fx.put(x, y, z, s, c, a, 1);
      if (H('stove')) { glow(-5.4, 0.3, -3.1, 0.7, 0.55 + Math.sin(t * 11) * 0.12, '#ff8a2a'); if (Math.random() < dt * 5) this.steam(-5.4, 1.25, -3.9); } if (H('kitchen')) for (const x of [-3, -2]) if (Math.random() < dt * 3) this.steam(x, 1.65, -4.3);
      if (H('lamps')) for (const x of [-4.6, 0, 4.6]) for (const z of x ? [-1.4, 1.4] : [-2.6]) glow(x, 3.05, z, 1, 0.4);
      if (H('hearth')) { glow(-7.3, 0.5, -0.7, 1.5, 0.5 + Math.sin(t * 9) * 0.1, '#ff8a2a'); if (Math.random() < dt * 22) fx.add({ x: -7.42, y: 0.25, z: -0.7 + (Math.random() - 0.5) * 0.6, vy: 1.1, s: 0.2, grow: 0.3, c: ['#ffb52e', '#ff6a1f'][Math.random() * 2 | 0], a: 0.95, add: 0.8, life: 0.55 }); }
      if (H('chandelier')) { glow(0, 3.5, 0.8, 2, 0.42); if (Math.random() < dt * 3) fx.add({ x: (Math.random() - 0.5) * 2, y: 3 + Math.random() * 0.7, z: 0.9, s: 0.14, c: '#ffffff', a: 1, add: 1, shape: 'star', life: 0.6 }); }
      if (H('fairy') || H('riverlight')) for (let i = 1; i < 8; i++) glow(-7.9 + i * 1.97, 3.05, 9.4, 0.55, 0.28 + Math.sin(t * 2 + i * 1.9) * 0.14, ['#ffd35c', '#ff9a8a', '#8fe0c0'][i % 3]);
      if (H('lantern')) for (let i = 0; i < 12; i++) glow(i < 6 ? -7.4 + i * 1.04 : 2.2 + (i - 6) * 1.04, 3.3, 4.6, 0.75, 0.3 + Math.sin(t * 1.7 + i) * 0.06, '#ff9a4a');
      if (H('oven')) { glow(12.6, 1.1, 3.2, 0.9, 0.5 + Math.sin(t * 10) * 0.1, '#ff8a2a'); if (Math.random() < dt * 4) this.steam(12.6, 2.5, 1.85); }
      if (this.shop) { for (const id in TWO.X) if (H(id)) glow(TWO.X[id], 3.2, -2.1, 1.2, 0.4); if (H('post')) for (const x of [-2.98, -2.02, 2.02, 2.98]) glow(x, 2.68, 5.1, 0.8, 0.34); if (H('k1') && Math.random() < dt * 5) this.steam(Math.random() < 0.5 ? -1.5 : -0.55, 1.5, -4.3); if (H('bake')) glow(-6.95, 0.95, -3.7, 1, 0.45 + Math.sin(t * 9) * 0.1, '#ff8a2a'); if (H('sign2')) glow(0, 4.8, H('f2') ? 0.4 : -0.5, 3, 0.12); }
      if (H('neon')) glow(-8.2, 3.05, 11, 2.6, 0.3 + (Math.sin(t * 23) > 0.97 ? -0.2 : 0), ['#ff5fa8', '#4fd0ff', '#ffd23b'][this.style('neon')]);
      if (H('pine')) for (let i = 0; i < 10; i++) { const a = i * 2.4, y = 0.9 + i * 0.36; glow(10 + Math.cos(a) * 1.4 * (1 - i * 0.095), y, -1.8 + Math.sin(a) * 1.4 * (1 - i * 0.095), 0.4, 0.25 + Math.sin(t * 3 + i * 2) * 0.2, ['#ffe08a', '#ff8a7a', '#8fd8ff'][i % 3]); }
      if (H('lighthouse')) glow(12.9, 6, -3.6, 2.2 + Math.sin(t * 1.4) * 1.1, 0.45 + Math.sin(t * 1.4) * 0.3); if (H('aquarium') && Math.random() < dt * 3) fx.add({ x: -1.75 + (Math.random() - 0.5) * 0.5, y: 0.8, z: 3.1, vy: 0.45, s: 0.045, c: '#e6fbff', a: 0.8, life: 1.7 });
      if (H('wheel') && Math.random() < dt * 14) fx.add({ x: -16.05, y: 1.4, z: 5.8 + (Math.random() - 0.5) * 0.3, vx: -0.3, vy: -0.6, g: 3, s: 0.07, c: '#e6fbff', a: 0.85, life: 0.6 });
      if (H('star')) { const y = 7.4 + this.high(); glow(0, y, -3.3, 3.4, 0.28 + Math.sin(t * 2) * 0.08, '#ffe08a'); if (Math.random() < dt * 4) fx.add({ x: (Math.random() - 0.5) * 2, y: y + (Math.random() - 0.5) * 2, z: -3.2, s: 0.16, c: '#ffffff', a: 1, add: 1, shape: 'star', life: 0.7 }); }
      if (H('gate')) glow(0, 3.6, 4.8, 2.4, 0.18); if (H('sign')) glow(0, 5.3 + (H('loft') ? 3.2 : 0), -3, 3, 0.12);
      if (H('music') && Math.random() < dt * 1.6) fx.add({ x: 5.8, y: 1.6, z: 2.5, vx: (Math.random() - 0.5) * 0.5, vy: 0.7, s: 0.13, c: ['#ffd35c', '#ff9fc0', '#9fc8ff'][Math.random() * 3 | 0], a: 1, shape: 'star', add: 0.3, life: 1.8, vr: 1 });
      if (H('fountain')) for (let i = 0; i < 2; i++) if (Math.random() < dt * 60) { const a = Math.random() * 6.28; fx.add({ x: 0, y: 1.85, z: 9.4, vx: Math.cos(a) * 0.75, vz: Math.sin(a) * 0.75, vy: 2.4, g: 6.5, s: 0.09, c: '#dff8ff', a: 0.95, life: 0.95 }); }
      if (!this.shop && !H('clear') && Math.random() < dt * 1.5) fx.add({ x: -9, y: 1 + Math.random() * 3, z: Math.random() * 6 - 2, vx: 2.6, vy: -0.25, s: 0.1, vr: 3, shape: 'leaf', c: ['#b98a4a', '#8cae4a'][Math.random() * 2 | 0], a: 0.95, life: 6 });
      if (fun && Math.random() < dt * 5) { const x = (Math.random() - 0.5) * 17, y = 6 + Math.random() * 4.5, c = ['#ffd35c', '#ff7a8a', '#8fe0ff', '#b58aff', '#8fe08a'][Math.random() * 5 | 0]; fx.burst(24, { x, y, z: -5, s: 0.24, c: [c, '#ffffff', c], a: 1, add: 0.9, shape: 'star', life: 1.4, g: 1.6, drag: 1.2 }, 3.4, 1.5); }
      fx.flush(dt); this.paint();
    }
    ready() { // ค่าของแสงและพื้นที่เปลี่ยนตามของที่สร้างแล้ว
      const H = id => this.has(id), R = CP.Real, t = this.t; R.clock.value = t; R.mask.value.set(H('terrace') || H('dine'), H('fountain'), H('statue'), H('board')); R.room.value = H('walls') ? H('roof') || H('loft') ? 1 : 0.6 : 0;
      const L = H('lamps') ? 9 : 0; this.bulbs[0].intensity = L + (H('hearth') ? 5 + Math.sin(t * 9) : 0); this.bulbs[1].intensity = L; this.bulbs[2].intensity = L * 0.7 + (H('chandelier') ? 14 : 0); if (this.shop) ['u2', 'u3', 'u1'].forEach((id, i) => { this.bulbs[i].intensity = H(id) ? 13 : 0; });
      Object.values(CP.ANNEX_CUT).forEach((q, i) => R.cuts.value[i].set(q[0], q[1], H(Object.keys(CP.ANNEX_CUT)[i]) ? q[2] : 0));
    }
    paint() {
      const v = this.v; this.ready(); if (v.plain) { CP.Real.mir.on.value = 0; v.r.render(this.scene, v.cam); return; }
      const lite = CP.LITE && v.q > 0, odd = (this.tick = (this.tick || 0) + 1) & 1; this.sun.shadow.autoUpdate = !lite; if (odd || this.tick < 4) this.sun.shadow.needsUpdate = true; // มือถือ: เงากับพื้นสะท้อนผลัดกันวาดคนละเฟรม
      if (this.has('floor')) { if (!lite || !odd || !this.glass.rt) this.glass.draw(v.r, this.scene, v.cam, [this.town, this.lawn, this.dirt, this.river, this.wild, this.parts.floor, this.parts.rug, this.parts.terrace, this.parts.gate].filter(Boolean)); else CP.Real.mir.on.value = 1; } else CP.Real.mir.on.value = 0;
      this.post.render(v.r, this.scene, v.cam, !!CP.GFX[v.q || 0][1]);
    }
    guests(dt, fun) { const t = this.t; SEAT.forEach(([id, x, y, z, f], i) => { if (this.cast['s' + i]) this.stand('s' + i, x, z, f + Math.sin(t * 0.5 + i) * 0.12, dt, { y, mood: ['Happy', 'Laugh', 'Loved', 'Excited'][(i + (t / 5 | 0)) % 4], cheer: fun, hold: id === 'music' }); }); }
    steam(x, y, z) { this.fx.add({ x: x + (Math.random() - 0.5) * 0.25, y, z, vy: 0.7, s: 0.16, grow: 2.6, c: '#ffffff', a: 0.4, life: 1.3, shape: 'puff', vr: 0.6 }); }
  }
  CP.Resto = Resto;
}
