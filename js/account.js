// บัญชีผู้เล่น: คุยกับ /api ขอรอบเล่นจากเซิร์ฟเวอร์ ส่งปุ่มที่กดไปให้ตรวจ ซิงก์เซฟ และดึงอันดับ
// ที่ที่ไม่มีเซิร์ฟเวอร์ (เปิดจากไฟล์ หรือบน claude.ai) A.on เป็น false และเกมเล่นแบบเก็บในเครื่องเหมือนเดิม
globalThis.CP = globalThis.CP || {};
CP.Account = function (c) { // c = { toast, local(): ข้อมูลในเครื่อง { save, extra }, apply(สถานะจากเซิร์ฟเวอร์, เป็นบัญชีเดิมของเครื่องนี้ไหม) }
  const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* จำไม่ได้ก็เล่นต่อได้ */ } } };
  const SAY = { quota: 'วันนี้ทำภารกิจครบแล้ว พรุ่งนี้มาต่อ', sync: 'ดึงเกมล่าสุดจากอีกเครื่องมาแล้ว', reload: 'เกมมีเวอร์ชันใหม่ กำลังอัปเดตให้', slow: 'กดถี่ไปหน่อย รอสักครู่แล้วลองใหม่', name: 'ชื่อต้องยาว 2 ถึง 12 ตัว', other: 'เครื่องนี้ผูกกับ Google อีกบัญชีอยู่ ออกจากระบบก่อน', google: 'Google ยืนยันบัญชีไม่สำเร็จ ลองใหม่อีกครั้ง', late: 'พักเกมนานเกิน 10 นาที รอบนี้ไม่นับอันดับ', net: 'ต่อเซิร์ฟเวอร์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่' };
  const A = { on: false, me: null, google: '', run: null, say: e => SAY[e.message] || 'เซิร์ฟเวอร์ไม่นับรอบนี้' }, site = !globalThis.claude && /^https?:$/.test(location.protocol);
  async function api(op, body = {}, ms = 9000, alive = false) {
    let r, j; try { r = await fetch('/api/' + op, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin', keepalive: alive, signal: AbortSignal.timeout(ms) }); j = await r.json(); } catch (e) { throw new Error('net'); }
    if (!r.ok) { const e = new Error(r.status >= 500 ? 'net' : j.error || 'net'); e.status = r.status; throw e; } return j;
  }
  function take(s) { // รับสถานะล่าสุดจากเซิร์ฟเวอร์
    A.on = true; A.me = s.player; A.google = s.google || ''; A.fresh = s.sim === CP.SIM; const skew = s.now - Date.now(); CP.clock = () => Date.now() + skew; CP.zone = 420;
    if (s.player) { const same = [null, s.player.id].includes(LS.get('kuanpui-acc')); LS.set('kuanpui-acc', s.player.id); c.apply(s, same); } return s;
  }
  A.boot = async () => { if (!site) return; try { take(await api('me', LS.get('kuanpui-acc') ? c.local() : {})); if (!A.me && LS.get('kuanpui-acc')) LS.set('kuanpui-acc', null); resend(); } catch (e) { A.lost = !!LS.get('kuanpui-acc'); } };
  let making = null; A.ensure = () => making = making || (async () => { try { if (!A.on && A.lost) await A.boot(); if (A.on && !A.me) take(await api('me', { create: 1, name: LS.get('kuanpui-nick') || undefined, ...c.local() })); } finally { making = null; } return !!A.me; })();

  /* ---------- รอบเล่น ---------- */
  let run = null; Object.defineProperty(A, 'run', { get: () => run && run.id });
  A.ticket = async (spec, seats) => { // seats = ที่นั่งไหนเป็นบอท
    run = null; await A.ensure(); if (LS.get('kuanpui-send')) await resend(); if (!A.on) { if (A.lost) throw new Error('net'); return null; }
    const t = await api('start', { ...spec, sim: CP.SIM }); run = { id: t.id, team: spec.kind === 'team', n: 0, swaps: [], logs: seats.map(bot => bot ? null : []) }; return t;
  };
  A.put = (inp, w) => { if (!run) return; run.n++; run.logs.forEach((l, i) => { if (l && !(w && w.players[i].bot)) CP.logPut(l, inp[i]); }); };
  // รายงานระหว่างตาที่นับดาว ส่งทันที พลาดแล้วลองอีกครั้งเดียว ช้ากว่านั้นไม่ส่ง
  const tell = async (op, b, alive) => { for (let k = 0; k < 2; k++) try { return await api(op, b, 5000, alive); } catch (e) { if (e.message !== 'net' || alive) return null; await new Promise(ok => setTimeout(ok, 1200)); } return null; };
  const bail = () => { if (run && run.team && run.live) tell('quit', { id: run.id }, true).then(r => { if (r && r.star && r.star.stars < r.star.was) c.toast('ออกกลางเกม เสีย 1 ดาว'); }); run = null; if (seat) tell('quit', { id: seat }, true); seat = null; }; // ออกกลางเกม
  A.drop = () => { if (run) bail(); }; A.away = () => bail(); addEventListener('pagehide', bail);
  A.live = () => { if (run && run.team && !run.live) { run.live = true; tell('begin', { id: run.id }); } };
  A.has = i => !!(run && run.team && run.logs[i]); Object.defineProperty(A, 'risk', { get: () => !!(run && run.team) || !!seat });
  A.swap = (i, bot) => { if (!A.has(i)) return; if (!run.live) { run = null; return; } // ยังนับถอยหลังอยู่ ไม่นับดาวทั้งตา
    run.swaps.push([run.n, i, bot ? 1 : 0]); if (bot) tell('gone', { id: run.id, seat: i }); };
  // หัวห้องหายไปกลางเกม คืนดาวที่ได้จากตานี้ (null = ไม่นับ)
  A.lostHost = async () => { const id = seat; seat = null; if (!id) return null; const r = await tell('lost', { id }); return r ? r.star || await A.star(id).catch(() => null) : null; };
  // ส่งบันทึกไปตรวจ เน็ตหลุดจะเก็บไว้ส่งใหม่ตอนเปิดเกมครั้งหน้า
  A.send = async score => { if (!run) return null; const b = { id: run.id, logs: run.logs, score, swaps: run.team ? run.swaps : undefined }; run = null; LS.set('kuanpui-send', JSON.stringify(b)); return post(b); };
  async function post(b) {
    for (let k = 0; ; k++) try { const r = await api('submit', b, 25000); LS.set('kuanpui-send', null); take(r.state); return r; } catch (e) { if (e.message !== 'net') { LS.set('kuanpui-send', null); try { take(await api('me')); } catch (_) { /* รอบหน้าค่อยซิงก์ */ } throw e; } if (k > 1) throw e; await new Promise(ok => setTimeout(ok, 1500 * (k + 1))); }
  }
  async function resend() { let b = null; try { b = JSON.parse(LS.get('kuanpui-send')); } catch (e) { /* บันทึกเสีย */ } if (b && b.id && A.me) try { await post(b); c.toast('ส่งผลรอบที่ค้างไว้แล้ว'); } catch (e) { /* ครั้งหน้าลองใหม่ */ } }
  // ผู้เข้าห้อง: บอกเซิร์ฟเวอร์ว่านั่งตรงไหน แล้วยืนยันผลตอนจบ
  let seat = null; Object.defineProperty(A, 'seat', { get: () => seat }); A.join = async (id, at) => { if (seat === id) return; seat = null; if (typeof id !== 'string' || at < 0) return; try { if (await A.ensure()) { await api('join', { id, seat: at }); seat = id; } } catch (e) { /* เล่นต่อได้ แค่ไม่นับอันดับ */ } };
  A.confirm = async scores => { const id = seat; seat = null; if (id) for (let k = 0; k < 4; k++) try { return (await api('confirm', { id, scores })).star || await A.star(id); } catch (e) { if (e.message !== 'net') break; await new Promise(ok => setTimeout(ok, 1500 * (k + 1))); } return null; };
  // ดาวของตาที่เพิ่งจบ ออกเมื่อทุกเครื่องยืนยันผลครบ
  A.star = async id => { for (let k = 0; k < 8; k++) { await new Promise(ok => setTimeout(ok, 1500)); const r = await api('match', { id }); if (r.star) return r.star; } return null; };

  /* ---------- เซฟ ---------- */
  let timer = 0; const flush = () => { if (!timer) return; clearTimeout(timer); timer = 0; api('save', c.local(), 9000, true).catch(() => {}); };
  A.saved = () => { if (!A.me) return; clearTimeout(timer); timer = setTimeout(flush, 1500); }; addEventListener('pagehide', flush);
  A.ver = () => (site ? api('ver') : Promise.resolve(null)); A.flush = () => flush();
  A.board = b => api('board', b);
  A.name = async name => { await A.ensure(); const r = await api('name', { name }); A.me.name = r.name; return r.name; };
  const leave = async op => { flush(); await api(op); for (const k of ['kuanpui-acc', 'kuanpui-send', 'kuanpui-story', 'kuanpui-stars', 'kuanpui-best', 'kuanpui-wear']) LS.set(k, null); location.reload(); };
  A.logout = () => leave('logout'); A.remove = () => leave('remove');
  // ปุ่มของ Google โหลดเฉพาะตอนเปิดหน้าบัญชี
  let lib = null; A.button = async (el, done) => {
    lib = lib || new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = ok; s.onerror = () => { lib = null; no(new Error('net')); }; document.head.append(s); }); await lib;
    google.accounts.id.initialize({ client_id: A.google, callback: async r => { try { await A.ensure(); take(await api('google', { credential: r.credential })); done(); } catch (e) { done(e); } } }); el.textContent = ''; google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', locale: 'th', width: 260 });
  };
  return A;
};
