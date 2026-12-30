// วาดอนิเมชันตัวละครตีกันในกรอบแบทเทิลบนหน้าแรก จากโมเดลจริง ลง art/ui/duel.webp (แผ่นเฟรม 8 x 5)   node tools/duel.js   (ต้องมี playwright กับ python3 PIL)
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process'), ROOT = path.join(__dirname, '..'), TMP = process.env.TMP_DIR || require('os').tmpdir();
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('file://' + ROOT + '/index.html'); await p.waitForFunction(() => !document.getElementById('load'), null, { timeout: 45000 }); await p.evaluate(() => { window.requestAnimationFrame = () => 0; });
  const url = await p.evaluate(() => {
    const T = THREE, v = CP.debug.view, W = 400, H = 200, N = 40, COL = 8, { sin, cos, abs, PI } = Math;
    const R = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setSize(W * 2, H * 2); R.toneMapping = v.r.toneMapping; R.toneMappingExposure = v.r.toneMappingExposure; R.setClearColor(0, 0);
    const S = new T.Scene(), sun = new T.DirectionalLight('#fff3e0', 2.6); sun.position.set(-1.5, 4, 4); S.add(new T.HemisphereLight('#ffffff', '#d9b8a8', 1.5), sun); S.environment = v.scene.environment;
    const C = new T.PerspectiveCamera(20, W / H, 0.1, 50); C.position.set(0, 1.45, 5.9); C.lookAt(0, 1.13, 0);
    const A = [2, 5].map((who, i) => { const m = CP.makeAnimal(who, i); S.add(m); return m; });
    // เฟรมหลัก: t, x ห่างจากกลาง, y ลอย, l เอนไปหน้า(+), z เอียง, tw บิด, hx ก้ม, n แขนใกล้กล้อง [ยก, กาง], f แขนไกล, m หน้า
    const G = { x: 0.66, y: 0, l: 0.1, z: 0, tw: 0, hx: 0, n: [-1.45, -0.1], f: [-1.7, -0.15], m: 'Determined' }, k = (t, o) => ({ ...G, t, ...o });
    const K = [[ // แพนด้า
      k(0), k(3, { l: -0.12, tw: 0.45, n: [0.9, 0.5], x: 0.74, m: 'Angry' }), k(5, { l: 0.4, tw: -0.6, n: [-1.75, -0.1], x: 0.5, m: 'Furious' }), k(8, { l: 0.3, tw: -0.4, n: [-1.6, 0], x: 0.5, m: 'Furious' }), k(11, { m: 'Cheeky', l: 0 }),
      k(13, { l: -0.42, hx: -0.3, x: 0.86, y: 0.1, n: [-2.2, 0.7], f: [-2.2, 0.7], m: 'Ouch' }), k(16, { l: -0.2, x: 0.84, n: [-0.6, 0.5], m: 'Ouch' }), k(19, { m: 'Furious', x: 0.6 }),
      k(21, { m: 'Furious', x: 0.6, l: 0.2, w: 1 }), k(28, { m: 'Furious', x: 0.6, l: 0.2, w: 1 }), k(30, { x: 0.86, l: -0.3, n: [0.7, 0.4], f: [0.7, 0.4], m: 'Angry' }), k(32, { x: 0.58, l: 0.42, hx: 0.25, n: [0.6, 0.4], f: [0.6, 0.4], m: 'Angry' }),
      k(34, { x: 0.86, l: -0.38, hx: -0.2, y: 0.14, n: [-1.6, 0.9], f: [-1.6, 0.9], m: 'Panicked' }), k(37, { x: 0.8, z: 0.14, l: -0.05, n: [-0.4, 0.5], f: [-0.4, 0.5], m: 'Panicked' }), k(40)], [ // จระเข้
      k(0), k(3), k(5, { l: -0.1, m: 'Shocked' }), k(6.5, { l: -0.45, hx: -0.35, x: 0.88, y: 0.1, n: [-2.1, 0.7], f: [-2.1, 0.7], m: 'Ouch' }), k(9, { l: -0.1, x: 0.86, tw: -0.45, n: [0.9, 0.5], m: 'Furious' }),
      k(12, { l: 0.4, tw: 0.6, x: 0.52, n: [-1.8, -0.1], m: 'Furious' }), k(15, { l: 0.3, tw: 0.4, x: 0.52, n: [-1.6, 0], m: 'EvilLaugh' }), k(18, { m: 'EvilLaugh', l: -0.05 }),
      k(21, { m: 'Furious', x: 0.6, l: 0.2, w: 1 }), k(28, { m: 'Furious', x: 0.6, l: 0.2, w: 1 }), k(30, { x: 0.86, l: -0.3, n: [0.7, 0.4], f: [0.7, 0.4], m: 'Angry' }), k(32, { x: 0.58, l: 0.42, hx: 0.25, n: [0.6, 0.4], f: [0.6, 0.4], m: 'Angry' }),
      k(34, { x: 0.86, l: -0.38, hx: -0.2, y: 0.14, n: [-1.6, 0.9], f: [-1.6, 0.9], m: 'Panicked' }), k(37, { x: 0.8, z: -0.14, l: -0.05, n: [-0.4, 0.5], f: [-0.4, 0.5], m: 'Panicked' }), k(40)]];
    const at = (L, f) => { let i = 0; while (i < L.length - 2 && L[i + 1].t <= f) i++; const a = L[i], b = L[i + 1], q = (f - a.t) / (b.t - a.t), s = q * q * (3 - 2 * q), o = { m: f - a.t < (b.t - a.t) * 0.7 ? a.m : b.m, w: (a.w || 0) + ((b.w || 0) - (a.w || 0)) * s }; for (const c of ['x', 'y', 'l', 'z', 'tw', 'hx']) o[c] = a[c] + (b[c] - a[c]) * s; for (const c of ['n', 'f']) o[c] = a[c].map((v, j) => v + (b[c][j] - v) * s); return o; };
    const pose = (m, i, f) => {
      const o = at(K[i], f), u = m.userData, side = i ? 1 : -1, near = i ? 1 : 0, bob = o.y + abs(sin(f / N * PI * 8)) * 0.03; m.position.set(side * o.x, 0, 0); m.rotation.y = -side * 0.98; u.face.userData.set(o.m); u.stars.visible = o.m === 'Panicked'; u.stars.position.set(0, 1.5 + o.y, 0); u.head.children.forEach(q => { if (q.name === 'Sign') q.visible = false; }); u.stars.rotation.y = f * 0.5;
      u.inner.rotation.set(o.l, o.tw, o.z); u.inner.position.y = bob; u.head.rotation.set(o.hx - o.l * 0.45, -o.tw * 0.6, 0); u.body.scale.set(1, 1 + sin(f / N * PI * 16) * 0.015, 1);
      const spin = f * 1.9 + i * PI; [['n', near], ['f', 1 - near]].forEach(([c, j]) => { const sd = j ? 1 : -1, ph = spin + (c === 'n' ? 0 : PI); u.arms[j].rotation.x = o[c][0] * (1 - o.w) + o.w * (-1.75 + sin(ph) * 0.75); u.arms[j].rotation.z = sd * (o[c][1] * (1 - o.w) + o.w * 0.12); });
      u.legs.forEach((l, j) => { l.rotation.x = sin(f / N * PI * 16 + j * PI) * 0.25; });
    };
    const out = document.createElement('canvas'); out.width = W * COL; out.height = H * N / COL; const c = out.getContext('2d'); c.imageSmoothingQuality = 'high';
    const boom = (x, y, r, turn, a = 1) => { c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(turn); const star = r => { c.beginPath(); for (let i = 0; i < 16; i++) { const q = i % 2 ? r * 0.5 : r * (i % 4 ? 0.86 : 1), g = i * PI / 8; c.lineTo(cos(g) * q, sin(g) * q); } c.closePath(); }; star(r); c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = '#2b1a20'; c.stroke(); c.fillStyle = '#ffcb2e'; c.fill(); star(r * 0.55); c.fillStyle = '#fff8e4'; c.fill(); c.restore(); };
    const HIT = [[5.2, 222, 74, 34], [12.2, 178, 74, 34], [21.5, 184, 96, 22], [23, 214, 62, 24], [24.5, 190, 60, 22], [26, 212, 98, 24], [27.5, 196, 74, 26], [32, 200, 58, 46]];
    for (let f = 0; f < N; f++) {
      A.forEach((m, i) => pose(m, i, f)); R.render(S, C); const X = f % COL * W, Y = (f / COL | 0) * H; c.save(); c.beginPath(); c.rect(X, Y, W, H); c.clip(); c.drawImage(R.domElement, X, Y, W, H); c.translate(X, Y);
      HIT.forEach(([t, x, y, r], i) => { const e = f - t; if (e > -0.6 && e < 2.6) boom(x, y, r * (e < 0.5 ? 0.75 : 1 + e * 0.08), i * 0.7 + e * 0.1, e > 1.6 ? 0.55 : 1); }); c.restore();
    }
    return out.toDataURL('image/png');
  });
  const png = path.join(TMP, 'duel.png'); fs.writeFileSync(png, Buffer.from(url.split(',')[1], 'base64')); execFileSync('python3', ['-c', `from PIL import Image;Image.open(${JSON.stringify(png)}).save(${JSON.stringify(path.join(ROOT, 'art/ui/duel.webp'))},quality=84,method=6,alpha_quality=90)`]); await b.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 500)); process.exit(1); });
