// หน้าตัวละครแบบ 2D: แผ่นโค้งบาง ๆ แนบผิวหัว วัสดุแยกตัวละตัว (Mat_CatFace, Mat_ShibaFace, ...) เปลี่ยนอารมณ์ด้วยการเปลี่ยนภาพ
// ใช้ภาพของตัวเอง: ใส่ที่ CP.FACE_PNG เช่น { cat: { Happy: 'art/faces/cat/Happy.png' } } (PNG พื้นใส จัตุรัส วางตำแหน่งตามภาพต้นแบบใน art/faces)
globalThis.CP = globalThis.CP || {};
{
  const INK = '#4a2a1e', PI = Math.PI, N = 380; // วาดบนผ้าใบ 380x380 จมูกอยู่ที่ (190, 215)
  const EY = 172, IDLE = 'Neutral';
  const PX = 396, px = x => 190 + x * PX, py = y => 190 - y * PX; // ภาพคือหัวมองตรง: กลางภาพ = กลางหัว, 396 พิกเซล = 1 หน่วย
  // eye = [ระยะตาจากกึ่งกลาง, สูง, ครึ่งกว้าง, ครึ่งสูง] ของลูกตา 3 มิติ, mouth = [สูง, ขนาด, ความยาวเส้นใต้จมูก] ไม่มี = ปากอยู่ในโมเดล
  const LOOKS = CP.FACE_AT = {
    cat: { eye: [0.165, 0.065, 0.053, 0.063], mouth: [-0.13, 0.56, 50], fang: true },
    shiba: { eye: [0.165, 0.085, 0.045, 0.054], mouth: [-0.13, 0.52, 30], fang: true },
    panda: { eye: [0.165, 0.07, 0.042, 0.05], mouth: [-0.115, 0.5, 40], ink: '#fff3e6' },
    rabbit: { eye: [0.2, 0.09, 0.046, 0.066], mouth: [-0.14, 0.52, 55], tooth: true },
    duck: { eye: [0.2, 0.04, 0.042, 0.066] },
    croc: { eye: [0.175, 0.275, 0.047, 0.068] },
    capy: { eye: [0.235, 0.09, 0.036, 0.056], mouth: [-0.17, 0.62, 75] },
    elephant: { eye: [0.2, 0.075, 0.043, 0.062] },
  };
  const kit = (c, o0) => {
    const L = 91, R = 289, ez = Math.max(0.56, o0.eye[3] * 10.5), E = o0.ink || INK;
    const line = (w = 7, col = E) => { c.lineWidth = w; c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
    const path = (d, fill, w = 7, col = INK) => { const p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (w) { c.lineWidth = w; c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.stroke(p); } return p; };
    const oval = (x, y, rx, ry, col, r = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, r, 0, PI * 2); if (col) { c.fillStyle = col; c.fill(); } };
    const side = (X, s, f) => { c.save(); c.translate(px(s * o0.eye[0]), py(o0.eye[1])); c.scale(ez, ez); c.translate(-X, -EY); f(X, s); c.restore(); }, both = f => { side(L, -1, f); side(R, 1, f); }; // s = -1 ซ้าย, 1 ขวา วาดรอบตาข้างนั้น
    const k = { c, L, R, line, path, oval, both,
      left(f) { side(L, -1, f); }, right(f) { side(R, 1, f); },
      deco(f) { c.save(); c.translate(190, 150); c.scale(0.72, 0.72); c.translate(-190, -150); f(); c.restore(); }, // ของประกอบรอบหน้าผาก
      // ลูกปัดตาแบบแบน ใช้เฉพาะภาพส่งออก ในเกมเป็นลูกตา 3 มิติ
      bead(open = [1, 1, 1]) { for (const [s, k] of [[-1, open[0]], [1, open[1]]]) if (k) { const [x, y, w, h] = o0.eye, X = px(s * x), Y = py(y), W = w * PX * open[2], H = h * PX * open[2] * k, g = c.createLinearGradient(0, Y - H, 0, Y + H); g.addColorStop(0.5, '#0c0706'); g.addColorStop(1, '#5b2d14'); oval(X, Y, W, H, g); oval(X - W * 0.12, Y - H * 0.5, W * 0.2, W * 0.22, '#ffffff'); } },
      star(x, y, r, col = '#ffd95a', w = 4) { let d = ''; for (let i = 0; i < 4; i++) { const a = i * PI / 2 - PI / 2, b = a + PI / 4, e = a + PI / 2; d += `${i ? '' : `M${x + Math.cos(a) * r} ${y + Math.sin(a) * r * 1.25}`}Q${x + Math.cos(b) * r * 0.2} ${y + Math.sin(b) * r * 0.2} ${x + Math.cos(e) * r} ${y + Math.sin(e) * r * 1.25}`; } path(d + 'Z', col, w, '#a86d1e'); },
      shut(x, up, y = EY + 8) { const b = up ? -26 : 26; path(`M${x - 44} ${y}Q${x} ${y + b} ${x + 44} ${y}`, 0, 11, E); }, // ตาหลับโค้ง
      squeeze(x, s, y = EY + 4) { path(`M${x + s * 42} ${y - 24}L${x - s * 34} ${y}L${x + s * 42} ${y + 22}`, 0, 11, E); }, // ตาหยีแบบ > <
      lid(x, s, a, b) { path(`M${x - 48} ${EY + a}L${x + 48} ${EY + b}`, 0, 12, E); }, // ขอบเปลือกตา
      brow(x, s, tilt = 0, y = 88) { const a = s * tilt; path(`M${x - 24} ${y + 8 - a}Q${x} ${y - 14} ${x + 24} ${y + 8 + a}`, 0, 8); },
      blush() { for (const x of [px(-0.3), px(0.3)]) { const Y = py(Math.min(-0.03, o0.eye[1] - 0.11)), g = c.createRadialGradient(x, Y, 2, x, Y, 46); g.addColorStop(0, 'rgba(240,96,90,.34)'); g.addColorStop(1, 'rgba(240,96,90,0)'); c.fillStyle = g; c.fillRect(x - 48, Y - 48, 96, 96); } },
      stem() { path(`M190 ${246 - (o0.mouth ? o0.mouth[2] : 11)}V246`, 0, 7); },
      w() { path('M116 252Q154 280 190 246Q226 280 264 252', 0, 7); },
      open(h = 78, fang) { // ยิ้มอ้าปาก
        const p = path(`M136 252Q190 268 244 252Q240 ${252 + h} 190 ${254 + h}Q140 ${252 + h} 136 252Z`, '#8a2430', 0); c.save(); c.clip(p); oval(190, 262 + h, 42, 34, '#ff8585'); c.restore(); if (fang && o0.fang) k.fang(150, 256, 230, 256); path(`M136 252Q190 268 244 252Q240 ${252 + h} 190 ${254 + h}Q140 ${252 + h} 136 252Z`, 0, 8); path('M116 242Q122 264 146 258Q180 262 190 243Q200 262 234 258Q258 264 264 242', 0, 8);
      },
      fang(...a) { for (let i = 0; i < a.length; i += 2) path(`M${a[i] - 10} ${a[i + 1]}L${a[i]} ${a[i + 1] + 22}L${a[i] + 10} ${a[i + 1]}Z`, '#ffffff', 3); },
      wail(fang, h = 70, w = 72) { // อ้าปากร้อง
        const d = `M${190 - w} ${250 + h}Q${190 - w - 6} 262 ${190 - w * 0.5} 258Q190 246 ${190 + w * 0.5} 258Q${196 + w} 262 ${190 + w} ${250 + h}Q190 ${236 + h} ${190 - w} ${250 + h}Z`, p = path(d, '#8a2430', 0); c.save(); c.clip(p); oval(190, 256 + h, w * 0.7, 28, '#ff8585'); c.restore(); if (fang && o0.fang) k.fang(190 - w * 0.55, 262, 190 + w * 0.55, 262); path(d, 0, 8);
      },
      frown() { k.stem(); path('M142 278Q164 246 190 246Q216 246 238 278', 0, 8); },
      drop(x, y, s = 1, r = 0) { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); path('M0 -20Q15 2 12 12A12 12 0 0 1 -12 12Q-15 2 0 -20Z', '#a9e2fa', 4, '#4f9cc4'); oval(-4, 9, 3, 5, '#ffffff'); c.restore(); },
      heart(x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); path('M0 40C-62 -2 -44 -46 -18 -40Q-4 -38 0 -22Q4 -38 18 -40C44 -46 62 -2 0 40Z', '#ff4f74', 6); oval(-20, -20, 9, 7, '#ffc2cf', -0.6); c.restore(); },
      swirl(x) { c.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * PI * 5.2, r = 3 + i / 90 * 46; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, EY + Math.sin(a) * r); } line(8); },
    }; return k;
  };
  // อารมณ์ละสองส่วน: ช่วงตา (ตา คิ้ว แก้ม ของประกอบ) กับช่วงปาก แต่ละตัววางคนละตำแหน่งได้
  const line = k => { k.stem(); k.w(); };
  const FACES = CP.FACES = {
    Neutral: [() => {}, line],
    Blink: [k => k.both(x => k.shut(x)), line],
    Focus: [k => k.both((x, s) => k.brow(x, s, -9, 104)), line],
    Laugh: [k => { k.blush(); k.both((x, s) => { k.shut(x, true); k.brow(x, s, 0, 96); }); }, k => k.open()],
    Happy: [k => { k.blush(); k.both((x, s) => k.brow(x, s, 0, 84)); }, k => k.open(62)],
    Angry: [k => { k.both((x, s) => k.brow(x, s, -14, 100)); k.deco(() => { for (const [x, y, r] of [[-12, -12, 0], [12, -12, PI / 2], [12, 12, PI], [-12, 12, PI * 1.5]]) { k.c.save(); k.c.translate(307 + x, 67 + y); k.c.rotate(r); k.path('M-20 2Q2 2 2 -20', 0, 8, '#d3263a'); k.c.restore(); } }); }, k => k.wail(true, 62)],
    Sad: [k => k.both((x, s) => { k.brow(x, s, 10, 88); k.drop(x + s * 34, 236, 1.25); }), k => k.frown()],
    Excited: [k => { k.blush(); k.both((x, s) => { k.star(x, EY, 62); k.brow(x, s, 0, 76); }); }, k => k.open(80)],
    Shocked: [k => { k.both((x, s) => k.brow(x, s, 0, 66)); k.deco(() => k.drop(330, 110, 1.2)); }, k => k.wail(false, 82, 50)],
    Sleepy: [k => { k.both((x, s) => { k.lid(x, s, -14, -14); k.brow(x, s, 0, 104); }); k.deco(() => { k.path('M306 42H336L308 76H338', 0, 7); k.path('M276 82H296L278 104H298', 0, 6); }); }, k => { k.stem(); k.wail(false, 32, 42); k.drop(236, 294, 1.1); }],
    Confused: [k => { k.left((x, s) => k.brow(x, s, 8, 100)); k.right((x, s) => k.brow(x, s, 0, 66)); k.deco(() => { k.path('M310 34Q308 8 328 10Q348 16 334 38Q322 48 322 62', 0, 8); k.oval(322, 80, 6, 6, INK); }); }, k => { k.stem(); k.path('M172 282Q186 246 230 268', 0, 8); }],
    Cheeky: [k => { k.blush(); k.right((x, s) => { k.shut(x, true, EY + 6); k.brow(x, s, -8, 96); }); }, k => { line(k); k.path('M206 262Q200 304 228 306Q252 302 246 266Q226 274 206 262Z', '#ff8585', 7); k.path('M227 276V290', 0, 4, '#c94d5c'); }],
    Scared: [k => { k.both((x, s) => { k.brow(x, s, 11, 72); k.path(`M${x + s * 70} ${EY - 18}Q${x + s * 78} ${EY} ${x + s * 70} ${EY + 18}`, 0, 5, '#5b6da0'); }); k.deco(() => { for (let i = 0; i < 4; i++) k.path(`M${286 + i * 15} 44V${84 + i * 8}`, 0, 5, '#5b6da0'); }); }, k => { k.path('M120 262Q156 250 190 256Q224 250 260 262Q272 306 254 308Q190 298 126 308Q108 306 120 262Z', '#ffffff', 8); k.path('M118 284L150 278L172 288L190 280L208 288L230 278L262 284', 0, 5); }],
    Proud: [k => { k.blush(); k.both((x, s) => { k.shut(x); k.brow(x, s, 0, 96); }); k.deco(() => k.star(326, 86, 26)); }, line],
    Crying: [k => k.both((x, s) => { const a = x + s * 8; k.path(`M${a - 22} ${EY + 14}Q${a - 18} 260 ${a - 24} 330Q${a} 352 ${a + 22} 330Q${a + 28} 250 ${a + 20} ${EY + 14}Z`, '#a9e2fa', 5, '#4f9cc4'); k.path(`M${a - 4} ${EY + 40}V310`, 0, 7, '#ffffff'); k.squeeze(x, s); k.brow(x, s, 12, 96); }), k => k.wail(true, 72, 66)],
    Disgusted: [k => { const g = k.c.createRadialGradient(190, 160, 8, 190, 160, 130); g.addColorStop(0, 'rgba(120,200,90,.45)'); g.addColorStop(1, 'rgba(120,200,90,0)'); k.c.fillStyle = g; k.c.fillRect(50, 30, 280, 260); k.both((x, s) => { k.squeeze(x, s); k.path(`M${x + s * 40} ${EY - 52}L${x - s * 26} ${EY - 30}`, 0, 8); }); }, k => { k.stem(); k.wail(false, 38, 62); k.path('M160 276Q150 338 188 340Q222 336 214 276Z', '#ff8585', 7); k.path('M188 288V312', 0, 4, '#c94d5c'); }],
    Panicked: [k => { k.both((x, s) => { k.oval(x, EY, 54, 54, 'rgba(255,250,240,.92)'); k.swirl(x); k.brow(x, s, 10, 74); }); k.deco(() => { k.drop(46, 104, 1.2, -0.4); k.drop(334, 92, 1.2, 0.4); }); }, k => k.wail(false, 66, 74)],
    Loved: [k => { k.blush(); k.both((x, s) => { k.heart(x, EY + 2, 1.35); k.brow(x, s, 0, 80); }); }, line],
    Tired: [k => k.both((x, s) => { k.oval(x, EY + 34, 50, 34, 'rgba(120,90,130,.4)'); k.lid(x, s, -20 - s * 4, -20 + s * 4); k.brow(x, s, 9, 100); }), k => { k.stem(); k.wail(false, 34, 50); k.path('M202 280Q206 322 232 318Q250 308 236 276Z', '#ff8585', 7); }],
    EvilLaugh: [k => k.both((x, s) => k.brow(x, s, -15, 104)), k => { const d = 'M96 246Q190 276 284 246Q268 332 190 336Q112 332 96 246Z', p = k.path(d, '#8a2430', 0); k.c.save(); k.c.clip(p); k.oval(190, 336, 56, 32, '#ff8585'); k.c.restore(); k.fang(140, 258, 240, 258); k.path(d, 0, 8); }],
  };
  // ความเปิดของลูกตา [ซ้าย, ขวา, ขยาย] ไม่มีในรายการ = ตาปกติ  0 = ซ่อน ให้ภาพวาดแทน
  CP.EYE_OPEN = { Blink: 0, Laugh: 0, Excited: 0, Proud: 0, Crying: 0, Disgusted: 0, Panicked: 0, Loved: 0, Focus: [0.78, 0.78, 1], Angry: [0.8, 0.8, 1.05], Shocked: [1.15, 1.15, 1.22], Scared: [1.1, 1.1, 1.15], Sleepy: [0.42, 0.42, 1], Tired: [0.55, 0.55, 1], Cheeky: [0.95, 0, 1], EvilLaugh: [0.68, 0.68, 1.1], Confused: [0.85, 1.15, 1] };
  // eyes = วาดลูกตาแบนด้วย (ภาพส่งออก)
  CP.drawFace = (who, name, size = 512, eyes = true) => {
    const v = document.createElement('canvas'), c = v.getContext('2d'), o = LOOKS[who]; v.width = v.height = size; c.scale(size / N, size / N); const k = kit(c, o), [up, mouth] = FACES[name], open = name in CP.EYE_OPEN ? CP.EYE_OPEN[name] : [1, 1, 1];
    if (eyes && open) k.bead(open); up(k); if (o.mouth) { c.save(); c.translate(190, py(o.mouth[0])); c.scale(o.mouth[1], o.mouth[1]); c.translate(-190, -246); mouth(k); c.restore(); } return v;
  };
  CP.FACE_PNG = CP.FACE_PNG || {};
  const T = THREE, tex = {};
  const prep = t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  CP.faceTex = (who, name) => {
    const key = who + name; if (tex[key]) return tex[key]; const t = tex[key] = prep(new T.CanvasTexture(CP.drawFace(who, name, 512, false))), url = (CP.FACE_PNG[who] || {})[name];
    if (url) { const i = new Image(); i.onload = () => { t.dispose(); t.image = i; t.needsUpdate = true; }; i.src = url; } // โหลดไม่ได้ก็ใช้ภาพที่วาดไว้
    return t;
  };
  // แผ่นหน้า: ฉายภาพตรง ๆ จากด้านหน้าลงบนผิวหัว ยกให้พ้นโคนขนพอดี ตรงที่ผิวหันข้างหรือขาดช่วงตัดทิ้ง
  const geos = {};
  CP.faceGeo = who => {
    if (geos[who]) return geos[who]; const n = 72, P = [], U = [], I = [], Z = [], ok = (...q) => Math.min(...q.map(i => Z[i])) > 0.02 && Math.max(...q.map(i => Z[i])) - Math.min(...q.map(i => Z[i])) < 0.09;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / n, x = (u * N - 190) / PX, y = (v * N - 190) / PX, z = CP.headZ(who, x, y); Z.push(z); P.push(x, y, z + 0.004 + CP.furAt(who, x, y, z) * 0.62); U.push(u, v); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * (n + 1) + i; if (ok(k, k + 1, k + n + 1, k + n + 2)) I.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1); }
    const g = geos[who] = new T.BufferGeometry(); g.setIndex(I); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g;
  };
  // จุดกลางตาบนผิวหน้า (s = -1 ซ้าย, 1 ขวา, 0 ตรงกลาง) ใช้วางแว่น
  CP.eyeSpot = (who, s, lift = 0.05) => {
    const [x, y] = LOOKS[who].eye, X = s * x, z = CP.headZ(who, X, y), e = 0.03, gx = (CP.headZ(who, X + e, y) - CP.headZ(who, X - e, y)) / e / 2, gy = (CP.headZ(who, X, y + e) - CP.headZ(who, X, y - e)) / e / 2, q = new T.Euler().setFromQuaternion(new T.Quaternion().setFromEuler(new T.Euler(Math.atan(gy) * 0.6, -Math.atan(gx) * 0.8, 0, 'YXZ')));
    return { p: [X * (1 + lift * 0.4), y, z + lift], r: [q.x, q.y, q.z] };
  };
  CP.makeFace = who => {
    const Who = who[0].toUpperCase() + who.slice(1), m = new T.Mesh(CP.faceGeo(who), new T.MeshLambertMaterial({ name: `Mat_${Who}Face`, map: CP.faceTex(who, IDLE), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.name = Who + 'Face'; m.receiveShadow = true; m.renderOrder = 2; m.dispose = () => m.material.dispose();
    m.userData.set = name => { if (m.userData.now !== name) { m.userData.now = name; m.material.map = CP.faceTex(who, name); } }; return m;
  };
  // เลือกอารมณ์จากสิ่งที่เกิดขึ้น (แรงสุดก่อน) a.mood = อารมณ์ชั่วคราวจากเหตุการณ์ { n, t }
  CP.mood = (p, a, o) => {
    if (p.ko || p.heldBy || p.woozy > 0) return 'Panicked'; if (p.gone > 0 || p.y > 0.3) return 'Shocked'; if (p.stun > 0) return 'Disgusted';
    if (o.tilt) return o.tilt.k > 0 ? 'Shocked' : 'Scared'; if (a.mood && a.mood.t > 0) return a.mood.n;
    if (p.carry) return 'EvilLaugh'; if (p.dashT > 0) return 'Angry'; if (p.chopping || p.stirring) return 'Focus'; if (p.dizzy > 0.45) return 'Tired'; if (a.still > 7) return 'Sleepy';
    return o.shut ? 'Blink' : o.base || IDLE;
  };
}
