// รัน: node --test
const test = require('node:test'), assert = require('node:assert');
require('../js/data.js'); require('../js/sim.js'); 
const DT = 1 / 120;
const mk = (o = {}) => new CP.World({ players: [0, 1, 2, 3].map(i => ({ animal: i, team: i >> 1, ctrl: o.ctrl || 'bot' })), ...o });
const idle = (w, n) => { for (let i = 0; i < n; i++) w.step(DT, []); };

test('แผนที่สมมาตรและทุกสถานีใช้งานได้', () => {
  for (const m of CP.MAPS) {
    assert.equal(m.grid.length, m.squad ? 15 : CP.H); // ครัวใหญ่ 4x4 ยาว 15 ช่องให้ทีมละสี่คน
    for (const r of m.grid) { assert.equal(r.length, CP.W, m.id + r); assert.equal(r, [...r].reverse().join('')); }
    for (const c of 'CPDT') assert.ok(m.grid.join('').includes(c), m.id + ' ขาด ' + c);
    assert.ok(m.menu.every(Boolean) && m.menu.length >= 5 && m.menu.length <= 7, m.id);
    const has = set => [...set].filter(c => m.grid.join('').includes(c)).sort().join(''), K = Object.keys(CP.METHODS), want = f => [...new Set(m.menu.flatMap(f))].sort().join('');
    assert.equal(has(CP.COOKERS), want(r => CP.COOKERS[K.indexOf(r.m)]), m.id + ' เตาต้องพอดีกับเมนู');
    assert.equal(has(Object.keys(CP.CRATES)), want(r => r.need.map(i => Object.keys(CP.CRATES).find(c => CP.CRATES[c] === i))), m.id + ' ลังต้องพอดีกับเมนู');
  }
});

const face = (p, s, dx, dz) => { p.x = s.x - dx * 0.95; p.z = s.z - dz * 0.95; p.fx = dx; p.fz = dz; p.vx = p.vz = 0; };
test('ทำครบทุกเมนูตั้งแต่ก่อนทำจนเสิร์ฟ', () => {
  for (const r of CP.RECIPES) {
    const at = CP.MAPS.findIndex(m => m.menu.includes(r)), map = r.guest ? CP.buildStage(0, [r]) : at; assert.ok(r.guest || at >= 0, r.id + ' ไม่มีฉาก');
    const w = mk({ ctrl: 'p1', map }), p = w.players[0], press = o => w.step(DT, [o]), find = f => w.st.find(f), types = [];
    w.orders = [{ id: 99, r, t: 80, max: 80 }];
    const board = find(s => s.type === 'board'), pot = find(s => s.method === r.m && s.side === 0), side = w.tile(pot.x + 1, pot.z) === '.' ? [-1, 0] : [0, -1], drain = () => types.push(...w.events.splice(0).map(e => e.type));
    for (const ing of r.need) {
      p.hold = w.ing(ing, p);
      if (['ทอด', 'หุง'].includes(CP.prepOf(ing, r.m))) { // ไข่ทอดในกระทะเล็ก ข้าวหุงในหม้อ สุกเองทั้งคู่
        const k = CP.selfAt(ing), pan = find(s => s.type === k), d = [[0, -1], [-1, 0], [1, 0], [0, 1]].find(([a, b]) => w.tile(pan.x - a, pan.z - b) === '.');
        face(p, pot, ...side); assert.match(w.grab(p, false), /ต้อง(ทอด|หุง)ก่อน/); face(p, pan, ...d); press({ grab: true }); assert.ok(pan.item); idle(w, 120 * (CP.SELF[k].time + 0.5)); assert.ok(pan.item.chopped); face(p, pan, ...d); press({ grab: true });
      }
      if (CP.INGS[ing].chop) {
        face(p, pot, ...side); press({ grab: true }); assert.ok(p.hold && !pot.in.includes(ing), 'ยังไม่สับ ใส่ไม่ได้');
        face(p, board, 0, -1); press({ grab: true }); for (let i = 0; i < 260 && !board.item.chopped; i++) press({ held: true }); press({ grab: true });
      }
      assert.ok(['empty', 'prep'].includes(CP.phase(pot))); face(p, pot, ...side); press({ grab: true }); assert.equal(p.hold, null, r.id + ' ' + ing);
    }
    assert.equal(CP.phase(pot), 'cook'); assert.equal(pot.dish, r); drain();
    press({ grab: true }); assert.equal(p.hold, null, 'ระหว่างทำหยิบออกไม่ได้');
    for (let i = 0; i < 1500 && CP.phase(pot) === 'cook'; i++) press({ held: true }); drain();
    if (r.sea) { // สุกแล้วต้องปรุงก่อนตัก หยิบขวดที่ถูกให้เองจากชั้น
      assert.equal(CP.phase(pot), 'season'); p.hold = w.plate(p); face(p, pot, ...side); assert.match(w.grab(p, false), /ต้องใส่/); press({ grab: true }); assert.ok(!p.hold.dish, 'ยังไม่ปรุง ตักไม่ได้'); p.hold = null;
      const shelf = find(s => s.type === 'seas' && s.side === 0), d = [[0, -1], [-1, 0], [1, 0], [0, 1]].find(([a, b]) => w.tile(shelf.x - a, shelf.z - b) === '.'); face(p, shelf, ...d); press({ grab: true }); assert.equal(p.hold.sea, r.sea, r.id);
      face(p, pot, ...side); press({ grab: true }); assert.equal(p.hold, null); drain(); assert.ok(types.includes('season') && types.includes('taste'));
    }
    assert.equal(CP.phase(pot), 'done');
    face(p, find(s => s.type === 'plates'), 0, -1); press({ grab: true }); face(p, pot, ...side); press({ grab: true }); assert.equal(p.hold.dish, r.id); assert.equal(CP.phase(pot), 'empty');
    face(p, find(s => s.type === 'deliver' && s.side === 1), 1, 0); press({ grab: true }); assert.equal(w.score[0], 0, 'ช่องฝั่งศัตรูใช้ไม่ได้');
    face(p, find(s => s.type === 'deliver' && s.side === 0), -1, 0); press({ grab: true }); assert.ok(w.score[0] >= r.pts); assert.equal(p.hold, null); drain();
    for (const t of ['add', 'start', 'stir', 'cooked', 'plate', 'served']) assert.ok(types.includes(t), r.id + ' ขาด ' + t);
  }
});

