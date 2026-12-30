// ร้านค้าเหรียญ: ยอดอยู่ที่เซิร์ฟเวอร์ ซื้อซ้อนกันไม่ได้ ใช้ตัวที่ไม่มีไม่ได้ ชื่อตั้งฟรีครั้งเดียว และความยินยอมก่อนเติมเงิน
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), { PGlite } = require('@electric-sql/pglite'), core = require('../api/_core.js');
async function boot() {
  const pg = new PGlite(), sql = fs.readFileSync(path.join(__dirname, '../server/schema.sql'), 'utf8'); await pg.exec(sql); await pg.exec(sql); // รันซ้ำบนฐานเดิมได้
  const db = { q: async (t, p) => (await pg.query(t, p)).rows, tx: L => pg.transaction(async t => { for (const [a, b] of L) await t.query(a, b); }) }, h = core(db, { certs: async () => [] });
  const user = async coins => { const u = { token: '', async call(op, body = {}) { const r = await h({ op, body, token: u.token, ip: '1' }); if (r.token !== undefined) u.token = r.token; return r; } }; u.id = (await u.call('me', { create: 1 })).body.player.id; if (coins) await db.q('insert into wallets (player, coins) values ($1, $2)', [u.id, coins]); u.w = async () => (await u.call('wallet')).body.wallet; return u; };
  return { db, user };
}
const fox = CP.ANIMALS.findIndex(a => a.id === 'fox'), error = r => [r.status, r.body.error];

