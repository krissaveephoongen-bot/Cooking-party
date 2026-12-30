// แรงก์ระบบดาว: กติกาดาว ซีซัน การกันปั๊ม และการนับจริงผ่านเซิร์ฟเวอร์
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { PGlite } = require('@electric-sql/pglite'), core = require('../api/_core.js'), CP = globalThis.CP, DT = 1 / 120;
const step = (stars, streak, o) => { const r = CP.rankStep({ stars, streak }, { bot: false, top: false, ...o }); return [r.stars, r.streak, r.why]; };
test('ดาวแปลงเป็นขั้นได้ถูก และมีตราครบทุกขั้น', () => {
  assert.equal(CP.rankOf(0).name, 'ลูกมือ III'); assert.equal(CP.rankOf(20).name, 'กุ๊ก III'); assert.equal(CP.rankOf(20).s, 2); assert.equal(CP.rankOf(21).name, 'กุ๊ก II'); assert.equal(CP.rankOf(53).name, 'เฮดเชฟ I'); assert.deepEqual([CP.rankOf(60).t, CP.rankOf(60).d, CP.rankOf(60).s], [6, 0, 6]); assert.equal(CP.rankOf(NaN).t, 0);
  assert.equal(new Set(Array.from({ length: 80 }, (_, i) => CP.rankOf(i).name)).size, 19); for (let t = 0; t < 7; t++) assert.ok(fs.existsSync(path.join(__dirname, `../art/ui/rank/rank${t}.webp`)));
});
test('ชนะ แพ้ เสมอ โบนัส และเพดานบอท', () => {
  assert.deepEqual(step(10, 0, { win: 1 }), [11, 1, '']); assert.deepEqual(step(10, 5, { win: -1 }), [9, 0, '']); assert.deepEqual(step(10, 5, { win: 0 }), [10, 0, '']);
  assert.deepEqual(step(8, 0, { win: -1 }), [8, 0, 'safe']); assert.deepEqual(step(9, 0, { win: -1 }), [8, 0, '']); assert.deepEqual(step(30, 0, { win: -1, top: true }), [30, 0, 'top']);
  assert.deepEqual(step(10, 2, { win: 1 }), [12, 3, 'streak']); assert.deepEqual(step(35, 9, { win: 1 }), [37, 10, 'streak']); assert.deepEqual(step(36, 9, { win: 1 }), [37, 10, '']);
  assert.deepEqual(step(25, 5, { win: 1, bot: true }), [26, 6, '']); assert.deepEqual(step(26, 5, { win: 1, bot: true }), [26, 6, 'cap']); assert.deepEqual(step(26, 0, { win: 1 }), [27, 1, '']); assert.deepEqual(step(27, 4, { win: -1, bot: true }), [27, 4, 'bot']);
  assert.equal(CP.rankFade(70, 1), 45); assert.equal(CP.rankFade(40, 1), 31); assert.equal(CP.rankFade(40, 2), 22); assert.equal(CP.rankFade(5, 3), 0);
  assert.equal(CP.seasonOf(Date.parse('2027-01-01T00:00:00+07:00')) - CP.seasonOf(Date.parse('2026-12-31T23:59:59+07:00')), 1);
});