test('ไม่มีสูตรที่เป็นส่วนย่อยของสูตรอื่นในวิธีเดียวกัน และทุกวิธีมีเมนู', () => {
  for (const a of CP.RECIPES) for (const b of CP.RECIPES) if (a !== b && a.m === b.m && a.need.every(i => b.need.includes(i))) { assert.ok(CP.menuOver([a, b]), a.id + ' ⊂ ' + b.id); for (const m of [...CP.MAPS.map(m => m.menu), ...(CP.MISSIONS || []).map(m => m.dishes)]) assert.ok(!(m.includes(a) && m.includes(b)), a.id + ' กับ ' + b.id); }
  for (const m of Object.keys(CP.METHODS)) assert.ok(CP.RECIPES.some(r => r.m === m), m);
});

test('ลงมือเองเร็วกว่าปล่อยไว้ ปล่อยนานเกินไหม้ และเอาออกได้', () => {
  const w = mk({ ctrl: 'p1', map: 4 }), p = w.players[0], [a, b] = ['fry', 'grill'].map(m => w.st.find(s => s.method === m && s.side === 0));
  for (const s of [a, b]) { const i = w.ing('meat', p); i.chopped = true; w.add(s, i, p); s.sea = true; }
  face(p, a, -1, 0); for (let i = 0; i < 120 * 4.2; i++) w.step(DT, [{ held: true }]); assert.equal(CP.phase(a), 'done'); assert.equal(CP.phase(b), 'cook');
  idle(w, 120 * 15.5); assert.equal(CP.phase(a), 'burnt'); w.step(DT, [{ grab: true }]); assert.ok(p.hold.burnt); assert.equal(CP.phase(a), 'empty');
});

