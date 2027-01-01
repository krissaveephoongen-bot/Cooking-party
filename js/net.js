// ออนไลน์: (1) บีบสถานะเกมเป็นก้อนเล็ก (2) ช่องทางส่ง 2 แบบที่หน้าตาเหมือนกัน
// หลักการ: เครื่องที่สร้างห้อง (โฮสต์) คำนวณเกมคนเดียว ทุกเครื่อง "ประกาศสถานะล่าสุดของตัวเอง" ซ้ำ ๆ
// จึงทนต่อข้อความหาย ปุ่มกดส่งเป็นตัวนับสะสม ไม่ใช่เหตุการณ์
globalThis.CP = globalThis.CP || {};
{
  const LET = Object.fromEntries(Object.entries(CP.CRATES).map(([k, i]) => [i, k]));
  const KEYS = Object.keys(CP.METHODS), EV = ['pick', 'place', 'plate', 'chop', 'chopped', 'add', 'start', 'stir', 'cooked', 'burnt', 'served', 'order', 'expire', 'dash', 'throw', 'catch', 'lift', 'bonk', 'ko', 'splash', 'respawn', 'trash', 'deny', 'poof', 'rush', 'over', 'land', 'snatch', 'shoo', 'sizzle', 'season', 'taste', 'prank', 'gag', 'dodge', 'sneeze', 'ready', 'boom', 'bump'], SEA = Object.keys(CP.SEAS);
  const LIMIT = 3900; // ห้องของ claude.ai รับได้ 4 KiB
  const r = (v, k) => Math.round(v * k), num = (v, a = -1e6, b = 1e6) => { v = Number(v); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : 0; };
  const WARE = Object.keys(CP.WARES); // จานเปล่า = P ภาชนะเปล่าแบบอื่น = P-ลำดับ
  // เครื่องปรุง = S ลำดับ
  const code = it => it.kind === 'sea' ? 'S' + SEA.indexOf(it.sea) : it.kind === 'plate' ? 'P' + (it.dish ? CP.RECIPES.findIndex(r => r.id === it.dish) : WARE.indexOf(it.ware) > 0 ? '-' + WARE.indexOf(it.ware) : '') : LET[it.ing] + (it.burnt ? 2 : it.chopped ? 1 : 0);
  function item(id, c, prog = 0) {
    c = String(c); id = num(id);
    if (c[0] === 'P') { const dish = (CP.RECIPES[c.slice(1) || -1] || { id: null }).id; return { id, kind: 'plate', dish, ware: dish ? CP.wareOf(dish) : WARE[-c.slice(1)] || 'plate' }; }
    if (c[0] === 'S') { const sea = SEA[c.slice(1) || -1]; return sea ? { id, kind: 'sea', sea } : null; }
    const ing = CP.CRATES[c[0]]; if (!ing) return null; const s = +c[1], it = { id, kind: 'ing', ing, chopped: s > 0, burnt: s > 1, chopP: prog }; return it;
  }
  let last = ''; // ตัวเปรียบเทียบของรอบก่อน
  const bytes = o => new TextEncoder().encode(JSON.stringify(o)).length;

  // events: [seq, เหตุการณ์] ล่าสุด, acks: เวลา input ล่าสุดของผู้เล่นแต่ละคน
  function encode(w, events = [], acks = []) {
    const g = {
      t: r(w.t, 1000), f: r(w.left, 10), s: w.score,
      p: w.players.map((p, i) => [r(p.x, 100), r(p.y, 100), r(p.z, 100), r(p.vx, 10), r(p.vz, 10), r(Math.atan2(p.fx, p.fz), 100), (p.ko ? 1 : 0) | (p.chopping ? 2 : 0) | (p.dashT > 0 ? 4 : 0) | (p.stirring ? 8 : 0) | (p.woozy > 0 ? 16 : 0), r(p.stun, 10), r(p.inv, 10), r(Math.max(0, p.gone), 10), p.carry ? p.carry.i : -1, p.hold ? p.hold.id : 0, p.hold ? code(p.hold) : 0, acks[i] || 0]),
      c: w.st.flatMap((s, i) => s.item ? [[i, s.item.id, code(s.item), r(s.item.chopP || 0, 100)]] : []),
      v: w.st.flatMap((s, i) => s.type === 'cook' && s.in.length ? [[i, s.in.map(k => LET[k]).join(''), Math.floor(s.cookP * 100), Math.floor(s.burnP * 100), s.sea ? 1 : 0]] : []),
      l: w.loose.slice(-24).map(l => [l.item.id, code(l.item), r(l.x, 100), r(l.y, 100), r(l.z, 100), l.hot ? 1 : 0]),
      o: w.orders.map(o => [o.id, CP.RECIPES.indexOf(o.r), r(o.t, 10), o.gold ? 1 : 0]),
      e: events.slice(-24).map(([n, e]) => [n, EV.indexOf(e.type), e.x === undefined ? 0 : r(e.x, 10), e.z === undefined ? 0 : r(e.z, 10), e.p ? e.p.i : -1, e.type === 'served' ? (e.pts * 2 + e.team) * 64 + CP.RECIPES.indexOf(e.o.r) : ['cooked', 'start', 'season'].includes(e.type) ? CP.RECIPES.indexOf(e.r) : e.type === 'taste' ? SEA.indexOf(e.sea) : e.type === 'stir' ? KEYS.indexOf(e.m) : e.type === 'chop' ? LET[e.ing] : ['prank', 'gag'].includes(e.type) ? e.k : e.big ? 1 : 0]),
    };
    if (w.prey.length) g.h = w.prey.map(q => [r(q.x, 10), r(q.z, 10), q.done || 0]); // ของที่นกเล็ง
    if (w.prankOk) { // เกจ ท่าที่ได้ ท่าที่โดน เวลาที่เหลือ และของที่ลอยหรือวางอยู่
      g.q = w.players.map(p => [r(p.juice, 20), p.trick, p.gag ? p.gag.k : -1, p.gag ? r(p.gag.t, 10) : 0, p.calm > 0 ? 1 : 0]);
      g.u = w.tossed.map(t => [t.k, t.by.i, t.to.i, r(t.t, 100), r(t.x, 10), r(t.z, 10)]); g.b = w.peels.map(b => [r(b.x, 10), r(b.z, 10), b.by.i]);
    }
    if (w.over) g.k = w.players.map(p => Object.values(p.stat));
    // ส่งเฉพาะตำแหน่งทุกเฟรม ส่วนสถานี ของลอย ใบสั่ง ส่งเฉพาะเมื่อเปลี่ยน (ลดขนาดก้อนลงราวครึ่ง)
    const k = JSON.stringify([g.c, g.v, g.l, g.o]); if (k === last) { g.d = 1; delete g.c; delete g.v; delete g.l; delete g.o; } else last = k;
    return g;
  }
  // ตัดของที่ไม่จำเป็นออกจนก้อนรวมไม่เกินเพดาน
  function fit(o) { while (o.g && bytes(o) > LIMIT) { if (o.g.e.length) o.g.e.shift(); else if (o.g.l.length) o.g.l.shift(); else break; } return o; }

  // เขียนสถานะลง World จำลองฝั่งผู้เล่นที่เข้าห้อง (ตำแหน่งคนเกลี่ยแยกต่างหาก) ข้อมูลมาจากเครื่องอื่น จึงกรองทุกค่า
  let held = null; // ก้อนสถานีล่าสุด ที่ก้อนแบบส่วนต่างอ้างถึง (แยกต่อเครื่อง: ผู้เข้าห้องมีเครื่องเดียว)
  function decode(w, g, seen) { if (!Array.isArray(g.p)) return seen;
    w.t = num(g.t) / 1000; w.left = num(g.f, 0, 3600) / 10; w.score = [num(g.s[0]), num(g.s[1])]; w.rush = w.left <= CP.RUSH; w.events = [];
    w.players.forEach(p => { p.heldBy = null; });
    w.players.forEach((p, i) => {
      const a = g.p[i], fl = num(a[6]); p.ko = !!(fl & 1); p.chopping = !!(fl & 2); p.dashT = fl & 4 ? 0.1 : 0; p.stirring = !!(fl & 8); p.woozy = fl & 16 ? 0.1 : 0; p.stun = num(a[7]) / 10; p.inv = num(a[8]) / 10; p.gone = num(a[9]) / 10;
      const c = w.players[a[10]]; p.carry = c && c !== p ? c : null; if (p.carry) c.heldBy = p; p.hold = a[11] ? item(a[11], a[12]) : null;
    });
    if (g.d && held) { g.c = held.c; g.v = held.v; g.l = held.l; g.o = held.o; } else if (Array.isArray(g.c)) held = { c: g.c, v: g.v || [], l: g.l || [], o: g.o || [] };
    w.st.forEach(s => { s.item = null; if (s.type === 'cook') w.empty(s); }); for (const [i, id, c, pr] of g.c) if (w.st[i]) w.st[i].item = item(id, c, num(pr) / 100);
    for (const [i, c, pr, bu, sea] of g.v || []) { const s = w.st[i]; if (!s || s.type !== 'cook') continue; s.in = [...String(c).slice(0, 3)].map(k => CP.CRATES[k]).filter(Boolean); s.dish = CP.match(s, s.in); s.cookP = num(pr, 0, 100) / 100; s.burnP = num(bu, 0, 100) / 100; s.sea = !!sea; }
    w.loose = g.l.slice(0, 40).flatMap(([id, c, x, y, z, hot]) => { const it = item(id, c); return it ? [{ item: it, x: num(x) / 100, y: num(y) / 100, z: num(z) / 100, hot: !!hot, age: 1 + w.t % 7, vx: 0, vy: 0, vz: 0 }] : []; });
    w.orders = g.o.slice(0, 6).filter(o => CP.RECIPES[o[1]]).map(([id, k, t, gold]) => ({ id: num(id), r: CP.RECIPES[k], t: num(t) / 10, max: 85, gold: !!gold }));
    w.prey = (Array.isArray(g.h) ? g.h : []).slice(0, 2).filter(Array.isArray).map(q => ({ x: num(q[0]) / 10, z: num(q[1]) / 10, done: num(q[2], 0, 2) }));
    if (w.prankOk) {
      const L = v => (Array.isArray(v) ? v : []).filter(Array.isArray).slice(0, 8), P = i => w.players[num(i, 0, 3)] || w.players[0], K = v => Math.round(num(v, 0, CP.PRANKS.length - 1));
      L(g.q).forEach((a, i) => { const p = w.players[i]; if (!p) return; p.juice = num(a[0], 0, 20) / 20; p.trick = a[1] >= 0 ? K(a[1]) : -1; p.gag = a[2] >= 0 ? { k: K(a[2]), t: num(a[3], 0, 100) / 10 } : null; p.calm = a[4] ? 1 : 0; });
      w.tossed = L(g.u).map(a => ({ k: K(a[0]), by: P(a[1]), to: P(a[2]), t: num(a[3], 0, 500) / 100, x: num(a[4]) / 10, z: num(a[5]) / 10 })); w.peels = L(g.b).map(a => ({ x: num(a[0]) / 10, z: num(a[1]) / 10, by: P(a[2]), t: 1 }));
    }
    let top = seen;
    for (const [n, t, x, z, p, v] of g.e) {
      if (!(n > seen) || !EV[t]) continue; top = Math.max(top, n); const e = { type: EV[t], x: num(x) / 10, z: num(z) / 10 }; if (w.players[p]) e.p = w.players[p];
      if (!e.p && ['dash', 'respawn', 'prank', 'gag', 'dodge', 'sneeze', 'ready'].includes(e.type)) continue;
      if (e.type === 'served') { const q = num(v) >> 6; e.team = q & 1; e.pts = q >> 1; e.o = { r: CP.RECIPES[num(v) & 63] || CP.RECIPES[0] }; }
      if (e.type === 'taste') e.sea = SEA[num(v)] || SEA[0]; if (['cooked', 'start', 'season'].includes(e.type)) e.r = CP.RECIPES[num(v)] || CP.RECIPES[0]; if (e.type === 'stir') e.m = KEYS[num(v)] || 'boil'; if (e.type === 'chop') e.ing = CP.CRATES[v] || 'lettuce'; if (e.type === 'splash') e.big = !!v; if (e.type === 'prank' || e.type === 'gag') e.k = Math.round(num(v, 0, CP.PRANKS.length - 1)); w.events.push(e);
    }
    if (g.k) w.players.forEach((p, i) => Object.keys(p.stat).forEach((k, j) => { p.stat[k] = num(g.k[i] && g.k[i][j]); }));
    return top;
  }

  // ผู้เล่นออนไลน์ 1 คนในมุมมองโฮสต์: แปลงตัวนับปุ่มเป็นจังหวะกด
  function remoteInput(rec) {
    const i = rec.data && Array.isArray(rec.data.i) ? rec.data.i : null; if (!i) return {};
    const out = { x: num(i[0], -100, 100) / 100, z: num(i[1], -100, 100) / 100, held: !!i[2], grab: false, act: false, dash: false, prank: false };
    for (const [k, j] of [['grab', 3], ['act', 4], ['dash', 6], ['prank', 7]]) { const n = num(i[j], 0, 1e9); if (rec[k] === undefined || n < rec[k] || n - rec[k] > 3) rec[k] = n; else if (n > rec[k]) { rec[k]++; out[k] = true; } }
    return out;
  }

  /* ---------- ช่องทางส่ง ----------
     open(host, code, cb) → { me, publish(obj), close() }
     cb.peers([{id, data}]) = ผู้อื่นในห้อง, cb.closed(ข้อความ) = หลุดถาวร */
  const wait = (p, ms, msg) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(msg)), ms))]);

  async function viaRoom(host, code, cb) {
    const room = await wait(claude.use('room'), 15000, 'หน้านี้ต่อออนไลน์ไม่ได้ ลองลงชื่อเข้าใช้ Claude แล้วเปิดใหม่');
    if (!room) throw new Error('หน้านี้ต่อออนไลน์ไม่ได้ ต้องลงชื่อเข้าใช้ Claude และได้รับสิทธิ์เข้าหน้านี้');
    const R = await wait(room.join('kp-' + code.toLowerCase()), 12000, 'เชื่อมต่อห้องไม่สำเร็จ ลองอีกครั้ง'); let shut = false, off, found;
    const end = m => { if (!shut) { api.close(); cb.closed(m); } };
    const api = { me: null, publish: o => { if (!shut) R.presence({ k: o }).catch(() => {}); }, close() { if (shut) return; shut = true; if (off) off(); R.leave().catch(() => {}); } };
    const first = new Promise(ok => { found = ok; });
    off = R.onPeers(({ peers }) => {
      const me = peers.find(p => p.sameTab); if (me) api.me = me.peer;
      const list = peers.filter(p => !p.sameTab && p.kind === 'viewer' && p.presence.k && typeof p.presence.k === 'object').map(p => ({ id: p.peer, data: p.presence.k }));
      if (me && (host || list.some(p => p.data.h))) found(); if (!shut) cb.peers(list.filter(p => host ? !p.data.h : p.data.h));
    }, () => end('การเชื่อมต่อถูกตัด'));
    try { await wait(first, 10000, host ? 'สร้างห้องไม่สำเร็จ ลองอีกครั้ง' : 'ไม่พบห้องรหัส ' + code); } catch (e) { api.close(); throw e; }
    return api;
  }

  let lib;
  const loadPeer = () => lib = lib || new Promise((ok, no) => { const s = document.createElement('script'); s.src = CP.url('vendor/peerjs.min.js'); s.onload = ok; s.onerror = () => { lib = null; no(new Error('โหลดระบบออนไลน์ไม่สำเร็จ')); }; document.head.append(s); });
  // เซิร์ฟเวอร์เปลี่ยนผ่าน (STUN) อย่างเดียวพอสำหรับเน็ตบ้าน แต่มือถือ 4G/5G และ Wi-Fi องค์กรมักอยู่หลัง NAT แบบสมมาตร
  // เครื่องสองเครื่องจึงต่อกันตรงไม่ได้ ต้องใช้ TURN ช่วยรับส่ง  ดึงกุญแจ TURN จาก /api/turn (ดู api/turn.js) จำไว้ 30 นาที
  const STUN = { urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] };
  let turn = null;
  const iceServers = () => { if (turn && Date.now() - turn.at < 1800000) return turn.v;
    const v = fetch('/api/turn', { signal: AbortSignal.timeout(3000) }).then(r => r.ok ? r.json() : {}).then(j => (Array.isArray(j.iceServers) ? j.iceServers : []).filter(s => s && s.urls)).catch(() => []);
    turn = { at: Date.now(), v }; return v; };
  async function viaPeer(host, code, cb) {
    await loadPeer(); const id = 'kuanpui-' + code.toLowerCase();
    // ผู้เข้าห้องใช้รหัสเครื่อง (sid) ทำไอดีคงที่ หัวห้องใหม่จึงเรียกกลับมาหาได้ตอนหัวห้องหลุด
    const gsid = (() => { try { return (localStorage.getItem('kuanpui-sid') || Math.random().toString(36)).replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 10); } catch (e) { return Math.random().toString(36).slice(2, 12); } });
    const gid = 'kuanpui-g' + code.toLowerCase() + '-' + gsid;
    // ตั้ง CP.peerOptions เอง (เช่นใช้เซิร์ฟเวอร์ห้องของเรา) ก็ยังได้ TURN ยกเว้นตั้ง config เอง
    const my = CP.peerOptions || {}, config = { iceServers: [STUN, ...(await iceServers())], ...my.config }, opt = { ...my, config }, peer = new Peer(host ? id : gid, opt);
    let shut = false, n = 0, mine = null; const conns = new Map(), end = m => { if (!shut) { api.close(); cb.closed(m); } };
    const api = {
      me: host ? 'host' : null, peer, publish(o) { mine = o; for (const c of conns.values()) if (c.conn.open && c.conn.dataChannel.bufferedAmount < 64000) c.conn.send({ d: o }); },
      kick(id, why) { const c = conns.get(id); if (!c || shut) return; try { c.conn.send({ kick: 1, why: why || '' }); } catch (e) { /* ส่งไม่ได้ก็ตัดตรง */ } setTimeout(() => { try { c.conn.close(); } catch (e) { /* ปิดไปแล้ว */ } c.gone(); }, 300); },
      close() { if (shut) return; shut = true; clearInterval(beat); removeEventListener('pagehide', bye); for (const c of conns.values()) if (c.conn.open) c.conn.send({ bye: 1 }); setTimeout(() => peer.destroy(), 150); },
    };
    // สัญญาณชีพ: เงียบเกิน 8 วินาทีถือว่าหลุด (WebRTC เองกว่าจะรู้อาจนานครึ่งนาที)
    const beat = setInterval(() => { for (const c of [...conns.values()]) { if (c.conn.open) c.conn.send({ b: 1 }); if (Date.now() - c.at > 8000) { c.gone(); c.conn.close(); } } }, 1000);
    const bye = () => { for (const c of conns.values()) if (c.conn.open) c.conn.send({ bye: 1 }); }; addEventListener('pagehide', bye);
    const tell = () => { if (!shut) cb.peers([...conns.values()].filter(c => c.data).map(c => ({ id: c.id, data: c.data }))); };
    const wire = (conn, id) => {
      const c = { conn, id, data: null, at: Date.now() }; conn.on('open', () => { conns.set(id, c); conn.send({ you: id, d: mine }); });
      conn.on('data', m => { c.at = Date.now(); if (!m || typeof m !== 'object') return; if (m.bye) { gone(); return; } if (m.kick) { c.kicked = true; gone(); return; } if (!host && m.you) api.me = String(m.you); if (m.d && typeof m.d === 'object') { c.data = m.d; tell(); } });
      // ผู้เล่นที่ยังเข้าไม่ถึง (ice) ต่อไม่ติด = NAT/ไฟร์วอลล์  บอกสาเหตุจริง ไม่ให้ไปโทษเน็ตทั้งเครื่อง
      const gone = c.gone = () => { if (!conns.has(id)) { if (!host && reject) reject(new Error('เครื่องนี้ต่อกับหัวห้องไม่ได้ เน็ตอาจปิดการต่อตรง (4G/5G, Wi-Fi องค์กร) ลองเปลี่ยนเน็ตหรือเปิด TURN')); return; } conns.delete(id); if (host) tell(); else end(c.kicked ? 'ถูกเชิญออกจากห้อง (ไม่ยืนยันในเวลา)' : 'หัวห้องออกจากห้องแล้ว'); };
      conn.on('close', gone); conn.on('iceStateChanged', s => { if (s === 'failed') gone(); });
    };
    let reject = null;
    try {
      await wait(new Promise((ok, no) => {
        reject = no;
        peer.on('error', e => { const x = new Error({ 'peer-unavailable': 'ไม่พบห้องรหัส ' + code + ' (หัวห้องออกไปแล้ว หรือรหัสไม่ตรง)', 'unavailable-id': host ? 'กำลังรอรับช่วงห้องจากหัวห้องเดิม…' : 'รหัสเครื่องนี้ยังค้างในเซิร์ฟเวอร์ห้อง กำลังลองใหม่…' }[e.type] || (host ? 'สร้างห้องไม่สำเร็จ เซิร์ฟเวอร์ห้องออนไลน์ไม่ตอบ ลองใหม่' : 'เชื่อมต่อเซิร์ฟเวอร์ห้องออนไลน์ไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่')); x.retry = e.type === 'unavailable-id'; no(x); });
        peer.on('disconnected', () => { if (!shut && !peer.destroyed) setTimeout(() => { if (!shut && peer.disconnected && !peer.destroyed) peer.reconnect(); }, 2000); });
        peer.on('open', () => { if (host) return ok(); if (conns.size) return; const c = peer.connect(id, { reliable: true, serialization: 'json' }); wire(c, 'host'); c.on('data', () => ok()); });
        if (host) peer.on('connection', c => { if (conns.size >= 12) c.close(); else wire(c, 'c' + ++n); });
      }), 20000, host ? 'สร้างห้องไม่สำเร็จ เซิร์ฟเวอร์ห้องออนไลน์ช้า ลองอีกครั้ง' : 'เข้าห้องไม่สำเร็จ หัวห้องอาจปิดเกมไปแล้ว เน็ตนี้ปิด WebRTC (4G/5G, Wi-Fi องค์กร) หรือเซิร์ฟเวอร์ห้องช้า ลองใหม่หรือเปลี่ยนเน็ต');
    } catch (e) { api.close(); throw e; }
    return api;
  }

  const reset = () => { held = null; last = ''; }; // เริ่มเกมใหม่ ลืมสถานะที่ส่งแบบส่วนต่างไว้
  // ไอดีห้องอาจยังถูกจองอยู่ชั่วคราว (หัวห้องเดิมเพิ่งหลุด) ลองสร้างใหม่จนกว่าจะได้
  async function peerTries(host, code, cb, n) { for (let k = 0; ; k++) try { return await viaPeer(host, code, cb); } catch (e) { if (!e.retry || k >= n) throw e; await new Promise(ok => setTimeout(ok, 1200 + k * 300)); } }
  // หัวห้อง: PeerJS ทางหลัก + ช่องทางสำรองเปิดค้างไว้ ผู้เข้าห้องที่ต่อตรงไม่ได้ก็เข้ามาได้
  async function hostBoth(code, cb) {
    const H = { pj: [], rl: [] }, tell = () => cb.peers([...H.pj, ...H.rl.filter(p => !H.pj.some(q => q.data && p.data && q.data.s && q.data.s === p.data.s))]);
    let main = null, err = null, rel = null;
    const peersOf = l => { H.pj = l; tell(); };
    if (CP.net.onClaude()) main = await viaRoom(true, code, { peers: peersOf, closed: cb.closed });
    else {
      const pj = peerTries(true, code, { peers: peersOf, closed: m => { if (main) cb.closed(m); } }, CP.net.reclaim ? 22 : 0);
      pj.catch(e => { err = e; }); if (CP.Relay) CP.Relay.open(true, code, { peers: l => { H.rl = l; tell(); }, closed: () => {} }).then(r => { rel = r; }, () => {});
      // เน็ตที่ปิด WebSocket (4G บางค่าย, Wi-Fi องค์กร) ห้องจะยังไม่ออก ถ้ารอ PeerJS 8 วินาทีไม่ได้ ก็เริ่มใช้ทางสำรองไปก่อน
      // ทางหลักล้มเหลว (เน็ตบล็อก WebRTC/WebSocket) ก็ไม่หยุดรอ ให้เปิดห้องผ่านทางสำรองต่อทันที
      main = await Promise.race([pj.catch(() => null), new Promise(ok => setTimeout(() => ok(null), 8000))]);
      if (!main) { await new Promise(ok => setTimeout(ok, 400)); pj.then(m => { if (m && !main) { main = m; H.pj = []; main.publish({ h: 1, m: 'lobby', l: { s: [] } }); } }, () => {}); }
    }
    if (!main && !rel) throw err || new Error('สร้างห้องไม่สำเร็จ'); // PeerJS ล่มแต่เซิร์ฟเวอร์สำรองยังใช้ได้ ก็เปิดห้องผ่านสำรอง
    const api = { get me() { return main ? main.me : null; }, get peer() { return main ? main.peer : null; }, relayOnly: !main, get fallback() { return main ? '' : 'เน็ตนี้ต่อตรงไม่ได้ ใช้ช่องทางสำรอง (ช้ากว่าเล็กน้อย)'; },
      publish(o) { if (main) main.publish(o); if (rel) rel.publish(o); },
      kick(id, why) { if (rel && H.rl.some(p => p.id === id)) rel.kick(id, why); else if (main) main.kick(id, why); },
      close() { if (main) main.close(); if (rel) rel.close(); } };
    return api;
  }
  CP.net = { encode, decode, fit, bytes, num, remoteInput, LIMIT, reset,
    newCode: () => { const a = crypto.getRandomValues(new Uint8Array(5)), s = 'ACDEFGHJKMNPQRTUVWXY3467'; return [...a].map(x => s[x % s.length]).join(''); },
    onClaude: () => !!(globalThis.claude && claude.use), viaPeer: peerTries, viaRelay: (h, c, cb) => CP.Relay.open(h, c, cb),
    // หัวห้อง: เปิดทางหลัก + ทางสำรองพร้อมกัน  ผู้เข้าห้อง: ทางหลักก่อน ถ้าต่อตรงไม่ได้เปลี่ยนไปทางสำรองเอง
    async open(host, code, cb) {
      if (host) return hostBoth(code, cb);
      if (CP.net.onClaude()) return viaRoom(false, code, cb);
      // ทางหลักกับทางสำรองวิ่งพร้อมกัน: ต่อตรงได้ก่อนก็ใช้ทางนั้น ถ้า 9 วินาทียังไม่ได้ (4G/5G หรือเน็ตบล็อก) เข้าห้องผ่านทางสำรองทันที
      let err = null; const pj = peerTries(false, code, cb, 3); pj.catch(e => { err = e; });
      if (!CP.Relay) return pj;
      let rel = null, dead = true, pjWon = false; CP.Relay.open(false, code, { peers: l => { if (!dead) cb.peers(l); }, closed: m => { if (!dead) cb.closed(m); } }).then(r => { rel = r; if (pjWon) r.close(); }, () => {});
      const first = await Promise.race([pj.then(r => ({ r }), e => ({ e })), new Promise(ok => setTimeout(() => ok(null), 9000))]);
      if (first && first.r) { pjWon = true; dead = true; if (rel) rel.close(); return first.r; }
      for (let i = 0; i < 60 && !rel; i++) await new Promise(ok => setTimeout(ok, 50));
      if (rel) { dead = false; pjWon = true; rel.fallback = (first && first.e && first.e.message) || err && err.message || 'เน็ตนี้ต่อตรงไม่ได้ ใช้ช่องทางสำรอง'; pj.then(r => { if (r) try { r.close(); } catch (_) { /* ปิดไปแล้ว */ } }, () => {}); return rel; }
      throw (first && first.e) || err || new Error('เข้าห้องไม่สำเร็จ ลองอีกครั้ง');
    } };
}
