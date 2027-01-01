// ช่องทางสำรองผ่านเซิร์ฟเวอร์ (/api/relay) หน้าตาเหมือนที่ js/net.js viaPeer คืนมา
// open(host, code, cb) → Promise ของ { me, publish(o), close(), kick(id, why), peers, relay: true }
// cb.peers([{ id, data }]) ผู้อื่นในห้อง   cb.closed(ข้อความ) หลุดถาวร
// หัวห้องถามทุก 100 ms ผู้เข้าห้องทุก 200 ms  ส่งสถานะล่าสุดกองเดียว ไม่เกินทุก 90 ms
globalThis.CP = globalThis.CP || {};
{
  const url = '/api/relay?op=', J = o => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o), keepalive: !!o.ka });
  const call = async (op, o, ms = 6000) => { const r = await fetch(url + op, { ...J(o), signal: AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined }); const j = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error({ 503: 'เซิร์ฟเวอร์สำรองยังไม่เปิด', 429: 'ช่องทางสำรองไม่ว่าง ลองอีกครั้ง' }[r.status] || 'ช่องทางสำรองไม่ตอบ'); e.code = r.status; throw e; } return j; };
  const myWho = () => { let s = ''; try { s = localStorage.getItem('kuanpui-sid') || ''; } catch (e) { /* ไม่มีที่เก็บ */ } return 'g-' + (s.replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 24) || Math.random().toString(36).slice(2, 12)); };

  async function open(host, code, cb) {
    const room = String(code).toUpperCase(), who = host ? 'h' : myWho();
    let after = 0, shut = false, fails = 0, pollT = 0, sendT = 0, pending = null, sent = '', lastSend = 0, known = new Map(), lastKey = '';
    const api = { me: host ? 'host' : who, relay: true, peer: null,
      publish(o) { if (!shut) pending = o; },
      kick(id, why) { if (!shut && id) api._to(id, { kick: 1, why: why || '' }).catch(() => {}); },
      _to(to, d) { return call('send', { room, who, to, d, ka: true }).catch(() => {}); },
      close() { if (shut) return; shut = true; clearTimeout(pollT); clearTimeout(sendT); if (host) { for (const id of known.keys()) api._to(id, { bye: 1 }); } else api._to('h', { bye: 1 }); } };
    const end = m => { if (shut) return; api.close(); cb.closed(m); };
    // ถามใหม่เร็วขึ้นเมื่อเพิ่งได้ข้อความ  ช้าลงเมื่อเน็ตไม่ดี แต่ไม่หยุดลองเกิน 8 วินาที
    const loop = async delay => {
      if (shut) return; const t0 = Date.now();
      try {
        const r = await call('poll', { room, who, after, host }); fails = 0;
        if (r.last > after) after = r.last; if (r.msgs && r.msgs.length && hear) { hear(); hear = null; }
        let got = 0;
        for (const m of r.msgs || []) {
          got++; const d = m.d; if (!d || typeof d !== 'object') continue;
          if (d.bye) { if (host) known.delete(m.from); else end('หัวห้องออกจากห้องแล้ว'); if (shut) return; continue; }
          if (d.kick) { end(d.why || 'ถูกเชิญออกจากห้อง'); return; }
          if (host) { const k = known.get(m.from) || { id: m.from, data: null }; k.data = d; known.set(m.from, k); }
          else cb.peers([{ id: 'host', data: d }]);
        }
        if (host) { const ids = new Set((r.peers || []).map(p => p.id)); for (const p of r.peers || []) { const k = known.get(p.id) || { id: p.id }; if (p.data) k.data = p.data; known.set(p.id, k); } for (const id of [...known.keys()]) if (!ids.has(id) && Date.now() - (known.get(id).seen || 0) > 9000) known.delete(id); for (const k of known.values()) k.seen = Date.now(); const key = JSON.stringify([...known.values()].map(k => [k.id, k.data])); if (key !== lastKey) { lastKey = key; cb.peers([...known.values()].filter(k => k.data)); } }
        const want = host ? 100 : 200, next = got ? want : Math.min(2000, want * 2 + (fails ? 0 : 0));
        pollT = setTimeout(loop, Math.max(40, next - (Date.now() - t0)));
      } catch (e) {
        if (e.code === 503 || e.code === 405) { end(e.message); return; }
        if (++fails > 25) { end('ช่องทางสำรองขาดหาย'); return; } pollT = setTimeout(loop, Math.min(5000, 300 * fails));
      }
    };
    const flush = async () => { if (shut) return; clearTimeout(sendT); const o = pending; if (o) { const k = JSON.stringify(o); if (k !== sent || Date.now() - lastSend > 1500) { sent = k; lastSend = Date.now(); try { if (host) await call('send', { room, who, to: '*', d: o }); else await call('send', { room, who, to: 'h', d: o }); } catch (e) { /* ถามรอบหน้าจะลองอีก */ } } pending = null; } sendT = setTimeout(flush, host ? 90 : 120); };
    addEventListener('pagehide', () => { if (!shut && !host) api._to('h', { bye: 1 }); });
    let hear = null, no1 = null; // ผู้เข้าห้อง: ได้ข้อความแรกจากหัวห้องแล้ว = เข้าห้องสำเร็จ
    const ready = host ? Promise.resolve() : new Promise((ok, no) => { hear = ok; no1 = no; });
    loop(host ? 400 : 120); flush();
    if (!host) { // รอหัวห้องตอบครั้งแรก ถ้าเงียบนานแปลว่าไม่มีห้องนี้
      api._to('h', { hi: 1, nm: 'เพื่อน' }); // 打招呼 ให้หัวห้องรู้ว่าเรามาถามแล้ว จะได้ส่งสถานะมา
      const t = setTimeout(() => no1(new Error('ไม่พบห้องรหัส ' + code)), 12000);
      try { await ready; clearTimeout(t); } catch (e) { end(e.message); throw e; }
      if (shut) throw new Error('เข้าห้องไม่สำเร็จ');
    }
    return api;
  }
  CP.Relay = { open };
}
