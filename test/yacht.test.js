const test = require('node:test'), assert = require('node:assert');
for (const f of ['data', 'sim', 'bot', 'net']) require(`../js/${f}.js`);
const DT = 1 / 120, map = CP.MAPS.findIndex(m => m.id === 'yacht'), W = CP.MAPS[map].wave, HIT = W.every - W.hold;
const mk = () => new CP.World({ map, players: [0, 1, 2, 3].map(i => ({ animal: i, team: i >> 1, ctrl: 'p1' })) });
const run = (w, until, f) => { while (w.t < until) { w.step(DT, []); if (f) f(); } };

test('คลื่นมาทุก 25 วินาที เตือน 3 วินาที เอียง 4 วินาที และมีทั้งซ้ายขวา', () => {
  const w = mk(), at = t => { w.t = t; return CP.tilt(w); }, dirs = new Set();
  for (let r = 0; r < 7; r++) {
    const t = r * W.every; assert.equal(at(t + 1), null); assert.equal(at(t + HIT - W.warn - 0.05), null);
    const a = at(t + HIT - 1); assert.ok(a.k === 0 && a.warn > 0.6 && a.warn < 0.7); const b = at(t + HIT + 2); assert.equal(b.k, 1); assert.equal(a.dir, b.dir); dirs.add(b.dir);
  }
  assert.deepEqual([W.every, W.warn, W.hold, dirs.size], [25, 3, 4, 2]);
  assert.equal(CP.tilt(new CP.World({ map: 0, players: [] })), null);
});

test('ยืนกลางเรือไถลตกน้ำและทำของหล่น แล้วกลับมากลางเรือใน 2 วินาที ส่วนคนที่เกาะเคาน์เตอร์อยู่กับที่', () => {
  const w = mk(), [p, q] = w.players, s = w.st.find(s => s.type === 'crate' && s.ing === 'fish'); run(w, HIT);
  Object.assign(p, { x: 11, z: 7, fx: 1, fz: 0, vx: 0, vz: 0 }); p.hold = w.ing('fish', p); Object.assign(q, { x: s.x, z: s.z - 0.85, fx: 0, fz: 1, vx: 0, vz: 0 });
  w.players.slice(2).forEach((o, i) => Object.assign(o, { x: s.x, z: s.z + 0.85 + i })); const qx = q.x; let fell = 0, back = 0;
  w.addLoose(w.ing('shrimp', q), 8, 0.12, 3);
  run(w, HIT + W.hold + 2.5, () => { if (!fell && p.gone > 0) { fell = w.t; assert.equal(p.hold, null); } if (fell && !back && !p.gone && p.y === 0) back = w.t; });
  assert.ok(fell, 'ต้องตกน้ำ'); assert.ok(back && back - fell <= 2, `กลับมาใน ${back - fell}`); assert.ok(p.x > 5 && p.x < 11); assert.equal(p.stat.fell, 1);
  assert.equal(q.stat.fell, 0); assert.ok(Math.abs(q.x - qx) < 0.3); assert.equal(w.loose.length, 0, 'ของที่วางไว้ต้องไหลลงน้ำ');
});

test('ออร์เดอร์มีแต่เมนูประจำเรือ และเครื่องอื่นในห้องเห็นเรือเอียงตรงกัน', () => {
  const w = mk(), g = mk(), seen = new Set(), menu = CP.MAPS[map].menu.map(r => r.id);
  run(w, HIT + 2, () => w.orders.forEach(o => seen.add(o.r.id))); for (const id of seen) assert.ok(menu.includes(id), id); assert.ok(seen.size > 1);
  w.players[0].woozy = 1; CP.net.decode(g, JSON.parse(JSON.stringify(CP.net.encode(w, []))), 0); const a = CP.tilt(w), b = CP.tilt(g); assert.equal(a.dir, b.dir); assert.ok(Math.abs(a.k - b.k) < 0.01); assert.ok(g.players[0].woozy > 0);
});

test('ด่านแบทเทิลที่จัดเมนูเองบนเรือยังมีคลื่นและมุมกล้องของเรือ', () => {
  const s = CP.buildStage(map, CP.cleanMenu([])), w = new CP.World({ map: s, players: [] }); w.t = HIT + 2; assert.equal(CP.tilt(w).k, 1); assert.equal(s.view, CP.MAPS[map].view);
});
