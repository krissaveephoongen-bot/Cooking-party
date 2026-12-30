const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const H = {}, pads = []; globalThis.addEventListener = (n, f) => (H[n] = H[n] || []).push(f); Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => pads }, configurable: true }); require('../js/input.js'); const I = CP.input; I.active = true;
const fire = (n, code) => (H[n] || []).forEach(f => f({ code, preventDefault() {}, target: {} })), src = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('เครื่องละหนึ่งคน: WASD กับลูกศรคุมตัวเดียวกัน', () => { for (const k of ['KeyD', 'ArrowRight']) { fire('keydown', k); assert.equal(I.read().x, 1); fire('keyup', k); } fire('keydown', 'KeyF'); assert.ok(I.read().grab); I.clear(); fire('keyup', 'KeyF'); assert.ok(!I.read().grab); });
test('จอยทุกตัวคุมผู้เล่นคนเดียวกัน กดค้างไม่นับซ้ำ', () => {
  const g = (i, x, on = []) => ({ connected: true, index: i, axes: [x, 0, 0, 0], buttons: Array.from({ length: 16 }, (_, k) => ({ pressed: on.includes(k) })) });
  pads.push(g(0, 0), g(1, 1, [0, 2])); I.poll(); let o = I.read(); assert.equal(o.x, 1); assert.ok(o.grab && o.act && o.held && I.pad); I.clear(); I.poll(); o = I.read(); assert.ok(!o.grab && !o.act && o.held); pads.length = 0; I.poll(); o = I.read(); assert.equal(o.x, 0); assert.ok(!o.held);
});
test('ไม่มีผู้เล่น 2 บนเครื่องเดียวเหลืออยู่ในเกม', () => { for (const f of ['js/main.js', 'js/input.js', 'index.html', 'README.md']) assert.doesNotMatch(src(f), /ผู้เล่น 2|'p2'|เครื่องเดียวกัน/, f); });
