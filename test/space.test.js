// ระยะห่างในครัว: เตา เขียง ชั้นปรุงรส ลัง และจาน ต้องมีช่องคั่น จะได้หยิบไม่พลาด
const test = require('node:test'), assert = require('node:assert'); for (const f of ['fmath', 'data', 'sim', 'bot', 'tale', 'tale2', 'story']) require('../js/' + f + '.js'); const CP = globalThis.CP;
const used = c => c && !'.~#'.includes(c), pairs = g => g.flatMap((r, z) => [...r].flatMap((c, x) => used(c) ? [[1, 0], [0, 1]].map(([a, b]) => (g[z + b] || [])[x + a]).filter(used).map(d => c + d) : []));
test('ภารกิจทุกด่านมีช่องคั่น เหลือชิดกันได้ไม่เกินข้างละคู่ และรวมกันไม่เกิน 5 ด่าน', () => { let n = 0; for (const q of CP.MISSIONS) { const p = pairs(CP.questStage(q).grid); if (p.length) n++; assert.ok(p.length <= 2, `ภารกิจ ${q.n} ${p}`); } assert.ok(n <= 5, 'ติดกัน ' + n); });
test('รอบสุ่มสามจานของทุกครัวไม่มีของชิดกันเกินข้างละคู่', () => { CP.MAPS.forEach((m, i) => { for (let k = 0; k < 12; k++) { const L = CP.roundMenu(i, () => 0, () => (k * 0.37) % 1); assert.ok(pairs(CP.focusStage(i, L).grid).length <= 2, m.id); } }); });
test('ย้ายที่แล้วของครบ สมมาตร เดินถึงทุกชิ้น และผลเหมือนเดิมทุกครั้ง', () => {
  let seed = 9; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let n = 0; n < 70; n++) {
    const i = n % CP.MAPS.length, menu = CP.rollMenu(rnd), s = CP.buildStage(i, menu), g = s.grid; assert.deepEqual(CP.buildStage(i, menu).grid, g); assert.ok(g.every(r => r.length === 17 && r === [...r].reverse().join('')));
    for (const c of 'CPDT') assert.ok(g.join('').includes(c), s.key + c); for (const c of Object.keys(CP.CRATES)) assert.equal(g.join('').includes(c), menu.some(r => r.need.includes(CP.CRATES[c])), s.key + c);
    g.forEach((r, z) => [...r].forEach((c, x) => { if (used(c)) assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => (g[z + b] || [])[x + a] === '.'), `${s.key} ${c} ${x},${z}`); }));
  }
});
