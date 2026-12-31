// ลานออนไลน์: ห้องสาธารณะที่เปิดอยู่ เข้าร่วมด่วน และหน้าแข่งจัดอันดับ
// ห้องจริงอยู่บนเครื่องหัวห้อง (js/net.js) เซิร์ฟเวอร์เก็บแค่ป้ายประกาศว่าห้องไหนว่าง หัวห้องต่ออายุป้ายทุก 10 วินาที เงียบเกิน 25 วินาทีป้ายหายเอง
CP.Plaza = function (c) { // c = { $, acc(), esc, pic(map), svg, ico, badge, stars3, toast, say, here(), host(): ป้ายของห้องเรา หรือ null, connect(role, code, opt), rankRoom(online), duel(), setDuel(v), trained() }
  const { $ } = c, KEEP = 10000; let rooms = null, shut = false, asked = 0, busy = false, told = '', toldAt = 0, open = true, mine = null, wait = 0, since = 0, left = 0, look = 0, moved = 0;
  const PATIENCE = 30; // รอคนจริงกี่วินาทีก่อนเสนอ AI Player
  try { open = localStorage.getItem('kuanpui-open') !== '0'; } catch (e) { /* เปิดสาธารณะไว้ก่อน */ }
  const live = () => c.acc().on && !shut;
  async function fetchRooms(rank) { // ห้องที่เข้าได้ตอนนี้  เซิร์ฟเวอร์ยังไม่เปิดระบบห้อง = ใช้รหัสอย่างเดียว
    if (!live()) return []; try { return (await c.acc().rooms({ rank: !!rank, sim: CP.SIM })).rooms; } catch (e) { if (e.status === 503) shut = true; else if (!rank) throw e; return []; }
  }

  /* ---------- หน้าออนไลน์ ---------- */
  const row = r => { const M = CP.MAPS[r.map] || CP.MAPS[0]; return `<li><img src="${c.pic(M.id)}" alt=""><p><b>${r.own ? 'ห้องของคุณ (อีกเครื่อง)' : c.esc(r.name)}</b><small>${M.name} · ${r.duel ? 'Solo' : 'Duo'}${r.star ? ' · จัดอันดับ' : ''}</small></p><em>ว่าง ${r.free}</em><button data-room="${r.code}" aria-label="เข้าห้องของ ${c.esc(r.name)}">เข้า</button></li>`; };
  function draw() {
    $('online').classList.toggle('pub', live()); $('plaza').hidden = $('opens').hidden = !live(); if (!live()) { $('mkp').textContent = 'ส่งรหัสชวนเพื่อนมาเล่น'; return; }
    [...$('opens').children].forEach(b => b.setAttribute('aria-pressed', (b.dataset.v === '1') === open)); $('mkp').textContent = open ? 'ใครก็เข้ามาเล่นได้' : 'เข้าได้เฉพาะคนที่มีรหัส';
    const html = !rooms ? '<li class="none">กำลังหาห้อง…</li>' : rooms.length ? rooms.map(row).join('') : '<li class="none">ตอนนี้ยังไม่มีห้องว่าง<br>เปิดรอไว้สักห้องไหม</li>', L = $('rooms'); if (L.dataset.h !== html) { const top = L.scrollTop; L.dataset.h = html; L.innerHTML = html; L.scrollTop = top; }
    $('quick').disabled = busy;
  }
  async function load() { asked = performance.now(); try { rooms = await fetchRooms(false); } catch (e) { rooms = rooms || []; } if (c.here() === 'online') draw(); }
  const lock = async f => { if (busy) return; busy = true; draw(); drawPlay(); try { await f(); } finally { busy = false; if (c.here() === 'online') draw(); if (c.here() === 'league') drawPlay(); } };
  // ลองทีละห้อง ห้องที่เพิ่งปิดหรือต่อไม่ติดก็ข้ามไปห้องถัดไป
  // เข้าไปแล้วไม่ได้ที่นั่งใน 3 วินาที (มีคนตัดหน้า) ก็ออกมาลองห้องอื่น
  async function tryJoin(L, opt) {
    for (const r of L.slice(0, 3)) { if (!await c.connect('guest', r.code, opt)) continue; for (let k = 0; k < 12 && !c.seated() && c.role(); k++) await new Promise(ok => setTimeout(ok, 250)); if (c.seated()) return true; if (c.role()) c.leave('', opt.lad ? 'league' : 'online'); }
    return false;
  }
  const quick = () => lock(async () => {
    c.say('กำลังหาห้อง…'); let L = []; try { L = await fetchRooms(false); } catch (e) { /* เปิดห้องเองแทน */ } if (await tryJoin(L, { pub: true })) return; const lost = L.length;
    if (await c.connect('host', CP.net.newCode(), { pub: true, auto: true })) c.toast(lost ? 'ต่อเข้าห้องที่ว่างไม่ได้ เลยเปิดห้องใหม่ให้' : 'ยังไม่มีห้องว่าง เลยเปิดให้แล้ว รอคนเข้าแป๊บนึงนะ');
  });

  /* ---------- ป้ายห้องของเรา ---------- */
  function tick() { // เรียกทุกวินาที
    const h = c.host(), key = h && h.pub && h.free > 0 ? JSON.stringify(h) : '', now = performance.now();
    if (live() && (key !== told || (key && now - toldAt > KEEP))) { told = key; toldAt = now; c.acc().room(key ? h : { off: true }).catch(e => { if (e.status === 503) shut = true; }); }
    if (c.here() === 'online' && !busy && !document.hidden && now - asked > 6000) load();
    if (!h || !h.free) since = 0; else if (!since || h.key !== left) { since = now; left = h.key; } if (h) paintWait();
    if (h && h.pub && h.auto && !h.key && h.free && !busy && now - look > 4000) { look = now; merge(h); }
    if (h && h.rank && !h.free) { if (wait !== h.key) { wait = h.key; c.toast('เจอคู่แล้ว! อีก 5 วินาทีเริ่ม'); const k = wait; setTimeout(() => { const g = c.host(); if (wait === k && g && !g.free && g.key === k) c.begin(); }, 5000); } } else if (h && h.free) wait = 0;
  }
  // สองคนกดหาคู่พร้อมกันจะเปิดห้องรอกันคนละห้อง ห้องที่ยังไม่มีใครเข้าจึงคอยมองหาห้องอื่นแล้วย้ายไปรวม รหัสน้อยกว่าเป็นฝ่ายอยู่ จะได้ไม่ย้ายสวนกัน
  async function merge(h) {
    let L = []; try { L = await fetchRooms(h.rank); } catch (e) { return; } L = L.filter(r => r.code !== h.code && (!h.rank || r.duel === h.duel) && (r.free < (r.duel ? 1 : 3) || r.code < h.code)).sort((a, b) => a.free - b.free);
    const g = c.host(); if (!L.length || !g || g.key || g.code !== h.code || busy) return;
    await lock(async () => { const at = h.rank ? 'league' : 'online'; told = ''; await c.acc().room({ off: true }).catch(() => {}); c.leave('', at); if (await tryJoin(L, { pub: true, lad: h.rank })) return; if (h.rank) c.rankRoom(); await c.connect('host', CP.net.newCode(), { pub: true, lad: h.rank, auto: true }); });
  }
  // ปุ่มเริ่มกับข้อเสนอเติม AI ของหัวห้อง
  function paintWait() {
    const h = c.host(), f = $('fill'), b = $('gob'); if (!h || !h.free) { f.hidden = true; return; }
    const s = since ? Math.floor((performance.now() - since) / 1000) : 0, real = h.pub || h.rank, ask = real && s >= PATIENCE; b.disabled = real; b.textContent = real ? `รอคน ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'เติม AI แล้วเริ่ม';
    if (f.hidden === ask) { f.hidden = !ask; if (ask) { f.querySelector('b').textContent = `ขาดอีก ${h.free} คน เติม AI Player ไหม`; f.querySelector('span').textContent = 'เล่นได้เลย แต่ตานี้ไม่จัดอันดับ'; } }
  }
  $('fillgo').onclick = () => { $('fill').hidden = true; c.begin(); }; $('fillwait').onclick = () => { since = performance.now(); paintWait(); };
  setInterval(tick, 1000); addEventListener('pagehide', () => { if (told) { told = ''; c.acc().room({ off: true }).catch(() => {}); } });

  /* ---------- หน้าแข่งจัดอันดับ ---------- */
  const days = () => { const d = new Date(Date.now() + 7 * 36e5); return Math.ceil((Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - d) / 864e5); };
  function drawPlay() {
    if (!$('lgplay')) return; const K = CP.STAR, m = mine || { stars: 0, streak: 0 }, plus = m.streak + 1 >= K.streak && m.stars < K.bonus ? 2 : 1;
    $('lgplay').innerHTML = `<h3>ตาหน้า</h3><ul><li class="up"><span>ชนะ</span><b>+${plus} ดาว</b></li><li><span>แพ้</span><b>${m.stars < K.tier ? 'ไม่เสียดาว' : '−1 ดาว'}</b></li></ul><p>เล่น 3 นาที เกมสุ่มครัวให้<br>ต้องมีคนจริงครบถึงจะนับดาว</p><button id="lgfind" class="cta" ${busy ? 'disabled' : ''}>${busy ? 'กำลังหา…' : live() ? 'หาคู่แข่ง' : 'เปิดห้องชวนเพื่อน'}</button>`;
    [...$('lgsize').children].forEach(b => b.setAttribute('aria-pressed', (b.dataset.v === '1') === c.duel()));
  }
  function drawMe(err) {
    const R = CP.rankOf(mine ? mine.stars : 0), left = R.d ? 3 - R.s : 0, n = days();
    $('lgme').innerHTML = `${c.badge(R, 'big')}<h3>${R.name}</h3>${c.stars3(R)}<p>${err || (left ? `อีก ${left} ดาวเลื่อนขั้น` : 'ขั้นสูงสุดแล้ว')}</p>${mine && mine.games ? `<p class="lgwin">ชนะ ${mine.wins} จาก ${mine.games} ตา${mine.streak > 1 ? `<br>ชนะติดกัน ${mine.streak} ตา` : ''}</p>` : ''}<small>${n > 1 ? `ซีซันนี้เหลือ ${n} วัน` : 'วันสุดท้ายของซีซัน'}</small>`;
  }
  async function league() {
    drawMe(); drawPlay(); if (!c.acc().on) return;
    try { mine = (await c.acc().board({ kind: 'rank', week: true })).mine; if (c.here() === 'league') { drawMe(); drawPlay(); } } catch (e) { if (c.here() === 'league') drawMe(c.acc().say(e)); }
  }
  const find = () => lock(async () => {
    const at = mine ? mine.stars : 0, L = (await fetchRooms(true)).filter(r => r.duel === c.duel()).sort((a, b) => a.free - b.free || Math.abs(a.at - at) - Math.abs(b.at - at)); // ห้องที่ใกล้ครบก่อน แล้วค่อยดูดาวใกล้กัน
    if (await tryJoin(L, { pub: true, lad: true })) return; c.rankRoom();
    if (await c.connect('host', CP.net.newCode(), { pub: true, lad: true, auto: true })) c.toast(live() ? 'กำลังหาคู่ให้ รอแป๊บนะ' : 'ส่งรหัสให้เพื่อนมาแข่งกันได้เลย'); else c.toast('เปิดห้องไม่ได้ ลองอีกทีนะ');
  });

  $('online').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'quick') quick(); else if (b.dataset.room) lock(async () => { if (!await c.connect('guest', b.dataset.room, { pub: true })) { c.toast($('onmsg').textContent); load(); } }); else if (b.parentNode.id === 'opens') { open = b.dataset.v === '1'; try { localStorage.setItem('kuanpui-open', open ? '1' : '0'); } catch (_) { /* จำไม่ได้ก็เลือกใหม่ */ } draw(); } });
  $('league').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'lgfind') find(); else if (b.parentNode.id === 'lgsize') { c.setDuel(b.dataset.v === '1'); drawPlay(); } });
  return { wait: paintWait, draw, load, league, tick, get open() { return open && live(); }, get stars() { return mine ? mine.stars : 0; } };
};
