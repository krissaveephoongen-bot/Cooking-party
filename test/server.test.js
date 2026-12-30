// ทดสอบเซิร์ฟเวอร์จริงกับ Postgres ในหน่วยความจำ (PGlite) รวมการลองโกงแบบต่าง ๆ
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { PGlite } = require('@electric-sql/pglite'), core = require('../api/_core.js'), CP = globalThis.CP, DT = 1 / 120;
const root = path.join(__dirname, '..');
let kid = 0;
async function boot(google = '') { const id = 'k' + ++kid; // เซิร์ฟเวอร์จำคีย์ Google ข้ามเทสต์ แต่ละเทสต์จึงใช้เลขคีย์ของตัวเอง
  const pg = new PGlite(); await pg.exec(fs.readFileSync(root + '/server/schema.sql', 'utf8'));
  const db = { q: async (t, p) => (await pg.query(t, p)).rows, tx: L => pg.transaction(async t => { for (const [a, b] of L) await t.query(a, b); }) }, key = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const env = { google, certs: async () => [{ ...key.publicKey.export({ format: 'jwk' }), kid: id }] }, handle = core(db, env);
  const user = (ip = '1') => { const u = { token: '', async call(op, body) { const r = await handle({ op, body, token: u.token, ip }); if (r.token !== undefined) u.token = r.token; return r; } }; return u; };
  const card = (sub, o = {}, k = key) => { const e = x => Buffer.from(JSON.stringify(x)).toString('base64url'), now = Date.now() / 1000 | 0, b = e({ alg: 'RS256', kid: id }) + '.' + e({ iss: 'https://accounts.google.com', aud: google, sub, iat: now, exp: now + 600, ...o }); return b + '.' + crypto.sign('RSA-SHA256', Buffer.from(b), k.privateKey).toString('base64url'); };
  const age = (id, sec) => db.q("update runs set started = now() - $2 * interval '1 second' where id = $1", [id, sec]);
  return { db, user, card, age, pg };
}
// เล่นแทนคนด้วยสมองบอท แต่ส่งเป็นปุ่มเหมือนเครื่องผู้เล่น
function play(r, o, humans) {
  const w = new CP.World({ ...o, seed: r.seed, duration: r.duration }), logs = w.players.map((p, i) => humans.includes(i) ? [] : null), brain = w.players.map(p => p.bot || {}); let dice = 7; // สมองที่เล่นแทนคนใช้ลูกเต๋าของตัวเอง ไม่แตะเลขสุ่มของเกม
  while (!w.over) w.step(DT, w.players.map((p, i) => { if (!logs[i]) return CP.botInput(w, p, DT); const keep = p.bot; p.bot = brain[i]; w.rnd = () => (dice = dice * 16807 % 2147483647) / 2147483647; const x = CP.tidy(CP.botInput(w, p, DT)); delete w.rnd; p.bot = keep; CP.logPut(logs[i], x); return x; }));
  return { w, logs };
}
const me1 = [{ animal: 0, team: 0, ctrl: 'p1' }], SIM = CP.SIM;
CP.CBT.on = false; // ของขวัญช่วงทดสอบมีเทสต์ใน shop.test.js
const MENU = CP.roundMenu(0, () => 0, () => 0), ids = MENU.map(r => CP.RECIPES.indexOf(r));
const solo = async (S, u, map = 0) => { const r = (await u.call('start', { kind: 'solo', map, menu: ids, animal: 0, sim: SIM })).body; const g = play(r, { map: CP.focusStage(map, MENU), level: 0, players: me1 }, [0]); return { r, ...g }; };

test('เลขรุ่นกติกาตรงกับไฟล์ (ถ้าไม่ผ่านให้รัน node tools/simver.js)', () => assert.equal(CP.SIM, require('../tools/simver.js')()));

