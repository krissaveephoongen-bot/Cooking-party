// แรงก์ระบบดาว: กติกาดาว ซีซัน การกันปั๊ม และการนับจริงผ่านเซิร์ฟเวอร์
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { PGlite } = require('@electric-sql/pglite'), core = require('../api/_core.js'), CP = globalThis.CP, DT = 1 / 120;
// เซิร์ฟเวอร์สุ่มเลขเกมทุกตา เทสต์ที่ต้องรู้ว่าใครชนะจึงล็อกลำดับเลขไว้ ไม่งั้นบางครั้งบอทพลิกชนะ
const rand = crypto.randomInt; let deal = 0; crypto.randomInt = (...a) => a[1] === 2 ** 31 ? ++deal * 7919 : rand(...a);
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
function play(r, players, brains, out = []) { // out[i] = คนที่นั่ง i ออกที่ก้าวไหน
  const w = new CP.World({ map: CP.buildStage(0, CP.cleanMenu(menu)), level: 0, players, seed: r.seed, duration: r.duration }), logs = players.map(p => p.ctrl === 'bot' ? null : []), mind = players.map(() => ({})); let dice = 7;
  for (let n = 0; !w.over; n++) w.step(DT, w.players.map((p, i) => { if (out[i] === n) CP.toBot(p); if (p.bot) return CP.botInput(w, p, DT); let x = CP.tidy({ x: 0, z: 0 }); if (brains.includes(i)) { const keep = p.bot; p.bot = mind[i]; w.rnd = () => (dice = dice * 16807 % 2147483647) / 2147483647; x = CP.tidy(CP.botInput(w, p, DT)); delete w.rnd; p.bot = keep; } CP.logPut(logs[i], x); return x; }));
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
test('โล่กันดาว: กันได้วันละหนึ่งใบ ใบที่เหลือไม่ถูกใช้', async () => {
  const S = await boot(), a = await S.user('มะลิ'), b = await S.user('โข่ง'); await set(S, a, 12); await set(S, b, 12); await S.db.q(`insert into wallets (player, own) values ($1, '{"guard":2}') on conflict (player) do update set own = excluded.own`, [b.id]);
  const m = await match(S, [a, b], [0]), n = await match(S, [a, b], [0]); assert.deepEqual([m, n].map(x => [x.star[1].stars, x.star[1].why]), [[12, 'guard'], [11, '']]); assert.equal((await b.call('wallet')).body.wallet.own.guard, 1);
});
test('ซีซันใหม่ลดหนึ่งขั้นใหญ่ ซีซันก่อนยังดูได้ และกรองบัญชีที่ไม่ผูก Google', async () => {
  const S = await boot('x'), a = await S.user('มะลิ'), b = await S.user('โข่ง'); await set(S, a, 40, 1); await set(S, b, 60, 1); await S.db.q("update players set google_sub = 's' where id = $1", [a.id]);
  const now = (await a.call('board', { kind: 'rank', week: true })).body, old = (await a.call('board', { kind: 'rank', week: false })).body; assert.deepEqual([now.rows.length, now.mine.stars, now.mine.n], [0, 31, null]); assert.deepEqual(old.rows.map(r => [r.name, r.stars, r.me]), [['มะลิ', 40, true]]);
  const m = await match(S, [a, b], [0]); assert.deepEqual(m.star.map(s => [s.was, s.stars]), [[31, 32], [45, 44]]);
});

// เปิดตา เล่น แล้วให้คนที่นั่ง who ออกตอนวินาทีที่ sec  how = quit กดออก, null หายเงียบ, here แจ้งว่ายังอยู่
async function leaver(S, seats, brains, who, sec, how, ago = 0) {
  const slots = seats.map((u, i) => ({ animal: i, human: !!u })), r = (await seats[0].call('start', { kind: 'team', map: 0, menu, level: 0, seat: 0, slots, sim: CP.SIM })).body; assert.ok(r.id, JSON.stringify(r));
  for (let i = 1; i < seats.length; i++) if (seats[i]) await seats[i].call('join', { id: r.id, seat: i }); const out = seats.map((u, i) => i === who ? sec * 120 : null), age = s => S.db.q('update runs set started = now() - make_interval(secs => $2) where id = $1', [r.id, s]);
  await age(sec); if (how) await seats[who].call(how, { id: r.id }); if (!who) return { id: r.id, star: await stars(S, seats, r.id) };
  const g = play(r, slots.map((s, i) => ({ animal: i, team: seats.length === 2 ? i : i >> 1, ctrl: s.human ? 'net' : 'bot' })), brains, out); await age(185); const res = await seats[0].call('submit', { id: r.id, logs: g.logs, left: out }); assert.deepEqual(res.body.scores, g.score, 'เดินซ้ำไม่ตรง ' + JSON.stringify(res.body).slice(0, 200));
  for (let i = 1; i < seats.length; i++) if (seats[i] && i !== who) await seats[i].call('confirm', { id: r.id, scores: g.score }); if (ago) await S.db.q('update runs set ended = now() - make_interval(secs => $2) where id = $1', [r.id, ago]);
  return { id: r.id, score: g.score, star: await stars(S, seats, r.id) };
}
const stars = (S, seats, id) => Promise.all(seats.map(async u => u && (await u.call('match', { id })).body.star)), brief = L => L.map(s => s && [s.stars, s.why]);
test('ออกกลางเกม: คนออกเสียดาว คนอยู่ต่อชนะได้ดาว และส่งซ้ำไม่คิดซ้ำ', async () => {
  const S = await boot(), a = await S.user('มะลิ'), b = await S.user('โข่ง'); await set(S, a, 12); await set(S, b, 12);
  const m = await leaver(S, [a, b], [0], 1, 90, 'quit'); assert.ok(m.score[0] > m.score[1]); assert.deepEqual(brief(m.star), [[13, ''], [11, 'quit']]);
  await b.call('quit', { id: m.id }); await b.call('confirm', { id: m.id, scores: m.score }); assert.deepEqual(brief(await stars(S, [a, b], m.id)), [[13, ''], [11, 'quit']]);
  const lost = await leaver(S, [a, b], [0], 1, 90, null); assert.deepEqual(brief(lost.star), [[14, ''], [10, 'quit']], 'หายเงียบนับว่าออก');
  const here = await leaver(S, [a, b], [0], 1, 90, 'here'); assert.deepEqual(here.star, [null, null], 'แจ้งว่ายังอยู่ ไม่นับทั้งคู่');
  const early = await leaver(S, [a, b], [0], 1, 5, 'quit'); assert.deepEqual(early.star, [null, null], 'ออกช่วงเริ่มเกมไม่นับ');
});
test('หายเงียบตอนใกล้จบ รอ 12 วินาทีก่อนตัดสิน', async () => {
  const S = await boot(), a = await S.user('มะลิ'), b = await S.user('โข่ง'); await set(S, a, 12); await set(S, b, 12);
  const m = await leaver(S, [a, b], [0], 1, 175, null); assert.deepEqual(m.star, [null, null]); await S.db.q("update runs set ended = now() - interval '13 seconds' where id = $1", [m.id]); await a.call('match', { id: m.id }); assert.deepEqual(brief(await stars(S, [a, b], m.id)), [[13, ''], [11, 'quit']]);
});
test('หัวห้องออก: เสียดาว อีกฝั่งชนะบายเมื่อเกินหนึ่งนาที และหายเงียบคิดตอนเปิดตาใหม่', async () => {
  const S = await boot(), a = await S.user('มะลิ'), b = await S.user('โข่ง'); await set(S, a, 20); await set(S, b, 20);
  assert.deepEqual(brief((await leaver(S, [a, b], [], 0, 30, 'quit')).star), [[19, 'quit'], null]); const m = await leaver(S, [a, b], [], 0, 100, 'quit'); assert.deepEqual(brief(m.star), [[18, 'quit'], [21, '']]);
  assert.notEqual((await a.call('submit', { id: m.id, logs: [[1, 0, 0, 0], [1, 0, 0, 0]] })).status, 200, 'ออกแล้วส่งผลไม่ได้');
  const g = await leaver(S, [a, b], [], 0, 100, null); assert.deepEqual(g.star, [null, null]); await b.call('here', { id: g.id }); await a.call('start', { kind: 'team', map: 0, menu, level: 0, seat: 0, slots: [{ animal: 0, human: true }, { animal: 1, human: false }], sim: CP.SIM }); assert.deepEqual(brief(await stars(S, [a, b], g.id)), [[17, 'quit'], [22, '']]);
  await set(S, a, 12); const bot = await leaver(S, [a, null], [], 0, 60, 'quit'); assert.deepEqual(brief([bot.star[0]]), [[11, 'quit']], 'แข่งกับบอทแล้วออกก็เสียดาว');
});
test('2 ต่อ 2: เพื่อนร่วมทีมออก แพ้ไม่เสียดาว และหัวห้องอ้างว่าตัวเองออกไม่ได้', async () => {
  const S = await boot(), U = []; for (const n of ['มะลิ', 'โข่ง', 'ก้าบ', 'ปุย']) { const u = await S.user(n); await set(S, u, 30); U.push(u); }
  const m = await leaver(S, U, [2, 3], 1, 60, 'quit'), lose = m.score[0] < m.score[1]; assert.ok(lose, 'ทีมที่มีคนยืนเฉยควรแพ้ ' + m.score); assert.equal(m.star[0].stars, 30); assert.ok(['mate', 'top'].includes(m.star[0].why)); assert.deepEqual(brief(m.star.slice(1)), [[29, 'quit'], [31, ''], [31, '']]);
  const r = (await U[0].call('start', { kind: 'team', map: 0, menu, level: 0, seat: 0, slots: [{ animal: 0, human: true }, { animal: 1, human: false }], sim: CP.SIM })).body; assert.equal((await U[0].call('submit', { id: r.id, logs: [[], null], left: [0, null] })).status, 422);
});
