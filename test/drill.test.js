const test = require('node:test'), assert = require('node:assert');
for (const f of ['fmath', 'data', 'sim', 'prank', 'bot', 'tale', 'tale2', 'story', 'fashion', 'bag', 'coach', 'drill']) require(`../js/${f}.js`);
const DT = 1 / 60, mk = () => { const c = CP.Drill.stage(); return [new CP.World({ map: c.map, duration: c.duration, prank: true, players: [{ animal: 0, team: 0, ctrl: 'p1' }, { animal: 1, team: 1, ctrl: 'bot' }] }), new CP.Drill()]; };
// เล่นตามที่แถบบอก: late = วินาทีที่ใช้คิดก่อนกด
function play(late, until = 4, max = 240) {
  const [w, d] = mk(), p = w.players[0]; let held = 0, was = '', t = 0; p.bot = {};
  for (; t < max && !w.over && d.at < until; t += DT) {
    const c = d.tip(w), q = w.players[1]; let i = {}; const k = c ? c.text : ''; held = k === was ? held + DT : 0; was = k;
    if (d.at === 0) { i = CP.botGo ? CP.botGo(w, p, q) : { x: q.x - p.x, z: q.z - p.z }; const n = Math.hypot(i.x, i.z) || 1; i = { x: i.x / n, z: i.z / n }; if (c && c.key === 'dash') i.dash = held > late; }
    else if (d.at < 3) { if (c && c.key === 'prank') i.prank = held > late; if (c && c.key === 'dash') i.dash = held > late; }
    else i = CP.botInput(w, p, DT);
    if (d.at === 0) { const blocked = Math.hypot(p.vx, p.vz) < 0.4 && t > 1; if (blocked) i.z = Math.floor(t) % 2 ? 1 : -1; }
    d.step(w, DT, [i, {}]); w.events.length = 0;
  } return { w, d, t };
}
test('ทำตามแถบแล้วผ่านครบสี่ขั้น และไม่นานเกินไป', () => { const { w, d, t } = play(0.3); assert.ok(d.done && w.won, `ค้างขั้น ${d.at}`); assert.ok(t < 90, t + ''); assert.ok(w.rush && w.score[0] > 0); assert.equal(w.players[1].stat.bonk, 0); });
test('คนกดช้าก็ผ่านขั้นหลบได้ เพราะช่วงหลบกว้างขึ้นเมื่อพลาด', () => { const { d } = play(1.0, 3); assert.ok(d.at === 3, 'ขั้น ' + d.at); assert.ok(d.miss > 0 && d.miss < 5, d.miss + ''); });
test('ยืนเฉยๆ นานแค่ไหนก็ไม่แพ้และไม่ผ่านเอง', () => { const [w, d] = mk(); for (let i = 0; i < 60 * 150; i++) { d.step(w, DT, [{}, {}]); w.events.length = 0; } assert.equal(d.at, 0); assert.ok(!w.over && w.orders.length > 0); });
test('ผลบทฝึกเก็บในกระเป๋า รวมสองเครื่องแล้วไม่หาย และไม่ได้กระดุม', () => { const b = new CP.Bag({ got: { 'd:duel': 1, 'd:x': 1 } }); assert.deepEqual(b.got, { 'd:duel': 1 }); assert.ok(CP.Bag.merge({}, b.save()).got['d:duel']); assert.equal(b.pay('d:duel'), 0); });