test('ของในร้าน: ชุด 2 มี 8 ตัว ค่าสถานะรวมสูงกว่าชุดแรก และยกชุดถูกกว่า 25%', () => {
  const sum = a => CP.STATS.reduce((n, [k]) => n + a[k], 0), one = CP.ANIMALS.filter(a => !a.set), two = CP.ANIMALS.filter(a => a.set === 2), avg = L => L.reduce((n, a) => n + sum(a), 0) / L.length;
  assert.deepEqual([one.length, two.length], [8, 8]); assert.ok(avg(two) > avg(one) * 1.05); assert.equal(new Set(CP.SHOP.map(x => x.id)).size, CP.SHOP.length);
  const all = two.reduce((n, a) => n + CP.shopItem('a:' + a.id).price, 0), set = CP.shopItem('set2'); assert.equal(CP.priceOf(set, {}), Math.round(all * 0.075) * 10); assert.ok(CP.priceOf(set, { 'a:tiger': 1 }) < CP.priceOf(set, {})); assert.equal(CP.soldOut(set, CP.giveItem(set, {})), true);
});
test('แบทเทิล: พลังรวมเท่ากันทุกตัว ยังถนัดคนละด้าน ส่วนเล่นคนเดียวใช้ค่าเต็ม', () => {
  const w = teams => new CP.World({ map: 0, players: CP.ANIMALS.map((_, animal) => ({ animal, team: teams ? animal % 2 : 0, ctrl: 'bot' })) }).players.map(p => p.a);
  const duel = w(true), alone = w(false); duel.forEach((a, i) => { assert.ok(Math.abs(CP.weigh(a)) < 1e-9, a.id); assert.equal(a.chop, CP.ANIMALS[i].chop); assert.ok(a.speed > 0.92 && a.speed < 1.04, `${a.id} ${a.speed}`); }); assert.deepEqual(alone, CP.ANIMALS);
});
test('ซื้อ: เหรียญไม่พอ ราคาไม่ตรง ของซ้ำ และกดรัวพร้อมกันได้ชิ้นเดียว', async () => {
  const S = await boot(), a = await S.user(1000), p = await S.user(); assert.deepEqual(error(await p.call('buy', { id: 'a:fox', price: 800 })), [402, 'coins']); assert.deepEqual(error(await a.call('buy', { id: 'a:fox', price: 1 })), [409, 'price']); assert.deepEqual(error(await a.call('buy', { id: 'x', price: 0 })), [400, 'bad']);
  const R = await Promise.all([1, 2, 3].map(() => a.call('buy', { id: 'a:fox', price: 800 }))); assert.equal(R.filter(r => r.status === 200).length, 1); assert.deepEqual(await a.w(), { coins: 200, own: { 'a:fox': 1 }, consent: {} });
  assert.deepEqual(error(await a.call('buy', { id: 'a:fox', price: 800 })), [409, 'owned']); await a.call('save', { extra: { own: { 'a:tiger': 1 }, coins: 9e9 } }); assert.equal((await a.w()).coins, 200, 'ส่งเซฟมาเพิ่มเหรียญเองไม่ได้');
  await S.db.q('update wallets set coins = 9000 where player = $1', [a.id]); const price = CP.priceOf(CP.shopItem('set2'), { 'a:fox': 1 }); assert.equal((await a.call('buy', { id: 'set2', price })).status, 200); const w = await a.w(); assert.equal(w.coins, 9000 - price); assert.equal(Object.keys(w.own).length, 8);
  assert.equal((await S.db.q('select sum(delta)::int n from ledger where player = $1', [a.id]))[0].n, -800 - price, 'ทุกรายการอยู่ในบัญชีแยกประเภท');
});
test('ตัวชุด 2 ใช้ได้เฉพาะคนที่มี', async () => {
  const S = await boot(), a = await S.user(800), body = { kind: 'story', n: 1, animal: fox, sim: CP.SIM }; assert.deepEqual(error(await a.call('start', body)), [403, 'animal']); await a.call('buy', { id: 'a:fox', price: 800 }); assert.equal((await a.call('start', body)).status, 200);
});
test('ชื่อ: ตั้งฟรีครั้งเดียว ชื่อเดิมไม่เสียใบ ครั้งต่อไปใช้ใบเปลี่ยนชื่อ', async () => {
  const S = await boot(), a = await S.user(200), name = n => a.call('name', { name: n }); assert.equal((await name('มะลิ')).status, 200); assert.equal((await name('มะลิ')).status, 200); assert.deepEqual(error(await name('โข่ง')), [402, 'renamed']);
  await a.call('buy', { id: 'rename', price: 200 }); const R = await Promise.all([name('โข่ง'), name('ก้าบ')]); assert.equal(R.filter(r => r.status === 200).length, 1, 'ใบเดียวเปลี่ยนได้ครั้งเดียว'); assert.equal((await a.w()).own.rename, 0); assert.equal((await a.call('me')).body.player.named, true);
});
test('ความยินยอม: ต่ำกว่า 16 ไม่ได้ 16 ถึง 19 ต้องมีผู้ปกครอง ถอนได้ และการเติมเหรียญยังปิด', async () => {
  const S = await boot(), a = await S.user(), y = new Date(Date.now() + 7 * 36e5).getUTCFullYear(), say = b => a.call('consent', { v: CP.CONSENT.v, terms: true, ...b });
  assert.deepEqual([CP.ageBand(y - 16, y), CP.ageBand(y - 17, y), CP.ageBand(y - 20, y), CP.ageBand(y - 21, y), CP.ageBand(NaN, y)], ['child', 'teen', 'teen', 'adult', null]);
  await say({ born: y - 12 }); assert.equal(CP.consentOk((await a.w()).consent), false); assert.deepEqual(error(await say({ born: y - 18 })), [400, 'parent']); assert.deepEqual(error(await say({ born: y - 30, terms: false })), [400, 'terms']);
  assert.equal(CP.consentOk((await say({ born: y - 18, parent: true })).body.wallet.consent), true); assert.ok(!JSON.stringify(await S.db.q('select * from wallets')).includes(String(y - 18)), 'ไม่เก็บปีเกิด');
  assert.equal(CP.consentOk((await a.call('consent', { off: true })).body.wallet.consent), false); assert.deepEqual(error(await a.call('topup', { sku: 'coins_300' })), [503, 'closed']);
});
test('ตัวชุด 2 ได้ฟรีครบจากภารกิจ 101 ถึง 200 และไม่ถูกคิดเงินซ้ำในยกชุด', async () => {
  const K = Object.keys(CP.GIFTS).map(Number); assert.ok(K.every(n => n > 100 && n <= 200 && CP.MISSIONS[n - 1])); assert.deepEqual(Object.values(CP.GIFTS).sort(), CP.ANIMALS.filter(a => a.set).map(a => a.id).sort()); assert.equal(CP.setLeft(CP.fullOwn({}, 100)).length, 8); assert.equal(CP.setLeft(CP.fullOwn({}, 200)).length, 0);
  const S = await boot(), a = await S.user(9000), Y = new CP.Story(); Y.n = 112; await S.db.q('update stories set save = $2 where player = $1', [a.id, JSON.stringify(Y.save())]);
  assert.notEqual((await a.call('start', { kind: 'story', n: 113, animal: fox, sim: CP.SIM })).body.error, 'animal'); assert.deepEqual(error(await a.call('buy', { id: 'a:fox', price: 800 })), [409, 'owned']);
  const price = CP.priceOf(CP.shopItem('set2'), CP.fullOwn({}, 112)); assert.equal((await a.call('buy', { id: 'set2', price })).status, 200); assert.deepEqual([(await a.w()).coins, Object.keys((await a.w()).own).length], [9000 - price, 7]);
});
