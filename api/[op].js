// ทางเข้าเดียวของ API: POST /api/<คำสั่ง> ข้อมูลเป็น JSON  กติกาทั้งหมดอยู่ใน api/_core.js
const { neon } = require('@neondatabase/serverless'), core = require('./_core.js');
let handle; const NAME = '__Host-cp';
function make() {
  const sql = neon(process.env.DATABASE_URL);
  return core({ q: (t, p) => sql.query(t, p), tx: L => sql.transaction(L.map(([t, p]) => sql.query(t, p))) },
    { google: process.env.GOOGLE_CLIENT_ID || '', certs: async () => (await (await fetch('https://www.googleapis.com/oauth2/v3/certs')).json()).keys,
      line: { id: process.env.LINE_CHANNEL_ID || '', secret: process.env.LINE_CHANNEL_SECRET || '', host: process.env.LINE_HOST || 'cookingparty.vercel.app', fetch },
      turn: { id: process.env.TURN_KEY_ID || '', key: process.env.TURN_KEY_API_TOKEN || '', fetch } });
}
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  // รุ่นที่ขึ้นเว็บอยู่ตอนนี้ หน้าที่เปิดค้างไว้ถามเพื่อรู้ว่าต้องโหลดใหม่ (ไม่แตะฐานข้อมูล เปิดดูตรง ๆ ได้)
  if (req.query.op === 'ver') { res.status(200).json({ ver: process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_GIT_COMMIT_SHA || '', sim: globalThis.CP.SIM }); return; }
  // รับเฉพาะ JSON จากหน้าเว็บเดียวกัน เว็บอื่นจึงสั่งแทนผู้เล่นไม่ได้
  const hop = req.method === 'GET' && req.query.op === 'line'; // LINE ส่งผู้เล่นกลับมาที่นี่
  if (!hop && (req.method !== 'POST' || !/^application\/json/.test(req.headers['content-type'] || '') || (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host))) { res.status(405).json({ error: 'method' }); return; }
  if (!process.env.DATABASE_URL) { res.status(503).json({ error: 'off' }); return; }
  try {
    handle = handle || make(); const token = (new RegExp(NAME + '=([\\w-]{20,80})').exec(req.headers.cookie || '') || [])[1], ip = String(req.headers['x-real-ip'] || '');
    const r = await handle({ op: hop ? 'lineback' : String(req.query.op), body: hop ? { code: req.query.code, state: req.query.state, error: req.query.error } : req.body, token, ip, host: req.headers.host });
    if (r.token !== undefined) res.setHeader('Set-Cookie', `${NAME}=${r.token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${r.token ? 15552000 : 0}`);
    if (hop) res.redirect(303, '/#line-' + (r.status === 200 ? 'ok' : r.body.error)); else res.status(r.status).json(r.body);
  } catch (e) { console.error(req.query.op, e.message); if (hop) { res.redirect(303, '/#line-net'); return; } res.status(500).json({ error: 'server' }); }
};
