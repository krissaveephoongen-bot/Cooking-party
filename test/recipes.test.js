const test = require('node:test'), assert = require('node:assert');
for (const f of ['data', 'sim', 'menu']) require(`../js/${f}.js`);

test('คลังภาพ 2D วาดได้ครบทุกภาพ', () => {
  assert.equal(CP.MENU.length, 81); assert.equal(new Set(CP.MENU.map(m => m[0])).size, 81);
  for (const m of CP.MENU) assert.match(CP.menuSvg(m), /^<svg[^]*<\/svg>$/, m[0]);
});

test('แต่ละฉากออกเฉพาะเมนูของตัวเองครบทุกจาน และทุกจานมีฉาก', () => {
  assert.deepEqual(CP.MAPS.filter(m => !m.reuse).flatMap(m => m.menu.map(r => r.id)).sort(), CP.RECIPES.filter(r => !r.guest).map(r => r.id).sort());
  CP.MAPS.forEach((m, map) => {
    const seen = new Set();
    for (let seed = 1; seed <= 12; seed++) {
      const w = new CP.World({ map, seed, players: [] });
      while (!w.over) { w.step(1 / 10, []); if (w.t < 15) assert.ok(w.orders.every(o => o.r.pts <= 60)); for (const o of w.orders) seen.add(o.r); }
    }
    assert.deepEqual(new Set(m.menu), seen, m.id);
  });
});

test('จานที่โต๊ะจัดจานวางทิ้งไว้ได้ ไม่ไหม้', () => {
  const w = new CP.World({ map: 3, players: [] }), s = w.st.find(s => s.method === 'set');
  for (const i of ['rice', 'nori', 'shrimp']) w.add(s, w.ing(i, { i: 0 }), null); s.sea = true;
  for (let i = 0; i < 400; i++) w.step(1 / 10, []); assert.equal(CP.phase(s), 'done'); assert.equal(s.dish.id, 'sushi');
});

test('เดินไปถึงเตา เขียง และลังทุกใบ ทุกสนาม และแต่ละทีมมีเตาครบตามเมนู', () => {
  CP.MAPS.forEach((m, map) => {
    const w = new CP.World({ map, players: [] }), D = [[1, 0], [-1, 0], [0, 1], [0, -1]], q = [w.freeNear(2, 3)], seen = new Set([q[0] + '']);
    while (q.length) { const [x, z] = q.pop(); for (const [a, b] of D) { const k = [x + a, z + b]; if (w.tile(...k) === '.' && !seen.has(k + '')) { seen.add(k + ''); q.push(k); } } }
    for (const s of w.st) if (s.type !== 'counter') assert.ok(D.some(([a, b]) => seen.has([s.x + a, s.z + b] + '')), `${m.id} ${s.method || s.ing || s.type} ${s.x},${s.z}`);
    for (const side of [0, 1]) for (const { m: k } of m.menu) assert.ok(w.st.some(s => s.method === k && s.side === side), m.id + ' ' + k);
  });
});

test('น้ำปั่นวางทิ้งไว้ได้ แต่ของนึ่งกับอบไหม้ถ้าลืม', () => {
  const put = (map, m, ...ing) => { const w = new CP.World({ map, players: [] }), s = w.st.find(s => s.method === m); for (const i of ing) w.add(s, w.ing(i, { i: 0 }), null); s.sea = true; for (let i = 0; i < 400; i++) w.step(1 / 10, []); return s; };
  const a = put(2, 'blend', 'mango', 'milk'), b = put(5, 'steam', 'dough', 'shrimp'), c = put(2, 'bake', 'dough', 'egg');
  assert.deepEqual([a, b, c].map(CP.phase), ['done', 'burnt', 'burnt']);
});
