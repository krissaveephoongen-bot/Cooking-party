// บังคับอัปเดต: โหลดใหม่เมื่อมีรุ่นใหม่ ไม่ตัดจบรอบ และไม่โหลดวน
const test = require('node:test'), assert = require('node:assert'); require('../js/simver.js'); require('../js/update.js'); const CP = globalThis.CP;
function rig(o = {}) {
  const s = { ver: 'a', sim: CP.SIM, safe: true, seen: 0, shown: 0, stuck: 0, box: null, net: true, ...o };
  s.up = CP.Updater({ ask: async () => { if (!s.net) throw new Error('net'); return s.none ? null : { ver: s.ver, sim: s.sim }; }, safe: () => s.safe, show: () => { s.shown = 1; }, hide: () => { s.shown = 0; }, reload: () => { s.seen++; }, stuck: () => { s.stuck++; }, box: { get: () => s.box, set: v => { s.box = v; } } });
  s.run = sec => { for (let t = 0; t < sec; t += 0.5) s.up.tick(0.5); }; return s;
}
test('รุ่นเดิมไม่โหลดใหม่ รุ่นใหม่ขึ้นป้ายแล้วโหลดครั้งเดียว', async () => {
  const s = rig(); await s.up.check(); await s.up.check(); s.run(20); assert.equal(s.seen, 0);
  s.ver = 'b'; await s.up.check(); s.run(1); assert.equal(s.shown, 1); assert.equal(s.seen, 0); s.run(20); assert.equal(s.seen, 1);
});
test('เล่นอยู่จะรอจนจบ และซ่อนป้ายถ้าเริ่มเล่นระหว่างนับ', async () => {
  const s = rig({ safe: false }); await s.up.check(); s.ver = 'b'; await s.up.check(); s.run(300); assert.equal(s.seen + s.shown, 0);
  s.safe = true; s.run(1); s.safe = false; s.run(5); assert.equal(s.shown, 0); assert.equal(s.seen, 0); s.safe = true; s.run(4); assert.equal(s.seen, 1);
});
test('กติกาไม่ตรงโหลดทันที แต่ถ้าโหลดแล้วยังเก่าอยู่จะไม่วน', async () => {
  const s = rig({ sim: 'new' }); await s.up.check(); s.run(5); assert.equal(s.seen, 1);
  const t = rig({ sim: 'new', box: s.box }); await t.up.check(); t.run(300); assert.equal(t.seen, 0); assert.equal(t.stuck, 1);
});
test('ถามซ้ำเองทุกสองนาที และเน็ตหลุดหรือไม่มีเซิร์ฟเวอร์ก็เล่นต่อได้', async () => {
  const s = rig(); await s.up.check(); s.ver = 'b'; s.net = false; s.run(121); await new Promise(setImmediate); assert.equal(s.up.due, false); s.net = true; s.run(121); await new Promise(setImmediate); assert.equal(s.up.due, true);
  const n = rig({ none: true }); await n.up.check(); n.run(10); assert.equal(n.seen, 0);
});
test('/api/ver ตอบรุ่นที่ขึ้นเว็บโดยไม่ต้องมีฐานข้อมูล', async () => {
  const api = require('../api/[op].js'), out = {}, res = { setHeader() {}, status(n) { out.n = n; return this; }, json(b) { out.b = b; } }; process.env.VERCEL_DEPLOYMENT_ID = 'dpl_x';
  await api({ method: 'POST', headers: { 'content-type': 'application/json' }, query: { op: 'ver' } }, res); delete process.env.VERCEL_DEPLOYMENT_ID; assert.deepEqual(out, { n: 200, b: { ver: 'dpl_x', sim: CP.SIM } });
});
