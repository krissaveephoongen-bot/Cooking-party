// วาดฉาก กล้อง อนิเมชัน อนุภาค และไอคอน
globalThis.CP = globalThis.CP || {};
{
  const T = THREE, V = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion(), C = new T.Color(), S = 0.84;
  const TOPY = { counter: 0.725, board: 0.795, stove: 0.83, plates: 1.02, deliver: 0.76 };
  const lerp = (a, b, k) => a + (b - a) * k;

  class View {
    constructor(canvas, overlay) {
      this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFSoftShadowMap; film(this.r);
      canvas.addEventListener('webglcontextrestored', () => this.relight());
      this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(36, 1, 0.5, 120);
      this.hemi = new T.HemisphereLight('#fff', '#fff', 0.6); this.sun = new T.DirectionalLight('#fff', 3.1);
      this.sun.position.set(2, 17, 13); this.sun.target.position.set(8, 0, 6); this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.normalBias = 0.04; this.sun.shadow.bias = -0.0004;
      Object.assign(this.sun.shadow.camera, { left: -15, right: 15, top: 14, bottom: -14, near: 1, far: 45 });
      this.scene.add(this.hemi, this.sun, this.sun.target);
      this.o = overlay; this.g = overlay.getContext('2d');
      this.items = new Map(); this.actors = []; this.floats = []; this.shake = 0; this.t = 0;
      this.parts = []; this.pm = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ roughness: 0.8 }), 260);
      this.pm.frustumCulled = false; this.pm.setColorAt(0, C.set('#fff')); this.scene.add(this.pm);
      this.steam = []; this.sm = CP.makeSteam(160); this.scene.add(this.sm); this.bm = CP.makeBlobs(40); this.scene.add(this.bm); this.bn = 0;
      this.marks = [0, 1, 2, 3].map(() => { const m = new T.Mesh(markGeo(), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.95, toneMapped: false })); m.visible = false; this.scene.add(m); return m; });
      this.eye = new T.Vector3(8, 20, 20); this.look = new T.Vector3(8, 0, 5);
      this.resize(); addEventListener('resize', () => this.resize());
    }
    resize() {
      const w = innerWidth || 1, h = innerHeight || 1, d = Math.min(devicePixelRatio || 1, 2);
      this.r.setPixelRatio(d * [1, 0.75, 0.6, 0.45][this.q || 0]); this.r.setSize(w, h, false); this.w = w; this.h = h;
      this.o.width = w * d; this.o.height = h * d; this.g.setTransform(d, 0, 0, d, 0, 0);
      this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.snap = true;
      this.sm.material.uniforms.px.value = this.r.domElement.height / (2 * Math.tan(this.cam.fov * Math.PI / 360));
    }
    icon(key, size = 96) { // เรนเดอร์โมเดลอาหารเป็นภาพไอคอน
      this.icons = this.icons || {}; if (this.icons[key]) return this.icons[key];
      if (!this.is) {
        this.is = new T.Scene(); this.is.add(new T.HemisphereLight('#fff', '#ffe2c0', 1.6)); const l = new T.DirectionalLight('#fff', 2.4); l.position.set(-1, 3, 2); this.is.add(l);
        this.ir = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); this.ir.setSize(size, size); film(this.ir); this.is.environment = CP.makeEnv(this.ir, CP.THEME.island).texture; this.ic = new T.PerspectiveCamera(24, 1, 0.1, 10);
      }
      const geo = CP.foodGeo(key), m = new T.Mesh(geo, CP.solid);
      geo.computeBoundingSphere(); const c = geo.boundingSphere.center, r = geo.boundingSphere.radius;
      this.ic.position.set(c.x, c.y + r * 3.1, c.z + r * 3.7); this.ic.lookAt(c); this.is.add(m); this.ir.render(this.is, this.ic); this.is.remove(m);
      return this.icons[key] = this.ir.domElement.toDataURL();
    }
    setMap(i) {
      if (this.mapI === i) return; this.mapI = i;
      if (this.map) { this.scene.remove(this.map); this.map.userData.free(); this.map.traverse(o => o.geometry && o.geometry.dispose()); }
      const m = CP.MAPS[i], th = CP.THEME[m.id]; this.map = CP.makeMap(m); this.scene.add(this.map);
      this.water = this.map.children.find(c => c.userData.water);
      this.scene.background = new T.Color(th.sky); this.scene.fog = new T.Fog(th.sky, 34, 75);
      this.sun.color.set(th.sun); this.hemi.color.set(th.amb[0]); this.hemi.groundColor.set(th.amb[1]); this.relight();
    }
    relight() { if (this.env) this.env.dispose(); this.env = null; this.hemi.intensity = this.plain ? 0.95 : 0.6; if (this.plain) { this.scene.environment = null; return; } this.env = CP.makeEnv(this.r, CP.THEME[CP.MAPS[this.mapI].id]); this.scene.environment = this.env.texture; }
    setActors(list) { // [{animal, team}]
      const key = list.map(a => a ? a.animal + '-' + a.team : 'x');
      list.forEach((a, i) => {
        if (this.actors[i] && this.actors[i].key === key[i]) return;
        if (this.actors[i]) { this.scene.remove(this.actors[i].m); this.actors[i].m.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.dispose) o.dispose(); }); this.actors[i] = null; }
        if (!a) return;
        const m = CP.makeAnimal(a.animal, a.team); m.scale.setScalar(S); this.scene.add(m);
        const ring = new T.Mesh(new T.RingGeometry(0.4, 0.5, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: CP.TEAMS[a.team].color, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false })); this.scene.add(ring);
        m.userData.ring = ring; this.actors[i] = { m, key: key[i], ry: 0, lx: 0, lz: 0, pop: 1, chop: 0, blink: Math.random() * 4 };
        this.actors[i].dispose = () => this.scene.remove(ring);
      });
      for (let i = 0; i < 4; i++) { const a = this.actors[i]; if (!a && !list[i]) continue; }
      const live = new Set(this.actors.filter(Boolean).map(a => a.m.userData.ring));
      this.rings = (this.rings || []).filter(r => live.has(r) || (this.scene.remove(r), false)); live.forEach(r => this.rings.includes(r) || this.rings.push(r));
    }
    clearWorld() { for (const m of this.items.values()) { this.scene.remove(m.m); CP.dropFood(m.m); } this.items.clear(); this.steam = []; this.floats = []; this.marks.forEach(m => m.visible = false); this.g.clearRect(0, 0, this.w, this.h); }

    puff(x, y, z, n, color, o = {}) {
      for (let i = 0; i < n; i++) {
        if (this.parts.length >= 260) this.parts.shift();
        const a = Math.random() * 6.283, v = (o.v || 2) * (0.4 + Math.random() * 0.8);
        this.parts.push({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: (o.up || 2) * (0.5 + Math.random()), g: o.g === undefined ? 6 : o.g, s: (o.s || 0.1) * (0.6 + Math.random() * 0.8), t: 0, life: (o.life || 0.6) * (0.7 + Math.random() * 0.6), c: Array.isArray(color) ? color[i % color.length] : color });
      }
    }
    blob(x, y, z, size) { // ยิ่งลอยสูงเงายิ่งเล็ก
      const s = size * Math.max(0, 1 - y * 0.55); if (s <= 0 || y < -0.05 || this.bn >= 40 || (this.world && this.world.water(x, z))) return; // เหนือน้ำไม่มีพื้นให้เงาตก
      this.bm.setMatrixAt(this.bn++, M.compose(V.set(x, 0.012, z), Q, new T.Vector3(s, 1, s)));
    }
    vapor(x, z, hot) {
      if (this.steam.length >= 160) return; const r = Math.random, a = r() * 6.283;
      this.steam.push({ x: x + Math.cos(a) * 0.14, y: 0.95, z: z - 0.2 + Math.sin(a) * 0.1, vy: 0.75 + r() * 0.35, w: r() * 6.283, t: 0, life: 1.3 + r() * 0.7, s: 0.52 + r() * 0.3, tone: 0.98 - 0.86 * Math.min(1, Math.max(0, hot - 0.15) * 1.35), a: 0.6 + hot * 0.25 });
    }
    float(x, y, z, text, color, size = 22) { this.floats.push({ x, y, z, text, color, size, t: 0 }); }
    project(x, y, z) { V.set(x, y, z).project(this.cam); return [(V.x * 0.5 + 0.5) * this.w, (-V.y * 0.5 + 0.5) * this.h]; }

    /* ---------- กล้อง ---------- */
    camGame(w, dt) {
      const humans = w ? w.players.filter(p => p.ctrl !== 'bot' && p.ctrl !== 'net') : [];
      const dir = V.set(0, 1.5, 1).normalize().clone(), cen = new T.Vector3(8, 0, 5), tan = Math.tan(this.cam.fov * Math.PI / 360);
      const topPad = Math.min(0.3, 118 / this.h); // เว้นที่ให้แถบออร์เดอร์
      const need = d => { let ok = true; for (const x of [-0.7, 16.7]) for (const z of [-0.6, 10.5]) { const e = new T.Vector3(x, 0, z).sub(cen).sub(dir.clone().multiplyScalar(d)); const depth = -e.dot(dir), up = new T.Vector3(0, dir.z, -dir.y), yy = e.dot(up) / depth / tan, xx = e.x / depth / tan / this.cam.aspect; if (Math.abs(xx) > 0.985 || yy > 1 - topPad * 2 || yy < -0.98) ok = false; } return ok; };
      // เลื่อนจุดมองขึ้นเล็กน้อยเพื่อชดเชยแถบบน
      let d = 12; for (; d < 60; d += 0.5) { cen.z = 5 - d * tan * topPad * 0.95; if (need(d)) break; }
      const px = this.h / (2 * d * tan);
      if (px < 34 && humans.length === 1) { // จอแคบ: ซูมตามผู้เล่น
        const p = humans[0], nd = this.h / (2 * tan * Math.max(44, Math.min(this.w, this.h) / 9)), vis = nd * tan * this.cam.aspect; d = nd;
        cen.x = Math.max(vis - 0.8, Math.min(16.8 - vis, p.x)); if (vis > 8.8) cen.x = 8; cen.z = Math.max(2.6, Math.min(8.5, p.z)) - d * tan * topPad * 0.95;
      }
      this.moveCam(cen.clone().add(dir.multiplyScalar(d)), cen, dt, 4);
    }
    camLobby(cols, footY, headY, dt) { // cols = ตำแหน่ง x (px) ของการ์ดแต่ละใบ, footY = px ที่เท้ายืน
      const tan = Math.tan(this.cam.fov * Math.PI / 360), gap = Math.abs(cols[1] - cols[0]), unit = Math.min(gap / 1.45, (footY - headY) / 1.72), d = this.h / (2 * tan * unit);
      const sceneY = 1 - 2 * footY / this.h; // ตำแหน่งเท้าใน NDC
      const pitch = 0.16, look = new T.Vector3(8, 0, 17.4), up = -sceneY * d * tan; look.y = up * Math.cos(pitch);
      this.moveCam(new T.Vector3(8, look.y + Math.sin(pitch) * d, 17.4 + Math.cos(pitch) * d), look, dt, 5);
      this.lobbyX = cols.map(c => 8 + (c / this.w * 2 - 1) * tan * this.cam.aspect * d);
    }
    moveCam(eye, look, dt, k) {
      const a = this.snap ? 1 : 1 - Math.exp(-k * dt); this.snap = false;
      this.eye.lerp(eye, a); this.look.lerp(look, a); this.shake *= Math.exp(-7 * dt);
      this.cam.position.copy(this.eye).add(V.set(Math.sin(this.t * 71) * this.shake, Math.sin(this.t * 83) * this.shake, 0)); this.cam.lookAt(this.look);
    }

    /* ---------- ตัวละคร ---------- */
    pose(a, p, dt, extra = {}) {
      const u = a.m.userData, t = this.t, sp = Math.hypot(p.vx, p.vz), down = p.stun > 0 || p.heldBy, mv = p.y < 0.05 ? Math.min(1, sp / 3) : 0;
      a.m.visible = !(p.gone > 0 && p.y < -2.2); a.m.position.set(p.x, p.y, p.z);
      const want = Math.atan2(p.fx, p.fz); a.ry += Math.atan2(Math.sin(want - a.ry), Math.cos(want - a.ry)) * Math.min(1, dt * 16); a.m.rotation.y = a.ry;
      // ความย้วย: ตัวเอนสวนทางกับความเร่ง
      const c = Math.cos(a.ry), s = Math.sin(a.ry), fwd = p.vx * s + p.vz * c, side = p.vx * c - p.vz * s;
      a.lz = lerp(a.lz, fwd, Math.min(1, dt * 7)); a.lx = lerp(a.lx, side, Math.min(1, dt * 7));
      const ph = p.walk * 5.2, lean = (fwd - a.lz) * 0.09 + mv * 0.13 + (p.dashT > 0 ? 0.75 : 0), roll = Math.sin(ph) * 0.15 * mv - (side - a.lx) * 0.08;
      a.fall = lerp(a.fall || 0, down ? 1 : 0, Math.min(1, dt * (down ? 14 : 8)));
      a.pop = lerp(a.pop, 1, Math.min(1, dt * 9)); const br = 1 + Math.sin(t * 2.6 + a.blink) * 0.018;
      u.inner.rotation.set(lean * (1 - a.fall) - a.fall * 1.45, 0, roll + (p.heldBy ? Math.sin(t * 18) * 0.12 : 0));
      u.inner.position.y = Math.abs(Math.sin(ph)) * 0.07 * mv + a.fall * 0.34 + (extra.hop || 0);
      u.body.scale.set(1 / Math.sqrt(br * a.pop), br * a.pop, 1 / Math.sqrt(br * a.pop));
      u.head.rotation.set(-lean * 0.55 + Math.sin(ph * 2) * 0.04 * mv, Math.sin(t * 0.9 + a.blink) * 0.1 * (1 - mv), -roll * 0.7);
      u.legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + i * Math.PI) * 0.95 * mv + (p.y > 0.1 ? Math.sin(t * 22 + i * 3) * 0.7 : 0); });
      const hold = p.hold || extra.hold, busy = p.carry;
      a.chop = p.chopping ? a.chop + dt * 26 : 0;
      u.arms.forEach((m, i) => {
        const sd = i ? 1 : -1; let x = Math.sin(ph + (i ? 0 : Math.PI)) * 0.8 * mv, z = sd * 0.35;
        if (hold) { x = -1.35; z = -sd * 0.22; } if (busy) { x = -2.9; z = sd * 0.1; } if (p.dashT > 0) { x = 0.9; z = sd * 0.7; }
        if (p.chopping) { x = i ? -1.5 + Math.sin(a.chop) * 0.75 : -1.1; z = -sd * 0.15; } if (down || p.y > 0.3) { x = -2.4 + Math.sin(t * 20 + i * 2) * 0.5; z = sd * 0.6; } if (extra.wave && i) { x = -2.7; z = 0.35 + Math.sin(t * 9) * 0.35; } if (extra.cheer) { x = -2.8 + Math.sin(t * 10 + i) * 0.25; z = sd * 0.35; }
        const k = Math.min(1, dt * 18); m.rotation.x = p.chopping ? x : lerp(m.rotation.x, x, k); m.rotation.z = lerp(m.rotation.z, z, k);
      });
      if (a.m.visible) this.blob(p.x, p.y + (extra.hop || 0), p.z, 1.25);
      a.blink += dt; const shut = a.blink % 3.4 < 0.12; u.eyes.scale.y = shut ? 0.1 : 1; u.eyes.position.y = shut ? 0.04 : 0;
      const dz = !!(p.ko || (p.heldBy)); u.eyes.visible = !dz; u.ko.visible = dz; u.stars.visible = dz; u.stars.rotation.y = t * 4; u.stars.position.y = p.heldBy ? 1 : 0.95;
      u.ring.visible = !extra.noRing && !(p.gone > 0); u.ring.position.set(p.x, 0.02, p.z);
      if (p.inv > 0 && a.m.visible) a.m.visible = Math.floor(t * 14) % 3 > 0;
    }
    lobby(slots, dt, cheer) {
      this.t += dt; this.world = null; this.map.userData.stage.visible = true;
      slots.forEach((s, i) => {
        const a = this.actors[i]; if (!a) return;
        a.hop = Math.max(0, (a.hop || 0) - dt); const k = a.hop / 0.45, up = Math.sin(k * Math.PI) * 0.5;
        this.pose(a, { x: this.lobbyX[i], y: 0, z: 17.4, vx: 0, vz: 0, fx: -(this.lobbyX[i] - 8) * 0.06, fz: 1, stun: 0, walk: 0, dashT: 0, inv: 0 }, dt, { noRing: true, wave: k > 0 && !cheer, cheer: cheer && cheer[i], hop: up + (cheer && cheer[i] ? Math.abs(Math.sin(this.t * 6 + i)) * 0.25 : 0) });
      });
      this.finish(dt);
    }
    hop(i) { if (this.actors[i]) { this.actors[i].hop = 0.45; this.actors[i].pop = 0.8; } }

    /* ---------- เกม ---------- */
    game(w, dt, keys) {
      this.t += dt; this.world = w; this.map.userData.stage.visible = false; this.camGame(w, dt);
      const g = this.g; g.clearRect(0, 0, this.w, this.h);
      w.players.forEach((p, i) => this.pose(this.actors[i], p, dt));
      const seen = new Set(), put = (it, x, y, z, ry = 0, s = 1) => {
        const key = CP.itemKey(it); let e = this.items.get(it.id);
        if (!e || e.key !== key) { const old = e; if (e) { this.scene.remove(e.m); CP.dropFood(e.m); } e = { key, m: CP.makeFood(key), x: old ? old.x : x, y: old ? old.y : y, z: old ? old.z : z, pop: 0 }; this.items.set(it.id, e); this.scene.add(e.m); }
        const k = Math.min(1, dt * 28); e.x = lerp(e.x, x, k); e.y = lerp(e.y, y, k); e.z = lerp(e.z, z, k); e.pop = Math.min(1, e.pop + dt * 5);
        e.m.position.set(e.x, e.y, e.z); e.m.rotation.y = ry; e.m.scale.setScalar(s * 1.12 * (1 + Math.sin(e.pop * Math.PI) * 0.25)); seen.add(it.id);
      };
      w.players.forEach((p, i) => { if (p.hold) put(p.hold, p.x + p.fx * 0.52, p.y + 0.55 + Math.abs(Math.sin(p.walk * 5.2)) * 0.05, p.z + p.fz * 0.52, this.actors[i].ry); });
      for (const l of w.loose) { this.blob(l.x, l.y, l.z, 0.62); put(l.item, l.x, l.y - 0.1, l.z, l.age * (l.hot ? 9 : 0)); }
      for (const s of w.st) {
        if (!s.item) continue; const it = s.item, wob = s.type === 'stove' && !it.burnt ? Math.sin(this.t * 30) * 0.008 : 0;
        put(it, s.x, TOPY[s.type] + wob, s.z);
        if (s.type === 'stove') {
          const hot = it.burnt ? 1 : it.cooked ? s.burnP : 0; // 0 = ไอน้ำขาว, 1 = ควันดำ
          if (!it.burnt) CP.setCook(this.items.get(it.id).m, it.ing, it.cooked ? 0 : it.cookP, it.cooked ? Math.max(0, (hot - 0.12) / 0.88) : 0);
          if (Math.random() < dt * (9 + hot * 9)) this.vapor(s.x, s.z, hot);
          if (it.ing !== 'rice' && !it.burnt && Math.random() < dt * 7) this.puff(s.x, 0.92, s.z, 1, '#ffd884', { v: 0.7, up: 1.5, g: 7, s: 0.022, life: 0.4 }); // น้ำมันกระเด็น
          if (!it.cooked) this.bar(s.x, 1.5, s.z, it.cookP, '#ffb52e');
          else if (!it.burnt && s.burnP > 0.35) this.warn(s.x, 1.7, s.z, s.burnP);
          else if (!it.burnt) this.tick(s.x, 1.6, s.z);
        } else if (it.kind === 'ing' && it.chopP > 0 && !it.chopped) this.bar(s.x, 1.5, s.z, it.chopP, '#5fc04a');
      }
      for (const [id, e] of this.items) if (!seen.has(id)) { this.scene.remove(e.m); CP.dropFood(e.m); this.items.delete(id); }
      let mi = 0; this.marks.forEach(m => m.visible = false);
      w.players.forEach((p, i) => {
        if (p.ctrl === 'bot' || p.gone > 0) return;
        if (p.ctrl === 'net') { this.tag(p, p.label); return; }
        const s = p.stun > 0 || p.heldBy ? null : w.target(p);
        const m = this.marks[mi++]; if (s) { m.visible = true; m.position.set(s.x, 0.74 + Math.sin(this.t * 6) * 0.02, s.z); m.material.color.set(CP.TEAMS[p.team].color); }
        this.tag(p, keys[p.ctrl] || '');
        if (keys.hints && !(p.stun > 0)) {
          const a = w.grab(p, false), b = w.actName(p), k = keys.hints[p.ctrl], [x, y] = this.project(p.x, 0, p.z); let yy = y + 26;
          if (a) { this.pill(x, yy, k[0], a, '#1f8a4c'); yy += 25; } if (b) this.pill(x, yy, k[1], b, '#c2541a');
        }
      });
      for (const f of [...this.floats]) {
        f.t += dt; if (f.t > 1.3) { this.floats.splice(this.floats.indexOf(f), 1); continue; }
        const [x, y] = this.project(f.x, f.y + f.t * 0.9, f.z); g.globalAlpha = Math.min(1, (1.3 - f.t) * 3); const k = Math.min(1, f.t * 9); this.text(x, y, f.text, f.color, f.size * (0.5 + k * 0.5)); g.globalAlpha = 1;
      }
      this.finish(dt);
    }
    adapt(dt) { // เครื่องช้า: ลดความละเอียดทีละขั้น
      this.ft = lerp(this.ft || 0.016, dt, 0.03); this.fn = (this.fn || 0) + 1;
      if (this.fn < 150 || this.ft < 0.027 || (this.q || 0) >= 3) return;
      this.q = (this.q || 0) + 1; this.fn = 0; this.ft = 0.016;
      if (this.q === 2) { CP.detail.value = 0; this.plain = true; this.relight(); this.sun.shadow.mapSize.set(1024, 1024); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } }
      this.resize();
    }
    finish(dt) {
      this.water.material.uniforms.t.value = this.t;
      const live = []; let n = 0;
      for (const p of this.parts) {
        p.t += dt; if (p.t > p.life) continue; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; live.push(p);
        const k = 1 - p.t / p.life; M.compose(V.set(p.x, p.y, p.z), Q, new T.Vector3().setScalar(p.s * Math.sqrt(k))); this.pm.setMatrixAt(n, M); this.pm.setColorAt(n++, C.set(p.c));
      }
      this.parts = live; this.pm.count = n; this.pm.instanceMatrix.needsUpdate = true; this.pm.instanceColor.needsUpdate = true;
      this.bm.count = this.bn; this.bn = 0; this.bm.instanceMatrix.needsUpdate = true;
      const g = this.sm.geometry.attributes; let k = 0; this.steam = this.steam.filter(p => (p.t += dt) < p.life);
      for (const p of this.steam) {
        const u = p.t / p.life; p.y += p.vy * dt * (1 - u * 0.5); p.x += (Math.sin(this.t * 1.7 + p.w) * 0.16 + 0.1) * dt;
        g.position.setXYZ(k, p.x, p.y, p.z); g.look.setXYZW(k, p.s * (0.45 + u * 1.7), p.a * Math.min(1, u * 6) * (1 - u), p.w + u * 0.8, p.w * 7); g.tone.setX(k++, p.tone);
      }
      this.sm.geometry.setDrawRange(0, k); for (const n in g) g[n].needsUpdate = true;
      this.r.render(this.scene, this.cam);
    }

    /* ---------- ป้าย 2D ---------- */
    text(x, y, s, color, size) { const g = this.g; g.font = `700 ${size}px Mitr, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * 0.28; g.strokeStyle = '#2b1a1e'; g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y); }
    rr(x, y, w, h, r, c) { const g = this.g; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fillStyle = c; g.fill(); }
    bar(x, y, z, v, c) { const [a, b] = this.project(x, y, z), w = 46; this.rr(a - w / 2 - 3, b - 7, w + 6, 14, 7, '#2b1a1e'); this.rr(a - w / 2, b - 4, w, 8, 4, '#6b565b'); if (v > 0.02) this.rr(a - w / 2, b - 4, Math.max(8, w * v), 8, 4, c); }
    tick(x, y, z) { const [a, b] = this.project(x, y, z), g = this.g; g.beginPath(); g.arc(a, b, 12, 0, 7); g.fillStyle = '#2f9e4f'; g.fill(); g.lineWidth = 3.5; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(a - 5, b); g.lineTo(a - 1, b + 4); g.lineTo(a + 6, b - 4); g.stroke(); }
    warn(x, y, z, v) { const [a, b] = this.project(x, y, z), g = this.g, k = 1 + Math.sin(this.t * (8 + v * 22)) * 0.14, r = 15 * k; g.beginPath(); g.moveTo(a, b - r); g.lineTo(a + r, b + r * 0.75); g.lineTo(a - r, b + r * 0.75); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = g.fillStyle = '#e8241a'; g.stroke(); g.fill(); this.g.fillStyle = '#fff'; g.font = `700 ${18 * k}px Mitr, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', a, b + 2); }
    tag(p, label) { if (!label) return; const [x, y] = this.project(p.x, p.y + 1.95, p.z), g = this.g; g.font = '600 14px Mitr, sans-serif'; const w = g.measureText(label).width + 16; this.rr(x - w / 2, y - 22, w, 22, 11, CP.TEAMS[p.team].color); g.beginPath(); g.moveTo(x - 6, y - 1); g.lineTo(x + 6, y - 1); g.lineTo(x, y + 7); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, x, y - 10); }
    pill(x, y, key, label, c) { const g = this.g; g.font = '600 13px Mitr, sans-serif'; const kw = Math.max(20, g.measureText(key).width + 12), w = kw + g.measureText(label).width + 16; this.rr(x - w / 2, y - 11, w, 22, 11, '#fffaf0'); this.rr(x - w / 2 + 2, y - 9, kw, 18, 9, c); g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(key, x - w / 2 + 2 + kw / 2, y + 1); g.textAlign = 'left'; g.fillStyle = '#2b1a1e'; g.fillText(label, x - w / 2 + kw + 7, y + 1); }
  }
  function film(r) { r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 0.8; } // โทนแบบฟิล์ม ส่วนสว่างไม่ไหม้
  function markGeo() { const b = new CP.Builder(); for (const [i, k] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { b.box('#fff', i * 0.4, 0, k * 0.52, 0.28, 0.07, 0.07, 0.03); b.box('#fff', i * 0.52, 0, k * 0.4, 0.07, 0.07, 0.28, 0.03); } return b.geo(); }
  CP.View = View;
}
