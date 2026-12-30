// กติกาฝั่งเซิร์ฟเวอร์: บัญชี เซฟ โควตา ตรวจคะแนน อันดับ
// หลักเดียวที่ใช้ทั้งไฟล์: ไม่เชื่อคะแนนที่เครื่องผู้เล่นบอก เซิร์ฟเวอร์เดินเกมซ้ำจากปุ่มที่กดแล้วคิดเอง
const crypto = require('node:crypto');
require('../js/fmath.js'); require('../js/data.js'); require('../js/sim.js'); require('../js/prank.js'); require('../js/bot.js'); require('../js/tale.js'); require('../js/tale2.js'); require('../js/story.js'); require('../js/replay.js'); require('../js/rank.js'); require('../js/fashion.js'); require('../js/bag.js'); require('../js/simver.js');
const CP = globalThis.CP; CP.zone = 420; // วันใหม่ตอนเที่ยงคืนเวลาไทย

const DAY = 864e5, dayOf = t => Math.floor((t + 7 * 36e5) / DAY), STORY_DAY = dayOf(Date.parse('2026-12-29T00:00:00+07:00')), IMPORT_END = Date.parse('2027-02-01T00:00:00+07:00');
const MIN = 6e4, PAUSE = 10 * MIN; // พักเกมรวมได้ไม่เกินนี้ คะแนนจึงจะนับ
const uuid = s => typeof s === 'string' && /^[0-9a-f-]{36}$/.test(s), obj = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : {}), sha = s => crypto.createHash('sha256').update(s).digest('hex');
class Fail extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } }
const no = (status, code) => { throw new Fail(status, code); };
const nameOk = s => { const t = [...String(s ?? '').normalize('NFC').replace(/[\p{C}\p{Z}]+/gu, ' ').trim()].slice(0, 12).join('').trim(); return t.length >= 2 ? t : null; };

/* Google: ตรวจลายเซ็นของบัตรที่ปุ่ม Google ให้มา ไม่ต้องมีรหัสลับ เก็บแค่เลขบัญชี ไม่เก็บอีเมลหรือชื่อจริง */
let certs = { at: 0, keys: [] };
async function googleSub(token, aud, load) {
  const p = String(token || '').split('.'), dec = s => { try { return JSON.parse(Buffer.from(s, 'base64url')); } catch (e) { return {}; } }; if (!aud || p.length !== 3) no(401, 'google');
  const h = dec(p[0]), c = dec(p[1]); if (h.alg !== 'RS256') no(401, 'google');
  if (Date.now() - certs.at > 36e5 || !certs.keys.some(k => k.kid === h.kid)) certs = { at: Date.now(), keys: await load() };
  const jwk = certs.keys.find(k => k.kid === h.kid); if (!jwk) no(401, 'google');
  const good = crypto.verify('RSA-SHA256', Buffer.from(p[0] + '.' + p[1]), crypto.createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(p[2], 'base64url')), now = Date.now() / 1000;
  if (!good || c.aud !== aud || !['accounts.google.com', 'https://accounts.google.com'].includes(c.iss) || !(c.exp > now) || !(c.iat < now + 300) || typeof c.sub !== 'string') no(401, 'google');
  return c.sub;
}

