// ห้องสาธารณะ: ป้ายประกาศบนเซิร์ฟเวอร์ และห้องลงแรงก์ที่ต้องนับดาวได้เสมอ
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { PGlite } = require('@electric-sql/pglite'), core = require('../api/_core.js'), CP = globalThis.CP;
async function boot(table = true, env = {}) {
  const pg = new PGlite(); let sql = fs.readFileSync(path.join(__dirname, '../server/schema.sql'), 'utf8'); await pg.exec(sql); if (!table) await pg.exec('drop table rooms');
  const db = { q: async (t, p) => (await pg.query(t, p)).rows, tx: L => pg.transaction(async t => { for (const [a, b] of L) await t.query(a, b); }) }, h = core(db, { google: '', certs: async () => [], ...env });
  const user = async name => { const u = { token: '', async call(op, body = {}) { const r = await h({ op, body, token: u.token, ip: '1' }); if (r.token !== undefined) u.token = r.token; return r; } }; if (name) u.id = (await u.call('me', { create: 1, name })).body.player.id; return u; };
  return { db, user };
}
const R = { code: 'ABCDE', map: 2, duel: false, free: 3, rank: false, star: true, sim: CP.SIM }, list = async (u, rank = false, sim = CP.SIM) => (await u.call('rooms', { rank, sim })).body.rooms;
test('ห้องที่ประกาศขึ้นให้คนอื่นเห็น และหายเมื่อปิด เต็ม หรือเงียบไป', async () => {
  const S = await boot(), a = await S.user('มะลิ'), b = await S.user('โข่ง'), g = await S.user();
  assert.equal((await a.call('room', R)).status, 200); assert.deepEqual(await list(b), [{ name: 'มะลิ', code: 'ABCDE', map: 2, duel: false, free: 3, star: true, at: 0 }]);
  assert.equal((await list(g)).length, 1); assert.deepEqual((await list(a)).map(r => [r.code, r.own]), [['ABCDE', true]]); await a.call('room', { ...R, rank: true }); assert.equal((await list(a, true)).length, 0); assert.equal((await list(b, true)).length, 1); await a.call('room', R); assert.equal((await list(b, true)).length, 0); assert.equal((await list(b, false, 'เก่า')).length, 0);
  await a.call('room', { ...R, code: 'FGHJK', free: 1 }); assert.deepEqual((await list(b)).map(r => [r.code, r.free]), [['FGHJK', 1]]);
  await S.db.q("update rooms set at = now() - interval '26 seconds'"); assert.equal((await list(b)).length, 0);
  await a.call('room', R); await a.call('room', { off: true }); assert.equal((await list(b)).length, 0);
  await a.call('room', R); await a.call('remove'); assert.equal((await S.db.q('select 1 from rooms')).length, 0);
});
test('ข้อมูลห้องแปลก ๆ ไม่ผ่าน และคนไม่มีบัญชีประกาศไม่ได้', async () => {
  const S = await boot(), a = await S.user('มะลิ'), g = await S.user();
  for (const x of [{ code: 'abc' }, { code: '<b>AA' }, { map: 99 }, { free: 0 }, { free: 9 }, { sim: 1 }]) assert.equal((await a.call('room', { ...R, ...x })).status, 400); assert.equal((await g.call('room', R)).status, 401);
});
test('ฐานข้อมูลยังไม่มีตารางห้อง: ตอบว่ายังไม่เปิด ไม่ล่ม', async () => { const S = await boot(false), a = await S.user('มะลิ'); assert.equal((await a.call('rooms', { sim: CP.SIM })).status, 503); assert.equal((await a.call('room', R)).status, 503); });
test('สุ่มเมนูห้องลงแรงก์แล้วได้เมนูประจำครัวครบทุกฉาก', () => { for (const M of CP.MAPS) { let m = []; for (let k = 0; k < 40 && !CP.houseMenu(m, M); k++) m = CP.rollMenu(Math.random, M.menu); assert.ok(CP.houseMenu(CP.cleanMenu(m.map(r => CP.RECIPES.indexOf(r))), M), M.id); } });
test('ทางผ่านข้ามเน็ต: ขอรหัสชั่วคราวให้ ไม่ส่งกุญแจจริง และเล่นต่อได้เมื่อบริการล่ม', async () => {
  let seen; const ice = [{ urls: ['turn:x'], username: 'u', credential: 'p' }], turn = ok => ({ turn: { id: 'ID', key: 'SECRET', fetch: async (u, o) => { seen = [u, o.headers.authorization]; return { ok, status: ok ? 201 : 500, json: async () => ({ iceServers: ice }) }; } } });
  const g = await (await boot(true, turn(true))).user(), r = await g.call('ice'); assert.deepEqual(r.body, { ice }); assert.ok(seen[0].includes('/ID/')); assert.equal(seen[1], 'Bearer SECRET'); assert.ok(!JSON.stringify(r.body).includes('SECRET'));
  const log = console.error; console.error = () => {}; try { assert.deepEqual((await (await (await boot(true, turn(false))).user()).call('ice')).body, { ice: [] }); } finally { console.error = log; } assert.deepEqual((await (await (await boot()).user()).call('ice')).body, { ice: [] });
});
