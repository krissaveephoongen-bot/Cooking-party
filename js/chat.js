// คุยกันระหว่างเล่น: อีโมจิด่วนพร้อมสีหน้า และไมค์แบบต่อตรงระหว่างเครื่อง (WebRTC) เสียงไม่ผ่านเซิร์ฟเวอร์ของเกมและไม่มีการบันทึก
globalThis.CP = globalThis.CP || {};
{
  // [อีโมจิ, คำอ่าน, สีหน้าใน CP.FACES] ลำดับตรงกับปุ่ม 1 ถึง 8 ต่อท้ายได้ ห้ามสลับ
  CP.EMOTES = [['👍', 'เยี่ยม', 'Proud'], ['😂', 'ขำ', 'Laugh'], ['😍', 'ชอบเลย', 'Loved'], ['🔥', 'ลุย', 'Determined'], ['😭', 'ฮือ', 'Crying'], ['😡', 'โมโห', 'Furious'], ['😱', 'ตกใจ', 'Shocked'], ['🙏', 'ขอร้อง', 'Pleading']];
  const GAP = 900, SHOW = 2400;
  // ตัวนับอีโมจิของแต่ละคน: เครื่องอื่นส่ง [ครั้งที่, แบบ] ซ้ำ ๆ คืนแบบเมื่อเป็นครั้งใหม่ ไม่งั้นคืน -1
  CP.emoteNew = (rec, e, now) => {
    const n = Array.isArray(e) && Number.isInteger(e[0]) && e[0] >= 0 ? e[0] : 0, k = Array.isArray(e) ? e[1] : -1, was = rec.n; rec.n = n;
    if (was === undefined || n === was || !n || !Number.isInteger(k) || !CP.EMOTES[k] || now - (rec.at ?? -1e9) < GAP * 0.7) return -1; rec.at = now; return k;
  };
  // ใครต้องได้ยินเรา: คนจริงที่นั่งอยู่ ไม่ใช่ตัวเรา และอยู่ทีมเดียวกันถ้าเลือกพูดกับทีม
  CP.voiceTo = (seats, mine, team) => seats.filter((s, i) => i !== mine && s.pid && (!team || (seats[mine] && s.team === seats[mine].team))).map(s => s.pid);
  CP.pid = v => typeof v === 'string' && /^[\w-]{1,64}$/.test(v) ? v : '';

  // c = { $, view, S, toast, ctl, peer(): PeerJS หรือ null, seats(): [{ key, pid, mic, team, name, bot }], mine(): ที่นั่งเรา, show(): แสดงฟองได้ไหม, sent(): บอกเพื่อน }
  CP.Chat = function (c) {
    const { $, view, S, ctl } = c, A = { me: [0, 0], open: false }, heard = new Map(), layer = $('bubs'), B = [0, 1, 2, 3].map(() => { const e = document.createElement('i'); e.className = 'bub'; e.hidden = true; e.innerHTML = '<b></b><svg><use href="#i-mic"/></svg>'; layer.append(e); return { e, b: e.firstChild, until: 0 }; });

    /* ---------- อีโมจิ ---------- */
    function pop(i, k) { const a = view.actors[i], q = B[i], m = CP.EMOTES[k]; if (!a || !q || !m) return; q.until = performance.now() + SHOW; q.b.textContent = m[0]; q.e.classList.remove('pop'); void q.e.offsetWidth; q.e.classList.add('pop'); view.feel({ i }, m[2], 2.6); a.pop = Math.max(a.pop || 0, 0.5); S.play('vo_' + CP.ANIMALS[c.seats()[i].animal].id, { gain: 0.8 }); }
    let last = -1e9; A.send = k => { const i = c.mine(), now = performance.now(); A.menu(false); if (i < 0 || !CP.EMOTES[k] || now - last < GAP || !c.show()) return; last = now; A.me = [A.me[0] + 1, k]; pop(i, k); c.sent(); };
    A.hear = (key, e, i) => { let r = heard.get(key); if (!r) heard.set(key, r = {}); const k = CP.emoteNew(r, e, performance.now()); if (k >= 0 && ctl.emo !== 'off') pop(i, k); };
    $('emo').innerHTML = CP.EMOTES.map(([e, t], i) => `<button data-e="${i}" aria-label="${t}"><b>${e}</b><small>${i + 1}</small></button>`).join('');
    A.menu = yes => { yes = yes && c.show() && c.mine() >= 0; if (A.open === yes) return; A.open = yes; $('emo').hidden = !yes; for (const b of document.querySelectorAll('[data-emo]')) b.setAttribute('aria-expanded', yes); };
    $('emo').onclick = e => { const b = e.target.closest('button'); if (b) { A.send(+b.dataset.e); b.blur(); } };
    addEventListener('pointerdown', e => { if (A.open && !e.target.closest('#emo, [data-emo]')) A.menu(false); }, true);
    for (const b of document.querySelectorAll('[data-emo]')) b.onclick = () => { A.menu(!A.open); b.blur(); };
    for (const b of document.querySelectorAll('[data-mic]')) b.onclick = () => { A.mic(!stream); b.blur(); };
    addEventListener('keydown', e => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || !c.show()) return; const n = /^Digit([1-8])$/.exec(e.code);
      if (n) A.send(n[1] - 1); else if (e.code === 'KeyT') A.menu(!A.open); else if (e.code === 'KeyB' && c.peer()) A.mic(!stream); else if (e.code === 'Escape' && A.open) { A.menu(false); e.stopImmediatePropagation(); }
    }, true);

    /* ---------- ไมค์: คนพูดโทรหาทุกคนที่ต้องได้ยิน คนฟังรับสายโดยไม่ต้องเปิดไมค์ ---------- */
    let stream = null, asking = false, peer = null, ac = null, own = null, stuck = false; const out = new Map(), inn = new Map(), hush = new Set(); A.hush = hush;
    Object.defineProperty(A, 'on', { get: () => !!stream }); Object.defineProperty(A, 'inn', { get: () => inn }); Object.defineProperty(A, 'out', { get: () => out });
    const meter = s => { try { ac = ac || new AudioContext(); if (ac.state === 'suspended') ac.resume(); const n = ac.createMediaStreamSource(s), a = ac.createAnalyser(), d = new Uint8Array(a.fftSize = 512); n.connect(a); return { off: () => n.disconnect(), v: 0, read() { a.getByteTimeDomainData(d); let m = 0; for (const x of d) m += (x - 128) ** 2; const r = Math.sqrt(m / d.length) / 128; return this.v = Math.max(r, this.v * 0.9); } }; } catch (e) { return { off() {}, read: () => 0 }; } };
    const LOUD = { off: 0, s: 0.35, m: 0.7, l: 1 }, tune = () => { for (const [id, q] of inn) if (q.el) { q.el.volume = LOUD[ctl.voice] ?? 1; q.el.muted = hush.has(id) || ctl.voice === 'off' || c.mute(); } }; A.tune = tune;
    const start = el => el.play().then(() => { stuck = false; }).catch(() => { if (!stuck) c.toast('แตะจอหนึ่งครั้งเพื่อฟังเสียงเพื่อน'); stuck = true; }); addEventListener('pointerup', () => { if (stuck) for (const q of inn.values()) if (q.el) start(q.el); });
    const hang = id => { const q = inn.get(id); if (!q) return; inn.delete(id); if (q.m) q.m.off(); if (q.el) { q.el.pause(); q.el.srcObject = null; } q.call.close(); };
    function ring(call) { // มีคนโทรมา รับเฉพาะคนที่นั่งอยู่ในห้องนี้
      const id = call.peer; if (!c.seats().some((s, i) => i !== c.mine() && s.pid === id)) { call.close(); return; } hang(id); const q = { call }; inn.set(id, q); call.answer();
      call.on('stream', s => { if (inn.get(id) !== q || q.el) return; q.el = new Audio(); q.el.srcObject = s; q.m = meter(s); tune(); start(q.el); }); const end = () => { if (inn.get(id) === q) hang(id); }; call.on('close', end); call.on('error', end);
    }
    function sync() { // ให้สายตรงกับคนที่นั่งอยู่ตอนนี้
      const p = c.peer(); if (p !== peer) { peer = p; if (p) p.on('call', ring); else A.stop(); } if (!peer) return; const seats = c.seats(), live = new Set(seats.map(s => s.pid)), to = stream ? CP.voiceTo(seats, c.mine(), ctl.talk === 'team') : [];
      for (const id of [...inn.keys()]) if (!live.has(id)) hang(id);
      for (const [id, q] of [...out]) if (!to.includes(id) || q.dead) { if (q.dead && performance.now() - q.at < 3000 && to.includes(id)) continue; out.delete(id); if (q.call) q.call.close(); }
      for (const id of to) if (!out.has(id)) { const q = { at: performance.now(), call: null }; out.set(id, q); try { q.call = peer.call(id, stream); } catch (e) { /* ลองใหม่รอบหน้า */ } if (!q.call) { q.dead = true; continue; } const end = () => { q.dead = true; q.at = performance.now(); }; q.call.on('close', end); q.call.on('error', end); }
    }
    A.sync = sync; setInterval(sync, 700);
    const drop = () => { if (!stream) return; stream.getTracks().forEach(t => t.stop()); stream = null; if (own) own.off(); own = null; };
    A.mic = async yes => { // ปิด = หยุดใช้ไมค์จริง ไม่ใช่แค่เงียบ
      if (asking || yes === !!stream) return; if (!yes) { drop(); S.play('micoff'); sync(); A.paint(); c.sent(); return; } if (!c.peer()) return;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { c.toast('เบราว์เซอร์นี้ใช้ไมค์ไม่ได้'); return; } asking = true; const p = c.peer();
      try { const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); if (c.peer() !== p) { s.getTracks().forEach(t => t.stop()); return; } stream = s; own = meter(s); s.getTracks()[0].onended = () => { if (stream === s) { drop(); A.paint(); c.sent(); c.toast('ไมค์ถูกปิดไป กดเปิดใหม่ได้'); } }; S.play('micon'); c.toast(ctl.talk === 'team' ? 'เปิดไมค์แล้ว ทีมเดียวกันได้ยิน' : 'เปิดไมค์แล้ว ทุกคนในห้องได้ยิน'); }
      catch (e) { c.toast(e.name === 'NotAllowedError' ? 'ยังไม่ได้อนุญาตไมค์ เปิดได้ที่ตั้งค่าเว็บไซต์ของเบราว์เซอร์' : e.name === 'NotFoundError' ? 'ไม่พบไมค์ในเครื่องนี้' : 'เปิดไมค์ไม่ได้ อาจมีแอปอื่นใช้อยู่'); } finally { asking = false; sync(); A.paint(); c.sent(); }
    };
    A.stop = () => { drop(); for (const id of [...inn.keys()]) hang(id); for (const q of out.values()) if (q.call) q.call.close(); out.clear(); hush.clear(); heard.clear(); A.paint(); };
    A.paint = () => { const can = !!c.peer(); for (const b of document.querySelectorAll('[data-mic]')) { b.hidden = !can; b.classList.toggle('live', !!stream); b.setAttribute('aria-pressed', !!stream); b.setAttribute('aria-label', stream ? 'ปิดไมค์' : 'เปิดไมค์'); b.firstElementChild.firstElementChild.setAttribute('href', stream ? '#i-mic' : '#i-micoff'); } };
    // ปิดเสียงรายคนในหน้าพัก
    const esc = t => String(t).replace(/[&<>"]/g, x => `&#${x.charCodeAt(0)};`);
    A.folks = () => { const L = c.peer() ? c.seats().filter((s, i) => i !== c.mine() && s.pid) : []; $('folks').hidden = !L.length; $('folks').innerHTML = L.map(s => `<button data-p="${esc(s.pid)}" aria-pressed="${hush.has(s.pid)}"><svg><use href="#i-${hush.has(s.pid) ? 'mute' : 'ear'}"/></svg>${esc(s.name)}</button>`).join(''); };
    $('folks').onclick = e => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.p; if (!hush.delete(id)) hush.add(id); tune(); A.folks(); const n = [...$('folks').children].find(x => x.dataset.p === id); if (n) n.focus(); };

    /* ---------- วางฟองเหนือหัวทุกเฟรม ---------- */
    let duck = 0; const P = globalThis.THREE && new THREE.Vector3();
    A.frame = dt => {
      const yes = c.show(), now = performance.now(), seats = yes ? c.seats() : [], mine = c.mine(); if (!yes && A.open) A.menu(false); let any = false;
      B.forEach((q, i) => {
        const s = seats[i], a = s && view.actors[i], m = i === mine ? own : s && inn.get(s.pid) && inn.get(s.pid).m, talk = !!(m && m.read() > 0.035 && !(i !== mine && (hush.has(s.pid) || ctl.voice === 'off'))), up = now < q.until; if (talk && i !== mine) any = true;
        const on = !!a && a.m.visible && (up || talk); if (!on) { if (!q.e.hidden) q.e.hidden = true; return; }
        a.m.getWorldPosition(P); const top = 1.9 * a.m.scale.y, [x, y] = view.project(P.x, P.y + top, P.z); q.e.hidden = x < -99; q.e.classList.toggle('emoji', up); q.e.classList.toggle('talk', talk); q.e.style.transform = `translate(${x.toFixed(1)}px,${Math.max(y, 70).toFixed(1)}px)`;
      });
      if (any && (duck -= dt) <= 0) { duck = 0.3; S.duck(0.6, 0.6); }
    };
    A.paint(); return A;
  };
}