// db = { q(คำสั่ง, ค่า) → แถว, tx([[คำสั่ง, ค่า], …]) }  env = { google: client id หรือ '', certs() }
module.exports = function (db, env) {
  const one = async (t, p) => (await db.q(t, p))[0];
  async function limit(k, max, ms) { const win = Math.floor(Date.now() / ms), r = await one('insert into hits (k, win, n) values ($1, $2, 1) on conflict (k, win) do update set n = hits.n + 1 returning n', [k, win]); if (r.n > max) no(429, 'slow'); }
  const story = save => new CP.Story(save), clean = (save, n, day, tries) => { const s = story({ v: 1, day, shops: { home: { ...obj(obj(obj(save).shops).home), n, tries } } }); s.left; return s; };
  const cleanExtra = e => { e = obj(e); const wear = {}, stars = {}; for (const a of CP.ANIMALS) { const v = obj(e.wear)[a.id]; if (typeof v === 'string' && /^[0-9a-z]{1,24}$/i.test(v)) wear[a.id] = v; } for (const m of CP.MAPS) { const v = obj(e.stars)[m.id]; if (Number.isInteger(v) && v > 0 && v < 4) stars[m.id] = v; } return { wear, stars, bag: CP.Bag.clean(e.bag) }; };
  async function state(id) {
    const r = await one('select p.name, p.google_sub is not null as google, s.save, s.extra from players p join stories s on s.player = p.id where p.id = $1', [id]); if (!r) return { player: null, google: env.google, now: Date.now(), sim: CP.SIM };
    return { player: { id, name: r.name, google: r.google }, story: r.save, extra: r.extra, google: env.google, now: Date.now(), sim: CP.SIM };
  }
  async function session(id) { const t = crypto.randomBytes(32).toString('base64url'); await db.q("insert into sessions (hash, player, expires) values ($1, $2, now() + interval '180 days')", [sha(t), id]); return t; }
  // แก้เซฟแบบกันชนกัน: อ่าน คิด แล้วเขียนเมื่อยังไม่มีใครเขียนแทรก
  async function change(id, f) {
    for (let k = 0; k < 4; k++) {
      const r = await one('select save, extra, rev from stories where player = $1', [id]); if (!r) no(401, 'login'); const v = f(r); if (!v) return false;
      if ((await db.q('update stories set save = $2, extra = $3, rev = rev + 1 where player = $1 and rev = $4 returning rev', [id, JSON.stringify(v.save || r.save), JSON.stringify(v.extra || r.extra), r.rev])).length) return true;
    } no(409, 'busy');
  }

  const ops = {
    // เปิดเกม: ถ้ายังไม่มีบัญชีและส่ง create มา จะได้บัญชีผู้เล่นชั่วคราวทันที
    async me(b, c) {
      if (!c.me) {
        if (!b.create) return state(null); await limit('new:' + c.ip, 30, 60 * MIN);
        const id = crypto.randomUUID(), old = obj(b.save), h = obj(obj(old.shops).home), cap = Date.now() < IMPORT_END ? CP.DAILY.first + CP.DAILY.each * Math.max(0, dayOf(Date.now()) - STORY_DAY) : 0; // เซฟเก่าในเครื่องยกมาได้ไม่เกินที่เล่นได้จริงตั้งแต่วันเปิดโหมด
        const n = Number.isInteger(h.n) ? Math.max(0, Math.min(cap, h.n)) : 0, today = dayOf(Date.now()), d = obj(old.day), same = n > 0 && d.d === today;
        const day = { d: today, used: same && Number.isInteger(d.used) ? Math.max(0, d.used) : 0, max: n && !(same && d.max === CP.DAILY.first) ? CP.DAILY.each : CP.DAILY.first }, s = clean(old, n, day, 0);
        await db.tx([['insert into players (id, name) values ($1, $2)', [id, nameOk(b.name) || 'ปุย' + crypto.randomInt(1000, 10000)]], ['insert into stories (player, save, extra) values ($1, $2, $3)', [id, JSON.stringify(s.save()), JSON.stringify(cleanExtra(b.extra))]]]);
        c.set(await session(id)); return state(id);
      }
      if (b.save || b.extra) await ops.save(b, c); return state(c.me);
    },
    async name(b, c) { const n = nameOk(b.name); if (!n) no(400, 'name'); await limit('name:' + c.me, 20, 60 * MIN); await db.q('update players set name = $2 where id = $1', [c.me, n]); return { name: n }; },
    // งานซ่อม บทที่อ่านแล้ว ชุด เหรียญ: รับจากเครื่อง แต่จำนวนภารกิจกับโควตายึดของเซิร์ฟเวอร์ และงานซ่อมต้องมีดาวพอ
    async save(b, c) {
      await limit('save:' + c.me, 60, MIN); await change(c.me, r => {
        const s = story(r.save), mine = obj(obj(obj(r.save).shops).home), h = obj(obj(obj(b.save).shops).home), x = cleanExtra(b.extra), y = obj(r.extra), out = { extra: { wear: { ...y.wear, ...x.wear }, stars: { ...y.stars }, bag: CP.Bag.merge(y.bag, x.bag) } };
        for (const k in x.stars) out.extra.stars[k] = Math.max(x.stars[k], out.extra.stars[k] || 0);
        const m = clean({ shops: { home: { built: { ...mine.built, ...obj(h.built) }, seen: { ...mine.seen, ...Object.fromEntries(Object.keys(obj(h.seen)).filter(k => /^[a-z0-9]{1,4}$/.test(k)).slice(0, 120).map(k => [k, 1])) } } } }, s.n, s.day, s.tries); return { ...out, save: m.save() };
      }); return { ok: 1 };
    },
    async google(b, c) {
      await limit('google:' + c.ip, 20, 10 * MIN); const sub = await googleSub(b.credential, env.google, env.certs), had = await one('select id from players where google_sub = $1', [sub]), me = await one('select google_sub from players where id = $1', [c.me]);
      if (!had && !me.google_sub) { await db.q('update players set google_sub = $2 where id = $1', [c.me, sub]); return state(c.me); }
      if (!had) no(409, 'other'); // เครื่องนี้ผูกกับ Google คนละบัญชีอยู่แล้ว
      if (had.id === c.me) return state(c.me);
      if (!me.google_sub) { // เคยผูกจากเครื่องอื่น: รวมคะแนนของบัญชีชั่วคราวเข้าบัญชีหลัก เนื้อเรื่องใช้อันที่ไปไกลกว่า
        const g = await one('select save, extra from stories where player = $1', [c.me]), s = story(g.save);
        await change(had.id, r => { const t = story(r.save), x = obj(r.extra), y = obj(g.extra), bag = CP.Bag.merge(x.bag, y.bag), stars = { ...x.stars }; for (const k in obj(y.stars)) stars[k] = Math.max(y.stars[k], stars[k] || 0); if (t.n < s.n) { s.day.used = Math.max(s.day.used, s.day.d === t.day.d ? t.day.used : 0); return { save: s.save(), extra: { wear: { ...y.wear, ...x.wear }, stars, bag } }; } return { extra: { wear: { ...y.wear, ...x.wear }, stars, bag } }; });
        await db.tx([['delete from scores where (a = $1 and b = $2) or (a = $2 and b = $1)', [c.me, had.id]], ['update scores set a = $2 where a = $1', [c.me, had.id]], ['update scores set b = $2 where b = $1', [c.me, had.id]],
          ["update scores set key = case when b is null then a::text else least(a::text, b::text) || '+' || greatest(a::text, b::text) end where a = $1 or b = $1", [had.id]], ['insert into ranks (player, season, stars, streak, games, wins, at) select $2, season, stars, streak, games, wins, at from ranks where player = $1 on conflict (player, season) do update set stars = greatest(ranks.stars, excluded.stars), games = ranks.games + excluded.games, wins = ranks.wins + excluded.wins, at = case when excluded.stars > ranks.stars then excluded.at else ranks.at end', [c.me, had.id]],
          ['delete from matches m where player = $1 and exists (select 1 from matches x where x.run = m.run and x.player = $2)', [c.me, had.id]], ['update matches set player = $2 where player = $1', [c.me, had.id]], ['delete from players where id = $1 and google_sub is null', [c.me]]]);
      }
      c.set(await session(had.id)); return state(had.id);
    },
    async logout(b, c) { await db.q('delete from sessions where hash = $1', [c.hash]); c.set(''); return { ok: 1 }; },
    async remove(b, c) { await db.q('delete from players where id = $1', [c.me]); c.set(''); return { ok: 1 }; },

    /* ---------- รอบเล่น ---------- */
    async start(b, c) {
      if (b.sim !== CP.SIM) no(409, 'reload'); await limit('start:' + c.me, 20, MIN);
      const seed = crypto.randomInt(1, 2 ** 31), animal = Number.isInteger(b.animal) && CP.ANIMALS[b.animal] ? b.animal : 0, one = [{ animal, team: 0, ctrl: 'p1' }]; let spec;
      if (b.kind === 'solo') { const menu = (Array.isArray(b.menu) ? b.menu.slice(0, 12) : []).map(i => CP.RECIPES[i]).filter(Boolean); if (!CP.MAPS[b.map] || !CP.roundOk(b.map, menu)) no(400, 'bad'); spec = { map: b.map, menu: menu.map(r => CP.RECIPES.indexOf(r)), duration: 180, seed, level: 0, players: one }; }
      else if (b.kind === 'story') { const s = story((await db.q('select save from stories where player = $1', [c.me]))[0].save), m = s.next; if (!m || m.n !== b.n) no(409, 'sync'); if (!s.left) no(403, 'quota'); spec = { map: m.map, mission: m.n, duration: s.time(m), seed, level: 0, players: one }; }
      else if (b.kind === 'team') {
        const M = CP.MAPS[b.map], L = Array.isArray(b.slots) && [2, 4].includes(b.slots.length) ? b.slots : [], menu = CP.cleanMenu(b.menu); if (!M || !L.length || !CP.LEVELS[b.level] || !L.every(s => CP.ANIMALS[obj(s).animal]) || !CP.houseMenu(menu, M) || !Number.isInteger(b.seat) || !L[b.seat] || !L[b.seat].human) no(400, 'bad');
        spec = { map: b.map, menu: menu.map(r => CP.RECIPES.indexOf(r)), duration: 180, seed, level: b.level, prank: b.prank === true, leave: 1, players: L.map((s, i) => ({ animal: s.animal, team: L.length === 2 ? i : i >> 1, ctrl: s.human ? 'net' : 'bot' })) };
      } else no(400, 'bad');
      if (b.kind === 'team') await db.q("update runs set status = 'void' where player = $1 and status = 'open' and kind = 'team'", [c.me]).then(() => sweep(c.me)); // เริ่มตาใหม่ทั้งที่ตาเก่ายังไม่จบ = ออกกลางเกม
      const id = crypto.randomUUID(), mine = b.seat;
      await db.tx([["update runs set status = 'void' where player = $1 and status = 'open'", [c.me]], ['insert into runs (id, player, kind, spec) values ($1, $2, $3, $4)', [id, c.me, b.kind, JSON.stringify(spec)]], ...(b.kind === 'team' ? [['insert into seats (run, seat, player) values ($1, $2, $3)', [id, mine, c.me]]] : [])]);
      return { id, seed, duration: spec.duration };
    },
    async join(b, c) { // ผู้เล่นในห้องออนไลน์ยืนยันตัวเองกับเซิร์ฟเวอร์ตอนเริ่มเกม
      if (!uuid(b.id) || !Number.isInteger(b.seat) || b.seat < 0 || b.seat > 3) no(400, 'bad'); await limit('start:' + c.me, 20, MIN);
      if ((await db.q("update seats set score = null where run = $1 and player = $2 and (score is null or score < 0) and exists (select 1 from runs where id = $1 and status = 'open') returning seat", [b.id, c.me])).length) return { ok: 1 }; // หลุดแล้วกลับเข้าตาเดิม
      const r = await one("select spec from runs where id = $1 and kind = 'team' and status = 'open' and started > now() - interval '30 seconds'", [b.id]); if (!r || !r.spec.players[b.seat] || r.spec.players[b.seat].ctrl === 'bot') no(404, 'run');
      if (!(await db.q('insert into seats (run, seat, player) values ($1, $2, $3) on conflict do nothing returning seat', [b.id, b.seat, c.me])).length) no(409, 'seat'); return { ok: 1 };
    },
    async submit(b, c) {
      if (!uuid(b.id)) no(400, 'bad'); await limit('submit:' + c.me, 20, MIN);
      // จองรอบนี้ก่อนตรวจ ส่งซ้ำพร้อมกันจึงได้แต้มครั้งเดียว ถ้าเซิร์ฟเวอร์ล่มกลางทางให้ส่งใหม่ได้หลังหนึ่งนาที
      const r = await one("update runs set status = 'check', ended = now() where id = $1 and player = $2 and (status = 'open' or (status = 'check' and ended < now() - interval '1 minute')) returning kind, spec, extract(epoch from now() - started) * 1000 as ms", [b.id, c.me]);
      if (!r) { const old = await one("select status, result from runs where id = $1 and player = $2 and status in ('done', 'bad')", [b.id, c.me]); if (!old) no(409, 'run'); if (old.status === 'bad') no(422, old.result.bad); return { ...old.result, state: await state(c.me) }; }
      const S = r.spec, m = S.mission && CP.MISSIONS[S.mission - 1], bad = async why => { await db.q("update runs set status = 'bad', result = coalesce(result, '{}') || $2::jsonb where id = $1", [b.id, JSON.stringify({ bad: why })]); if (r.kind === 'team') await settle(b.id); no(422, why); };
      const res = CP.replay({ ...S, map: m ? CP.questStage(m) : r.kind === 'solo' && S.menu ? CP.focusStage(S.map, S.menu.map(i => CP.RECIPES[i])) : S.menu ? CP.buildStage(S.map, CP.cleanMenu(S.menu)) : S.map, // ครัวแบบเดียวกับที่เครื่องผู้เล่นใช้
        quest: m ? { ...m } : null }, b.logs, r.kind === 'team' ? b.swaps : undefined); if (res.bad) await bad(res.bad);
      const w = res.w, took = Number(r.ms); if (took < w.t * 1000 - 500) await bad('fast'); if (took > w.t * 1000 + PAUSE + (m ? DAY : MIN)) await bad('late'); // จบเร็วกว่าเวลาจริง = เร่งเวลา, ช้าไปมาก = พักไว้วางแผน
      const out = { kind: r.kind, score: w.score[0], scores: w.score, pts: w.players.map(p => p.stat.pts), won: w.won, claim: Number.isFinite(b.score) ? Math.round(b.score) : null };
      if (m) { let ok = false; await change(c.me, q => { const s = story(q.save); if (s.next !== CP.MISSIONS[S.mission - 1]) return null; if (w.won) { if (!s.win(s.next)) return null; ok = true; } else s.lose(s.next); return { save: s.save() }; }); out.counted = ok; }
      if (r.kind === 'solo' && w.score[0] > 0) await db.q("insert into scores (run, key, kind, map, score, a) values ($1, $2, 'solo', $3, $4, $5) on conflict do nothing", [b.id, c.me, CP.MAPS[S.map].id, w.score[0], c.me]);
      await db.q("update runs set status = 'done', ended = now(), result = coalesce(result, '{}') || $2::jsonb where id = $1", [b.id, JSON.stringify(out)]);
      if (r.kind === 'team') { await db.q('update seats set score = $3 where run = $1 and player = $2', [b.id, c.me, sum(w.score)]); await settle(b.id); out.star = await starOf(b.id, c.me); }
      if (r.kind === 'solo') out.rank = await rank(CP.MAPS[S.map].id, c.me); return { ...out, state: await state(c.me) };
    },
    async confirm(b, c) { // เครื่องเพื่อนบอกผลที่ตัวเองเห็น ต้องตรงกับที่เซิร์ฟเวอร์คิดได้
      if (!uuid(b.id) || !Array.isArray(b.scores) || b.scores.length !== 2 || !b.scores.every(v => Number.isInteger(v) && v >= 0 && v < 20000)) no(400, 'bad');
      if (!(await db.q('update seats set score = $3 where run = $1 and player = $2 and score is null returning seat', [b.id, c.me, sum(b.scores)])).length) no(404, 'run'); await settle(b.id); return { star: await starOf(b.id, c.me) };
    },
    async match(b, c) { if (!uuid(b.id)) no(400, 'bad'); await limit('match:' + c.me, 60, MIN); if (!(await one('select seat from seats where run = $1 and player = $2', [b.id, c.me]))) no(404, 'run'); await settle(b.id); return { star: await starOf(b.id, c.me) }; }, // ดาวที่ได้จากตานี้ null = ยังรอผลจากเครื่องอื่น
    /* ออกกลางเกม: แต่ละเครื่องรายงานทันทีที่เกิด เครื่องที่เน็ตหลุดเองจึงรายงานไม่ได้ */
    async begin(b, c) { await note(b, c); await db.q("update runs set result = coalesce(result, '{}') || '{\"on\":1}' where id = $1 and player = $2 and kind = 'team' and status = 'open'", [b.id, c.me]); return { ok: 1 }; }, // นับถอยหลังจบ เริ่มเล่นจริง
    async gone(b, c) { // หัวห้องบอกว่าเพื่อนที่นั่งนี้หลุด
      await note(b, c); if (!Number.isInteger(b.seat) || b.seat < 0 || b.seat > 3) no(400, 'bad'); await db.q("update runs set result = coalesce(result, '{}') || jsonb_build_object('gone', coalesce(result->'gone', '{}') || jsonb_build_object($3::text, 1)) where id = $1 and player = $2 and kind = 'team' and status in ('open', 'check', 'done')", [b.id, c.me, String(b.seat)]); return { ok: 1 };
    },
    async lost(b, c) { await note(b, c); await db.q('update seats set score = $3 where run = $1 and player = $2 and score is null and exists (select 1 from runs where id = $1 and player <> $2 and status in ($4, $5, $6))', [b.id, c.me, LOST, 'open', 'void', 'check']); await settle(b.id); return { star: await starOf(b.id, c.me) }; }, // เพื่อนบอกว่าหัวห้องหาย
    async quit(b, c) { // กดออกเอง
      await note(b, c); await db.q('update seats set score = $3 where run = $1 and player = $2 and (score is null or score = $4)', [b.id, c.me, QUIT, LOST]); await db.q("update runs set status = 'void', result = coalesce(result, '{}') || '{\"on\":1}' where id = $1 and player = $2 and kind = 'team' and status = 'open'", [b.id, c.me]); await settle(b.id); return { star: await starOf(b.id, c.me) };
    },
    async board(b, c) {
      if (b.kind === 'rank') { // จัดลำดับผู้เล่นตามดาวของซีซัน
        await limit('board:' + c.ip, 120, MIN); if (c.me) await sweep(c.me); const now = CP.seasonOf(Date.now()), season = b.week === false ? now - 1 : now, rows = await league(season, c.me, 50), my = rows.find(r => r.player === c.me), had = c.me && await ladderOf(c.me, season);
        return { rows: rows.filter(r => r.n <= 50).map(r => ({ n: Number(r.n), name: r.name, stars: r.stars, me: !!c.me && r.player === c.me })), mine: had && (season === now || had.games) ? { ...had, n: my ? Number(my.n) : null } : null };
      }
      const M = CP.MAPS.find(m => m.id === b.map), kind = b.kind === 'team' ? 'team' : 'solo'; if (!M) no(400, 'bad'); await limit('board:' + c.ip, 120, MIN);
      const rows = await table(kind, M.id, !!b.week, c.me, 50); return { rows: rows.map(r => ({ n: Number(r.n), name: r.an, mate: r.bn, score: r.score, me: !!c.me && (r.a === c.me || r.b === c.me) })) };
    },
  };
  const sum = s => Math.min(s[0], 19999) * 20000 + Math.min(s[1], 19999); // รวมผลสองทีมเป็นเลขเดียวไว้เทียบ
  const LOST = -1, QUIT = -2, note = (b, c) => { if (!uuid(b.id)) no(400, 'bad'); return limit('note:' + c.me, 60, MIN); }; // ค่าติดลบใน seats.score = ออกกลางเกม
  // ตาที่ค้างอยู่ของผู้เล่นนี้ เช่นหัวห้องปิดหน้าเว็บไปเฉย ๆ คิดดาวให้จบ
  async function sweep(me) { for (const r of await db.q("select r.id from seats s join runs r on r.id = s.run where s.player = $1 and r.kind = 'team' and jsonb_exists(r.spec, 'leave') and r.started > now() - interval '3 days' and jsonb_exists(coalesce(r.result, '{}'), 'on') and not jsonb_exists(r.result, 'star') order by r.started limit 20", [me])) await settle(r.id); }
  async function settle(id) { // ทีมได้อันดับเมื่อทั้งคู่มีบัญชีและผลตรงกัน
    const r = await one("select player, status, spec, result, extract(epoch from now() - started)::float8 as age, extract(epoch from now() - ended)::float8 as past from runs where id = $1 and kind = 'team'", [id]); if (!r) return; const L = await db.q('select seat, player, score from seats where run = $1', [id]);
    await stars(id, r, L); if (r.status !== 'done' || r.spec.players.length < 4) return; const want = sum(r.result.scores);
    for (const t of [0, 1]) { const [p, q] = [0, 1].map(k => L.find(s => s.seat === t * 2 + k && s.score === want)); if (!p || !q || !r.result.scores[t]) continue; const [a, b] = [p.player, q.player].sort(); await db.q("insert into scores (run, key, kind, map, score, a, b) values ($1, $2, 'team', $3, $4, $5, $6) on conflict do nothing", [id, a + '+' + b, CP.MAPS[r.spec.map].id, r.result.scores[t], a, b]); }
  }
  // ก่อนตั้งค่า Google ทุกบัญชีขึ้นกระดานได้ หลังตั้งแล้วขึ้นเฉพาะบัญชีที่ผูก Google (คะแนนเก่าเก็บไว้ ผูกเมื่อไรก็ขึ้น)
  const table = (kind, map, week, me, top) => db.q(`with best as (select distinct on (s.key) s.score, s.at, s.a, s.b, p.name an, q.name bn from scores s join players p on p.id = s.a left join players q on q.id = s.b
      where s.kind = $1 and s.map = $2 and (not $3::boolean or s.at >= date_trunc('week', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok') and (not $4::boolean or (p.google_sub is not null and (s.b is null or q.google_sub is not null)))
      order by s.key, s.score desc, s.at), list as (select *, row_number() over (order by score desc, at) n from best) select * from list where n <= $6 or a = $5::uuid or b = $5::uuid order by n limit 60`, [kind, map, week, !!env.google, me || null, top]);
  const rank = async (map, me) => { const r = (await table('solo', map, true, me, 0)).find(r => r.a === me); return r ? Number(r.n) : null; };

  /* ---------- แรงก์ระบบดาว ---------- */
  // แถวของซีซันนี้ ถ้ายังไม่ได้แข่งให้คิดจากซีซันล่าสุดที่เคยแข่งแล้วลดขั้นตามจำนวนเดือน
  async function ladderOf(me, season) { const r = await one('select season, stars, streak, games, wins from ranks where player = $1 and season <= $2 order by season desc limit 1', [me, season]); return !r ? { stars: 0, streak: 0, games: 0, wins: 0 } : r.season === season ? { stars: r.stars, streak: r.streak, games: r.games, wins: r.wins } : { stars: CP.rankFade(r.stars, season - r.season), streak: 0, games: 0, wins: 0 }; }
  const starOf = async (run, me) => { const r = await one('select win, was, stars, why from matches where run = $1 and player = $2', [run, me]); return r || null; };
  // ดาวเท่ากัน ใครถึงก่อนอยู่บน
  const league = (season, me, top) => db.q('with list as (select r.player, p.name, r.stars, row_number() over (order by r.stars desc, r.at, r.player) n from ranks r join players p on p.id = r.player where r.season = $1 and (not $2::boolean or p.google_sub is not null)) select * from list where n <= $4 or player = $3::uuid order by n', [season, !!env.google, me || null, top]);
  // นับดาวเมื่อคนจริงทุกที่นั่งมีบัญชี  คนที่อยู่จนจบต้องยืนยันผลตรงกับที่เซิร์ฟเวอร์คิดได้ คนที่ออกกลางเกมเสียดาว
  async function stars(id, r, L) {
    const P = r.spec.players, H = P.flatMap((p, i) => p.ctrl === 'bot' ? [] : [i]), res = obj(r.result), gone = obj(res.gone), at = i => L.find(s => s.seat === i); if (res.star || !H.length || !H.every(at)) return;
    const host = H.find(i => at(i).player === r.player), rest = H.filter(i => i !== host), done = r.status === 'done', is = v => rest.filter(i => at(i).score === v), quiet = is(null), lost = is(LOST), want = done ? sum(res.scores) : 0, stay = is(want).filter(() => done); let all = null; if (host === undefined) return;
    const mark = async () => (await db.q("update runs set result = coalesce(result, '{}') || '{\"star\":1}', status = case when status in ('open', 'check') then 'void' else status end where id = $1 and status = $2 and not jsonb_exists(coalesce(result, '{}'), 'star') returning id", [id, r.status])).length > 0; // หลายเครื่องส่งพร้อมกัน คิดครั้งเดียว
    if (done && !(lost.length && !stay.length && lost.every(i => !gone[i]))) {
      if (quiet.length && (!r.spec.leave || !quiet.every(i => r.past > (gone[i] ? 8 : 45)))) return; // รอเครื่องที่ยังไม่ตอบ
      if (lost.length || rest.some(i => at(i).score !== null && at(i).score >= 0 && at(i).score !== want)) { await mark(); return; } // ต่างฝ่ายต่างว่าอีกฝ่ายหลุด หรือเห็นผลไม่ตรงกัน ไม่นับทั้งตา
      const S = res.scores, pts = res.pts || [], best = Math.max(...pts), off = i => i !== host && !stay.includes(i);
      all = H.map(i => { const t = P[i].team; return { seat: i, win: off(i) ? -1 : Math.sign(S[t] - S[1 - t]), left: off(i), top: P.length === 4 && best > 0 && pts[i] === best, mate: H.some(k => k !== i && P[k].team === t && off(k)) }; });
    } else { // หัวห้องออก เกมจบกลางคัน
      if (!done && (!r.spec.leave || !res.on || !(r.status === 'void' || (r.status === 'bad' && res.bad === 'late' && rest.length) || (['open', 'check'].includes(r.status) && r.age > r.spec.duration + PAUSE / 1000 + 180)))) return;
      const off = rest.filter(i => at(i).score === QUIT || (at(i).score === null && gone[i])), here = rest.filter(i => !off.includes(i) && !(at(i).score === LOST && gone[i])), blame = !rest.length || here.length > 0;
      all = [...(blame ? [host] : []), ...off].map(seat => ({ seat, win: -1, left: true })); if (blame) all.push(...here.filter(i => P[i].team !== P[host].team).map(seat => ({ seat, win: 1, forfeit: true })));
    }
    if (!(await mark())) return; for (const p of all) Object.assign(p, { me: at(p.seat).player, team: P[p.seat].team });
    const bot = H.every(i => P[i].team === P[H[0]].team), season = CP.seasonOf(Date.now()), who = H.map(i => ({ me: at(i).player, team: P[i].team })); let same = false;
    if (!bot) for (const x of who.filter(p => !p.team)) for (const y of who.filter(p => p.team)) { const n = await one("select count(*)::int n from matches a join matches b on b.run = a.run and b.team <> a.team where a.player = $1 and b.player = $2 and a.why <> 'pair' and a.at >= date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok'", [x.me, y.me]); if (n.n >= CP.STAR.pair) same = true; }
    for (const p of all) {
      const win = p.win; let was = 0, to = null;
      for (let k = 0; k < 5 && !to; k++) { // อ่าน คิด แล้วเขียนเมื่อยังไม่มีตาอื่นแทรก
        const had = await ladderOf(p.me, season), next = same ? { stars: had.stars, streak: had.streak, why: 'pair' } : CP.rankStep(had, { ...p, bot }); if (p.forfeit && !next.why) next.why = 'forfeit'; was = had.stars; if (['pair', 'bot'].includes(next.why)) { to = next; break; }
        if ((await db.q('insert into ranks (player, season, stars, streak, games, wins) values ($1, $2, $3, $4, $5, $6) on conflict (player, season) do update set stars = excluded.stars, streak = excluded.streak, games = excluded.games, wins = excluded.wins, at = case when ranks.stars = excluded.stars then ranks.at else now() end where ranks.games = $5 - 1 returning season', [p.me, season, next.stars, next.streak, had.games + 1, had.wins + (win > 0 ? 1 : 0)])).length) to = next;
      }
      if (to) await db.q('insert into matches (run, player, team, win, was, stars, why, bot) values ($1, $2, $3, $4, $5, $6, $7, $8) on conflict do nothing', [id, p.me, p.team, win, was, to.stars, to.why, bot]);
    }
  }

  // req = { op, body, token, ip } → { status, body, token: ค่าใหม่ของคุกกี้ (undefined = ไม่เปลี่ยน) }
  return async function handle({ op, body, token, ip }) {
    let out; const c = { me: null, ip: sha('ip:' + ip).slice(0, 24), hash: token ? sha(token) : '', set: t => { out = t; } };
    try {
      if (!Object.hasOwn(ops, op)) no(404, 'op'); if (token) { const s = await one('select player from sessions where hash = $1 and expires > now()', [c.hash]); if (s) c.me = s.player; else c.set(''); }
      if (!c.me && !['me', 'board'].includes(op)) no(401, 'login'); return { status: 200, body: await ops[op](obj(body), c), token: out };
    } catch (e) { if (e instanceof Fail) return { status: e.status, body: { error: e.code }, token: out }; throw e; }
  };
};