const menu = CP.MAPS[0].menu.map(r => CP.RECIPES.indexOf(r));
async function boot(google = '') {
  const pg = new PGlite(); await pg.exec(fs.readFileSync(path.join(__dirname, '../server/schema.sql'), 'utf8')); const db = { q: async (t, p) => (await pg.query(t, p)).rows, tx: L => pg.transaction(async t => { for (const [a, b] of L) await t.query(a, b); }) }, h = core(db, { google, certs: async () => [] });
  const user = async name => { const u = { token: '', async call(op, body = {}) { const r = await h({ op, body, token: u.token, ip: '1' }); if (r.token !== undefined) u.token = r.token; return r; } }; u.id = (await u.call('me', { create: 1, name })).body.player.id; return u; };
  return { db, user };
}
// คนที่ idle ยืนเฉย ๆ ฝั่งที่มีสมองจึงชนะแน่
function play(r, players, brains) {
  const w = new CP.World({ map: CP.buildStage(0, CP.cleanMenu(menu)), level: 0, players, seed: r.seed, duration: r.duration }), logs = players.map(p => p.ctrl === 'bot' ? null : []), mind = players.map(() => ({})); let dice = 7;
  while (!w.over) w.step(DT, w.players.map((p, i) => { if (!logs[i]) return CP.botInput(w, p, DT); let x = CP.tidy({ x: 0, z: 0 }); if (brains.includes(i)) { const keep = p.bot; p.bot = mind[i]; w.rnd = () => (dice = dice * 16807 % 2147483647) / 2147483647; x = CP.tidy(CP.botInput(w, p, DT)); delete w.rnd; p.bot = keep; } CP.logPut(logs[i], x); return x; }));
  return { score: w.score, logs };
}
async function match(S, seats, brains, lie) { // seats = ผู้เล่นตามที่นั่ง null = บอท ที่แรกเป็นหัวห้อง
  const slots = seats.map((u, i) => ({ animal: i, human: !!u })), r = (await seats[0].call('start', { kind: 'team', map: 0, menu, level: 0, seat: 0, slots, sim: CP.SIM })).body; assert.ok(r.id, JSON.stringify(r));
  for (let i = 1; i < seats.length; i++) if (seats[i]) assert.equal((await seats[i].call('join', { id: r.id, seat: i })).status, 200);
  const g = play(r, slots.map((s, i) => ({ animal: i, team: seats.length === 2 ? i : i >> 1, ctrl: s.human ? 'net' : 'bot' })), brains); await S.db.q("update runs set started = now() - interval '185 seconds' where id = $1", [r.id]);
  const host = seats[0].call('submit', { id: r.id, logs: g.logs }); for (let i = 1; i < seats.length; i++) if (seats[i]) await seats[i].call('confirm', { id: r.id, scores: lie ? [9, 9] : g.score }); const out = (await host).body; assert.deepEqual(out.scores, g.score);
  return { score: g.score, star: await Promise.all(seats.map(async u => u && (await u.call('match', { id: r.id })).body.star)) };
}
const set = (S, u, stars, back = 0) => S.db.q('insert into ranks (player, season, stars) values ($1, $2, $3) on conflict (player, season) do update set stars = $3', [u.id, CP.seasonOf(Date.now()) - back, stars]);

test('1 ต่อ 1 ออนไลน์: ชนะได้ดาว แพ้เสียดาว ผลไม่ตรงไม่นับ และคู่เดิมนับวันละ 3 ตา', async () => {
  const S = await boot(), a = await S.user('มะลิ'), b = await S.user('โข่ง'); await set(S, a, 12); await set(S, b, 12);
  const no = await match(S, [a, b], [0], true); assert.ok(no.score[0] > no.score[1]); assert.deepEqual(no.star, [null, null]);
  for (const [x, y] of [[13, 11], [14, 10], [16, 9]]) { const m = await match(S, [a, b], [0]); assert.deepEqual(m.star.map(s => s.stars), [x, y]); }
  const m = await match(S, [a, b], [0]); assert.deepEqual(m.star.map(s => [s.stars, s.why]), [[16, 'pair'], [9, 'pair']]);
  const L = (await b.call('board', { kind: 'rank', week: true })).body; assert.deepEqual(L.rows.map(r => [r.n, r.name, r.stars, r.me]), [[1, 'มะลิ', 16, false], [2, 'โข่ง', 9, true]]); assert.deepEqual([L.mine.n, L.mine.games, L.mine.wins], [2, 3, 0]); assert.ok(!JSON.stringify(L).includes(a.id), 'ไม่เปิดเผยเลขบัญชี');
  assert.equal((await S.db.q('select * from scores')).length, 0, '1 ต่อ 1 ไม่ขึ้นกระดานทีม');
});
test('แข่งกับบอท: นับถึงขั้นกุ๊ก และแพ้แต่คะแนนสูงสุดไม่เสียดาว', async () => {
  const S = await boot(), a = await S.user('มะลิ'), one = await match(S, [a, null], []); assert.equal(one.star[0].stars, 0); assert.ok(['safe', ''].includes(one.star[0].why));
  await set(S, a, 27); const hi = await match(S, [a, null], [0]); assert.deepEqual([hi.star[0].stars, hi.star[0].why], [27, 'bot']);
  const b = await S.user('โข่ง'), c = await S.user('ก้าบ'), d = await S.user('ปุย'); for (const u of [a, b, c, d]) await set(S, u, 30);
  const m = await match(S, [a, b, c, d], [0, 2, 3]), lose = m.score[0] > m.score[1] ? 1 : 0; assert.notEqual(m.score[0], m.score[1]);
  m.star.forEach((s, i) => { if (i >> 1 !== lose) assert.equal(s.stars, 31); else assert.equal(s.stars, s.why === 'top' ? 30 : 29); });
});
test('ซีซันใหม่ลดหนึ่งขั้นใหญ่ ซีซันก่อนยังดูได้ และกรองบัญชีที่ไม่ผูก Google', async () => {
  const S = await boot('x'), a = await S.user('มะลิ'), b = await S.user('โข่ง'); await set(S, a, 40, 1); await set(S, b, 60, 1); await S.db.q("update players set google_sub = 's' where id = $1", [a.id]);
  const now = (await a.call('board', { kind: 'rank', week: true })).body, old = (await a.call('board', { kind: 'rank', week: false })).body; assert.deepEqual([now.rows.length, now.mine.stars, now.mine.n], [0, 31, null]); assert.deepEqual(old.rows.map(r => [r.name, r.stars, r.me]), [['มะลิ', 40, true]]);
  const m = await match(S, [a, b], [0]); assert.deepEqual(m.star.map(s => [s.was, s.stars]), [[31, 32], [45, 44]]);
});

