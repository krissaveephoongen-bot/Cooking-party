// กติกาฝั่งเซิร์ฟเวอร์: บัญชี เซฟ โควตา ตรวจคะแนน อันดับ
// หลักเดียวที่ใช้ทั้งไฟล์: ไม่เชื่อคะแนนที่เครื่องผู้เล่นบอก เซิร์ฟเวอร์เดินเกมซ้ำจากปุ่มที่กดแล้วคิดเอง
const crypto = require('node:crypto');
require('../js/fmath.js'); require('../js/data.js'); require('../js/sim.js'); require('../js/prank.js'); require('../js/bot.js'); require('../js/tale.js'); require('../js/tale2.js'); require('../js/story.js'); require('../js/replay.js'); require('../js/rank.js'); require('../js/fashion.js'); require('../js/bag.js'); require('../js/profile.js'); require('../js/shop.js'); require('../js/simver.js');
const CP = globalThis.CP; CP.zone = 420; // วันใหม่ตอนเที่ยงคืนเวลาไทย

const DAY = 864e5, dayOf = t => Math.floor((t + 7 * 36e5) / DAY), STORY_DAY = dayOf(Date.parse('2026-12-29T00:00:00+07:00')), IMPORT_END = Date.parse('2027-02-01T00:00:00+07:00');
const MIN = 6e4, PAUSE = 10 * MIN; // พักเกมรวมได้ไม่เกินนี้ คะแนนจึงจะนับ
const uuid = s => typeof s === 'string' && /^[0-9a-f-]{36}$/.test(s), obj = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : {}), sha = s => crypto.createHash('sha256').update(s).digest('hex');
const qkind = { s4: { seats: 8, team: 4 }, s2: { seats: 4, team: 2 } }, qAlphabet = 'ACDEFGHJKMNPQRTUVWXY3467';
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