test('กติกาไม่พึ่งของที่แต่ละเบราว์เซอร์ให้ผลต่างกัน', () => {
  for (const f of ['sim', 'bot']) { const s = fs.readFileSync(root + `/js/${f}.js`, 'utf8'); assert.doesNotMatch(s, /Math\.(random|sin|cos|tan|atan2?|exp|log|pow|hypot)\b|Date\.|performance\./, f); for (const m of s.matchAll(/\.sort\((.*?)\)\[|\.sort\((.*?)\);/g)) assert.doesNotMatch(m[0], /rnd|val\(/, 'ห้ามสุ่มในตัวเรียง ' + f); }
});

test('เล่นเดี่ยว: เซิร์ฟเวอร์คิดคะแนนเองได้ตรง และการโกงไม่ผ่าน', async () => {
  const S = await boot(), a = S.user(); assert.equal((await a.call('start', { kind: 'solo', map: 0, menu: ids, sim: SIM })).status, 401);
  assert.equal((await a.call('me', {})).body.player, null); const st = (await a.call('me', { create: 1 })).body; assert.match(st.player.name, /^ปุย\d{4}$/); assert.ok(a.token.length > 40);
  const g = await solo(S, a), score = g.w.score[0]; assert.ok(score > 0);
  assert.equal((await a.call('submit', { id: g.r.id, logs: g.logs, score })).body.error, 'fast', 'ส่งทันทีหลังเริ่ม = เร่งเวลา');
  const h = await solo(S, a); await S.age(h.r.id, 185); const [x, y] = await Promise.all([a.call('submit', { id: h.r.id, logs: h.logs, score: 99999 }), a.call('submit', { id: h.r.id, logs: h.logs })]);
  const ok = x.status === 200 ? x : y; assert.equal(ok.body.score, h.w.score[0], 'ไม่สนคะแนนที่อ้าง'); assert.equal(ok.body.rank, 1); assert.equal((await S.db.q('select * from scores')).length, 1, 'ส่งซ้ำได้แต้มครั้งเดียว');
  assert.equal((await a.call('submit', { id: h.r.id, logs: h.logs })).body.score, h.w.score[0], 'เน็ตหลุดแล้วส่งซ้ำ ได้คำตอบเดิม');
  const j = await solo(S, a); await S.age(j.r.id, 3000); assert.equal((await a.call('submit', { id: j.r.id, logs: j.logs })).body.error, 'late');
  for (const [logs, why] of [[null, 'shape'], [[[1, 0, 0]], 'shape'], [[[1, 500, 0, 0]], 'shape'], [[[1e9, 0, 0, 0]], 'shape'], [[[60, 0, 0, 0]], 'short'], [[Array.from({ length: 21600 }, (_, i) => [1, 0, 0, i % 2 * 2]).flat()], 'macro'], [{ length: 1 }, 'shape']]) { const k = (await a.call('start', { kind: 'solo', map: 0, menu: ids, sim: SIM })).body; await S.age(k.id, 185); assert.equal((await a.call('submit', { id: k.id, logs })).body.error, why); }
  const b = S.user(); await b.call('me', { create: 1 }); const k = await solo(S, a); await S.age(k.r.id, 185); assert.equal((await b.call('submit', { id: k.r.id, logs: k.logs })).body.error, 'run', 'ส่งแทนรอบของคนอื่นไม่ได้');
  assert.equal((await a.call('start', { kind: 'solo', map: 0, menu: ids, sim: 'old' })).body.error, 'reload');
  for (const menu of [undefined, ids.slice(1), [ids[0], ids[0], ids[1]], [...ids.slice(1), CP.RECIPES.findIndex(r => r.id === 'padthai')]]) assert.equal((await a.call('start', { kind: 'solo', map: 0, menu, sim: SIM })).body.error, 'bad', 'เมนูที่สุ่มไม่ได้จริงไม่นับอันดับ');
  const bd = (await b.call('board', { kind: 'solo', map: 'island', week: 1 })).body.rows; assert.equal(bd.length, 1); assert.equal(bd[0].score, h.w.score[0]); assert.equal(bd[0].me, false); assert.ok(!JSON.stringify(bd).includes(st.player.id), 'ไม่เปิดเผยเลขบัญชี');
});

test('เนื้อเรื่อง: ชนะต้องเล่นจริง โควตาอยู่ที่เซิร์ฟเวอร์ และเซฟปลอมไม่ผ่าน', async t => { const open = CP.OPEN_ALL, quota = CP.DAILY.on; CP.DAILY.on = true;
  CP.OPEN_ALL = false; t.after(() => { CP.OPEN_ALL = open; CP.DAILY.on = quota; });
  const S = await boot(), a = S.user(); let st = (await a.call('me', { create: 1, save: { shops: { home: { n: 100, built: { clear: 0 } } }, day: { d: 1, used: 0, max: 10 } } })).body; const n0 = st.story.shops.home.n; assert.ok(n0 < 100, 'ยกเซฟเก่ามาได้ไม่เกินที่เล่นได้จริง ' + n0);
  const b = S.user(); st = (await b.call('me', { create: 1 })).body; assert.equal(st.story.shops.home.n, 0);
  await b.call('save', { save: { shops: { home: { n: 50, built: { clear: 0 }, seen: { b0: 1 } } }, day: { d: 1, used: 0, max: 99 } } }); st = (await b.call('me', {})).body; assert.equal(st.story.shops.home.n, 0); assert.deepEqual(st.story.shops.home.built, {}, 'ไม่มีดาวซ่อมไม่ได้'); assert.equal(st.story.shops.home.seen.b0, 1);
  assert.equal((await b.call('start', { kind: 'story', n: 5, sim: SIM })).body.error, 'sync');
  const m = CP.MISSIONS[0], go = async () => { const r = (await b.call('start', { kind: 'story', n: 1, animal: 0, sim: SIM })).body; return { r, ...play(r, { map: CP.questStage(m), level: 0, players: me1, quest: { ...m } }, [0]) }; };
  const g = await go(); assert.ok(g.w.won); await S.age(g.r.id, g.w.t + 3); const idle = await b.call('submit', { id: g.r.id, logs: [[Math.ceil(g.r.duration * 120) + 1, 0, 0, 0]] }); assert.equal(idle.body.error, 'fast');
  const h = await go(); await S.age(h.r.id, h.w.t + 3); const r = (await b.call('submit', { id: h.r.id, logs: h.logs })).body; assert.equal(r.counted, true); assert.equal(r.state.story.shops.home.n, 1); assert.equal(r.state.story.day.used, 1);
  await S.db.q("update stories set save = jsonb_set(save, '{day,used}', '10')"); assert.equal((await b.call('start', { kind: 'story', n: 2, sim: SIM })).body.error, 'quota');
  CP.DAILY.on = false; assert.ok((await b.call('start', { kind: 'story', n: 2, sim: SIM })).body.id); assert.ok((await b.call('start', { kind: 'story', n: 3, sim: SIM })).body.error); CP.DAILY.on = true; // ปิดโควตาแล้วไปต่อได้ แต่ข้ามลำดับไม่ได้
});

test('ภาคสอง: ด่านใจร้อนกับงานใหญ่ เซิร์ฟเวอร์เล่นซ้ำได้ผลตรงกับหน้าเว็บ', async () => {
  const S = await boot(), b = S.user(); await b.call('me', { create: 1 }); CP.DAILY.on = false; try {
    for (const n of [108, 114]) { const m = CP.MISSIONS[n - 1]; await S.db.q(`update stories set save = '${JSON.stringify({ v: 1, day: { d: 1, used: 0, max: 99 }, shops: { home: { n: n - 1, built: {}, seen: {} } } })}'`);
      const r = (await b.call('start', { kind: 'story', n, animal: 0, sim: SIM })).body; assert.ok(r.id, JSON.stringify(r)); const h = play(r, { map: CP.questStage(m), level: 0, players: me1, quest: { ...m } }, [0]); assert.ok(h.w.won, n + ''); await S.age(r.id, h.w.t + 3);
      const o = (await b.call('submit', { id: r.id, logs: h.logs })).body; assert.equal(o.counted, true, n + ' ' + JSON.stringify(o).slice(0, 200)); assert.equal(o.state.story.shops.home.n, n); }
  } finally { CP.DAILY.on = true; }
});

test('ทีม: ได้อันดับเมื่อทั้งคู่มีบัญชีและผลตรงกัน', async () => {
  const S = await boot(), P = [S.user(), S.user(), S.user(), S.user()]; for (const p of P) await p.call('me', { create: 1 }); P[1].id = (await P[1].call('me')).body.player.id; await P[0].call('name', { name: 'ก้าบ' }); await P[1].call('name', { name: 'โข่ง' });
  const M = CP.MAPS[0], menu = M.menu.map(r => CP.RECIPES.indexOf(r)), spec = { kind: 'team', map: 0, menu, level: 0, seat: 0, sim: SIM, slots: [0, 1, 2, 3].map(i => ({ animal: i, human: true })) };
  assert.equal((await P[0].call('start', { ...spec, menu: menu.slice(0, 3) })).body.error, 'bad', 'เมนูจัดเองไม่นับ');
  const run = async (lie, ai) => { const slots = spec.slots.map((s, i) => ({ ...s, human: !ai || i < 3 })), H = ai ? [1, 2] : [1, 2, 3];
    const r = (await P[0].call('start', { ...spec, slots })).body; if (ai) assert.equal((await P[1].call('join', { id: r.id, seat: 3 })).body.error, 'run', 'นั่งแทนบอทไม่ได้'); assert.equal((await P[1].call('join', { id: r.id, seat: 0 })).body.error, 'seat');
    for (const i of H) assert.equal((await P[i].call('join', { id: r.id, seat: i })).status, 200);
    const g = play(r, { map: CP.buildStage(0, CP.cleanMenu(menu)), level: 0, players: slots.map((s, i) => ({ animal: i, team: i >> 1, ctrl: s.human ? 'net' : 'bot' })) }, [0, ...H]); await S.age(r.id, 185);
    await P[1].call('confirm', { id: r.id, scores: lie ? [9999, 0] : g.w.score }); const o = (await P[0].call('submit', { id: r.id, logs: g.logs })).body; assert.deepEqual(o.scores, g.w.score); for (const i of H.slice(1)) await P[i].call('confirm', { id: r.id, scores: g.w.score }); return g.w.score[0];
  };
  await run(false, true); assert.equal((await S.db.q('select * from scores')).length, 0, 'มี AI เติมทีม ไม่ขึ้นกระดาน'); await run(true); assert.ok((await S.db.q('select a, b from scores')).every(r => ![r.a, r.b].includes(P[1].id)), 'ผลไม่ตรงไม่ขึ้น'); const s = await run(false), rows = (await P[1].call('board', { kind: 'team', map: 'island' })).body.rows;
  assert.ok(s > 0); const my = rows.find(r => r.me); assert.equal(rows.length, 2, 'สองทีมคนจริงขึ้นทั้งคู่'); assert.equal(my.score, s); assert.deepEqual([my.name, my.mate].sort(), ['ก้าบ', 'โข่ง'].sort());
});

test('Google: บัตรปลอมไม่ผ่าน ผูกแล้วเล่นต่อเครื่องอื่นได้ และกระดานขึ้นเฉพาะบัญชีที่ผูก', async () => {
  const S = await boot('app'), a = S.user(), b = S.user(); await a.call('me', { create: 1 }); await b.call('me', { create: 1 }); const other = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  for (const c of [S.card('x', {}, other), S.card('x', { aud: 'z' }), S.card('x', { exp: 5 }), S.card('x', { iss: 'evil' }), 'a.b.c', '', null]) assert.equal((await a.call('google', { credential: c })).status, 401);
  const h = await solo(S, b); await S.age(h.r.id, 185); await b.call('submit', { id: h.r.id, logs: h.logs }); const board = async () => (await a.call('board', { kind: 'solo', map: 'island' })).body.rows; assert.equal((await board()).length, 0);
  assert.equal((await a.call('google', { credential: S.card('111') })).body.player.google, true); await a.call('name', { name: 'ฝ้าย' });
  const r = (await b.call('google', { credential: S.card('111') })).body; assert.equal(r.player.name, 'ฝ้าย', 'เครื่องสองเข้าบัญชีเดิม'); assert.equal((await board())[0].name, 'ฝ้าย', 'คะแนนของบัญชีชั่วคราวย้ายมาด้วย'); assert.equal((await S.db.q('select * from players')).length, 1);
  assert.equal((await b.call('google', { credential: S.card('222') })).body.error, 'other'); await b.call('logout', {}); assert.equal((await b.call('me', {})).body.player, null); await a.call('remove', {}); assert.equal((await S.db.q('select * from scores')).length, 0);
  assert.equal((await a.call('constructor', {})).status, 404); const u = S.user(); await u.call('me', { create: 1 }); for (const n of ['', ' ', 'ก', null, {}]) assert.ok([400, 200].includes((await u.call('name', { name: n })).status)); assert.equal((await u.call('name', { name: '<b>x</b>\u202e ยาวเกินไปมาก ๆ' })).body.name.length <= 12, true);
});

test('กระดุมกับชุดตามไปทุกเครื่อง: เซฟซ้ำไม่บวกเพิ่ม ข้อมูลแปลกไม่ถูกเก็บ', async () => {
  const S = await boot(), a = S.user(), bag = { got: { 'm:hello': 1, 'x:bad': 1 }, buy: { 'hat.egg': 1 }, ev: { w2974: { served: 4 } } }; await a.call('me', { create: 1, extra: { bag } });
  await a.call('save', { extra: { bag: { got: { 'm:shop': 1 }, ev: { w2974: { served: 2 } } } } }); await a.call('save', { extra: {} }); const x = (await a.call('me', {})).body.extra.bag; assert.deepEqual(x, { got: { 'm:hello': 1, 'm:shop': 1 }, buy: { 'hat.egg': 1 }, ev: { w2974: { served: 4 } } });
});

/* LINE: เซิร์ฟเวอร์จำลองที่ตอบแบบ LINE  รหัส = 'sub' หรือ 'sub!bad' ให้บัตรผิด nonce */
async function lineBoot() {
  const pg = new PGlite(); await pg.exec(fs.readFileSync(root + '/server/schema.sql', 'utf8')); const db = { q: async (t, p) => (await pg.query(t, p)).rows, tx: L => pg.transaction(async t => { for (const [a, b] of L) await t.query(a, b); }) }, used = new Set(), sent = [];
  const fetch = async (url, o) => { const q = Object.fromEntries(new URLSearchParams(o.body)), ok = j => ({ ok: true, json: async () => j }), bad = { ok: false, json: async () => ({}) }; sent.push([url, q]); if (url.endsWith('/token')) { if (q.client_secret !== 's3' || used.has(q.code) || q.redirect_uri !== 'https://game.test/api/line') return bad; used.add(q.code); return ok({ id_token: q.code }); } const [, sub, wrong] = q.id_token.split('!'); return ok({ iss: 'https://access.line.me', aud: q.client_id, nonce: wrong ? 'x' : q.nonce, exp: Date.now() / 1000 + 600, sub }); };
  const h = core(db, { google: '', certs: async () => [], line: { id: '99', secret: 's3', host: 'game.test', fetch } }); let n = 0;
  const user = () => { const u = { token: '', async call(op, body = {}, host = 'game.test') { const r = await h({ op, body, token: u.token, ip: '1', host }); if (r.token !== undefined) u.token = r.token; return r; }, async state() { return new URL((await u.call('line')).body.url).searchParams.get('state'); }, async tie(sub) { return u.call('lineback', { code: ++n + '!' + sub, state: await u.state() }); } }; return u; }; return { db, user, sent };
}
test('LINE: ลิงก์ถูก บัตรหรือ state ปลอมไม่ผ่าน และใช้ได้เฉพาะเว็บที่ลงทะเบียน', async () => {
  const S = await lineBoot(), a = S.user(), b = S.user(); assert.equal((await a.call('line')).status, 401); const st = (await a.call('me', { create: 1 })).body; assert.equal(st.line, 'game.test'); assert.equal(st.player.line, false); await b.call('me', { create: 1 });
  const q = new URL((await a.call('line')).body.url).searchParams; assert.deepEqual([q.get('client_id'), q.get('scope'), q.get('redirect_uri')], ['99', 'openid', 'https://game.test/api/line']); assert.equal((await a.call('line', {}, 'other.test')).status, 404);
  const s = await a.state(), back = (u, o) => u.call('lineback', { code: 'z!U1', state: s, ...o }); for (const x of ['', 'a.b.c', s + 'x', s.slice(0, -2), s + '.x', 'zzzzzzzzz' + s.slice(s.indexOf('.')), null]) assert.equal((await back(a, { state: x })).status, 401, String(x));
  assert.equal((await back(b)).body.error, 'line', 'ลิงก์ของคนอื่นใช้ไม่ได้'); assert.equal((await back(a, { error: 'access_denied' })).body.error, 'cancel'); assert.equal((await back(a, { code: '' })).status, 401); assert.equal(S.sent.length, 0, 'state ผิดต้องไม่ถึง LINE');
  assert.equal((await back(a, { code: 'y!U1!bad' })).body.error, 'line'); assert.equal((await back(a)).body.player.line, true); assert.equal((await back(a)).status, 401, 'รหัสใช้ได้ครั้งเดียว'); assert.ok(!JSON.stringify((await a.call('me')).body).includes('U1'));
});
test('LINE: เครื่องที่สองเข้าบัญชีเดิม รวมดาวให้ และบัญชีที่ผูกแล้วไม่ถูกรวมหรือสลับ', async () => {
  const S = await lineBoot(), a = S.user(), b = S.user(), d = S.user(); const ia = (await a.call('me', { create: 1, name: 'ฝ้าย' })).body.player.id, ib = (await b.call('me', { create: 1 })).body.player.id, id = (await d.call('me', { create: 1 })).body.player.id;
  assert.equal((await a.tie('U1')).body.player.line, true); const season = CP.seasonOf(Date.now()); await S.db.q('insert into ranks (player, season, stars, games) values ($1, $3, 5, 2), ($2, $3, 12, 3)', [ia, ib, season]);
  const r = (await b.tie('U1')).body; assert.deepEqual([r.player.id, r.player.name], [ia, 'ฝ้าย']); assert.deepEqual((await S.db.q('select stars, games from ranks')), [{ stars: 12, games: 5 }]); assert.equal((await S.db.q('select * from players')).length, 2);
  assert.equal((await b.tie('U2')).body.error, 'line2'); await S.db.q("update players set google_sub = 'g' where id = $1", [id]); assert.equal((await d.tie('U1')).body.error, 'line2'); assert.equal((await d.call('me')).body.player.id, id); assert.deepEqual([(await d.tie('U3')).body.player].map(p => [p.google, p.line]), [[true, true]]);
});
test('LINE: ยังไม่ตั้งค่าแล้วปุ่มไม่ขึ้น', async () => { const S = await boot(), a = S.user(); assert.equal((await a.call('me', { create: 1 })).body.line, ''); assert.equal((await a.call('line')).status, 404); });
test('เหรียญ: เซิร์ฟเวอร์ล่มก่อนจ่ายแล้วส่งซ้ำได้ครบ และจ่ายครั้งเดียว', async () => {
  const S = await boot(), b = S.user(), m = CP.MISSIONS[0]; await b.call('me', { create: 1 }); const coins = async () => (await b.call('wallet')).body.wallet.coins;
  const r = (await b.call('start', { kind: 'story', n: 1, animal: 0, sim: SIM })).body, g = play(r, { map: CP.questStage(m), level: 0, players: me1, quest: { ...m } }, [0]), send = () => b.call('submit', { id: r.id, logs: g.logs }); await S.age(r.id, g.w.t + 3);
  const q = S.db.q; let down = true; S.db.q = async (t, p) => { if (down && t.includes('insert into ledger')) throw new Error('ล่ม'); return q(t, p); }; await assert.rejects(send, /ล่ม/); down = false;
  assert.equal((await b.call('me')).body.story.shops.home.n, 1, 'ภารกิจบันทึกไปแล้ว'); assert.equal(await coins(), 0); await S.db.q("update runs set ended = now() - interval '2 minutes' where id = $1", [r.id]);
  const x = (await send()).body; assert.equal(x.coins, CP.EARN.quest); assert.equal(x.counted, true); await send(); assert.equal(await coins(), CP.EARN.quest);
});
test('เหรียญ: รวมบัญชี Guest เข้าบัญชีเดิม ได้เฉพาะรายการที่ยังไม่เคยได้ ปั้นหลายบัญชีมาเทไม่ได้', async () => {
  const S = await boot('app'), put = async (u, L) => { u.id = (await u.call('me', { create: 1 })).body.player.id; let n = 0; for (const [why, ref, d] of L) { await S.db.q('insert into ledger (player, delta, why, ref) values ($1, $2, $3, $4)', [u.id, d, why, ref]); n += d; } if (L.length) await S.db.q('insert into wallets (player, coins) values ($1, $2)', [u.id, n]); return u; }, tie = u => u.call('google', { credential: S.card('7') });
  const a = await put(S.user(), []); await tie(a); const L = [['quest', '1', 20], ['quest', '2', 20], ['play', '5:1', 10]]; let w = (await tie(await put(S.user('2'), L))).body.wallet; assert.equal(w.coins, 50, 'ครั้งแรกยกมาครบ');
  await S.db.q('update wallets set coins = 0'); w = (await tie(await put(S.user('3'), L))).body.wallet; assert.equal(w.coins, 0, 'รายการเดิมไม่ได้ซ้ำ'); w = (await tie(await put(S.user('4'), [...L, ['quest', '3', 20]]))).body.wallet; assert.equal(w.coins, 20);
  const g = await put(S.user('5'), []); await S.db.q("insert into wallets (player, coins, own) values ($1, 0, '{\"a:fox\":1}')", [g.id]); assert.deepEqual((await tie(g)).body.wallet.own, {}, 'ของไม่ย้ายตาม');
  await S.db.q("update wallets set own = '{\"a:fox\":1}'"); const f = await put(S.user('6'), []), Y = new CP.Story(); Y.n = 112; await S.db.q('update stories set save = $2 where player = $1', [f.id, JSON.stringify(Y.save())]); assert.equal((await tie(f)).body.wallet.coins, 20 + CP.EARN.dup, 'ซื้อไปก่อนแล้วเนื้อเรื่องตามมาทัน ได้เหรียญคืน');
});
