const test = require('node:test'), assert = require('node:assert');
for (const f of ['fmath', 'data', 'sim', 'coach']) require(`../js/${f}.js`);
const DT = 1 / 120;
// เล่นตามที่ครูบอกอย่างเดียว ต้องทำจนเสิร์ฟได้ทุกเมนู
const follow = (o, r) => {
  const w = new CP.World({ seed: 1, players: [{ animal: 0, team: 0, ctrl: 'p1' }], ...o }), p = w.players[0], steps = new Set(); let last = '', stuck = 0;
  while (!w.over && w.t < 240) {
    if (r) w.orders = [{ id: 1, r, t: 80, max: 80 }]; const c = CP.coach(w, p); assert.ok(c, 'ครูต้องมีคำแนะนำเสมอ'); steps.add(c.step);
    const d = [[0, -1], [-1, 0], [1, 0], [0, 1]].find(([a, b]) => w.tile(c.x - a, c.z - b) === '.'); assert.ok(d, 'เดินไปถึง'); p.x = c.x - d[0]; p.z = c.z - d[1]; p.fx = d[0]; p.fz = d[1]; p.vx = p.vz = 0;
    const id = c.text + c.x + c.z; stuck = id === last ? stuck + 1 : 0; last = id; assert.ok(stuck < 60 * 20, `${r ? r.id : 'ฝึก'} ค้างที่: ${c.text}`);
    const t = p.target; void t; w.step(DT, [c.key === 'act' ? { held: true } : c.key ? { grab: stuck % 4 === 0 } : {}]); if (w.events.splice(0).some(e => e.type === 'served')) return { w, steps };
  }
  return { w, steps };
};
test('รอบฝึก: ทำตามครูแล้วผ่านครบทั้ง 6 ขั้น ไม่มีอุปสรรค', () => { const P = CP.practice(), { w, steps } = follow(P); assert.ok(w.won); assert.deepEqual([...steps].sort(), [0, 1, 2, 3, 4, 5]); assert.equal(CP.hazard(w), null); });
test('ครูสอนได้ครบทุกเมนู', () => { for (const r of CP.RECIPES) { const i = CP.MAPS.findIndex(m => m.menu.includes(r)), s = i < 0 ? CP.buildStage(0, [r]) : CP.focusStage(i, [r]), { w } = follow({ map: { ...s, hazard: null, wave: null } }, r); assert.ok(w.score[0] >= r.pts, r.id); } });
