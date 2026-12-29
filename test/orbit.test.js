const test = require('node:test'), assert = require('node:assert');
const H = {}; globalThis.addEventListener = (n, f) => (H[n] = H[n] || []).push(f); let freed = 0; globalThis.CP = { input: { look: [0, 0, false], freeStick() { freed++; } } }; require('../js/orbit.js');
const make = () => { for (const k in H) delete H[k]; const view = { user: { yaw: 0, zoom: 1, up: 0 }, orb: { yaw: 0, zoom: 1, up: 0 } }, s = { on: true }; return { view, s, o: CP.Orbit({ view, on: () => s.on, changed() {} }) }; };
const fire = (n, e) => { let stop = false; const ev = { target: {}, preventDefault() { stop = true; }, ...e }; (H[n] || []).forEach(f => f(ev)); return stop; }, T = (n, id, x, y, stick) => fire(n, { pointerType: 'touch', pointerId: id, clientX: x, clientY: y, target: stick ? { id: 'zone' } : {} }), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' ≠ ' + b);
test('ซูมมีขอบเขต และไม่ทำงานนอกตอนเล่น', () => {
  const { view, s, o } = make(); assert.ok(fire('wheel', { deltaY: -100, deltaMode: 0 })); assert.ok(view.user.zoom > 1); assert.ok(o.moved); for (let i = 0; i < 99; i++) fire('wheel', { deltaY: -100, deltaMode: 0 }); near(view.user.zoom, 3); for (let i = 0; i < 99; i++) fire('wheel', { deltaY: 100, deltaMode: 0 }); near(view.user.zoom, 0.6);
  o.reset(); assert.ok(!o.moved); s.on = false; assert.ok(!fire('wheel', { deltaY: -100, deltaMode: 0 })); T('pointerdown', 1, 0, 0); T('pointermove', 1, 90, 0); near(view.user.zoom, 1); near(view.user.yaw, 0);
});
test('สองนิ้ว: กางเท่าไรซูมเท่านั้น บิดตามเข็มฉากหมุนตามเข็ม', () => {
  const { view } = make(); T('pointerdown', 1, 100, 100); T('pointerdown', 2, 200, 100); T('pointermove', 2, 250, 100); near(view.user.zoom, 1.5); T('pointerup', 1); T('pointerup', 2);
  T('pointerdown', 1, 100, 100); T('pointerdown', 2, 200, 100); T('pointermove', 2, 100, 200); near(view.user.yaw, Math.PI / 2); near(view.user.zoom, 1.5);
});
test('วงล้อเดินไม่ขยับกล้อง แต่สองนิ้วแตะพร้อมกันยังซูมได้', () => {
  const { view } = make(), now = performance.now; let t = 0; performance.now = () => t; try {
    T('pointerdown', 1, 50, 300, true); T('pointermove', 1, 90, 300, true); near(view.user.yaw, 0); t = 900; T('pointerdown', 2, 400, 100); T('pointermove', 2, 420, 100); T('pointermove', 2, 430, 100); assert.ok(view.user.yaw < 0); near(view.user.zoom, 1); assert.equal(freed, 0); T('pointerup', 1); T('pointerup', 2);
    T('pointerdown', 3, 100, 300, true); T('pointerdown', 4, 300, 300); assert.equal(freed, 1); T('pointermove', 4, 500, 300); near(view.user.zoom, 2);
  } finally { performance.now = now; }
});
test('หมุนครบรอบแล้วคืนมุม ไม่ม้วนกลับหลายรอบ', () => { const { view, o } = make(); view.user.yaw = view.orb.yaw = Math.PI * 4 + 0.3; o.reset(); near(view.orb.yaw, 0.3); near(view.user.yaw, 0); });
