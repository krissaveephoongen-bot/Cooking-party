// วาดฉาก กล้อง อนิเมชัน อนุภาค และไอคอน
globalThis.CP = globalThis.CP || {};
{
  const T = THREE, V = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion(), C = new T.Color(), S = 0.84;
  const smoothstep = v => { const t = Math.min(1, Math.max(0, v * 1.6 - 0.3)); return t * t * (3 - 2 * t); };
  const TOPY = { counter: 0.725, board: 0.795, seas: 0.73, pan: 0.815, ricer: 0.875, plates: 1.02, deliver: 0.76 };
  const still = matchMedia('(prefers-reduced-motion: reduce)'), AZ = new T.Vector3(0, 0, 1), lerp = (a, b, k) => a + (b - a) * k;

  // ระดับความละเอียด: [เทียบกับจอ, เงาซอก, ภาพเต็มขั้น] ระดับ 3-4 ตัดขั้นแต่งภาพกับแสงสะท้อนออก
  const LEVELS = CP.GFX = [[1, 1, 1], [0.75, 1, 1], [0.6, 0, 1], [0.6, 0, 0], [0.42, 0, 0]], LAST = LEVELS.length - 1, FIRST = CP.LITE ? 2 : 0;
  class View {
    constructor(canvas, overlay) {
      this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      this.r.shadowMap.enabled = true; this.r.shadowMap.type = CP.LITE ? T.PCFShadowMap : T.PCFSoftShadowMap; film(this.r);
      canvas.addEventListener('webglcontextrestored', () => { this.denEnv = null; this.relight(); });
      this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(36, 1, 0.5, 120); this.user = { yaw: 0, zoom: 1, up: 0 }; this.orb = { ...this.user }; // user = มุมที่ผู้เล่นปรับ (js/orbit.js), orb = ค่าที่ไล่ตามให้ลื่น
      this.hemi = new T.HemisphereLight('#fff', '#fff', 0.6); this.sun = new T.DirectionalLight('#fff', 3.1);
      this.sun.position.set(2, 17, 13); this.sun.target.position.set(8, 0, 6); this.sun.castShadow = true;
      this.sun.shadow.mapSize.setScalar(CP.LITE ? 2048 : 4096); this.sun.shadow.normalBias = 0.04; this.sun.shadow.bias = -0.0004;
      Object.assign(this.sun.shadow.camera, { left: -15, right: 15, top: 14, bottom: -14, near: 1, far: 45 });
      this.scene.add(this.hemi, this.sun, this.sun.target);
      this.o = overlay; this.g = overlay.getContext('2d');
      this.items = new Map(); this.actors = []; this.floats = []; this.shake = 0; this.t = 0;
      this.parts = []; this.pm = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ roughness: 0.8 }), 260);
      this.pm.frustumCulled = false; this.pm.setColorAt(0, C.set('#fff')); this.scene.add(this.pm);
      this.marks = [0, 1, 2, 3].map(() => { const m = new T.Mesh(markGeo(), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.95, toneMapped: false })); m.visible = false; this.scene.add(m); return m; });
      this.post = new CP.Real.Post(); this.fx = new CP.Soft(this.scene); this.mir = new CP.Mirror(); this.pots = new Map(); this.shows = [];
      this.eye = new T.Vector3(8, 20, 20); this.look = new T.Vector3(8, 0, 5);
      this.resize(); addEventListener('resize', () => this.resize()); this.sun.shadow.autoUpdate = false;
    }
    resize() {
      const w = innerWidth || 1, h = innerHeight || 1, d = Math.min(devicePixelRatio || 1, CP.LITE ? 2 : 2.5);
      this.r.setPixelRatio(d * LEVELS[this.q || 0][0]); this.r.setSize(w, h, false); this.w = w; this.h = h; this.u = parseFloat(getComputedStyle(document.documentElement).fontSize) / 10 || 1; // u = ขนาดหน้าจอเทียบกับแบบ 844x390
      this.o.width = w * d; this.o.height = h * d; this.g.setTransform(d, 0, 0, d, 0, 0);
      this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.snap = true;
    }
    studio(size) { // ฉากเล็กสำหรับภาพไอคอนและสมุดเมนู
      if (!this.is) {
        this.is = new T.Scene(); this.is.add(new T.HemisphereLight('#fff', '#ffe2c0', 1.6)); const l = new T.DirectionalLight('#fff', 2.4); l.position.set(-1, 3, 2); this.is.add(l);
        this.ir = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); film(this.ir); this.is.environment = CP.makeEnv(this.ir, CP.THEME.island).texture; this.ic = new T.PerspectiveCamera(24, 1, 0.1, 20);
      }
      if (this.irs !== size) { this.irs = size; this.ir.setSize(size, size, false); }
    }
    blob(on, c, geo) { // เงานุ่มใต้จานในภาพไอคอน
      if (!this.bl) { const k = document.createElement('canvas'); k.width = k.height = 128; const g = k.getContext('2d'), d = g.createRadialGradient(64, 64, 20, 64, 64, 64); d.addColorStop(0, 'rgba(70,38,14,.45)'); d.addColorStop(0.62, 'rgba(70,38,14,.22)'); d.addColorStop(1, 'rgba(70,38,14,0)'); g.fillStyle = d; g.fillRect(0, 0, 128, 128); this.bl = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(k), transparent: true, depthWrite: false, toneMapped: false })); this.is.add(this.bl); }
      this.bl.visible = on; if (on) { geo.computeBoundingBox(); const b = geo.boundingBox; this.bl.position.set(c.x + 0.025, b.min.y - 0.004, c.z + 0.03); this.bl.scale.set((b.max.x - b.min.x) * 1.04, 1, (b.max.z - b.min.z) * 1.04); }
    }
    icon(key, size = 96) { // ภาพปั้นพิเศษถ้ามี ไม่มีก็เรนเดอร์โมเดลอาหาร
      if (CP.dishPic(key)) return CP.dishPic(key);
      this.icons = this.icons || {}; const id = key + size; if (this.icons[id]) return this.icons[id];
      this.studio(size); if (this.pv) this.pv.g.visible = false; const far = key.startsWith('part:') ? 120 : 20; if (this.ic.far !== far) { this.ic.far = far; this.ic.updateProjectionMatrix(); }
      if (/^(animal|stove):/.test(key)) return this.icons[id] = this.figure(key);
      const geo = CP.foodGeo(key), m = CP.makeFood(key);
      geo.computeBoundingSphere(); const c = geo.boundingSphere.center, r = geo.boundingSphere.radius;
      if (key.startsWith('sea:')) this.ic.position.set(c.x, c.y + r * 1.9, c.z + r * 4.6); else if (key.startsWith('wear:')) { const z = key[5] === '3' ? -1 : 1; this.ic.position.set(c.x + r * 1.2, c.y + r * 1.3, c.z + z * r * 4.6); } else this.ic.position.set(c.x, c.y + r * 3.24, c.z + r * 3.87); this.ic.lookAt(c); this.is.add(m); const food = /^(plate|ware|ing|sea)/.test(key); this.blob(food, c, geo); this.ir.render(this.is, this.ic); this.is.remove(m); this.blob(false);
      return this.icons[id] = this.ir.domElement.toDataURL();
    }
    figure(key) { // ภาพตัวละคร (animal:ตัว:ทีม:ชุด) และเตา (stove:วิธีทำ)
      const [k, a, t, w] = key.split(':'), who = k === 'animal', m = who ? CP.makeAnimal(+a, +t, w) : CP.makeStation('cook', a); this.is.add(m); if (who) { const f = m.userData; f.face.userData.set('Happy'); f.stars.visible = false; f.arms.forEach((o, i) => { o.rotation.z = (i ? 1 : -1) * 0.42; }); }
      const b = new T.Box3().setFromObject(m), c = b.getCenter(new T.Vector3()), r = Math.max(b.max.y - b.min.y, b.max.x - b.min.x) / 2; this.ic.position.set(c.x, c.y + r * (who ? 0.5 : 2), c.z + r * (who ? 5.6 : 5)); this.ic.lookAt(c); this.ir.render(this.is, this.ic); this.is.remove(m); m.traverse(o => { if (o.geometry && who) o.geometry.dispose(); });
      return this.ir.domElement.toDataURL();
    }
    portrait(animal, mood, wear, team = 0) { // หน้าตัวละครครึ่งตัวสำหรับกล่องคำพูด
      const id = ['who', animal, mood, wear || '', team].join(':'); this.icons = this.icons || {}; if (this.icons[id]) return this.icons[id];
      this.studio(300); if (this.pv) this.pv.g.visible = false; const m = CP.makeAnimal(animal, team, wear); m.userData.stars.visible = false; m.userData.face.userData.set(mood); CP.strike(m.userData, mood); m.rotation.y = 0.22; this.is.add(m);
      this.ic.position.set(0, 1.35, 4.6); this.ic.lookAt(0, 1.12, 0); this.ir.render(this.is, this.ic); this.is.remove(m); return this.icons[id] = this.ir.domElement.toDataURL();
    }
    // สมุดเมนู: เล่นวนก่อนทำ → ระหว่างทำ → เสร็จ คืนเลขช่วง 0-2
    preview(canvas, r, dt) {
      this.studio(CP.LITE ? 420 : 600); let v = this.pv;
      if (!v || v.r !== r) {
        this.closePreview(); const g = new T.Group(); this.is.add(g); v = this.pv = { r, g, t: 0, st: CP.makeStation('cook', r.m), dish: CP.makeFood('plate:' + r.id), fx: this.pfx = this.pfx || new CP.Soft(this.is), s: { in: [], dish: null, sea: false, cookP: 0, burnP: 0 }, bot: r.sea && CP.makeFood('sea:' + r.sea) };
        g.add(v.st, v.dish); if (v.bot) g.add(v.bot); v.v = new CP.Vessel(g, r.m, 0, 0);
      }
      v.g.visible = true; const t = v.t += dt, n = r.need.length, t0 = 0.5 + n * 0.75, tc = t0 + 4.2, t1 = tc + (r.sea ? 1.7 : 0), s = v.s; s.sea = t > tc + 1.1;
      if (t > t1 + 5.5) { v.t = 0; s.in = []; s.dish = null; s.cookP = 0; }
      else { s.in = r.need.slice(0, Math.max(0, Math.min(n, Math.ceil((t - 0.5) / 0.75)))); if (t > t0) s.dish = r; s.cookP = Math.max(0, Math.min(1, (t - t0) / 4.2)); }
      const k = Math.max(0, Math.min(1, (t - t1 - 0.5) / 0.6)), pop = k * k * (3 - 2 * k); v.v.update(s, dt, t, 0.5, v.fx);
      if (v.bot) { const q = (t - tc) / 1.5, on = q > 0 && q < 1, e = Math.min(1, q * 5, (1 - q) * 5), dry = ['โรย', 'ตัก'].includes(CP.SEAS[r.sea].verb), a = (dry ? 1.2 : 2.1) * e + (dry ? Math.sin(t * 30) * 0.1 : 0); v.bot.visible = on; if (on) { v.bot.position.set(0.42, 1.5, 0); v.bot.rotation.z = a; v.bot.scale.setScalar(1.15); if (e >= 1) v.fx.add({ x: 0.42 - Math.sin(a) * (dry ? 0.28 : 0.66), y: 1.5 + Math.cos(a) * (dry ? 0.28 : 0.66), z: dry ? (Math.random() - 0.5) * 0.2 : 0, vy: -0.6, g: 7, s: dry ? 0.035 : 0.06, c: CP.SEAS[r.sea].color, a: 1, life: 0.3 }); } }
      if (k >= 1) v.v.g.visible = false; v.st.visible = k < 1;
      v.st.position.y = -pop * 3; v.v.g.position.y = -pop * 3; v.dish.visible = k > 0; v.dish.position.set(0, 1.05, 0); v.dish.rotation.y = t * 0.8; v.dish.scale.setScalar(Math.max(0.01, 1.55 * pop * (1 + Math.sin(pop * Math.PI) * 0.25)));
      if (k > 0 && Math.random() < dt * 5) v.fx.add({ x: (Math.random() - 0.5) * 1.3, y: 1 + Math.random() * 0.7, z: (Math.random() - 0.5) * 0.5, vy: 0.3, s: 0.12, c: '#ffe14a', a: 1, add: 0.6, shape: 'star', life: 0.8 });
      if (k > 0 && !CP.METHODS[r.m].cold && Math.random() < dt * 4) v.fx.add({ x: (Math.random() - 0.5) * 0.4, y: 1.4, z: 0, vy: 0.6, s: 0.14, grow: 2.5, c: '#ffffff', a: 0.4, life: 1.2, shape: 'puff' });
      v.fx.flush(dt); this.ic.position.set(0, 3.1 - k * 0.15, 3.5); this.ic.lookAt(0, 1.02 + k * 0.13, 0); this.ir.render(this.is, this.ic);
      if (canvas.width !== this.irs) canvas.width = canvas.height = this.irs; const c = canvas.getContext('2d'); c.clearRect(0, 0, this.irs, this.irs); c.drawImage(this.ir.domElement, 0, 0);
      return t < t0 ? 0 : t < tc ? 1 : t < t1 ? 2 : 3;
    }
    closePreview() { const v = this.pv; if (!v) return; v.v.dispose(); this.is.remove(v.g); v.st.geometry.dispose(); v.fx.list = []; v.fx.flush(0); this.pv = null; }
    img(key) { const m = this.imgs = this.imgs || {}; if (!m[key]) { m[key] = new Image(); m[key].src = this.icon(key); } return m[key]; } // วาดลงจอเมื่อ naturalWidth > 0 เท่านั้น
    setMap(m) { // รับข้อมูลฉากจาก CP.MAPS หรือ CP.buildStage
      const key = m.key || m.id; if (this.mapK === key) return; if (this.inDen) this.den(false); this.mapK = key; this.stage = m;
      if (this.map) { this.scene.remove(this.map); this.map.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.userData.free) { o.userData.free.dispose(); o.material.dispose(); } }); }
      const th = CP.THEME[m.id]; this.map = CP.makeMap(m); this.scene.add(this.map);
      if (this.haz) { this.scene.remove(this.haz.g); this.haz.dispose(); } this.haz = CP.makeHazard(m); this.scene.add(this.haz.g); this.gloom = 0;
      this.water = this.map.children.find(c => c.userData.water);
      const S = CP.SKIES[m.id], hz = S ? S.hor : th.sky; if (S && this.skyAt !== m.id) { if (this.skyRT) this.skyRT.dispose(); this.skyRT = CP.Real.mapSky(this.r, this.skyAt = m.id); } if (this.water && this.water.material.uniforms.sk) this.water.material.uniforms.sk.value = this.skyRT.texture; if (this.r.capabilities.isWebGL2) { const R = CP.Real.material(this.r); this.map.traverse(o => { if (o.userData.real) o.material = R; }); } this.scene.background = S ? this.skyRT.texture : new T.Color(th.sky); this.scene.fog = new T.Fog(hz, m.fly ? 70 : 42, m.fly ? 135 : 150);
      this.sun.color.set(th.sun); this.hemi.color.set(th.amb[0]); this.hemi.groundColor.set(th.amb[1]); CP.sss.value.set({ ice: '#7fc4ff', market: '#ffb070', island: '#ffb27a', yacht: '#ffb27a' }[m.look]); this.fx.list = []; this.mid = m.look; this.relight();
    }
    relight() { if (this.env) this.env.dispose(); this.env = null; this.hemi.intensity = this.plain ? 0.95 : 0.6; if (this.plain) { this.scene.environment = null; return; } if (this.inDen) { this.scene.environment = this.denAir(); return; } this.env = CP.SKIES[this.stage.id] ? CP.Real.envOf(this.r, this.stage.id, CP.THEME[this.stage.id].sea[1]) : CP.makeEnv(this.r, CP.THEME[this.stage.id]); this.scene.environment = this.env.texture; }
    setActors(list) { // [{animal, team}]
      const key = list.map(a => a ? a.animal + '-' + a.team + '-' + (a.wear || '') : 'x');
      list.forEach((a, i) => {
        if (this.actors[i] && this.actors[i].key === key[i]) return;
        const old = this.actors[i], keep = old && a && old.key.split('-')[0] === String(a.animal) ? { turn: old.turn, ry: old.ry } : {}; // เปลี่ยนแค่ชุด ยังหันทางเดิม
        if (this.actors[i]) { this.scene.remove(this.actors[i].m); this.actors[i].m.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.dispose) o.dispose(); }); this.actors[i] = null; }
        if (!a) return;
        const m = CP.makeAnimal(a.animal, a.team, a.wear); m.scale.setScalar(S); this.scene.add(m);
        const ring = new T.Mesh(new T.RingGeometry(0.4, 0.5, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: CP.TEAMS[a.team].color, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false })); this.scene.add(ring);
        m.userData.ring = ring; this.actors[i] = { m, key: key[i], ry: 0, lx: 0, lz: 0, pop: 1, chop: 0, blink: Math.random() * 4, ...keep };
        this.actors[i].dispose = () => this.scene.remove(ring);
      });
      for (let i = 0; i < 4; i++) { const a = this.actors[i]; if (!a && !list[i]) continue; }
      const live = new Set(this.actors.filter(Boolean).map(a => a.m.userData.ring));
      this.rings = (this.rings || []).filter(r => live.has(r) || (this.scene.remove(r), false)); live.forEach(r => this.rings.includes(r) || this.rings.push(r));
    }
    swapQ(to) { // ร้านกับสนามแข่งวาดหนักไม่เท่ากัน จึงจำระดับคุณภาพแยกกัน
      if (to === (this.qAt || 'game')) return; const S = this.qs = this.qs || {}; S[this.qAt || 'game'] = [this.q || 0, this.trial, this.lock]; this.qAt = to; const [q, t, l] = S[to] || [FIRST, null, false]; this.trial = t; this.lock = l; this.fts = []; if (q !== (this.q || 0)) this.quality(q);
    }
    // หน้าโหลด: ส่งตัวละครทุกที่นั่งขึ้นการ์ดจอไว้ก่อน เข้าห้องแข่งแล้วเห็นครบทันที
    warm(list) { this.setActors(list); this.compile(); }
    compile() { // เตรียมโปรแกรมสีของทุกชิ้นในฉากรวมที่ยังซ่อนอยู่ (ป้ายอารมณ์ เอฟเฟกต์) ด้วยปลายทางเดียวกับตอนวาดจริง
      const t = !this.plain && this.post.a || null; this.r.setRenderTarget(t); this.r.compile(this.scene, this.cam); this.r.setRenderTarget(null);
    }
    prep(menu) { // งานปั้นอาหารกับไอคอนของเมนูตานี้ เป็นรายการย่อยให้ทำทีละชิ้น จะได้ไม่สะดุดตอนหยิบครั้งแรก
      const L = [], ing = new Set(); for (const r of menu) { for (const i of r.need) ing.add(i); if (r.sea) L.push(() => this.img('sea:' + r.sea)); L.push(() => CP.foodGeo('plate:' + r.id), () => this.img('plate:' + r.id)); }
      for (const i of ing) if (CP.INGS[i]) for (const s of ['raw', (CP.INGS[i].chop || CP.selfAt(i)) && 'chop', 'burnt'].filter(Boolean)) { L.push(() => CP.foodGeo(`ing:${i}:${s}`)); if (s !== 'burnt') L.push(() => this.img(`ing:${i}:${s}`)); if (s === 'raw') L.push(() => CP.foodGeo('bit:' + i)); }
      return L;
    }
    clearWorld() { this.swapQ('game'); for (const m of this.items.values()) this.scene.remove(m.m); this.items.clear(); for (const v of this.pots.values()) v.dispose(); this.pots.clear(); for (const s of [...this.shows, ...(this.pours || [])]) this.scene.remove(s.m); this.shows = []; this.pours = []; this.fx.list = []; this.floats = []; this.marks.forEach(m => m.visible = false); this.g.clearRect(0, 0, this.w, this.h); }

    puff(x, y, z, n, color, o = {}) {
      for (let i = 0; i < n; i++) {
        if (this.parts.length >= 260) this.parts.shift();
        const a = Math.random() * 6.283, v = (o.v || 2) * (0.4 + Math.random() * 0.8);
        this.parts.push({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: (o.up || 2) * (0.5 + Math.random()), g: o.g === undefined ? 6 : o.g, s: (o.s || 0.1) * (0.6 + Math.random() * 0.8), t: 0, life: (o.life || 0.6) * (0.7 + Math.random() * 0.6), c: Array.isArray(color) ? color[i % color.length] : color });
      }
    }
    float(x, y, z, text, color, size = 22) { this.floats.push({ x, y, z, text, color, size, t: 0 }); }
    project(x, y, z) { V.set(x, y, z).applyMatrix4(this.cam.matrixWorldInverse); if (V.z > -0.3) return [-9999, -9999]; V.applyMatrix4(this.cam.projectionMatrix); return [(V.x * 0.5 + 0.5) * this.w, (-V.y * 0.5 + 0.5) * this.h]; }

    // จุดในครัวบนจอ ถ้าอยู่นอกจอคืนตำแหน่งริมจอฝั่งที่ต้องหันไป [x, y, อยู่นอกจอไหม, มุมที่ชี้] ไม่ลงไปทับวงล้อกับปุ่มด้านล่าง
    edge(x, y, z, m = 40) {
      const top = 104 * this.u, [a, b] = this.project(x, y, z); if (a > m * 0.5 && a < this.w - m * 0.5 && b > top * 0.8 && b < this.h - 12) return [a, b, false, 0];
      V.set(x, y, z).applyMatrix4(this.cam.matrixWorldInverse); const dx = V.x, dy = V.z > -0.3 ? 1 : -V.y, f = V.z > -0.3 ? 1 : dy / Math.max(1, Math.abs(dx)), X = dx < 0 ? m : this.w - m, low = this.h * 0.56;
      const up = b > -9000 && b <= top * 0.8 && a > m && a < this.w - m, Y = up ? top : Math.max(this.mapOn && dx < 0 ? top + 100 * this.u : top, Math.min(low, this.h * 0.42 + f * this.h * 0.2)); return [up ? a : X, Y, true, up ? -Math.PI / 2 : dx < 0 ? Math.PI : 0];
    }

    /* ---------- กล้อง ---------- */
    /* มุมบุคคลที่สาม: กล้องอยู่หลังตัวละคร หมุนรอบตัวได้ 360 องศา (js/orbit.js) ขยับเข้าใกล้ตอนสับหรือผัด ถอยออกตอนพุ่ง
       มีเสา หลังคา หรือต้นไม้คั่นอยู่ กล้องจะยกข้ามก่อน ถ้ายังไม่พ้นจึงเลื่อนเข้าหาตัว */
    camNear(p, dt, vw, O) {
      const F = this.fol || (this.fol = { x: 0, z: 0, d: 1, k: 1, up: 0 }), ez = this.snap ? 1 : 1 - Math.exp(-3 * dt), work = p.chopping || p.stirring, run = p.dashT > 0, tall = this.cam.aspect < 1;
      F.x += ((p.vx || 0) * 0.1 - F.x) * ez; F.z += ((p.vz || 0) * 0.1 - F.z) * ez; F.d += ((work ? 0.88 : run ? 1.1 : 1) - F.d) * ez;
      const yaw = this.yaw = (vw.yaw || 0) + O.yaw, s = Math.sin(yaw), c = Math.cos(yaw), tilt = Math.max(0.1, Math.min(1.35, 0.4 + O.up * 0.36)), d = Math.max(2.6, Math.min(14, (tall ? 7.4 : 5.9) / O.zoom)) * F.d, x = p.x + F.x, z = p.z + F.z, y = Math.max(0, p.y || 0) * 0.4 + 1.15; let k = 0, lift = 0;
      for (const a of [0, 0.2, 0.4, 0.6]) { const t = Math.min(1.4, tilt + a), q = this.clear(x, y, z, s * Math.cos(t), Math.sin(t), c * Math.cos(t), d); if (q > k + 0.05) { k = q; lift = t - tilt; } if (k > 0.95) break; }
      F.up += (lift - F.up) * (this.snap ? 1 : 1 - Math.exp(-6 * dt)); const up = Math.sin(tilt + F.up), back = Math.cos(tilt + F.up); F.k = this.snap ? k : F.k + (k - F.k) * (1 - Math.exp(-(k < F.k ? 16 : 3) * dt)); const D = d * F.k;
      return [new T.Vector3(x + s * back * D, y + up * D, z + c * back * D), new T.Vector3(x - s * 0.7, y - 0.35, z - c * 0.7)];
    }
    /* มุมล็อกทิศ: กล้องไม่หันเลย มีแต่เลื่อนตามตัว ซูม และก้มเงยช้า ๆ  เดาสเตชันที่กำลังจะไปเพื่อจัดภาพเท่านั้น เดาผิดก็ไม่กระทบการเดิน */
    camLock(w, p, dt, vw, O) {
      const F = this.rail || (this.rail = { x: p.x, z: p.z, vx: 0, vz: 0, d: 8, t: 0.74, s: null, k: 0, up: 0 }), snap = this.snap, calm = still.matches, tall = this.cam.aspect < 1, tan = Math.tan(this.cam.fov * Math.PI / 360);
      let best = null, bs = 9; for (const s of w.st) { const dx = s.x - p.x, dz = s.z - p.z, l = Math.hypot(dx, dz); if (l > 4 || l < 0.01) continue; const a = (dx * p.fx + dz * p.fz) / l; if (a < 0.75) continue; const q = l + (1 - a) * 8; if (q < bs) { bs = q; best = s; } }
      if (best !== F.s) { F.k += dt; if (F.k > 0.25) { F.s = best; F.k = 0; } } else F.k = 0; // ต้องมุ่งไปทางนั้นสักครู่ก่อน กล้องจะได้ไม่แกว่งตอนหันไปมา
      const g = calm ? null : F.s, by = g ? Math.max(0, 1 - Math.hypot(g.x - p.x, g.z - p.z) / 4.5) : 0, work = p.chopping || p.stirring, low = Math.max(0, Math.min(1, (p.z - 6.6) / 1.6));
      const wd = (calm ? 7.9 : work ? 6.5 : by > 0.6 ? 7.2 : 7.9) * (tall ? 1.6 : 1) / Math.max(0.6, Math.min(1.6, O.zoom)), wt = 0.74 + low * 0.26, e = snap ? 1 : 1 - Math.exp(-2 * dt); F.d += (wd - F.d) * e; F.t += (wt - F.t) * e; // แถวล่าง: มองจากสูงขึ้น เคาน์เตอร์จะได้ไม่บังตัว
      const half = F.d * tan * this.cam.aspect, lo = Math.max(0.6, Math.min(1.7, half - 0.4)), yaw = this.yaw = vw.yaw || 0, s = Math.sin(yaw), c = Math.cos(yaw);
      let x = p.x, z = p.z; if (!calm) { x += (p.vx || 0) * (tall ? 0.62 : 0.28); z += (p.vz || 0) * (p.vz > 0 ? 0.6 : 0.25); } if (g) { x += (g.x - p.x) * 0.35 * by; z += (g.z - p.z) * 0.35 * by; } x = Math.max(lo, Math.min(16 - lo, x)); z = Math.max(-0.2, Math.min(9, z));
      if (snap) { F.x = x; F.z = z; F.vx = F.vz = 0; } else { const ex = x - F.x, ez = z - F.z, l = Math.hypot(ex, ez), rest = tall ? 0.15 : 0.35, k = l > rest ? (l - rest) / l : 0, om = 3.8, n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n; for (let i = 0; i < n; i++) { F.vx += (ex * k * om * om - 2 * om * F.vx) * h; F.vz += (ez * k * om * om - 2 * om * F.vz) * h; F.x += F.vx * h; F.z += F.vz * h; } } // ขยับนิดเดียวกล้องอยู่นิ่ง
      let lift = 0, bk = 0; for (const a of [0, 0.15, 0.3, 0.45]) { const t = F.t + a, q = this.clear(p.x, 1, p.z, s * Math.cos(t), Math.sin(t), c * Math.cos(t), F.d); if (q > bk + 0.05) { bk = q; lift = a; } if (bk > 0.95) break; } F.up += (lift - F.up) * (snap ? 1 : 1 - Math.exp(-3 * dt)); // มีของสูงคั่น: ยกข้าม
      const t = F.t + F.up, up = Math.sin(t), back = Math.cos(t), off = Math.min(0.42, 118 * this.u / this.h) * F.d * tan * 0.8 / up, X = F.x - s * off, Z = F.z - c * off; // ดันตัวละครลงใต้แถบออร์เดอร์
      return [new T.Vector3(X + s * back * F.d, 0.7 + up * F.d, Z + c * back * F.d), new T.Vector3(X, 0.7, Z)];
    }
    clear(x, y, z, a, b, c, d) { // ระยะที่ถอยกล้องได้โดยไม่มีของสูงคั่น คืนสัดส่วน 0-1
      const B = this.map && this.map.userData.block; if (!B) return 1; for (let q = 1; q < d + 0.3; q += 0.2) if (B.has(CP.cell(x + a * q, y + b * q, z + c * q))) return Math.max(1.7, q - 0.45) / d; return 1;
    }
    camGame(w, dt) {
      const humans = w ? w.players.filter(p => p.ctrl !== 'bot' && p.ctrl !== 'net') : [];
      const vw = this.stage.view || { yaw: 0, up: 1.5 }, O = this.orb, ez = this.snap ? 1 : 1 - Math.exp(-14 * dt); for (const k in O) O[k] += (this.user[k] - O[k]) * ez;
      const one = this.near && humans.length === 1 ? humans[0] : null; this.close = !!one; this.who = this.fix ? null : one; if (!one || !this.fix) this.rail = null;
      const yaw = this.yaw = (vw.yaw || 0) + O.yaw, moved = Math.abs(O.yaw) > 0.01 || Math.abs(O.zoom - 1) > 0.01 || Math.abs(O.up) > 0.01, sy = Math.sin(yaw), cy = Math.cos(yaw), pts = vw.pts ? [...vw.pts] : [[-0.7, -0.6], [-0.7, 10.5], [16.7, -0.6], [16.7, 10.5]]; // yaw = มุมเฉียงของกล้อง
      const dir = V.set(sy, vw.up + O.up, cy).normalize().clone(), right = new T.Vector3(cy, 0, -sy), up = dir.clone().cross(right), cen = new T.Vector3(8, 0, 5), tan = Math.tan(this.cam.fov * Math.PI / 360);
      const topPad = Math.min(0.3, 118 * this.u / this.h); // เว้นที่ให้แถบออร์เดอร์
      const need = d => { let ok = true; for (const [x, z] of pts) { const e = new T.Vector3(x, 0, z).sub(cen).sub(dir.clone().multiplyScalar(d)); const depth = -e.dot(dir), yy = e.dot(up) / depth / tan, xx = e.dot(right) / depth / tan / this.cam.aspect; if (Math.abs(xx) > 0.985 || yy > 1 - topPad * 2 || yy < -0.98) ok = false; } return ok; };
      // เลื่อนจุดมองขึ้นเล็กน้อยเพื่อชดเชยแถบบน
      let d = 12; for (; d < 60; d += 0.5) { const q = d * tan * topPad * 0.95; cen.x = 8 - q * sy; cen.z = 5 - q * cy; if (need(d)) break; }
      const px = this.h / (2 * d * tan), wide = d, pad = d => d * tan * topPad * 0.95;
      if (px < 34 && humans.length === 1) { // จอแคบ: ซูมตามผู้เล่น
        const p = humans[0], nd = this.h / (2 * tan * Math.max(44, Math.min(this.w, this.h) / 9)), vis = nd * tan * this.cam.aspect; d = nd; if (moved) { cen.x = p.x - pad(d) * sy; cen.z = p.z - pad(d) * cy; } else {
        const q = d * tan * topPad * 0.95, lo = sy ? 4 : vis - 2; // กล้องเฉียง: ตามใกล้ขึ้น ไม่งั้นมุมหัวเรือไปอยู่หลังแถบออร์เดอร์
        cen.x = (vis > 10 && !sy ? 8 : Math.max(lo, Math.min(16 - lo, p.x))) - q * sy; cen.z = Math.max(vw.pts ? 1 : 2.6, Math.min(8.5, p.z)) - q * cy; }
      }
      if (Math.abs(O.zoom - 1) > 0.001) { // ซูมเข้าแล้วกล้องตามคนเล่น ซูมออกแล้วกลับไปอยู่กลางครัว เล่นหลายคนบนจอเดียวจะไม่ซูมจนใครหลุดจอ
        const from = d, hs = humans.length ? humans : [{ x: 8, z: 5 }], mx = hs.reduce((a, p) => a + p.x, 0) / hs.length, mz = hs.reduce((a, p) => a + p.z, 0) / hs.length; d = Math.max(9, Math.min(wide * 1.35, d / O.zoom)); pts.length = 0; pts.push(...hs.map(p => [p.x, p.z]));
        const goal = d < from ? [mx, mz, Math.min(1, (from / d - 1) * 2)] : [8, 5, from < wide - 0.6 ? Math.min(1, (d - from) / (wide - from)) : 1], at = [cen.x + pad(from) * sy, cen.z + pad(from) * cy].map((v, i) => v + (goal[i] - v) * goal[2]);
        const put = () => { cen.x = at[0] - pad(d) * sy; cen.z = at[1] - pad(d) * cy; }; put(); if (d < from && hs.length > 1) while (d < from && !need(d)) { d += 0.5; put(); }
      }
      const eye = cen.clone().add(dir.multiplyScalar(d)); if (one) { const q = this.fix ? this.camLock(w, one, dt, vw, O) : this.camNear(one, dt, vw, O); eye.copy(q[0]); cen.copy(q[1]); }
      const f = !still.matches ? Math.max(0, this.fly || 0) : 0; // fly 1 → 0 ระหว่างนับถอยหลัง
      if (f > 0 && !this.stage.fly) { // เปิดด่านด้วยภาพขอบฟ้า แล้วลงมาหามุมเล่น
        const q = Math.min(1, f / 0.6), k = q * q * (3 - 2 * q), tall = this.cam.aspect < 1.1, a = f * (tall ? 0.25 : 0.5), R = 23; eye.lerp(V.set(8 + Math.sin(a) * R, (tall ? 6 : 3.6) + (1 - f) * 7, 6 + Math.cos(a) * R), k); cen.lerp(V.set(8, tall ? 3 : 3.4, -4), k); if (!this.flying) this.snap = this.flying = true; this.moveCam(eye, cen, dt, 14);
      } else if (f > 0) { // บินจากหัวเรืออ้อมข้างลำ แล้วลงมาหามุมเล่น
        const q = Math.min(1, f / 0.55), k = q * q * (3 - 2 * q), tall = this.cam.aspect < 1.1, a = tall ? 0.2 + f * 0.45 : 0.45 + f * 2.1, R = tall ? 54 : 31; // จอแนวตั้งมองตามยาวของเรือ จะได้เห็นทั้งลำ
        eye.lerp(V.set(8 + Math.sin(a) * R, (tall ? 29 : 9) + (1 - f) * 7, -5 + Math.cos(a) * R), k); cen.lerp(V.set(8, 0.6, -5), k); if (!this.flying) this.snap = this.flying = true; this.moveCam(eye, cen, dt, 14);
      } else { const busy = Math.abs(this.user.yaw - O.yaw) + Math.abs(this.user.zoom - O.zoom) + Math.abs(this.user.up - O.up); this.quick = busy > 0.004 ? 0.35 : Math.max(0, (this.quick || 0) - dt); this.moveCam(eye, cen, dt, this.quick > 0 ? 18 : one ? 14 : 4); } // กำลังปรับมุม: ตามนิ้วให้ทัน
      this.flying = f > 0;
    }
    camLobby(spots, dt) { // spots = ช่องยืนบนจอ (px) {i, x, w, top, foot} ช่องใหญ่สุดกำหนดระยะกล้อง ช่องเล็กกว่าย่อตัวลง
      const tan = Math.tan(this.cam.fov * Math.PI / 360), unit = q => Math.min(q.w / 1.15, (q.foot - q.top) / 1.86);
      const none = !spots.length, L = none ? [{ x: this.w / 2, w: this.w, top: this.h * 0.24, foot: this.h * 0.78 }] : spots, U = Math.max(...L.map(unit)), d = this.h / (2 * tan * U), foot = Math.max(...L.map(q => q.foot));
      const pitch = 0.16, look = new T.Vector3(8, 0, 17.4), up = -(1 - 2 * foot / this.h) * d * tan; look.y = up * Math.cos(pitch);
      this.moveCam(new T.Vector3(8, look.y + Math.sin(pitch) * d, 17.4 + Math.cos(pitch) * d), look, dt, 5);
      this.lobbyX = []; this.lobbyS = []; for (const q of spots) { this.lobbyX[q.i] = 8 + (q.x / this.w * 2 - 1) * tan * this.cam.aspect * d; this.lobbyS[q.i] = unit(q) / U; }
    }
    moveCam(eye, look, dt, k) {
      const a = this.snap ? 1 : 1 - Math.exp(-k * dt); this.snap = false;
      this.eye.lerp(eye, a); this.look.lerp(look, a); this.shake *= Math.exp(-7 * dt);
      this.cam.position.copy(this.eye).add(V.set(Math.sin(this.t * 71) * this.shake, Math.sin(this.t * 83) * this.shake, 0));
      const r = this.roll || 0; if (r) { for (const v of [this.cam.position, V.copy(this.look)]) { v.x -= 8; v.applyAxisAngle(AZ, r); v.x += 8; } const b = this.close ? 1 : this.flying ? Math.min(1, this.fly / 0.35) : 0; this.cam.up.set(-Math.sin(r) * b + (b - 1) * Math.sin(this.yaw || 0), Math.cos(r) * b, (b - 1) * Math.cos(this.yaw || 0)); this.cam.lookAt(V); } // มุมเล่น: หัวเรือชี้ขึ้นจอเสมอ เห็นแค่ดาดฟ้าเอียงซ้ายขวา กล้องบิน (b = 1): ขอบฟ้าต้องอยู่ระดับ ไม่งั้นภาพตะแคง
      else { this.cam.up.set(0, 1, 0); this.cam.lookAt(this.look); }
    }

    /* ---------- ตัวละคร ---------- */
    pose(a, p, dt, extra = {}) { // extra.now = อารมณ์จากสถานการณ์ มาก่อนการยืนเฉย
      const u = a.m.userData, t = this.t, sp = Math.hypot(p.vx, p.vz), down = p.stun > 0 || p.heldBy, mv = p.y < 0.05 ? Math.min(1, sp / 3) : 0;
      a.m.visible = !(p.gone > 0 && p.y < -2.2); a.m.position.set(p.x, p.y, p.z);
      const want = Math.atan2(p.fx, p.fz); a.ry += Math.atan2(Math.sin(want - a.ry), Math.cos(want - a.ry)) * Math.min(1, dt * 16); a.m.rotation.y = a.ry;
      // ท่าตามอารมณ์ (js/acts.js): อารมณ์จากเหตุการณ์หรืออีโมจิเต็มท่า อารมณ์จากสถานการณ์เบาลง วิ่งอยู่ก็เบาลง ล้มหรือพุ่งอยู่ไม่เล่น
      const act = CP.actStep(a.act || (a.act = {}), u.face.userData.now, down || p.dashT > 0 || p.y > 0.3 || p.gone > 0 ? 0 : (a.mood || extra.noRing ? 1 : 0.6) * (1 - mv * (a.mood ? 0.35 : 0.75)), dt);
      // ความย้วย: ตัวเอนสวนทางกับความเร่ง
      const c = Math.cos(a.ry), s = Math.sin(a.ry), fwd = p.vx * s + p.vz * c, side = p.vx * c - p.vz * s;
      // สปริงหน่วงน้อย: ขยับแล้วเด้งเลยไปหน่อยก่อนนิ่ง เหมือนตุ๊กตายัดนุ่น
      const h = Math.min(dt, 0.033), sv = a.sv || (a.sv = {}), sp1 = (k, now, to, hard, soft) => { sv[k] = (sv[k] || 0) + ((to - now) * hard - (sv[k] || 0) * soft) * h; return now + sv[k] * h; };
      a.lz = sp1('lz', a.lz, fwd, 70, 9); a.lx = sp1('lx', a.lx, side, 70, 9);
      const ph = p.walk * 5.2, lean = (fwd - a.lz) * 0.09 + mv * 0.13 + (p.dashT > 0 ? 0.75 : 0), idle = (1 - mv) * (down ? 0 : 1), sway = Math.sin(t * 1.1 + a.blink) * 0.045 * idle, roll = Math.sin(ph) * 0.2 * mv - (side - a.lx) * 0.08 + sway;
      a.fall = lerp(a.fall || 0, down ? 1 : 0, Math.min(1, dt * (down ? 14 : 8)));
      a.pop = Math.min(1.25, Math.max(0.5, sp1('pop', a.pop, 1 - Math.cos(ph * 2) * 0.06 * mv, 260, 13))); const br = 1 + Math.sin(t * 2.6 + a.blink) * 0.022;
      u.inner.rotation.set(lean * (1 - a.fall) - a.fall * 1.45 + act.x, act.tw, roll + act.z + (p.heldBy ? Math.sin(t * 18) * 0.12 : 0));
      u.inner.position.y = Math.abs(Math.sin(ph)) * 0.07 * mv + a.fall * 0.34 + (extra.hop || 0) + act.y;
      if (p.stirring) { u.inner.rotation.z += Math.sin(t * 9) * 0.07; u.inner.position.y += Math.abs(Math.sin(t * 9)) * 0.035; }
      const bs = br * a.pop * (1 + act.sq); u.body.scale.set(1 / Math.sqrt(bs), bs, 1 / Math.sqrt(bs));
      // หัวหนักตามตัวช้ากว่าเสมอ แล้วโยกกลับ
      const turn = Math.atan2(Math.sin(a.ry - (a.ryo ?? a.ry)), Math.cos(a.ry - (a.ryo ?? a.ry))); a.ryo = a.ry; const hd = a.hd || (a.hd = [0, 0, 0]);
      hd[1] = Math.max(-0.5, Math.min(0.5, hd[1] - turn * 0.6)); hd[0] = sp1('hx', hd[0], -lean * 0.6 + Math.sin(ph * 2) * 0.05 * mv, 150, 9); hd[1] = sp1('hy', hd[1], Math.sin(t * 0.9 + a.blink) * 0.12 * (1 - mv), 110, 9); hd[2] = sp1('hz', hd[2], -roll * 0.9 + Math.sin(t * 0.7 + a.blink * 2) * 0.05 * idle, 120, 8);
      u.head.rotation.set(hd[0] + act.hx, hd[1] + act.hy, hd[2] + act.hz); const hs = 1 - (1 - a.pop) * 0.45; u.head.scale.set(1 / Math.sqrt(hs), hs, 1 / Math.sqrt(hs));
      u.body.rotation.y = Math.sin(ph) * 0.13 * mv; // ก้นส่ายตามก้าว หัวหันสวนให้มองตรง
      u.head.rotation.y -= u.body.rotation.y;
      u.legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + i * Math.PI) * 0.95 * mv + (p.y > 0.1 ? Math.sin(t * 22 + i * 3) * 0.7 : 0) + Math.max(0, Math.sin(t * 13 + i * Math.PI)) * -act.st; });
      if (u.back) { // ผ้าคลุมปลิว ปีกกระพือ
        if (u.wind) { a.gust = lerp(a.gust || 0, mv * 0.75 + (p.dashT > 0 ? 0.85 : 0) + Math.min(0.5, Math.abs(turn) * 3) + (p.y > 0.1 ? 0.5 : 0), Math.min(1, dt * 5)); a.flap = (a.flap || 0) + dt * (1.6 + a.gust * 6); u.wind.value.set(a.flap + a.blink, a.gust); }
        else if (u.sway === 'angel' || u.sway === 'fly') u.back.scale.x = 1 + Math.sin(t * (3 + mv * 12 + (p.y > 0.1 ? 20 : 0))) * (0.08 + mv * 0.14);
      }
      const hold = p.hold || extra.hold, busy = p.carry;
      a.chop = p.chopping ? a.chop + dt * 26 : 0;
      u.arms.forEach((m, i) => {
        const sd = i ? 1 : -1; let x = Math.sin(ph + (i ? 0 : Math.PI)) * 0.8 * mv - 0.1 * idle, z = sd * (0.42 + mv * 0.25 + Math.sin(t * 1.6 + a.blink + i) * 0.05); const free = !hold && !busy && !p.chopping && !p.stirring;
        if (free) { x = lerp(x, act.arms[i][0], act.aw); z = lerp(z, act.arms[i][1], act.aw); } if (hold) { x = -1.35; z = -sd * 0.22; } if (busy) { x = -2.9; z = sd * 0.1; } if (p.dashT > 0) { x = 0.9; z = sd * 0.7; }
        if (p.chopping) { x = i ? -1.5 + Math.sin(a.chop) * 0.75 : -1.1; z = -sd * 0.15; } if (down || p.y > 0.3) { x = -2.4 + Math.sin(t * 20 + i * 2) * 0.5; z = sd * 0.6; } if (this.scare && this.scare.k > 0.2 && !extra.noRing && !hold && !p.stirring && !p.chopping) { x = -2.3 + Math.sin(t * 17 + i * 2) * 0.5; z = sd * 0.7; } if (extra.wave && i && !a.mood) { x = -2.7; z = 0.35 + Math.sin(t * 9) * 0.35; } if (extra.cheer && !a.mood) { x = -2.8 + Math.sin(t * 10 + i) * 0.25; z = sd * 0.35; }
        if (p.stirring) { const q = t * 9, big = p.stirring === 'fry' || p.stirring === 'grill' || p.stirring === 'stir'; x = -1.45 + (i ? Math.sin(q) * (big ? 0.55 : 0.3) : 0.2); z = -sd * 0.2 + (i ? Math.cos(q) * 0.45 : 0); }
        const k = Math.min(1, dt * 18); if (free) { m.rotation.x = sp1('ax' + i, m.rotation.x, x, 170, 11); if (m.rotation.x < -2.8) { m.rotation.x = -2.8; sv['ax' + i] = 0; } /* ชูสุดแค่เหนือหัว ไม่เหวี่ยงไปพาดหลัง */ m.rotation.z = sp1('az' + i, m.rotation.z, z, 170, 11); } else { sv['ax' + i] = sv['az' + i] = 0; m.rotation.x = p.chopping ? x : lerp(m.rotation.x, x, k); m.rotation.z = lerp(m.rotation.z, z, k); }
      });
      a.blink += dt; const shut = a.blink % 3.4 < 0.12;
      const dz = !!(p.ko || p.heldBy || p.woozy > 0), eek = this.scare && !extra.noRing && !down && !(p.gone > 0); if (a.mood && (a.mood.t -= dt) <= 0) a.mood = a.mood.then || null; a.still = mv > 0.1 || p.hold || p.chopping || p.stirring || extra.noRing ? 0 : (a.still || 0) + dt; u.face.userData.set(CP.mood(p, a, { tilt: eek ? this.scare : null, shut, base: extra.face, now: extra.now }));
      if (eek) { u.head.rotation.z += Math.sin(t * 26 + a.blink) * 0.05; if (Math.random() < dt * 5) this.fx.add({ x: p.x + (Math.random() - 0.5) * 0.7, y: p.y + 1.5, z: p.z + 0.2, vx: (Math.random() - 0.5) * 1.6, vy: 1.6, g: 6, s: 0.055, c: '#9fe8ff', a: 1, life: 0.6 }); } u.stars.visible = dz; u.stars.rotation.y = t * 4; u.stars.position.y = p.heldBy ? 1 : 0.95;
      u.ring.visible = !extra.noRing && !(p.gone > 0); u.ring.position.set(p.x, 0.02, p.z);
      if (!(p.gone > 0)) { const up = Math.max(0, p.y); if (p.y > -0.2) this.fx.put(p.x, 0.03 + (extra.noRing ? 0.02 : 0), p.z, 0.62 / (1 + up * 0.5), '#1a0c1e', 0.6 / (1 + up * 1.5), 0, 'floor'); }
      const st = Math.floor(ph / Math.PI);
      if (mv > 0.6 && st !== a.step && !(p.gone > 0)) { a.step = st; const ice = this.mid === 'ice'; this.fx.add({ x: p.x - p.vx * 0.06, y: 0.08, z: p.z - p.vz * 0.06, vx: -p.vx * 0.15, vz: -p.vz * 0.15, vy: 0.35, s: 0.13, grow: 2.2, c: ice ? '#ffffff' : '#f3dfb8', a: ice ? 0.6 : 0.38, life: 0.45, shape: 'puff' }); if (ice) this.fx.burst(2, { x: p.x, y: 0.06, z: p.z, s: 0.05, c: '#ffffff', a: 1, add: 1, shape: 'star', life: 0.35, g: 4 }, 1, 1); }
      if (p.dashT > 0) this.fx.add({ x: p.x - p.fx * 0.3, y: p.y + 0.55 + Math.random() * 0.5 - 0.25, z: p.z - p.fz * 0.3, s: 0.13, str: 5, rot: Math.atan2(-p.fz * 0.83, p.fx), c: '#ffffff', a: 0.5, add: 0.6, life: 0.2 });
      if (p.inv > 0 && a.m.visible) a.m.visible = Math.floor(t * 14) % 3 > 0;
    }
    lobby(slots, dt, cheer) {
      this.t += dt; this.map.userData.stage.visible = true; if (this.inDen) { this.roll = 0; this.scare = null; this.sun.intensity = 2.5; this.denStep(dt, !slots[0], !!slots[1], S); } else { this.rock(null); if (this.haz) this.gloom = this.haz.update(null, dt, this); } this.g.clearRect(0, 0, this.w, this.h);
      slots.forEach((s, i) => {
        const a = this.actors[i]; if (!a) return; if (!s) { a.m.visible = a.m.userData.ring.visible = false; return; } a.m.scale.setScalar(S * this.lobbyS[i]);
        if (a.spin && !a.drag) { a.turn = (a.turn || 0) + a.spin * dt; a.spin *= Math.exp(-3.2 * dt); if (Math.abs(a.spin) < 0.05) a.spin = 0; } const face = Math.atan2(-(this.lobbyX[i] - 8) * 0.06, 1);
        a.hop = Math.max(0, (a.hop || 0) - dt); const k = a.hop / 0.45, up = Math.sin(k * Math.PI) * 0.5;
        this.pose(a, { x: this.lobbyX[i], y: 0, z: 17.4, vx: 0, vz: 0, fx: Math.sin(face + (a.turn || 0)), fz: Math.cos(face + (a.turn || 0)), stun: 0, walk: 0, dashT: 0, inv: 0 }, dt, { noRing: true, face: cheer ? (cheer[i] ? 'Laugh' : 'Crying') : k > 0 ? 'Excited' : 'Happy', wave: k > 0 && !cheer, cheer: cheer && cheer[i], hop: up + (cheer && cheer[i] ? Math.abs(Math.sin(this.t * 6 + i)) * 0.25 : 0) });
      });
      this.finish(dt);
    }
    rock(w) { this.scare = w ? CP.sweep(w) : null; this.roll = this.mid === 'yacht' ? CP.boatRock(this.water, w, this.t, !!w) : 0; this.sun.intensity = 3.1 * (1 - (this.gloom || 0)) * (1 - 0.32 * (this.mid === 'yacht' ? this.water.material.uniforms.gloom.value : 0)); } // ฟ้าครึ้มตอนคลื่นมา
    feel(p, n, t = 1.6, then) { const a = p && this.actors[p.i]; if (a) a.mood = { n, t, then: then && { n: then, t: 1.6 } }; } // then = อารมณ์ที่ตามมา
    // หน้าเลือกตัว: หาตัวที่อยู่ใต้นิ้ว/เมาส์ แล้วหมุนตามการลาก
    pick(x, y) { let hit = -1, d = 1e9; this.actors.forEach((a, i) => { if (!a || !a.m.visible || !this.lobbyX || !(i in this.lobbyX)) return; const [cx, foot] = this.project(this.lobbyX[i], 0, 17.4), [, top] = this.project(this.lobbyX[i], 2, 17.4), r = Math.max(48, (foot - top) * 0.45), q = Math.abs(x - cx); if (q < r && q < d && y > top - 20 && y < foot + 30) { d = q; hit = i; } }); return hit; }
    turn(i, by, spin) { const a = this.actors[i]; if (!a) return; a.turn = (a.turn || 0) + by; a.spin = spin; }
    hop(i) { const a = this.actors[i]; if (!a) return; a.hop = 0.45; a.pop = 0.8; const L = Object.keys(CP.FACES).filter(n => !['Neutral', 'Blink', 'Happy'].includes(n)); this.act = ((this.act ?? -1) + 7) % L.length; a.mood = { n: L[this.act], t: 1.9 }; } // แตะตัวละครแล้วแสดงอารมณ์ไม่ซ้ำกัน

    /* ---------- เกม ---------- */
    game(w, dt, keys) {
      this.t += dt; this.map.userData.stage.visible = false; this.rock(w); this.camGame(w, dt);
      const g = this.g; g.clearRect(0, 0, this.w, this.h); const dim = this.flying && this.fly > 0.12 ? 0 : 1; if (dim !== this.dim) { this.dim = dim; g.canvas.style.opacity = dim; } // กล้องบินอยู่ ซ่อนป้าย
      this.gloom = this.haz.update(w, dt, this);
      w.players.forEach((p, i) => { const s = p.stirring && w.target(p); if (s && s.method) { p.stirring = s.method; s.boost = this.t; } this.actors[i].m.scale.setScalar(S); const n = CP.moodNow(w, p, this.actors[i].still || 0, this.mid); this.pose(this.actors[i], p, dt, n ? { face: n, now: true } : undefined); }); if (w.prankOk) this.gags(w, dt);
      const seen = new Set(), put = (it, x, y, z, ry = 0, s = 1, frying = false) => {
        const key = frying ? 'ing:egg:chop' : CP.itemKey(it); let e = this.items.get(it.id);
        if (!e || e.key !== key) { const old = e; if (e) this.scene.remove(e.m); e = { key, m: CP.makeFood(key), x: old ? old.x : x, y: old ? old.y : y, z: old ? old.z : z, pop: 0 }; this.items.set(it.id, e); this.scene.add(e.m); }
        const k = Math.min(1, dt * 28); e.x = lerp(e.x, x, k); e.y = lerp(e.y, y, k); e.z = lerp(e.z, z, k); e.pop = Math.min(1, e.pop + dt * 5); e.sq = Math.max(0, (e.sq || 0) - dt * 7);
        e.m.position.set(e.x, e.y, e.z); e.m.rotation.y = ry; const z1 = s * 1.12 * (1 + Math.sin(e.pop * Math.PI) * 0.25), sq = Math.sin(e.sq * Math.PI) * 0.3; e.m.rotation.x = 0; e.m.scale.set(z1 * (1 + sq * 0.6), z1 * (1 - sq), z1 * (1 + sq * 0.6)); seen.add(it.id);
      };
      w.players.forEach((p, i) => { if (p.hold) put(p.hold, p.x + p.fx * 0.52, p.y + 0.55 + Math.abs(Math.sin(p.walk * 5.2)) * 0.05, p.z + p.fz * 0.52, this.actors[i].ry); if (p.hold && this.isHot(p.hold) && Math.random() < dt * 4) this.steam(p.x + p.fx * 0.52, p.y + 0.8, p.z + p.fz * 0.52, 0.32, CP.steamy(p.hold.dish)); });
      for (const l of w.loose) put(l.item, l.x, l.y - 0.1, l.z, l.age * (l.hot ? 9 : 0));
      for (const s of w.st) {
        if (!s.item) continue; const it = s.item; if (s.type === 'ricer' && CP.canFry(it)) { this.bar(s.x, 1.7, s.z, it.chopP, '#5fc04a'); if (Math.random() < dt * 5) this.steam(s.x + 0.1, 1.3, s.z - 0.1, 0.34); continue; } // ฝาปิดอยู่ มองไม่เห็นข้าว
        const fry = s.type === 'pan' && CP.canFry(it); if (s.type === 'ricer' && Math.random() < dt * 4) this.steam(s.x, 1.15, s.z, 0.4); put(it, s.x, TOPY[s.type], s.z, 0, undefined, fry);
        if (fry && Math.random() < dt * 14) { const a = Math.random() * 6.28, d = 0.12 + Math.random() * 0.12; this.fx.add({ x: s.x + Math.cos(a) * d, y: 0.86, z: s.z + Math.sin(a) * d, vy: 0.5, s: 0.024, grow: 1.6, c: '#fff2c0', a: 0.9, life: 0.35, shape: 'puff' }); } if (fry && Math.random() < dt * 3) this.steam(s.x, 1, s.z, 0.3);
        if (s.type === 'board' && CP.canChop(it) && CP.INGS[it.ing].verb && w.players.some(p => p.chopping && w.target(p) === s)) this.pinRoll(s, dt);
        if (this.isHot(it) && Math.random() < dt * 3) this.steam(s.x, 1, s.z, 0.42, CP.steamy(it.dish));
        if (it.kind === 'ing' && it.chopP > 0 && !it.chopped) this.bar(s.x, 1.5, s.z, it.chopP, '#5fc04a');
      }
      for (const s of w.st) if (s.type === 'ricer') { // ฝาหม้อหุงเปิดเองเมื่อข้าวสุก สั่นเบา ๆ ตอนเดือด
        const L = this.lids || (this.lids = new WeakMap()); let l = L.get(s); if (!l || l.parent !== this.map) { l = CP.makeRicerLid(); l.position.x += s.x; l.position.z += s.z; this.map.add(l); L.set(s, l); }
        const it = s.item, on = it && CP.canFry(it); l.rotation.x = lerp(l.rotation.x, it && !on ? -1.75 : on ? -0.02 - Math.abs(Math.sin(this.t * 19)) * 0.035 * smoothstep(it.chopP) : 0, Math.min(1, dt * 9));
      }
      for (const [id, e] of this.items) if (!seen.has(id)) { this.scene.remove(e.m); this.items.delete(id); }
      for (const q of this.pins || []) if (q.on && !--q.on) q.m.visible = false;
      this.kitchen(w, dt); this.pouring(dt);
      let mi = 0; this.marks.forEach(m => m.visible = false);
      w.players.forEach((p, i) => {
        if (p.ctrl === 'bot' || p.gone > 0) return;
        if (p.ctrl === 'net') { this.tag(p, p.label); return; }
        const s = p.stun > 0 || p.heldBy ? null : w.target(p);
        const m = this.marks[mi++]; if (s) { m.visible = true; m.position.set(s.x, 0.74 + Math.sin(this.t * 6) * 0.02, s.z); m.material.color.set(CP.TEAMS[p.team].color); }
        this.tag(p, keys[p.ctrl] || '', true);
        if (keys.hints && keys.hints[p.ctrl] && !(p.stun > 0)) {
          const a = w.grab(p, false), b = w.actName(p), k = keys.hints[p.ctrl], [x, y] = this.project(p.x, 0, p.z); let yy = y + 50 * this.tz();
          if (a) { this.pill(x, yy, k[0], a, '#1f8a4c'); yy += 25; } if (b) this.pill(x, yy, k[1], b, '#c2541a');
        }
      });
      for (const f of [...this.floats]) {
        f.t += dt; if (f.t > 1.3) { this.floats.splice(this.floats.indexOf(f), 1); continue; }
        const [x, y] = this.project(f.x, f.y + f.t * 0.9, f.z); g.globalAlpha = Math.min(1, (1.3 - f.t) * 3); const k = Math.min(1, f.t * 9); this.text(x, y, f.text, f.color, f.size * (0.5 + k * 0.5)); g.globalAlpha = 1;
      }
      this.finish(dt);
    }
    isHot(it) { const r = it.dish && CP.RECIPES.find(r => r.id === it.dish); return !!r && !CP.METHODS[r.m].cold; }
    squash(x, z) { for (const e of this.items.values()) if (Math.hypot(e.x - x, e.z - z) < 0.3) e.sq = 1; }
    steam(x, y, z, a = 0.42, rich = 1) { CP.createSteamEffect(this.fx, [x, y, z], { a, rich }); }
    /* ---------- เตาแต่ละแบบ ---------- */
    kitchen(w, dt) {
      for (const s of w.st) {
        if (s.type !== 'cook') continue; const ph = CP.phase(s), M = CP.METHODS[s.method]; let v = this.pots.get(s);
        if (!v && ph !== 'empty') this.pots.set(s, v = new CP.Vessel(this.scene, s.method, s.x, s.z)); if (v) v.update(s, dt, this.t, this.t - (s.boost ?? -9) < 0.12 ? 1 : 0, this.fx);
        this.sign(s, M);
        if (ph === 'prep') this.needs(w, s);
        else if (ph === 'cook') this.bar(s.x + (s.side ? -0.12 : 0.12), 1.45, s.z, s.cookP, '#ffb52e');
        else if (ph === 'season') this.wantSea(s); else if (ph === 'done' && !this.shows.some(q => q.s === s)) this.ready(s);
      }
      for (const q of [...this.shows]) { // จานลอยขึ้นเหนือเตาตอนทำเสร็จ
        q.t += dt; const k = Math.min(1, q.t / 0.45), out = Math.max(0, (q.t - 1.7) / 0.3); if (out >= 1 || CP.phase(q.s) !== 'done') { this.scene.remove(q.m); this.shows.splice(this.shows.indexOf(q), 1); continue; }
        const el = 1 + Math.sin(k * Math.PI) * 0.35 - (1 - k) * (1 - k), y = 1.25 + (1 - (1 - k) ** 3) * 0.85 + Math.sin(q.t * 4) * 0.04;
        q.m.position.set(q.s.x, y, q.s.z); q.m.rotation.set(0.38, q.t * 2.6, 0); q.m.scale.setScalar(Math.max(0.01, 2 * el * (1 - out))); const a = (1 - out) * k;
        this.fx.put(q.s.x, y + 0.1, q.s.z - 0.1, 1.5, '#ffe14a', 0.6 * a); this.fx.put(q.s.x, y + 0.15, q.s.z - 0.15, 1.35, '#fff3b0', 0.55 * a, 1, 'star', q.t * 0.9);
        const [px, py] = this.project(q.s.x, y - 0.62, q.s.z); this.g.globalAlpha = a; this.text(Math.max(70, Math.min(this.w - 70, px)), py + 8, q.r.name, '#ffffff', this.w < 1000 ? 15 : 19); this.g.globalAlpha = 1;
      }
    }
    // สุกแล้วรอเครื่องปรุง: ป้ายขวดเต้นอยู่เหนือเตา
    wantSea(s) {
      const k = 1 + Math.sin(this.t * 6) * 0.06, R = (this.w < 1000 ? 18 : 24) * k, [x, y] = this.call(s), g = this.g, m = this.img('sea:' + s.dish.sea);
      g.beginPath(); g.arc(x, y, R + 5, 0, 7); g.fillStyle = '#2b1a1e'; g.fill(); g.beginPath(); g.arc(x, y, R + 2.5, -1.571, -1.571 + 6.283 * (1 - s.burnP)); g.lineWidth = 5; g.lineCap = 'butt'; g.strokeStyle = s.burnP > 0.6 ? '#ff4a35' : '#ffb52e'; g.stroke();
      g.beginPath(); g.arc(x, y, R, 0, 7); g.fillStyle = '#fff3c9'; g.fill(); if (m.naturalWidth) g.drawImage(m, x - R * 0.92, y - R * 0.95, R * 1.84, R * 1.84); this.text(x, y + R + 14, CP.SEAS[s.dish.sea].name, '#ffffff', this.w < 1000 ? 13 : 16);
    }
    // ยกขวดมาเทเหนือเตา แล้วเก็บเอง
    pour(x, z, id) { const m = CP.makeFood('sea:' + id); this.scene.add(m); this.pours = this.pours || []; this.pours.push({ m, x, z, id, t: 0 }); }
    pouring(dt) {
      const L = this.pours || []; for (const q of [...L]) {
        q.t += dt; if (q.t > 1.15) { this.scene.remove(q.m); L.splice(L.indexOf(q), 1); continue; }
        const S = CP.SEAS[q.id], e = Math.min(1, q.t / 0.22), out = Math.max(0, (q.t - 0.95) / 0.2), lift = 1 - (1 - e) ** 3, dry = S.verb === 'โรย' || S.verb === 'ตัก', a = (dry ? 1.25 : 2.15) * lift + (dry ? Math.sin(q.t * 34) * 0.12 : Math.sin(q.t * 20) * 0.04);
        q.m.position.set(q.x + 0.36, 1.45 + lift * 0.25, q.z); q.m.rotation.set(0, 0, a); q.m.scale.setScalar(1.1 * (1 - out)); if (q.t < 0.18 || q.t > 0.9) continue;
        const ox = q.x + 0.36 - Math.sin(a) * (dry ? 0.24 : 0.62), oy = q.m.position.y + Math.cos(a) * (dry ? 0.24 : 0.62); if (dry) this.fx.burst(2, { x: ox, y: oy, z: q.z, s: 0.035, c: [S.color, S.color, '#ffffff'], a: 1, life: 0.45, g: 7 }, 0.5, 0); else this.fx.add({ x: ox, y: oy, z: q.z, vx: -0.25, vy: -0.6, g: 8, s: 0.06, c: S.color, a: 0.95, life: 0.34 });
      }
    }
    // เตาของทีมเราที่ต้องรีบไป ถ้าหันกล้องไปทางอื่นอยู่ ป้ายจะมารอที่ขอบจอพร้อมหัวลูกศร
    call(s) {
      if (!this.close || (s.side >= 0 && this.mine >= 0 && s.side !== this.mine)) return this.project(s.x, 1.8, s.z);
      const [x, y, out, a] = this.edge(s.x, 1.8, s.z, 66), g = this.g; if (out) { const c = Math.cos(a), n = Math.sin(a), R = 40, P = (u, v) => [x + c * u - n * v, y + n * u + c * v]; g.beginPath(); g.moveTo(...P(R, 0)); g.lineTo(...P(R - 16, -13)); g.lineTo(...P(R - 16, 13)); g.closePath(); g.fillStyle = '#2b1a1e'; g.fill(); } return [x, y];
    }
    // ลูกศรของครูสอนครัว ชี้สถานีเป้าหมาย ถ้าอยู่นอกจอชี้ที่ขอบ
    guide(c, top = 100) {
      if (this.close) { const [ex, ey, out, a] = this.edge(c.x, 1.55, c.z, 46), g = this.g; if (out) { const r = 20, h = Math.sin(this.t * 8) * 5; g.save(); g.translate(ex + Math.cos(a) * h, ey + Math.sin(a) * h); g.rotate(a); g.beginPath(); [[-1, -0.4], [0, -0.4], [0, -1], [1.2, 0], [0, 1], [0, 0.4], [-1, 0.4]].forEach(([u, v], i) => g[i ? 'lineTo' : 'moveTo'](u * r, v * r)); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#2b1a1e'; g.stroke(); g.fillStyle = '#ffcb2e'; g.fill(); g.restore(); return; } }
      const g = this.g, R = this.w < 1000 ? 15 : 20, hop = Math.abs(Math.sin(this.t * 5)) * 12, [x0, y0] = this.project(c.x, 1.55, c.z), x = Math.max(40, Math.min(this.w - 40, x0)), up = y0 - 62 < top, f = up ? -1 : 1, y = up ? Math.max(top + 34, this.project(c.x, 0.4, c.z)[1] + 34) + hop : Math.min(this.h - 60, y0) - hop - 34; // ชิดขอบบนหรือโดนตั๋วบัง ชี้ขึ้นจากข้างล่างแทน
      if (!this.close) this.fx.put(c.x, 0.78, c.z, 1.25 + Math.sin(this.t * 5) * 0.08, '#ffe14a', 0.55, 1, 'ring'); // มุมใกล้มีกรอบแดงกับลูกศรพอแล้ว วงใหญ่จะบังภาพ
      g.beginPath(); [[-0.45, -1.5], [0.45, -1.5], [0.45, -0.2], [1, -0.2], [0, 1.05], [-1, -0.2], [-0.45, -0.2]].forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + R * a, y + R * b * f)); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#2b1a1e'; g.stroke(); g.lineWidth = 4; g.strokeStyle = '#ffffff'; g.stroke(); g.fillStyle = '#ffcb2e'; g.fill();
    }
    pinRoll(s, dt) { // ไม้นวดแป้งกลิ้งไปมาบนเขียง
      if (!this.pins) this.pins = []; let q = this.pins.find(q => q.s === s); if (!q) { q = this.pins.find(q => !q.on) || null; if (!q) { q = { m: CP.makePin() }; this.scene.add(q.m); this.pins.push(q); } q.s = s; q.t = 0; }
      q.on = 2; q.t += dt * 8; q.m.visible = true; q.m.position.set(s.x + Math.sin(q.t) * 0.14, 0.99, s.z); q.m.rotation.set(0, 0, -Math.sin(q.t) * 2.2);
    }
    present(x, z, r, w) { const s = w.station(x, z); if (!s || s.type !== 'cook') return; const m = CP.makeFood('plate:' + r.id); m.castShadow = false; this.scene.add(m); this.shows = this.shows.filter(q => q.s !== s || (this.scene.remove(q.m), false)); this.shows.push({ m, s, r, t: 0 }); }
    sign(s, M) { // ป้ายชื่อวิธีทำ วางด้านนอกของเตา
      const g = this.g, out = s.side ? 1 : -1, [x, y] = this.project(s.x + out * 0.56, 0.7, s.z + 0.1), z = this.w < 1000 ? 12 : 14, mid = this.project(s.x, 0.9, s.z)[0]; if (mid < -8 || mid > this.w + 8) return; g.font = `600 ${z}px Mitr, sans-serif`;
      const w = g.measureText(M.name).width + 12, h = z + 6; let l = out > 0 ? x : x - w; l = Math.max(3, Math.min(this.w - w - 3, l)); this.rr(l, y - h / 2, w, h, h / 2, M.color); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(M.name, l + w / 2, y + 1);
    }
    needs(w, s) { // ก่อนทำ: ใส่อะไรไปแล้ว ขาดอะไร (อิงออร์เดอร์ที่ค้างอยู่ก่อน)
      const ok = r => s.menu.includes(r) && s.in.every(i => r.need.includes(i)), o = w.orders.find(o => ok(o.r)), r = o ? o.r : s.menu.find(ok); if (!r) return;
      const [x, y] = this.project(s.x, 1.75, s.z), g = this.g, z = this.w < 1000 ? 22 : 28, n = r.need.length, W = n * z + 10; this.rr(x - W / 2 - 2, y - z / 2 - 5, W + 4, z + 10, 11, '#2b1a1e'); this.rr(x - W / 2, y - z / 2 - 3, W, z + 6, 9, '#fffaf0');
      r.need.forEach((i, k) => { const m = this.img(`ing:${i}:${CP.prepOf(i, s.method) ? 'chop' : 'raw'}`), has = s.in.includes(i), l = x - W / 2 + 5 + k * z; g.globalAlpha = has ? 1 : 0.38 + Math.sin(this.t * 5) * 0.14; if (m.naturalWidth) g.drawImage(m, l, y - z / 2, z, z); g.globalAlpha = 1; if (has) { g.beginPath(); g.arc(l + z - 5, y + z / 2 - 4, 5, 0, 7); g.fillStyle = '#2f9e4f'; g.fill(); } });
    }
    ready(s) { // เสร็จแล้ว รอจานมาตัก วงแหวนคือเวลาก่อนไหม้
      const bad = s.burnP > 0.55, k = bad ? 1 + Math.sin(this.t * (10 + s.burnP * 16)) * 0.09 : 1 + Math.sin(this.t * 4) * 0.03, R = (this.w < 1000 ? 17 : 22) * k, [x, y] = this.call(s), g = this.g, m = this.img('plate:' + s.dish.id);
      g.beginPath(); g.arc(x, y, R + 5, 0, 7); g.fillStyle = '#2b1a1e'; g.fill(); g.beginPath(); g.arc(x, y, R + 2.5, -1.571, -1.571 + 6.283 * (1 - s.burnP)); g.lineWidth = 5; g.lineCap = 'butt'; g.strokeStyle = bad ? '#ff4a35' : '#7fd76b'; g.stroke();
      g.beginPath(); g.arc(x, y, R, 0, 7); g.fillStyle = bad ? '#ffd9cf' : '#fffaf0'; g.fill(); if (m.naturalWidth) g.drawImage(m, x - R, y - R, R * 2, R * 2); if (bad) this.text(x + R, y - R + 2, '!', '#ff5a45', 22);
    }
    sparkle(x, y, z, c, n = 7) { this.fx.add({ x, y, z, s: 0.35, grow: 3, c, a: 0.9, add: 0.8, shape: 'ring', life: 0.45 }); this.fx.burst(n, { x, y, z, s: 0.2, c: ['#ffffff', c], a: 1, add: 1, shape: 'star', life: 0.65, drag: 2 }, 1.8, 1.4); }
    impact(x, y, z, big) { this.fx.add({ x, y, z, s: big ? 0.9 : 0.55, grow: 1.7, c: '#fff6d0', a: 1, add: 0.9, shape: 'star', life: 0.16 }); this.fx.add({ x, y, z, s: 0.3, grow: big ? 4.4 : 3, c: '#ffffff', a: 0.5, add: 0.6, shape: 'ring', life: 0.28 }); }
    // บรรยากาศประจำสนาม: กลีบ/ใบไม้ปลิว หิมะ โคมไฟเรือง และลำแสง
    air(dt) {
      if (this.inDen) return; // ในร้านไม่มีลมไม่มีใบไม้ปลิว
      const id = this.mid, low = (this.q || 0) >= 2, f = this.fx, lob = this.map.userData.stage.visible, t = this.t;
      if (id === 'yacht' && !lob) { // ฟองน้ำแตกข้างลำเรือ แรงขึ้นฝั่งที่เอียงลง
        const l = this.scare, k = l ? l.k : 0; for (const s of [-1, 1]) if (Math.random() < dt * (k && s === l.dir ? 60 * k : 2.5)) f.burst(k ? 3 : 2, { x: 8 + s * 8.9, y: k && s === l.dir ? -0.2 : -0.9, z: 1 + Math.random() * 9, s: 0.12, c: ['#ffffff', '#c9f4fb'], a: 0.95, g: 9, life: 0.8, shape: 'puff' }, 1.6, k ? 5 : 3);
      }
      if (!low && Math.random() < dt * (id === 'ice' ? 16 : 1.6)) {
        const o = { x: -4 + Math.random() * 24, z: lob ? 6 + Math.random() * 16 : -3 + Math.random() * 16, y: 6, life: 6 };
        if (id === 'ice') f.add({ ...o, vx: 0.5, vy: -1.3 - Math.random() * 0.5, vz: 0.2, s: 0.05 + Math.random() * 0.05, c: '#ffffff', a: 0.95 });
        else f.add({ ...o, vx: 0.9, vy: -1.1, vz: 0.4, s: 0.09, vr: 2 + Math.random() * 2, shape: 'leaf', c: id === 'market' ? ['#ff9fc0', '#ffd0de'][Math.random() * 2 | 0] : ['#7cc95a', '#f2d05a'][Math.random() * 2 | 0], a: 0.95 });
      }
      if (id === 'market') for (let i = 0; i < 13; i++) f.put(-0.6 + i * 1.43, 3 - Math.sin(i / 12 * Math.PI) * 0.6, -1.2, 0.62, ['#ff5a3a', '#ffb52e', '#ff7fa0'][i % 3], 0.42 + Math.sin(t * 2 + i * 1.7) * 0.07);
      if (!low && lob) for (let i = 0; i < 4; i++) f.put(2.2 + i * 2.9, 5.2, 11, 5.5, this.sun.color, 0.10 + 0.05 * Math.sin(t * 0.5 + i * 2.3), 1, 'shaft', -1.02, 1 + (i % 2) * 0.25);
    }
    setLevel(v) { // 'auto' = ปรับตามเครื่อง, '0'-'4' = ผู้เล่นล็อกไว้เอง
      const n = parseInt(v, 10); this.fixed = n >= 0 && n <= LAST; this.qs = {}; this.trial = null; this.lock = false; this.fts = []; if (this.fixed) { this.qs = { game: [n, null, false], shop: [n, null, false] }; if (n !== (this.q || 0)) this.quality(n); return; }
      this.recall(); const q = (this.qs[this.qAt || 'game'] || [FIRST])[0]; if (q !== (this.q || 0)) this.quality(q);
    }
    adapt(dt) { // เครื่องช้า: ลดความละเอียดทีละขั้น
      if (this.fixed) return;
      // ใช้ค่ากลางของ 40 เฟรม เฟรมสะดุดครั้งเดียวจึงไม่ทำให้ภาพถูกลดคุณภาพ
      const f = this.fts = this.fts || []; if (dt > 0) f.push(dt); if (f.length < 40 && !(f.length === 14 && f.every(v => v > 0.034))) return; // ช้ามากชัดเจน ไม่ต้องรอครบ 40 เฟรม
      const mid = f.sort((a, b) => a - b)[f.length >> 1], q = this.q || 0; this.fts = [];
      if (this.trial) { // ลดจนสุดแล้วไม่เร็วขึ้นเลย = จอหรือโหมดประหยัดแบตจำกัดเฟรมเอง คืนคุณภาพเดิม
        if (mid > this.trial.ft * 0.93 && q >= LAST) { this.quality(this.trial.q); this.lock = true; this.keep(); return; }
        if (mid <= this.trial.ft * 0.93) this.trial = null;
      }
      this.climb(mid, q); if (this.lock || mid < 0.0205 || q >= LAST) return; if (this.up0 === q) { this.cap = q; this.up0 = null; }
      this.trial = this.trial || { ft: mid, q }; this.quality(q + 1); this.keep();
    }
    climb(mid, q) { // เครื่องไหวสบายในหน้าล็อบบี้: ลองเพิ่มความคมทีละขั้น ขั้นไหนไม่ไหวจะถอยกลับและไม่ลองซ้ำ
      if (mid > 0.0175 || q === 0 || this.cap === q - 1 || !this.map || !this.map.userData.stage.visible || this.inDen) { this.calm = 0; return; }
      this.calm = (this.calm || 0) + 1; if (this.calm < 5) return; this.calm = 0; this.trial = null; this.up0 = q - 1; this.quality(q - 1); this.keep();
    }
    keep() { // จำระดับที่เครื่องนี้ไหว เปิดเกมครั้งหน้าจะลื่นตั้งแต่เฟรมแรก ครบ 7 วันลองภาพเต็มใหม่
      const S = this.qs = this.qs || {}, at = this.qAt || 'game'; S[at] = [this.q || 0, null, !!this.lock]; try { localStorage.setItem('kuanpui-q', JSON.stringify({ v: 1, t: Date.now(), game: S.game ? S.game[0] : FIRST, shop: S.shop ? S.shop[0] : FIRST })); } catch (e) { /* จำไม่ได้ก็วัดใหม่รอบหน้า */ }
    }
    recall() { try { const s = JSON.parse(localStorage.getItem('kuanpui-q')); if (s && s.v === 1 && Date.now() - s.t < 6048e5) { this.qs = { game: [Math.min(LAST, s.game | 0), null, false], shop: [Math.min(LAST, s.shop | 0), null, false] }; } } catch (e) { /* ค่าเสีย เริ่มที่ภาพเต็ม */ } }
    quality(q) {
      this.q = q; CP.Real.tune(this.r, q); const plain = !LEVELS[q][2];
      if (plain !== !!this.plain) { this.plain = plain; CP.detail.value = plain ? 0 : 1; CP.edible.clearcoat = plain ? 0 : 1; this.relight(); this.sun.shadow.mapSize.setScalar(plain ? (CP.LITE ? 1024 : 2048) : CP.LITE ? 2048 : 4096); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } this.sun.shadow.needsUpdate = true; }
      this.resize();
    }
    finish(dt) {
      this.air(dt); this.fx.flush(dt);
      const wu = this.water.material.uniforms; wu.t.value = this.t; wu.on.value = this.plain ? 0 : 1;
      const save = CP.LITE && this.q > 0; this.tick = (this.tick || 0) + 1; if (!save || this.tick & 1) this.sun.shadow.needsUpdate = true; // มือถือ: เงาวาดใหม่เฟรมเว้นเฟรม
      if (this.inDen || this.mid === 'yacht' || (save && !this.map.userData.stage.visible)) wu.on.value = 0; // มือถือตอนเล่น: น้ำสะท้อนท้องฟ้าแทนการวาดฉากซ้ำ มุมก้มแทบไม่เห็นต่าง (ทะเลเอียงได้ จึงไม่ใช้ภาพสะท้อนระนาบ
      else if (!this.plain) { this.cam.updateMatrixWorld(); this.mir.update(this.r, this.scene, this.cam, this.map, this.water, this.w, this.h); wu.rt.value = this.mir.rt.texture; wu.tm.value = this.mir.mat; }
      const live = []; let n = 0;
      for (const p of this.parts) {
        p.t += dt; if (p.t > p.life) continue; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; live.push(p);
        const k = 1 - p.t / p.life; M.compose(V.set(p.x, p.y, p.z), Q, new T.Vector3().setScalar(p.s * Math.sqrt(k))); this.pm.setMatrixAt(n, M); this.pm.setColorAt(n++, C.set(p.c));
      }
      CP.Real.clock.value = this.t; CP.Real.room.value = 0; CP.Real.mir.on.value = 0;
      this.parts = live; this.pm.count = n; this.pm.instanceMatrix.needsUpdate = true; this.pm.instanceColor.needsUpdate = true;
      if (this.plain) this.r.render(this.scene, this.cam); else this.post.render(this.r, this.scene, this.cam, !!LEVELS[this.q || 0][1]);
    }

    /* ---------- ป้าย 2D ---------- */
    text(x, y, s, color, size) { const g = this.g; g.font = `700 ${size}px Mitr, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * 0.28; g.strokeStyle = '#2b1a1e'; g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y); }
    rr(x, y, w, h, r, c) { const g = this.g; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fillStyle = c; g.fill(); }
    bar(x, y, z, v, c) { const [a, b] = this.project(x, y, z), w = 46; this.rr(a - w / 2 - 3, b - 7, w + 6, 14, 7, '#2b1a1e'); this.rr(a - w / 2, b - 4, w, 8, 4, '#6b565b'); if (v > 0.02) this.rr(a - w / 2, b - 4, Math.max(8, w * v), 8, 4, c); }
    tz() { return Math.max(0.9, Math.min(1.35, this.u)); }
    tag(p, label, me) { // ผู้เล่นในเครื่องนี้ป้ายอยู่ที่เท้า เพื่อนในห้องออนไลน์ป้ายอยู่เหนือหัว
      if (!label) return; const k = this.tz(), [x, y0] = this.project(p.x, p.y + (me ? 0 : 1.95), p.z), g = this.g, y = me ? y0 + 20 * k : y0 - 14 * k; g.font = `600 ${12 * k}px Mitr, sans-serif`; const w = g.measureText(label).width + 18 * k, h = 20 * k;
      this.rr(x - w / 2 - 2, y - h / 2 - 2, w + 4, h + 4, h / 2 + 2, '#2b1a1e'); this.rr(x - w / 2, y - h / 2, w, h, h / 2, CP.TEAMS[p.team].color); g.fillStyle = '#fffaf0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, x, y + 1);
    }
    pill(x, y, key, label, c) { const g = this.g; g.font = '600 13px Mitr, sans-serif'; const kw = Math.max(20, g.measureText(key).width + 12), w = kw + g.measureText(label).width + 16; this.rr(x - w / 2, y - 11, w, 22, 11, '#fffaf0'); this.rr(x - w / 2 + 2, y - 9, kw, 18, 9, c); g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(key, x - w / 2 + 2 + kw / 2, y + 1); g.textAlign = 'left'; g.fillStyle = '#2b1a1e'; g.fillText(label, x - w / 2 + kw + 7, y + 1); }
  }
  function film(r) { // โทนแบบฟิล์ม ส่วนสว่างไม่ไหม้
    r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 0.8;
    // three จำว่า "ส่งชิ้นนี้ขึ้นการ์ดจอแล้วในเฟรมนี้" แต่ขยับเลขเฟรมหลังไล่ดูฉาก ชิ้นที่ล้างทิ้งแล้วใช้ซ้ำในเฟรมที่ไม่วาดเงาจึงถูกข้ามและหายค้าง ขยับเลขก่อนวาดทุกครั้งกันไว้
    const draw = r.render; r.render = (s, c) => { r.info.render.frame++; draw.call(r, s, c); };
  }
  function markGeo() { const b = new CP.Builder(); for (const [i, k] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { b.box('#fff', i * 0.4, 0, k * 0.52, 0.28, 0.07, 0.07, 0.03); b.box('#fff', i * 0.52, 0, k * 0.4, 0.07, 0.07, 0.28, 0.03); } return b.geo(); }
  CP.View = View;
}
