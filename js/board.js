// สตอรี่บอร์ด: เรนเดอร์แต่ละช่องจากฉากจริงของเกม (ครัวหรือร้าน) แล้วลงเส้นหมึกทับ เป็นหน้าการ์ตูน
globalThis.CP = globalThis.CP || {};
{
  const T = THREE, PI = Math.PI, still = matchMedia('(prefers-reduced-motion: reduce)');
  const rnd = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  function page() { // หน้าสูตรของยาย: กระดาษงอนิด ๆ มีภาพร่างกับลายมือ
    const c = document.createElement('canvas'); c.width = 256; c.height = 340; const g = c.getContext('2d'), r = rnd(11); g.fillStyle = '#fff3d6'; g.fillRect(0, 0, 256, 340); g.fillStyle = '#efd9ae'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(r() * 256, r() * 340, 2 + r() * 9, 0, 7); g.globalAlpha = 0.35; g.fill(); } g.globalAlpha = 1;
    g.strokeStyle = '#7a3f22'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.ellipse(128, 104, 74, 20, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(54, 106); g.quadraticCurveTo(64, 164, 128, 166); g.quadraticCurveTo(192, 164, 202, 106); g.stroke(); g.strokeStyle = '#d8432f'; for (const x of [100, 128, 156]) { g.beginPath(); g.moveTo(x, 70); g.quadraticCurveTo(x + 10, 54, x, 40); g.stroke(); }
    g.strokeStyle = '#8a6a4a'; g.lineWidth = 5; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(40, 204 + i * 25); for (let x = 40; x < [214, 196, 210, 150, 120][i]; x += 9) g.lineTo(x, 204 + i * 25 + (r() - 0.5) * 7); g.stroke(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const q = new T.PlaneGeometry(0.75, 1, 8, 8), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 3.4 + p.getY(i) * 2) * 0.07); q.computeVertexNormals(); return new T.Mesh(q, new T.MeshStandardMaterial({ map: t, side: T.DoubleSide, roughness: 0.8, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.28 }));
  }
  function key() { const b = new CP.Builder(); b.as('gloss').add(new T.TorusGeometry(0.24, 0.07, 14, 36), '#f2c14a', { p: [0, 0.42, 0] }).cyl('#f2c14a', 0, -0.1, 0, 0.06, 0.06, 0.62).box('#f2c14a', 0.13, -0.34, 0, 0.2, 0.09, 0.09, 0.02).box('#f2c14a', 0.11, -0.18, 0, 0.16, 0.08, 0.09, 0.02); return CP.solidMesh(b); }

  /* ---------- เส้นหมึก ---------- */
  const INK = {
    memory(g, w, h) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#ffd9a0'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; const q = g.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, w * 0.7); q.addColorStop(0, 'rgba(255,240,205,0)'); q.addColorStop(1, 'rgba(255,240,205,.92)'); g.fillStyle = q; g.fillRect(0, 0, w, h); },
    rain(g, w, h, r) { g.fillStyle = 'rgba(30,50,90,.3)'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(235,246,255,.75)'; g.lineWidth = Math.max(1.5, h / 260); for (let i = 0; i < 90; i++) { const x = r() * w * 1.2 - w * 0.1, y = r() * h, l = h * (0.05 + r() * 0.1); g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * 0.28, y + l); g.stroke(); } },
    storm(g, w, h, r) { INK.rain(g, w, h, r); const bolt = (x, y, n) => { g.beginPath(); g.moveTo(x, y); for (let i = 0; i < n; i++) { x += (r() - 0.62) * w * 0.07; y += h * 0.09; g.lineTo(x, y); } }; bolt(w * 0.86, 0, 6); g.lineJoin = 'round'; g.strokeStyle = 'rgba(150,190,255,.6)'; g.lineWidth = h / 28; g.stroke(); g.strokeStyle = '#fffef0'; g.lineWidth = h / 75; g.stroke(); },
    speed(g, w, h, r) { g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 46; i++) { const a = i / 46 * PI * 2 + r() * 0.1, R = Math.hypot(w, h) * 0.55, k = 0.72 + r() * 0.2, cx = w / 2, cy = h * 0.5, s = 0.012 + r() * 0.012; g.beginPath(); g.moveTo(cx + Math.cos(a) * w * 0.5 * k * 1.15, cy + Math.sin(a) * h * 0.5 * k * 1.3); g.lineTo(cx + Math.cos(a - s) * R * 1.3, cy + Math.sin(a - s) * R * 1.3); g.lineTo(cx + Math.cos(a + s) * R * 1.3, cy + Math.sin(a + s) * R * 1.3); g.fill(); } },
    dark(g, w, h) { const q = g.createRadialGradient(w * 0.5, h * 0.6, h * 0.15, w * 0.5, h * 0.6, w * 0.62); q.addColorStop(0, 'rgba(16,14,50,.05)'); q.addColorStop(1, 'rgba(12,10,40,.86)'); g.fillStyle = q; g.fillRect(0, 0, w, h); },
  };
  const SKY = { storm: ['#2b3350', 0.35, '#8fa6e0'], dusk: [null, 0.85, '#ffb27a'], dawn: ['#f7cfa8', 0.8, '#ffc79a'], night: ['#141432', 0.28, '#9fb0ff'] };

  /* ---------- เรนเดอร์หนึ่งช่องลงแคนวาสขนาด w×h (px ของหน้าเว็บ) ---------- */
  CP.drawPanel = (view, resto, p, canvas, w, h, who, story) => {
    const map = p.at === 'map', hide = [], tmp = [], keep = []; let scene, sun, hemi;
    if (map) { view.setMap(CP.MAPS[p.c]); scene = view.scene; sun = view.sun; hemi = view.hemi; view.map.userData.stage.visible = !!(p.cast || []).length; view.map.visible = true; view.pm.count = 0; for (const a of view.actors) if (a) hide.push(a.m, a.m.userData.ring); hide.push(...view.marks); if (view.water) view.water.material.uniforms.on.value = 0; }
    else { resto.ready(); CP.Real.mir.on.value = 0; scene = resto.scene; sun = resto.sun; hemi = resto.hemi; const built = {}; const full = p.set[0] === '*'; for (const k of CP.TASKS) if (full ? p.set === '**' || k.ch < CP.PART_ONE : p.set.includes(k.id)) built[k.id] = full ? story.built[k.id] || 0 : 0; const at = p.set[0] === '*' ? +(p.set === '**') : Math.max(0, ...CP.TASKS.filter(k => k.id in built).map(k => CP.shopOf(k.ch))); /* '*' = ร้านจบภาคแรก '**' = ต่อเติมครบทุกชิ้น */ resto.sync({ at, built, level: full ? 7 : 0, has: (c, r) => story.has(c, r) }); for (const k in resto.cast) if (k === 'me' || k === 'pal' || k === 'gran') hide.push(resto.cast[k].m); if (!full) { for (const k in resto.cast) hide.push(resto.cast[k].m); } if (resto.tray) hide.push(resto.tray); }
    hide.forEach(o => { keep.push(o.visible); o.visible = false; });
    const fx = view.fx, t0 = view.t, sc = view.scare, soft = map ? view.fx : resto.fx; view.fx = soft; view.scare = null; soft.list = [];
    // ตัวละครชั่วคราว ให้สปริงนิ่งก่อนถ่าย
    const L = (p.cast || []).map(([k, x, z, face, mood, o]) => { const q = who(k), m = CP.makeAnimal(q.animal, q.team, q.wear); m.traverse(e => { if (e.isMesh) e.castShadow = true; }); m.scale.setScalar(0.92); m.userData.ring = new T.Object3D(); m.userData.stars.visible = false; scene.add(m); tmp.push(m); return { a: { m, ry: face, lx: 0, lz: 0, pop: 1, blink: 1.2, step: 0, chop: 0 }, p: { x, y: 0, z, vx: 0, vz: 0, fx: Math.sin(face), fz: Math.cos(face), stun: 0, walk: 0, dashT: 0, inv: 0 }, o: { noRing: true, face: mood, ...o } }; });
    // ให้แต่ละตัวโพสต์ค้างในจังหวะที่ไม่กะพริบตา
    for (let i = 0; i < 40; i++) { if (i === 39) soft.flush(0); view.t = 1.3 + i * 0.033; for (const c of L) { c.a.blink = 1.2; view.pose(c.a, c.p, 0.033, c.o); } }
    if (!map && p.set[0] === '*') for (let i = 0; i < 25; i++) { if (i === 24) soft.list = []; resto.guests(0.033, true); }
    for (const [k, x, y, z, s = 1, ry = 0] of p.props || []) { const m = k === 'page' ? page() : k === 'key' ? key() : CP.makeFood(k); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.set(k === 'page' ? -0.12 : 0, ry, k === 'page' ? ry * 0.5 : 0); m.traverse(e => { if (e.isMesh) e.castShadow = true; }); scene.add(m); tmp.push(m); }
    soft.flush(0);
    const bg = scene.background, fog = scene.fog.color.clone(), si = sun.intensity, scol = sun.color.clone(), hi = hemi.intensity, env = scene.environment, S = SKY[p.sky]; const near = scene.fog.near, far = scene.fog.far; if (!map) { scene.fog.near = 45; scene.fog.far = 110; }
    if (S) { if (S[0]) { scene.background = new T.Color(S[0]); scene.fog.color.set(S[0]); } sun.intensity = si * S[1]; sun.color.set(S[2]); if (S[1] < 0.5) { hemi.intensity = hi * 0.8; scene.environment = null; } }
    const [eye, look, fov] = p.cam, tan = Math.tan(fov * PI / 360), cam = new T.PerspectiveCamera(Math.atan(tan * Math.max(1, 1.45 / (w / h))) * 360 / PI, w / h, 0.3, 140); cam.position.set(...eye); cam.lookAt(...look); cam.updateMatrixWorld();
    const r = view.r, pr = r.getPixelRatio(), W = Math.min(w, view.w), H = Math.min(h, view.h); r.setViewport(0, 0, W, H); r.setScissor(0, 0, W, H); r.setScissorTest(true); sun.shadow.needsUpdate = true; r.render(scene, cam);
    canvas.width = Math.round(W * pr); canvas.height = Math.round(H * pr); const g = canvas.getContext('2d'); g.drawImage(r.domElement, 0, r.domElement.height - canvas.height, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height); if (p.ink) INK[p.ink](g, canvas.width, canvas.height, rnd(77));
    // คืนทุกอย่างให้ฉากหลัก
    r.setScissorTest(false); sun.shadow.needsUpdate = true; r.setViewport(0, 0, view.w, view.h); r.setScissor(0, 0, view.w, view.h); scene.background = bg; scene.fog.color.copy(fog); scene.fog.near = near; scene.fog.far = far; sun.intensity = si; sun.color.copy(scol); hemi.intensity = hi; scene.environment = env;
    for (const m of tmp) { scene.remove(m); if (!m.userData.face) m.traverse(o => { if (o.isMesh && o.material.map && o.geometry.type === 'PlaneGeometry') { o.geometry.dispose(); o.material.map.dispose(); o.material.dispose(); } }); } hide.forEach((o, i) => { o.visible = keep[i]; }); soft.list = []; soft.flush(0); view.fx = fx; view.t = t0; view.scare = sc; if (map) view.map.userData.stage.visible = true;
  };

  /* ---------- หน้าการ์ตูน ---------- */
  CP.BoardUI = function ({ view, S, who, resto, story }) {
    const box = document.getElementById('qboard'), grid = document.getElementById('qgrid'), $ = id => document.getElementById(id); let run = null;
    async function open(pages, title, done) { const my = run = { pages, title, done, i: 0, shown: 0, ready: false }; box.hidden = false; await draw(my); $('qbnext').focus({ preventScroll: true }); }
    async function draw(my, fast = false) {
      const turn = my.turn = {}, still = () => run === my && my.turn === turn; my.fast = fast || matchMedia('(prefers-reduced-motion:reduce)').matches;
      const L = my.pages[my.i]; my.ready = false; my.shown = 0; $('qbtitle').textContent = my.title; $('qbpage').textContent = my.pages.length > 1 ? `${my.i + 1}/${my.pages.length}` : ''; grid.className = 'n' + L.length; grid.innerHTML = L.map((p, i) => `<figure class="wait p${i}"><canvas></canvas>${p.cap ? `<figcaption>${p.cap}</figcaption>` : ''}${p.say ? `<blockquote class="${i % 2 ? 'r' : ''}"><b>${who(p.say[0]).name}</b>${p.say[1].replace(/ ๆ/g, '\u00a0ๆ')}</blockquote>` : ''}</figure>`).join('');
      for (let i = 0; i < L.length; i++) { await new Promise(f => setTimeout(f, 16)); if (!still()) return; const f = grid.children[i], c = f.firstElementChild; CP.drawPanel(view, resto(), L[i], c, Math.max(40, f.clientWidth), Math.max(40, f.clientHeight), who, story); if (i && !my.fast) await new Promise(f => { my.skip = f; setTimeout(f, 1100); }); if (!still()) return; step(my); } // ช่องโผล่เองทีละช่อง แตะเพื่อเร่ง
      my.ready = true;
    }
    function step(my) { const f = grid.children[my.shown]; if (!f) return; f.classList.remove('wait'); my.shown++; S.play('page'); }
    function next() { const my = run; if (!my) return; if (!my.ready) { my.fast = true; if (my.skip) my.skip(); return; } if (my.i < my.pages.length - 1) { my.i++; draw(my); } else close(); }
    function close() { const my = run; run = null; box.hidden = true; grid.innerHTML = ''; if (my) my.done(); }
    box.addEventListener('click', e => { e.stopPropagation(); S.start(); if (e.target.closest('#qbskip')) close(); else next(); });
    let late = 0; addEventListener('resize', () => { clearTimeout(late); if (run) late = setTimeout(() => { if (run) draw(run, true); }, 250); });
    return { open, next, close, get on() { return !!run; } };
  };
}
