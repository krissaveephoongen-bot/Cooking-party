// วาดฉาก กล้อง อนิเมชัน อนุภาค และไอคอน
globalThis.CP = globalThis.CP || {};
{
  const T = THREE, V = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion(), C = new T.Color(), S = 0.84;
  const TOPY = { counter: 0.725, board: 0.795, stove: 0.83, plates: 1.02, deliver: 0.76 };
  const lerp = (a, b, k) => a + (b - a) * k;

  class View {
    constructor(canvas, overlay) {
      this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      this.r.shadowMap.enabled = true; this.r.shadowMap.type = CP.LITE ? T.PCFShadowMap : T.PCFSoftShadowMap; film(this.r);
      canvas.addEventListener('webglcontextrestored', () => this.relight());
      this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(36, 1, 0.5, 120);
      this.hemi = new T.HemisphereLight('#fff', '#fff', 0.6); this.sun = new T.DirectionalLight('#fff', 3.1);
      this.sun.position.set(2, 17, 13); this.sun.target.position.set(8, 0, 6); this.sun.castShadow = true;
      this.sun.shadow.mapSize.setScalar(CP.LITE ? 1024 : 2048); this.sun.shadow.normalBias = 0.04; this.sun.shadow.bias = -0.0004;
      Object.assign(this.sun.shadow.camera, { left: -15, right: 15, top: 14, bottom: -14, near: 1, far: 45 });
      this.scene.add(this.hemi, this.sun, this.sun.target);
      this.o = overlay; this.g = overlay.getContext('2d');
      this.items = new Map(); this.actors = []; this.floats = []; this.shake = 0; this.t = 0;
      this.parts = []; this.pm = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ roughness: 0.8 }), 260);
      this.pm.frustumCulled = false; this.pm.setColorAt(0, C.set('#fff')); this.scene.add(this.pm);
      this.marks = [0, 1, 2, 3].map(() => { const m = new T.Mesh(markGeo(), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.95, toneMapped: false })); m.visible = false; this.scene.add(m); return m; });
      this.fx = new CP.Soft(this.scene); this.mir = new CP.Mirror(); this.hot = new Map();
      this.eye = new T.Vector3(8, 20, 20); this.look = new T.Vector3(8, 0, 5);
      this.resize(); addEventListener('resize', () => this.resize());
    }
    resize() {
      const w = innerWidth || 1, h = innerHeight || 1, d = Math.min(devicePixelRatio || 1, CP.LITE ? 1.5 : 2);
      this.r.setPixelRatio((CP.LITE ? Math.min(d, 1.35) : d) * [1, 0.8, 0.66, 0.5][this.q || 0]); this.r.setSize(w, h, false); this.w = w; this.h = h;
      this.o.width = w * d; this.o.height = h * d; this.g.setTransform(d, 0, 0, d, 0, 0);
      this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.snap = true;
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
      if (this.map) { this.scene.remove(this.map); this.map.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.userData.free) { o.userData.free.dispose(); o.material.dispose(); } }); }
      const m = CP.MAPS[i], th = CP.THEME[m.id]; this.map = CP.makeMap(m); this.scene.add(this.map);
      this.water = this.map.children.find(c => c.userData.water);
      this.scene.background = new T.Color(th.sky); this.scene.fog = new T.Fog(th.sky, 34, 75);
      this.sun.color.set(th.sun); this.hemi.color.set(th.amb[0]); this.hemi.groundColor.set(th.amb[1]); CP.sss.value.set({ ice: '#7fc4ff', market: '#ffb070', island: '#ffb27a' }[m.id]); this.fx.list = []; this.mid = m.id; this.relight();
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
    clearWorld() { for (const m of this.items.values()) { this.scene.remove(m.m); CP.dropFood(m.m); } this.items.clear(); this.hot.clear(); this.fx.list = []; this.floats = []; this.marks.forEach(m => m.visible = false); this.g.clearRect(0, 0, this.w, this.h); }

    puff(x, y, z, n, color, o = {}) {
      for (let i = 0; i < n; i++) {
        if (this.parts.length >= 260) this.parts.shift();
        const a = Math.random() * 6.283, v = (o.v || 2) * (0.4 + Math.random() * 0.8);
        this.parts.push({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: (o.up || 2) * (0.5 + Math.random()), g: o.g === undefined ? 6 : o.g, s: (o.s || 0.1) * (0.6 + Math.random() * 0.8), t: 0, life: (o.life || 0.6) * (0.7 + Math.random() * 0.6), c: Array.isArray(color) ? color[i % color.length] : color });
      }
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
      a.blink += dt; const shut = a.blink % 3.4 < 0.12; u.eyes.scale.y = shut ? 0.1 : 1; u.eyes.position.y = shut ? 0.04 : 0;
      const dz = !!(p.ko || (p.heldBy)); u.eyes.visible = !dz; u.ko.visible = dz; u.stars.visible = dz; u.stars.rotation.y = t * 4; u.stars.position.y = p.heldBy ? 1 : 0.95;
      u.ring.visible = !extra.noRing && !(p.gone > 0); u.ring.position.set(p.x, 0.02, p.z);
      if (!(p.gone > 0)) { const up = Math.max(0, p.y); if (p.y > -0.2) this.fx.put(p.x, 0.03 + (extra.noRing ? 0.02 : 0), p.z, 0.62 / (1 + up * 0.5), '#1a0c1e', 0.6 / (1 + up * 1.5), 0, 'floor'); }
      const st = Math.floor(ph / Math.PI);
      if (mv > 0.6 && st !== a.step && !(p.gone > 0)) { a.step = st; const ice = this.mid === 'ice'; this.fx.add({ x: p.x - p.vx * 0.06, y: 0.08, z: p.z - p.vz * 0.06, vx: -p.vx * 0.15, vz: -p.vz * 0.15, vy: 0.35, s: 0.13, grow: 2.2, c: ice ? '#ffffff' : '#f3dfb8', a: ice ? 0.6 : 0.38, life: 0.45, shape: 'puff' }); if (ice) this.fx.burst(2, { x: p.x, y: 0.06, z: p.z, s: 0.05, c: '#ffffff', a: 1, add: 1, shape: 'star', life: 0.35, g: 4 }, 1, 1); }
      if (p.dashT > 0) this.fx.add({ x: p.x - p.fx * 0.3, y: p.y + 0.55 + Math.random() * 0.5 - 0.25, z: p.z - p.fz * 0.3, s: 0.13, str: 5, rot: Math.atan2(-p.fz * 0.83, p.fx), c: '#ffffff', a: 0.5, add: 0.6, life: 0.2 });
      if (p.inv > 0 && a.m.visible) a.m.visible = Math.floor(t * 14) % 3 > 0;
    }
    lobby(slots, dt, cheer) {
      this.t += dt; this.map.userData.stage.visible = true; CP.setFur(this.actors, 12);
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
      this.t += dt; this.map.userData.stage.visible = false; CP.setFur(this.actors, (CP.LITE ? [5, 5, 4, 3] : [8, 7, 5, 4])[this.q || 0]); this.camGame(w, dt);
      const g = this.g; g.clearRect(0, 0, this.w, this.h);
      w.players.forEach((p, i) => this.pose(this.actors[i], p, dt));
      const seen = new Set(), put = (it, x, y, z, ry = 0, s = 1) => {
        const key = CP.itemKey(it); let e = this.items.get(it.id);
        if (!e || e.key !== key) { const old = e; if (e) { this.scene.remove(e.m); CP.dropFood(e.m); } e = { key, m: CP.makeFood(key), x: old ? old.x : x, y: old ? old.y : y, z: old ? old.z : z, pop: 0 }; this.items.set(it.id, e); this.scene.add(e.m); }
        const k = Math.min(1, dt * 28); e.x = lerp(e.x, x, k); e.y = lerp(e.y, y, k); e.z = lerp(e.z, z, k); e.pop = Math.min(1, e.pop + dt * 5); e.sq = Math.max(0, (e.sq || 0) - dt * 7);
        e.m.position.set(e.x, e.y, e.z); e.m.rotation.y = ry; const z1 = s * 1.12 * (1 + Math.sin(e.pop * Math.PI) * 0.25), sq = Math.sin(e.sq * Math.PI) * 0.3; e.m.rotation.x = 0; e.m.scale.set(z1 * (1 + sq * 0.6), z1 * (1 - sq), z1 * (1 + sq * 0.6)); seen.add(it.id);
      };
      w.players.forEach((p, i) => { if (p.hold) put(p.hold, p.x + p.fx * 0.52, p.y + 0.55 + Math.abs(Math.sin(p.walk * 5.2)) * 0.05, p.z + p.fz * 0.52, this.actors[i].ry); if (p.hold && this.isHot(p.hold) && Math.random() < dt * 4) this.steam(p.x + p.fx * 0.52, p.y + 0.8, p.z + p.fz * 0.52, 0.32); });
      for (const l of w.loose) put(l.item, l.x, l.y - 0.1, l.z, l.age * (l.hot ? 9 : 0));
      for (const s of w.st) {
        if (!s.item) continue; const it = s.item, wob = s.type === 'stove' && !it.burnt ? Math.sin(this.t * 30) * 0.008 : 0;
        const fl = this.flip(s, it, dt); put(it, s.x, TOPY[s.type] + wob + Math.sin(fl * Math.PI) * 0.62, s.z);
        this.items.get(it.id).m.rotation.x = fl * Math.PI * 2; if (s.type !== 'stove' && this.isHot(it) && Math.random() < dt * 3) this.steam(s.x, 1, s.z);
        if (s.type === 'stove') {
          if (!it.burnt) CP.setCook(this.items.get(it.id).m, it.ing, it.cooked ? 0 : it.cookP, it.cooked ? Math.max(0, (s.burnP - 0.12) / 0.88) : 0);
          this.fry(s, it, dt);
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
    isHot(it) { return it.kind === 'plate' ? it.on.some(k => k === 'meat' || k === 'shrimp' || k === 'rice') : it.cooked && !it.burnt; }
    squash(x, z) { for (const e of this.items.values()) if (Math.hypot(e.x - x, e.z - z) < 0.3) e.sq = 1; }
    steam(x, y, z, a = 0.42) { this.fx.add({ x: x + (Math.random() - 0.5) * 0.25, y, z: z + (Math.random() - 0.5) * 0.2, vx: (Math.random() - 0.5) * 0.2, vy: 0.75, s: 0.13, grow: 2.6, c: '#ffffff', a, life: 1.1, shape: 'puff', vr: 0.6 }); }
    // จังหวะบนเตา: ลงกระทะฉ่า → พลิกกลางทาง → สุก → ใกล้ไหม้
    flip(s, it, dt) {
      if (s.type !== 'stove') return 0; let h = this.hot.get(s);
      if (!h || h.id !== it.id) {
        this.hot.set(s, h = { id: it.id, f: it.cookP > 0.5 ? 2 : 0 });
        if (!it.burnt) { for (let i = 0; i < 7; i++) this.steam(s.x, 0.9, s.z, 0.6); this.fx.burst(9, { x: s.x, y: 0.9, z: s.z, s: 0.06, c: ['#ffd76a', '#fff3c4'], a: 1, add: 1, g: 9, life: 0.4 }, 1.3, 2.4); }
      }
      if (h.f < 1 && (h.f > 0 || it.cookP > 0.5)) { h.f = Math.min(1, h.f + dt * 2.1); if (h.f >= 1) { this.squash(s.x, s.z); for (let i = 0; i < 4; i++) this.steam(s.x, 0.9, s.z, 0.55); this.fx.burst(6, { x: s.x, y: 0.9, z: s.z, s: 0.05, c: '#ffd76a', a: 1, add: 1, g: 9, life: 0.35 }, 1.2, 2); return 0; } return h.f; }
      return 0;
    }
    fry(s, it, dt) {
      const v = it.burnt ? 1 : it.cooked ? s.burnP : 0, fk = 0.85 + Math.sin(this.t * 23 + s.x) * 0.08 + Math.sin(this.t * 37 + s.z * 3) * 0.07;
      this.fx.put(s.x, 0.735, s.z, 0.85 * fk, v > 0.5 ? '#ff2a10' : '#ff7a1a', 1, 1, 'floor'); this.fx.put(s.x, 0.737, s.z, 0.72 * fk, v > 0.5 ? '#ff5a20' : '#ffb03a', 1, 1, 'floor'); // ไฟใต้กระทะเรืองรอบขอบ
      if (Math.random() < dt * (it.burnt ? 9 : 5 + v * 6)) {
        if (v < 0.4) this.steam(s.x, 1, s.z);
        else this.fx.add({ x: s.x + (Math.random() - 0.5) * 0.2, y: 1, z: s.z, vx: 0.15, vy: 1.1, s: 0.16, grow: 3, c: v > 0.99 ? '#1d181c' : '#5a5054', a: 0.35 + v * 0.35, life: 1.3, shape: 'puff', vr: 0.8 });
      }
      if (!it.cooked && Math.random() < dt * 6) this.fx.burst(1, { x: s.x, y: 0.9, z: s.z, s: 0.045, c: '#ffe08a', a: 1, add: 1, g: 9, life: 0.35 }, 0.9, 2);
    }
    sparkle(x, y, z, c, n = 7) { this.fx.add({ x, y, z, s: 0.35, grow: 3, c, a: 0.9, add: 0.8, shape: 'ring', life: 0.45 }); this.fx.burst(n, { x, y, z, s: 0.2, c: ['#ffffff', c], a: 1, add: 1, shape: 'star', life: 0.65, drag: 2 }, 1.8, 1.4); }
    impact(x, y, z, big) { this.fx.add({ x, y, z, s: big ? 0.9 : 0.55, grow: 1.7, c: '#fff6d0', a: 1, add: 0.9, shape: 'star', life: 0.16 }); this.fx.add({ x, y, z, s: 0.3, grow: big ? 4.4 : 3, c: '#ffffff', a: 0.5, add: 0.6, shape: 'ring', life: 0.28 }); }
    // บรรยากาศประจำสนาม: กลีบ/ใบไม้ปลิว หิมะ โคมไฟเรือง และลำแสง
    air(dt) {
      const id = this.mid, low = (this.q || 0) >= 2, f = this.fx, lob = this.map.userData.stage.visible, t = this.t;
      if (!low && Math.random() < dt * (id === 'ice' ? 16 : 1.6)) {
        const o = { x: -4 + Math.random() * 24, z: lob ? 6 + Math.random() * 16 : -3 + Math.random() * 16, y: 6, life: 6 };
        if (id === 'ice') f.add({ ...o, vx: 0.5, vy: -1.3 - Math.random() * 0.5, vz: 0.2, s: 0.05 + Math.random() * 0.05, c: '#ffffff', a: 0.95 });
        else f.add({ ...o, vx: 0.9, vy: -1.1, vz: 0.4, s: 0.09, vr: 2 + Math.random() * 2, shape: 'leaf', c: id === 'market' ? ['#ff9fc0', '#ffd0de'][Math.random() * 2 | 0] : ['#7cc95a', '#f2d05a'][Math.random() * 2 | 0], a: 0.95 });
      }
      if (id === 'market') for (let i = 0; i < 13; i++) f.put(-0.6 + i * 1.43, 3 - Math.sin(i / 12 * Math.PI) * 0.6, -1.2, 0.62, ['#ff5a3a', '#ffb52e', '#ff7fa0'][i % 3], 0.42 + Math.sin(t * 2 + i * 1.7) * 0.07);
      if (!low && lob) for (let i = 0; i < 4; i++) f.put(2.2 + i * 2.9, 5.2, 11, 5.5, this.sun.color, 0.10 + 0.05 * Math.sin(t * 0.5 + i * 2.3), 1, 'shaft', -1.02, 1 + (i % 2) * 0.25);
    }
    adapt(dt) { // เครื่องช้า: ลดความละเอียดทีละขั้น
      // ใช้ค่ากลางของ 40 เฟรม เฟรมสะดุดครั้งเดียวจึงไม่ทำให้ภาพถูกลดคุณภาพ
      const f = this.fts = this.fts || []; if (dt > 0) f.push(dt); if (f.length < 40) return;
      const mid = f.sort((a, b) => a - b)[20], q = this.q || 0; this.fts = [];
      if (this.trial) { // ลดจนสุดแล้วไม่เร็วขึ้นเลย = จอหรือโหมดประหยัดแบตจำกัดเฟรมเอง คืนคุณภาพเดิม
        if (mid > this.trial.ft * 0.93 && q >= 3) { this.quality(this.trial.q); this.lock = true; return; }
        if (mid <= this.trial.ft * 0.93) this.trial = null;
      }
      if (this.lock || mid < 0.0205 || q >= 3) return;
      this.trial = this.trial || { ft: mid, q }; this.quality(q + 1);
    }
    quality(q) {
      this.q = q; const plain = q >= 2;
      if (plain !== !!this.plain) { this.plain = plain; CP.detail.value = plain ? 0 : 1; this.relight(); this.sun.shadow.mapSize.setScalar(plain ? (CP.LITE ? 768 : 1024) : CP.LITE ? 1024 : 2048); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } }
      this.resize();
    }
    finish(dt) {
      this.air(dt); this.fx.flush(dt);
      const wu = this.water.material.uniforms; wu.t.value = this.t; wu.on.value = this.plain ? 0 : 1;
      if (!this.plain) { this.cam.updateMatrixWorld(); this.mir.update(this.r, this.scene, this.cam, this.map, this.water, this.w, this.h); wu.rt.value = this.mir.rt.texture; wu.tm.value = this.mir.mat; }
      const live = []; let n = 0;
      for (const p of this.parts) {
        p.t += dt; if (p.t > p.life) continue; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; live.push(p);
        const k = 1 - p.t / p.life; M.compose(V.set(p.x, p.y, p.z), Q, new T.Vector3().setScalar(p.s * Math.sqrt(k))); this.pm.setMatrixAt(n, M); this.pm.setColorAt(n++, C.set(p.c));
      }
      this.parts = live; this.pm.count = n; this.pm.instanceMatrix.needsUpdate = true; this.pm.instanceColor.needsUpdate = true;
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
