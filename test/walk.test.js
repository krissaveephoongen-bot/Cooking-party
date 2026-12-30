const test = require('node:test'), assert = require('node:assert'); require('../js/walk.js');
const box = (x0, z0, x1, z1, y0 = 0, y1 = 1) => { const P = [], q = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d); q([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]); for (const [a, b, c, d] of [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]]) q([a, y0, b], [c, y0, d], [c, y1, d], [a, y1, b]); return P; };
const make = (...B) => { const g = new CP.WalkGrid(-5, -5, 5, 5), s = new Set(); for (const b of B) g.cells(b, 0.32, 1.6, s); return g.build([[-4, -4, 4, 4]], s, 0.4, [0, 3]); };
test('เดินไม่ออกนอกเขต', () => { const g = make(); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]]) { let p = [0, 3]; for (let i = 0; i < 400; i++) p = g.step(...p, x * 0.06, z * 0.06); assert.ok(Math.abs(p[0]) <= 4.05 && Math.abs(p[1]) <= 4.05, p + ''); } });
test('ของขวางทาง ไถลตามขอบได้ และก้าวใหญ่ไม่ทะลุ', () => { const g = make(box(-1, -1, 1, 1)); assert.ok(!g.free(0, 0)); let p = [0, 3]; for (let i = 0; i < 200; i++) p = g.step(...p, 0, -0.06); assert.ok(p[1] > 1.35); const q = g.step(0, 3, 0, -6); assert.ok(q[1] > 1.35); let r = [0, 1.5]; for (let i = 0; i < 100; i++) r = g.step(...r, 0.05, -0.05); assert.ok(r[0] > 3); });
test('พื้นเตี้ยกับของเหนือหัวไม่ขวาง', () => { const g = make(box(-3, -3, 3, 2, 0, 0.1), box(-3, -3, 3, 2, 2.4, 3)); assert.ok(g.free(0, 0)); });
test('แตะหลังของ เดินอ้อมไปถึง แตะบนของหยุดข้าง ๆ ช่องปิดตายเข้าไม่ได้', () => {
  const g = make(box(-3, -0.2, 3, 0.2)), P = g.path(0, 3, 0, -3); assert.ok(P.length > 1); let a = [0, 3]; for (const b of P) { assert.ok(g.clear(...a, ...b) || Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.3, a + '>' + b); a = b; } assert.ok(Math.hypot(a[0], a[1] + 3) < 0.15);
  const e = g.path(0, 3, 0, 0.05).pop(); assert.ok(g.free(...e) && e[1] < 1.2); const c = make(box(-4.5, -1.2, 4.5, -1)); assert.ok(!c.free(0, -3)); assert.ok(c.free(0, 3));
});
