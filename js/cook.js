// การแสดงของเตาแต่ละแบบ: ก่อนทำ (ของหล่นลงเตา) → ระหว่างทำ → เสร็จ → ไหม้ ใช้ทั้งในเกมและในสมุดเมนู
globalThis.CP = globalThis.CP || {};
{
  const T = THREE, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = k => (Math.random() - 0.5) * k;
  const TOP = { boil: 1.0, stir: 0.9, curry: 1.01, fry: 1.09, grill: 1.065, dessert: 0.97, set: 0.86, steam: 1.17, bake: 0.8, blend: 1.0 }; // ระดับที่ของลอย/วางอยู่
  const RAD = { boil: 0.25, stir: 0.25, curry: 0.25, fry: 0.27, grill: 0.3, dessert: 0.21, set: 0.24, steam: 0.27, bake: 0.2, blend: 0.12 };
  const LIQ = { boil: 0.33, curry: 0.335, dessert: 0.318 };
  const TINT = { // สีของแต่ละชิ้นตอนสุก
    boil: { meat: '#b98a6a', shrimp: '#ff8a4c', lettuce: '#4b9a38', tomato: '#d8402a' }, stir: { meat: '#8a4a22', shrimp: '#ff8a4c', lettuce: '#3a8a30', rice: '#f0c566', tomato: '#cf3a22' },
    curry: { meat: '#a8653a', shrimp: '#ff7d3e', lettuce: '#3f8a34', tomato: '#cf3a22' }, fry: { meat: '#cf8230', shrimp: '#eeb850', lettuce: '#b5a040', dough: '#d9963f', octopus: '#c2405e', chicken: '#c47a24' },
    grill: { meat: '#8a4520', shrimp: '#ff7a35', tomato: '#c8321f', dough: '#dd9c48', cheese: '#ffb03a' }, dessert: {}, set: { shrimp: '#ff8a4c' }, blend: {},
    steam: { meat: '#b98a6a', shrimp: '#ff8a4c', lettuce: '#4b9a38', tomato: '#d8402a', dough: '#fffaf0', fish: '#f3dcc0' }, bake: { shrimp: '#ff8a4c', tomato: '#c8321f', dough: '#dd9c48', cheese: '#ffb03a', egg: '#ffc02e' },
  };
  const rot = (m, r) => { m.rotation.set(...r); return m; };
  const TOOL = { // จุดกำเนิดอยู่ที่ปลายอุปกรณ์
    boil: spoon, curry: spoon,
    stir: b => { // ตะหลิวเหล็กมีร่อง ด้ามไม้
      b.as('steel').box('#c9d0d6', 0, 0.02, 0, 0.18, 0.012, 0.15, 0.005); for (const k of [-1, 0, 1]) b.as('iron').box('#4a4f57', -0.01, 0.028, k * 0.04, 0.1, 0.004, 0.012, 0.001); b.as('steel').cyl('#b4bcc4', 0.19, 0.17, 0, 0.012, 0.016, 0.42, [0, 0, -0.85], 12); b.as('wood').cyl('#8a4f2c', 0.41, 0.365, 0, 0.032, 0.024, 0.24, [0, 0, -0.85], 16); b.ball('#74401f', 0.505, 0.448, 0, 0.032);
    },
    fry: b => { // ตะกร้าลวดสานถี่ ด้ามดำยาว
      b.as('steel'); for (const [y, r, t] of [[0.15, 0.32, 0.013], [0.075, 0.31, 0.005], [0, 0.3, 0.009]]) b.add(new T.TorusGeometry(r, t, 6, 36), '#d3dae0', { p: [0, y, 0], r: [Math.PI / 2, 0, 0] });
      for (let i = 0; i < 11; i++) { const o = (i - 5) * 0.054, l = 2 * Math.sqrt(0.092 - o * o); b.box('#aeb7bf', o, 0, 0, 0.006, 0.006, l, 0.001); b.box('#aeb7bf', 0, 0, o, l, 0.006, 0.006, 0.001); } for (let i = 0; i < 26; i++) b.box('#c3ccd3', Math.cos(i * 0.2417) * 0.311, 0.075, Math.sin(i * 0.2417) * 0.311, 0.006, 0.15, 0.006, 0.001);
      for (const k of [-1, 1]) b.box('#b4bcc4', k * 0.035, 0.21, 0.4, 0.012, 0.012, 0.24, 0.004, [-0.6, 0, 0]); b.as('enamel').box('#24262b', 0, 0.325, 0.58, 0.075, 0.05, 0.24, 0.024, [-0.6, 0, 0]);
    },
    grill: b => { b.as('steel'); for (const k of [-1, 1]) { b.box('#c9d0d6', 0.2, 0.18, k * 0.035, 0.5, 0.01, 0.026, 0.004, [0, k * 0.08, 0.72]); b.box('#c9d0d6', 0.01, 0.015, k * 0.045, 0.07, 0.012, 0.05, 0.005, [0, 0, 0.4]); } b.as('wood').box('#8a4f2c', 0.44, 0.395, 0, 0.16, 0.03, 0.085, 0.014, [0, 0, 0.72]); },
    dessert: b => { b.as('steel'); for (let i = 0; i < 6; i++) b.add(new T.TorusGeometry(0.075, 0.006, 5, 18), '#eef3f7', { p: [0, 0.1, 0], r: [0, i * 0.524, 0], s: [1, 1.5, 1] }); b.cyl('#dfe6ec', 0, 0.26, 0, 0.018, 0.018, 0.12, [0, 0, 0], 8); b.as('paint').cyl('#ff7fae', 0, 0.42, 0, 0.032, 0.026, 0.24, [0, 0, 0], 12); },
  };
  TOOL.steam = b => { // ฝาไม้ไผ่สานลายขัด มีหูจับหวาย
    const g = new T.LatheGeometry(Array.from({ length: 22 }, (_, i) => { const k = 1 - i / 21; return new T.Vector2(0.385 * k, 0.095 * (1 - k * k) + 0.02); }), 96);
    b.as('wood').add(g, (x, y, z) => { const u = Math.floor((x + z) * 13 + 40), v = Math.floor((x - z) * 13 + 40); return (u + v) % 2 ? ((u % 4) < 2 ? '#e3bd80' : '#d9b072') : ((v % 4) < 2 ? '#bd8f4f' : '#c89a5a'); }, {});
    b.add(new T.LatheGeometry([[0.375, 0], [0.418, 0], [0.424, 0.02], [0.418, 0.045], [0.385, 0.05]].map(q => new T.Vector2(...q)), 56), '#cf9f5c', {}); b.add(new T.TorusGeometry(0.42, 0.011, 6, 56), '#9a6a34', { p: [0, 0.022, 0], r: [Math.PI / 2, 0, 0] });
    for (const k of [-1, 1]) b.add(new T.TorusGeometry(0.075, 0.013, 8, 20, Math.PI), '#9a6a34', { p: [0, 0.1, k * 0.014], r: [0, 0.5, 0] });
  };
  TOOL.bake = b => { b.as('wood').cyl('#d3a262', 0, -0.03, 0, 0.3, 0.29, 0.028, [0, 0, 0], 48); b.box('#c08f50', 0, -0.03, 0.36, 0.13, 0.026, 0.14, 0.012); b.box('#b5803f', 0, -0.03, 0.52, 0.062, 0.03, 0.34, 0.013); };
  TOOL.blend = b => { b.as('enamel').add(new T.LatheGeometry([[0, 0.07], [0.09, 0.07], [0.2, 0.055], [0.268, 0.03], [0.285, 0], [0.285, -0.035], [0.25, -0.04]].reverse().map(q => new T.Vector2(...q)), 48), '#dc4a41', {}); b.as('paint').cyl('#f2b33c', 0, 0.09, 0, 0.085, 0.095, 0.05, [0, 0, 0], 32); };
  TOOL.set = b => { b.as('wood'); for (const k of [-1, 1]) { b.cyl('#a8482c', 0.17, 0.24, k * 0.03, 0.017, 0.009, 0.56, [k * 0.05, 0, -0.62], 8); b.cyl('#ffd76a', 0.3, 0.42, k * 0.042, 0.019, 0.018, 0.05, [k * 0.05, 0, -0.62], 8); } };
  function spoon(b) { // ทัพพีไม้
    b.as('wood').ball('#b9783c', 0, 0.02, 0, 0.1, 0.035, 0.075); b.ball('#8f5526', 0, 0.042, 0, 0.074, 0.018, 0.053); b.cyl('#b9783c', 0.17, 0.27, 0, 0.02, 0.026, 0.56, [0, 0, -0.55], 14); b.ball('#a5672f', 0.317, 0.51, 0, 0.028);
  }
  const geo = {}, shared = (k, f) => { if (!geo[k]) { const b = new CP.Builder(); f(b); geo[k] = b.geo(); } return geo[k]; };
  const disc = m => shared('liq' + m, b => b.as('gloss').cyl('#ffffff', 0, 0, 0, LIQ[m], LIQ[m], 0.02, [0, 0, 0], 28));
  // เส้นกะทิ/ครีมหมุนวนบนผิว
  const swirl = m => shared('sw' + m, b => { b.as('gloss'); for (let i = 0; i < 3; i++) for (let k = 0; k < 7; k++) { const a = i * 2.09 + k * 0.42, r = LIQ[m] * (0.12 + k * 0.125); b.ball('#fffaf0', Math.cos(a) * r, 0, Math.sin(a) * r, 0.05, 0.006, 0.02 - k * 0.0015, [0, -a - 1.2, 0]); } });

  CP.Vessel = class {
    constructor(parent, method, x, z) {
      this.m = method; this.cold = !!CP.METHODS[method].cold; this.x = x; this.z = z; this.g = new T.Group(); this.g.position.set(x, 0, z); this.g.visible = false; parent.add(this.g); this.parent = parent;
      this.slots = []; this.e = 0; this.p = Math.random() * 9; this.last = 'empty'; this.lift = 0.26; this.beat = 0;
      const add = (g, mat) => { const m = new T.Mesh(g, mat); m.receiveShadow = true; this.g.add(m); return m; };
      if (LIQ[method]) { this.liq = add(disc(method), CP.makeSolid(undefined, undefined, true)); this.liq.position.y = TOP[method] - 0.005; this.c0 = new T.Color(CP.METHODS[method].base); }
      if (method === 'curry' || method === 'dessert') { this.sw = add(swirl(method), CP.solid); this.sw.position.y = TOP[method] + 0.008; }
      if (method === 'blend') this.jug = add(shared('jug', b => b.as('gloss').cyl('#ffffff', 0, 0.5, 0, 0.245, 0.225, 1, [0, 0, 0], 28)), CP.makeSolid()); // น้ำปั่นในโถ ยืดตามปริมาณ
      this.tool = add(shared('tool' + method, TOOL[method]), CP.solid);
    }
    drop() { for (const s of this.slots) { s.pcs.forEach(m => this.g.remove(m)); s.mat.dispose(); } this.slots = []; }
    dispose() { this.drop(); for (const m of [this.liq, this.jug]) if (m) m.material.dispose(); this.parent.remove(this.g); }
    sync(ins) { // ของในเตาเปลี่ยน: เก็บชิ้นเดิมไว้ เติมเฉพาะชิ้นใหม่
      const bad = this.slots.findIndex((s, i) => s.ing !== ins[i]);
      if (bad >= 0) for (const s of this.slots.splice(bad)) { s.pcs.forEach(m => this.g.remove(m)); s.mat.dispose(); }
      while (this.slots.length < ins.length) {
        const ing = ins[this.slots.length], u = new T.Vector2(), mat = CP.makeSolid({ value: u }, { value: new T.Color(TINT[this.m][ing] || '#000') }, true);
        const pcs = Array.from({ length: ing === 'shrimp' || CP.LITE ? 3 : 4 }, () => { const m = new T.Mesh(CP.foodGeo('bit:' + ing), mat); m.receiveShadow = true; this.g.add(m); return m; });
        this.slots.push({ ing, u, mat, pcs, age: 0, wet: 0 });
      }
    }
    // boost = 1 เมื่อมีคนลงมือทำอยู่
    update(s, dt, t, boost, fx) {
      const ph = CP.phase(s), m = this.m; this.g.visible = ph !== 'empty';
      if (ph === 'empty') { if (this.last !== 'empty') this.drop(); this.last = ph; this.e = 0; this.lift = 0.26; return; }
      this.sync(s.in); const cook = ph === 'cook', done = ph === 'done' || ph === 'season', X = this.x, Z = this.z, top = TOP[m];
      if (ph !== this.last) { if (cook && this.last === 'prep') this.ignite(fx); if (ph === 'done' && ['cook', 'season'].includes(this.last)) this.finish(fx); this.last = ph; }
      this.e += ((cook ? 1 + boost * 0.9 : done ? 0.28 : 0.1) - this.e) * Math.min(1, dt * 6); const e = this.e; this.p += dt * e; const p = this.p;
      this.lift += ((cook ? 0 : 0.26) - this.lift) * Math.min(1, dt * 7);
      const bx = m === 'fry' && cook ? Math.sin(p * 9) * 0.02 * (1 + boost * 2) : 0, by = this.lift + (m === 'fry' && cook && boost ? Math.abs(Math.sin(p * 4.5)) * 0.09 : 0);
      const n = this.slots.reduce((a, q) => a + q.pcs.length, 0); let k = 0;
      this.slots.forEach((q, qi) => {
        q.age += dt; q.u.set(TINT[m][q.ing] ? s.cookP : 0, ph === 'burnt' ? 1.2 : done ? clamp((s.burnP - 0.35) / 0.65) * 0.9 : 0);
        q.pcs.forEach((o, j) => {
          const i = k++, a0 = (j * this.slots.length + qi) * 2.4, r = RAD[m] * Math.sqrt((j * this.slots.length + qi + 0.5) / n), w = i * 1.7; let x, z, y = top, sc = 1; const R = [0, a0, 0];
          if (m === 'boil') { const a = a0 + p * 0.9; x = Math.cos(a) * r; z = Math.sin(a) * r; y += Math.sin(p * 5 + w) * 0.045 * Math.min(1.3, e); R[0] = Math.sin(p * 3 + w) * 0.7 * e; R[2] = Math.cos(p * 2.6 + w) * 0.6 * e; }
          else if (m === 'stir') { const c = (p * 1.25 + i * 0.29) % 1, h = Math.sin(c * Math.PI) * (0.2 + (i % 3) * 0.13) * clamp(e - 0.3, 0, 1.4), a = a0 + p * 0.7, k2 = r * (1 - h * 0.5); x = Math.cos(a) * k2; z = Math.sin(a) * k2 - h * 0.12; y += r * r * 0.9 + h; R[0] = h > 0.01 ? c * 6.28 : 0; R[1] = a; }
          else if (m === 'curry') { const a = a0 + p * 0.55; x = Math.cos(a) * r; z = Math.sin(a) * r; y += -0.012 + Math.sin(p * 1.8 + w) * 0.014; R[0] = Math.sin(p + w) * 0.25; }
          else if (m === 'fry') { x = Math.cos(a0) * r + bx + Math.sin(p * 17 + w) * 0.008 * e; z = Math.sin(a0) * r + Math.cos(p * 15 + w) * 0.008 * e; y += by - 0.03 + (cook ? Math.abs(Math.sin(p * 11 + w)) * 0.035 : 0); R[2] = cook ? Math.sin(p * 12 + w) * 0.18 : 0; }
          else if (m === 'grill') { // เรียงบนตะแกรง พลิกทีละชิ้น
            const cols = Math.ceil(n / 3), c = (p * 0.5 + i / n) % 1, f = cook && c < 0.2 ? c / 0.2 : 0; x = ((i % cols) - (cols - 1) / 2) * Math.min(0.24, 0.72 / cols); z = (Math.floor(i / cols) - 1) * 0.25; y += Math.sin(f * Math.PI) * 0.34; R[0] = f * f * (3 - 2 * f) * 6.283; R[1] = 0.25 * ((i % 3) - 1);
            if (f > 0 && !(q.fl || [])[j]) this.flare(fx, x, z); (q.fl = q.fl || [])[j] = f > 0;
          } else if (m === 'set') { // คีบเรียงทีละชิ้น จากริมเสื่อมาซ้อนกันตรงกลาง
            const g = clamp(s.cookP * (n + 1) - i), f = g * g * (3 - 2 * g), k2 = 0.12 + r * 0.95 - f * (0.06 + r * 0.5), a = a0 + f * 1.2; x = Math.cos(a) * k2 * 1.05; z = Math.sin(a) * k2 * 0.85; y += Math.sin(g * Math.PI) * 0.3 + f * (0.02 + (i % 3) * 0.045); R[0] = Math.sin(g * Math.PI) * 0.9; R[1] = a0 + f * 2; if (g > 0 && g < 1) { this.hx = x; this.hy = y; this.hz = z; }
          } else if (m === 'steam') { // นอนนิ่งในซึ้ง พองขึ้นเล็กน้อย
            x = Math.cos(a0) * r; z = Math.sin(a0) * r; y += cook ? Math.sin(p * 6 + w) * 0.006 : 0; sc = 0.95 + 0.16 * s.cookP;
          } else if (m === 'bake') { // อยู่บนพาย เลื่อนเข้าออกปากเตา
            x = Math.cos(a0) * r; z = Math.sin(a0) * r * 0.7 + this.slide(); y += (i % 3) * 0.02; sc = 0.85 + 0.2 * s.cookP;
          } else if (m === 'blend') { // หมุนในโถ แหลกลงจนเหลือแต่น้ำ
            const a = a0 + p * 9 * (cook ? 1 : 0); x = Math.cos(a) * r; z = Math.sin(a) * r; y += (i % 4) * 0.07 + (cook ? Math.sin(p * 13 + w) * 0.05 : 0); R[0] = cook ? p * 6 + w : w; sc = 0.95 * (1 - s.cookP * 0.98);
          } else { const a = a0 + p * 2.4; x = Math.cos(a) * r; z = Math.sin(a) * r; y += Math.sin(p * 4 + w) * 0.03 * e; R[0] = p * 1.5 + w; sc = 1 - 0.3 * s.cookP; }
          const d = q.age - j * 0.06; if (d < 0.3) { y += (1 - Math.max(0, d / 0.3) ** 2) * 1.05; R[0] += d * 12; } else if (!q.wet && j === 0) { q.wet = 1; this.plop(fx, x, z); }
          o.position.set(x, y, z); rot(o, R); o.scale.setScalar(sc * (q.age < 0.9 ? 1 + Math.sin(clamp((d - 0.3) / 0.4) * Math.PI) * 0.18 : 1));
        });
      });
      if (this.liq) { this.liq.material.color.copy(this.c0).lerp(C1.set(s.dish && s.dish.sauce ? s.dish.sauce : CP.METHODS[m].base), clamp(s.cookP * 1.25)); if (ph === 'burnt') this.liq.material.color.set('#1d1210'); this.liq.position.y = top - 0.005 + Math.sin(p * 9) * 0.004 * e; }
      if (this.jug) { const f = clamp(s.cookP * 1.3); this.jug.visible = f > 0.02; this.jug.scale.set(1, 0.06 + f * 0.27 + Math.sin(p * 17) * 0.012 * (cook ? 1 : 0), 1); this.jug.position.y = 0.93; this.jug.material.color.set(s.dish && s.dish.sauce || '#ffffff'); }
      if (this.sw) { this.sw.visible = ph !== 'burnt' && ph !== 'prep'; this.sw.rotation.y = -p * (m === 'curry' ? 0.9 : 3.2); const g = m === 'dessert' && done ? 1 : 0.9; this.sw.scale.set(g, m === 'dessert' ? 1 + s.cookP * 5 : 1, g); }
      this.hand(p, e, cook, by, bx, top); if (fx) this.air(s, ph, dt, t, e, fx);
    }
    slide() { return 0.14 + this.lift * 0.95; } // lift 0.26 = อยู่นอกเตา, 0 = อยู่ในเตา
    hand(p, e, cook, by, bx, top) { // ท่าของอุปกรณ์
      const o = this.tool, m = this.m, w = clamp(e); o.visible = true;
      if (m === 'fry') { o.position.set(bx, top + by - 0.07, 0); o.rotation.set(0, 0, cook ? Math.sin(p * 9) * 0.03 : 0); }
      else if (m === 'stir') { const a = p * 5; o.position.set(Math.cos(a) * 0.13, top + 0.03 + Math.max(0, Math.sin(a * 1.0)) * 0.14 * w, Math.sin(a) * 0.1); o.rotation.set(0, -0.3 + Math.sin(a) * 0.4, Math.sin(a) * 0.35 * w); }
      else if (m === 'grill') { const c = (p * 1.4) % 1; o.position.set(-0.15 + Math.sin(p * 1.7) * 0.25, top + 0.06 + Math.abs(Math.sin(c * Math.PI)) * 0.2, Math.cos(p * 1.2) * 0.2); o.rotation.set(0, 0.3, 0); }
      else if (m === 'steam') { const u = this.lift / 0.26; o.position.set(0, 1.265 + u * 0.2 + (cook ? Math.abs(Math.sin(p * 7)) * 0.03 : 0), -u * 0.46); o.rotation.set(-u * 1.15, 0, cook ? Math.sin(p * 11) * 0.025 : 0); } // ฝาซึ้ง เปิดพิงด้านหลังเมื่อไม่ได้นึ่ง
      else if (m === 'bake') { o.position.set(0, top, this.slide()); o.rotation.set(0, 0, 0); }
      else if (m === 'blend') { o.visible = cook; o.position.set(Math.sin(p * 40) * 0.006, 1.37, Math.cos(p * 37) * 0.006); o.rotation.set(0, 0, 0); }
      else if (m === 'set') { o.visible = cook; o.position.set(this.hx || 0, (this.hy || top) + 0.03, this.hz || 0); o.rotation.set(0, 0.3, Math.sin(p * 9) * 0.06); }
      else if (m === 'dessert') { const a = p * 11; o.position.set(Math.cos(a) * 0.11, top - 0.02, Math.sin(a) * 0.11); o.rotation.set(0.25 + Math.sin(a) * 0.18, a * 2, -0.35 + Math.cos(a) * 0.18); }
      else { const a = p * (m === 'curry' ? 1.7 : 2.8); o.position.set(Math.cos(a) * 0.17, top - 0.02, Math.sin(a) * 0.17); o.rotation.set(Math.sin(a) * 0.12, -0.5 + Math.sin(a) * 0.3, Math.cos(a) * 0.1); }
    }
    steam(fx, a, c = '#ffffff', up = 0.75, s = 0.13) { fx.add({ x: this.x + rnd(0.34), y: TOP[this.m] + 0.08, z: this.z + rnd(0.3), vx: rnd(0.2), vy: up, s, grow: 2.7, c, a, life: 1.15, shape: 'puff', vr: 0.6 }); }
    plop(fx, x, z) { if (!fx) return; const m = this.m, c = { boil: '#dff3fa', curry: '#fff6e2', fry: '#ffe08a', stir: '#fff0c0', grill: '#ffb060', dessert: '#ffffff', set: '#fff6d8', steam: '#ffffff', bake: '#fff0d0', blend: '#ffffff' }[m]; fx.burst(8, { x: this.x + x, y: TOP[m] + 0.04, z: this.z + z, s: 0.055, c, a: 0.95, g: 9, life: 0.45, shape: 'puff' }, 1, 2.6); fx.add({ x: this.x + x, y: TOP[m] + 0.05, z: this.z + z, s: 0.1, grow: 3, c: '#ffffff', a: 0.7, shape: 'ring', life: 0.35 }); if (!this.cold) this.steam(fx, 0.5); }
    ignite(fx) { // ของครบสูตร ไฟติด
      if (!fx) return; const X = this.x, Z = this.z, cold = this.cold, c = cold ? ['#ffffff', '#ffd0e4', '#cfeeff'] : ['#ff7a1a', '#ffd23c', '#ff4a10'];
      fx.add({ x: X, y: 0.85, z: Z, s: 0.45, grow: 2.2, c: cold ? '#ffc0dc' : '#ff8a2a', a: 0.95, add: 1, life: 0.4 }); fx.add({ x: X, y: 0.95, z: Z, s: 0.4, grow: 2.6, c: '#ffffff', a: 0.8, add: 0.6, shape: 'ring', life: 0.4 });
      for (let i = 0; i < 14; i++) { const a = i * 0.449; fx.add({ x: X + Math.cos(a) * 0.4, y: 0.8, z: Z + Math.sin(a) * 0.4, vx: Math.cos(a) * 0.5, vz: Math.sin(a) * 0.5, vy: 1.6 + Math.random(), s: cold ? 0.12 : 0.15, grow: 0.4, c: c[i % 3], a: 1, add: 1, g: cold ? 4 : 0, life: 0.45, shape: cold ? 'star' : 'soft' }); }
    }
    finish(fx) { if (!fx) return; fx.burst(12, { x: this.x, y: TOP[this.m] + 0.15, z: this.z, s: 0.17, c: ['#ffffff', '#ffe14a', CP.METHODS[this.m].color], a: 1, add: 0.9, shape: 'star', life: 0.7, drag: 2 }, 2, 2.4); if (!this.cold) for (let i = 0; i < 6; i++) this.steam(fx, 0.6); }
    flare(fx, x, z) { if (!fx) return; for (let i = 0; i < 4; i++) fx.add({ x: this.x + x + rnd(0.1), y: 1, z: this.z + z, vy: 1.1 + Math.random() * 0.6, s: 0.11, grow: 0.3, c: ['#ff7a1a', '#ffd23c'][i % 2], a: 0.95, add: 1, life: 0.32 }); fx.burst(4, { x: this.x + x, y: 1.05, z: this.z + z, s: 0.035, c: '#ffd76a', a: 1, add: 1, g: 6, life: 0.5 }, 0.8, 2.2); }
    air(s, ph, dt, t, e, fx) { // ไอน้ำ ฟอง ควัน ประกาย ตามวิธีทำ
      const m = this.m, X = this.x, Z = this.z, top = TOP[m], q = CP.LITE ? 0.6 : 1, on = n => Math.random() < dt * n * q, cook = ph === 'cook', hot = !this.cold, fk = 0.86 + Math.sin(t * 23 + X) * 0.08 + Math.sin(t * 37 + Z * 3) * 0.06;
      if (hot && ph !== 'prep') { const bad = ph === 'burnt' || s.burnP > 0.5; if (m === 'grill') { fx.put(X, 0.98, Z, 0.62 * fk, bad ? '#ff2a10' : '#ff6a1a', 0.55, 1, 'floor'); } else if (m === 'bake') { fx.put(X, 0.95, Z + 0.24, 0.62 * fk, bad ? '#ff2a10' : '#ff7a1a', 0.6); } else { fx.put(X, 0.735, Z, 0.86 * fk, bad ? '#ff2a10' : '#ff7a1a', 1, 1, 'floor'); fx.put(X, 0.737, Z, 0.72 * fk, bad ? '#ff5a20' : '#ffb03a', 1, 1, 'floor'); } }
      if (ph === 'done') { const k = 0.5 + Math.sin(t * 5) * 0.2; fx.put(X, top + 0.05, Z, 0.75, '#ffe14a', k * 0.55, 1, 'floor'); if (on(4)) fx.add({ x: X + rnd(0.6), y: top + 0.1, z: Z + rnd(0.5), vy: 0.7, s: 0.1, c: '#fff3b0', a: 1, add: 1, shape: 'star', life: 0.7 }); }
      if (ph === 'burnt' || (ph === 'done' && s.burnP > 0.45)) { const v = ph === 'burnt' ? 1 : s.burnP; if (on(ph === 'burnt' ? 9 : 5)) fx.add({ x: X + rnd(0.25), y: top + 0.1, z: Z, vx: 0.15, vy: 1.1, s: 0.17, grow: 3, c: ph === 'burnt' ? '#1d181c' : '#5a5054', a: 0.35 + v * 0.35, life: 1.3, shape: 'puff', vr: 0.8 }); if (ph === 'burnt') return; }
      if (!cook) { if (hot && on(ph === 'done' ? 3 : 1.5)) this.steam(fx, 0.35); return; }
      const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 0.28, x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r;
      if (m === 'boil') { if (on(5 * e)) this.steam(fx, 0.5, '#ffffff', 0.9, 0.16); if (on(22 * e)) fx.add({ x, y: top + 0.03, z, s: 0.035, grow: 2.4, c: '#ffffff', a: 0.95, shape: 'ring', life: 0.32 }); if (on(5 * e)) fx.burst(1, { x, y: top + 0.03, z, s: 0.03, c: '#e8f7fc', a: 1, g: 8, life: 0.35 }, 0.4, 1.6); }
      else if (m === 'stir') { if (on(3 * e)) this.steam(fx, 0.35); if (on(12 * e)) fx.burst(1, { x, y: top + 0.05, z, s: 0.045, c: '#ffe08a', a: 1, add: 1, g: 9, life: 0.4 }, 1.1, 2.4); if ((this.beat += dt * e) > 1.35) { this.beat = 0; for (let i = 0; i < 12; i++) { const b = i * 0.524; fx.add({ x: X + Math.cos(b) * 0.36, y: top + 0.05, z: Z + Math.sin(b) * 0.36, vx: -Math.cos(b) * 0.35, vz: -Math.sin(b) * 0.35, vy: 1.5 + Math.random() * 0.9, s: 0.17, grow: 0.3, c: ['#ff6a1a', '#ffc23c', '#ff8a2a'][i % 3], a: 0.95, add: 1, life: 0.42 }); } } }
      else if (m === 'curry') { const c = s.dish.sauce; if (on(3 * e)) this.steam(fx, 0.42, '#fff2dc', 0.6, 0.17); if (on(7 * e)) { fx.add({ x, y: top + 0.03, z, s: 0.05, grow: 1.9, c, a: 1, life: 0.42, shape: 'puff' }); fx.add({ x, y: top + 0.05, z, s: 0.06, grow: 2, c: '#fff6e2', a: 0.9, life: 0.42, shape: 'ring' }); } }
      else if (m === 'fry') { if (on(2.5 * e)) this.steam(fx, 0.3); for (let i = 0; i < 2; i++) if (on(24 * e)) { const b = Math.random() * 6.28, d = 0.1 + Math.random() * 0.24; fx.add({ x: X + Math.cos(b) * d, y: top - 0.01, z: Z + Math.sin(b) * d, vy: 0.12, s: 0.026 + Math.random() * 0.022, grow: 1.5, c: ['#fff2c0', '#ffe08a'][i], a: 0.95, life: 0.3, shape: 'puff' }); } if (on(6 * e)) fx.burst(1, { x, y: top + 0.04, z, s: 0.032, c: '#ffd34a', a: 1, add: 0.7, g: 9, life: 0.45 }, 1.1, 2.7); }
      else if (m === 'grill') { if (on(3.5 * e)) fx.add({ x, y: top + 0.05, z, vx: rnd(0.2), vy: 0.85, s: 0.14, grow: 2.8, c: '#cfc6c2', a: 0.4, life: 1.2, shape: 'puff', vr: 0.7 }); if (on(5 * e)) fx.add({ x, y: 1, z, vx: rnd(0.5), vz: rnd(0.4), vy: 1.4, s: 0.03, c: '#ffb03a', a: 1, add: 1, life: 0.8 }); }
      else if (m === 'steam') { if (on(9 * e)) this.steam(fx, 0.5, '#ffffff', 0.95, 0.16); if (on(14 * e)) { const b = Math.random() * 6.28; fx.add({ x: X + Math.cos(b) * 0.4, y: 1.27, z: Z + Math.sin(b) * 0.4, vx: Math.cos(b) * 1.1, vz: Math.sin(b) * 1.1, vy: 0.25, s: 0.08, grow: 2.8, c: '#ffffff', a: 0.6, life: 0.5, shape: 'puff' }); } }
      else if (m === 'bake') { if (on(9 * e)) fx.add({ x: X + rnd(0.4), y: 0.85, z: Z + 0.2, vx: rnd(0.3), vy: 0.9, vz: 0.25, s: 0.1, grow: 0.3, c: ['#ff7a1a', '#ffd23c'][Math.random() * 2 | 0], a: 0.9, add: 1, life: 0.4 }); if (on(3 * e)) fx.add({ x: X + 0.18, y: 1.48, z: Z - 0.3, vx: 0.1, vy: 0.8, s: 0.11, grow: 2.8, c: '#cfc6c2', a: 0.45, life: 1.2, shape: 'puff', vr: 0.7 }); }
      else if (m === 'blend') { if (on(12 * e)) fx.burst(1, { x: X + rnd(0.3), y: 1.36, z: Z + rnd(0.3), s: 0.035, c: s.dish.sauce, a: 1, g: 8, life: 0.4 }, 0.8, 1.8); if (on(5 * e)) fx.burst(1, { x, y: 1.4, z, s: 0.09, c: '#ffffff', a: 1, add: 0.8, shape: 'star', g: 2, life: 0.5 }, 0.7, 1.4); }
      else if (m === 'set') { if (on(6 * e)) fx.burst(1, { x, y: top + 0.12, z, s: 0.09, c: ['#ffffff', '#fff0a0', '#c8f0b0'][Math.random() * 3 | 0], a: 1, add: 0.8, shape: 'star', g: 2, life: 0.55 }, 0.7, 1.5); }
      else { if (on(4 * e)) { const b = Math.random() * 6.28; fx.add({ x: X + Math.cos(b) * 0.36, y: top + 0.06, z: Z + Math.sin(b) * 0.36, vx: Math.cos(b) * 0.4, vz: Math.sin(b) * 0.4, vy: -0.15, s: 0.13, grow: 2.2, c: '#eaf8ff', a: 0.55, life: 0.9, shape: 'puff' }); } if (on(7 * e)) fx.burst(1, { x, y: top + 0.1, z, s: 0.1, c: ['#ffffff', '#ffd0e4', '#fff0a0'][Math.random() * 3 | 0], a: 1, add: 0.8, shape: 'star', g: 2, life: 0.6 }, 0.7, 1.5); if (on(6 * e)) fx.burst(1, { x, y: top + 0.05, z, s: 0.035, c: s.dish.sauce, a: 1, g: 8, life: 0.4 }, 0.8, 2); }
    }
  };
  const C1 = new T.Color();
}