// เล่นจริงแล้วมีคนออกกลางเกม: swaps ส่งต่อที่นั่งให้บอทตั้งแต่ก้าวที่กำหนด
function cut(r, n, brains, swaps) {
  const players = Array.from({ length: n }, (_, i) => ({ animal: i, team: n === 2 ? i : i >> 1, ctrl: 'net' })), w = new CP.World({ map: CP.buildStage(0, CP.cleanMenu(menu)), level: 0, players, seed: r.seed, duration: r.duration }), logs = players.map(() => []), mind = players.map(() => ({})); let dice = 7, t = 0, at = 0;
  for (; !w.over; t++) { for (; at < swaps.length && swaps[at][0] === t; at++) CP.handOver(w, swaps[at][1], !!swaps[at][2]);
    w.step(DT, w.players.map((p, i) => { if (p.bot) return CP.botInput(w, p, DT); let x = CP.tidy({ x: 0, z: 0 }); if (brains.includes(i)) { p.bot = mind[i]; w.rnd = () => (dice = dice * 16807 % 2147483647) / 2147483647; x = CP.tidy(CP.botInput(w, p, DT)); delete w.rnd; p.bot = null; } CP.logPut(logs[i], x); return x; })); }
  return { score: w.score, logs };
}
const open = async (S, seats, on = true) => { const r = (await seats[0].call('start', { kind: 'team', map: 0, menu, level: 0, seat: 0, slots: seats.map((u, i) => ({ animal: i, human: true })), sim: CP.SIM })).body; for (let i = 1; i < seats.length; i++) assert.equal((await seats[i].call('join', { id: r.id, seat: i })).status, 200); if (on) await seats[0].call('begin', { id: r.id }); return r; };
const old = (S, r, sec) => S.db.q("update runs set started = now() - $2 * interval '1 second' where id = $1", [r.id, sec]), past = (S, r, sec) => S.db.q("update runs set ended = now() - $2 * interval '1 second' where id = $1", [r.id, sec]);
const got = async (S, r, L) => { const out = []; for (const u of L) { const s = (await u.call('match', { id: r.id })).body.star; out.push(s && [s.stars - s.was, s.why]); } return out; };
const duo = async () => { const S = await boot(), a = await S.user('มะลิ'), b = await S.user('โข่ง'); await set(S, a, 30); await set(S, b, 30); return { S, a, b }; };