test('ใส่ผิดหยิบออกได้ ของที่ไม่เข้าสูตรใส่ไม่ได้ และขว้างลงหม้อได้', () => {
  const w = mk({ ctrl: 'p1', map: 1 }), p = w.players[0], s = w.st.find(s => s.method === 'boil' && s.side === 0); face(p, s, -1, 0);
  p.hold = w.ing('rice', p); w.step(DT, [{ grab: true }]); assert.ok(p.hold, 'ข้าวไม่มีในเมนูต้ม');
  p.hold = w.ing('shrimp', p); w.step(DT, [{ grab: true }]); assert.deepEqual(s.in, ['shrimp']); w.step(DT, [{ grab: true }]); assert.equal(p.hold.ing, 'shrimp'); assert.equal(CP.phase(s), 'empty');
  p.hold = null; w.addLoose(w.ing('shrimp', p), s.x, 0.95, s.z, 0, -1, 0, p); idle(w, 5); assert.deepEqual(s.in, ['shrimp']);
});

test('ชนสองครั้งสลบ อุ้มแล้วโยนลงน้ำได้', () => {
  const w = mk({ ctrl: 'p1' }), [a, , b] = w.players;
  Object.assign(a, { x: 8, z: 9, fx: 0, fz: 1 }); Object.assign(b, { x: 8, z: 10 });
  w.hit(b, 0, 0, 1, a); assert.ok(!b.ko); w.hit(b, 0, 0, 1, a); assert.ok(b.ko);
  w.step(DT, [{ grab: true }]); assert.equal(a.carry, b);
  w.step(DT, [{ act: true }]); idle(w, 120);
  assert.ok(b.gone > 0); assert.equal(a.stat.splash, 1);
  idle(w, 400); assert.equal(b.gone, 0); assert.equal(b.y, 0);
});

test('หันกลับหลังตรง ๆ ได้', () => {
  const w = mk({ ctrl: 'p1' }), p = w.players[0]; Object.assign(p, { fx: 1, fz: 0 });
  for (let i = 0; i < 60; i++) w.step(DT, [{ x: -1, z: 0 }]); assert.ok(p.fx < -0.95);
});

test('ปุ่มพุ่งชนแยก: พุ่งได้แม้ยืนหน้าเขียงที่มีของรอสับ แต่ไม่พุ่งตอนถือของ', () => {
  const w = new CP.World({ map: 0, players: [{ animal: 0, team: 0, ctrl: 'p1' }] }), p = w.players[0], b = w.st.find(s => s.type === 'board' && s.side === 0);
  Object.assign(p, { x: b.x, z: b.z + 0.95, fx: 0, fz: -1 }); b.item = w.ing('tomato', p);
  w.step(1 / 120, [{ act: true }]); assert.equal(p.dashCd, 0); w.step(1 / 120, [{ dash: true }]); assert.ok(p.dashCd > 0);
  p.dashCd = p.dashT = 0; p.hold = w.ing('tomato', p); w.step(1 / 120, [{ dash: true }]); assert.equal(p.dashCd, 0); assert.ok(p.hold);
});

test('ภาชนะต้องตรงกับอาหาร ชั้นเลือกให้ตามของที่เสร็จ และกดซ้ำเปลี่ยนได้จนครบแล้วเก็บคืน', () => {
  for (const r of CP.RECIPES) assert.ok(CP.WARES[CP.wareOf(r.id)]); const w = mk({ map: CP.MAPS.find(m => m.id === 'island') }), p = w.players[0]; assert.deepEqual(w.wares, ['plate', 'glass']);
  const shelf = w.st.find(s => s.type === 'plates' && s.side === 0), pot = w.st.find(s => s.type === 'cook' && s.method === 'blend' && s.side === 0), r = CP.RECIPES.find(r => r.id === 'cocoshake');
  w.target = () => shelf; w.orders = []; w.grab(p); assert.equal(p.hold.ware, 'plate'); pot.in = [...r.need]; pot.dish = r; pot.cookP = 1; assert.equal(CP.phase(pot), 'done');
  w.target = () => pot; assert.equal(w.grab(p, false), 'ต้องใช้แก้ว'); assert.equal(w.grab(p), null); assert.equal(p.hold.dish, null); assert.equal(pot.dish, r);
  w.target = () => shelf; assert.equal(w.grab(p), 'เปลี่ยนเป็นแก้ว'); assert.equal(p.hold.ware, 'glass'); assert.equal(w.grab(p), 'เก็บคืน'); assert.equal(p.hold, null);
  w.grab(p); assert.equal(p.hold.ware, 'glass', 'น้ำปั่นเสร็จแล้วต้องได้แก้ว'); w.target = () => pot; assert.equal(w.grab(p), 'ตักใส่แก้ว'); assert.equal(p.hold.dish, 'cocoshake');
});
