// รัน: node --test
const test = require('node:test'), assert = require('node:assert');
require('../js/data.js'); require('../js/sim.js'); 
const DT = 1 / 120;
const mk = (o = {}) => new CP.World({ players: [0, 1, 2, 3].map(i => ({ animal: i, team: i >> 1, ctrl: o.ctrl || 'bot' })), ...o });
const idle = (w, n) => { for (let i = 0; i < n; i++) w.step(DT, []); };

test('แผนที่สมมาตรและทุกสถานีใช้งานได้', () => {
  for (const m of CP.MAPS) {
    assert.equal(m.grid.length, CP.H);
    for (const r of m.grid) { assert.equal(r.length, CP.W, m.id + r); assert.equal(r, [...r].reverse().join('')); }
    for (const c of 'CSPDT' + Object.keys(CP.CRATES).join('')) assert.ok(m.grid.join('').includes(c), m.id + ' ขาด ' + c);
  }
});

test('ทำสลัดตั้งแต่ต้นจนเสิร์ฟ', () => {
  const w = mk({ ctrl: 'p1' }), p = w.players[0];
  w.orders = [{ id: 99, r: CP.RECIPES[0], t: 80, max: 80 }];
  const face = (s, dx, dz) => { p.x = s.x - dx * 0.95; p.z = s.z - dz * 0.95; p.fx = dx; p.fz = dz; p.vx = p.vz = 0; };
  const find = f => w.st.find(f), press = o => w.step(DT, [o]);
  const plates = find(s => s.type === 'plates'), counter = find(s => s.x === 0 && s.z === 4), board = find(s => s.type === 'board');
  face(plates, 0, -1); press({ grab: true }); assert.equal(p.hold.kind, 'plate');
  face(counter, -1, 0); press({ grab: true }); assert.equal(p.hold, null);
  for (const ing of ['lettuce', 'tomato']) {
    face(find(s => s.ing === ing), 1, 0); press({ grab: true });
    face(board, 0, -1); press({ grab: true }); assert.ok(board.item);
    for (let i = 0; i < 260 && !board.item.chopped; i++) press({ held: true });
    press({ grab: true }); assert.ok(p.hold.chopped);
    face(counter, -1, 0); press({ grab: true }); assert.equal(p.hold, null);
  }
  press({ grab: true });
  face(find(s => s.type === 'deliver' && s.side === 1), 1, 0); press({ grab: true }); assert.equal(w.score[0], 0, 'ช่องฝั่งศัตรูใช้ไม่ได้');
  face(find(s => s.type === 'deliver' && s.side === 0), -1, 0); press({ grab: true });
  assert.ok(w.score[0] >= 40); assert.equal(p.hold, null);
});

test('เตาสุกแล้วไหม้', () => {
  const w = mk({ ctrl: 'p1' }), s = w.st.find(s => s.type === 'stove');
  w.put(s, w.ing('shrimp', w.players[0]));
  idle(w, 120 * 7.2); assert.ok(s.item.cooked && !s.item.burnt);
  idle(w, 120 * 9.2); assert.ok(s.item.burnt);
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
