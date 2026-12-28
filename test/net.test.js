const test = require('node:test'), assert = require('node:assert');
for (const f of ['data', 'sim', 'bot', 'net']) require(`../js/${f}.js`);
const DT = 1 / 120, players = [0, 1, 2, 3].map(i => ({ animal: i, team: i >> 1, ctrl: 'bot' }));

test('สถานะเกมส่งไปกลับตรงกัน และไม่เกินเพดานของห้อง', () => {
  const w = new CP.World({ map: 0, level: 2, seed: 5, players }), g = new CP.World({ map: 0, players });
  let ev = [], seq = 0, seen = 0, max = 0, heard = 0, sent = 0;
  for (let n = 0; !w.over; n++) {
    w.step(DT, w.players.map(p => CP.botInput(w, p, DT))); for (const e of w.events.splice(0)) { ev.push([++seq, e]); sent++; } ev = ev.slice(-24);
    if (n % 6 && !w.over) continue;
    const msg = JSON.parse(JSON.stringify(CP.net.fit({ h: 1, l: 'ก'.repeat(120), g: CP.net.encode(w, ev, [1.7e12, 0, 0, 0]) }))); max = Math.max(max, CP.net.bytes(msg));
    seen = CP.net.decode(g, msg.g, seen); heard += g.events.length;
    assert.deepEqual(g.score, w.score); assert.deepEqual(g.orders.map(o => o.r.id), w.orders.map(o => o.r.id));
    w.st.forEach((s, i) => assert.equal(s.item && CP_key(s.item), g.st[i].item && CP_key(g.st[i].item)));
    w.players.forEach((p, i) => { assert.equal(p.hold && CP_key(p.hold), g.players[i].hold && CP_key(g.players[i].hold)); assert.equal(p.ko, g.players[i].ko); assert.equal(p.heldBy && p.heldBy.i, g.players[i].heldBy && g.players[i].heldBy.i); });
  }
  assert.ok(max < CP.net.LIMIT, 'ใหญ่สุด ' + max); assert.equal(heard, sent); assert.deepEqual(g.players.map(p => p.stat), w.players.map(p => p.stat));
  console.log('ก้อนใหญ่สุด', max, 'ไบต์');
});
const CP_key = it => it.kind === 'plate' ? 'P' + it.on : [it.ing, it.burnt, it.cooked].join();

test('ก้อนที่ใหญ่เกินถูกตัดให้พอดี', () => {
  const w = new CP.World({ map: 0, players }); for (let i = 0; i < 60; i++) w.addLoose(w.ing('meat', w.players[0]), 5, 0.1, 5);
  const ev = Array.from({ length: 24 }, (_, i) => [i + 1e6, { type: 'chop', x: 12.5, z: 9.5, ing: 'meat' }]);
  assert.ok(CP.net.bytes(CP.net.fit({ l: 'ก'.repeat(900), g: CP.net.encode(w, ev) })) <= CP.net.LIMIT);
});

test('ปุ่มกดแบบตัวนับ: ไม่หาย ไม่ซ้ำ และทนข้อมูลเสีย', () => {
  const rec = { data: { i: [100, 0, 0, 0, 0] } }; CP.net.remoteInput(rec);
  rec.data = { i: [0, 0, 0, 2, 1] }; const a = [1, 2, 3].map(() => CP.net.remoteInput(rec));
  assert.deepEqual(a.map(x => x.grab), [true, true, false]); assert.deepEqual(a.map(x => x.act), [true, false, false]);
  rec.data = { i: ['x', NaN, {}, null, 1e99] }; const b = CP.net.remoteInput(rec); assert.equal(b.x, 0); assert.equal(b.z, 0);
  assert.deepEqual(CP.net.remoteInput({ data: { i: 'boom' } }), {});
});
