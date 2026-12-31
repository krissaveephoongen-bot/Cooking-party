// เพื่อน: เพิ่มด้วยรหัสหรือจากหน้าโปรไฟล์ เห็นว่าใครว่าง และชวนเข้าห้อง  ข้อมูลอยู่บนเซิร์ฟเวอร์ (pals, pal, palyes, unpal, call ใน api/_core.js)
// ถามเซิร์ฟเวอร์เป็นจังหวะเฉพาะตอนเปิดจอและยังเล่นอยู่ ไม่มีเพื่อนก็ไม่ถามซ้ำ
CP.Pals = function (c) { // c = { $, acc(), esc, face(ตัวละคร), svg, S, toast, here(), role(), room(): { code, map, duel }, busy(), calm(), host(): เปิดห้องส่วนตัว, join(code) }
  const { $, esc } = c, REST = { menu: 10000, play: 40000, none: 60000 }, IDLE = 3 * 6e4; let d = null, shut = false, asked = -1e9, act = performance.now(), wait = null, sure = '', called = new Map(), skip = new Set(), shown = null, sig = '', found = null; // found = ผลค้นหา { q, list } หรือ null
  const live = () => c.acc().on && !shut, P = { get live() { return live(); } }, short = k => k ? (k.slice(0, 4) + '-' + k.slice(4, 8)).toUpperCase() : '';
  const send = async (op, b = {}) => { const A = c.acc(); await A.ensure(); try { return await A.pals(op, b); } catch (e) { if (e.status === 503) shut = true; throw e; } };
  P.load = async () => {
    if (!live() || !c.acc().me) return; if (wait) return wait; asked = performance.now();
    wait = (async () => { try { d = await send('pals', { busy: c.busy() }); } catch (e) { if (!shut) return; d = null; } finally { wait = null; } paint(); })(); return wait;
  };
  P.count = () => (live() && d ? d.asks.length : 0);
  const rel = card => !d ? '' : d.code === card.slice(0, 8) ? 'me' : d.list.some(p => p.card === card) ? 'pal' : d.asks.some(p => p.card === card) ? 'ask' : d.sent.some(p => p.card === card) ? 'sent' : '';
  // ปุ่มบนหน้าโปรไฟล์คนอื่น
  P.btn = card => `<button class="palb" data-pal="${card}"${live() ? '' : ' hidden'}></button>`;
  function btns() { for (const b of document.querySelectorAll('.palb')) { const r = rel(b.dataset.pal); b.hidden = !live() || r === 'me'; b.disabled = r === 'sent'; b.textContent = r === 'pal' ? sure === b.dataset.pal ? 'กดอีกครั้งเพื่อลบเพื่อน' : 'เป็นเพื่อนกันแล้ว' : r === 'ask' ? 'รับเป็นเพื่อน' : r === 'sent' ? 'ส่งคำขอแล้ว' : 'เพิ่มเพื่อน'; b.classList.toggle('sun', !r || r === 'ask'); } }

  /* ---------- หน้าเพื่อน ---------- */
  const STATE = ['ไม่อยู่', 'ว่าง', 'กำลังเล่น'], who = (p, sub, tail) => `<li>${c.face(p.pal)}<button class="lnk" data-card="${p.card}" aria-label="ดูโปรไฟล์ ${esc(p.name)}"><b>${esc(p.name)}</b><small>${sub}</small></button>${tail}</li>`;
  const recent = p => performance.now() - (called.get(p.card) ?? -1e9) < 20000;
  function paint() {
    const n = P.count(), b = $('palbtn'); b.hidden = !live() || $('home').classList.contains('fresh'); b.querySelector('.dot').hidden = !n; b.querySelector('.dot').textContent = n || ''; $('roompal').hidden = !live() || !c.role(); $('onpal').hidden = !live(); btns(); call();
    if (c.here() !== 'pals') return; const inRoom = !!c.role(), L = d ? [...d.list].sort((a, b) => (b.on === 1) - (a.on === 1) || b.on - a.on || a.name.localeCompare(b.name, 'th')) : [];
    $('palt').textContent = inRoom ? 'ชวนเพื่อนเข้าห้อง' : 'เพื่อน'; $('mycode').textContent = d ? short(d.code) : '…'; $('palcopy').disabled = !d;
    $('palhits').hidden = !found; if (found) $('palhits').querySelector('b').textContent = found.list.length ? `เจอ ${found.list.length}${found.list.length > 19 ? '+' : ''} คน` : 'ผลค้นหา';
    const hits = () => found.list.length ? found.list.map(p => who(p, { pal: 'เป็นเพื่อนกันแล้ว', sent: 'ส่งคำขอแล้ว รอเขารับ', ask: 'อยากเป็นเพื่อนกับคุณ' }[rel(p.card)] || 'รหัส ' + short(p.card), ['pal', 'sent'].includes(rel(p.card)) ? '' : `<button class="sun" data-add="${p.card}">${rel(p.card) === 'ask' ? 'รับ' : 'เพิ่ม'}</button>`)).join('') : `<li class="none">ไม่เจอ “${esc(found.q)}”<br>ลองพิมพ์สั้นลง หรือใช้รหัส 8 ตัวของเขา</li>`;
    const list = found ? hits() : !live() ? '<li class="none">ระบบเพื่อนยังไม่เปิด</li>' : !d ? `<li class="none">${c.acc().me ? 'กำลังโหลด…' : 'ค้นหาเพื่อนเพื่อเริ่ม'}</li>` : !L.length ? '<li class="none">ยังไม่มีเพื่อนในรายชื่อ<br>ค้นหาด้วยชื่อ หรือส่งลิงก์ของคุณให้เพื่อน</li>' : L.map(p => who(p, `<i class="on${p.on}"></i>${STATE[p.on]}`, p.on === 1 ? `<button class="blue" data-call="${p.card}" ${recent(p) ? 'disabled' : ''}>${recent(p) ? 'ชวนแล้ว' : 'ชวนเล่น'}</button>` : '')).join('');
    const asks = !d || !(d.asks.length + d.sent.length) ? '' : (d.asks.length ? '<h3>ขอเป็นเพื่อน</h3>' : '') + `<ul>${d.asks.map(p => who(p, 'อยากเป็นเพื่อนกับคุณ', `<button class="sun" data-yes="${p.card}">รับ</button><button data-no="${p.card}">ไม่รับ</button>`)).join('')}</ul>` + (d.sent.length ? `<p class="sent">รอตอบ: ${d.sent.map(p => esc(p.name)).join(', ')}</p>` : '');
    if (sig === list + asks) return; sig = list + asks; const top = $('pallist').scrollTop, f = document.activeElement, k = f && f.closest('#pals') ? Object.entries(f.dataset)[0] : null; $('pallist').innerHTML = list; $('palasks').innerHTML = asks; $('palasks').hidden = !asks; $('pallist').scrollTop = top; if (k) { const g = $('pals').querySelector(`[data-${k[0]}="${k[1]}"]`); if (g) g.focus({ preventScroll: true }); }
  }
  P.paint = paint; P.draw = () => { sig = ''; found = null; $('palcode').value = ''; sure = ''; $('palmsg').textContent = ''; paint(); P.load(); };
  const act1 = async (f, msg) => { try { const r = await f(); if (msg) c.toast(typeof msg === 'function' ? msg(r) : msg); return true; } catch (e) { const t = e.message === 'none' ? 'คำขอนี้ไม่อยู่แล้ว' : c.acc().say(e); if (c.here() === 'pals') $('palmsg').textContent = t; else c.toast(t); return false; } finally { d && await wait; await P.load(); } };
  P.add = async code => { const ok = await act1(() => send('pal', { code }), r => r.ok ? 'เป็นเพื่อนกันแล้ว' : 'ส่งคำขอแล้ว รอเขารับ'); if (ok) $('palmsg').textContent = ''; return ok; };
  const find = async q => { // ค้นด้วยชื่อหรือรหัส วางลิงก์ทั้งอันก็ได้
    const m = /pal-([0-9a-f]{8})/i.exec(q), t = m ? m[1] : q.trim(); if (!t) { $('palcode').focus(); return; } $('paladd').disabled = true; $('palmsg').textContent = 'กำลังค้นหา…';
    try { const r = await send('palfind', { q: t }); found = { q: t, list: r.list }; $('palmsg').textContent = ''; if (!d) await P.load(); $('pallist').scrollTop = 0; } catch (e) { $('palmsg').textContent = c.acc().say(e); } $('paladd').disabled = false; sig = ''; paint();
  };
  P.fill = code => { $('palcode').value = short(code); return find(code); };
  $('palclear').onclick = () => { found = null; $('palcode').value = ''; sig = ''; paint(); $('palcode').focus({ preventScroll: true }); };
  $('palform').onsubmit = e => { e.preventDefault(); $('palcode').blur(); find($('palcode').value); };
  $('palcopy').onclick = async () => { if (!d) return; const t = `${location.origin}/#pal-${d.code}`; try { await navigator.clipboard.writeText(t); c.toast('คัดลอกลิงก์เพิ่มเพื่อนแล้ว'); } catch (e) { c.toast('คัดลอกไม่ได้ บอกรหัส ' + short(d.code) + ' ให้เพื่อนแทน'); } };
  // ชวน: ยังไม่มีห้องก็เปิดห้องเฉพาะเพื่อนให้ก่อน
  P.call = async card => {
    if (!c.role() && !await c.host()) return; const r = c.room(); if (!r) return; called.set(card, performance.now()); paint(); if (!await act1(() => send('call', { code: card, room: r.code, map: r.map, duel: r.duel }), 'ชวนแล้ว รอเขากดเข้ามา')) called.delete(card); paint();
  };
  $('ui').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; const { pal, yes, no, call, add } = b.dataset;
    if (pal) { const r = rel(pal); if (r === 'pal') { if (sure !== pal) { sure = pal; btns(); return; } sure = ''; await act1(() => send('unpal', { code: pal }), 'ลบเพื่อนแล้ว'); } else { b.disabled = true; r === 'ask' ? await act1(() => send('palyes', { code: pal, ok: true }), 'เป็นเพื่อนกันแล้ว') : await P.add(pal); b.disabled = false; btns(); } }
    else if (yes || no) { b.disabled = true; await act1(() => send('palyes', { code: yes || no, ok: !!yes }), yes ? 'เป็นเพื่อนกันแล้ว' : ''); b.disabled = false; }
    else if (add) { b.disabled = true; rel(add) === 'ask' ? await act1(() => send('palyes', { code: add, ok: true }), 'เป็นเพื่อนกันแล้ว') : await P.add(add); b.disabled = false; }
    else if (call) P.call(call);
  });

  /* ---------- คำชวนที่เข้ามา ---------- */
  function call() {
    const k = live() && d && c.calm() ? d.calls.find(x => !skip.has(x.id)) : null, el = $('call'); if (!k) { el.hidden = true; shown = null; return; } if (shown === k.id) return;
    shown = k.id; const M = CP.MAPS[k.map] || CP.MAPS[0]; el.querySelector('b').textContent = `${k.name} ชวนไปเล่น`; el.querySelector('span').textContent = `${M.name} ${k.duel ? 'Solo' : 'Duo'}`; el.hidden = false; c.S.play('toast');
  }
  const done = () => { const k = d && d.calls.find(x => x.id === shown); if (k) skip.add(k.id); shown = null; $('call').hidden = true; return k; };
  $('callno').onclick = done; $('callgo').onclick = () => { const k = done(); if (k) c.join(k.code); };

  /* ---------- จังหวะ ---------- */
  for (const n of ['pointerdown', 'keydown', 'touchstart']) addEventListener(n, () => { act = performance.now(); }, { passive: true, capture: true });
  setInterval(() => {
    const now = performance.now(); if (!live() || !c.acc().me || document.hidden) return; call(); if (now - act > IDLE && !c.busy()) return;
    const gap = now - asked, some = d && d.list.length + d.sent.length + d.asks.length; if (gap > (c.here() === 'pals' ? REST.menu : !d || !some ? (c.busy() ? 1e12 : REST.none) : c.busy() ? REST.play : REST.menu)) P.load(); else if (c.here() === 'pals') paint();
  }, 1000);
  addEventListener('pagehide', () => { if (d && d.list.length) c.acc().pals('pals', { off: true }, true).catch(() => {}); });
  return P;
};
