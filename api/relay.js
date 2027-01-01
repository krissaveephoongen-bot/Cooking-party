// POST /api/relay  ช่องทางสำรองเมื่อ PeerJS ต่อตรงไม่ได้  เก็บข้อความในตาราง relay ชั่วคราว (ดู api/_relay.js)
const { neon } = require('@neondatabase/serverless'), relay = require('./_relay.js');
let sql, handle;
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST' || !/^application\/json/.test(req.headers['content-type'] || '') || (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)) { res.status(405).json({ error: 'method' }); return; }
  if (!process.env.DATABASE_URL) { res.status(503).json({ error: 'off' }); return; }
  try {
    if (!handle) { sql = neon(process.env.DATABASE_URL); handle = relay({ q: (t, p) => sql.query(t, p) }); }
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}, r = await handle({ op: String(req.query.op), body, ip: String(req.headers['x-real-ip'] || '') });
    res.status(r.status).json(r.body);
  } catch (e) { console.error('relay', e.message); res.status(500).json({ error: 'server' }); }
};
