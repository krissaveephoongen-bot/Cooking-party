// โปรไฟล์: ฉายาต้องถึงเกณฑ์จริง ดูของคนอื่นได้แต่ไม่เห็นข้อมูลบัญชี
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { PGlite } = require('@electric-sql/pglite'), core = require('../api/_core.js'), CP = globalThis.CP;
async function boot(google = '') {
  const pg = new PGlite(); await pg.exec(fs.readFileSync(path.join(__dirname, '../server/schema.sql'), 'utf8'));
  const db = { q: async (t, p) => (await pg.query(t, p)).rows, tx: L => pg.transaction(async t => { for (const [a, b] of L) await t.query(a, b); }) }, h = core(db, { google, certs: async () => [] });
  const user = async (name, body = {}) => { const u = { token: '', async call(op, b = {}) { const r = await h({ op, body: b, token: u.token, ip: '1' }); if (r.token !== undefined) u.token = r.token; return r; } }; if (name) u.p = (await u.call('me', { create: 1, name, ...body })).body.player; return u; };
  return { db, user };
}
const setN = (S, u, n) => S.db.q("update stories set save = jsonb_set(save, '{shops,home,n}', to_jsonb($2::int)) where player = $1", [u.p.id, n]);

test('ฉายา: รหัสไม่ซ้ำ ทุกอันไปถึงได้จริง และจำนวนในข้อความตรงกับเกณฑ์', () => {
  assert.equal(new Set(CP.TITLES.map(t => t[0])).size, CP.TITLES.length); assert.equal(new Set(CP.TITLES.map(t => t[1])).size, CP.TITLES.length);
  const max = { n: CP.MISSIONS.length, dish: CP.RECIPES.length, wear: CP.wearList().length, medal: CP.MAPS.length * 3, games: 1e4, wins: 1e4, best: 999 };
  for (const t of CP.TITLES) { assert.ok(t[3] <= max[t[2]], t[1]); if (t[3] && t[2] !== 'best') assert.ok(t[4].includes(String(t[3])), t[1]); }
  for (const id of ['sous', 'myth']) { const t = CP.TITLES.find(x => x[0] === id), n = CP.rankOf(t[3]).name; assert.ok(t[4].includes(n.split(' ')[0]), n); assert.notEqual(CP.rankOf(t[3] - 1).t, CP.rankOf(t[3]).t); }
  assert.deepEqual(CP.cardClean({ title: 'x', fav: ['sushi', 'sushi', '<b>', 5], pal: 'dragon', at: -1 }).title, 'new'); assert.equal(CP.cardClean(null).fav.length, 0);
  const id = CP.RECIPES[0].id; assert.deepEqual(CP.cardClean({ fav: [id, id, '<b>', 5] }).fav, [id]);
  const f = CP.factsOf({}); assert.equal(f.dish, CP.STARTERS.length); assert.ok(CP.TITLES.some(t => t[2] === 'dish' && t[3] === CP.RECIPES.length), 'ฉายาสูตรครบต้องตรงกับสารานุกรม'); assert.ok(f.wear > 0 && f.wear < max.wear);
  const m = CP.cardMerge({ title: 'kid', at: 5, pal: CP.ANIMALS[1].id }, { title: 'chic', at: 9, pal: CP.ANIMALS[2].id }); assert.deepEqual([m.title, m.pal], ['chic', CP.ANIMALS[1].id]);
});

test('ดูโปรไฟล์คนอื่นได้ ไม่เปิดเผยข้อมูลบัญชี และอ้างฉายาที่ยังไม่ถึงไม่ได้', async () => {
  const S = await boot(), a = await S.user('มะลิ', { extra: { card: { title: 'boss', fav: [CP.RECIPES[0].id], pal: CP.ANIMALS[3].id, at: 5 } } }), guest = await S.user();
  let r = await guest.call('card', { code: a.p.card }); assert.equal(r.status, 200, 'คนไม่มีบัญชีก็ดูได้'); assert.equal(r.body.name, 'มะลิ'); assert.equal(r.body.card.title, 'new', 'ฉายายังไม่ถึงเกณฑ์'); assert.equal(r.body.card.pal, CP.ANIMALS[3].id);
  assert.deepEqual(Object.keys(r.body).sort(), ['card', 'facts', 'last', 'name', 'rank', 'since', 'wear']); assert.ok(!JSON.stringify(r.body).includes(a.p.id)); assert.ok(!JSON.stringify(r.body).includes('google'));
  await setN(S, a, 100); r = await guest.call('card', { code: a.p.card }); assert.equal(r.body.card.title, 'boss'); assert.equal(r.body.facts.n, 100);
  const now = CP.seasonOf(Date.now()); await S.db.q('insert into ranks (player, season, stars, streak, games, wins) values ($1, $2, 40, 0, 6, 4), ($1, $3, 12, 2, 5, 3)', [a.p.id, now - 1, now]);
  for (const [k, w] of [1, -1, 1].entries()) await S.db.q("insert into matches (run, player, team, win, was, stars, at) values ($1, $2, 0, $3, 1, 1, now() + $4 * interval '1 second')", [require('crypto').randomUUID(), a.p.id, w, k]);
  r = (await a.call('card')).body; assert.deepEqual([r.facts.games, r.facts.wins, r.facts.best, r.rank.stars, r.rank.streak], [11, 7, 40, 12, 2]); assert.deepEqual(r.last, [1, -1, 1]);
  assert.equal((await guest.call('card')).status, 400); for (const code of ['x', a.p.id, "' or 1=1", 5, {}]) assert.equal((await guest.call('card', { code })).status, 400); assert.equal((await guest.call('card', { code: '0'.repeat(32) })).body.error, 'none');
  const row = (await guest.call('board', { kind: 'rank', week: true })).body.rows[0]; assert.equal(row.card, a.p.card); assert.ok(!JSON.stringify(row).includes(a.p.id));
});

test('โปรไฟล์อยู่ครบหลังเซฟจากรุ่นเก่า และแก้ทีหลังชนะ', async () => {
  const S = await boot(), a = await S.user('ส้ม'), get = async () => (await a.call('me')).body.extra.card, pal = CP.ANIMALS[0].id;
  assert.equal(await get(), undefined); await a.call('save', { extra: { card: { title: 'kid', fav: [], pal, at: 10 } } }); assert.equal((await get()).title, 'kid');
  await a.call('save', { extra: { wear: {} } }); assert.equal((await get()).title, 'kid', 'หน้าเว็บรุ่นเก่าไม่ส่ง card มา ของเดิมต้องไม่หาย');
  await a.call('save', { extra: { card: { title: 'chic', pal, at: 3 } } }); assert.equal((await get()).title, 'kid'); await a.call('save', { extra: { card: { title: 'chic', pal, at: 11 } } }); assert.equal((await get()).title, 'chic');
});
