const test = require('node:test'), assert = require('node:assert');
for (const f of ['data', 'sim', 'menu']) require(`../js/${f}.js`);

test('คลังภาพ 2D วาดได้ครบทุกภาพ', () => {
  assert.equal(CP.MENU.length, 61); assert.equal(new Set(CP.MENU.map(m => m[0])).size, 61);
  for (const m of CP.MENU) assert.match(CP.menuSvg(m), /^<svg[^]*<\/svg>$/, m[0]);
});

test('ทุกเมนูมีโอกาสออก ช่วงต้นเกมเป็นจานง่าย', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const w = new CP.World({ seed, players: [] });
    while (!w.over) { w.step(1 / 10, []); if (w.t < 15) assert.ok(w.orders.every(o => o.r.pts <= 60)); for (const o of w.orders) seen.add(o.r.id); }
  }
  assert.equal(seen.size, CP.RECIPES.length);
});

test('จานที่โต๊ะจัดจานวางทิ้งไว้ได้ ไม่ไหม้', () => {
  const w = new CP.World({ players: [] }), s = w.st.find(s => s.method === 'set');
  for (const i of ['rice', 'nori', 'shrimp']) w.add(s, w.ing(i, { i: 0 }), null);
  for (let i = 0; i < 400; i++) w.step(1 / 10, []); assert.equal(CP.phase(s), 'done'); assert.equal(s.dish.id, 'sushi');
});
