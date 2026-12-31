// เพื่อน: ขอ รับ ไม่รับ ลบ ชวนเข้าห้อง และเพื่อนตามไปเมื่อผูกบัญชี (Postgres ในหน่วยความจำ)
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { PGlite } = require('@electric-sql/pglite'), core = require('../api/_core.js'), CP = globalThis.CP; CP.CBT.on = false; let kid = 0;
async function boot(table = true) {
  const pg = new PGlite(); await pg.exec(fs.readFileSync(path.join(__dirname, '../server/schema.sql'), 'utf8')); if (!table) await pg.exec('drop table pals; drop table presence; drop table calls');
  const id = 'p' + ++kid, key = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }), db = { q: async (t, p) => (await pg.query(t, p)).rows, tx: L => pg.transaction(async t => { for (const [a, b] of L) await t.query(a, b); }) };
  const h = core(db, { google: 'app', certs: async () => [{ ...key.publicKey.export({ format: 'jwk' }), kid: id }] });
  const user = async name => { const u = { token: '', async call(op, body = {}) { const r = await h({ op, body, token: u.token, ip: '1' }); if (r.token !== undefined) u.token = r.token; return r; } }; if (name) { const p = (await u.call('me', { create: 1, name })).body.player; u.id = p.id; u.card = p.card; u.short = p.card.slice(0, 8); } return u; };
  const google = sub => { const e = x => Buffer.from(JSON.stringify(x)).toString('base64url'), now = Date.now() / 1000 | 0, b = e({ alg: 'RS256', kid: id }) + '.' + e({ iss: 'https://accounts.google.com', aud: 'app', sub, iat: now, exp: now + 600 }); return b + '.' + crypto.sign('RSA-SHA256', Buffer.from(b), key.privateKey).toString('base64url'); };
  return { db, user, google };
}
const see = async u => (await u.call('pals')).body, names = L => L.map(p => p.name).sort(), ROOM = { room: 'ABCDE', map: 1, duel: true };
test('ขอแล้วรับจึงเป็นเพื่อน เห็นสถานะ และลบได้', async () => {
  const S = await boot(), a = await S.user('มะลิ'), b = await S.user('โข่ง'), x = await S.user('คนนอก');
  assert.equal((await see(a)).code, a.short); assert.deepEqual((await a.call('pal', { code: b.short.toUpperCase().replace(/(.{4})/, '$1-') })).body, { ok: false });
  assert.deepEqual(names((await see(a)).sent), ['โข่ง']); let v = await see(b); assert.deepEqual(names(v.asks), ['มะลิ']); assert.equal(v.list.length, 0); assert.equal(v.asks[0].card, a.card);
  assert.equal((await a.call('palyes', { code: b.card, ok: true })).status, 404, 'คนขอรับแทนเองไม่ได้'); assert.equal((await x.call('palyes', { code: a.card, ok: true })).status, 404);
  assert.deepEqual((await b.call('palyes', { code: a.card, ok: true })).body, { ok: true }); await b.call('pals', { busy: true }); v = await see(a); assert.deepEqual(v.list.map(p => [p.name, p.on]), [['โข่ง', 2]]); assert.equal(v.sent.length, 0);
  await S.db.q("update presence set at = now() - interval '61 seconds' where player = $1", [b.id]); assert.equal((await see(a)).list[0].on, 0); assert.ok(!JSON.stringify(v).includes(b.id), 'ไม่ส่งเลขบัญชีออกไป');
  assert.equal((await see(x)).list.length, 0); await a.call('unpal', { code: b.card }); assert.equal((await see(a)).list.length + (await see(b)).list.length, 0);
});
test('ต่างคนต่างขอ = เป็นเพื่อนทันที', async () => { const S = await boot(), a = await S.user('มะลิ'), b = await S.user('โข่ง'); await a.call('pal', { code: b.card }); assert.deepEqual((await b.call('pal', { code: a.card })).body, { ok: true }); assert.equal((await see(a)).list.length, 1); assert.equal((await S.db.q('select 1 from pals')).length, 1); });
test('ไม่รับแล้วคนขอไม่รู้ ขอซ้ำไม่โผล่อีก แต่คนที่ไม่รับเปลี่ยนใจได้', async () => {
  const S = await boot(), a = await S.user('มะลิ'), b = await S.user('โข่ง'); await a.call('pal', { code: b.card }); await b.call('palyes', { code: a.card, ok: false });
  assert.deepEqual(names((await see(a)).sent), ['โข่ง']); assert.deepEqual((await a.call('pal', { code: b.card })).body, { ok: false }); await a.call('unpal', { code: b.card }); await a.call('pal', { code: b.card }); assert.equal((await see(b)).asks.length, 0);
  assert.deepEqual((await b.call('pal', { code: a.card })).body, { ok: true });
});
test('รหัสผิด รหัสตัวเอง และเพื่อนเต็ม', async () => {
  const S = await boot(), a = await S.user('มะลิ'), b = await S.user('โข่ง'), g = await S.user(); const err = async c => (await a.call('pal', { code: c })).body.error;
  assert.equal(await err(a.short), 'self'); assert.equal(await err('00000000'), 'nopal'); for (const c of ['', 'abc', '%%%%%%%%', null, { a: 1 }, 'zzzzzzzz']) assert.equal(await err(c), 'palcode'); assert.equal((await g.call('pals')).status, 401);
  await S.db.q("with p as (insert into players (id, name) select gen_random_uuid(), 'x' from generate_series(1, 100) returning id) insert into pals (a, b, by, st) select least(id, $1::uuid), greatest(id, $1::uuid), $1, 1 from p", [a.id]); assert.equal(await err(b.short), 'full'); assert.equal((await b.call('pal', { code: a.short })).body.error, 'theirs');
});
test('ชวนเข้าห้องได้เฉพาะเพื่อน คำชวนหายเองและหายเมื่อเลิกเป็นเพื่อน', async () => {
  const S = await boot(), a = await S.user('มะลิ'), b = await S.user('โข่ง'); assert.equal((await a.call('call', { code: b.card, ...ROOM })).status, 403); await a.call('pal', { code: b.card }); assert.equal((await a.call('call', { code: b.card, ...ROOM })).status, 403, 'ยังไม่รับ ชวนไม่ได้'); await b.call('pal', { code: a.card });
  assert.equal((await a.call('call', { code: b.card, ...ROOM })).status, 200); const k = (await see(b)).calls[0]; assert.deepEqual([k.name, k.code, k.map, k.duel, k.card], ['มะลิ', 'ABCDE', 1, true, a.card]); assert.equal((await see(a)).calls.length, 0);
  await a.call('call', { code: b.card, ...ROOM, room: 'FGHJK' }); const L = (await see(b)).calls; assert.equal(L.length, 1); assert.equal(L[0].code, 'FGHJK'); assert.notEqual(L[0].id, k.id);
  for (const x of [{ room: 'abc' }, { room: '<b>AA' }, { map: 99 }]) assert.equal((await a.call('call', { code: b.card, ...ROOM, ...x })).status, 400);
  await S.db.q("update calls set at = now() - interval '61 seconds'"); assert.equal((await see(b)).calls.length, 0); await a.call('call', { code: b.card, ...ROOM }); await b.call('unpal', { code: a.card }); assert.equal((await S.db.q('select 1 from calls')).length, 0);
});
test('ผูกบัญชีเดิมแล้วเพื่อนตามมา ไม่ซ้ำ ไม่เป็นเพื่อนตัวเอง', async () => {
  const S = await boot(), main = await S.user('หลัก'), t = await S.user('ชั่วคราว'), a = await S.user('มะลิ'), b = await S.user('โข่ง'); await main.call('google', { credential: S.google('g1') });
  for (const f of [a, b]) { await t.call('pal', { code: f.card }); } await a.call('palyes', { code: t.card, ok: true }); await main.call('pal', { code: a.card }); await main.call('pal', { code: t.card });
  assert.equal((await t.call('google', { credential: S.google('g1') })).body.player.name, 'หลัก'); const v = await see(main); assert.deepEqual(names(v.list), ['มะลิ']); assert.deepEqual(names(v.sent), ['โข่ง']); assert.equal((await S.db.q('select 1 from pals')).length, 2);
  await a.call('remove'); assert.equal((await see(main)).list.length, 0);
});
test('ยังไม่มีตาราง: ตอบว่ายังไม่เปิด และผูกบัญชียังทำได้', async () => {
  const S = await boot(false), a = await S.user('มะลิ'), b = await S.user('โข่ง'); for (const [op, x] of [['pals', {}], ['pal', { code: b.card }], ['call', { code: b.card, ...ROOM }]]) assert.equal((await a.call(op, x)).status, 503, op);
  await a.call('google', { credential: S.google('g2') }); assert.equal((await b.call('google', { credential: S.google('g2') })).body.player.name, 'มะลิ');
});
test('ค้นหาด้วยชื่อหรือรหัส เห็นแค่ชื่อกับตัวละคร', async () => {
  const S = await boot(), a = await S.user('มะลิ'), b = await S.user('มะลิวัลย์'), k = await S.user('Kuma%_'), g = await S.user(), f = async q => { const r = await a.call('palfind', { q }); return r.body.list ? r.body.list.map(p => p.name) : r.body.error; };
  assert.deepEqual(await f('มะลิ'), ['มะลิวัลย์'], 'ไม่เจอตัวเอง'); assert.deepEqual(await f('  kuMA '), ['Kuma%_']); assert.deepEqual(await f('%_'), ['Kuma%_']); assert.deepEqual(await f('%%'), []); assert.deepEqual(await f('ไม่มีคนนี้'), []);
  assert.deepEqual(await f(b.short.toUpperCase()), ['มะลิวัลย์']); assert.deepEqual(await f(k.card), ['Kuma%_']); for (const q of ['', 'ก', null, 5, ' ']) assert.equal(await f(q), 'find'); assert.equal((await g.call('palfind', { q: 'มะลิ' })).status, 401);
  const r = (await a.call('palfind', { q: 'มะลิ' })).body.list[0]; assert.deepEqual(Object.keys(r).sort(), ['card', 'name', 'pal']); assert.equal((await b.call('palfind', { q: 'มะลิ' })).body.list[0].card, a.card);
  assert.equal((await (await boot(false)).user('มะลิ').then(u => u.call('palfind', { q: 'มะลิ' }))).status, 503);
});
