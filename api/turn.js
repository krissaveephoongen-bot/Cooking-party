// แจก ICE/TURN ให้เครื่องเล่นต่อห้องกันได้แม้อยู่หลัง NAT (4G/5G, Wi-Fi องค์กร)
// ไม่ได้ตั้ง env ไว้ = ส่งลิสต์ว่าง เกมกลับไปใช้ STUN อย่างเดียวเหมือนเดิม
//   Cloudflare Realtime TURN: TURN_KEY_ID, TURN_KEY_API_TOKEN
//   TURN เอง (coturn ฯลฯ):           TURN_URLS ("turn:a.example.com:3478,turns:a.example.com:5349"), TURN_USER, TURN_PASS
const TTL = 12 * 3600; let cf = null; // Cloudflare ออกกุญแจอายุ 24 ชม. ใช้ซ้ำได้จนใกล้หมด
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'private, max-age=600');
  if (req.method !== 'GET' && req.method !== 'POST') { res.status(405).json({ error: 'method' }); return; }
  if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) { res.status(403).json({ error: 'origin' }); return; }
  const E = process.env;
  try {
    const id = E.TURN_KEY_ID || E.CF_TURN_ID, key = E.TURN_KEY_API_TOKEN || E.CF_TURN_TOKEN;
    if (id && key) {
      if (!cf || Date.now() - cf.at > TTL * 1000) {
        const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(id)}/credentials/generate-ice-servers`, {
          method: 'POST', headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' }, body: JSON.stringify({ ttl: 86400 }), signal: AbortSignal.timeout(5000) });
        if (!r.ok) throw new Error('cf ' + r.status);
        cf = { at: Date.now(), iceServers: (await r.json()).iceServers || [] };
      }
      res.status(200).json({ iceServers: cf.iceServers }); return;
    }
    const urls = String(E.TURN_URLS || '').split(',').map(s => s.trim()).filter(Boolean);
    res.status(200).json({ iceServers: urls.length && E.TURN_USER ? [{ urls, username: E.TURN_USER, credential: E.TURN_PASS || '' }] : [] });
  } catch (e) { console.error('turn', e.message); res.status(503).json({ iceServers: [] }); } // พังก็ไม่ทำให้เล่นห้องไม่ได้ แค่ต่อตรงอย่างเดียว
};
