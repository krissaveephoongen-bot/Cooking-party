// ท่าทางตามอารมณ์: ครบทุกสีหน้า ค่าไม่หลุดช่วง เปลี่ยนท่าไม่กระตุก และไม่ค้างเมื่อหมดอารมณ์
const test = require('node:test'), assert = require('node:assert');
require('../js/data.js'); globalThis.THREE = {}; require('../js/faces.js'); require('../js/chat.js'); require('../js/acts.js'); const CP = globalThis.CP;

test('ทุกสีหน้ามีท่า ยกเว้นหน้าเฉยกับกะพริบตา และทุกอีโมจิมีท่าที่ต่างกัน', () => {
  assert.deepEqual(Object.keys(CP.FACES).filter(n => !CP.ACTS[n]).sort(), ['Blink', 'Neutral']); for (const n in CP.ACTS) assert.ok(CP.FACES[n], n);
  assert.equal(new Set(CP.EMOTES.map(e => JSON.stringify(CP.ACTS[e[2]](1)))).size, CP.EMOTES.length);
});
test('ท่าอยู่ในช่วงที่ตัวละครทำได้ ตัวไม่จมพื้น', () => {
  const top = { x: 0.35, z: 0.2, tw: 0.4, y: 0.3, sq: 0.15, hx: 0.5, hy: 0.45, hz: 0.35, st: 0.7 };
  for (const n in CP.ACTS) for (let e = 0; e < 12; e += 0.05) { const o = CP.ACTS[n](e); for (const k in top) { const v = o[k] || 0; assert.ok(Number.isFinite(v) && Math.abs(v) <= top[k], `${n}.${k} ${v}`); } assert.ok((o.y || 0) >= 0, n); assert.equal(!!o.l, !!o.r, n); for (const [x, z] of [o.a, o.l, o.r].filter(Boolean)) assert.ok(x > -3.1 && x < 0.6 && z > -0.7 && z < 1.2, n); }
});
test('เปลี่ยนอารมณ์แล้วค่อย ๆ เปลี่ยนท่า กะพริบตาไม่ตัดท่า และกลับท่ายืนได้', () => {
  const s = {}; let y = 0; for (let i = 0; i < 120; i++) { const v = CP.actStep(s, i < 60 ? 'Proud' : 'Sad', 1, 1 / 60); assert.ok(Math.abs(v.hx - y) < 0.14, 'กระตุก ' + i); y = v.hx; } assert.ok(y > 0.3);
  CP.actStep(s, 'Blink', 1, 1 / 60); assert.equal(s.n, 'Sad'); for (let i = 0; i < 90; i++) CP.actStep(s, 'Neutral', 1, 1 / 60); assert.ok(Math.abs(s.v.hx) < 0.01 && s.v.aw < 0.01);
  for (let i = 0; i < 90; i++) CP.actStep(s, 'Excited', 0, 1 / 60); assert.ok(s.v.y < 0.01 && s.v.aw < 0.01, 'ล้มอยู่ไม่เล่นท่า');
});
