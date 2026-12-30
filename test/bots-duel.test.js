// 1 ต่อ 1: บอทตัวเดียวต่อฝั่งเล่นจบ เสิร์ฟได้ทุกครัว และเกิดใหม่คนละฝั่ง
const test = require('node:test'), assert = require('node:assert');
require('../js/data.js'); require('../js/sim.js'); require('../js/bot.js'); const DT = 1 / 120;
for (const [map, M] of CP.MAPS.entries()) test(`1 ต่อ 1: ${M.name}`, () => {
  let sum = [0, 0]; for (let seed = 1; seed <= 2; seed++) {
    const w = new CP.World({ map, level: 1, seed, players: [0, 1].map(i => ({ animal: i, team: i, ctrl: 'bot' })) }); assert.ok(w.players[0].x < 8 && w.players[1].x > 8);
    while (!w.over) { w.step(DT, w.players.map(p => CP.botInput(w, p, DT))); w.events.length = 0; } sum = sum.map((v, i) => v + w.score[i]);
  }
  assert.ok(sum[0] > 0 && sum[1] > 0, sum.join(':')); console.log(M.id, sum.map(v => v / 2).join(' : '));
});
