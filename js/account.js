// บัญชีผู้เล่น: คุยกับ /api ขอรอบเล่นจากเซิร์ฟเวอร์ ส่งปุ่มที่กดไปให้ตรวจ ซิงก์เซฟ และดึงอันดับ
// ที่ที่ไม่มีเซิร์ฟเวอร์ (เปิดจากไฟล์ หรือบน claude.ai) A.on เป็น false และเกมเล่นแบบเก็บในเครื่องเหมือนเดิม
globalThis.CP = globalThis.CP || {};
CP.Account = function (c) { // c = { toast, local(): ข้อมูลในเครื่อง { save, extra }, apply(สถานะจากเซิร์ฟเวอร์, เป็นบัญชีเดิมของเครื่องนี้ไหม) }
  const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* จำไม่ได้ก็เล่นต่อได้ */ } } };
  const SAY = { find: 'พิมพ์อย่างน้อย 2 ตัวอักษร', self: 'นี่รหัสของคุณเอง', palcode: 'รหัสเพื่อนมี 8 ตัว ลองดูอีกที', nopal: 'ไม่เจอรหัสนี้ ลองเช็กกับเพื่อน', full: 'เพื่อนเต็ม 100 คนแล้ว', theirs: 'รายชื่อเพื่อนของเขาเต็มแล้ว', pal: 'ยังไม่ได้เป็นเพื่อนกัน', closed: 'ระบบเพื่อนยังไม่เปิด', quota: 'วันนี้ทำภารกิจครบแล้ว พรุ่งนี้มาต่อ', sync: 'ดึงเกมล่าสุดจากอีกเครื่องมาแล้ว', reload: 'มีเวอร์ชันใหม่ กำลังอัปเดต', slow: 'กดถี่ไป รอสักครู่', name: 'ชื่อต้องยาว 2 ถึง 12 ตัว', renamed: 'เปลี่ยนชื่อต้องใช้ใบเปลี่ยนชื่อ', coins: 'เหรียญไม่พอ', owned: 'มีชิ้นนี้ครบแล้ว', price: 'ราคาเปลี่ยนแล้ว ดูอีกที', animal: 'ยังไม่มีตัวละครนี้', tie: 'บัญชี Guest ซื้อของไม่ได้ เข้าสู่ระบบก่อน', closed: 'ยังไม่เปิดให้เติมเหรียญ', terms: 'เลือกปีเกิดและติ๊กยอมรับเงื่อนไขก่อน', parent: 'อายุยังไม่ถึง 20 ปี ต้องให้ผู้ปกครองยินยอมก่อน', other: 'Google นี้ผูกกับผู้เล่นอื่นแล้ว ถ้าจะใช้บัญชีนั้น ออกจากระบบก่อน', line: 'LINE ยืนยันบัญชีไม่สำเร็จ ลองใหม่อีกครั้ง', line2: 'LINE นี้ผูกกับผู้เล่นอื่นแล้ว ถ้าจะใช้บัญชีนั้น ออกจากระบบก่อน', cancel: 'ยกเลิกการผูก LINE แล้ว', login: 'ผูกไม่สำเร็จ เปิดเกมในเบราว์เซอร์เดิมแล้วลองใหม่', google: 'Google ยืนยันบัญชีไม่สำเร็จ ลองใหม่อีกครั้ง', late: 'พักเกมนานเกิน 10 นาที รอบนี้ไม่นับอันดับ', net: 'ต่อเซิร์ฟเวอร์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่' };
  const A = { on: false, me: null, google: '', line: false, site: '', run: null, say: e => SAY[e.message] || 'เซิร์ฟเวอร์ไม่นับรอบนี้' }, site = !globalThis.claude && /^https?:$/.test(location.protocol);
  const none = () => ({ coins: 0, own: {}, consent: {} }); A.wallet = none();
  async function api(op, body = {}, ms = 9000, alive = false) {
    let r, j; try { r = await fetch('/api/' + op, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin', keepalive: alive, signal: AbortSignal.timeout(ms) }); j = await r.json(); } catch (e) { throw new Error('net'); }
    if (!r.ok) { const e = new Error(r.status >= 500 ? 'net' : j.error || 'net'); e.status = r.status; throw e; } return j;
  }
  function take(s) { // รับสถานะล่าสุดจากเซิร์ฟเวอร์
    A.on = true; A.me = s.player; if (s.wallet) A.wallet = s.wallet; else if (!s.player) A.wallet = none(); A.google = s.google || ''; A.line = !!s.line && s.line === location.host; A.site = s.line && !A.line ? s.line : ''; /* LINE รับเฉพาะที่อยู่หลัก ที่อยู่อื่นพาไปที่นั่น */ A.fresh = s.sim === CP.SIM; const skew = s.now - Date.now(); CP.clock = () => Date.now() + skew; CP.zone = 420;
    if (s.player) { const same = [null, s.player.id].includes(LS.get('kuanpui-acc')); LS.set('kuanpui-acc', s.player.id); c.apply(s, same); } if (s.gift && c.gift) c.gift(s.gift); return s;
  }
  A.boot = async () => { if (!site) return; try { take(await api('me', LS.get('kuanpui-acc') ? c.local() : {})); if (!A.me && LS.get('kuanpui-acc')) LS.set('kuanpui-acc', null); resend(); } catch (e) { A.lost = !!LS.get('kuanpui-acc'); } };
  let making = null; A.ensure = () => making = making || (async () => { try { if (!A.on && A.lost) await A.boot(); if (A.on && !A.me) take(await api('me', { create: 1, name: LS.get('kuanpui-nick') || undefined, ...c.local() })); } finally { making = null; } return !!A.me; })();

  /* ---------- รอบเล่น ---------- */
  let run = null; Object.defineProperty(A, 'run', { get: () => run && run.id });
  A.ticket = async (spec, seats) => { // seats = ที่นั่งไหนเป็นบอท
    run = null; await A.ensure(); if (!A.on) { if (A.lost) throw new Error('net'); return null; }
    const t = await api('start', { ...spec, sim: CP.SIM }); run = { id: t.id, spec, logs: seats.map(bot => bot ? null : []), left: seats.map(() => null), n: 0, team: spec.kind === 'team', at: Date.now() }; return t;
  };
  A.put = inp => { if (run) { run.logs.forEach((l, i) => { if (l && run.left[i] === null) CP.logPut(l, inp[i]); }); run.n++; } };
  A.gone = i => { if (run && run.logs[i] && run.left[i] === null) run.left[i] = run.n; }; // ที่นั่งนี้ออกไปแล้ว บอทเล่นแทนต่อจากก้าวนี้
  // ออกตอนนี้นับเป็นแพ้ไหม (ตานับดาวที่เริ่มไปแล้ว)
  A.risk = () => { const at = run ? run.team && run.at : seat && seatAt; return !!at && Date.now() - at > CP.STAR.grace * 1000; };
  A.quit = async () => { const id = run ? run.team && run.id : seat; run = null; seat = null; if (id) try { return (await api('quit', { id }, 9000, true)).star; } catch (e) { /* เซิร์ฟเวอร์รู้เองจากเครื่องอื่น */ } return null; };
  A.here = async () => { const id = seat; seat = null; if (id) try { return (await api('here', { id })).star || await A.star(id); } catch (e) { /* ไม่นับดาว */ } return null; };
  A.drop = () => { run = null; };
  // ส่งบันทึกไปตรวจ เน็ตหลุดจะเก็บไว้ส่งใหม่ตอนเปิดเกมครั้งหน้า
  A.send = async score => { if (!run) return null; const b = { id: run.id, logs: run.logs, left: run.left, score }; run = null; LS.set('kuanpui-send', JSON.stringify(b)); return post(b); };
  async function post(b) {
    for (let k = 0; ; k++) try { const r = await api('submit', b, 25000); LS.set('kuanpui-send', null); take(r.state); return r; } catch (e) { if (e.message !== 'net') { LS.set('kuanpui-send', null); try { take(await api('me')); } catch (_) { /* รอบหน้าค่อยซิงก์ */ } throw e; } if (k > 1) throw e; await new Promise(ok => setTimeout(ok, 1500 * (k + 1))); }
  }
  async function resend() { let b = null; try { b = JSON.parse(LS.get('kuanpui-send')); } catch (e) { /* บันทึกเสีย */ } if (b && b.id && A.me) try { await post(b); c.toast('ส่งผลรอบที่ค้างไว้แล้ว'); } catch (e) { /* ครั้งหน้าลองใหม่ */ } }
  // ผู้เข้าห้อง: บอกเซิร์ฟเวอร์ว่านั่งตรงไหน แล้วยืนยันผลตอนจบ
  let seat = null, seatAt = 0; Object.defineProperty(A, 'seat', { get: () => seat }); A.join = async (id, at) => { seat = null; if (typeof id !== 'string' || at < 0) return; try { if (await A.ensure()) { await api('join', { id, seat: at }); seat = id; seatAt = Date.now(); } } catch (e) { /* เล่นต่อได้ แค่ไม่นับอันดับ */ } };
  A.confirm = async (scores, wait = true) => { const id = seat; seat = null; if (id) try { return (await api('confirm', { id, scores })).star || (wait ? await A.star(id) : null); } catch (e) { /* ไม่นับอันดับ */ } return null; };
  // ดาวของตาที่เพิ่งจบ ออกเมื่อทุกเครื่องยืนยันผลครบ
  A.star = async id => { for (let k = 0; k < 11; k++) { await new Promise(ok => setTimeout(ok, 1500)); const r = await api('match', { id }); if (r.star) return r.star; } return null; };

  /* ---------- เซฟ ---------- */
  let timer = 0; const flush = () => { if (!timer) return; clearTimeout(timer); timer = 0; api('save', c.local(), 9000, true).catch(() => {}); };
  A.saved = () => { if (!A.me) return; clearTimeout(timer); timer = setTimeout(flush, 1500); }; addEventListener('pagehide', flush);
  A.ver = () => (site ? api('ver') : Promise.resolve(null)); A.flush = () => flush();
  A.rooms = b => api('rooms', b); A.room = async b => { if (!b.off) await A.ensure(); if (A.me) return api('room', b, 9000, true); }; // ป้ายห้องสาธารณะ (js/plaza.js)
  A.pals = (op, b, alive) => api(op, b, 9000, !!alive); // เพื่อนกับคำชวน (js/pals.js)
  A.queue = (b, alive) => api('queue', b, 9000, !!alive); // คิวจับคู่ (js/queue.js)
  A.unqueue = b => api('unqueue', b, 9000, true).catch(() => {});
  A.report = b => api('report', b, 15000, true);
  A.qstatus = () => api('qstatus', {}, 9000, true);
  A.board = b => api('board', b); A.card = code => api('card', code ? { code } : {});
  A.name = async name => { await A.ensure(); const r = await api('name', { name }); A.me.name = r.name; A.me.named = r.named; A.wallet = r.wallet; return r.name; };
  A.purse = async () => { if (A.on && A.me) A.wallet = (await api('wallet')).wallet; };
  A.buy = async (id, price) => { await A.ensure(); A.wallet = (await api('buy', { id, price })).wallet; };
  A.consent = async b => { await A.ensure(); A.wallet = (await api('consent', b)).wallet; };
  const leave = async op => { flush(); await api(op); for (const k of ['kuanpui-acc', 'kuanpui-send', 'kuanpui-story', 'kuanpui-stars', 'kuanpui-best', 'kuanpui-wear', 'kuanpui-card']) LS.set(k, null); location.reload(); };
  A.logout = () => leave('logout'); A.remove = () => leave('remove');
  Object.defineProperty(A, 'tied', { get: () => !!A.me && (A.me.google || A.me.line) }); // ผูกบัญชีภายนอกแล้ว
  A.toLine = async () => { if (A.site) { location.href = `https://${A.site}/`; return; } flush(); await A.ensure(); location.href = (await api('line')).url; };
  // ปุ่มของ Google โหลดเฉพาะตอนเปิดหน้าบัญชี
  let lib = null; A.button = async (el, done) => {
    lib = lib || new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = ok; s.onerror = () => { lib = null; no(new Error('net')); }; document.head.append(s); }); await lib;
    google.accounts.id.initialize({ client_id: A.google, callback: async r => { try { await A.ensure(); take(await api('google', { credential: r.credential })); done(); } catch (e) { done(e); } } }); el.textContent = ''; google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', locale: 'th', width: 260 });
  };
  return A;
};
