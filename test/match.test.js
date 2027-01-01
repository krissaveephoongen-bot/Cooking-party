// คิวจับคู่: ที่นั่งต้องไม่หลุดจากกลุ่ม และการถอน/รายงานต้องไม่เชื่อข้อมูลจากเครื่อง
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { PGlite } = require('@electric-sql/pglite'), core = require('../api/_core.js'), CP = globalThis.CP;
require('../js/queue.js');
async function boot(drop = '') {
  const pg = new PGlite(); let sql = fs.readFileSync(path.join(__dirname, '../server/schema.sql'), 'utf8'); await pg.exec(sql); if (drop) await pg.exec(`drop table ${drop}`);
  const db = { q: async (t, p) => (await pg.query(t, p)).rows, tx: L => pg.transaction(async t => { for (const [a, b] of L) await t.query(a, b); }) }, h = core(db, { google: '', certs: async () => [] });
  const user = async name => { const u = { token: '', async call(op, body = {}) { const r = await h({ op, body, token: u.token, ip: '1' }); if (r.token !== undefined) u.token = r.token; return r; } }; if (name) u.id = (await u.call('me', { create: 1, name })).body.player.id; return u; };
  return { db, pg, user };
}
const card = id => crypto.createHash('md5').update('card:' + id).digest('hex'), users = async (S, n) => { const U = []; for (let i = 0; i < n; i++) U.push(await S.user('ผู้เล่น' + i)); return U; };
async function stars(S, U, n) { await S.db.q('insert into ranks (player, season, stars) select unnest($1::uuid[]), $2, $3 on conflict (player, season) do update set stars = excluded.stars', [U.map(u => u.id), CP.seasonOf(Date.now()), n]); }
async function queue(U, kind = 's4') { let out = []; for (let pass = 0; pass < 2; pass++) { out = []; for (const u of U) { const r = await u.call('queue', { kind, sim: CP.SIM }); assert.equal(r.status, 200, JSON.stringify(r.body)); out.push(r.body); } } return out; }
async function form(S, kind = 's4', U0) {
  const U = U0 || await users(S, CP.QKIND[kind].seats); await queue(U, kind);
  for (let i = 0; i < U.length; i++) await S.db.q("update queue set at = now() - ($2 * interval '1 second') where player = $1", [U[i].id, U.length - i]);
  const got = await queue(U, kind), code = got[got.length - 1].code, id = (await S.db.q('select id from qmatches where code = $1', [code]))[0].id;
  for (const r of got) { assert.equal(r.state, 'ready'); assert.equal(r.code, code); }
  return { U, code, id, got };
}
test('4v4 ประกอบกลุ่มเพื่อนเป็นทีมเดียวกัน และทุกเครื่องเห็นที่นั่งชุดเดียวกัน', async () => {
  const S = await boot(), U = await users(S, 8); try {
    for (const r of await queue(U.slice(0, 7))) assert.equal(r.state, 'wait');
    const groups = [[U[0], U[1]], [U[2], U[3], U[4]]];
    for (const G of groups) for (const u of G) await S.db.q('update queue set party = $2 where player = $1', [u.id, G[0].id]);
    for (let i = 0; i < U.length; i++) await S.db.q("update queue set at = now() - ($2 * interval '1 second') where player = $1", [U[i].id, U.length - i]);
    const got = await queue(U), code = got[7].code;
    for (const r of got) assert.equal(r.state, 'ready', JSON.stringify(got));
    assert.match(code, /^[ACDEFGHJKMNPQRTUVWXY3467]{5}$/);
    assert.deepEqual(got.map(r => r.seat).sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7]);
    for (const r of got) { assert.equal(r.state, 'ready'); assert.equal(r.code, code); assert.equal(r.host, r.seat === 0); assert.equal(r.team, r.seat >> 2); }
    for (const G of groups) assert.equal(new Set(G.map(u => got[U.indexOf(u)].team)).size, 1);
    const m = (await S.db.q('select host, seats from qmatches'))[0], seats = [...m.seats].sort((a, b) => a.seat - b.seat);
    assert.equal(m.host, U[0].id); assert.equal(seats[0].p, U[0].id); assert.deepEqual(seats.map(s => s.seat), [0, 1, 2, 3, 4, 5, 6, 7]);
    assert.deepEqual(got, await queue(U)); assert.deepEqual((await U[0].call('qstatus')).body, { penaltyUntil: null, matchesToday: 1 });
  } finally { await S.pg.close(); }
});
test('2v2 ประกอบคู่เป็นทีมเดียวกันครบสี่ที่นั่ง', async () => {
  const S = await boot(), U = await users(S, 4); try {
    await queue(U.slice(0, 3), 's2'); const G = U.slice(0, 2); for (const u of G) await S.db.q('update queue set party = $2 where player = $1', [u.id, G[0].id]);
    for (let i = 0; i < U.length; i++) await S.db.q("update queue set at = now() - ($2 * interval '1 second') where player = $1", [U[i].id, U.length - i]);
    const got = await queue(U, 's2'); for (const r of got) assert.equal(r.state, 'ready', JSON.stringify(got)); assert.equal(new Set(got.map(r => r.code)).size, 1, JSON.stringify(got));
    assert.deepEqual(got.map(r => r.seat).sort((a, b) => a - b), [0, 1, 2, 3]);
    assert.equal(got[U.indexOf(G[0])].team, got[U.indexOf(G[1])].team);
    assert.equal((await S.db.q("select seats from qmatches where kind = 's2'"))[0].seats.length, 4);
  } finally { await S.pg.close(); }
});
test('ดาวต่างกันเกินสามสิบแบ่งเป็นสองห้อง แม้แถวเก่าไม่มีผลต่อเพดานดาว', async () => {
  const S = await boot(), U = await users(S, 8); try {
    await stars(S, U.slice(0, 4), 100); await stars(S, U.slice(4), 0); await queue(U.slice(0, 4), 's2');
    const M = await S.db.q('select id, seats from qmatches'); assert.equal(M.length, 1, JSON.stringify(M)); assert.ok(M[0].seats.every(s => U.slice(0, 4).some(u => u.id === s.p)));
    await queue(U.slice(4), 's2'); const M2 = await S.db.q('select id, seats from qmatches'); assert.equal(M2.length, 2); assert.notEqual(M2[0].id, M2[1].id); assert.ok(M2[1].seats.every(s => U.slice(4).some(u => u.id === s.p)));
    for (const m of M) assert.equal(new Set(m.seats.map(s => s.p === U[0].id || U.slice(0, 4).some(u => u.id === s.p) ? 100 : 0)).size, 1);
  } finally { await S.pg.close(); }
});
test('รอคิวจบได้ไม่ครบตอบจำนวนจริงและเวลารอเดิม แม้ poll ซ้ำ', async () => {
  const S = await boot(), u = await S.user('มะลิ'); try {
    const other = await S.user('เพื่อน'); await u.call('queue', { kind: 's4', sim: CP.SIM });
    await S.db.q("update queue set at = now() - interval '10 seconds' where player = $1", [u.id]);
    const now = Date.now(), r = (await u.call('queue', { kind: 's4', sim: CP.SIM })).body;
    assert.deepEqual(Object.keys(r).sort(), ['n', 'need', 'since', 'state']); assert.equal(r.state, 'wait'); assert.equal(r.n, 1); assert.equal(r.need, 8); assert.ok(Math.abs(r.since - now + 10000) < 2000);
    await u.call('queue', { kind: 's2', sim: 'other' }); assert.equal((await S.db.q('select 1 from queue where player = $1', [u.id])).length, 1); assert.equal((await S.db.q('select 1 from queue where player = $1', [other.id])).length, 0);
    await u.call('unqueue'); assert.equal((await S.db.q('select 1 from queue')).length, 0);
  } finally { await S.pg.close(); }
});
test('ถอนหลังยี่สิบวินาทีให้โทษทุกคน และถอนซ้ำระหว่างแข่งพร้อมกันคิดครั้งเดียว', async () => {
  const S = await boot(); let A; try {
    A = await form(S, 's2'); await S.db.q("update qmatches set at = now() - interval '21 seconds' where id = $1", [A.id]);
    await Promise.all(A.U.map(u => u.call('unqueue', { abandon: true })));
    const P = await S.db.q('select * from qpenalty order by player'); assert.equal(P.length, 4); for (const p of P) assert.equal(p.n, 1); assert.equal((await S.db.q('select 1 from queue')).length, 0);
    for (const u of A.U) { const r = (await u.call('queue', { kind: 's2', sim: CP.SIM })).body; assert.equal(r.state, 'cool'); assert.ok(r.until > Date.now() + 290000 && r.until <= Date.now() + 301000); }
    assert.equal((await S.db.q('select 1 from queue')).length, 0);
    await S.db.q("update qpenalty set until = now() - interval '1 second'"); A = await form(S, 's2', A.U); assert.equal((await S.db.q("update qmatches set at = now() - interval '21 seconds' where id = $1 returning id", [A.id])).length, 1);
    assert.equal((await S.db.q('select m from queue where player = $1', [A.U[0].id]))[0].m, A.id);
    assert.ok((await S.db.q('select extract(epoch from now() - at)::float8 as age from qmatches where id = $1', [A.id]))[0].age > 20);
    assert.equal((await S.db.q("select id from qmatches where id = $1 and at < now() - interval '20 seconds'", [A.id])).length, 1);
    await A.U[0].call('unqueue', { abandon: true }); const P2 = await S.db.q('select n from qpenalty where player = any ($1::uuid[]) order by player', [A.U.map(u => u.id)]); assert.deepEqual(P2.map(p => p.n), [2, 2, 2, 2]);
  } finally { await S.pg.close(); }
});
test('รายงานบันทึกรหัสบัญชีและ replay แต่ข้อมูลใหญ่ รายงานตัวเอง ข้อมูลผิดรูปไม่ผ่าน', async () => {
  const S = await boot(), a = await S.user('มะลิ'), b = await S.user('โข่ง'), c = await b.call('me'); try {
    const replay = { spec: {}, logs: [[]], left: [null, null] }, body = { room: 'A<>B-1?', card: c.body.player.card, why: 'cheat', note: ' bad\u0000\nname ', replay };
    assert.deepEqual((await a.call('report', body)).body, { ok: 1 }); const r = (await S.db.q('select * from reports'))[0];
    assert.equal(r.by, a.id); assert.equal(r.about, b.id); assert.equal(r.room, 'AB-1'); assert.equal(r.why, 'cheat'); assert.equal(r.note, ' badname '); assert.deepEqual(r.replay, replay);
    assert.equal((await a.call('report', { ...body, replay: { ...replay, logs: ['x'.repeat(60001)] } })).status, 400);
    assert.equal((await b.call('report', { ...body, card: card(b.id) })).status, 400);
    for (const bad of [{ spec: [] }, { logs: {} }, { left: {} }, { logs: Array(9).fill([]) }]) assert.equal((await a.call('report', { ...body, replay: { ...replay, ...bad } })).status, 400);
    assert.equal((await a.call('report', { ...body, why: 'unknown' })).status, 400); assert.equal((await S.db.q('select 1 from reports')).length, 1);
  } finally { await S.pg.close(); }
});
test('คิวและรายงานบนฐานข้อมูลที่ยังไม่เปิดตารางตอบ 503', async () => {
  for (const table of ['queue', 'reports']) {
    const S = await boot(table); try { const a = await S.user('มะลิ'), b = await S.user('โข่ง'), me = (await b.call('me')).body; assert.equal((await a.call(table === 'queue' ? 'queue' : 'report', table === 'queue' ? { kind: 's4', sim: CP.SIM } : { card: me.player.card, why: 'other' })).status, 503); }
    finally { await S.pg.close(); }
  }
});
test('ตัวช่วย Queue ส่งผ่านบัญชีเดิมและจบ poll เมื่อ ready', async () => {
  require('../js/queue.js'); const Queue = CP.Queue, old = Queue.acc; try {
    assert.deepEqual(CP.QKIND.s4, { seats: 8, team: 2, name: '4v4' }); assert.deepEqual(CP.QKIND.s2, { seats: 4, team: 2, name: '2v2' }); assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map(n => CP.qSeat(n, 's4')), [0, 0, 0, 0, 1, 1, 1, 1]); assert.deepEqual([0, 1, 2, 3].map(n => CP.qSeat(n, 's2')), [0, 0, 1, 1]);
    const calls = [], body = { kind: 's2', sim: CP.SIM }; CP.Queue.acc = { queue: async (...p) => { calls.push(['queue', ...p]); return { state: 'ready', code: 'ABCDE' }; }, pals: async (...p) => { calls.push(['pals', ...p]); return { ok: 1 }; }, unqueue: async (...p) => { calls.push(['unqueue', ...p]); return { ok: 1 }; } };
    await new Promise(ok => { Queue.start(body, r => { assert.equal(r.state, 'ready'); ok(); }); }); assert.equal(calls.length, 1); assert.deepEqual(calls[0], ['queue', body, true]);
    assert.deepEqual(await Queue.report({ why: 'other' }), { ok: 1 }); await Queue.leave(true);
    assert.deepEqual(calls[1], ['pals', 'report', { why: 'other' }, true]); assert.deepEqual(calls[2], ['unqueue', { abandon: true }]);
  } finally { CP.Queue.acc = old; }
});
