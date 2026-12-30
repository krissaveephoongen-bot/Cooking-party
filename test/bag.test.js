// กระดุม ชุดที่ตัด อีเวนต์ จดหมาย: รับซ้ำไม่ได้ รวมสองเครื่องไม่งอก ข้อมูลเสียไม่พัง
const test = require('node:test'), assert = require('node:assert');
for (const f of ['fmath', 'data', 'sim', 'fashion', 'bag', 'tale', 'tale2', 'story']) require(`../js/${f}.js`);
const NOW = Date.parse('2026-12-30T12:00:00+07:00'), at = id => { for (const x of CP.wearList()) if (x.it.id === id) return [x.k, x.i]; };

test('รางวัลแต่ละหน้ารับได้ครั้งเดียว และทุกจานทุกชุดมีรางวัล', () => {
  const b = new CP.Bag(); for (const r of CP.RECIPES) { assert.ok(b.take('f:' + r.id) > 0, r.id); assert.equal(b.take('f:' + r.id), 0); } const n = b.studs; assert.ok(n > 100);
  for (const x of CP.wearList()) assert.ok(b.pay('w:' + CP.wearKey(x.k, x.i)) > 0); assert.equal(b.take('f:nope'), 0); assert.equal(b.take('w:hat.none'), 0); assert.equal(b.take('__proto__'), 0); assert.equal(b.studs, n);
});
test('ตัดชุดต้องมีกระดุมพอ หักครั้งเดียว และชุดที่ไม่มีไม่ถูกสุ่ม', () => {
  const b = new CP.Bag(), e = at('egg'); assert.equal(b.cut(...e), false); assert.equal(b.has(...e, 21), false); for (const r of CP.RECIPES) b.take('f:' + r.id); const n = b.studs; assert.ok(b.cut(...e)); assert.equal(b.studs, n - 90); assert.equal(b.cut(...e), false); assert.ok(b.has(...e, 0));
  assert.equal(b.has(...at('crown'), 11), false); assert.ok(b.has(...at('crown'), 12)); for (let i = 0; i < 300; i++) CP.wearParse(CP.wearRoll((k, i) => b.has(k, i, 0))).slice(0, 4).forEach((i, k) => assert.ok(b.has(k, i, 0)));
});
test('อีเวนต์: มีทุกวันตลอดปี ครบเป้าแล้วจดหมายมาฉบับเดียว ข้อสุดท้ายได้หมวก', () => {
  for (let d = 0; d < 400; d++) { const L = CP.eventsAt(NOW + d * 864e5); assert.ok(L.length >= 1 && L.length <= 2); for (const e of L) assert.equal(CP.eventOf(e.id).name, e.name); }
  const b = new CP.Bag(); assert.equal(CP.eventsAt(NOW)[0].id, 'ny2027'); assert.equal(b.count({ game: 3, served: 14 }, NOW).length, 1); assert.equal(b.count({ served: 30 }, NOW).filter(x => x.e.id === 'ny2027').length, 2); assert.equal(b.count({ served: 1 }, NOW).length, 0);
  const m = b.mail(0).filter(m => m.key.startsWith('e:ny2027')); assert.equal(m.length, 3); assert.equal(b.has(...at('cake'), 0), false); b.take('e:ny2027:2'); assert.ok(b.has(...at('cake'), 0));
  assert.equal(b.mail(0).filter(m => m.id).length, 3); assert.equal(b.mail(14).filter(m => m.ch >= 0).length, CP.CHAPTERS.length); for (const m of b.mail(14)) assert.ok(b.pay(m.key) === m.pay && (!m.by || CP.CAST[m.by]));
});
test('รวมเซฟสองเครื่อง: รางวัลเดียวกันไม่บวกซ้ำ ข้อมูลแปลกถูกทิ้ง', () => {
  const a = new CP.Bag(), b = new CP.Bag(); a.take('m:hello'); b.take('m:hello'); b.take('m:shop'); b.count({ served: 9 }, NOW); a.count({ served: 5 }, NOW); const m = new CP.Bag(CP.Bag.merge(a.save(), b.save())); assert.equal(m.studs, 50); assert.equal(m.ev.ny2027.served, 9);
  for (const bad of [null, 5, 'x', [], { got: 7, buy: [1], ev: 'q' }, { got: { '<b>': 1, 'f:tomyum': 1 }, buy: { 'hat.egg': 1, '../x': 1 }, ev: { ny2027: { served: 'x', game: 1e99, zz: 4 }, w1: null, bogus: { a: 1 } } }]) { const c = CP.Bag.clean(bad); assert.ok(Object.keys(c.got).every(k => k === 'f:tomyum')); assert.ok(new CP.Bag(bad).studs >= 0); assert.ok(!('zz' in (c.ev.ny2027 || {})) && !c.ev.bogus); }
});
test('ทุกระดับมีของครบทุกช่อง', () => { for (const c of CP.WEAR) assert.deepEqual([...new Set(c.items.filter(i => !i.fixed).map(CP.wearRank))].sort(), [0, 1, 2, 3], c.name); assert.deepEqual(CP.RANKS, ['B', 'A', 'S', 'S+']); });

test('ทุกจานในสารานุกรมมีที่ให้ทำและมีภาพ', () => {
  for (const f of ['tale', 'tale2', 'story', 'icons']) require(`../js/${f}.js`);
  for (const r of CP.RECIPES) { assert.ok(CP.MAPS.some(m => m.menu.includes(r)) || CP.MISSIONS.some(m => m.kind === 'page' && m.r === r), r.name + ' ไม่มีที่ให้ทำ'); assert.ok(CP.DISHPICS.includes(r.id), r.name + ' ไม่มีภาพ'); }
});

test('สารานุกรมทีละหน้า: ทุกจานมีบันทึกจากตัวละครที่มีอยู่จริง และไม่มีบันทึกเกินมา', () => {
  require('../js/tome.js');
  assert.deepEqual(Object.keys(CP.NOTES).sort(), CP.RECIPES.map(r => r.id).sort());
  for (const [id, [who, text]] of Object.entries(CP.NOTES)) { assert.ok(CP.CAST[who], id + ' ' + who); assert.ok(text.length > 10 && text.length < 75, id); }
});
