// ถ่ายภาพอุปสรรคของทุกครัวจากเกมจริง: 1 เตือน 2 เกิด 3 หลบ ลง art/ui/haz/<ชนิด>-<n>.webp   node tools/hazpics.js [เลขครัว ...]   (ต้องมี playwright กับ cwebp หรือ python3 PIL)
const { chromium } = require('playwright'), path = require('path'), { execFileSync } = require('child_process'), ROOT = path.join(__dirname, '..'), TMP = process.env.TMP_DIR || require('os').tmpdir();
const only = process.argv.slice(2).map(Number);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 640, height: 430 } }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.addInitScript(() => localStorage.setItem('kuanpui-ctl', JSON.stringify({ rig: '2', gfx: '1', view: 'near' })));
  await p.goto('file://' + ROOT + '/index.html'); await p.waitForFunction(() => !document.getElementById('load'), null, { timeout: 45000 });
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; document.body.querySelectorAll('.scr,#hud,#home,#meet').forEach(e => { e.style.display = 'none'; }); });
  for (const m of only.length ? only : [0, 1, 2, 3, 4, 5, 6]) {
    const type = await p.evaluate(m => {
      const v = CP.debug.view, M = CP.MAPS[m], h = M.wave || M.hazard, w = window.W = new CP.World({ map: m, seed: 3, players: [{ animal: 0, team: 0, ctrl: 'p1' }] }); window.H = h; v.adapt = () => {}; v.snap = true; v.setMap(w.map); v.setActors([{ animal: 0, team: 0, wear: CP.PLAIN }]);
      return CP.hazType(M);
    }, m);
    for (const n of [1, 2, 3]) {
      await p.evaluate(([type, n]) => {
        const v = CP.debug.view, w = window.W, h = window.H, q = w.players[0], grab = ['swash', 'tilt', 'wind'].includes(type), hit = h.every - h.hold, Y = Math.PI / 2;
        let t = hit + (n === 1 ? -0.5 : { swash: 1.5, gull: 0.35 }[type] || h.hold * 0.45); if (type === 'gull' && n === 3) t = hit - 0.5; if (type === 'dark' && n === 1) t = hit - h.warn + 0.1;
        w.t = t - 0.25; w.prey = []; w.preyN = -1; w.loose.length = 0; w.orders.length = 0; q.hold = null; q.gone = q.stun = 0; q.inv = 0; v.gloom = 0;
        const side = w.st.find(s => s.type === 'counter' && s.x === 0 && w.tile(1, s.z) === '.' && s.z > 2), s = side || w.st.find(s => s.type === 'counter' && w.tile(s.x, s.z + 1) === '.' && s.x < 8);
        const open = (x, z) => [-1, 0, 1, 2].every(k => w.tile(x, z + k) === '.'), C = []; for (let x = 2; x < 9; x++) for (let z = 3; z < 7; z++) if (open(x, z)) C.push([Math.abs(x - 4) + Math.abs(z - 5), x, z]); C.sort((a, b) => a[0] - b[0]);
        let [, x, z] = C[0], fx = 0, fz = -1, yaw = 0;
        if (n === 3 && grab) { x = s.x + (side ? 0.86 : 0); z = s.z + (side ? 0 : 0.86); fx = side ? -1 : 0; fz = side ? 0 : -1; }
        if (type === 'gull') { s.item = w.ing('shrimp', q); s.idle = 9; [x, z] = n === 3 ? [1, s.z] : [2.8, s.z + 1]; fx = -1; fz = 0; yaw = Y; }
        if (type === 'dark' && n === 3) { const c = w.st.find(s => s.type === 'cook' && w.tile(s.x + (s.x < 8 ? 1 : -1), s.z) === '.'); if (c) { const d = c.x < 8 ? 1 : -1; x = c.x + d; z = c.z; fx = -d; fz = 0; yaw = Y * d; } }
        if (type === 'rain' && n === 2) { const e = C.find(([, x, z]) => w.tile(x + 1, z) === '~' || w.tile(x + 1, z - 1) === '~'); if (e) [, x, z] = e; x += 0.2; q.stun = 1; } // ลื่นล้มริมคลอง
        if (type === 'holes' && n > 1) { const c = h.sets[0][0]; [x, z] = n === 2 ? [c[0], c[1] - 1.5] : [c[0] - 1.7, c[1] + 0.4]; fz = 1; }
        const fix = () => Object.assign(q, { x, z, fx, fz, vx: 0, vz: 0, y: 0 });
        for (let i = 0; i < 6; i++) { fix(); w.step(1 / 60, []); w.events.length = 0; } w.t = t; fix(); if (n === 2 && (grab || type === 'rain')) q.stun = 1;
        const real = v.r.render; v.snap = true; Object.assign(v.user, { yaw, zoom: type === 'dark' ? 1 : 1.5, up: 0.25 }); for (let i = 0; i < 26; i++) { fix(); w.t = t; v.r.render = i < 25 ? () => {} : real; v.game(w, 0.05, { p1: ['', ''], hints: {} }); } v.r.render = real;
        const c = document.createElement('canvas'), a = v.r.domElement; c.width = a.width; c.height = a.height; const g = c.getContext('2d'); g.drawImage(a, 0, 0); if (type === 'dark') g.drawImage(v.g.canvas, 0, 0, c.width, c.height); window.OUT = c.toDataURL('image/png'); // ความมืดวาดอยู่บนชั้นป้าย
      }, [type, n]);
      const f = path.join(TMP, `hz-${type}-${n}.png`); require('fs').writeFileSync(f, Buffer.from((await p.evaluate(() => window.OUT)).split(',')[1], 'base64'));
      execFileSync('python3', ['-c', `from PIL import Image\nm=Image.open('${f}').convert('RGB');w,h=m.size;k=min(w/3,h/2);m=m.crop((int(w/2-k*1.5),int(h/2-k),int(w/2+k*1.5),int(h/2+k))).resize((420,280),Image.LANCZOS);m.save('${path.join(ROOT, 'art/ui/haz', type + '-' + n + '.webp')}',quality=84,method=6)`]); console.log(type, n);
    }
  }
  await b.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
