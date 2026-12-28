const test = require('node:test'), assert = require('node:assert');
for (const f of ['data', 'sim', 'net', 'menu']) require(`../js/${f}.js`);
const set = a => [...a].sort().join();

test('สูตรทุกเมนูทำได้จริงและมีภาพ', () => {
  assert.equal(CP.RECIPES.length, 25);
  assert.equal(new Set(CP.RECIPES.map(r => set(r.need))).size, 25, 'ชุดวัตถุดิบซ้ำ');
  for (const r of CP.RECIPES) {
    assert.ok(r.need.length >= 2 && r.need.length <= 4 && r.need.every(i => CP.INGS[i]), r.id);
    const m = CP.MENU.find(m => m[0] === r.id); assert.ok(m, 'ไม่มีภาพ ' + r.id); assert.equal(m[1], r.name); assert.equal(set(m[2]), set(r.need));
    assert.match(CP.menuImg(r.id), /^data:image\/svg/);
    r.need.forEach((_, k) => { const on = []; for (const i of [...r.need.slice(k), ...r.need.slice(0, k)]) { assert.ok(CP.canPlate(on, i), r.id); on.push(i); } assert.ok(CP.complete(on, r)); });
  }
});

test('จานใหญ่ไม่มาช่วงต้นเกม และมาทีละใบ', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const w = new CP.World({ seed, players: [] });
    while (!w.over) {
      w.step(1 / 10, []); const big = w.orders.filter(o => o.r.need.length === 4);
      assert.ok(big.length <= 1); if (w.t < 40) assert.equal(big.length, 0); if (w.t < 15) assert.ok(w.orders.every(o => o.r.pts <= 60));
      for (const o of w.orders) { seen.add(o.r.id); assert.equal(o.max, CP.orderTime(o.r)); }
    }
  }
  assert.equal(seen.size, 25, 'ทุกเมนูต้องมีโอกาสออก');
});
