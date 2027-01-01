const test = require('node:test'), assert = require('node:assert');
for (const f of ['data', 'sim', 'bot', 'net']) require(`../js/${f}.js`);
const lcg = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, DT = 1 / 120, uniq = a => [...new Set(a)];
const bots = [0, 1, 2, 3].map(i => ({ animal: i, team: i >> 1, ctrl: 'bot' }));

test('ดาวความยากมี 3 ระดับ และจานที่ดาวมากกว่าได้คะแนนมากกว่าเสมอ', () => {
  const by = n => CP.RECIPES.filter(r => r.star === n).map(r => r.pts);
  for (const n of [1, 2, 3]) assert.ok(by(n).length >= 9, `${n} ดาวมี ${by(n).length} จาน`);
  assert.ok(Math.max(...by(1)) < Math.min(...by(2)) && Math.max(...by(2)) < Math.min(...by(3)));
  for (const m of CP.MAPS) assert.ok(m.menu.some(r => r.star < 3 && r.pts <= 60), m.id + ' ต้องมีจานไว้เปิดเกม');
});

test('สุ่มเมนูแล้วจัดครัวได้พอดีทุกฉาก: สมมาตร เตากับลังครบไม่เกิน เดินถึงทุกจุด', () => {
  const rnd = lcg(7), seen = new Set();
  for (let n = 0; n < 240; n++) {
    const base = n % CP.MAPS.length, menu = CP.rollMenu(rnd), s = CP.buildStage(base, menu), g = s.grid; menu.forEach(r => seen.add(r.id));
    assert.equal(CP.menuOver(menu), ''); assert.ok(menu.length >= CP.LIMIT.min); assert.ok(g.every(r => r.length === 17 && r === [...r].reverse().join('')));
    const w = new CP.World({ map: s, players: [] });
    assert.deepEqual(uniq(w.st.filter(t => t.type === 'cook').map(t => t.method)).sort(), uniq(menu.map(r => r.m)).sort());
    assert.deepEqual(uniq(w.st.filter(t => t.type === 'crate').map(t => t.ing)).sort(), uniq(menu.flatMap(r => r.need)).sort());
    const walk = (x, z) => g[z] && g[z][x] === '.', todo = [], ok = new Set();
    let from; for (let z = 5; !from; z++) for (let x = 2; x < 6 && !from; x++) if (walk(x, z)) from = [x, z];
    todo.push(from); ok.add(from + ''); while (todo.length) { const [x, z] = todo.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = [x + a, z + b]; if (walk(...k) && !ok.has(k + '')) { ok.add(k + ''); todo.push(k); } } }
    g.forEach((r, z) => [...r].forEach((c, x) => { if (x > 8 || '.~#'.includes(c)) return; assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => ok.has([x + a, z + b] + '')), `${s.key} ${c} ที่ ${x},${z} เดินไม่ถึง`); }));
  }
  assert.equal(seen.size, CP.RECIPES.length);
});

test('เมนูเสียหรือเกินเพดานจากเน็ตถูกคัดออก และสองเครื่องสร้างครัวเดียวกัน', () => {
  for (const bad of [null, 'x', [], [999, -1, {}], [0, 0, 0]]) assert.equal(CP.menuOver(CP.cleanMenu(bad)), '');
  const all = CP.cleanMenu(CP.RECIPES.map((_, i) => i)); assert.ok(all.length <= CP.LIMIT.dishes); assert.equal(CP.menuOver(all), '');
  const ids = CP.rollMenu(lcg(3)).map(r => CP.RECIPES.indexOf(r)), b = CP.cleanMenu(JSON.parse(JSON.stringify(ids)));
  assert.deepEqual(b.map(r => CP.RECIPES.indexOf(r)), ids); assert.deepEqual(CP.buildStage(4, b).grid, CP.buildStage(4, CP.cleanMenu(ids)).grid);
});

test('เมนูยากล้วน 3 จานก็ยังมีออร์เดอร์เข้าตั้งแต่ต้นเกม', () => {
  const w = new CP.World({ map: CP.buildStage(1, CP.RECIPES.filter(r => r.star === 3).slice(0, 3)), players: [] });
  w.step(DT, []); for (let i = 0; i < 1200; i++) w.step(DT, []); assert.ok(w.orders.length > 0);
});

for (let base = 0; base < CP.MAPS.length; base++) test('แบทเทิลเมนูสุ่ม เล่นจบและทำคะแนนได้ทั้งสองทีม: ' + CP.MAPS[base].name, () => {
  const sum = [0, 0], map = CP.buildStage(base, CP.rollMenu(lcg(base + 21))); // รวมสองเกม เมนูยากล้วนบอททีมเดียวอาจพลาดทั้งเกมได้เป็นครั้งคราว
  for (const seed of [base + 1, base + 101]) { const w = new CP.World({ map, level: 1, seed, players: bots }); while (!w.over) { w.step(DT, w.players.map(p => CP.botInput(w, p, DT))); w.events.length = 0; } sum[0] += w.score[0]; sum[1] += w.score[1]; }
  assert.ok(sum[0] > 0 && sum[1] > 0, map.key + ' ' + sum);
});

test('เล่นคนเดียว: คนเดียวทำเหรียญแรกได้ทุกครัว', () => {
  CP.MAPS.forEach((m, map) => {
    if (m.squad) return; // ครัวใหญ่ 4x4 ออกแบบสำหรับ 8 คน ไม่เล่นคนเดียว
    const got = [3, 4, 5, 6, 7].map(seed => { // ค่ากลางของ 5 เกม เกมเดียวขึ้นกับดวงมากไป
      const w = new CP.World({ map, level: 0, seed, players: [bots[0]] });
      while (!w.over) { w.step(DT, w.players.map(p => CP.botInput(w, p, DT))); w.events.length = 0; } assert.equal(w.score[1], 0); return w.score[0];
    }).sort((a, b) => a - b); assert.ok(got[2] >= m.goals[0] * 0.8, `${m.id} ${got}`); assert.ok(m.goals[0] < m.goals[1] && m.goals[1] < m.goals[2]);
  });
});

test('เล่นอิสระ: รอบละ 3 จาน ครัวเหลือเฉพาะของที่ใช้ และเล่นไปเรื่อย ๆ ได้เจอครบทุกเมนู', () => {
  const rnd = lcg(5); CP.MAPS.forEach((m, i) => {
    const met = {}; for (let n = 0; n < m.menu.length; n++) { const menu = CP.roundMenu(i, r => (met[r.id] || 0) * 6, rnd), s = CP.focusStage(i, menu), w = new CP.World({ map: s, players: [] }); assert.equal(new Set(menu).size, CP.ROUND); menu.forEach(r => { met[r.id] = (met[r.id] || 0) + 1; });
      assert.ok(s.grid.every(r => r.length === 17 && r === [...r].reverse().join(''))); assert.deepEqual(uniq(w.st.filter(t => t.type === 'cook').map(t => t.method)).sort(), uniq(menu.map(r => r.m)).sort(), m.id); assert.deepEqual(uniq(w.st.filter(t => t.type === 'crate').map(t => t.ing)).sort(), uniq(menu.flatMap(r => r.need)).sort()); }
    assert.equal(Object.keys(met).length, m.menu.length, m.id + ' ' + Object.keys(met));
  });
});
