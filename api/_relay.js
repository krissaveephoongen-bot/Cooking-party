// ช่องทางสำรอง: ใช้เซิร์ฟเวอร์เกมเดิมเป็นตู้จดหมายชั่วคราว
// ใช้เมื่อเครื่องสองเครื่องต่อกันตรง (WebRTC) ไม่ได้ เช่น 4G/5G บางค่ายหรือ Wi-Fi องค์กรที่บล็อก UDP/STUN
// ช้ากว่า PeerJS หนึ่งช่วงถาม-ตอบ จึงเป็นทางสำรอง ข้อความเก็บไม่เกินหนึ่งนาทีแล้วลบ
// op: send { room, who, to ('*' ทุกคน | 'h' หัวห้อง), d }   poll { room, who, after, host }
//   → { msgs: [{ id, from, d }], last, peers: [{ id, data }] (เฉพาะหัวห้อง), you }
module.exports = function relay(db) {
  const ROOM = /^[A-Z0-9]{5}$/, WHO = /^(h|[a-z0-9-]{3,40})$/, TTL = 60, KEEP = 24;
  const bytes = o => { try { return new TextEncoder().encode(JSON.stringify(o)).length; } catch (e) { return 1e9; } };
  const one = async (t, p) => (await db.q(t, p))[0];
  const bad = (status, error) => ({ status, body: { error } });
  // จำกัดความถี่ต่อ IP แบบนับในหน่วยความจำ รีเซ็ตทุกนาที (กันสแปม ไม่ต้องแตะฐานข้อมูล)
  // หัวห้องถามทุก 100 ms (600/นาที) ผู้เข้าห้องทุก 200 ms (300/นาที) และอาจมีหลายเครื่องหลัง Wi-Fi เดียวกัน
  // เพดานจึงตั้งเผื่อไว้สูงมาก: ส่ง 12000/นาที ถาม 20000/นาที ต่อ IP ต่อห้อง
  const hits = new Map();
  function allow(ip, n) { const w = Math.floor(Date.now() / 6e4), k = ip + ':' + w, v = (hits.get(k) || 0) + 1; if (hits.size > 5000) hits.clear(); hits.set(k, v); return v <= n; }
  return async function handle({ op, body, ip }) {
    if (op !== 'send' && op !== 'poll') return bad(404, 'op');
    const b = body && typeof body === 'object' ? body : {}, room = typeof b.room === 'string' ? b.room.toUpperCase() : '', who = typeof b.who === 'string' ? b.who : '';
    if (!ROOM.test(room) || !WHO.test(who)) return bad(400, 'bad');
    if (!allow(String(ip) + room + op, op === 'send' ? 12000 : 20000)) return bad(429, 'slow');
    try {
      if (op === 'send') {
        const d = b.d; if (!d || typeof d !== 'object' || Array.isArray(d) || bytes(d) > 9000) return bad(400, 'big');
        const to = typeof b.to === 'string' && /^(\*|h|[a-z0-9-]{3,40})$/.test(b.to) ? b.to : null; if (!to) return bad(400, 'to');
        if (Math.random() < 0.05) await db.q('delete from relay where room = $1 and at < now() - make_interval(secs => $2)', [room, TTL]);
        const r = await one('insert into relay (room, who, to_, d) values ($1, $2, $3, $4) returning id', [room, who, to, JSON.stringify(d)]);
        return { status: 200, body: { id: Number(r.id) } };
      }
      if (op === 'poll') {
        const after = Number.isSafeInteger(b.after) && b.after >= 0 ? b.after : 0, host = b.host === true || who === 'h';
        const q = host // หัวห้อง: รับทุกข้อความจากผู้เล่น (บอกถึง 'h' หรือ '*')
          ? "select id, who, d from relay where room = $1 and id > $2 and who <> 'h' and to_ in ('h', '*') and at > now() - make_interval(secs => $3) order by id limit $4"
          : "select id, who, d from relay where room = $1 and id > $2 and who = 'h' and (to_ = '*' or to_ = $5) and at > now() - make_interval(secs => $3) order by id limit $4";
        const p = host ? [room, after, TTL, KEEP] : [room, after, TTL, KEEP, who], rows = await db.q(q, p), out = { msgs: rows.map(r => ({ id: Number(r.id), from: r.who, d: r.d })), last: after };
        for (const r of rows) out.last = Math.max(out.last, Number(r.id));
        if (host) { // ผู้เล่นที่ยังส่งข้อความไม่เกิน 8 วินาที = ยังอยู่ในห้อง
          const P = await db.q("select distinct on (who) who, d from relay where room = $1 and who <> 'h' and at > now() - interval '8 seconds' order by who, id desc limit 12", [room]);
          out.peers = P.map(r => ({ id: r.who, data: r.d && typeof r.d === 'object' ? r.d : null })).filter(p => p.data); out.you = 'h';
        } else out.you = who;
        return { status: 200, body: out };
      }
      return bad(404, 'op');
    } catch (e) { if (e && e.code === '42P01') return bad(503, 'closed'); throw e; }
  };
};