// db = { q(คำสั่ง, ค่า) → แถว, tx([[คำสั่ง, ค่า], …]) }  env = { google: client id หรือ '', certs(), line: { id, secret, host, fetch } }
module.exports = function (db, env) {
  const lineHost = env.line && env.line.id && env.line.secret ? env.line.host : ''; // เว็บที่ใช้ LINE ได้ ต้องตรงกับ Callback URL ที่ลงทะเบียนไว้
  const one = async (t, p) => (await db.q(t, p))[0];
  async function limit(k, max, ms) { const win = Math.floor(Date.now() / ms), r = await one('insert into hits (k, win, n) values ($1, $2, 1) on conflict (k, win) do update set n = hits.n + 1 returning n', [k, win]); if (r.n > max) no(429, 'slow'); }
  const story = save => new CP.Story(save), clean = (save, n, day, tries) => { const s = story({ v: 1, day, shops: { home: { ...obj(obj(obj(save).shops).home), n, tries } } }); s.left; return s; };
  const cleanExtra = e => { e = obj(e); const wear = {}, stars = {}; for (const a of CP.ANIMALS) { const v = obj(e.wear)[a.id]; if (typeof v === 'string' && /^[0-9a-z]{1,24}$/i.test(v)) wear[a.id] = v; } for (const m of CP.MAPS) { const v = obj(e.stars)[m.id]; if (Number.isInteger(v) && v > 0 && v < 4) stars[m.id] = v; } return { wear, stars, bag: CP.Bag.clean(e.bag), ...(e.card ? { card: CP.cardClean(e.card) } : {}) }; };
  const codeOf = id => crypto.createHash('md5').update('card:' + id).digest('hex'); // รหัสโปรไฟล์ที่เปิดเผยได้ ย้อนกลับเป็นเลขบัญชีไม่ได้
  /* กระเป๋าเหรียญ: ทุกคำสั่งที่เพิ่มหรือตัดเหรียญเขียน ledger พร้อมกันในคำสั่งเดียว ref ซ้ำ = ไม่ทำอีก */
  const purse = async id => { const r = await one('select coins, own, consent from wallets where player = $1', [id]); return r ? { coins: r.coins, own: obj(r.own), consent: obj(r.consent) } : { coins: 0, own: {}, consent: {} }; };
  const grant = async (id, why, ref, n) => (await db.q('with l as (insert into ledger (player, delta, why, ref) values ($1, $4, $2, $3) on conflict do nothing returning player) insert into wallets (player, coins) select player, $4 from l on conflict (player) do update set coins = wallets.coins + excluded.coins returning coins', [id, why, String(ref), n])).length ? n : 0;
  async function daily(id) { const d = dayOf(Date.now()); for (let k = 1; k <= CP.EARN.plays; k++) if (await grant(id, 'play', d + ':' + k, CP.EARN.play)) return CP.EARN.play; return 0; }
  const useOne = async (id, item, ref) => (await db.q(`with l as (insert into ledger (player, delta, why, ref) select player, 0, $2, $3 from wallets where player = $1 and coalesce((own->>$2)::int, 0) > 0 on conflict do nothing returning player)
    update wallets w set own = jsonb_set(w.own, array[$2], to_jsonb((w.own->>$2)::int - 1)) from l where w.player = l.player and coalesce((w.own->>$2)::int, 0) > 0 returning w.player`, [id, item, ref])).length > 0;
  // เคยซื้อตัวที่เนื้อเรื่องแจก: คืนเป็นเหรียญเมื่อผ่านด่านนั้นแล้ว เรียกซ้ำได้ จ่ายครั้งเดียว
  async function dups(id, n) { let sum = 0; const own = (await purse(id)).own; for (const [k, a] of Object.entries(CP.GIFTS)) if (n >= +k && own['a:' + a]) sum += await grant(id, 'dup', k, CP.EARN.dup); return sum; }
  const needTie = async id => { const p = await one('select google_sub, line_sub from players where id = $1', [id]); if (!p.google_sub && !p.line_sub) no(403, 'tie'); }; // บัญชี Guest ซื้อของไม่ได้
  const full = async (id, own) => CP.fullOwn(own, story((await one('select save from stories where player = $1', [id])).save).n);
  const mayUse = async (id, animal) => { if (CP.ANIMALS[animal].set && !CP.ownsAnimal(await full(id, (await purse(id)).own), animal)) no(403, 'animal'); };
  async function state(id) {
    const r = await one('select p.name, p.named, p.google_sub is not null as google, p.line_sub is not null as line, s.save, s.extra from players p join stories s on s.player = p.id where p.id = $1', [id]); if (!r) return { player: null, google: env.google, line: lineHost, now: Date.now(), sim: CP.SIM };
    const gift = CP.CBT.on && (r.google || r.line) ? await grant(id, 'cbt', CP.CBT.id, CP.CBT.coins) : 0; // ของขวัญช่วงทดสอบ บัญชีละครั้ง
    return { gift, player: { id, name: r.name, google: r.google, line: r.line, named: r.named, card: codeOf(id) }, wallet: await purse(id), story: r.save, extra: r.extra, google: env.google, line: lineHost, now: Date.now(), sim: CP.SIM };
  }
  async function session(id) { const t = crypto.randomBytes(32).toString('base64url'); await db.q("insert into sessions (hash, player, expires) values ($1, $2, now() + interval '180 days')", [sha(t), id]); return t; }
  // แก้เซฟแบบกันชนกัน: อ่าน คิด แล้วเขียนเมื่อยังไม่มีใครเขียนแทรก
  async function change(id, f) {
    for (let k = 0; k < 4; k++) {
      const r = await one('select save, extra, rev from stories where player = $1', [id]); if (!r) no(401, 'login'); const v = f(r); if (!v) return false;
      if ((await db.q('update stories set save = $2, extra = $3, rev = rev + 1 where player = $1 and rev = $4 returning rev', [id, JSON.stringify(v.save || r.save), JSON.stringify(v.extra || r.extra), r.rev])).length) return true;
    } no(409, 'busy');
  }

  /* LINE: แลกรหัสเป็นบัตร แล้วให้ LINE ตรวจบัตรเอง ขอแค่ openid เก็บแค่เลขบัญชี ไม่ขอชื่อ รูป หรืออีเมล */
  const lineOn = c => !!(env.line && env.line.id && env.line.secret && c.host === env.line.host), back = () => `https://${env.line.host}/api/line`;
  const seal = (n, c) => crypto.createHmac('sha256', 'state:' + env.line.secret).update(n + '|' + c.hash).digest('base64url');
  async function lineSub(code, nonce) {
    const post = async (path, o) => { let r; try { r = await env.line.fetch('https://api.line.me/oauth2/v2.1/' + path, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(o).toString(), signal: AbortSignal.timeout(9000) }); } catch (e) { no(502, 'line'); } if (!r.ok) no(401, 'line'); return obj(await r.json()); };
    const t = await post('token', { grant_type: 'authorization_code', code, redirect_uri: back(), client_id: env.line.id, client_secret: env.line.secret }); if (typeof t.id_token !== 'string') no(401, 'line');
    const v = await post('verify', { id_token: t.id_token, client_id: env.line.id, nonce }); if (v.iss !== 'https://access.line.me' || v.aud !== env.line.id || v.nonce !== nonce || !(v.exp > Date.now() / 1000) || typeof v.sub !== 'string' || !v.sub) no(401, 'line'); return v.sub;
  }
  // ผูกบัญชีภายนอกเข้ากับผู้เล่น  col = google_sub หรือ line_sub  taken = รหัสที่บอกเมื่อผูกอยู่กับอีกบัญชี
  async function bind(c, col, sub, taken) {
    const had = await one(`select id from players where ${col} = $1`, [sub]), me = await one('select google_sub, line_sub from players where id = $1', [c.me]);
    if (!had) { if (me[col]) no(409, taken); await db.q(`update players set ${col} = $2 where id = $1`, [c.me, sub]); return state(c.me); }
    if (had.id === c.me) return state(c.me); if (me.google_sub || me.line_sub) no(409, taken); // สองบัญชีที่ผูกไว้แล้วทั้งคู่ ไม่รวมให้
    // เคยผูกจากเครื่องอื่น: รวมคะแนนของบัญชีชั่วคราวเข้าบัญชีหลัก เนื้อเรื่องใช้อันที่ไปไกลกว่า
    const g = await one('select save, extra from stories where player = $1', [c.me]), s = story(g.save);
    await change(had.id, r => { const t = story(r.save), x = obj(r.extra), y = obj(g.extra), bag = CP.Bag.merge(x.bag, y.bag), stars = { ...x.stars }, card = x.card || y.card ? { card: x.card || y.card } : {}; for (const k in obj(y.stars)) stars[k] = Math.max(y.stars[k], stars[k] || 0); if (t.n < s.n) { s.day.used = Math.max(s.day.used, s.day.d === t.day.d ? t.day.used : 0); return { save: s.save(), extra: { wear: { ...y.wear, ...x.wear }, stars, bag, ...card } }; } return { extra: { wear: { ...y.wear, ...x.wear }, stars, bag, ...card } }; });
    // เพื่อนของบัญชีชั่วคราวตามมาด้วย ซ้ำกันใช้สถานะที่เป็นเพื่อนแล้ว
    const palMove = (await one("select to_regclass('pals') is not null as ok", [])).ok ? [["insert into pals (a, b, by, st, at) select least(o, $2::uuid), greatest(o, $2::uuid), case when by = $1::uuid then $2::uuid else by end, st, at from (select case when a = $1::uuid then b else a end as o, by, st, at from pals where a = $1::uuid or b = $1::uuid) x where o <> $2::uuid on conflict (a, b) do update set st = 1 where excluded.st = 1", [c.me, had.id]]] : [];
    await db.tx([...palMove, ['delete from scores where (a = $1 and b = $2) or (a = $2 and b = $1)', [c.me, had.id]], ['update scores set a = $2 where a = $1', [c.me, had.id]], ['update scores set b = $2 where b = $1', [c.me, had.id]],
      // เหรียญ: ยกมาเฉพาะภารกิจและตาประจำวันที่บัญชีหลักยังไม่เคยได้ ปั้นบัญชี Guest มาเทรวมจึงไม่ได้เพิ่ม  บัญชี Guest ซื้อของไม่ได้ จึงไม่มีของให้ย้าย
      ["with g as (insert into ledger (player, delta, why, ref, at) select $2, delta, why, ref, at from ledger where player = $1 and why in ('quest', 'play') on conflict do nothing returning delta) insert into wallets (player, coins) select $2, sum(delta)::int from g having count(*) > 0 on conflict (player) do update set coins = wallets.coins + excluded.coins", [c.me, had.id]],
      ["update scores set key = case when b is null then a::text else least(a::text, b::text) || '+' || greatest(a::text, b::text) end where a = $1 or b = $1", [had.id]], ['insert into ranks (player, season, stars, streak, games, wins, at) select $2, season, stars, streak, games, wins, at from ranks where player = $1 on conflict (player, season) do update set stars = greatest(ranks.stars, excluded.stars), games = ranks.games + excluded.games, wins = ranks.wins + excluded.wins, at = case when excluded.stars > ranks.stars then excluded.at else ranks.at end', [c.me, had.id]],
      ['delete from matches m where player = $1 and exists (select 1 from matches x where x.run = m.run and x.player = $2)', [c.me, had.id]], ['update matches set player = $2 where player = $1', [c.me, had.id]], ['delete from players where id = $1 and google_sub is null and line_sub is null', [c.me]]]);
    await dups(had.id, story((await one('select save from stories where player = $1', [had.id])).save).n); c.set(await session(had.id)); return state(had.id);
  }

  const ops = {
    // เปิดเกม: ถ้ายังไม่มีบัญชีและส่ง create มา จะได้บัญชีผู้เล่นชั่วคราวทันที
    async me(b, c) {
      if (!c.me) {
        if (!b.create) return state(null); await limit('new:' + c.ip, 30, 60 * MIN);
        const id = crypto.randomUUID(), old = obj(b.save), h = obj(obj(old.shops).home), cap = Date.now() < IMPORT_END ? CP.DAILY.first + CP.DAILY.each * Math.max(0, dayOf(Date.now()) - STORY_DAY) : 0, free = Math.min(...Object.keys(CP.GIFTS).map(Number)) - 1; // เซฟเก่าในเครื่องยกมาได้ไม่เกินที่เล่นได้จริงตั้งแต่วันเปิดโหมด และไม่ถึงด่านที่แจกตัวละคร (ต้องผ่านด่านนั้นกับเซิร์ฟเวอร์)
        const n = Number.isInteger(h.n) ? Math.max(0, Math.min(cap, free, h.n)) : 0, today = dayOf(Date.now()), d = obj(old.day), same = n > 0 && d.d === today;
        const day = { d: today, used: same && Number.isInteger(d.used) ? Math.max(0, d.used) : 0, max: n && !(same && d.max === CP.DAILY.first) ? CP.DAILY.each : CP.DAILY.first }, s = clean(old, n, day, 0);
        await db.tx([['insert into players (id, name) values ($1, $2)', [id, nameOk(b.name) || 'ปุย' + crypto.randomInt(1000, 10000)]], ['insert into stories (player, save, extra) values ($1, $2, $3)', [id, JSON.stringify(s.save()), JSON.stringify(cleanExtra(b.extra))]]]);
        c.set(await session(id)); return state(id);
      }
      if (b.save || b.extra) await ops.save(b, c); return state(c.me);
    },
    async name(b, c) { const n = typeof b.name === 'string' && nameOk(b.name); if (!n) no(400, 'name'); await limit('name:' + c.me, 20, 60 * MIN); const p = await one('select name, named from players where id = $1', [c.me]);
      if (p.named && p.name === n) return { name: n, named: true, wallet: await purse(c.me) }; // ชื่อเดิม ไม่เสียใบ
      if (!(await db.q('update players set name = $2, named = true where id = $1 and not named returning id', [c.me, n])).length) { // ครั้งแรกฟรี ต่อไปใช้ใบเปลี่ยนชื่อ
        if (!await useOne(c.me, 'rename', crypto.randomUUID())) no(402, 'renamed'); await db.q('update players set name = $2 where id = $1', [c.me, n]);
      } return { name: n, named: true, wallet: await purse(c.me) };
    },
    // ซื้อของ: ตัดเหรียญ ให้ของ และจดรายการในคำสั่งเดียว  price = ราคาที่ผู้เล่นเห็น ถ้าไม่ตรงให้ดูใหม่ก่อน
    async buy(b, c) {
      const it = typeof b.id === 'string' && CP.shopItem(b.id); if (!it) no(400, 'bad'); await limit('buy:' + c.me, 30, MIN); await needTie(c.me);
      for (let k = 0; k < 4; k++) {
        const w = await purse(c.me), all = await full(c.me, w.own), price = CP.priceOf(it, all); if (CP.soldOut(it, all)) no(409, 'owned'); if (b.price !== price) no(409, 'price'); if (w.coins < price) no(402, 'coins');
        if ((await db.q("with w as (update wallets set coins = coins - $2, own = $3::jsonb where player = $1 and coins >= $2 and own = $4::jsonb returning player) insert into ledger (player, delta, why, ref) select player, -$2::int, 'buy:' || $5::text, $6 from w returning id", [c.me, price, JSON.stringify(CP.giveItem(it, w.own, all)), JSON.stringify(w.own), it.id, crypto.randomUUID()])).length) return { wallet: await purse(c.me) };
      } no(409, 'busy');
    },
    // ยืนยันอายุกับเงื่อนไขก่อนเติมเหรียญ เก็บเฉพาะช่วงอายุ  off = ถอนความยินยอม
    async consent(b, c) {
      await limit('consent:' + c.me, 10, DAY); let v = null;
      if (!b.off) { await needTie(c.me); const age = CP.ageBand(b.born, new Date(Date.now() + 7 * 36e5).getUTCFullYear()); if (b.v !== CP.CONSENT.v) no(409, 'reload'); if (!age || b.terms !== true) no(400, 'terms'); if (age === 'teen' && b.parent !== true) no(400, 'parent'); v = { v: b.v, age, at: Date.now(), ...(age === 'teen' ? { parent: true } : {}) }; }
      await db.tx([['insert into wallets (player, consent) values ($1, $2) on conflict (player) do update set consent = excluded.consent', [c.me, v && JSON.stringify(v)]], ['insert into ledger (player, delta, why, ref) values ($1, 0, $2, $3)', [c.me, v ? `consent:${v.v}:${v.age}` : 'consent:off', crypto.randomUUID()]]]);
      return { wallet: await purse(c.me) };
    },
    async wallet(b, c) { return { wallet: await purse(c.me) }; },
    async topup() { no(503, 'closed'); }, // ยังไม่เปิด ดูขั้นตอนตอนเปิดจริงใน js/shop.js
    // งานซ่อม บทที่อ่านแล้ว ชุด เหรียญ: รับจากเครื่อง แต่จำนวนภารกิจกับโควตายึดของเซิร์ฟเวอร์ และงานซ่อมต้องมีดาวพอ
    async save(b, c) {
      await limit('save:' + c.me, 60, MIN); await change(c.me, r => {
        const s = story(r.save), mine = obj(obj(obj(r.save).shops).home), h = obj(obj(obj(b.save).shops).home), x = cleanExtra(b.extra), y = obj(r.extra), out = { extra: { wear: { ...y.wear, ...x.wear }, stars: { ...y.stars }, bag: CP.Bag.merge(y.bag, x.bag) } }; if (x.card || y.card) out.extra.card = x.card ? CP.cardMerge(x.card, y.card) : y.card;
        for (const k in x.stars) out.extra.stars[k] = Math.max(x.stars[k], out.extra.stars[k] || 0);
        const m = clean({ shops: { home: { built: { ...mine.built, ...obj(h.built) }, seen: { ...mine.seen, ...Object.fromEntries(Object.keys(obj(h.seen)).filter(k => /^[a-z0-9]{1,4}$/.test(k)).slice(0, 120).map(k => [k, 1])) } } } }, s.n, s.day, s.tries); return { ...out, save: m.save() };
      }); return { ok: 1 };
    },
    async google(b, c) { await limit('google:' + c.ip, 20, 10 * MIN); return bind(c, 'google_sub', await googleSub(b.credential, env.google, env.certs), 'other'); },
    // LINE: ขอลิงก์ไปหน้าล็อกอินของ LINE  state ผูกกับเซสชันนี้และมีอายุ 10 นาที คนอื่นหลอกให้ผูกบัญชีของเขาไม่ได้
    async line(b, c) {
      if (!lineOn(c)) no(404, 'line'); await limit('line:' + c.ip, 20, 10 * MIN); const n = `${(Date.now() + 10 * MIN).toString(36)}.${crypto.randomBytes(12).toString('base64url')}`, mac = seal(n, c), q = { response_type: 'code', client_id: env.line.id, redirect_uri: back(), state: n + '.' + mac, nonce: mac, scope: 'openid' };
      return { url: 'https://access.line.me/oauth2/v2.1/authorize?' + Object.entries(q).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&') };
    },
    async lineback(b, c) { // LINE ส่งผู้เล่นกลับมาพร้อมรหัสใช้ครั้งเดียว
      if (!lineOn(c)) no(404, 'line'); await limit('lineback:' + c.ip, 30, 10 * MIN); if (b.error) no(400, 'cancel');
      const [t, r, mac, more] = String(b.state || '').split('.'), good = r && mac && more === undefined && seal(t + '.' + r, c), end = parseInt(t, 36); if (!good || good.length !== mac.length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(mac.padEnd(good.length).slice(0, good.length))) || !(end > Date.now()) || typeof b.code !== 'string' || !b.code) no(401, 'line');
      return bind(c, 'line_sub', await lineSub(b.code, mac), 'line2');
    },
    async logout(b, c) { await db.q('delete from sessions where hash = $1', [c.hash]); c.set(''); return { ok: 1 }; },
    async remove(b, c) { await db.q('delete from players where id = $1', [c.me]); c.set(''); return { ok: 1 }; },

    /* ---------- รอบเล่น ---------- */
    async start(b, c) {
      if (b.sim !== CP.SIM) no(409, 'reload'); await limit('start:' + c.me, 20, MIN); for (const r of await db.q("select id from runs where player = $1 and kind = 'team' and status = 'open' and exists (select 1 from seats where run = runs.id and score = -1)", [c.me])) await walk(r.id, c.me); // ครั้งก่อนเป็นหัวห้องแล้วหายไป เพื่อนในห้องแจ้งไว้
      const seed = crypto.randomInt(1, 2 ** 31), animal = Number.isInteger(b.animal) && CP.ANIMALS[b.animal] ? b.animal : 0, solo1 = [{ animal, team: 0, ctrl: 'p1' }]; let spec;
      if (b.kind === 'solo') { const menu = (Array.isArray(b.menu) ? b.menu.slice(0, 12) : []).map(i => CP.RECIPES[i]).filter(Boolean); if (!CP.MAPS[b.map] || !CP.roundOk(b.map, menu)) no(400, 'bad'); spec = { map: b.map, menu: menu.map(r => CP.RECIPES.indexOf(r)), duration: 180, seed, level: 0, players: solo1 }; }
      else if (b.kind === 'story') { const s = story((await db.q('select save from stories where player = $1', [c.me]))[0].save), m = s.next; if (!m || m.n !== b.n) no(409, 'sync'); if (!s.left) no(403, 'quota'); spec = { map: m.map, mission: m.n, duration: s.time(m), seed, level: 0, players: solo1 }; }
      else if (b.kind === 'team') {
        const M = CP.MAPS[b.map], L = Array.isArray(b.slots) && [2, 4, 8].includes(b.slots.length) ? b.slots : [], menu = CP.cleanMenu(b.menu); if (!M || !L.length || !CP.LEVELS[b.level] || !L.every(s => CP.ANIMALS[obj(s).animal]) || !CP.houseMenu(menu, M) || !Number.isInteger(b.seat) || !L[b.seat] || !L[b.seat].human) no(400, 'bad');
        spec = { map: b.map, menu: menu.map(r => CP.RECIPES.indexOf(r)), duration: 180, seed, level: b.level, prank: b.prank === true, players: L.map((s, i) => ({ animal: s.animal, team: L.length === 2 ? i : L.length === 8 ? i >> 2 : i >> 1, ctrl: s.human ? 'net' : 'bot' })) };
      } else no(400, 'bad');
      if (b.kind !== 'team') await mayUse(c.me, animal); else for (const a of new Set(spec.players.filter((p, i) => i === b.seat || p.ctrl === 'bot').map(p => p.animal))) await mayUse(c.me, a); // ตัวของบอทก็ต้องเป็นของหัวห้อง
      const id = crypto.randomUUID(), mine = b.seat;
      await db.tx([["update runs set status = 'void' where player = $1 and status = 'open'", [c.me]], ['insert into runs (id, player, kind, spec) values ($1, $2, $3, $4)', [id, c.me, b.kind, JSON.stringify(spec)]], ...(b.kind === 'team' ? [['insert into seats (run, seat, player) values ($1, $2, $3)', [id, mine, c.me]]] : [])]);
      return { id, seed, duration: spec.duration };
    },
    async join(b, c) { // ผู้เล่นในห้องออนไลน์ยืนยันตัวเองกับเซิร์ฟเวอร์ตอนเริ่มเกม
      if (!uuid(b.id) || !Number.isInteger(b.seat) || b.seat < 0 || b.seat > 7) no(400, 'bad'); await limit('start:' + c.me, 20, MIN);
      const r = await one("select spec from runs where id = $1 and kind = 'team' and status = 'open' and started > now() - interval '30 seconds'", [b.id]); if (!r || !r.spec.players[b.seat] || r.spec.players[b.seat].ctrl === 'bot') no(404, 'run'); await mayUse(c.me, r.spec.players[b.seat].animal);
      if (!(await db.q('insert into seats (run, seat, player) values ($1, $2, $3) on conflict do nothing returning seat', [b.id, b.seat, c.me])).length) no(409, 'seat'); return { ok: 1 };
    },
    async submit(b, c) {
      if (!uuid(b.id)) no(400, 'bad'); await limit('submit:' + c.me, 20, MIN);
      // จองรอบนี้ก่อนตรวจ ส่งซ้ำพร้อมกันจึงได้แต้มครั้งเดียว ถ้าเซิร์ฟเวอร์ล่มกลางทางให้ส่งใหม่ได้หลังหนึ่งนาที
      const r = await one("update runs set status = 'check', ended = now() where id = $1 and player = $2 and (status = 'open' or (status = 'check' and ended < now() - interval '1 minute')) returning kind, spec, extract(epoch from now() - started) * 1000 as ms", [b.id, c.me]);
      if (!r) { const old = await one("select status, result from runs where id = $1 and player = $2 and status in ('done', 'bad')", [b.id, c.me]); if (!old) no(409, 'run'); if (old.status === 'bad') no(422, old.result.bad); return { ...old.result, state: await state(c.me) }; }
      const S = r.spec, m = S.mission && CP.MISSIONS[S.mission - 1], bad = async why => { await db.q("update runs set status = 'bad', result = $2 where id = $1", [b.id, JSON.stringify({ bad: why })]); no(422, why); };
      const at = r.kind === 'team' ? await one('select seat from seats where run = $1 and player = $2', [b.id, c.me]) : null, left = at && Array.isArray(b.left) ? S.players.map((p, i) => b.left[i] ?? null) : []; if (at && (left[at.seat] ?? null) !== null) await bad('shape');
      const res = CP.replay({ ...S, map: m ? CP.questStage(m) : r.kind === 'solo' && S.menu ? CP.focusStage(S.map, S.menu.map(i => CP.RECIPES[i])) : S.menu ? CP.buildStage(S.map, CP.cleanMenu(S.menu)) : S.map, // ครัวแบบเดียวกับที่เครื่องผู้เล่นใช้
        quest: m ? { ...m } : null }, b.logs, left); if (res.bad) await bad(res.bad);
      const w = res.w, took = Number(r.ms); if (took < w.t * 1000 - 500) await bad('fast'); if (took > w.t * 1000 + PAUSE + (m ? DAY : MIN)) await bad('late'); // จบเร็วกว่าเวลาจริง = เร่งเวลา, ช้าไปมาก = พักไว้วางแผน
      const out = { kind: r.kind, score: w.score[0], scores: w.score, pts: w.players.map(p => p.stat.pts), won: w.won, left: left.map(n => n === null ? null : Math.round(w.t - n / 120)), claim: Number.isFinite(b.score) ? Math.round(b.score) : null };
      if (m) { let ok = false; await change(c.me, q => { const s = story(q.save); if (s.next !== CP.MISSIONS[S.mission - 1]) return null; if (w.won) { if (!s.win(s.next)) return null; ok = true; } else s.lose(s.next); return { save: s.save() }; }); out.counted = ok;
        // จ่ายเหรียญจากเซฟที่บันทึกแล้ว ถ้าครั้งก่อนเซิร์ฟเวอร์ล่มก่อนจ่าย ส่งผลซ้ำจะได้ครบ และไม่จ่ายซ้ำ
        if (w.won) { const n = story((await one('select save from stories where player = $1', [c.me])).save).n; if (n >= S.mission) { const q = await grant(c.me, 'quest', S.mission, CP.EARN.quest); out.counted = ok || q > 0; out.coins = q + await dups(c.me, n); } } }
      if (r.kind === 'solo' && w.score[0] >= CP.MAPS[S.map].goals[0]) out.coins = await daily(c.me);
      if (r.kind === 'solo' && w.score[0] > 0) await db.q("insert into scores (run, key, kind, map, score, a) values ($1, $2, 'solo', $3, $4, $5) on conflict do nothing", [b.id, c.me, CP.MAPS[S.map].id, w.score[0], c.me]);
      await db.q("update runs set status = 'done', result = $2 where id = $1", [b.id, JSON.stringify(out)]);
      if (r.kind === 'team') { await db.q('update seats set score = $3 where run = $1 and player = $2', [b.id, c.me, sum(w.score)]); await settle(b.id); out.star = await starOf(b.id, c.me); }
      if (r.kind === 'solo') out.rank = await rank(CP.MAPS[S.map].id, c.me); return { ...out, state: await state(c.me) };
    },
    async confirm(b, c) { // เครื่องเพื่อนบอกผลที่ตัวเองเห็น ต้องตรงกับที่เซิร์ฟเวอร์คิดได้
      if (!uuid(b.id) || !Array.isArray(b.scores) || b.scores.length !== 2 || !b.scores.every(v => Number.isInteger(v) && v >= 0 && v < 20000)) no(400, 'bad');
      if (!(await db.q('update seats set score = $3 where run = $1 and player = $2 and score is null returning seat', [b.id, c.me, sum(b.scores)])).length) no(404, 'run'); await settle(b.id); return { star: await starOf(b.id, c.me) };
    },
    async quit(b, c) { // ออกกลางเกม: นับแพ้ทันที ดาวของคนที่เล่นต่อคิดตอนจบเกม
      if (!uuid(b.id)) no(400, 'bad'); await limit('match:' + c.me, 60, MIN); await walk(b.id, c.me); return { star: await starOf(b.id, c.me) };
    },
    async here(b, c) { // เครื่องเพื่อนแจ้งว่าหัวห้องหายไปทั้งที่ตัวเองยังอยู่ จะได้ไม่ถูกนับว่าออกเอง
      if (!uuid(b.id)) no(400, 'bad'); await limit('match:' + c.me, 60, MIN); await db.q('update seats set score = -1 where run = $1 and player = $2 and score is null', [b.id, c.me]); return { star: await starOf(b.id, c.me) };
    },
    async match(b, c) { if (!uuid(b.id)) no(400, 'bad'); await limit('match:' + c.me, 60, MIN); if (!await starOf(b.id, c.me) && await one('select seat from seats where run = $1 and player = $2', [b.id, c.me])) await settle(b.id); return { star: await starOf(b.id, c.me) }; }, // ดาวที่ได้จากตานี้ null = ยังรอผลจากเครื่องอื่น
    // โปรไฟล์: ไม่ส่งรหัส = ของตัวเอง ของคนอื่นเห็นเฉพาะชื่อ ตัวละคร และสถิติในเกม
    async card(b, c) {
      await limit('card:' + c.ip, 60, MIN); const code = b.code; if (code ? !(typeof code === 'string' && /^[0-9a-f]{32}$/.test(code)) : !c.me) no(400, 'bad');
      const r = await one(`select p.id, p.name, p.created, s.save, s.extra from players p join stories s on s.player = p.id where ${code ? "md5('card:' || p.id::text) = $1" : 'p.id = $1'}`, [code || c.me]); if (!r) no(404, 'none');
      const x = obj(r.extra), all = await one('select coalesce(max(stars), 0)::int best, coalesce(sum(games), 0)::int games, coalesce(sum(wins), 0)::int wins from ranks where player = $1', [r.id]), facts = CP.factsOf({ n: story(r.save).n, extra: x, rank: all }), card = CP.cardClean(x.card); card.title = CP.titleOf(card.title, facts)[0]; const { title, fav, pal } = card, frame = card.frame && (await purse(r.id)).own['f:' + card.frame] ? card.frame : '';
      const last = (await db.q("select win from matches where player = $1 and why <> 'pair' order by at desc limit 10", [r.id])).map(m => m.win).reverse(), had = await ladderOf(r.id, CP.seasonOf(Date.now()));
      return { name: r.name, since: new Date(r.created).getTime(), card: { title, fav, pal, frame }, wear: obj(x.wear)[pal] || '', facts, rank: { stars: had.stars, streak: had.streak }, last };
    },
    /* ---------- ห้องสาธารณะ ----------
       เก็บแค่ป้ายประกาศ หัวห้องคนละหนึ่งป้าย ต่ออายุเรื่อย ๆ ป้ายที่เงียบเกิน 25 วินาทีไม่แสดง */
    async room(b, c) {
      await limit('room:' + c.me, 40, MIN); if (b.off) { await board404(db.q('delete from rooms where player = $1', [c.me])); return { ok: 1 }; }
      if (typeof b.code !== 'string' || !/^[A-Z0-9]{5}$/.test(b.code) || !CP.MAPS[b.map] || !Number.isInteger(b.free) || b.free < 1 || b.free > 3 || typeof b.sim !== 'string') no(400, 'bad');
      const info = { code: b.code, map: b.map, duel: b.duel === true, free: b.duel === true ? 1 : b.free, rank: b.rank === true, star: b.star === true, sim: b.sim.slice(0, 16), at: (await ladderOf(c.me, CP.seasonOf(Date.now()))).stars };
      await board404(db.q('insert into rooms (player, info, at) values ($1, $2, now()) on conflict (player) do update set info = excluded.info, at = now()', [c.me, JSON.stringify(info)])); await db.q("delete from rooms where at < now() - interval '10 minutes'", []); return { ok: 1 };
    },
    async rooms(b, c) {
      await limit('rooms:' + c.ip, 60, MIN); const L = await board404(db.q("select p.name, r.info from rooms r join players p on p.id = r.player where r.at > now() - interval '25 seconds' and (r.info->>'rank')::boolean = $1 and r.info->>'sim' = $2 and r.player is distinct from $3::uuid order by (r.info->>'free')::int, r.at desc limit 30", [b.rank === true, String(b.sim), c.me]));
      return { rooms: L.map(({ name, info }) => ({ name, code: info.code, map: info.map, duel: info.duel, free: info.free, star: info.star, at: info.at })) };
    },
    /* ---------- เพื่อน ----------
       pals เก็บคู่ละแถว (a < b)  by = คนที่ขอ  st: 0 รอตอบ 1 เป็นเพื่อน 2 ไม่รับ (คนขอเห็นเป็นรอตอบเหมือนเดิม และขอซ้ำไม่มีผล)
       สถานะออนไลน์กับคำชวนเห็นเฉพาะเพื่อน */
    async pals(b, c) {
      await limit('pals:' + c.me, 40, MIN); if (b.off) { await board404(db.q('delete from presence where player = $1', [c.me])); return { ok: 1 }; }
      await board404(db.q('insert into presence (player, busy, at) values ($1, $2, now()) on conflict (player) do update set busy = excluded.busy, at = now()', [c.me, b.busy === true]));
      const L = await db.q(`select p.id, p.name, s.extra->'card'->>'pal' as pal, x.st, x.by, o.busy, o.at > now() - interval '60 seconds' as live from pals x join players p on p.id = case when x.a = $1 then x.b else x.a end join stories s on s.player = p.id left join presence o on o.player = p.id where (x.a = $1 or x.b = $1) and not (x.st = 2 and x.by <> $1) order by x.at desc limit 300`, [c.me]);
      const who = r => ({ name: r.name, card: codeOf(r.id), pal: CP.ANIMALS.some(a => a.id === r.pal) ? r.pal : CP.ANIMALS[0].id }), mine = L.filter(r => r.st !== 1 && r.by === c.me);
      const calls = await db.q("select k.a, k.info, extract(epoch from k.at)::float8 as t, p.name from calls k join players p on p.id = k.a join pals x on x.a = least(k.a, k.b) and x.b = greatest(k.a, k.b) and x.st = 1 where k.b = $1 and k.at > now() - interval '60 seconds' order by k.at desc limit 3", [c.me]);
      return { code: codeOf(c.me).slice(0, 8), list: L.filter(r => r.st === 1).map(r => ({ ...who(r), on: !r.live ? 0 : r.busy ? 2 : 1 })), asks: L.filter(r => r.st === 0 && r.by !== c.me).slice(0, 30).map(who), sent: mine.slice(0, 30).map(who), calls: calls.map(k => ({ id: `${codeOf(k.a)}:${Math.round(k.t * 1000)}`, name: k.name, card: codeOf(k.a), code: k.info.code, map: k.info.map, duel: k.info.duel })) };
    },
    // ขอเป็นเพื่อนด้วยรหัสสั้น 8 ตัวหรือรหัสโปรไฟล์  อีกฝ่ายขอไว้ก่อนแล้ว = เป็นเพื่อนทันที
    async pal(b, c) {
      await limit('pal:' + c.me, 30, 60 * MIN); await limit('palip:' + c.ip, 120, 60 * MIN); const id = await board404(palId(b.code)); if (id === c.me) no(400, 'self');
      const had = await pair(c.me, id); if (!had && (await many(c.me) >= PALS)) no(409, 'full'); if (!had && (await many(id) >= PALS)) no(409, 'theirs');
      const r = await one('insert into pals (a, b, by) values (least($1::uuid, $2::uuid), greatest($1::uuid, $2::uuid), $1) on conflict (a, b) do update set st = 1, at = now() where pals.st <> 1 and pals.by <> excluded.by returning st', [c.me, id]);
      return { ok: (r ? r.st : had && had.st === 1 ? 1 : 0) === 1 };
    },
    // ค้นหาด้วยชื่อหรือรหัส เห็นเฉพาะชื่อกับตัวละคร เหมือนที่เห็นในหน้าอันดับ
    async palfind(b, c) {
      await limit('find:' + c.me, 20, MIN); const t = typeof b.q === 'string' ? [...b.q.normalize('NFC').replace(/[\p{C}\p{Z}]+/gu, ' ').trim()].slice(0, 40).join('') : '', k = t.toLowerCase().replace(/[\s-]/g, ''), code = /^([0-9a-f]{8}|[0-9a-f]{32})$/.test(k); if ([...t].length < 2) no(400, 'find');
      await board404(db.q('select 1 from pals limit 1', [])); const like = t.replace(/[\\%_]/g, '\\$&');
      const L = await db.q(`select p.id, p.name, s.extra->'card'->>'pal' as pal, ${code ? "(left(md5('card:' || p.id::text), 8) = $4 and md5('card:' || p.id::text) like $5)" : 'false'} as hit from players p join stories s on s.player = p.id where p.id <> $1 and (p.name ilike $2${code ? " or (left(md5('card:' || p.id::text), 8) = $4 and md5('card:' || p.id::text) like $5)" : ''}) order by hit desc, lower(p.name) = lower($3) desc, p.named desc, length(p.name), p.name limit 20`, [c.me, '%' + like + '%', t, ...(code ? [k.slice(0, 8), k + '%'] : [])]);
      return { list: L.map(r => ({ name: r.name, card: codeOf(r.id), pal: CP.ANIMALS.some(a => a.id === r.pal) ? r.pal : CP.ANIMALS[0].id })) };
    },
    // ตอบคำขอ  ok = รับ ไม่ใช่ = ไม่รับ
    async palyes(b, c) {
      await limit('pals:' + c.me, 40, MIN); const id = await board404(palId(b.code));
      const r = await one('update pals set st = $3, at = now() where a = least($1::uuid, $2::uuid) and b = greatest($1::uuid, $2::uuid) and st = 0 and by = $2 returning st', [c.me, id, b.ok === true ? 1 : 2]); if (!r) no(404, 'none'); return { ok: r.st === 1 };
    },
    async unpal(b, c) {
      await limit('pals:' + c.me, 40, MIN); const id = await board404(palId(b.code));
      await db.tx([['delete from pals where a = least($1::uuid, $2::uuid) and b = greatest($1::uuid, $2::uuid) and st = 1', [c.me, id]], ['delete from calls where (a = $1 and b = $2) or (a = $2 and b = $1)', [c.me, id]]]); return { ok: 1 };
    },
    // ชวนเพื่อนเข้าห้องที่ตัวเองอยู่ คำชวนอยู่ได้หนึ่งนาที
    async call(b, c) {
      await limit('call:' + c.me, 20, MIN); if (typeof b.room !== 'string' || !/^[A-Z0-9]{5}$/.test(b.room) || !CP.MAPS[b.map]) no(400, 'bad'); const id = await board404(palId(b.code)), p = await pair(c.me, id); if (!p || p.st !== 1) no(403, 'pal');
      await db.q('insert into calls (a, b, info) values ($1, $2, $3) on conflict (a, b) do update set info = excluded.info, at = now()', [c.me, id, JSON.stringify({ code: b.room, map: b.map, duel: b.duel === true })]); await db.q("delete from calls where at < now() - interval '10 minutes'", []); return { ok: 1 };
    },
    /* ---------- คิวจับคู่ ---------- */
    async queue(b, c) {
      const kind = qkind[b.kind], sim = b.sim;
      if (!kind || typeof sim !== 'string' || !sim || [...sim].length > 16 || (b.party !== undefined && !Array.isArray(b.party))) no(400, 'bad');
      if ((b.party || []).length > kind.seats / 2) no(400, 'party'); const party = [];
      for (const code of b.party || []) { const id = await board404(palId(code)); if (id === c.me) no(400, 'self'); if (!party.includes(id)) party.push(id); }
      await limit('queue:' + c.me, 60, MIN); await qClean();
      let r = await board404(qReady(c.me)); if (r) return r;
      const cool = await board404(one('select extract(epoch from until)::float8 * 1000 as until from qpenalty where player = $1', [c.me])); if (cool && Number(cool.until) > Date.now()) return { state: 'cool', until: Number(cool.until) };
      const stars = (await ladderOf(c.me, CP.seasonOf(Date.now()))).stars;
      // รักษากลุ่มและเวลารอเมื่อ poll ซ้ำ ถ้าคำตอบอื่นจับคู่ไปแล้วต้องไม่ปลดสถานะที่จับคู่ไว้
      await board404(db.q(`insert into queue (player, party, kind, sim, stars) values ($1, $1, $2, $3, $4) on conflict (player) do update set stars = excluded.stars, m = case when queue.kind = excluded.kind and queue.sim = excluded.sim then queue.m else null end, party = case when queue.kind = excluded.kind and queue.sim = excluded.sim then queue.party else excluded.party end, at = case when queue.kind = excluded.kind and queue.sim = excluded.sim then queue.at else now() end`, [c.me, b.kind, sim, stars]));
      r = await board404(qReady(c.me)); if (r) return r;
      for (let k = 0; k < 8 && await qForm(b.kind, sim); k++);
      r = await board404(qReady(c.me)); if (r) return r;
      const mine = await board404(one('select extract(epoch from at)::float8 * 1000 as since from queue where player = $1', [c.me])), n = await board404(one('select count(*)::int as n from queue where kind = $1 and sim = $2 and m is null', [b.kind, sim]));
      if (!mine) no(409, 'busy'); return { state: 'wait', n: n.n, need: kind.seats, since: Number(mine.since) };
    },
    async unqueue(b, c) {
      const mine = await board404(one('select m, party from queue where player = $1', [c.me])); if (!mine) return { ok: 1 };
      if (mine.m && b.abandon) {
        // ลบผู้ชนะการถอนคนเดียว: หลายเครื่องกดพร้อมกันต้องเพิ่มโทษเพียงรอบเดียว
        await board404(db.q(`with gone as (delete from qmatches where id = $1 and at < now() - interval '20 seconds' returning seats),
          pen as (insert into qpenalty (player, until, n) select (s->>'p')::uuid, now() + least(30, 5) * interval '1 minute', 1 from gone cross join lateral jsonb_array_elements(gone.seats) s on conflict (player) do update set until = greatest(qpenalty.until, excluded.until), n = qpenalty.n + 1 returning player)
          delete from queue where m = $1 and exists (select 1 from gone cross join pen)`, [mine.m]));
      }
      await board404(db.q(mine.m ? 'delete from queue where player = $1' : 'delete from queue where player = $1 or (party = $2 and m is null)', mine.m ? [c.me] : [c.me, mine.party])); return { ok: 1 };
    },
    async report(b, c) {
      await limit('report:' + c.me, 10, DAY);
      if (typeof b.card !== 'string' || !/^[0-9a-f]{32}$/.test(b.card) || !['afk', 'grief', 'cheat', 'badname', 'other'].includes(b.why) || (b.note !== undefined && typeof b.note !== 'string') || (typeof b.note === 'string' && [...b.note].length > 200) || (b.room !== undefined && (typeof b.room !== 'string' || [...b.room].length > 8))) no(400, 'bad');
      let replay = null, json = null;
      if (b.replay != null) {
        replay = b.replay;
        if (obj(replay) !== replay || obj(replay.spec) !== replay.spec || !Array.isArray(replay.logs) || replay.logs.length > 8 || !Array.isArray(replay.left)) no(400, 'replay');
        try { json = JSON.stringify(replay); } catch (e) { no(400, 'replay'); }
        if (Buffer.byteLength(json, 'utf8') > 60000) no(400, 'replay');
      }
      const about = await board404(one("select id from players where md5('card:' || id::text) = $1", [b.card])); if (!about) no(404, 'none'); if (about.id === c.me) no(400, 'self');
      const note = (b.note || '').replace(/\p{C}+/gu, ''), room = typeof b.room === 'string' ? b.room.replace(/[^A-Za-z0-9-]/g, '').slice(0, 8) : null;
      await board404(db.q('insert into reports (by, about, room, why, note, replay) values ($1, $2, $3, $4, $5, $6)', [c.me, about.id, room, b.why, note, json]));
      return { ok: 1 };
    },
    async qstatus(b, c) {
      const penalty = await board404(one('select extract(epoch from until)::float8 * 1000 as until from qpenalty where player = $1', [c.me])), matches = await board404(one("select count(*)::int as n from qmatches where at >= date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok' and exists (select 1 from jsonb_array_elements(seats) s where s->>'p' = $1)", [c.me]));
      return { penaltyUntil: penalty ? Number(penalty.until) : null, matchesToday: matches.n };
    },
    async board(b, c) {
      if (b.kind === 'rank') { // จัดลำดับผู้เล่นตามดาวของซีซัน
        await limit('board:' + c.ip, 120, MIN); const now = CP.seasonOf(Date.now()), season = b.week === false ? now - 1 : now, rows = await league(season, c.me, 50), my = rows.find(r => r.player === c.me), had = c.me && await ladderOf(c.me, season);
        return { rows: rows.filter(r => r.n <= 50).map(r => ({ n: Number(r.n), name: r.name, card: codeOf(r.player), stars: r.stars, me: !!c.me && r.player === c.me })), mine: had && (season === now || had.games) ? { ...had, n: my ? Number(my.n) : null } : null };
      }
      const M = CP.MAPS.find(m => m.id === b.map), kind = b.kind === 'team' ? 'team' : 'solo'; if (!M) no(400, 'bad'); await limit('board:' + c.ip, 120, MIN);
      const rows = await table(kind, M.id, !!b.week, c.me, 50); return { rows: rows.map(r => ({ n: Number(r.n), name: r.an, mate: r.bn, card: codeOf(r.a), mcard: r.b ? codeOf(r.b) : null, score: r.score, me: !!c.me && (r.a === c.me || r.b === c.me) })) };
    },
  };
  const PALS = 100, pair = (x, y) => one('select st, by from pals where a = least($1::uuid, $2::uuid) and b = greatest($1::uuid, $2::uuid)', [x, y]), many = async id => (await one('select count(*)::int as n from pals where (a = $1 or b = $1) and (st = 1 or by = $1)', [id])).n;
  async function palId(code) { const k = typeof code === 'string' ? code.toLowerCase().replace(/[\s-]/g, '') : ''; if (!/^([0-9a-f]{8}|[0-9a-f]{32})$/.test(k)) no(400, 'palcode'); await db.q('select 1 from pals limit 1', []); const L = await db.q("select id from players where left(md5('card:' || id::text), 8) = $1 and md5('card:' || id::text) like $2 limit 2", [k.slice(0, 8), k + '%']); if (L.length !== 1) no(404, 'nopal'); return L[0].id; }
  const board404 = q => q.catch(e => { if (e.code === '42P01') no(503, 'closed'); throw e; }); // ยังไม่ได้สร้างตาราง rooms = ยังไม่เปิดห้องสาธารณะ
  const qClean = () => board404(db.tx([
    ["delete from queue where at < now() - interval '5 minutes'", []],
    ["delete from qmatches where at < now() - interval '30 minutes'", []],
    // คำตอบที่เลยสองนาทีไม่ใช่ ready แล้ว ปลดทั้งกลุ่มก่อนรับผู้เล่นใหม่
    ["update queue set m = null where m is not null and (not exists (select 1 from qmatches where id = queue.m) or exists (select 1 from qmatches where id = queue.m and at < now() - interval '2 minutes'))", []],
  ]));
  async function qReady(me) {
    const r = await board404(one("select q.code, q.host, q.seats from queue x join qmatches q on q.id = x.m where x.player = $1 and q.at > now() - interval '2 minutes'", [me])); if (!r) return null;
    const mine = r.seats.find(s => s.p === me); return mine ? { state: 'ready', code: r.code, host: r.host === me, seat: mine.seat, team: mine.team } : null;
  }
  async function qForm(kind, sim) {
    const K = qkind[kind], now = Date.now(), rows = await board404(db.q("select player, party, stars, extract(epoch from at)::float8 * 1000 as at from queue where kind = $1 and sim = $2 and m is null order by at, player", [kind, sim])), parties = new Map();
    for (const r of rows) { const p = parties.get(r.party); if (p) { p.rows.push(r); p.at = Math.min(p.at, Number(r.at)); } else parties.set(r.party, { at: Number(r.at), rows: [r] }); }
    const groups = [...parties.values()].sort((a, b) => a.at - b.at || a.rows[0].player.localeCompare(b.rows[0].player));
    let filled, teams;
    for (let first = 0; first < groups.length && !filled; first++) { // เซิร์ฟเวอร์ใหม่ชุดหนึ่งเต็มแล้วไม่ขวางกลุ่มดาวอื่นที่รอเก่ากว่า
      filled = []; teams = [0, 1].map(() => []); const sums = [0, 0];
      for (let i = first; i < groups.length; i++) {
        const p = groups[i]; if (p.rows.length > K.team) continue; // กลุ่มเดียวต้องไม่แตกข้ามทีม
        const avg = p.rows.reduce((s, r) => s + r.stars, 0) / p.rows.length, band = Math.min(30, 6 + Math.max(0, now - p.at) / 4000);
        if (filled.length && Math.abs(avg - filled.reduce((s, r) => s + r.stars, 0) / filled.length) > band) continue;
        const options = [0, 1].filter(t => K.team - teams[t].length >= p.rows.length).sort((a, b) => teams[a].length - teams[b].length || sums[a] - sums[b]); if (!options.length) continue;
        const team = options[0]; for (const r of p.rows) { teams[team].push(r); filled.push(r); sums[team] += r.stars; } if (filled.length === K.seats) break;
      }
      if (filled.length !== K.seats) filled = null;
    }
    if (!filled || filled.length !== K.seats) return false;
    const seats = teams.flatMap((L, team) => L.map((r, seat) => ({ p: r.player, party: r.party, seat: team * K.team + seat, team }))), id = crypto.randomUUID(), code = [...crypto.randomBytes(5)].map(n => qAlphabet[n % qAlphabet.length]).join('');
    await board404(db.q('insert into qmatches (id, kind, sim, code, host, seats) values ($1, $2, $3, $4, $5, $6)', [id, kind, sim, code, seats.find(s => s.team === 0 && s.seat === 0).p, JSON.stringify(seats)]));
    const claimed = await board404(db.q('update queue set m = $1 where player = any ($2::uuid[]) and kind = $3 and sim = $4 and m is null returning player', [id, filled.map(r => r.player), kind, sim]));
    if (claimed.length !== K.seats) {
      await board404(db.tx([['delete from qmatches where id = $1', [id]], ['update queue set m = null where m = $1', [id]]])); return false; // อีกคำตอบแย่งที่นั่งไปแล้ว ปล่อยเฉพาะแถวที่เราแย่งได้
    }
    return true;
  }
  const sum = s => Math.min(s[0], 19999) * 20000 + Math.min(s[1], 19999); // รวมผลสองทีมเป็นเลขเดียวไว้เทียบ
  async function settle(id) { // ทีมได้อันดับเมื่อทั้งคู่มีบัญชีและผลตรงกัน
    const r = await one("select spec, result, extract(epoch from now() - ended) as ago from runs where id = $1 and status = 'done'", [id]); if (!r) return; const L = await db.q('select seat, player, score from seats where run = $1', [id]), want = sum(r.result.scores);
    await stars(id, r, L, want); if (r.spec.players.length < 4 || !whole(r.spec.players)) return;
    for (const t of [0, 1]) { const [p, q] = [0, 1].map(k => L.find(s => s.seat === t * 2 + k && s.score === want)); if (!p || !q || !r.result.scores[t]) continue; const [a, b] = [p.player, q.player].sort(); await db.q("insert into scores (run, key, kind, map, score, a, b) values ($1, $2, 'team', $3, $4, $5, $6) on conflict do nothing", [id, a + '+' + b, CP.MAPS[r.spec.map].id, r.result.scores[t], a, b]); }
  }
  // ก่อนตั้งค่า Google ทุกบัญชีขึ้นกระดานได้ หลังตั้งแล้วขึ้นเฉพาะบัญชีที่ผูก Google หรือ LINE (คะแนนเก่าเก็บไว้ ผูกเมื่อไรก็ขึ้น)
  const table = (kind, map, week, me, top) => db.q(`with best as (select distinct on (s.key) s.score, s.at, s.a, s.b, p.name an, q.name bn from scores s join players p on p.id = s.a left join players q on q.id = s.b
      where s.kind = $1 and s.map = $2 and (not $3::boolean or s.at >= date_trunc('week', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok') and (not $4::boolean or (coalesce(p.google_sub, p.line_sub) is not null and (s.b is null or coalesce(q.google_sub, q.line_sub) is not null)))
      order by s.key, s.score desc, s.at), list as (select *, row_number() over (order by score desc, at) n from best) select * from list where n <= $6 or a = $5::uuid or b = $5::uuid order by n limit 60`, [kind, map, week, !!env.google, me || null, top]);
  const rank = async (map, me) => { const r = (await table('solo', map, true, me, 0)).find(r => r.a === me); return r ? Number(r.n) : null; };

  /* ---------- แรงก์ระบบดาว ---------- */
  // แถวของซีซันนี้ ถ้ายังไม่ได้แข่งให้คิดจากซีซันล่าสุดที่เคยแข่งแล้วลดขั้นตามจำนวนเดือน
  async function ladderOf(me, season) { const r = await one('select season, stars, streak, games, wins from ranks where player = $1 and season <= $2 order by season desc limit 1', [me, season]); return !r ? { stars: 0, streak: 0, games: 0, wins: 0 } : r.season === season ? { stars: r.stars, streak: r.streak, games: r.games, wins: r.wins } : { stars: CP.rankFade(r.stars, season - r.season), streak: 0, games: 0, wins: 0 }; }
  const starOf = async (run, me) => { const r = await one('select win, was, stars, why from matches where run = $1 and player = $2', [run, me]); return r || null; };
  // ดาวเท่ากัน ใครถึงก่อนอยู่บน
  const league = (season, me, top) => db.q('with list as (select r.player, p.name, r.stars, row_number() over (order by r.stars desc, r.at, r.player) n from ranks r join players p on p.id = r.player where r.season = $1 and (not $2::boolean or coalesce(p.google_sub, p.line_sub) is not null)) select * from list where n <= $4 or player = $3::uuid order by n', [season, !!env.google, me || null, top]);
  // เลขในช่อง seats.score: null = ยังไม่บอกผล, -1 = แจ้งว่าหัวห้องหาย, -2 = กดออกกลางเกม (คิดดาวไปแล้ว), นอกนั้นคือผลที่เครื่องนั้นเห็น
  // นับดาวเมื่อคนจริงทุกที่นั่งมีบัญชี และแต่ละคนยืนยันผลตรงกับที่เซิร์ฟเวอร์คิดได้ หรือออกกลางเกมไปแล้ว
  async function stars(id, r, L, want) {
    const P = r.spec.players, H = humans(P), S = r.result.scores, pts = r.result.pts || [], gone = r.result.left || [];
    const how = i => { const s = L.find(s => s.seat === i); return !s ? '' : s.score === want ? 'ok' : s.score === -2 ? 'quit' : s.score === null && (gone[i] ?? null) !== null && gone[i] + Number(r.ago) >= 12 ? 'lost' : ''; }; // หายเงียบ ๆ รอ 12 วินาทีเผื่อเขาแจ้งว่ายังอยู่
    if (!H.length || !H.every(how)) return;
    if (!(await db.q("update runs set result = result || '{\"star\":1}' where id = $1 and jsonb_exists(result, 'star') = false returning id", [id])).length) return; // สองเครื่องส่งพร้อมกัน คิดครั้งเดียว
    const all = H.map(i => ({ seat: i, me: L.find(s => s.seat === i).player, team: P[i].team, how: how(i) }));
    if (!whole(P)) { if (Math.max(...S) > 0) for (const p of all) if (p.how === 'ok') await daily(p.me); return; } // มี AI เติมทีม ได้เหรียญตามปกติแต่ไม่จัดอันดับ
    const k = await terms(all);
    for (const p of all) {
      if (p.how === 'quit') continue; if (p.how === 'lost') { await charge(id, p, k, { win: -1, quit: true }); continue; }
      if (Math.max(...S) > 0 && !k.same) await daily(p.me); const best = Math.max(...pts); await charge(id, p, k, { win: Math.sign(S[p.team] - S[1 - p.team]), top: P.length === 4 && best > 0 && pts[p.seat] === best, mate: all.some(q => q !== p && q.team === p.team && q.how !== 'ok') });
    }
  }
  const humans = P => P.flatMap((p, i) => p.ctrl === 'bot' ? [] : [i]);
  const whole = P => humans(P).length === P.length; // เริ่มเกมด้วยคนจริงครบทุกที่นั่ง
  // คู่นี้แข่งครบโควตาวันนี้หรือยัง
  async function terms(all) {
    let same = false;
    for (const x of all.filter(p => !p.team)) for (const y of all.filter(p => p.team)) { const n = await one("select count(*)::int n from matches a join matches b on b.run = a.run and b.team <> a.team where a.player = $1 and b.player = $2 and a.why <> 'pair' and a.at >= date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok'", [x.me, y.me]); if (n.n >= CP.STAR.pair) same = true; }
    return { same };
  }
  async function charge(id, p, { same }, o) { // คิดดาวของหนึ่งคน
    const season = CP.seasonOf(Date.now()); let was = 0, to = null, safe = null;
    for (let k = 0; k < 5 && !to; k++) { // อ่าน คิด แล้วเขียนเมื่อยังไม่มีตาอื่นแทรก
      const had = await ladderOf(p.me, season), next = same ? { stars: had.stars, streak: had.streak, why: 'pair' } : CP.rankStep(had, o); was = had.stars;
      if (next.stars < had.stars && !o.quit) { if (safe === null) safe = await useOne(p.me, 'guard', 'd' + dayOf(Date.now())); if (safe) { next.stars = had.stars; next.why = 'guard'; } } // โล่กันดาว วันละใบ
      if (next.why === 'pair') { to = next; break; }
      if ((await db.q('insert into ranks (player, season, stars, streak, games, wins) values ($1, $2, $3, $4, $5, $6) on conflict (player, season) do update set stars = excluded.stars, streak = excluded.streak, games = excluded.games, wins = excluded.wins, at = case when ranks.stars = excluded.stars then ranks.at else now() end where ranks.games = $5 - 1 returning season', [p.me, season, next.stars, next.streak, had.games + 1, had.wins + (o.win > 0 ? 1 : 0)])).length) to = next;
    }
    if (to) await db.q('insert into matches (run, player, team, win, was, stars, why, bot) values ($1, $2, $3, $4, $5, $6, $7, $8) on conflict do nothing', [id, p.me, p.team, o.win, was, to.stars, to.why, false]);
  }
  // ออกกลางเกม  หัวห้องออก = เกมจบทั้งห้อง ฝั่งตรงข้ามชนะบายถ้าเล่นมานานพอ
  async function walk(id, me) {
    const r = await one("select player, spec, extract(epoch from now() - started) as age from runs where id = $1 and kind = 'team' and status = 'open'", [id]); if (!r) return; const host = r.player === me, age = Number(r.age), P = r.spec.players;
    const L = await db.q('select seat, player, score from seats where run = $1', [id]), H = humans(P), mine = L.find(s => s.player === me), real = whole(P) && age >= CP.STAR.grace && H.every(i => L.some(s => s.seat === i)); if (!mine) return;
    if (host && !(await db.q("update runs set status = 'void', ended = now() where id = $1 and status = 'open' returning id", [id])).length) return;
    if (!(await db.q('update seats set score = $3 where run = $1 and player = $2 and score is null returning seat', [id, me, real ? -2 : -1])).length || !real) return;
    const all = H.map(i => { const s = L.find(s => s.seat === i); return { seat: i, me: s.player, team: P[i].team, out: s.score === -2 }; }), k = await terms(all), my = all.find(p => p.me === me); await charge(id, my, k, { win: -1, quit: true });
    if (host && age >= CP.STAR.walk) for (const p of all) if (p.team !== my.team && !p.out) await charge(id, p, k, { win: 1 });
  }

  // req = { op, body, token, ip, host } → { status, body, token: ค่าใหม่ของคุกกี้ (undefined = ไม่เปลี่ยน) }
  return async function handle({ op, body, token, ip, host }) {
    let out; const c = { me: null, host, ip: sha('ip:' + ip).slice(0, 24), hash: token ? sha(token) : '', set: t => { out = t; } };
    try {
      if (!Object.hasOwn(ops, op)) no(404, 'op'); if (token) { const s = await one('select player from sessions where hash = $1 and expires > now()', [c.hash]); if (s) c.me = s.player; else c.set(''); }
      if (!c.me && !['me', 'board', 'card', 'rooms'].includes(op)) no(401, 'login'); return { status: 200, body: await ops[op](obj(body), c), token: out };
    } catch (e) { if (e instanceof Fail) return { status: e.status, body: { error: e.code }, token: out }; throw e; }
  };
};
