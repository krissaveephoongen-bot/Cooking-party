// ห้องร้านค้าเหรียญ: ฉากหลังของหน้าร้านค้า มีชั้นวางของ เคาน์เตอร์ และเจ้าของร้าน  เป็นภาพอย่างเดียว
// พิกัดในห้อง: ตัวละครที่กำลังดูยืนที่ 0,0,0  เคาน์เตอร์ z = -1.9  เจ้าของร้าน z = -2.7  ผนังหลัง z = -4.6
{
  const T = THREE, PI = Math.PI, GOLD = '#e0a53a', DARK = '#9a6238', WOOD = '#c98d55', RED = '#d9473a', CREAM = '#fff4df', TEAL = '#2f8f8c';
  CP.KEEPER = { animal: 6, wear: '01100060' }; // เจ้าของร้าน: ลูกคาปิบารา ใส่ผ้ากันเปื้อน
  function room() {
    const shell = new CP.Builder(), solid = new CP.Builder(); let b = shell; const bulb = (x, y, z, r) => b.as('glow').ball('#fff0c0', x, y, z, r);
    for (let i = 0; i < 48; i++) b.as('deck', 1).box(['#c99257', '#bf874d', '#d19b61', '#b97f47'][i * 7 % 4], -14.6 + i * 0.832, -0.1, 5, 0.815, 0.2, 21, 0.015);
    b.as('wood').box('#7d4c28', 5, -0.2, 5, 40, 0.2, 21, 0.01); // ใต้ร่องไม้
    for (const [r, y, c] of [[1.75, 0.012, RED], [1.6, 0.02, CREAM], [1.5, 0.028, TEAL], [0.95, 0.036, CREAM], [0.87, 0.044, RED]]) b.as('cloth').cyl(c, 0, y, 0.15, r, r, 0.02, undefined, 64); // พรมกลม
    b.as('plaster').box('#f2cf96', 5, 5, -4.85, 40, 10.4, 0.3, 0.02); for (let i = 0; i < 72; i++) b.as('paint').box(i % 2 ? '#3f9c97' : '#4aa8a2', -14 + i * 0.533, 0.72, -4.67, 0.52, 1.44, 0.07, 0.02); b.as('wood').box(DARK, 5, 1.5, -4.62, 40, 0.14, 0.18, 0.03).box(DARK, 5, 0.1, -4.6, 40, 0.24, 0.2, 0.03);
    // ชั้นวางสามช่วง
    for (const x of [-10.8, -5.4, 0, 5.4, 10.8, 16.2]) {
      b.as('plaster').box('#ffe7bd', x, 2.65, -4.62, 4.7, 4.2, 0.08, 0.02); for (const k of [-1, 1]) b.box(DARK, x + k * 2.4, 2.4, -4.25, 0.16, 4.8, 0.72, 0.03); b.box(DARK, x, 4.82, -4.22, 5.1, 0.2, 0.86, 0.05);
      for (const y of [1.62, 2.72, 3.8]) { b.as('wood').box(WOOD, x, y, -4.22, 4.7, 0.11, 0.74, 0.02); b.as('steel').box(GOLD, x, y, -3.84, 4.7, 0.07, 0.03, 0.01); }
      for (let i = 0; i < 7; i++) bulb(x - 2.1 + i * 0.7, 4.66, -3.92, 0.06);
    }
    // ของบนชั้น: โหลลูกอม กล่องของขวัญ ถ้วยรางวัล กรอบรูป
    const jar = (x, y, c) => { const g = b.clear(); g.cyl('#e9f6f6', x, y + 0.26, -4.18, 0.2, 0.2, 0.5, undefined, 28); for (let i = 0; i < 22; i++) b.as('gloss').ball(c[i % c.length], x + Math.sin(i * 2.4) * 0.12, y + 0.07 + (i / 22) * 0.34, -4.18 + Math.cos(i * 2.4) * 0.12, 0.062); b.as('enamel').cyl(c[0], x, y + 0.54, -4.18, 0.17, 0.19, 0.09, undefined, 28).ball(c[0], x, y + 0.62, -4.18, 0.05); };
    const box = (x, y, w, h, c, r) => { b.as('paint').box(c, x, y + h / 2, -4.18, w, h, w * 0.9, 0.03).box(c, x, y + h, -4.18, w * 1.07, h * 0.2, w * 0.97, 0.03); b.as('cloth').box(r, x, y + h * 0.55, -4.18, w * 0.18, h * 1.13, w * 0.99, 0.01); for (const k of [-1, 1]) b.add(new T.TorusGeometry(w * 0.17, w * 0.05, 10, 22), r, { p: [x + k * w * 0.17, y + h * 1.2, -4.18], r: [0, k * 0.5, k * 0.5], s: [1.2, 0.8, 1] }); };
    const frame = (x, y, c, q) => { b.as('steel').add(new T.TorusGeometry(0.3, 0.055, 14, 44), c, { p: [x, y + 0.36, -4.3], r: [-0.12, 0, 0] }); b.as('paint').add(new T.CylinderGeometry(0.28, 0.28, 0.03, 36), q, { p: [x, y + 0.36, -4.32], r: [PI / 2 - 0.12, 0, 0] }); };
    const cup = (x, y) => { b.as('wood').box(DARK, x, y + 0.06, -4.18, 0.3, 0.12, 0.3, 0.02); b.as('steel').cyl(GOLD, x, y + 0.2, -4.18, 0.04, 0.09, 0.18, undefined, 20).cyl(GOLD, x, y + 0.42, -4.18, 0.2, 0.1, 0.3, undefined, 28); for (const k of [-1, 1]) b.add(new T.TorusGeometry(0.1, 0.022, 10, 20), GOLD, { p: [x + k * 0.21, y + 0.44, -4.18] }); };
    const Y = [1.68, 2.78, 3.86], C = [['#ff6b6b', '#ffd15c', '#7ed6a5'], ['#6fb7ff', '#ffffff'], ['#ff9f43', '#fff1c9'], ['#b98cf0', '#ffb3d1']];
    [-10.8, -5.4, 0, 5.4, 10.8, 16.2].forEach((x, k) => {
      const n = k % 3;
      jar(x - 1.95, Y[2], C[n]); box(x - 1.3, Y[2], 0.5, 0.4, [TEAL, RED, '#7b5fc4'][n], GOLD); frame(x + 1.35, Y[2], GOLD, ['#8fd0a0', '#f3b0a0', '#9cc7ee'][n]); jar(x + 1.98, Y[2], C[n + 1]);
      box(x - 1.95, Y[1], 0.46, 0.42, ['#f0b429', '#e06a8a', RED][n], CREAM); jar(x + 0.12, Y[1], C[(n + 2) % 4]); cup(x + 1.95, Y[1]); frame(x - 1.2, Y[0], ['#4f9fd8', '#6bab4a', GOLD][n], CREAM); box(x + 1.9, Y[0], 0.52, 0.44, '#5b8def', CREAM); box(x + 1.3, Y[0], 0.4, 0.3, '#ffb84d', RED);
    });
    // เคาน์เตอร์กับเครื่องคิดเงิน (แยกก้อน เพราะก้อนนี้ทอดเงา ส่วนผนังกับกันสาดไม่ทอด ไม่งั้นชั้นของมืดทั้งแถบ)
    b = solid;
    b.as('paint').box(TEAL, 0, 0.5, -1.95, 4.6, 1, 0.8, 0.1); for (let i = 0; i < 9; i++) b.as('paint').box(i % 2 ? CREAM : RED, -2.04 + i * 0.51, 0.52, -1.53, 0.49, 0.74, 0.06, 0.03); b.as('wood').box('#8f5a34', 0, 1.05, -1.93, 4.9, 0.13, 1.06, 0.06); b.as('steel').box(GOLD, 0, 0.96, -1.42, 4.82, 0.05, 0.05, 0.02).box(GOLD, 0, 0.1, -1.5, 4.66, 0.08, 0.06, 0.02);
    b.as('enamel').box(RED, 1.86, 1.36, -1.98, 0.74, 0.5, 0.6, 0.1).box(RED, 1.86, 1.68, -2.12, 0.62, 0.36, 0.26, 0.08, [-0.2, 0, 0]); b.as('glow').box('#d9ffe2', 1.86, 1.72, -1.97, 0.46, 0.16, 0.03, 0.02, [-0.2, 0, 0]); b.as('gloss'); for (let i = 0; i < 9; i++) b.ball(CREAM, 1.64 + (i % 3) * 0.21, 1.48 - (i / 3 | 0) * 0.1, -1.67, 0.05, 0.035, 0.03); b.as('steel').box(GOLD, 1.86, 1.17, -1.67, 0.6, 0.05, 0.04, 0.02);
    for (const [x, n] of [[-1.75, 6], [-1.42, 3], [-1.95, 2]]) for (let i = 0; i < n; i++) b.as('steel').cyl(i % 2 ? '#ffc43d' : '#eeb02c', x + Math.sin(i * 9 + x) * 0.015, 1.145 + i * 0.055, -1.75 + (x < -1.9 ? 0.25 : 0), 0.145, 0.145, 0.045, undefined, 28);
    // กันสาดลายทาง โคมไฟ ต้นไม้
    b = shell;
    for (let i = 0; i < 50; i++) { const x = -14.8 + i * 0.8, c = i % 2 ? CREAM : RED; b.as('cloth').box(c, x, 5.42, -3.9, 0.79, 0.05, 1.5, 0.015, [0.42, 0, 0]).add(new T.CylinderGeometry(0.395, 0.395, 0.05, 22, 1, false, -PI / 2, PI), c, { p: [x, 5.12, -3.22], r: [PI / 2, 0, 0] }); }
    for (const x of [-3.1, 3.1, 8.5]) { b.as('iron').cyl('#3a3134', x, 6.4, -1.6, 0.018, 0.018, 4.4); b.as('enamel').add(new T.SphereGeometry(0.46, 32, 14, 0, PI * 2, 0, PI / 2), TEAL, { p: [x, 4.1, -1.6], s: [1, 0.72, 1] }); bulb(x, 4.1, -1.6, 0.17); }
    b = solid; for (const x of [-3.7, 3.7]) { b.as('china').cyl(CREAM, x, 0.36, -1.7, 0.4, 0.3, 0.72, undefined, 32); b.as('soil').cyl('#4a3222', x, 0.7, -1.7, 0.36, 0.36, 0.05, undefined, 28); for (let i = 0; i < 16; i++) { const a = i * 2.4, k = 0.35 + (i % 4) * 0.16; b.as('leaf').ball(['#4f9d4a', '#3f8a45', '#6bb457'][i % 3], x + Math.sin(a) * k * 0.62, 1 + (i % 5) * 0.2, -1.7 + Math.cos(a) * k * 0.62, 0.11, 0.4, 0.035, [Math.cos(a) * 0.75, a, -Math.sin(a) * 0.3]); } }
    return [CP.solidMesh(shell, false), CP.solidMesh(solid)];
  }
  const AIR = { ...CP.THEME.market, sky: '#ffe3bd', sea: ['#c98f5c', '#e3b27c'], a: '#d9a368', b: '#c98f5c', sun: '#fff0d4', amb: ['#fff2dc', '#c98f5c'] }; // แสงสะท้อนในห้อง โทนอุ่น ไม่ติดสีฟ้าของท้องฟ้า
  const WARES = [[0, 11, 3, -0.6, 2], [0, 10, 5, 0.75, 2], [0, 14, 0, -0.65, 1], [0, 5, 0, 1.15, 1], [0, 15, 1, -2, 0], [0, 8, 2, 0, 0], [0, 13, 0, 0.7, 0]]; // ของแต่งตัววางโชว์: หมวด ชิ้น สี ตำแหน่ง ชั้น
  Object.assign(CP.View.prototype, {
    // เปิดหรือปิดห้องร้าน  ปิดฉากครัวไว้ข้างหลัง ไม่ต้องสร้างใหม่ตอนออก
    den(on) {
      if (!on === !this.inDen) return; this.inDen = !!on; this.snap = true; this.mapK && (this.map.visible = !on); this.haz.g.visible = !on; const th = CP.THEME[this.stage.id];
      if (on && !this.denG) { const g = this.denG = new T.Group(); g.add(...room()); [-5.4, 0, 5.4, 10.8].forEach((x, n) => WARES.forEach(([c, i, t, dx, s], k) => { if ((k + n) % 2 && n !== 1) return; const m = CP.makeFood(`wear:${c}:${i}:${t}`), q = m.geometry; q.computeBoundingBox(); const B = q.boundingBox, z = 0.62 / Math.max(B.max.x - B.min.x, 0.4), h = B.max.y - B.min.y, f = Math.min(z, 0.72 / h); m.scale.setScalar(f); m.position.set(x + dx - (B.max.x + B.min.x) / 2 * f, [1.68, 2.78, 3.86][s] - B.min.y * f, -4.15 - (B.max.z + B.min.z) / 2 * f); m.castShadow = false; m.receiveShadow = true; g.add(m); }));
        const k = CP.makeAnimal(CP.KEEPER.animal, 0, CP.KEEPER.wear); this.scene.add(g, k); k.userData.ring = new T.Object3D(); this.host = { m: k, ry: 0, lx: 0, lz: 0, pop: 1, chop: 0, blink: 1 }; }
      if (this.denG) this.denG.visible = this.host.m.visible = !!on;
      this.sun.color.set(on ? '#fff0d4' : th.sun); this.hemi.color.set(on ? '#fff2dc' : th.amb[0]); this.hemi.groundColor.set(on ? '#c98f5c' : th.amb[1]); this.relight(); if (on) this.hemi.intensity = 1.15; this.sun.shadow.needsUpdate = true;
    },
    denAir() { return (this.denEnv || (this.denEnv = CP.makeEnv(this.r, AIR))).texture; },
    // เจ้าของร้าน: solo = ไม่มีตัวละครยืนหน้าร้าน เจ้าของร้านจึงมายืนกลางเคาน์เตอร์
    denStep(dt, solo, trio, scale) {
      const a = this.host, x = this.lobbyX[0] ?? 8, to = solo ? 0 : trio ? -0.62 : this.cam.aspect < 1 ? -1.15 : -1.3; a.at = a.at === undefined || this.snap ? to : a.at + (to - a.at) * Math.min(1, dt * 6); a.m.scale.setScalar(scale);
      this.denG.position.set(x, 0, 17.4); const hi = a.hi = Math.max(0, (a.hi || 0) - dt); this.pose(a, { x: x + a.at, y: 0, z: 17.4 - 2.75, vx: 0, vz: 0, fx: -a.at * 0.12, fz: 1, stun: 0, walk: 0, dashT: 0, inv: 0 }, dt, { noRing: true, face: 'Happy', wave: hi > 0 }); a.m.position.y = 0.55; // ยืนบนแท่นหลังเคาน์เตอร์ จะได้เห็นเต็มหน้า
    },
    keeperFeel(n, hi) { const a = this.host; if (!a) return; if (hi) a.hi = 1.6; else a.mood = { n, t: 1.8 }; },
  });
}
