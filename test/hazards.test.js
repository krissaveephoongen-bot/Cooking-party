const test = require('node:test'), assert = require('node:assert');
for (const f of ['data', 'sim', 'bot', 'net']) require(`../js/${f}.js`);
const DT = 1 / 120, idx = id => CP.MAPS.findIndex(m => m.id === id);
const mk = id => new CP.World({ map: idx(id), players: [0, 1, 2, 3].map(i => ({ animal: i, team: i >> 1, ctrl: 'p1' })) });
const HIT = id => { const h = CP.MAPS[idx(id)].hazard; return h.every - h.hold; };
const run = (w, until, f) => { while (w.t < until) { w.step(DT, []); if (f) f(); } };
const away = w => w.players.forEach((p, i) => Object.assign(p, { x: 2 + i, z: 1, vx: 0, vz: 0 }));

test('ทุกด่านมีอุปสรรคไม่ซ้ำแบบ เตือนก่อนอย่างน้อย 2.5 วินาที และมีข้อความครบ', () => {
  const seen = new Set();
  for (const m of CP.MAPS) { const h = m.wave || m.hazard; assert.ok(h, m.id); const type = h.type || 'tilt'; assert.ok(!seen.has(type)); seen.add(type); assert.ok(h.warn >= 2.5); assert.equal(CP.HAZARDS[type].length, 3); const w = new CP.World({ map: m, players: [] }); w.t = 5; assert.equal(CP.hazard(w), null, 'เริ่มเกมต้องสงบ'); }
  assert.equal(seen.size, 8); // ครัวใหญ่ 4x4 เพิ่มพลุยิง
});

test('คลื่นซัดหาดดันคนขึ้นแล้วลากกลับ คนที่เกาะเคาน์เตอร์อยู่กับที่', () => {
  const w = mk('island'), [p, q] = w.players, s = w.st.find(s => s.type === 'cook' && s.z === 7 && s.x === 0) || w.st.find(s => s.x === 0 && s.z === 7); run(w, HIT('island')); away(w);
  Object.assign(p, { x: 5, z: 8, vx: 0, vz: 0, fx: 1, fz: 0 }); Object.assign(q, { x: 0.87, z: 7, vx: 0, vz: 0, fx: -1, fz: 0 }); let up = 8, down = 0;
  run(w, HIT('island') + 4.5, () => { if (!p.gone) { up = Math.min(up, p.z); down = Math.max(down, p.z); } }); assert.ok(up < 6.8, 'ต้องถูกดันขึ้น ' + up); assert.ok(down > up + 1.5); assert.ok(Math.abs(q.z - 7) < 0.2, 'เกาะไว้ ' + q.z); assert.equal(s.z, 7);
});

test('ฝนทำให้หยุดช้าลง', () => {
  const stop = t => { const w = mk('market'); run(w, t); away(w); const p = w.players[0]; Object.assign(p, { x: 3, z: 8, vx: 4, vz: 0 }); const x = p.x; run(w, w.t + 1); return p.x - x; };
  const dry = stop(5), wet = stop(HIT('market') + 2); assert.ok(wet > dry * 2.5, `${dry} ${wet}`);
});

test('น้ำแข็งแตกเป็นหลุม คนที่ยืนอยู่ตกน้ำ แล้วกลับมาแข็ง และทุกสถานียังเดินถึงได้', () => {
  const H = CP.MAPS[idx('ice')].hazard, at = HIT('ice');
  for (let r = 0; r < H.sets.length; r++) {
    const w = mk('ice'); w.t = r * H.every + at - 0.2; const [hx, hz] = CP.holes(w).all[0]; assert.equal(CP.holes(w).all.length, 4); assert.equal(w.tile(hx, hz), '.'); away(w); w.players.forEach((p, i) => Object.assign(p, { x: 7 + i * 0.8, z: 7 })); const p = w.players[0]; Object.assign(p, { x: hx, z: hz }); run(w, r * H.every + at + 1); assert.ok(p.gone > 0); assert.equal(w.tile(hx, hz), '~');
    const seen = new Set(['8,7']), q = [[8, 7]]; while (q.length) { const [x, z] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + a) + ',' + (z + b); if (!seen.has(k) && w.tile(x + a, z + b) === '.') { seen.add(k); q.push([x + a, z + b]); } } }
    for (const s of w.st) assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => seen.has((s.x + a) + ',' + (s.z + b))), `รอบ ${r} ไปไม่ถึง ${s.x},${s.z}`);
    w.t = (r + 1) * H.every + 1; assert.equal(w.tile(hx, hz), '.');
  }
});

test('นกนางนวลคาบของที่ไม่มีคนเฝ้า แต่ถูกไล่ถ้ามีคนยืนใกล้ และผู้เข้าห้องเห็นเป้าเดียวกัน', () => {
  for (const guard of [false, true]) {
    const w = mk('sunset'), g = mk('sunset'), at = HIT('sunset'), ev = []; run(w, at - 3.6); away(w); const s = w.st.find(s => s.type === 'counter' && s.x === 0 && w.tile(1, s.z) === '.'); s.item = w.ing('shrimp', w.players[0]); s.idle = 9;
    if (guard) Object.assign(w.players[1], { x: 1, z: s.z }); run(w, at - 1); CP.net.decode(g, JSON.parse(JSON.stringify(CP.net.encode(w, []))), 0); assert.ok(g.prey.some(q => q.x === s.x && q.z === s.z)); run(w, at + 1, () => { ev.push(...w.events.map(e => e.type)); w.events.length = 0; });
    assert.equal(!!s.item, guard); assert.ok(ev.includes(guard ? 'shoo' : 'snatch'));
  }
});

test('พายุหิมะพัดคนที่ไม่ได้เกาะ และไฟดับทำให้บอทช้าลง ไม่กระทบผู้เล่น', () => {
  const w = mk('snow'); run(w, HIT('snow')); away(w); const p = w.players[0]; Object.assign(p, { x: 7, z: 8, vx: 0, vz: 0, fx: 0, fz: 1 }); const x = p.x; run(w, w.t + 1.6); assert.ok(Math.abs(p.x - x) > 1);
  const d = mk('street'); run(d, HIT('street') + 2); assert.equal(d.hz.type, 'dark'); assert.equal(d.hz.fx, 0);
});

test('ด่านที่หัวห้องจัดเมนูเองยังมีอุปสรรคเดิม', () => { for (let i = 0; i < CP.MAPS.length; i++) { const s = CP.buildStage(i, CP.cleanMenu([])); assert.equal(s.hazard, CP.MAPS[i].hazard); } });