test('เพื่อนออกกลางเกม: เสียดาว บอทเล่นแทน คนที่อยู่ต่อได้ดาวเมื่อชนะ', async () => {
  const { S, a, b } = await duo(), r = await open(S, [a, b]), sw = [[2400, 1, 1]], g = cut(r, 2, [0], sw); assert.ok(g.score[0] > g.score[1]); await b.call('quit', { id: r.id }); await a.call('gone', { id: r.id, seat: 1 }); assert.deepEqual(await got(S, r, [a, b]), [null, null], 'ยังไม่จบเกม');
  await old(S, r, 185); const o = await a.call('submit', { id: r.id, logs: g.logs, swaps: sw }); assert.deepEqual(o.body.scores, g.score, 'เดินซ้ำแล้วได้คะแนนเดียวกัน');
  await past(S, r, 9); assert.deepEqual(await got(S, r, [a, b]), [[1, ''], [-1, 'left']]); assert.deepEqual(await got(S, r, [a, b]), [[1, ''], [-1, 'left']], 'คิดครั้งเดียว');
});
test('เน็ตเพื่อนหลุดเงียบ ๆ ก็เสียดาว แต่กลับมาทันและยืนยันผลแล้วไม่เสีย', async () => {
  const { S, a, b } = await duo(); let r = await open(S, [a, b]), sw = [[2400, 1, 1]], g = cut(r, 2, [0], sw); await a.call('gone', { id: r.id, seat: 1 }); await old(S, r, 185); await a.call('submit', { id: r.id, logs: g.logs, swaps: sw }); assert.deepEqual(await got(S, r, [a, b]), [null, null], 'รอก่อน 8 วินาที'); await past(S, r, 9); assert.deepEqual(await got(S, r, [a, b]), [[1, ''], [-1, 'left']]);
  r = await open(S, [a, b]); sw = [[2400, 1, 1], [3600, 1, 0]]; g = cut(r, 2, [1], sw); await b.call('quit', { id: r.id }); await a.call('gone', { id: r.id, seat: 1 }); assert.equal((await b.call('join', { id: r.id, seat: 1 })).status, 200); await old(S, r, 185); assert.deepEqual((await a.call('submit', { id: r.id, logs: g.logs, swaps: sw })).body.scores, g.score); await b.call('confirm', { id: r.id, scores: g.score });
  const d = Math.sign(g.score[0] - g.score[1]), v = await got(S, r, [a, b]); assert.deepEqual(v.map(x => x[0]), [d, -d]); assert.ok(v.every(x => x[1] === ''));
});
test('หัวห้องออก: เสียดาว อีกฝ่ายชนะเลย ทั้งกดออก เริ่มตาใหม่ และหายไปเฉย ๆ', async () => {
  const win = [[-1, 'left'], [1, 'forfeit']];
  { const { S, a, b } = await duo(), r = await open(S, [a, b]); assert.deepEqual((await a.call('quit', { id: r.id })).body.star.why, 'left'); await b.call('lost', { id: r.id }); assert.deepEqual(await got(S, r, [a, b]), win); }
  { const { S, a, b } = await duo(), r = await open(S, [a, b]); await b.call('lost', { id: r.id }); assert.deepEqual(await got(S, r, [a, b]), [null, null]); await a.call('start', { kind: 'team', map: 0, menu, level: 0, seat: 0, slots: [{ animal: 0, human: true }, { animal: 1 }], sim: CP.SIM }); assert.deepEqual(await got(S, r, [a, b]), win); }
  { const { S, a, b } = await duo(), r = await open(S, [a, b]); await old(S, r, 1200); assert.equal((await b.call('board', { kind: 'rank', week: true })).body.mine.stars, 31, 'เปิดหน้าแรงก์แล้วคิดดาวที่ค้าง'); assert.deepEqual(await got(S, r, [a, b]), win); }
});
test('ออกกลางเกม: กรณีที่ไม่นับ และการลองโกง', async () => {
  { const { S, a, b } = await duo(), r = await open(S, [a, b], false); await a.call('start', { kind: 'team', map: 0, menu, level: 0, seat: 0, slots: [{ animal: 0, human: true }, { animal: 1 }], sim: CP.SIM }); assert.deepEqual(await got(S, r, [a, b]), [null, null], 'ยังไม่เริ่มเล่น'); }
  { const { S, a, b } = await duo(), r = await open(S, [a, b]), sw = [[2400, 1, 1]], g = cut(r, 2, [0], sw); await b.call('lost', { id: r.id }); await a.call('gone', { id: r.id, seat: 1 }); await old(S, r, 185); await a.call('submit', { id: r.id, logs: g.logs, swaps: sw }); await past(S, r, 99); assert.deepEqual(await got(S, r, [a, b]), [null, null], 'ต่างบอกว่าอีกฝ่ายหลุด'); }
  { const { S, a, b } = await duo(), r = await open(S, [a, b]), g = cut(r, 2, [0], []); await a.call('gone', { id: r.id, seat: 1 }); await old(S, r, 185); await a.call('submit', { id: r.id, logs: g.logs }); await b.call('lost', { id: r.id }); await b.call('confirm', { id: r.id, scores: g.score }); assert.deepEqual(await got(S, r, [a, b]), [[1, ''], [-1, '']], 'อ้างว่าหัวห้องหายหลังเกมจบไม่ได้ และหัวห้องอ้างว่าเพื่อนหลุดไม่ได้'); }
  { const { S, a, b } = await duo(), x = await S.user('ก้าบ'), r = await open(S, [a, b]); for (const op of ['quit', 'lost', 'gone', 'begin']) await x.call(op, { id: r.id, seat: 1 }); await b.call('gone', { id: r.id, seat: 0 }); const q = (await S.db.q('select status, result from runs where id = $1', [r.id]))[0]; assert.deepEqual([q.status, q.result], ['open', { on: 1 }], 'คนนอกและเพื่อนแก้แทนไม่ได้'); }
  { const S = await boot(), a = await S.user('มะลิ'); await set(S, a, 12); const slots = [{ animal: 0, human: true }, { animal: 1 }], go = async () => { const r = (await a.call('start', { kind: 'team', map: 0, menu, level: 0, seat: 0, slots, sim: CP.SIM })).body; await a.call('begin', { id: r.id }); return (await a.call('quit', { id: r.id })).body.star; }; assert.deepEqual([(await go()).stars, (await go()).why], [11, 'left'], 'หนีบอทก็เสีย'); await set(S, a, 5); assert.equal((await go()).stars, 5, 'ขั้นลูกมือไม่เสีย'); }
});
test('2 ต่อ 2: คนออกเสียดาว เพื่อนร่วมทีมแพ้แล้วไม่เสีย', async () => {
  const S = await boot(), U = []; for (const n of ['มะลิ', 'โข่ง', 'ก้าบ', 'ปุย']) { U.push(await S.user(n)); await set(S, U.at(-1), 30); }
  const r = await open(S, U), sw = [[1200, 3, 1]], g = cut(r, 4, [0, 1], sw); assert.ok(g.score[0] > g.score[1], String(g.score)); await U[3].call('quit', { id: r.id }); await U[0].call('gone', { id: r.id, seat: 3 }); await old(S, r, 185); await U[0].call('submit', { id: r.id, logs: g.logs, swaps: sw }); for (const i of [1, 2]) await U[i].call('confirm', { id: r.id, scores: g.score }); await past(S, r, 9);
  assert.deepEqual(await got(S, r, U), [[1, ''], [1, ''], [0, 'mate'], [-1, 'left']]);
});
test('เปลี่ยนมือที่นั่ง: ข้อมูลผิดรูปไม่ผ่าน', () => {
  const spec = { map: 0, duration: 5, seed: 1, level: 0, players: [{ animal: 0, team: 0, ctrl: 'net' }, { animal: 1, team: 1, ctrl: 'bot' }] }, L = [[600, 0, 0, 0], null];
  for (const sw of [{}, [[1, 1, 1]], [[-1, 0, 1]], [[5, 0, 2]], [[9, 0, 1], [3, 0, 0]], Array(61).fill([1, 0, 1]), [null]]) assert.equal(CP.replay(spec, L, sw).bad, 'shape');
});
