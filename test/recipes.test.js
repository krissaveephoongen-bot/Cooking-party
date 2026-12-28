const test = require('node:test'), assert = require('node:assert');
for (const f of ['data', 'sim', 'menu']) require(`../js/${f}.js`);

test('คลังภาพ 2D วาดได้ครบทุกภาพ', () => {
  assert.equal(CP.MENU.length, 81); assert.equal(new Set(CP.MENU.map(m => m[0])).size, 81);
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

test('เดินไปถึงเตา เขียง และลังทุกใบ ทุกสนาม และแต่ละทีมมีเตาครบทุกแบบ', () => {
  CP.MAPS.forEach((m, map) => {
    const w = new CP.World({ map, players: [] }), D = [[1, 0], [-1, 0], [0, 1], [0, -1]], q = [w.freeNear(2, 3)], seen = new Set([q[0] + '']);
    while (q.length) { const [x, z] = q.pop(); for (const [a, b] of D) { const k = [x + a, z + b]; if (w.tile(...k) === '.' && !seen.has(k + '')) { seen.add(k + ''); q.push(k); } } }
    for (const s of w.st) if (s.type !== 'counter') assert.ok(D.some(([a, b]) => seen.has([s.x + a, s.z + b] + '')), `${m.id} ${s.method || s.ing || s.type} ${s.x},${s.z}`);
    for (const side of [0, 1]) for (const k of new Set(CP.RECIPES.filter(r => !m.menu || m.menu.includes(r.id)).map(r => r.m))) assert.ok(w.st.some(s => s.method === k && s.side === side), m.id + ' ' + k);
  });
});

test('น้ำปั่นวางทิ้งไว้ได้ แต่ของนึ่งกับอบไหม้ถ้าลืม', () => {
  const w = new CP.World({ players: [] }), put = (m, ...ing) => { const s = w.st.find(s => s.method === m); for (const i of ing) w.add(s, w.ing(i, { i: 0 }), null); return s; };
  const a = put('blend', 'mango', 'milk'), b = put('steam', 'dough', 'shrimp'), c = put('bake', 'dough', 'egg');
  for (let i = 0; i < 400; i++) w.step(1 / 10, []); assert.deepEqual([a, b, c].map(CP.phase), ['done', 'burnt', 'burnt']);
});
