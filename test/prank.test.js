// แกล้งกันเบา ๆ: ของไม่หล่น คะแนนไม่หาย ไม่ตกน้ำ หลบได้ มีเวลาพัก และปิดได้
const test = require('node:test'), assert = require('node:assert');
for (const f of ['fmath', 'data', 'sim', 'prank', 'bot', 'replay', 'net']) require(`../js/${f}.js`);
const DT = 1 / 120, P = [0, 1, 5, 3].map((animal, i) => ({ animal, team: i >> 1, ctrl: 'p' + i })), world = (o = {}) => new CP.World({ map: 0, players: P, duration: 180, prank: true, ...o });
const run = (w, s, inp = []) => { const ev = []; for (let i = 0; i < s / DT && !w.over; i++) { w.step(DT, i ? [] : inp); ev.push(...w.events.splice(0)); } return ev; };
const ready = (w, k, i = 0) => { w.players.forEach(p => { p.calm = 0; }); Object.assign(w.players[i], { juice: 1, trick: k }); };
const it = w => ({ id: w.nextId++, kind: 'ing', ing: 'tomato', chopped: false, chopP: 0, owner: 2 });

test('ปิดไว้ก็ไม่มีอะไรเปลี่ยน และภารกิจกับเล่นคนเดียวไม่มีการแกล้ง', () => {
  const w = world({ prank: false }); run(w, 40, [{ prank: true }]); assert.ok(!w.prankOk && w.players[0].juice === undefined);
  assert.ok(!world({ quest: { dishes: [CP.MAPS[0].menu[0]] } }).prankOk);
});
test('เกจเต็มแล้วได้ท่ามาหนึ่งท่า ใช้แล้วเริ่มใหม่', () => {
  const w = world(), ev = run(w, 26); assert.equal(ev.filter(e => e.type === 'ready').length, 4); assert.ok(w.players.every(p => p.trick >= 0));
  for (let i = 0; i < 2400 && (CP.sweep(w) || !w.prankOn(w.players[0])); i++) w.step(DT, []); // คลื่นกำลังมา ห้ามแกล้ง
  w.step(DT, [{ prank: true }]); assert.equal(w.players[0].juice, 0); assert.equal(w.tossed.length, 1); assert.equal(w.tossed[0].to.team, 1);
});
for (const k of [1, 2, 3]) test(`${CP.PRANKS[k].name}: ของในมือกับคะแนนอยู่ครบ แล้วหายเอง`, () => {
  const w = world(); w.score = [50, 70]; for (const q of w.players.slice(2)) q.hold = it(w); ready(w, k);
  const ev = run(w, 1.3, [{ prank: true }]), g = ev.find(e => e.type === 'gag'); assert.ok(g && g.p.team === 1 && g.p.gag.k === k); assert.deepEqual(w.score, [50, 70]); assert.ok(g.p.hold);
  assert.ok(g.p.calm > 8 && w.players[0].stat.prank === 1); run(w, CP.PRANKS[k].time); assert.equal(g.p.gag, null); assert.ok(g.p.hold);
  ready(w, 1); g.p.calm = 5; const o = w.players.find(q => q.team === 1 && q !== g.p); o.calm = 5; w.step(DT, [{ prank: true }]); assert.equal(w.tossed.length, 0); assert.equal(w.players[0].juice, 1); // ทุกคนยังพักอยู่ เกจไม่เสีย
});
test('พุ่งตอนของมาถึงหลบได้', () => {
  const w = world(); ready(w, 1); w.step(DT, [{ prank: true }]); const q = w.tossed[0].to; run(w, CP.PRANK.fly - 0.1); w.events.length = 0; const inp = []; inp[q.i] = { dash: true }; const ev = run(w, 0.3, inp); assert.ok(ev.some(e => e.type === 'dodge') && !q.gag);
});
test('เปลือกกล้วยวางบนพื้นว่างทุกด่าน เหยียบแล้วลื่นแต่ไม่ตกน้ำ', () => {
  let slips = 0;
  CP.MAPS.forEach((m, map) => { for (const [x, z] of m.grid.flatMap((r, z) => [...r].flatMap((c, x) => c === '.' ? [[x, z]] : []))) for (const [fx, fz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const w = world({ map }), q = w.players[2]; w.players.forEach(p => { p.calm = 0; }); if (w.players.some(p => p !== q && Math.hypot(p.x - x, p.z - z) < 1.2) || CP.sweep(w)) continue;
    Object.assign(q, { x, z, fx, fz, hold: it(w) }); w.peels.push({ x, z, t: 9, by: w.players[0] }); w.step(DT, []); if (!q.gag) continue; slips++; run(w, 1.2); assert.ok(!q.gone && q.hold && !q.gag, `${m.id} ${x},${z}`);
  } }); assert.ok(slips > 500, String(slips));
  CP.MAPS.forEach((m, map) => { const w = world({ map }); ready(w, 0); w.step(DT, [{ prank: true }]); if (!w.tossed.length) return; const q = w.tossed[0].to; run(w, 1.3); assert.ok(w.peels.length === 1 && w.tile(w.peels[0].x, w.peels[0].z) === '.', m.id); assert.ok(!q.gag); });
});
test('บอทแกล้งกันจนจบเกม เล่นซ้ำบนเซิร์ฟเวอร์ได้คะแนนเท่ากัน', () => {
  for (const map of [0, 6]) {
    const spec = { map, level: 1, seed: 7, duration: 180, prank: true, players: P.map((p, i) => ({ ...p, ctrl: i ? 'bot' : 'p1' })) }, w = new CP.World(spec), log = []; w.players[0].bot = null; let n = 0;
    while (!w.over) { const inp = w.players.map(p => p.bot ? CP.botInput(w, p, DT) : CP.tidy({ x: Math.sin(w.t), z: Math.cos(w.t * 0.7), prank: Math.floor(w.t / DT) % 240 === 0 })); CP.logPut(log, inp[0]); w.step(DT, inp); n += w.events.filter(e => e.type === 'prank').length; w.events.length = 0; }
    const r = CP.replay(spec, [log, null, null, null]); assert.ok(r.w, r.bad); assert.deepEqual(r.w.score, w.score); assert.deepEqual(r.w.players.map(p => p.stat.prank), w.players.map(p => p.stat.prank)); assert.ok(n > 5, String(n)); assert.ok(w.score[1] > 0);
    console.log(CP.MAPS[map].id, 'แกล้ง', n, 'ครั้ง โดน', w.players.reduce((a, p) => a + p.stat.prank, 0), 'คะแนน', w.score.join(':'));
  }
});
test('ส่งออนไลน์ครบ และข้อมูลเสียจากเครื่องอื่นไม่ทำให้พัง', () => {
  const N = CP.net, a = world(), b = world(); ready(a, 2); a.step(DT, [{ prank: true }]); a.peels.push({ x: 4, z: 5, t: 5, by: a.players[1] }); let ev = a.events.splice(0).map((e, i) => [i + 1, e]);
  N.decode(b, JSON.parse(JSON.stringify(N.encode(a, ev))), 0); assert.equal(b.tossed[0].to.i, a.tossed[0].to.i); assert.equal(b.peels.length, 1); assert.equal(b.events.find(e => e.type === 'prank').k, 2);
  ev = run(a, 1.2).map((e, i) => [i + 9, e]); N.decode(b, JSON.parse(JSON.stringify(N.encode(a, ev))), 8); const g = b.events.find(e => e.type === 'gag'); assert.ok(g && g.k === 2 && g.p.gag.k === 2);
  const bad = N.encode(a, []); Object.assign(bad, { q: [['x', 99, 77, 'z'], null, 5], u: [[99, 99, -4, 'q'], 3], b: 'no' }); N.decode(b, bad, 99); assert.ok(CP.PRANKS[b.tossed[0].k] && b.tossed[0].to);
  const rec = { data: { i: [0, 0, 0, 0, 0, 0, 0, 0] } }; N.remoteInput(rec); rec.data.i[7] = 1; assert.equal(N.remoteInput(rec).prank, true); assert.equal(N.remoteInput(rec).prank, false);
});
