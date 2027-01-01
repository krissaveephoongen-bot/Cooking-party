// ใช้ร่วมกันโดย bots-*.test.js (แยกไฟล์ตามด่านเพื่อให้ node --test รันขนานกัน)
const test = require('node:test'), assert = require('node:assert');
require('../js/data.js'); require('../js/sim.js'); require('../js/bot.js');
const DT = 1 / 120;
module.exports = (map, n = 4) => CP.LEVELS.forEach((lv, level) => test(`บอทเล่นจบเกมและเสิร์ฟได้: ${CP.MAPS[map].name} / ${lv.name}${n > 4 ? ' / ' + n + ' คน' : ''}`, () => {
  const tot = [0, 0], N = 4; let served = 0, fell = 0, ko = 0, bonk = 0;
  for (let seed = 1; seed <= N; seed++) {
    const w = new CP.World({ map, level, seed, players: Array.from({ length: n }, (_, i) => ({ animal: [0, 1, 0, 1, 2, 3, 2, 3][i], team: n > 4 ? i >> 2 : i >> 1, ctrl: 'bot' })) });
    while (!w.over) {
      w.step(DT, w.players.map(p => CP.botInput(w, p, DT)));
      for (const p of w.players) assert.ok(Number.isFinite(p.x + p.z + p.y + p.fx));
      w.events.length = 0;
    }
    for (const p of w.players) { served += p.stat.served; fell += p.stat.fell; ko += p.stat.ko; bonk += p.stat.bonk; }
    assert.ok(w.score[0] > 0 && w.score[1] > 0, `seed${seed} ${w.score}`);
    tot[0] += w.score[0]; tot[1] += w.score[1];
  }
  console.log(CP.MAPS[map].id, lv.name, 'คะแนนเฉลี่ย', tot.map(x => x / N).join(' : '), '| ต่อเกม: จาน', served / N, 'ชน', bonk / N, 'KO', ko / N, 'ตกน้ำ', fell / N);
}));
