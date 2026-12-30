const test = require('node:test'), assert = require('node:assert');
require('../js/data.js'); require('../js/fashion.js');
const L = CP.WEAR.map(c => c.items.length);

test('รหัสชุดไปกลับได้ และข้อมูลเสียจากเครื่องอื่นกลายเป็นค่าที่ใช้ได้', () => {
  for (let c = 0; c < 4; c++) for (let i = 0; i < L[c]; i++) { const v = [0, 0, 0, 0, 1, 2, 3, 10]; v[c] = i; assert.deepEqual(CP.wearParse(CP.wearCode(v)), v); }
  for (const bad of [null, undefined, 5, {}, [], '', 'zzzzzzzz', '<b>x</b>', '0000000', 'zz!-0 a_']) { const v = CP.wearParse(bad); assert.equal(v.length, 8); v.forEach((n, i) => assert.ok(Number.isInteger(n) && n >= 0 && n < (i < 4 ? L[i] : CP.TINTS.length))); }
});

test('ทุกช่องมีไม่ใส่ ชื่อไม่ซ้ำ ชิ้นที่ล็อกเก็บเหรียญได้จริง', () => {
  const max = CP.MAPS.length * 3;
  for (const c of CP.WEAR) { assert.ok(c.items.some(i => i.id === 'none')); assert.equal(new Set(c.items.map(i => i.id)).size, c.items.length); assert.ok(c.items.every(i => !i.need || i.need <= max)); assert.ok(c.items.every(i => i.fixed || /^#/.test(i.c))); }
});

test('สุ่มชุดไม่หยิบของที่ยังไม่มี', () => {
  for (let n = 0; n < 400; n++) CP.wearParse(CP.wearRoll()).slice(0, 4).forEach((i, c) => { const it = CP.WEAR[c].items[i]; assert.ok(!it.need && !it.cost && !it.by); });
});
