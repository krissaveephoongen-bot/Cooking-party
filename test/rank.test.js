// แรงก์: เส้นแบ่งขั้น แต้มต่อครัว และ SQL ฝั่งเซิร์ฟเวอร์ต้องคิดได้เท่ากับสูตรในหน้าเว็บ
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { PGlite } = require('@electric-sql/pglite'), core = require('../api/_core.js'), CP = globalThis.CP;
test('แต้มแปลงเป็นขั้นได้ต่อเนื่อง ไม่มีช่องโหว่', () => {
  let last = -1; const seen = new Set(); for (let p = 0; p <= 1750; p++) { const R = CP.rankOf(p), k = R.t * 3 + (R.d ? 3 - R.d : 0); assert.ok(k === last || k === last + 1, 'ข้ามขั้นที่ ' + p); assert.ok(R.p >= 0 && R.p <= 1); if (R.next) { assert.ok(R.next > p); assert.notEqual(CP.rankOf(R.next).name, R.name); } last = k; seen.add(R.name); }
  assert.equal(seen.size, 19); assert.equal(CP.rankOf(NaN).t, 0); assert.equal(CP.rankOf(700).name, 'ซูเชฟ III'); // สามเหรียญครบทุกครัว = ซูเชฟ
  for (let t = 0; t < 7; t++) assert.ok(fs.existsSync(path.join(__dirname, `../art/ui/rank/rank${t}.webp`)));
});
test('ลำดับผู้เล่น: คิดจากคะแนนดีที่สุดต่อครัวของซีซัน แยกซีซัน และกรองบัญชีที่ไม่ผูก Google', async () => {
  const pg = new PGlite(); await pg.exec(fs.readFileSync(path.join(__dirname, '../server/schema.sql'), 'utf8')); const db = { q: async (t, p) => (await pg.query(t, p)).rows, tx: L => pg.transaction(async t => { for (const [a, b] of L) await t.query(a, b); }) };
  const mk = h => async () => { let token = ''; const call = async (op, body) => { const r = await h({ op, body, token, ip: '1' }); if (r.token !== undefined) token = r.token; return r.body; }; const s = await call('me', { create: 1 }); return { id: s.player.id, call }; }, h = core(db, { google: '' }), [a, b, c] = [await mk(h)(), await mk(h)(), await mk(h)()];
  const add = (kind, map, score, x, y = null, at = 'now()') => db.q(`insert into scores (run, key, kind, map, score, a, b, at) values ($1, $2, $3, $4, $5, $6, $7, ${at})`, [crypto.randomUUID(), x + (y || ''), kind, map, score, x, y]);
  await add('solo', 'island', 400, a.id); await add('solo', 'island', 700, a.id); await add('solo', 'market', 5000, a.id); await add('team', 'ice', 600, a.id, b.id); await add('solo', 'snow', 333, b.id); await add('solo', 'island', 850, c.id, null, "now() - interval '32 days'");
  const A = CP.rankGain('solo', 'island', 700) + 200 + CP.rankGain('team', 'ice', 600), B = CP.rankGain('solo', 'snow', 333) + CP.rankGain('team', 'ice', 600), r = await a.call('board', { kind: 'rank', week: true });
  assert.deepEqual(r.rows.map(x => [x.n, x.score, x.me]), [[1, A, true], [2, B, false]]); assert.deepEqual([r.mine.pts, r.mine.n, r.mine.maps.market], [A, 1, 200]); assert.ok(!JSON.stringify(r).includes(b.id), 'ไม่เปิดเผยเลขบัญชี');
  const z = await c.call('board', { kind: 'rank', week: true }); assert.deepEqual([z.mine.pts, z.mine.n], [0, null]);
  const g = core(db, { google: 'x' }); await db.q("update players set google_sub = 's' where id = $1", [b.id]); const L = (await g({ op: 'board', body: { kind: 'rank', week: true }, token: '', ip: '2' })).body; assert.deepEqual([L.rows.map(x => x.score), L.mine], [[B], null]);
});
