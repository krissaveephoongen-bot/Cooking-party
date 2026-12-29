// หน้าตัวละครแบบ 2D: แผ่นโค้งบาง ๆ แนบผิวหัว วัสดุแยกตัวละตัว (Mat_CatFace, Mat_ShibaFace, ...) เปลี่ยนอารมณ์ด้วยการเปลี่ยนภาพ
// ใช้ภาพของตัวเอง: ใส่ที่ CP.FACE_PNG เช่น { cat: { Happy: 'art/faces/cat/Happy.png' } } (PNG พื้นใส จัตุรัส วางตำแหน่งตามภาพต้นแบบใน art/faces)
globalThis.CP = globalThis.CP || {};
{
  const INK = '#2b1a18', PI = Math.PI, N = 380; // วาดบนผ้าใบ 380x380 จมูกอยู่ที่ (190, 215)
  const EY = 172, IDLE = 'Neutral';
  // เลย์เอาต์ต่อตัว: gap = ระยะตาจากกึ่งกลาง, eye/mouth = [เลื่อนลง, ขยายกว้าง, ขยายสูง], ink = สีเส้นตา, skin = ทรงผิวเพิ่มจากหัว [x, y, z, rx, ry, rz]
  // lat = มุมก้มเงยที่ตรงกับจมูกในภาพ
  const LOOKS = {
    cat: { fang: true },
    shiba: { under: k => k.both((x, s) => k.oval(x - s * 8, 84, 26, 17, '#fff3e0', s * 0.25)), skin: [[0, -0.13, 0.4, 0.2, 0.15, 0.17]], eye: [-14, 1, 1], mouth: [2, 0.72, 0.62], fang: true },
    panda: { ink: '#fff3e6', blush: 40, under: k => k.both((x, s) => k.oval(x + s * 5, EY + 6, 62, 78, '#2d2b33', s * 0.42)), eye: [2, 0.94, 0.94], mouth: [0, 0.86, 0.9] },
    rabbit: { iris: '#8c2f45', glow: '#d9708a', tooth: true, mouth: [0, 0.9, 0.9] },
    duck: { mouth: null, eye: [-22, 1, 1], gap: 104, iris: '#1f2c3a', glow: '#4b7a96' },
    croc: { skin: [[0, -0.1, 0.48, 0.27, 0.16, 0.33], [-0.2, 0.36, 0.16, 0.14, 0.14, 0.13], [0.2, 0.36, 0.16, 0.14, 0.14, 0.13]], lat: 0.44, gap: 118, eye: [-62, 1.3, 0.8], mouth: [84, 0.9, 0.62], iris: '#c9a11f', glow: '#ffe27a', fang: true, brow: -4 },
    capy: { skin: [[0, -0.09, 0.4, 0.27, 0.23, 0.26]], eye: [-52, 0.92, 0.86], gap: 130, mouth: [6, 0.72, 0.62], iris: '#2a1710', glow: '#5b3822' },
    elephant: { mouth: null, eye: [-14, 0.95, 0.95], gap: 112, iris: '#27324a', glow: '#5b78a6' },
  };
  const kit = (c, o0) => {
    const L = 190 - (o0.gap || 99), R = 190 + (o0.gap || 99), E = o0.ink || INK;
    const line = (w = 7, col = E) => { c.lineWidth = w; c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
    const path = (d, fill, w = 7, col = INK) => { const p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (w) { c.lineWidth = w; c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.stroke(p); } return p; };
    const oval = (x, y, rx, ry, col, r = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, r, 0, PI * 2); if (col) { c.fillStyle = col; c.fill(); } };
    const both = f => { f(L, -1); f(R, 1); }; // s = -1 ซ้าย, 1 ขวา
    const k = { c, L, R, line, path, oval, both,
      // ตากลมโต: ขาว ม่านตาน้ำตาล รูม่านตา ประกาย
      eye(x, y = EY, r = 46, o = {}) {
        c.save(); oval(x, y, r, r * 1.04, '#ffffff'); c.clip(); const dx = o.dx ?? (x < 190 ? 7 : -7), dy = o.dy || 0;
        if (o.dot) oval(x + dx, y + dy, 10, 14, INK);
        else { oval(x + dx, y + dy, r * 0.84, r * 0.95, o.iris || o0.iris || '#3a211a'); oval(x + dx, y + dy + r * 0.42, r * 0.58, r * 0.42, o.glow || o0.glow || '#7a4a33'); oval(x + dx, y + dy - 2, r * (o.slit ? 0.17 : 0.5), r * (o.slit ? 0.62 : 0.58), o.slit ? INK : '#170d0d'); }
        if (o.lid) { c.beginPath(); c.moveTo(x - r * 1.3, y - r * 1.4); c.lineTo(x + r * 1.3, y - r * 1.4); c.lineTo(x + r * 1.3, y + o.lid[1]); c.lineTo(x - r * 1.3, y + o.lid[0]); c.globalCompositeOperation = 'destination-out'; c.fill(); }
        c.restore();
        if (o.lid) { // วาดเฉพาะขอบตาส่วนที่อยู่ใต้เปลือกตา
          const X = r * 1.16, at = q => y + o.lid[0] + (o.lid[1] - o.lid[0]) * (q / (r * 1.3) + 1) / 2; c.save(); c.beginPath(); c.moveTo(x - r * 1.5, y + r * 1.5); c.lineTo(x - r * 1.5, at(-r * 1.5)); c.lineTo(x + r * 1.5, at(r * 1.5)); c.lineTo(x + r * 1.5, y + r * 1.5); c.clip(); oval(x, y, r, r * 1.04); line(6); c.restore();
          c.beginPath(); c.moveTo(x - X, at(-X)); c.lineTo(x + X, at(X)); line(10);
        } else { oval(x, y, r, r * 1.04); line(6); }
        if (!o.dot && !o.star && !o.dull) { const up = o.lid ? 6 : -r * 0.4; oval(x + dx + r * 0.3, y + dy + up, r * 0.22, r * 0.24, '#ffffff'); if (!o.lid) oval(x + dx - r * 0.3, y + dy + r * 0.36, r * 0.11, r * 0.11, '#ffffff'); }
        if (o.star) k.star(x + dx, y, r * 0.66, '#ffd95a', 0);
      },
      star(x, y, r, col = '#ffd95a', w = 4) { let d = ''; for (let i = 0; i < 4; i++) { const a = i * PI / 2 - PI / 2, b = a + PI / 4, e = a + PI / 2; d += `${i ? '' : `M${x + Math.cos(a) * r} ${y + Math.sin(a) * r * 1.25}`}Q${x + Math.cos(b) * r * 0.2} ${y + Math.sin(b) * r * 0.2} ${x + Math.cos(e) * r} ${y + Math.sin(e) * r * 1.25}`; } path(d + 'Z', col, w, '#a86d1e'); },
      shut(x, up, y = EY + 8) { const b = up ? -26 : 26; path(`M${x - 44} ${y}Q${x} ${y + b} ${x + 44} ${y}`, 0, 11, E); }, // ตาหลับโค้ง
      squeeze(x, s, y = EY + 4) { path(`M${x + s * 42} ${y - 24}L${x - s * 34} ${y}L${x + s * 42} ${y + 22}`, 0, 11, E); }, // ตาหยีแบบ > <
      brow(x, s, tilt = 0, y = 88) { y += o0.brow || 0; const a = s * tilt; path(`M${x - 24} ${y + 8 - a}Q${x} ${y - 14} ${x + 24} ${y + 8 + a}`, 0, 8); },
      blush() { for (const x of [L - 43, R + 43]) { const Y = 228 + (o0.blush || 0), g = c.createRadialGradient(x, Y, 2, x, Y, 46); g.addColorStop(0, 'rgba(255,96,96,.62)'); g.addColorStop(1, 'rgba(255,110,96,0)'); c.fillStyle = g; c.fillRect(x - 48, Y - 48, 96, 96); } },
      stem() { path('M190 232V243', 0, 6); },
      w() { path('M120 243Q124 270 155 270Q184 268 190 243Q196 268 225 270Q256 270 260 243', 0, 8); if (o0.tooth) path('M176 266H204V288Q190 294 176 288Z', '#ffffff', 5); },
      open(h = 78, fang) { // ยิ้มอ้าปาก
        const p = path(`M136 252Q190 268 244 252Q240 ${252 + h} 190 ${254 + h}Q140 ${252 + h} 136 252Z`, '#8a2430', 0); c.save(); c.clip(p); oval(190, 262 + h, 42, 34, '#ff8585'); c.restore(); if (o0.tooth) path('M174 258H206V282H174Z', '#ffffff', 4); if (fang && o0.fang) k.fang(150, 256, 230, 256); path(`M136 252Q190 268 244 252Q240 ${252 + h} 190 ${254 + h}Q140 ${252 + h} 136 252Z`, 0, 8); path('M116 242Q122 264 146 258Q180 262 190 243Q200 262 234 258Q258 264 264 242', 0, 8);
      },
      fang(...a) { for (let i = 0; i < a.length; i += 2) path(`M${a[i] - 10} ${a[i + 1]}L${a[i]} ${a[i + 1] + 22}L${a[i] + 10} ${a[i + 1]}Z`, '#ffffff', 3); },
      wail(fang, h = 70, w = 72) { // อ้าปากร้อง
        const d = `M${190 - w} ${250 + h}Q${190 - w - 6} 262 ${190 - w * 0.5} 258Q190 246 ${190 + w * 0.5} 258Q${196 + w} 262 ${190 + w} ${250 + h}Q190 ${236 + h} ${190 - w} ${250 + h}Z`, p = path(d, '#8a2430', 0); c.save(); c.clip(p); oval(190, 256 + h, w * 0.7, 28, '#ff8585'); c.restore(); if (o0.tooth) path('M174 252H206V278H174Z', '#ffffff', 4); if (fang && o0.fang) k.fang(190 - w * 0.55, 262, 190 + w * 0.55, 262); path(d, 0, 8);
      },
      frown() { k.stem(); path('M142 278Q164 246 190 246Q216 246 238 278', 0, 8); },
      drop(x, y, s = 1, r = 0) { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); path('M0 -20Q15 2 12 12A12 12 0 0 1 -12 12Q-15 2 0 -20Z', '#a9e2fa', 4, '#4f9cc4'); oval(-4, 9, 3, 5, '#ffffff'); c.restore(); },
      heart(x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); path('M0 40C-62 -2 -44 -46 -18 -40Q-4 -38 0 -22Q4 -38 18 -40C44 -46 62 -2 0 40Z', '#ff4f74', 6); oval(-20, -20, 9, 7, '#ffc2cf', -0.6); c.restore(); },
      swirl(x) { c.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * PI * 5.2, r = 3 + i / 90 * 46; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, EY + Math.sin(a) * r); } line(8); },
    }; return k;
  };
  // อารมณ์ละสองส่วน: ช่วงตา (ตา คิ้ว แก้ม ของประกอบ) กับช่วงปาก แต่ละตัววางคนละตำแหน่งได้
  const FACES = CP.FACES = {
    Neutral: [k => { k.blush(); k.both(x => k.eye(x)); }, k => { k.stem(); k.w(); }],
    Blink: [k => { k.blush(); k.both(x => k.shut(x)); }, k => { k.stem(); k.w(); }],
    Focus: [k => { k.eye(k.L, EY, 46, { lid: [-38, 4] }); k.eye(k.R, EY, 46, { lid: [4, -38] }); }, k => { k.stem(); k.w(); }],
    Laugh: [k => { k.blush(); k.both((x, s) => { k.shut(x, true); k.brow(x, s, 0, 104); }); }, k => k.open()],
    Happy: [k => { k.blush(); k.both((x, s) => { k.eye(x); k.brow(x, s, 0, 84); }); }, k => k.open(66)],
    Angry: [k => { k.eye(k.L, EY, 47, { lid: [-42, 10] }); k.eye(k.R, EY, 47, { lid: [10, -42] }); for (const [x, y, r] of [[-12, -12, 0], [12, -12, PI / 2], [12, 12, PI], [-12, 12, PI * 1.5]]) { k.c.save(); k.c.translate(307 + x, 67 + y); k.c.rotate(r); k.path('M-20 2Q2 2 2 -20', 0, 8, '#d3263a'); k.c.restore(); } }, k => k.wail(true, 62)],
    Sad: [k => k.both((x, s) => { k.eye(x, EY, 46, { glow: '#8fb8cf' }); k.oval(x - 10, EY - 22, 11, 13, '#fff'); k.brow(x, s, 9, 92); k.drop(x + s * 34, 226, 1.25); }), k => k.frown()],
    Excited: [k => { k.blush(); k.both((x, s) => { k.eye(x, EY, 50, { star: true }); k.brow(x, s, 0, 82); }); k.star(36, 100, 20); k.star(346, 92, 24); }, k => k.open(84)],
    Shocked: [k => { k.both((x, s) => { k.eye(x, EY - 2, 53, { dot: true }); k.brow(x, s, 0, 76); }); k.drop(354, 120, 1.2); }, k => k.wail(false, 82, 50)],
    Sleepy: [k => { k.eye(k.L, EY, 46, { lid: [6, 2], dull: true, dy: 8 }); k.eye(k.R, EY, 46, { lid: [2, 6], dull: true, dy: 8 }); k.both((x, s) => k.brow(x, s, 0, 112)); k.path('M316 32H346L318 66H348', 0, 7); k.path('M286 72H306L288 94H308', 0, 6); }, k => { k.stem(); k.wail(false, 32, 42); k.drop(236, 294, 1.1); }],
    Confused: [k => { k.eye(k.L, EY + 10, 42); k.eye(k.R, EY - 14, 47); k.brow(k.L, -1, 8, 108); k.brow(k.R, 1, 0, 66); k.path('M330 34Q328 8 348 10Q368 16 354 38Q342 48 342 62', 0, 8); k.oval(342, 80, 6, 6, INK); }, k => { k.stem(); k.path('M172 282Q186 246 230 268', 0, 8); }],
    Cheeky: [k => { k.blush(); k.eye(k.L, EY, 46, { lid: [-18, -14] }); k.shut(k.R, true, EY + 6); k.brow(k.R, 1, -8, 96); }, k => { k.w(); k.path('M206 262Q200 304 228 306Q252 302 246 266Q226 274 206 262Z', '#ff8585', 7); k.path('M227 276V290', 0, 4, '#c94d5c'); }],
    Scared: [k => { k.both((x, s) => { k.eye(x, EY, 53, { dot: true }); k.brow(x, s, 10, 78); k.path(`M${x + s * 66} ${EY - 16}Q${x + s * 72} ${EY} ${x + s * 66} ${EY + 16}`, 0, 4, '#5b6da0'); }); for (let i = 0; i < 4; i++) k.path(`M${318 + i * 15} 34V${76 + i * 8}`, 0, 5, '#5b6da0'); k.drop(24, 90, 1.1); }, k => { k.path('M120 262Q156 250 190 256Q224 250 260 262Q272 306 254 308Q190 298 126 308Q108 306 120 262Z', '#ffffff', 8); k.path('M118 284L150 278L172 288L190 280L208 288L230 278L262 284', 0, 5); }],
    Proud: [k => { k.blush(); k.both((x, s) => { k.shut(x); k.brow(x, s, 0, 100); }); k.star(346, 106, 26); }, k => { k.stem(); k.w(); }],
    Crying: [k => k.both((x, s) => { const a = x + s * 8; k.path(`M${a - 26} ${EY + 10}Q${a - 22} 280 ${a - 30} 372H${a + 26}Q${a + 34} 260 ${a + 24} ${EY + 10}Z`, '#a9e2fa', 5, '#4f9cc4'); k.path(`M${a - 4} ${EY + 40}V340`, 0, 7, '#ffffff'); k.squeeze(x, s); k.brow(x, s, 12, 104); }), k => k.wail(true, 72, 66)],
    Disgusted: [k => { const g = k.c.createRadialGradient(190, 160, 8, 190, 160, 130); g.addColorStop(0, 'rgba(120,200,90,.6)'); g.addColorStop(1, 'rgba(120,200,90,0)'); k.c.fillStyle = g; k.c.fillRect(50, 30, 280, 260); k.both((x, s) => { k.squeeze(x, s); k.path(`M${x + s * 40} ${EY - 52}L${x - s * 26} ${EY - 30}`, 0, 8); }); }, k => { k.stem(); k.wail(false, 38, 62); k.path('M160 276Q150 338 188 340Q222 336 214 276Z', '#ff8585', 7); k.path('M188 288V312', 0, 4, '#c94d5c'); }],
    Panicked: [k => { k.both((x, s) => { if (!k.pale) k.oval(x, EY, 52, 52, 'rgba(255,255,255,.85)'); k.swirl(x); k.brow(x, s, 10, 80); }); k.drop(26, 104, 1.2, -0.4); k.drop(352, 92, 1.2, 0.4); }, k => k.wail(false, 66, 74)],
    Loved: [k => { k.blush(); k.both((x, s) => { k.heart(x, EY + 2, 1.3); k.brow(x, s, 0, 84); }); }, k => { k.stem(); k.w(); }],
    Tired: [k => k.both((x, s) => { k.oval(x, EY + 26, 50, 38, 'rgba(120,90,130,.45)'); k.eye(x, EY, 46, { lid: s < 0 ? [8, -4] : [-4, 8], dull: true, dy: 6 }); k.brow(x, s, 9, 108); }), k => { k.stem(); k.wail(false, 34, 50); k.path('M202 280Q206 322 232 318Q250 308 236 276Z', '#ff8585', 7); }],
    EvilLaugh: [k => { const o = { iris: '#ffc83a', glow: '#ffe48a', slit: true, dull: true }; k.eye(k.L, EY, 48, { ...o, lid: [-40, 10] }); k.eye(k.R, EY, 48, { ...o, lid: [10, -40] }); }, k => { const d = 'M96 246Q190 276 284 246Q268 332 190 336Q112 332 96 246Z', p = k.path(d, '#8a2430', 0); k.c.save(); k.c.clip(p); k.oval(190, 336, 56, 32, '#ff8585'); k.c.restore(); k.fang(140, 258, 240, 258); k.path(d, 0, 8); }],
  };
  CP.drawFace = (who, name, size = 512) => {
    const v = document.createElement('canvas'), c = v.getContext('2d'), o = LOOKS[who]; v.width = v.height = size; c.scale(size / N, size / N); const k = kit(c, o); k.pale = !!o.ink;
    const part = (f, [dy, sx, sy], y) => { c.save(); c.translate(190, y + dy); c.scale(sx, sy); c.translate(-190, -y); f(k); c.restore(); };
    if (o.under) o.under(k);
    const [up, mouth] = FACES[name]; part(up, o.eye || [0, 1, 1], EY); if (o.mouth !== null) part(mouth, o.mouth || [0, 0.94, 0.94], 240); return v;
  };
  CP.FACE_PNG = CP.FACE_PNG || {};
  const T = THREE, tex = {};
  const prep = t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  CP.faceTex = (who, name) => {
    const key = who + name; if (tex[key]) return tex[key]; const t = tex[key] = prep(new T.CanvasTexture(CP.drawFace(who, name, CP.LITE ? 256 : 384))), url = (CP.FACE_PNG[who] || {})[name];
    if (url) { const i = new Image(); i.onload = () => { t.dispose(); t.image = i; t.needsUpdate = true; }; i.src = url; } // โหลดไม่ได้ก็ใช้ภาพที่วาดไว้
    return t;
  };
  // ยิงเส้นจากกลางหัวออกไปหาผิวนอกสุดของวงรีทุกก้อน (หัว จมูกยื่น เบ้าตา) แล้วยกขึ้นนิดเดียว แผ่นหน้าจึงแนบทุกทรง
  const LON = 0.75 / 190, LAT = 0.0039;
  function hit(d, [cx, cy, cz, rx, ry, rz]) { const D = [d[0] / rx, d[1] / ry, d[2] / rz], O = [-cx / rx, -cy / ry, -cz / rz], a = D[0] ** 2 + D[1] ** 2 + D[2] ** 2, b = D[0] * O[0] + D[1] * O[1] + D[2] * O[2], c = O[0] ** 2 + O[1] ** 2 + O[2] ** 2 - 1, q = b * b - a * c; return q < 0 ? 0 : (-b + Math.sqrt(q)) / a; }
  CP.faceGeo = (who, lift = 0.012) => {
    const o = LOOKS[who], n = o.skin ? 56 : 32, skin = [[0, 0, 0, 0.5, 0.44, 0.45], ...(o.skin || [])], P = [], U = [], I = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const u = i / n, v = j / n, a = (u * N - 190) * LON, b = (o.lat ?? -0.11) + (215 - (1 - v) * N) * LAT, d = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)], t = Math.max(...skin.map(e => hit(d, e))) + lift;
      P.push(d[0] * t, d[1] * t, d[2] * t); U.push(u, v); if (i < n && j < n) { const k = j * (n + 1) + i; I.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1); }
    }
    const g = new T.BufferGeometry(); g.setIndex(I); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g;
  };
  // จุดกลางตาบนผิวหน้า (s = -1 ซ้าย, 1 ขวา, 0 ตรงกลาง) ใช้วางแว่น
  CP.eyeSpot = (who, s, lift = 0.05) => {
    const o = LOOKS[who], a = s * (o.gap || 99) * LON, b = (o.lat ?? -0.11) + (215 - EY - (o.eye ? o.eye[0] : 0)) * LAT, d = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)], t = Math.max(...[[0, 0, 0, 0.5, 0.44, 0.45], ...(o.skin || [])].map(e => hit(d, e))) + lift, e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromEuler(new T.Euler(-b * 0.6, a * 0.8, 0, 'YXZ')));
    return { p: d.map(v => v * t), r: [e.x, e.y, e.z] };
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
