const test = require('node:test'), assert = require('node:assert');
for (const f of ['data', 'sim', 'bot', 'net']) require(`../js/${f}.js`);
const DT = 1 / 120, players = [0, 1, 2, 3].map(i => ({ animal: i, team: i >> 1, ctrl: 'bot' }));

for (const map of [0, 2, 4]) test('สถานะเกมส่งไปกลับตรงกัน และไม่เกินเพดานของห้อง: ' + CP.MAPS[map].name, () => {
  const w = new CP.World({ map, level: 2, seed: 5, players }), g = new CP.World({ map, players });
  let ev = [], seq = 0, seen = 0, max = 0, heard = 0, sent = 0;
  for (let n = 0; !w.over; n++) {
    w.step(DT, w.players.map(p => CP.botInput(w, p, DT))); for (const e of w.events.splice(0)) { ev.push([++seq, e]); sent++; } ev = ev.slice(-24);
    if (n % 6 && !w.over) continue;
    const msg = JSON.parse(JSON.stringify(CP.net.fit({ h: 1, l: 'ก'.repeat(120), g: CP.net.encode(w, ev, [1.7e12, 0, 0, 0]) }))); max = Math.max(max, CP.net.bytes(msg));
    seen = CP.net.decode(g, msg.g, seen); heard += g.events.length;
    assert.deepEqual(g.score, w.score); assert.deepEqual(g.orders.map(o => o.r.id), w.orders.map(o => o.r.id));
    w.st.forEach((s, i) => assert.equal(s.item && CP_key(s.item), g.st[i].item && CP_key(g.st[i].item)));
    w.st.forEach((s, i) => { if (s.type === 'cook') { assert.deepEqual(s.in, g.st[i].in); assert.equal(CP.phase(s), CP.phase(g.st[i])); } });
    w.players.forEach((p, i) => { assert.equal(p.stirring, g.players[i].stirring); assert.equal(p.hold && CP_key(p.hold), g.players[i].hold && CP_key(g.players[i].hold)); assert.equal(p.ko, g.players[i].ko); assert.equal(p.heldBy && p.heldBy.i, g.players[i].heldBy && g.players[i].heldBy.i); });
  }
  assert.ok(max < CP.net.LIMIT, 'ใหญ่สุด ' + max); assert.equal(heard, sent); assert.deepEqual(g.players.map(p => p.stat), w.players.map(p => p.stat));
  console.log('ก้อนใหญ่สุด', max, 'ไบต์');
});
const CP_key = it => it.kind === 'plate' ? 'P' + it.dish : [it.ing, it.burnt, it.chopped].join();

test('ก้อนที่ใหญ่เกินถูกตัดให้พอดี', () => {
  const w = new CP.World({ map: 0, players }); for (let i = 0; i < 60; i++) w.addLoose(w.ing('meat', w.players[0]), 5, 0.1, 5);
  const ev = Array.from({ length: 24 }, (_, i) => [i + 1e6, { type: 'chop', x: 12.5, z: 9.5, ing: 'meat' }]);
  assert.ok(CP.net.bytes(CP.net.fit({ l: 'ก'.repeat(900), g: CP.net.encode(w, ev) })) <= CP.net.LIMIT);
});

test('ปุ่มกดแบบตัวนับ: ไม่หาย ไม่ซ้ำ และทนข้อมูลเสีย', () => {
  const rec = { data: { i: [100, 0, 0, 0, 0] } }; CP.net.remoteInput(rec);
  rec.data = { i: [0, 0, 0, 2, 1] }; const a = [1, 2, 3].map(() => CP.net.remoteInput(rec));
  assert.deepEqual(a.map(x => x.grab), [true, true, false]); assert.deepEqual(a.map(x => x.act), [true, false, false]);
  rec.data = { i: [0, 0, 0, 2, 1, 99, 1] }; assert.deepEqual([1, 2].map(() => CP.net.remoteInput(rec).dash), [true, false]); // ปุ่มพุ่งชนแยก
  rec.data = { i: ['x', NaN, {}, null, 1e99] }; const b = CP.net.remoteInput(rec); assert.equal(b.x, 0); assert.equal(b.z, 0);
  assert.deepEqual(CP.net.remoteInput({ data: { i: 'boom' } }), {});
});

test('เหตุการณ์ทำอาหารส่งชื่อเมนูและวิธีทำไปถึงผู้เล่นที่เข้าห้อง', () => {
  const w = new CP.World({ map: 0, players }), g = new CP.World({ map: 0, players });
  CP.RECIPES.forEach((r, i) => {
    const ev = [['start', { r }], ['stir', { m: r.m }], ['cooked', { r }], ['served', { o: { r }, pts: 100 + i * 41, team: i & 1, p: w.players[i % 4] }]].map(([type, o], k) => [i * 4 + k + 1, { type, x: 1, z: 2, ...o }]);
    CP.net.decode(g, JSON.parse(JSON.stringify(CP.net.encode(w, ev))), i * 4); const [a, b, c, d] = g.events;
    assert.equal(a.r, r); assert.equal(b.m, r.m); assert.equal(c.r, r); assert.equal(d.o.r, r); assert.equal(d.pts, 100 + i * 41); assert.equal(d.team, i & 1);
  });
});
