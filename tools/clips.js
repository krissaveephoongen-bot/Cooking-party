// อัดคลิปสอนเล่นจากเกมจริงทีละเฟรม ลง art/ui/how/*.mp4   node tools/clips.js <ชุด> [clip ...]   (ต้องมี playwright กับ ffmpeg)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..'), OUT = process.env.OUT || path.join(ROOT, 'art/ui/how'), FPS = 20, W = 720, H = 480, [, , set, ...only] = process.argv;
// ช่วงที่ตัดจากการเล่นจริงของบอท: [ชื่อ, เหตุการณ์, ก่อนกี่วินาที, หลังกี่วินาที, ลำดับที่เจอ]
// [..., กลางพัด, ระยะใกล้]
const COOK = {
  tomyum: [['walk', 'pick', 4, 0.3, 2, 0, 1.25], ['grab', 'pick', 1.1, 1.9, 2, 0, 1.25], ['chop', 'chopped', 2.4, 0.9, 0, 0, 1.25], ['stove', 'start', 0.8, 5.6, 0, 0, 1.25], ['taste', 'taste', 2.2, 1.1, 0, 0, 1.25], ['serve', 'served', 3.2, 1.7, 0, 0, 1.25]],
  friedrice: [['rice', 'place', 2, 0.8, 0, 0, 1.25]],
  battle: [['score', 'served', 3, 1.7, 0, 0, 1.25], ['rush', 'served', 3.4, 1.7, 1, 0, 1.25]],
};
// ฉากที่จัดเอง: ยืนห่างกันกี่ช่อง ยาวกี่วินาที มุม ซูม แล้วกดอะไรเฟรมไหน
const ACT = {
  look: { gap: 3, sec: 5, yaw: 0, zoom: 1.1, on: '' },
  bump: { gap: 3, sec: 3.4, yaw: 0, zoom: 1.35, on: "if(i===0){q.hold={id:w.nextId++,kind:'ing',ing:'tomato',chopped:false,chopP:0,owner:1}} P.x=i>12&&i<26?1:0; P.dash=i===20" },
  prank: { gap: 3, sec: 4.6, yaw: 0, zoom: 1.35, on: "if(i===0){p.juice=1;p.trick=1} if(i<20)q.calm=0; P.prank=i===14" },
  dodge: { gap: 3, sec: 3.4, yaw: 0, zoom: 1.35, on: "if(i===0){q.juice=1;q.trick=2} if(i<14)p.calm=0; Q.prank=i===12; P.z=i>31&&i<36?1:0; P.dash=i===32" },
};
const HUD = ['walk', 'score', 'rush']; // คลิปที่ต้องเห็นออร์เดอร์ เวลา และคะแนนด้วย
const SHOT = !!process.env.SHOT; // SHOT=1 ถ่ายแค่สามเฟรมไว้ดูมุมก่อนอัด
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--allow-file-access-from-files', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', e => console.log('ERR', e.stack.slice(0, 400)));
  await p.route(/^https:/, r => /googleapis/.test(r.request().url()) && process.env.FONT ? r.fulfill({ contentType: 'text/css', body: fs.readFileSync(process.env.FONT, 'utf8') }) : r.abort());
  await p.addInitScript(() => { // นาฬิกาปลอม: หลังยึดแล้วเกมเดินเฉพาะตอนสั่ง
    const raf = window.requestAnimationFrame.bind(window), now = performance.now.bind(performance); let q = [], T = 0; window.held = false;
    window.requestAnimationFrame = f => window.held ? q.push(f) : raf(f); performance.now = () => window.held ? T : now();
    window.hold = () => { T = now(); window.held = true; }; window.tick = ms => { T += ms; const l = q; q = []; l.forEach(f => f(T)); };
    localStorage.setItem('kuanpui', JSON.stringify({ slots: [0, 2, 5, 3].map((a, i) => ({ animal: a, ctrl: i ? 'bot' : 'p1' })), map: 0, bmap: 0, level: 0, time: 180, mute: true }));
    localStorage.setItem('kuanpui-ctl', JSON.stringify({ rig: '2', view: 'near', gfx: '0', by: 'keys', map: 'off' }));
  });
  await p.goto('file://' + ROOT + '/index.html'); await p.waitForFunction(() => window.CP && CP.debug && CP.debug.at === 'home' && !document.getElementById('load'), null, { timeout: 40000 });
  await p.evaluate(() => {
    const D = CP.debug, V = D.view, post = V.post.render, pl = V.r.render, rnd = Math.random; hold(); V.adapt = () => {}; window.D = D; const vg = V.game; V.game = (w, dt, k) => vg.call(V, w, dt, { ...k, hints: {} }); const st = document.createElement('style'); st.textContent = '#big,#coach,#guide,#wave,#tools,#touch,#gags,#toast,#map,#pausebtn,#fullbtn,#camtip{display:none!important}'; document.head.append(st); window.lens = (mid, near, sec, turn, fix) => { window.L = { fix, mid, near, sec, turn, t: 0, h: null }; V.snap = true; };
    // ใช้กล้องบุคคลที่สามของเกม หันตามตัวแบบหน่วง ๆ แล้วแพนซ้ายไปขวาเป็นรูปพัดตลอดคลิป (คลิป look หมุนครบรอบ)
    window.pan = dt => {
      const L = window.L, p = D.w && D.w.players[0]; if (!L || !p) return; const want = L.fix && L.h !== null ? L.h : Math.atan2(-p.fx, -p.fz), dif = L.h === null ? 0 : Math.atan2(Math.sin(want - L.h), Math.cos(want - L.h)); L.h = L.h === null ? want : L.h + dif * (1 - Math.exp(-2.6 * dt)); L.t += dt; const k = Math.min(1, L.t / L.sec);
      V.user.yaw = V.orb.yaw = L.h + L.mid - ((V.stage.view && V.stage.view.yaw) || 0) + (L.turn ? k * Math.PI * 2 : -Math.cos(k * Math.PI) * 0.6); V.user.zoom = V.orb.zoom = L.near; V.user.up = V.orb.up = 0;
    };
    window.quiet = on => { if (on) { V.post.render = () => {}; V.r.render = () => {}; } else { delete V.post.render; V.post.render = post; V.r.render = pl; } };
    window.go = async f => { Math.random = () => 0.37; f(); for (let i = 0; i < 60 && !D.w; i++) { await new Promise(r => setTimeout(r, 50)); if (!D.w && !document.getElementById('brief').hidden) document.getElementById('brgo').click(); } Math.random = rnd; for (let i = 0; i < 200 && D.mode !== 'play'; i++) { if (D.at === 'rotate') document.getElementById('upright').click(); const g = document.getElementById('brgo'); if (D.mode === 'count' && !document.getElementById('brief').hidden) g.click(); D.skip(); tick(1000 / 20); } return D.mode; };
    const c = document.createElement('canvas'); window.shot = () => { const a = V.r.domElement, x = c.getContext('2d'); c.width = 720; c.height = 480; x.drawImage(a, 0, 0, 720, 480); x.drawImage(V.g.canvas, 0, 0, 720, 480); return c.toDataURL('image/jpeg', 0.95); };
    window.log = []; const ev = CP.World.prototype.emit; CP.World.prototype.emit = function (t, o) { window.log.push([window.N, t, o && o.p ? o.p.i : -1]); return ev.call(this, t, o); };
  });
  const clip = n => { const f = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '28', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', `${OUT}/${n}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] }); return { put: d => f.stdin.write(d), end: () => new Promise(r => { f.on('close', r); f.stdin.end(); }) }; };
  const take = async (n, count, yaw, zoom, act) => {
    const c = SHOT ? null : clip(n), t = Date.now(), keep = [0.15, 0.55, 0.85].map(k => Math.round(k * count)); await p.evaluate(a => lens(...a), [yaw, zoom, count / FPS, n === 'look', set === 'act']);
    for (let i = 0; i < count; i++) {
      const on = !SHOT || keep.includes(i), d = await p.evaluate(([i, on, act]) => { quiet(!on); window.I = i; N++; pan(1 / 20); tick(1000 / 20); return on && !act ? shot() : ''; }, [i, on, HUD.includes(n)]); if (!on) continue;
      const img = HUD.includes(n) ? await p.screenshot({ type: 'jpeg', quality: 95 }) : Buffer.from(d.split(',')[1], 'base64'); if (SHOT) fs.writeFileSync(`${OUT}/${n}-${keep.indexOf(i)}.jpg`, img); else c.put(img);
    }
    if (c) await c.end(); console.log(n, count, 'เฟรม', ((Date.now() - t) / 1000).toFixed(0) + 's', SHOT ? '' : (fs.statSync(`${OUT}/${n}.mp4`).size >> 10) + ' KB');
  };
  const battle = () => { quiet(true); window.N = 0; window.log.length = 0; if (D.w) { D.go('home'); D.enter('home'); } D.enter('room'); D.cfg.prank = true; if (!D.cfg.duel) document.querySelector('#rsize [data-v="1"]').click(); return go(() => D.start()).then(m => { D.w.map = { ...D.w.map, wave: null, hazard: null }; return m; }); };
  if (COOK[set]) {
    const begin = () => p.evaluate(async ([id, battle]) => { quiet(true); window.N = 0; window.log.length = 0; if (id === 'battle') await (0, eval)('(' + battle + ')')(); else await go(() => D.practice(id)); D.w.players[0].bot = {}; if (id === 'battle') D.w.left = 170; return D.mode; }, [set, battle.toString()]);
    console.log(await begin()); const log = await p.evaluate(() => { while (N < 20 * 100 && D.mode === 'play') { N++; tick(1000 / 20); } return log.filter(e => !['order', 'land'].includes(e[1])); }), mine = log.filter(e => e[2] <= 0); console.log(mine.map(e => e[0] + e[1]).join(' ').slice(0, 900));
    for (const [n, type, pre, post, k, yaw, zoom] of COOK[set]) { if (only.length && !only.includes(n)) continue; const e = mine.filter(e => e[1] === type)[k]; if (!e) { console.log('ไม่เจอ', n); continue; }
      await begin(); const from = Math.max(0, Math.round(e[0] - pre * FPS)); await p.evaluate(([f, rush]) => { while (N < f) { N++; tick(1000 / 20); } if (rush) D.w.left = CP.RUSH + 1; }, [from - 1, n === 'rush']); await take(n, Math.round((pre + post) * FPS), yaw, zoom); }
  }
  if (set === 'act') for (const [n, A] of Object.entries(ACT)) {
    if (only.length && !only.includes(n)) continue;
    console.log(n, await p.evaluate(async ([battle, A]) => {
      await (0, eval)('(' + battle + ')')(); const w = D.w, [p, q] = w.players, f = new Function('i', 'w', 'p', 'q', 'P', 'Q', A.on); p.bot = {}; q.bot = {}; let best = null, last = -1, inp;
      for (let z = 1; z < 10; z++) for (let x = 1; x < 14; x++) { let ok = true; for (let k = -1; k <= A.gap + 1; k++) for (const d of [0, 1]) if (w.tile(x + k, z + d) !== '.') ok = false; if (ok && (!best || Math.abs(z - 7.6) < Math.abs(best[1] - 7.6))) best = [x, z]; }
      Object.assign(p, { x: best[0], z: best[1], fx: 1, fz: 0, vx: 0, vz: 0, hold: null }); Object.assign(q, { x: best[0] + A.gap, z: best[1], fx: -1, fz: 0, vx: 0, vz: 0, hold: null }); window.I = -1;
      CP.botInput = (W, o) => { if (I !== last) { last = I; inp = [{ x: 0, z: 0 }, { x: 0, z: 0 }]; if (I >= 0) f(I, w, p, q, inp[0], inp[1]); } const r = inp[o.i]; inp[o.i] = { x: r.x, z: r.z }; return CP.tidy(r); }; D.view.snap = true; return best.join();
    }, [battle.toString(), A])); await take(n, Math.round(A.sec * FPS), A.yaw, A.zoom);
  }
  await b.close();
})();
