// หน้าจอ เมนู ลูปเกม
{
  const $ = id => document.getElementById(id), S = CP.audio, I = CP.input, DT = 1 / 120;
  const touchy = matchMedia('(pointer: coarse)').matches;
  const cfg = { slots: [{ animal: 0, ctrl: 'p1' }, { animal: 2, ctrl: 'bot' }, { animal: 5, ctrl: 'bot' }, { animal: 3, ctrl: 'bot' }], map: 0, level: 0, time: 180, mute: false, mode: 'solo', bmap: 0, menu: CP.MAPS[0].menu.map(r => CP.RECIPES.indexOf(r)) }; // map = ครัวของโหมดเล่นคนเดียว, bmap + menu = ด่านแบทเทิลที่หัวห้องตั้ง
  try { const s = JSON.parse(localStorage.getItem('kuanpui') || '{}'); if (s.slots && s.slots.length === 4 && s.slots.every(a => CP.ANIMALS[a.animal]) && CP.MAPS[s.map] && CP.LEVELS[s.level]) Object.assign(cfg, s); } catch (e) { /* ใช้ค่าเริ่มต้น */ }
  try { if (!['story', 'solo', 'battle'].includes(cfg.mode) || (cfg.mode === 'solo' && !localStorage.getItem('kuanpui-story'))) cfg.mode = 'story'; } catch (e) { cfg.mode = 'story'; } if (!CP.MAPS[cfg.bmap]) cfg.bmap = 0; const ids = menu => menu.map(r => CP.RECIPES.indexOf(r)); cfg.menu = ids(CP.cleanMenu(cfg.menu));
  let stars = {}; try { stars = JSON.parse(localStorage.getItem('kuanpui-stars') || '{}') || {}; } catch (e) { /* ยังไม่มีดาว */ }
  let soloCtrl = 'p1'; const solo = () => cfg.mode !== 'battle', tale = () => cfg.mode === 'story', // เนื้อเรื่องกับเล่นอิสระเป็นการเล่นคนเดียวทั้งคู่
     seated = () => solo() ? [{ animal: cfg.slots[0].animal, ctrl: soloCtrl }] : cfg.slots; // คนที่ลงเล่นตามโหมด
  let ui = null, quest = null; const openMap = i => ui.story.open(i) || stars[CP.MAPS[i].id] > 0; // ui = หน้าร้านในเนื้อเรื่อง, quest = ภารกิจที่กำลังทำ (CP.MISSIONS)
  let built = null; const stage = () => { if (tale()) return CP.MAPS[quest ? quest.c : ui.story.chapter]; if (solo()) return CP.MAPS[cfg.map]; const k = cfg.bmap + ':' + cfg.menu; if (!built || built.k !== k) { built = CP.buildStage(cfg.bmap, CP.cleanMenu(cfg.menu)); built.k = k; } return built; };
  cfg.slots.forEach(s => { if (/^(pad|net)/.test(s.ctrl) || (touchy && s.ctrl === 'p2')) s.ctrl = 'bot'; }); if (!cfg.slots.some(s => s.ctrl !== 'bot')) cfg.slots[0].ctrl = 'p1';
  // การควบคุม: เก็บแยกจาก cfg เพราะเป็นของเครื่องนี้ ไม่เกี่ยวกับห้อง
  const ctl = { by: 'auto', stick: 'float', size: 'm', side: 'r' }; try { const s = JSON.parse(localStorage.getItem('kuanpui-ctl') || '{}'); for (const k in ctl) if (typeof s[k] === 'string') ctl[k] = s[k]; } catch (e) { /* ใช้ค่าเริ่มต้น */ }
  const onPad = () => ctl.by === 'touch' || (ctl.by !== 'keys' && touchy); // ใช้วงล้อกับปุ่มบนจอไหม
  const save = () => { if (on.role === 'guest') return; try { localStorage.setItem('kuanpui', JSON.stringify({ ...cfg, slots: cfg.slots.map(s => ({ animal: s.animal, ctrl: s.ctrl === 'net' ? 'bot' : s.ctrl })) })); } catch (e) { /* เก็บไม่ได้ก็เล่นต่อได้ */ } };

  const N = CP.net, esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const on = { role: null, link: null, code: '', peers: new Map(), gid: 0, seq: 0, ev: [], sent: 0, mine: -1 }; // สถานะออนไลน์
  const view = new CP.View($('gl'), $('ov')); let mode = 'lobby', w = null, count = 0, acc = 0, last = 0, cheer = null, overT = 0, slow = 1;
  const teamOf = i => i >> 1, ctrlName = c => ({ p1: 'ผู้เล่น 1', p2: 'ผู้เล่น 2', bot: 'บอท' }[c] || 'จอย ' + c.slice(3));
  const icon = (k, alt) => `<img src="${view.icon(k)}" alt="${alt}" draggable="false">`, need = i => `ing:${i}:${CP.INGS[i].chop ? 'chop' : 'raw'}`;
  const how = i => CP.INGS[i].chop ? 'สับ' : 'หยิบ', chip = m => `<b class="chip" style="background:${CP.METHODS[m].color}">${CP.METHODS[m].name}</b>`;
  const PAGES = [...new Set(CP.MAPS.flatMap(m => m.menu))]; // สมุดเมนูเรียงทีละฉาก
  const show = id => { for (const s of ['lobby', 'hud', 'pause', 'result', 'help', 'online', 'book', 'setup', 'opts', 'wear', 'resto']) $(s).hidden = !(s === id || (s === 'hud' && (id === 'pause' || (id === 'opts' && w))) || (s === 'lobby' && !w && ['help', 'online', 'book', 'setup', 'opts'].includes(id))); $('lobby').inert = id !== 'lobby'; };

  /* ---------- ล็อบบี้ ---------- */
  const bar = (v, max) => `<i style="width:${Math.round((v - 0.6) / (max - 0.6) * 100)}%"></i>`;
  const guest = () => on.role === 'guest';
  const rate = (r, word) => `<span class="rate" aria-label="ความยาก ${CP.STARS[r.star]}">${'★'.repeat(r.star)}${word ? ' ' + CP.STARS[r.star] : ''}</span>`;
  const coins = n => [1, 2, 3].map(i => `<i class="coin${i <= n ? ' got' : ''}"></i>`).join('');
  const stepper = (cur, html, key) => { const n = CP.MAPS.length, off = guest() ? 'disabled' : ''; return `<button ${off} data-${key}="${(cur + n - 1) % n}" aria-label="ฉากก่อนหน้า">‹</button><b aria-live="polite">${html}</b><button ${off} data-${key}="${(cur + 1) % n}" aria-label="ฉากถัดไป">›</button>`; };
  const seg = (id, list, cur, key) => { $(id).innerHTML = list.map(([v, n]) => `<button data-${key}="${v}" aria-pressed="${v === cur}">${n}</button>`).join(''); };
  const actors = () => { const L = seated(); view.setActors([0, 1, 2, 3].map(i => L[i] && { animal: L[i].animal, team: teamOf(i), wear: wearOf(i) })); };
  /* ---------- ตู้เสื้อผ้า: แต่ละตัวมีชุดของตัวเอง เก็บในเครื่องนี้ ---------- */
  let closet = {}; try { closet = JSON.parse(localStorage.getItem('kuanpui-wear') || '{}') || {}; } catch (e) { /* ยังไม่เคยแต่ง */ }
  const medals = () => CP.MAPS.reduce((n, m) => n + (+stars[m.id] || 0), 0), mineWear = a => CP.wearCode(CP.wearParse(closet[CP.ANIMALS[a].id]));
  const wearOf = i => { const s = cfg.slots[i]; return !solo() && (s.ctrl === 'net' || (guest() && i !== on.mine)) ? s.wear || CP.PLAIN : mineWear(s.animal); };
  const canWear = i => solo() ? i === 0 : guest() ? i === on.mine : cfg.slots[i].ctrl !== 'net';
  function drawLobby() {
    $('cards').classList.toggle('one', solo()); $('cards').innerHTML = seated().map((s, i) => { const a = CP.ANIMALS[s.animal];
      const lock = s.ctrl === 'net' || (guest() && i !== on.mine) ? 'disabled' : '', who = solo() ? ctrlName(s.ctrl) : guest() ? (i === on.mine ? s.name || 'ฉัน' : s.ctrl === 'bot' ? 'นั่งตรงนี้' : s.name) : s.ctrl === 'net' ? s.name : ctrlName(s.ctrl);
      return `<div class="card t${teamOf(i)}"><div class="pick"><button ${lock} data-a="${i},-1" aria-label="ตัวก่อนหน้า">‹</button><b>${a.name}</b><button ${lock} data-a="${i},1" aria-label="ตัวถัดไป">›</button></div>
      <small>${a.kind}</small><dl><dt>วิ่ง</dt><dd>${bar(a.speed, 1.15)}</dd><dt>แรง</dt><dd>${bar(a.power, 1.35)}</dd><dt>มีด</dt><dd>${bar(a.chef, 1.3)}</dd></dl>
      <button class="who ${s.ctrl === 'bot' ? '' : 'human'}" data-c="${i}" ${solo() && !I.pads ? 'disabled' : guest() ? (s.ctrl === 'bot' ? '' : 'disabled') : lock}>${esc(who)}</button>${canWear(i) ? `<button class="wearbtn" data-f="${i}" aria-label="แต่งตัว ${a.name}"><svg aria-hidden="true"><use href="#i-wear"/></svg><span>แต่งตัว</span></button>` : ''}</div>`; }).join('');
    const M = stage(), n = CP.MAPS.length, off = guest() ? 'disabled' : '', st = stars[M.id] || 0;
    $('modes').innerHTML = [['story', 'เนื้อเรื่อง'], ['solo', 'เล่นอิสระ'], ['battle', 'แบทเทิล']].map(([v, t]) => `<button data-mode="${v}" ${on.role ? 'disabled' : ''} aria-pressed="${v === cfg.mode}">${t}</button>`).join('');
    const Y = ui.story, shut = cfg.mode === 'solo' && !openMap(cfg.map); $('maps').innerHTML = tale() ? `<b class="tale">${Y.rank}<small>ภารกิจ ${Y.n}/${Y.total} · ${Y.next ? `วันนี้เหลือ ${Y.left}` : 'จบแล้ว'}</small></b>` : solo() ? stepper(cfg.map, `${M.name}<small>${shut ? '<svg class="lk" aria-hidden="true"><use href="#i-lock"/></svg> ยังไม่ปลดล็อก' : `${M.kitchen} <span class="coins" aria-label="ได้ ${st} จาก 3 เหรียญ">${coins(st)}</span>`}</small>`, 'm') : `<button data-setup="1" ${off}>ตั้งด่านและเมนู</button><button data-roll="1" ${off}>สุ่มเมนู</button>`;
    $('mapnote').textContent = tale() ? `บทที่ ${Y.chapter + 1} ${CP.CHAPTERS[Y.chapter].title}: ทำภารกิจที่${M.name} เก็บสูตรกับดาวไปซ่อมร้าน` : shut ? `จบภารกิจที่${CP.MAPS[cfg.map - 1].name}ในโหมดเนื้อเรื่องก่อน ครัวนี้จะเปิดให้เล่น` : solo() ? `ทำให้ได้ ${M.goals.join(' / ')} คะแนนใน 3 นาที${haz(M)}` : `${M.name}: ${guest() ? 'หัวห้องเป็นคนเลือกเมนู' : M.note}${M.wave ? '' : haz(M)}`; $('mapmenu').innerHTML = M.menu.map(r => `<button data-r="${r.id}" title="${r.name}" class="${tale() && Y.has(Y.chapter, r) ? 'got' : ''}">${icon('plate:' + r.id, r.name)}${rate(r)}</button>`).join('');
    view.setMap(M); actors(); save(); if (mode === 'wear') { if (canWear(wi)) drawWear(); else closeHelp(); }
    $('title').hidden = !!on.role; $('roombar').hidden = !on.role; $('onbtn').hidden = !!on.role; $('go').disabled = guest() || shut; $('go').textContent = guest() ? 'รอโฮสต์เริ่ม' : tale() ? 'ไปที่ร้าน' : shut ? 'ยังล็อกอยู่' : solo() ? 'เข้าครัว!' : 'เริ่มแข่ง!';
    if (on.role) { $('rcode').textContent = on.code; $('rcount').textContent = guest() ? (on.mine < 0 ? 'ที่นั่งเต็ม กำลังดู' : 'อยู่ในห้องแล้ว') : on.peers.size ? `เพื่อนเข้ามา ${on.peers.size} เครื่อง` : 'รอเพื่อนเข้าห้อง'; }
  }
  $('lobby').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; S.start(); S.play('ui'); const d = b.dataset; if (d.f) { openWear(+d.f); return; }
    if (guest() && (d.a || d.c)) { if (d.a) on.d += +d.a.split(',')[1]; else on.w = [on.w[0] + 1, +d.c]; pubGuest(); return; }
    if (d.a) { const [i, k] = d.a.split(',').map(Number); cycle(i, k); drawLobby(); view.hop(i); document.querySelector(`[data-a="${d.a}"]`).focus(); }
    else if (d.c && solo()) { const all = ['p1', ...Array.from({ length: I.pads || 0 }, (_, k) => 'pad' + (k + 1))]; soloCtrl = all[(all.indexOf(soloCtrl) + 1) % all.length]; drawLobby(); }
    else if (d.mode) { cfg.mode = d.mode; drawLobby(); document.querySelector(`[data-mode="${d.mode}"]`).focus(); }
    else if (d.setup) openSetup(false); else if (d.roll) { cfg.menu = ids(CP.rollMenu()); drawLobby(); document.querySelector('[data-roll]').focus(); }
    else if (d.c) { const i = +d.c, all = ['p1', ...(touchy ? [] : ['p2']), ...Array.from({ length: I.pads || 0 }, (_, k) => 'pad' + (k + 1)), 'bot']; const free = all.filter(c => c === 'bot' || c === cfg.slots[i].ctrl || !cfg.slots.some(s => s.ctrl === c)); cfg.slots[i].ctrl = free[(free.indexOf(cfg.slots[i].ctrl) + 1) % free.length]; drawLobby(); document.querySelector(`[data-c="${i}"]`).focus(); }
    else if (d.r) openBook(PAGES.findIndex(r => r.id === d.r)); else if (d.m) { const i = [...$('maps').children].indexOf(b); cfg.map = +d.m; drawLobby(); $('maps').children[i].focus({ preventScroll: true }); }
  });
  function cycle(i, k) { const n = CP.ANIMALS.length; let a = cfg.slots[i].animal; do a = (a + k + n) % n; while (cfg.slots.some((s, j) => j !== i && s.animal === a)); cfg.slots[i].animal = a; }
  S.mute(cfg.mute);
  /* ---------- ห้องแต่งตัว: ช่องสวมใส่รอบตัวละคร + ตู้เสื้อผ้า ---------- */
  let wi = 0, wc = 0; // ตัวที่กำลังแต่ง, ช่องที่เลือกอยู่
  const wIcon = (c, i, t, a) => { const it = CP.WEAR[c].items[i]; return it.id === 'none' ? '<i class="nil"></i>' : `<img src="${view.icon(it.id === 'own' ? `wear:0:0:${a}` : `wear:${c}:${i}:${t}`)}" alt="" draggable="false">`; };
  function drawWear(msg) {
    const A = cfg.slots[wi].animal, v = CP.wearParse(mineWear(A)), M = medals(), all = CP.WEAR[wc].items, t = v[4 + wc], has = c => c.items.filter(it => CP.wearOpen(it, M)).length, cur = all[v[wc]];
    $('wname').innerHTML = `${CP.ANIMALS[A].name}<small>${CP.ANIMALS[A].kind}</small>`;
    CP.WEAR.forEach((c, k) => { const it = c.items[v[k]], b = $('wslot' + k); b.className = `wslot r${CP.wearRank(it)}${it.id === 'none' ? ' bare' : ''}`; b.setAttribute('aria-pressed', k === wc); b.innerHTML = `<small>${c.name}</small>${wIcon(k, v[k], v[4 + k], A)}<span>${it.id === 'none' ? 'ว่าง' : it.name}</span>`; });
    $('wtitle').innerHTML = `ตู้เสื้อผ้า <b>${CP.WEAR[wc].name}</b><small>มี ${has(CP.WEAR[wc])}/${all.length} ชิ้น</small>`;
    $('wgrid').innerHTML = all.map((it, i) => { const open = CP.wearOpen(it, M); return `<button data-w="${i}" class="r${CP.wearRank(it)}${open ? '' : ' lock'}" aria-pressed="${i === v[wc]}" aria-label="${it.name}${open ? '' : ` ต้องมี ${it.need} เหรียญ`}">${wIcon(wc, i, 0, A)}<span>${it.name}</span>${open ? (i === v[wc] ? '<em>ใส่อยู่</em>' : '') : `<em class="need"><i class="coin got"></i>${it.need}</em>`}</button>`; }).join('');
    $('wdye').innerHTML = CP.TINTS.map(([c, n], i) => `<button data-t="${i}" aria-label="${n}" title="${n}" aria-pressed="${i === t}" ${cur.fixed ? 'disabled' : ''} style="--dye:${c || cur.c || '#d9c9b0'}">${i ? '' : 'เดิม'}</button>`).join('');
    $('wmsg').textContent = msg || (cur.fixed ? `${cur.id === 'none' ? 'ช่องนี้ว่างอยู่' : 'หมวกประจำตัว'} แตะของในตู้เพื่อใส่` : `${cur.name} (${CP.RANKS[CP.wearRank(cur)]}) แตะซ้ำเพื่อถอด`);
  }
  function setWear(v, msg) { closet[CP.ANIMALS[cfg.slots[wi].animal].id] = CP.wearCode(v); try { localStorage.setItem('kuanpui-wear', JSON.stringify(closet)); } catch (e) { /* ไม่จำก็ใส่ได้ */ } actors(); drawWear(msg); if (guest()) pubGuest(); }
  function face(c) { const a = view.actors[wi]; if (a) { a.spin = 0; a.turn = c === 3 ? 2.6 : 0; } } // ช่องหลัง: หันหลังให้ดู
  function openWear(i) { if (!canWear(i)) return; wi = i; wc = 0; mode = 'wear'; show('wear'); drawWear(); face(0); $('wgrid').scrollTop = 0; $('wslot0').focus({ preventScroll: true }); }
  $('wear').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || mode !== 'wear') return; S.play('ui'); const d = b.dataset, A = cfg.slots[wi].animal, v = CP.wearParse(mineWear(A));
    if (d.s) { wc = +d.s; face(wc); drawWear(); $('wgrid').scrollTop = 0; }
    else if (d.w) { const i = +d.w, it = CP.WEAR[wc].items[i]; if (!CP.wearOpen(it, medals())) { drawWear(`${it.name} (${CP.RANKS[CP.wearRank(it)]}) เก็บให้ครบ ${it.need} เหรียญในโหมดเล่นอิสระ ตอนนี้มี ${medals()}`); } else { v[wc] = i === v[wc] ? CP.WEAR[wc].items.findIndex(x => x.id === 'none') : i; setWear(v); view.hop(wi); } $('wgrid').children[i].focus({ preventScroll: true }); }
    else if (d.t) { v[4 + wc] = +d.t; setWear(v); $('wdye').children[+d.t].focus({ preventScroll: true }); }
    else if (b.id === 'wroll') { setWear(CP.wearParse(CP.wearRoll(medals())), 'สุ่มชุดใหม่ให้แล้ว'); view.hop(wi); }
    else if (b.id === 'wbare') setWear(CP.wearParse(CP.PLAIN), 'กลับเป็นชุดประจำตัวแล้ว'); else if (b.id === 'wok') closeHelp();
  });
  /* ---------- ตั้งค่า ---------- */
  const haz = M => { const h = CP.HAZARDS[M.wave ? 'tilt' : M.hazard && M.hazard.type]; return h ? ` ระวัง: ${h[2]}` : ''; };
  const OPTS = [['by', 'การควบคุม', [['auto', 'อัตโนมัติ'], ['touch', 'ปุ่มบนจอ'], ['keys', 'เมาส์ + คีย์บอร์ด']]], ['stick', 'วงล้อเดิน', [['float', 'ตามนิ้ว'], ['fixed', 'อยู่กับที่']]], ['size', 'ขนาดปุ่ม', [['s', 'เล็ก'], ['m', 'กลาง'], ['l', 'ใหญ่']]], ['side', 'ปุ่มสกิลอยู่', [['l', 'ซ้าย'], ['r', 'ขวา']]], ['mute', 'เสียง', [['on', 'เปิด'], ['off', 'ปิด']]]];
  const optVal = k => k === 'mute' ? (cfg.mute ? 'off' : 'on') : ctl[k];
  function pads() { // วงล้อกับปุ่มสกิลตามที่ตั้งไว้
    const t = $('touch'), use = onPad(); t.hidden = !(use && w && (guest() ? on.mine >= 0 : seated().some(s => s.ctrl === 'p1'))); t.className = `z-${ctl.size}${ctl.side === 'l' ? ' flip' : ''}`; I.mouse = !use; I.float = ctl.stick !== 'fixed';
  }
  function drawOpts() {
    $('optrows').innerHTML = OPTS.map(([k, t, vs]) => `<div class="optrow" ${['stick', 'size', 'side'].includes(k) && !onPad() ? 'hidden' : ''}><b>${t}</b><div class="seg" role="group" aria-label="${t}">${vs.map(([v, n]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${v === optVal(k)}">${n}</button>`).join('')}</div></div>`).join('');
    $('optnote').textContent = onPad() ? 'วงล้อใช้เดิน ปุ่มเขียวหยิบและวาง ปุ่มส้มสับ ทำอาหาร และขว้าง ปุ่มฟ้าพุ่งชน คีย์บอร์ดยังใช้ได้ด้วย' : touchy ? 'ต้องต่อคีย์บอร์ดกับเมาส์ก่อนถึงจะเล่นได้' : 'W A S D เดิน คลิกซ้ายหยิบและวาง คลิกขวาสับ ทำอาหาร ขว้าง และพุ่งชน';
  }
  const openOpts = () => { if (mode === 'lobby') mode = 'opts'; show('opts'); drawOpts(); $('optx').focus({ preventScroll: true }); };
  const closeOpts = () => { if (mode === 'opts') { mode = 'lobby'; show('lobby'); drawLobby(); $('optbtn').focus(); } else { show('pause'); $('optbtn2').focus(); } };
  $('optbtn').onclick = $('optbtn2').onclick = openOpts; $('optx').onclick = closeOpts;
  $('optrows').onclick = e => { const b = e.target.closest('button'); if (!b) return; const { k, v } = b.dataset; if (k === 'mute') { cfg.mute = v === 'off'; S.mute(cfg.mute); save(); } else { ctl[k] = v; try { localStorage.setItem('kuanpui-ctl', JSON.stringify(ctl)); } catch (e) { /* ไม่จำก็ได้ */ } } pads(); drawOpts(); $('optrows').querySelector(`[data-k="${k}"][data-v="${v}"]`).focus(); };
  const SKILL = { board: 'i-knife', cook: 'i-pan', throw: 'i-throw' }; let dashing = false;
  function skills() { // ปุ่มสกิลเปลี่ยนรูปกับชื่อตามสิ่งที่ทำได้ตอนนี้
    if ($('touch').hidden) return; const p = w.players.find(p => p.ctrl === 'p1'); if (!p) return; const a = w.grab(p, false), b = w.actName(p), s = w.target(p), full = !!(p.hold || p.carry);
    const set = (e, t, idle, ic) => { put(e.lastElementChild, t); e.classList.toggle('idle', idle); const u = e.querySelector('use'); if (ic && u.getAttribute('href') !== '#' + ic) u.setAttribute('href', '#' + ic); };
    set($('tgrab'), a || 'หยิบ', !a, full ? 'i-put' : 'i-grab'); set($('tact'), b ? b.replace(' (กดค้าง)', '') : 'ทำ', !b, full ? SKILL.throw : s && s.type === 'cook' ? SKILL.cook : SKILL.board); $('tdash').classList.toggle('idle', full);
    const d = p.dashT > 0; if (d && !dashing) { const c = $('tdash').querySelector('i'); c.style.animation = 'none'; c.offsetWidth; c.style.animation = ''; $('tdash').classList.add('cool'); } dashing = d;
  }

  /* ---------- เริ่ม/จบ ---------- */
  // มือถือ: ขอเต็มจอและล็อกแนวนอน ถ้าเบราว์เซอร์ไม่ยอมก็ชวนหมุนเครื่องเอง
  const tall = matchMedia('(orientation: portrait)'); let upright = false;
  async function wide() {
    try { if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch (e) { /* iPhone และหน้าที่ฝังอยู่ในเว็บอื่นทำไม่ได้ */ }
    for (let i = 0; i < 10 && tall.matches; i++) await new Promise(r => setTimeout(r, 60));
  }
  let turning = false;
  async function start() {
    if (guest() || turning) return; if (tale() && !quest) { shop(); return; }
    if (touchy && !upright) { turning = true; await wide(); turning = false; if (guest()) return; if (tall.matches) { $('rotate').hidden = false; $('upright').focus(); return; } }
    begin();
  }
  tall.addEventListener('change', () => { if (!tall.matches && !$('rotate').hidden) { $('rotate').hidden = true; begin(); } });
  $('upright').onclick = () => { upright = true; $('rotate').hidden = true; begin(); };
  function begin() {
    if (guest()) return; on.gid++; on.ev = []; for (const p of on.peers.values()) p.grab = p.act = p.dash = undefined;
    S.start(); I.reset(); I.active = true; view.clearWorld(); noCards(); view.closePreview(); cheer = null;
    w = new CP.World({ map: stage(), level: cfg.level, duration: quest ? ui.story.time(quest) : solo() ? 180 : cfg.time, quest, seed: (Math.random() * 1e9) | 0, players: seated().map((s, i) => ({ animal: s.animal, team: teamOf(i), ctrl: s.ctrl })) }); label();
    mode = 'count'; count = 3.6; overT = 0; slow = 1; acc = 0; show('hud'); pads(); $('hud').classList.toggle('alone', solo()); $('hud').querySelector('.s0 span').textContent = quest ? (quest.clean ? 'ห้ามไหม้' : 'ภารกิจ') : solo() ? 'คะแนน' : CP.TEAMS[0].name; $('hud').classList.toggle('quest', !!quest); $('quit').textContent = quest ? 'กลับร้าน' : 'กลับหน้าแรก'; $('hud').querySelector('.s1 span').textContent = CP.TEAMS[1].name; $('big').textContent = ''; $('hud').classList.remove('rush');
    ticketsKey = ''; hud(); document.activeElement && document.activeElement.blur();
  }
  const label = () => w.players.forEach((p, i) => { p.label = cfg.slots[i].ctrl === 'net' ? cfg.slots[i].name : ''; });
  const flyIn = () => { view.fly = mode === 'count' ? Math.max(0, Math.min(1, (count - 0.6) / 3)) : 0; };
  // เนื้อเรื่อง: หน้าร้าน แล้วเลือกจานออกไปทำที่ครัว
  function shop() { mode = 'resto'; w = null; quest = null; cheer = null; I.active = false; view.clearWorld(); view.parts = []; noCards(); S.music(false); save(); show('resto'); ui.enter(); }
  function cook(m) { quest = m; view.setMap(CP.MAPS[m.c]); view.snap = true; actors(); start(); }
  function lobby() { mode = 'lobby'; w = null; quest = null; view.snap = true; cheer = null; I.active = false; view.clearWorld(); S.music(false); show('lobby'); drawLobby(); view.puff && (view.parts = []); }
  function pause() {
    if (mode === 'resto') { ui.back(); return; }
    if (!$('opts').hidden) { closeOpts(); return; }
    if (['help', 'online', 'book', 'setup', 'opts', 'wear'].includes(mode)) { closeHelp(); return; }
    if (guest()) { if (mode !== 'play') return; on.menu = !on.menu; I.reset(); show(on.menu ? 'pause' : 'hud'); if (on.menu) $('resume').focus(); else document.activeElement.blur(); pubGuest(); return; }
    if (mode === 'play') { mode = 'pause'; I.reset(); S.music(false); show('pause'); $('resume').focus(); } else if (mode === 'pause') { mode = 'play'; last = performance.now(); S.music(true); if (w.rush) S.rush(); show('hud'); document.activeElement.blur(); }
  }
  I.onPause = pause; document.addEventListener('visibilitychange', () => { if (!document.hidden) return; if (mode === 'play' && !on.menu) pause(); if (on.role === 'host') pubHost(true); });
  $('go').onclick = () => { quest = null; start(); }; $('again').onclick = () => { if (quest && w && w.won) { if (ui.story.next && ui.story.left) cook(ui.story.next); else shop(); return; } start(); }; $('nextk').onclick = () => { cfg.map = (cfg.map + 1) % CP.MAPS.length; lobby(); $('go').focus(); }; $('home').onclick = $('quit').onclick = () => guest() ? leave() : quest ? shop() : lobby(); $('resume').onclick = $('pausebtn').onclick = pause; $('restart').onclick = start;
  const closeHelp = () => { view.closePreview(); if (mode === 'wear') { const a = view.actors[wi]; if (a) a.turn = a.spin = 0; mode = 'lobby'; show('lobby'); drawLobby(); const b = document.querySelector(`[data-f="${wi}"]`); if (b) b.focus(); return; } const back = mode === 'book' ? 'bookbtn' : mode === 'setup' ? 'go' : 'helpbtn'; mode = 'lobby'; show('lobby'); $(back).focus(); }; $('helpbtn').onclick = () => { mode = 'help'; show('help'); $('helpx').focus({ preventScroll: true }); $('help').firstElementChild.scrollTop = 0; }; $('helpx').onclick = closeHelp;

  function questEnd() { // จบภารกิจในเนื้อเรื่อง: ได้ดาวกับหน้าสูตร หรือชวนลองใหม่
    const m = quest, ok = w.won, Y = ui.story, k = CP.MAPS[m.c]; if (ok) ui.win(m); else ui.lose(m); const more = ok && Y.next && Y.next.c === m.c && Y.left > 0 && !Y.talk().length; // มีเรื่องใหม่รออยู่ ให้กลับร้านไปดูก่อน
    $('result').dataset.win = 0; $('rtitle').textContent = ok ? (m.kind === 'page' ? 'เก็บสูตรได้แล้ว!' : 'ลูกค้าถูกใจ!') : w.fail === 'burnt' ? 'ไหม้ไปหนึ่ง!' : 'หมดเวลาพอดี!'; $('nextk').hidden = true; $('again').hidden = ok && !more; $('again').textContent = ok ? `ภารกิจ ${m.n + 1}` : 'ลองอีกครั้ง'; $('home').textContent = ok ? 'กลับร้าน' : 'กลับร้านก่อน';
    $('rscore').innerHTML = ok ? `<span class="goal"><i class="qs">★</i> +1<small>${k.name} ${Y.count(m.c)}/${Y.list(m.c).length} · ${Y.left ? `วันนี้เหลือ ${Y.left}` : 'ครบโควตาวันนี้'}</small></span>` : `<span class="goal"><small>ไม่เสียโควตา รอบหน้าได้เวลา ${mmss(Y.time(m))}</small></span>`;
    $('awards').innerHTML = `<li class="t0 qwon">${icon('plate:' + m.r.id, '')}<b>${m.title}</b><span>${ok ? `เสิร์ฟครบใน ${mmss(Math.ceil(w.t))} นาที` : m.dishes.length > 1 ? `เสิร์ฟไปแล้ว ${w.sent}/${m.dishes.length} จาน` : `ต้องใช้ ${m.r.need.map(i => CP.INGS[i].name).join(', ')}`}</span>${ok ? `<q>${m.thanks}</q>` : ''}</li>`;
    cheer = [ok]; S.play(ok ? 'rush' : 'over'); show('result'); (ok && !more ? $('home') : $('again')).focus();
  }
  function finish() {
    mode = 'result'; I.active = false; S.music(false); view.clearWorld(); const [a, b] = w.score, win = a === b ? -1 : a > b ? 0 : 1, P = w.players;
    if (quest) { questEnd(); return; }
    const M = w.map, got = solo() ? M.goals.filter(g => a >= g).length : 0; const had = medals(); if (got > (stars[M.id] || 0)) { stars[M.id] = got; const fresh = CP.WEAR.flatMap(c => c.items).filter(it => it.need > had && it.need <= medals()); if (fresh.length) toast('ได้ของแต่งตัวใหม่: ' + fresh.map(it => it.name).join(', ')); try { localStorage.setItem('kuanpui-stars', JSON.stringify(stars)); } catch (e) { /* จำดาวไม่ได้ */ } }
    $('rtitle').textContent = solo() ? ['เกือบได้แล้ว!', 'ผ่านแล้ว!', 'เก่งมาก!', 'เชฟสามเหรียญ!'][got] : win < 0 ? 'เสมอกันเป๊ะ!' : CP.TEAMS[win].name + 'ชนะ!'; $('result').dataset.win = solo() ? 0 : win; $('nextk').hidden = !solo() || !got; $('again').textContent = solo() ? 'ทำอีกรอบ' : 'แข่งอีกตา';
    $('rscore').innerHTML = solo() ? `<span class="s0">${a}</span><span class="goal"><b class="coins">${coins(got)}</b>${got < 3 ? `<small>เหรียญถัดไป ${M.goals[got]}</small>` : ''}</span>` : `<span class="s0">${a}</span><span class="s1">${b}</span>`;
    const best = (k, f) => { const p = [...P].sort((x, y) => f(y.stat) - f(x.stat))[0]; return f(p.stat) > 0 ? [k, p, f(p.stat)] : null; };
    const aw = [best('เชฟมือทอง', s => s.pts), best('มือมีดประจำครัว', s => s.chop), best('เจ้าแห่งหน้าเตา', s => Math.round(s.cook)), best('ตัวป่วนแห่งค่ำคืน', s => s.bonk + s.ko * 2), best('ว่ายน้ำเก่งที่สุด', s => s.fell)].filter(Boolean).slice(0, 4), unit = { 'เจ้าแห่งหน้าเตา': ' วินาที', 'เชฟมือทอง': ' คะแนน', 'มือมีดประจำครัว': ' ชิ้น', 'ว่ายน้ำเก่งที่สุด': ' รอบ', 'ตัวป่วนแห่งค่ำคืน': ' แต้มป่วน' };
    $('awards').innerHTML = aw.map(([k, p, v]) => `<li class="t${p.team}"><b>${p.a.name}</b><span>${k}</span><em>${v}${unit[k]}</em></li>`).join('');
    $('again').hidden = guest(); $('home').textContent = guest() ? 'ออกจากห้อง' : 'เปลี่ยนตัว / สนาม';
    cheer = P.map(p => solo() ? got > 0 : win < 0 || p.team === win); show('result'); $('again').focus();
  }

  /* ---------- HUD ---------- */
  let swell = 0; // 0 สงบ 1 เตือน 2 เอียง
  function waveBar() {
    const l = ['play', 'count'].includes(mode) ? CP.hazard(w) : null, n = !l ? 0 : l.u > 0 || l.warn >= 1 ? 2 : 1, e = $('wave');
    if (n !== swell) {
      swell = n; e.hidden = !n; e.classList.toggle('now', n === 2);
      if (n) { const M = CP.HAZARDS[l.type], way = l.type === 'tilt' || l.type === 'wind', r = l.dir > 0, t = M[n - 1] + (way ? (r ? 'ขวา' : 'ซ้าย') : ''); e.firstElementChild.textContent = !way ? t : r ? t + ' >>>' : '<<< ' + t; S.play(n === 1 ? (way || l.type === 'swash' ? 'wave' : 'hz_warn') : l.type === 'tilt' ? 'tilt' : 'hz_' + l.type); if (n === 2) view.shake = { gull: 0, dark: 0, rain: 0.05 }[l.type] ?? 0.25; }
    }
    if (n) e.lastElementChild.style.transform = `scaleX(${n === 1 ? 1 - l.warn : 0})`;
  }
  let ticketsKey = ''; const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const put = (e, t) => { t = '' + t; if (e.textContent !== t) e.textContent = t; }; // แตะ DOM เฉพาะเมื่อข้อความเปลี่ยน
  function hud() {
    if (quest) { put($('s0'), w.sent + '/' + quest.dishes.length); put($('time'), mmss(Math.ceil(w.left))); } else { put($('s0'), w.score[0]); if (solo()) { const g = w.map.goals, k = g.filter(v => w.score[0] >= v).length; put($('s1'), k < 3 ? g[k] : 'ครบ!'); const e = $('s1').previousElementSibling; if (e.k !== k || !e.firstElementChild) { e.k = k; e.innerHTML = coins(k); } } else put($('s1'), w.score[1]); put($('time'), mmss(Math.ceil(w.left))); }
    const key = w.orders.map(o => o.id).join(); if (key !== ticketsKey) {
      ticketsKey = key; const box = $('orders'), old = new Map([...box.children].map(c => [c.dataset.id, c])), keep = new Set(w.orders.map(o => '' + o.id)); for (const [id, c] of old) if (!keep.has(id)) c.remove();
      for (const o of w.orders) if (!old.has('' + o.id)) { const d = document.createElement('div'); d.className = 'ticket' + (o.gold ? ' gold' : ''); d.dataset.id = o.id; d.innerHTML = `<div class="life"><i></i></div><div class="dish"><div>${icon('plate:' + o.r.id, o.r.name)}${rate(o.r)}</div><span>${chip(o.r.m)}${o.r.pts * (o.gold ? 2 : 1)}</span></div><ul>${o.r.need.map(i => `<li>${icon(need(i), CP.INGS[i].name)}<small>${how(i)}</small></li>`).join('')}</ul>`; box.append(d); }
    }
    for (const o of w.orders) { const c = $('orders').querySelector(`[data-id="${o.id}"]`), k = o.t / o.max; const pc = Math.round(k * 60); if (c.pc !== pc) { c.pc = pc; c.querySelector('.life i').style.transform = `scaleX(${k})`; c.classList.toggle('late', k < 0.25); } }
  }
  let bigT = 0; const big = (t, s = 1.2) => { const e = $('big'); e.textContent = t; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); bigT = s; };

  const CRUMB = { lettuce: '#8fd24f', tomato: '#e8352a', meat: '#e2686a', coconut: '#fffaf0', mango: '#ffb81f', octopus: '#e58aa0', papaya: '#d9e58a' };
  // ป็อปอัปจานที่เสิร์ฟ: ต่อคิวแยกทีมละมุม โชว์ทีละจาน
  const served = [[], []], cardT = [0, 0];
  function plateCard(dt) {
    for (const i of [0, 1]) {
      const e = $('dish' + i); if (cardT[i] > 0 && (cardT[i] -= dt * (served[i].length ? 1.8 : 1)) > 0) continue; const q = served[i].shift(); if (!q) { if (!e.hidden) e.hidden = true; continue; }
      e.innerHTML = `<div class="plate"><i></i><img src="${view.icon('plate:' + q.r.id, 320)}" alt=""></div>${chip(q.r.m)}<strong>${q.r.name} ${rate(q.r)}</strong><span>+${q.pts}</span>`; e.hidden = false; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); cardT[i] = 2.8;
    }
  }
  const noCards = () => { for (const i of [0, 1]) { served[i].length = 0; cardT[i] = 0; $('dish' + i).hidden = true; } };
  // อารมณ์บนหน้าจากเหตุการณ์ในเกม
  function feel(e) {
    const v = view, near = (r, n, t) => w.players.forEach(p => { if (Math.hypot(p.x - e.x, p.z - e.z) < r) v.feel(p, n, t); });
    if (e.type === 'served') w.players.forEach(p => v.feel(p, p === e.p ? (e.o.gold ? 'Loved' : 'Excited') : p.team === e.team ? 'Laugh' : 'Angry', p === e.p ? 2.2 : 1.4));
    else if (e.type === 'ko' || e.type === 'bonk') v.feel(e.p.thrownBy, e.type === 'ko' ? 'EvilLaugh' : 'Cheeky', 1.5);
    else if (e.type === 'respawn') v.feel(e.p, 'Crying', 3); else if (e.type === 'catch') v.feel(e.p, 'Happy', 1.2); else if (e.type === 'deny') v.feel(e.p, 'Confused', 0.9);
    else if (e.type === 'cooked') near(1.5, 'Proud', 1.5); else if (e.type === 'burnt') near(3.5, 'Sad', 2);
  }
  function fx() {
    if (on.role === 'host') for (const e of w.events) on.ev.push([++on.seq, e]); if (on.ev.length > 24) on.ev = on.ev.slice(-24);
    const v = view; for (const e of w.events) {
      S.play(e.type === 'stir' ? 'stir_' + e.m : e.type === 'start' ? 'start_' + e.r.m : e.type); const a = e.p && v.actors[e.p.i]; feel(e);
      switch (e.type) {
        case 'chop': v.squash(e.x, e.z); v.puff(e.x, 0.95, e.z, 3, CRUMB[e.ing], { v: 1.2, up: 1.6, s: 0.05, life: 0.4 }); break;
        case 'served': served[e.team].push({ r: e.o.r, pts: e.pts }); v.sparkle(e.x, 1.2, e.z, '#ffe14a', 14); for (let i = 0; i < 5; i++) v.steam(e.x, 1, e.z); v.float(e.x, 1.6, e.z, '+' + e.pts, '#ffe14a', 34); v.puff(e.x, 1, e.z, 22, ['#ffe14a', CP.TEAMS[e.team].color, '#ffffff'], { v: 2.6, up: 4, s: 0.1, life: 0.9 }); $('s' + e.team).classList.remove('bump'); void $('s' + e.team).offsetWidth; $('s' + e.team).classList.add('bump'); break;
        case 'bonk': v.impact(e.x, 0.9, e.z); v.puff(e.x, 0.9, e.z, 8, ['#ffffff', '#ffe14a'], { v: 3, up: 2 }); v.float(e.x, 1.6, e.z, 'โป๊ก!', '#ffffff', 22); v.shake = 0.08; if (a) a.pop = 0.6; break;
        case 'ko': v.impact(e.x, 0.9, e.z, true); v.puff(e.x, 0.9, e.z, 18, ['#ffffff', '#ffe14a', '#ff7a4a'], { v: 4, up: 3, s: 0.14 }); v.float(e.x, 1.7, e.z, 'สลบ!', '#ff8a4a', 32); v.shake = 0.2; if (a) a.pop = 0.5; break;
        case 'splash': v.puff(e.x, -0.8, e.z, e.big ? 26 : 9, ['#ffffff', '#bfeefa'], { v: e.big ? 2.6 : 1.4, up: e.big ? 6 : 3, g: 12, s: e.big ? 0.15 : 0.08, life: 0.8 }); if (e.big) { v.float(e.x, 0.8, e.z, 'ตูม!', '#9fe8ff', 30); v.shake = 0.14; } break;
        case 'dash': v.puff(e.p.x, 0.15, e.p.z, 6, '#ffffff', { v: 1.4, up: 0.8, g: 0, s: 0.12, life: 0.35 }); if (a) a.pop = 0.75; break;
        case 'snatch': v.puff(e.x, 1, e.z, 8, '#ffffff', { v: 1.6, up: 1.2, g: 2, s: 0.1 }); v.float(e.x, 1.7, e.z, 'นกคาบไปแล้ว!', '#ff8a4a', 22); break;
        case 'shoo': v.float(e.x, 1.7, e.z, 'ไล่นกได้!', '#9dff8a', 22); break;
        case 'land': case 'poof': case 'respawn': v.puff(e.x ?? e.p.x, 0.15, e.z ?? e.p.z, 8, '#ffffff', { v: 1.8, up: 0.7, g: 0, s: 0.12, life: 0.4 }); break;
        case 'pick': case 'catch': if (a) a.pop = 0.88; break;
        case 'cooked': v.sparkle(e.x, 1.3, e.z, '#ffd23c', 10); v.present(e.x, e.z, e.r, w); break;
        case 'burnt': v.puff(e.x, 1.1, e.z, 14, ['#2d282c', '#5b5357'], { v: 1, up: 2, g: -1, s: 0.16, life: 1 }); break;
        case 'rush': S.rush(); big('30 วินาทีสุดท้าย คะแนน x2!', 2.2); $('hud').classList.add('rush'); break;
      }
    } w.events.length = 0;
  }

  /* ---------- ลากหมุนตัวละครในหน้าเลือกตัวและหน้าผล ---------- */
  const drags = new Map(); let turned = false; try { turned = !!localStorage.getItem('kuanpui-turn'); } catch (e) { /* โชว์คำใบ้ตามปกติ */ }
  const canTurn = e => (mode === 'lobby' || mode === 'result' || mode === 'wear') && !e.target.closest('button, #wbag, .card, .panel, .modal, #roombar, #awards, input') ? view.pick(e.clientX, e.clientY) : -1;
  addEventListener('pointerdown', e => { if (e.button) return; const i = canTurn(e); if (i < 0 || [...drags.values()].some(d => d.i === i)) return; const a = view.actors[i]; a.drag = true; a.spin = 0; drags.set(e.pointerId, { i, a, x: e.clientX, t: e.timeStamp, v: 0, far: 0 }); document.body.classList.add('turning'); });
  addEventListener('pointermove', e => {
    const d = drags.get(e.pointerId); if (!d) { if (e.pointerType === 'mouse') document.body.classList.toggle('canturn', canTurn(e) >= 0); return; }
    const by = (e.clientX - d.x) * 0.012, s = Math.max(0.004, (e.timeStamp - d.t) / 1000); d.far += Math.abs(e.clientX - d.x); d.v = d.v * 0.5 + by / s * 0.5; d.x = e.clientX; d.t = e.timeStamp; view.turn(d.i, by, 0);
    if (d.far > 30 && !turned) { turned = true; try { localStorage.setItem('kuanpui-turn', '1'); } catch (e) { /* ไม่จำก็ได้ */ } }
  });
  const drop = e => { const d = drags.get(e.pointerId); if (!d) return; drags.delete(e.pointerId); d.a.drag = false; if (d.far < 6) { d.a.turn = 0; view.hop(d.i); } else d.a.spin = e.timeStamp - d.t > 90 ? 0 : Math.max(-14, Math.min(14, d.v)); if (!drags.size) document.body.classList.remove('turning'); }; // แตะเฉย ๆ = หันกลับมาข้างหน้า
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);

  /* ---------- ลูปหลัก ---------- */
  function lobbyCam(dt) { // จัดให้ตัวละครยืนตรงกับการ์ดของตัวเอง
    if (mode === 'wear') { const r = $('wstage').getBoundingClientRect(), c = r.left + r.width / 2, g = innerWidth + 300, top = $('wname').getBoundingClientRect().bottom, foot = r.bottom - Math.min(44, r.height * 0.09); view.camLobby([0, 1, 2, 3].map(i => c + (i - wi) * g), foot, top + (foot - top) * 0.1, dt); return; }
    const row = mode === 'result' ? $('stand') : $('cards'), r = row.getBoundingClientRect(); if (!r.width) return; const n = 4, cols = mode === 'result' || row.children.length < 4 ? Array.from({ length: n }, (_, i) => r.left + r.width * (i + 0.5) / n) : [...row.children].map(c => { const b = c.getBoundingClientRect(); return b.left + b.width / 2; });
    if (solo()) { const c = r.left + r.width / 2, g = Math.min(320, r.width / 3); for (let i = 0; i < n; i++) cols[i] = c + i * g; }
    view.camLobby(cols, (mode === 'result' ? r.bottom : r.top) - 14, mode === 'result' ? r.top : (on.role ? $('roombar') : $('title')).getBoundingClientRect().bottom, dt);
  }
  function frame(now) {
    requestAnimationFrame(frame); let dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; I.poll(); view.adapt(dt);
    if (on.role === 'host') pubHost(); if (guest() && w && ['count', 'play', 'over'].includes(mode)) { guestFrame(dt, now); return; }
    if (mode === 'resto') { ui.frame(dt); I.clear(); return; }
    if (mode === 'book') turnBook(dt);
    if (['lobby', 'help', 'online', 'book', 'setup', 'opts', 'wear', 'result'].includes(mode)) { lobbyCam(dt); view.lobby(seated(), dt, cheer); if ((mode === 'lobby' || mode === 'wear') && !turned) view.turnHint(mode === 'wear' ? wi : 0); I.clear(); return; }
    if (mode === 'pause') { return; }
    if (mode === 'count') { const c = Math.ceil(count - 0.6); count -= dt; const n = Math.ceil(count - 0.6); if (n !== c || $('big').textContent === '') { if (n > 0) { big(n, 9); S.play('beep'); } else { big('ลุย!', 0.9); S.play('go'); mode = 'play'; S.music(true); I.clear(); } } }
    if (mode === 'play') {
      acc += dt * slow; const humans = seated().filter(s => s.ctrl !== 'bot'), locals = humans.filter(s => s.ctrl !== 'net'), only = locals.length === 1 && locals[0].ctrl === 'p1', left0 = w.left; let first = true;
      const read = w.players.map(p => p.bot || p.ctrl === 'net' ? null : I.read(p.ctrl, only, (w.map.view || {}).yaw));
      while (acc >= DT) { acc -= DT; w.step(DT, w.players.map((p, i) => p.bot ? CP.botInput(w, p, DT) : p.ctrl === 'net' ? N.remoteInput(on.peers.get(cfg.slots[i].peer) || {}) : first ? read[i] : { ...read[i], grab: false, act: false, dash: false })); if (first) { first = false; I.clear(); } if (w.over) break; }
      if (left0 <= 10.5 && Math.ceil(left0) !== Math.ceil(w.left) && w.left > 0 && Math.ceil(w.left) <= 10) S.play('beep');
      if (w.over && !overT) { overT = 1.8; big(w.won ? 'เสิร์ฟครบ!' : w.fail ? 'ไหม้แล้ว!' : 'หมดเวลา!', 3); fx(); mode = 'over'; S.music(false); } hud();
    }
    if (mode === 'over' && (overT -= dt) <= 0) { finish(); return; }
    if (bigT > 0 && (bigT -= dt) <= 0) $('big').textContent = '';
    fx(); draw(dt);
  }
  function draw(dt) {
    plateCard(dt); waveBar();
    flyIn(); view.game(w, dt, { p1: onPad() || guest() ? 'ฉัน' : 'P1', p2: 'P2', pad1: 'จอย 1', pad2: 'จอย 2', pad3: 'จอย 3', pad4: 'จอย 4', hints: onPad() ? { ...HINTS, p1: null } : HINTS });
    skills();
  }

  /* ---------- ออนไลน์: ฝั่งโฮสต์ ---------- */
  function seats() { // จัดที่นั่งให้คนที่เข้ามา คืนให้บอทเมื่อหลุดเกิน 3 วินาที
    const now = performance.now(); let dirty = false; const set = (i, s) => { const old = cfg.slots[i]; cfg.slots[i] = { animal: old.animal, ...s }; dirty = true; if (w) { const p = w.players[i]; p.ctrl = s.ctrl; p.bot = s.ctrl === 'bot' ? {} : null; p.chopping = false; label(); } };
    cfg.slots.forEach((s, i) => { if (s.ctrl !== 'net') return; if (on.peers.has(s.peer)) { s.gone = 0; return; } s.gone = s.gone || now; if (now - s.gone > 3000) { toast(s.name + ' หลุดออกไป บอทเล่นแทนแล้ว'); set(i, { ctrl: 'bot' }); } });
    for (const [id, r] of on.peers) {
      const nm = [...String(r.data.nm || 'เพื่อน')].slice(0, 12).join(''); let at = cfg.slots.findIndex(s => s.peer === id);
      if (at < 0) { const c = t => cfg.slots.filter((s, i) => teamOf(i) === t && s.ctrl !== 'bot').length, free = [0, 1, 2, 3].filter(i => cfg.slots[i].ctrl === 'bot').sort((a, b) => c(teamOf(a)) - c(teamOf(b)))[0]; if (free === undefined) continue; at = free; r.d = r.d ?? 0; r.w = r.w ?? 0; r.grab = r.act = r.dash = undefined; set(at, { ctrl: 'net', peer: id, name: nm }); toast(nm + ' เข้าห้องแล้ว'); }
      if (cfg.slots[at].name !== nm) { cfg.slots[at].name = nm; dirty = true; if (w) label(); }
      if (mode === 'play' || mode === 'count' || mode === 'pause' || mode === 'over') continue;
      const f = Array.isArray(r.data.f) && r.data.f[0] === cfg.slots[at].animal ? CP.wearCode(CP.wearParse(r.data.f[1])) : CP.PLAIN; if (cfg.slots[at].wear !== f) { cfg.slots[at].wear = f; dirty = true; }
      const d = N.num(r.data.d); if (d !== r.d) { cycle(at, Math.sign(d - r.d)); r.d = d; view.hop(at); dirty = true; }
      const [n, to] = Array.isArray(r.data.w) ? r.data.w : [0]; if (n !== r.w) { r.w = n; if (cfg.slots[to] && cfg.slots[to].ctrl === 'bot') { const me = cfg.slots[at]; cfg.slots[at] = cfg.slots[to]; cfg.slots[to] = me; dirty = true; } }
    }
    if (dirty && !w) drawLobby(); return dirty;
  }
  function hostPeers(list) {
    const ids = new Set(list.map(p => p.id)); for (const id of [...on.peers.keys()]) if (!ids.has(id)) on.peers.delete(id); const n = on.peers.size;
    for (const { id, data } of list) { const r = on.peers.get(id); if (r) r.data = data; else if (on.peers.size < 12) on.peers.set(id, { data }); } seats(); if (n !== on.peers.size && !w) drawLobby();
  }
  const phase = () => ['help', 'online', 'book', 'setup', 'opts', 'wear'].includes(mode) ? 'lobby' : mode;
  function pubHost(force) {
    if (!on.link) return; const now = performance.now(); if (!force && now - on.sent < 50) return; seats();
    const o = { h: 1, m: phase(), id: on.gid, l: { s: cfg.slots.map((s, i) => [s.animal, s.ctrl === 'bot' ? 0 : 1, s.ctrl === 'net' ? s.name : s.ctrl === 'bot' ? '' : on.name, s.peer || '', wearOf(i)]), m: cfg.bmap, d: cfg.menu, v: cfg.level, t: cfg.time } };
    if (w) { if (mode === 'count') o.c = Math.round(count * 100); o.g = N.encode(w, on.ev, cfg.slots.map(s => { const r = on.peers.get(s.peer); return r && Array.isArray(r.data.i) ? N.num(r.data.i[5], 0, 1e12) : 0; })); }
    else { const k = JSON.stringify(o); if (k === on.key && !force) return; on.key = k; }
    if (w) on.key = ''; on.sent = now; on.link.publish(N.fit(o));
  }

  /* ---------- ออนไลน์: ฝั่งผู้เข้าห้อง ---------- */
  function pubGuest() { const i = on.in || [0, 0, 0]; if (on.link) { on.sent = performance.now(); on.link.publish({ nm: on.name, f: on.mine >= 0 ? [cfg.slots[on.mine].animal, mineWear(cfg.slots[on.mine].animal)] : 0, d: on.d, w: on.w, i: [...(on.menu || mode !== 'play' || document.hidden ? [0, 0, 0] : i), on.g, on.a, Math.round(on.sent), on.k || 0] }); } }
  function guestPeers(list) {
    const h = list.find(p => p.id === on.hostId) || (!on.hostId && list[0]);
    if (!h) { if (on.hostId && !on.lost) on.lost = setTimeout(() => leave('โฮสต์ออกจากห้องแล้ว'), 5000); return; }
    clearTimeout(on.lost); on.lost = 0; on.hostId = h.id; if (h.data === on.raw) return; on.raw = h.data;
    try { fromHost(h.data); } catch (e) { console.warn('ข้อมูลจากโฮสต์ผิดรูป', e); }
  }
  function fromHost(o) {
    const L = o.l, key = JSON.stringify([L, on.link && on.link.me]); let fresh = false;
    if (key !== on.lkey) {
      on.lkey = key; fresh = true; const old = cfg.slots.map(s => s.animal);
      cfg.slots = L.s.slice(0, 4).map(([a, c, name, peer, f], i) => ({ animal: CP.ANIMALS[a] ? a : i, ctrl: c ? 'net' : 'bot', name: [...String(name)].slice(0, 12).join(''), peer: String(peer), wear: CP.wearCode(CP.wearParse(f)) }));
      on.mine = on.link && on.link.me ? cfg.slots.findIndex(s => s.peer === on.link.me) : -1; if (on.mine >= 0) cfg.slots[on.mine].ctrl = 'p1'; const me = on.mine < 0 ? '' : on.mine + ':' + cfg.slots[on.mine].animal; if (me !== on.me) { on.me = me; pubGuest(); } // เปลี่ยนตัวแล้วบอกโฮสต์ว่าตัวนี้ใส่ชุดอะไร
      cfg.mode = 'battle'; cfg.bmap = CP.MAPS[L.m] ? L.m : 0; cfg.menu = ids(CP.cleanMenu(L.d)); cfg.level = CP.LEVELS[L.v] ? L.v : 0; cfg.time = N.num(L.t);
      if (w) { w.players.forEach((p, i) => { p.ctrl = cfg.slots[i].ctrl; }); label(); pads(); } else { drawLobby(); cfg.slots.forEach((s, i) => { if (s.animal !== old[i]) view.hop(i); }); }
    }
    const m = o.m;
    if (m === 'lobby') { if (w) { on.menu = false; lobby(); } return; }
    if (!o.g || !o.g.p || o.g.p.length !== 4) return;
    if (!w || on.gid !== o.id) { // เริ่มเกมใหม่ หรือเพิ่งเข้ามากลางเกม
      on.gid = o.id; S.start(); I.reset(); I.active = true; view.clearWorld(); noCards(); view.closePreview(); cheer = null; on.menu = false; on.buf = []; on.hist = []; on.seen = m === 'count' ? 0 : Math.max(0, ...o.g.e.map(e => N.num(e[0]))); on.off = null; on.pred = null;
      w = new CP.World({ map: stage(), level: cfg.level, players: cfg.slots.map((s, i) => ({ animal: s.animal, team: teamOf(i), ctrl: s.ctrl })) }); w.players.forEach(p => { p.bot = null; }); label();
      view.setMap(stage()); actors(); $('hud').classList.remove('alone'); [0, 1].forEach(i => { $('s' + i).previousElementSibling.textContent = CP.TEAMS[i].name; }); mode = m === 'count' ? 'count' : 'play'; count = N.num(o.c) / 100; overT = 0; on.hm = ''; show('hud'); pads(); $('big').textContent = ''; $('hud').classList.toggle('rush', m !== 'count' && N.num(o.g.f) <= CP.RUSH * 10); ticketsKey = ''; document.activeElement && document.activeElement.blur(); if (mode === 'play') S.music(true);
    }
    const now = performance.now(), t = N.num(o.g.t), off = t - now; on.off = on.off === null || off > on.off ? off : on.off + (off - on.off) * 0.02; on.buf.push({ t, g: o.g, done: false }); if (on.buf.length > 20) on.buf.shift();
    if (on.hm !== m) {
      const was = on.hm; on.hm = m; if (m === 'count') count = N.num(o.c) / 100;
      if (m === 'play' && mode === 'count') { big('ลุย!', 0.9); S.play('go'); mode = 'play'; S.music(true); I.clear(); }
      if (m === 'pause') { S.music(false); big('โฮสต์พักเกม', 1e9); } if (was === 'pause' && m === 'play') { $('big').textContent = ''; S.music(true); if (w.rush) S.rush(); on.off = null; }
      if (m === 'over') { on.menu = false; show('hud'); big('หมดเวลา!', 3); S.music(false); mode = 'over'; }
      if (m === 'result' && mode !== 'result') { on.menu = false; N.decode(w, o.g, on.seen); w.events = []; finish(); }
    }
  }
  function guestFrame(dt, now) {
    if (mode === 'count') { const c = Math.ceil(count - 0.6); count = Math.max(0.61, count - dt); const n = Math.ceil(count - 0.6); if (n > 0 && (n !== c || $('big').textContent === '')) { big(n, 9); S.play('beep'); } }
    const inp = mode === 'play' && !on.menu && on.mine >= 0 ? I.read('p1', true, (w.map.view || {}).yaw) : {}; I.clear();
    if (inp.grab) on.g++; if (inp.act) on.a++; if (inp.dash) on.k = (on.k || 0) + 1; const i = [Math.round((inp.x || 0) * 100), Math.round((inp.z || 0) * 100), inp.held ? 1 : 0], edge = inp.grab || inp.act || inp.dash || (on.in && on.in[2] !== i[2]); on.in = i;
    if (now - on.sent >= (edge ? 25 : 50)) { pubGuest(); if (on.pred) { on.hist.push([Math.round(on.sent), on.pred.x, on.pred.z]); if (on.hist.length > 40) on.hist.shift(); } }
    // แสดงอดีตเล็กน้อย (110 ms) เพื่อเกลี่ยการเคลื่อนไหวระหว่างสองก้อนล่าสุด
    if (mode === 'play' && on.hm === 'play') w.t += dt; // ให้เรือเอียงลื่นระหว่างรอก้อนถัดไป
    const B = on.buf, rt = now + (on.off || 0) - 110, left0 = w.left; for (const s of B) if (!s.done && (s.t <= rt || s === B[0])) { s.done = true; const ev = w.events; on.seen = N.decode(w, s.g, on.seen); w.events = ev.concat(w.events); }
    let k = B.length - 1; while (k > 0 && B[k].t > rt) k--; const a = B[k], b = B[Math.min(k + 1, B.length - 1)]; if (!a) return; const f = b.t > a.t ? Math.max(0, Math.min(1, (rt - a.t) / (b.t - a.t))) : 0;
    const mix = (p, q, far) => Math.abs(q - p) > far ? q : p + (q - p) * f;
    w.players.forEach((p, i) => {
      const u = a.g.p[i].map(v => N.num(v)), v = b.g.p[i].map(v => N.num(v)), x = mix(u[0], v[0], 250) / 100, y = mix(u[1], v[1], 250) / 100, z = mix(u[2], v[2], 250) / 100, ang = u[5] / 100 + Math.atan2(Math.sin((v[5] - u[5]) / 100), Math.cos((v[5] - u[5]) / 100)) * f, ox = p.x, oz = p.z;
      const free = i === on.mine && mode === 'play' && on.hm === 'play' && !(p.stun > 0) && !p.heldBy && !p.gone && !p.dashT && !p.chopping && y < 0.05;
      if (free) { // ตัวเราเอง: เดินทันทีไม่รอโฮสต์ แล้วค่อย ๆ ดึงเข้าหาตำแหน่งจริง
        const q = on.pred || (on.pred = { x: p.x, z: p.z, vx: p.vx, vz: p.vz }); Object.assign(p, { x: q.x, z: q.z, vx: q.vx, vz: q.vz, y: 0, vy: 0 }); const ev = w.events; w.events = [];
        w.stepPlayer(p, { x: inp.x, z: inp.z }, dt); w.bump(); w.events = ev; const last = B[B.length - 1].g.p[i], ack = N.num(last[13]), h = on.hist.find(e => e[0] === ack);
        if (h && on.ack !== ack) { on.ack = ack; const ex = N.num(last[0]) / 100 - h[1], ez = N.num(last[2]) / 100 - h[2], far = Math.hypot(ex, ez) > 1.4, c = far ? 1 : 0.18; if (far) on.hist = []; else for (const e of on.hist) { e[1] += ex * c; e[2] += ez * c; } p.x += ex * c; p.z += ez * c; }
        on.pred = { x: p.x, z: p.z, vx: p.vx, vz: p.vz };
      } else {
        const blend = i === on.mine && Math.hypot(x - p.x, z - p.z) < 1.5 ? 1 - Math.exp(-14 * dt) : 1; p.x += (x - p.x) * blend; p.z += (z - p.z) * blend; p.y = y; p.vx = u[3] / 10; p.vz = u[4] / 10; p.fx = Math.sin(ang); p.fz = Math.cos(ang); p.walk += p.dashT ? 0 : Math.min(0.2, Math.hypot(p.x - ox, p.z - oz)); if (i === on.mine) { on.pred = null; on.hist = []; }
      }
      if (p.gone) p.y = y;
    });
    if (left0 <= 10.5 && Math.ceil(left0) !== Math.ceil(w.left) && w.left > 0 && w.left <= 10) S.play('beep');
    if (bigT > 0 && (bigT -= dt) <= 0) $('big').textContent = ''; fx(); hud(); draw(dt);
  }

  /* ---------- ออนไลน์: เข้า/ออกห้อง ---------- */
  let toastT; function toast(t) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { $('toast').hidden = true; }, 3500); }
  const setHash = h => { try { history.replaceState(null, '', h ? '#' + h : location.pathname + location.search); } catch (e) { try { location.hash = h; } catch (_) { /* ไม่มีผลกับการเล่น */ } } };
  let busy = false;
  async function connect(role, code) {
    if (busy || on.role) return; busy = true; S.start(); $('onmsg').textContent = 'กำลังเชื่อมต่อ…'; $('mkroom').disabled = $('joinroom').disabled = true;
    on.name = $('nick').value.trim() || 'เพื่อนปุย'; try { localStorage.setItem('kuanpui-nick', on.name); } catch (e) { /* ไม่จำชื่อก็ได้ */ }
    Object.assign(on, { code, peers: new Map(), raw: null, lkey: '', key: '', hostId: null, lost: 0, d: 0, w: [0, 0], g: 0, a: 0, in: null, menu: false, mine: -1, me: '', ev: [], buf: [], hm: '', keep: JSON.stringify(cfg) }); let early = null;
    try {
      const link = await N.open(role === 'host', code, { peers: l => { if (!on.link) { early = l; return; } role === 'host' ? hostPeers(l) : guestPeers(l); }, closed: m => leave(m) });
      on.link = link; on.role = role; cfg.mode = 'battle'; setHash('room-' + code.toLowerCase()); closeHelp(); if (role === 'guest') { pubGuest(); if (early) guestPeers(early); } else { if (early) hostPeers(early); pubHost(true); } drawLobby(); $('onmsg').textContent = '';
    } catch (e) { $('onmsg').textContent = e.message; }
    busy = false; $('mkroom').disabled = $('joinroom').disabled = false;
  }
  function leave(msg) {
    if (!on.role) return; const g = guest(); clearTimeout(on.lost); on.role = null; if (on.link) on.link.close(); on.link = null; on.menu = false; setHash('');
    if (g) { const { mute, ...k } = JSON.parse(on.keep); Object.assign(cfg, k); } else cfg.slots.forEach((s, i) => { if (s.ctrl === 'net') { cfg.slots[i] = { animal: s.animal, ctrl: 'bot' }; if (w) { w.players[i].ctrl = 'bot'; w.players[i].bot = {}; } } });
    on.peers.clear(); if (g || !w) lobby(); if (msg) toast(msg);
  }
  const askRoom = code => { mode = 'online'; show('online'); $('onmsg').textContent = ''; if (code) { $('code').value = code; } $(code ? 'joinroom' : 'nick').focus(); };
  $('onbtn').onclick = () => askRoom(); $('onx').onclick = closeHelp; $('mkroom').onclick = () => openSetup(true); $('leaveroom').onclick = () => leave();
  $('joinform').onsubmit = e => { e.preventDefault(); const c = $('code').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 5) { $('onmsg').textContent = 'รหัสห้องมี 5 ตัว'; $('code').focus(); return; } connect('guest', c); };
  $('copyroom').onclick = async () => { const t = N.onClaude() || location.protocol === 'file:' ? on.code : location.href; try { await navigator.clipboard.writeText(t); toast(t === on.code ? 'คัดลอกรหัสแล้ว' : 'คัดลอกลิงก์แล้ว'); } catch (e) { toast('คัดลอกไม่ได้ บอกรหัส ' + on.code + ' ให้เพื่อนแทน'); } };
  try { $('nick').value = localStorage.getItem('kuanpui-nick') || ''; } catch (e) { /* ว่างไว้ */ }

  /* ---------- ตั้งด่านแบทเทิล: หัวห้องเลือกฉาก เมนู บอท เวลา ---------- */
  let draft = null;
  function openSetup(room) { draft = { room, map: cfg.bmap, menu: CP.cleanMenu(cfg.menu), level: cfg.level, time: cfg.time, msg: '' }; mode = 'setup'; show('setup'); $('sgrid').scrollTop = 0; drawSetup(); $('sroll').focus({ preventScroll: true }); }
  function drawSetup() {
    const d = draft, M = CP.MAPS[d.map], n = d.menu.length, ok = n >= CP.LIMIT.min;
    $('smap').innerHTML = stepper(d.map, M.name, 'sm'); seg('levels', CP.LEVELS.map((l, i) => [i, l.name]), d.level, 'l'); seg('times', [[120, '2 นาที'], [180, '3 นาที'], [300, '5 นาที']], d.time, 't');
    if (!$('sgrid').children.length) $('sgrid').innerHTML = Object.keys(CP.METHODS).flatMap(k => CP.RECIPES.filter(r => r.m === k)).sort((a, b) => a.star - b.star).map(r => `<button data-d="${r.id}">${icon('plate:' + r.id, '')}<span>${r.name}</span><div class="tags">${rate(r)}${chip(r.m)}</div></button>`).join('');
    for (const b of $('sgrid').children) b.setAttribute('aria-pressed', d.menu.some(r => r.id === b.dataset.d));
    $('scount').textContent = `เลือกแล้ว ${n} จาน`; $('smsg').textContent = d.msg || (ok ? 'เตากับวัตถุดิบในครัวจะจัดให้พอดีกับเมนูนี้' : `เลือกอย่างน้อย ${CP.LIMIT.min} จาน`); $('smsg').classList.toggle('warn', !!d.msg || !ok);
    $('sok').disabled = !ok; $('sok').textContent = d.room ? 'สร้างห้อง' : 'ใช้ด่านนี้';
  }
  $('setup').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; S.start(); S.play('ui'); const x = b.dataset, d = draft; d.msg = '';
    if (x.d) { const r = CP.RECIPES.find(r => r.id === x.d); if (d.menu.includes(r)) d.menu = d.menu.filter(q => q !== r); else { d.msg = CP.menuOver([...d.menu, r]); if (!d.msg) d.menu = [...d.menu, r]; } }
    else if (x.sm) { const i = [...$('smap').children].indexOf(b); d.map = +x.sm; drawSetup(); $('smap').children[i].focus(); return; }
    else if (x.l) { d.level = +x.l; drawSetup(); $('levels').querySelector('[aria-pressed=true]').focus(); return; } else if (x.t) { d.time = +x.t; drawSetup(); $('times').querySelector('[aria-pressed=true]').focus(); return; }
    else if (b.id === 'sroll') { d.menu = CP.rollMenu(); drawSetup(); const f = $('sgrid').querySelector('[aria-pressed=true]'); if (f) f.scrollIntoView({ block: 'nearest' }); return; } else if (b.id === 'sclear') d.menu = [];
    else if (b.id === 'sx') { if (d.room) askRoom(); else closeHelp(); return; }
    else if (b.id === 'sok') { Object.assign(cfg, { mode: 'battle', bmap: d.map, menu: ids(d.menu), level: d.level, time: d.time }); if (d.room) { askRoom(); connect('host', N.newCode()); } else { closeHelp(); drawLobby(); } return; }
    drawSetup();
  });

  const HINTS = { p1: ['คลิกซ้าย', 'คลิกขวา'], p2: [',', '.'], pad1: ['A', 'X'], pad2: ['A', 'X'], pad3: ['A', 'X'], pad4: ['A', 'X'] };
  const list = r => r.need.map(i => CP.INGS[i].name + (CP.INGS[i].chop ? ' (สับ)' : '')).join(' + ');
  $('recipes').innerHTML = CP.MAPS.map(m => `<li class="scene"><b>${m.name}</b> ${m.kitchen}</li>` + m.menu.map(r => [r, PAGES.indexOf(r)]).map(([r, i]) => `<li><button data-b="${i}">${icon('plate:' + r.id, '')}<div><b>${r.name}</b><span>${list(r)}</span></div><div class="tags">${rate(r)}${chip(r.m)}</div></button></li>`).join('')).join('');

  /* ---------- สมุดเมนู: เปิดดูทีละจาน ---------- */
  const STEP = {
    steam: ['เรียงของในซึ้ง', 'ปิดฝา ไอน้ำพุ่ง', 'เปิดฝาแล้วจัดใส่จาน'], bake: ['วางของบนพาย', 'ดันเข้าเตา อบจนฟูเหลือง', 'ดึงออกมาร้อน ๆ'], blend: ['ใส่ของลงโถ', 'ปั่นจนเนื้อเนียน', 'เทใส่แก้ว ไม่มีไหม้'],
    boil: ['ใส่ของลงหม้อน้ำ', 'น้ำเดือดปุด คนไปเรื่อย ๆ', 'ตักใส่ชามร้อน ๆ'], stir: ['ใส่ของลงกระทะ', 'ผัดไฟลุก สะบัดกระทะ', 'ตักขึ้นจาน'], curry: ['ใส่ของลงหม้อกะทิ', 'เคี่ยวจนน้ำแกงข้นได้สี', 'ตักใส่ชาม'],
    fry: ['วางของในตะแกรง', 'จุ่มลงน้ำมัน เขย่าตะแกรง', 'ยกขึ้นสะเด็ดน้ำมัน'], grill: ['เรียงของบนตะแกรง', 'พลิกทีละชิ้น ไฟลุกตามจังหวะ', 'เสียบไม้วางใบตอง'], dessert: ['ใส่ของลงชามเย็น', 'ตีครีมให้ขึ้นฟู', 'แต่งหน้าแล้วเสิร์ฟเย็น'],
    set: ['วางของบนเสื่อไผ่', 'คีบเรียงทีละชิ้นให้สวย', 'ยกใส่จาน ไม่ต้องรีบ ไม่มีไหม้'],
  };
  let page = 0, step3 = -1;
  function openBook(i) {
    page = (i + PAGES.length) % PAGES.length; step3 = -1; const r = PAGES[page], m = CP.MAPS.find(m => m.menu.includes(r)); mode = 'book'; show('book');
    $('bkn').textContent = `${m.name} ${m.menu.indexOf(r) + 1}/${m.menu.length}`; $('bkm').innerHTML = chip(r.m); $('bkname').textContent = r.name; $('bkpts').innerHTML = `${rate(r, true)} ${r.pts} คะแนน`;
    $('bkneed').innerHTML = r.need.map(k => `<li>${icon(need(k), '')}<span>${CP.INGS[k].name}<small>${how(k)}</small></span></li>`).join('');
    $('bkstep').innerHTML = ['ก่อนทำ', 'ระหว่างทำ', 'เสร็จแล้ว'].map((t, k) => `<li><b>${t}</b><span>${STEP[r.m][k]}</span></li>`).join('');
  }
  function turnBook(dt) { const k = view.preview($('bkc'), PAGES[page], dt); if (k !== step3) { step3 = k; [...$('bkstep').children].forEach((e, i) => e.classList.toggle('on', i === k)); } }
  $('bookbtn').onclick = () => { openBook(PAGES.indexOf(stage().menu[0])); $('bknext').focus({ preventScroll: true }); }; $('bkprev').onclick = () => openBook(page - 1); $('bknext').onclick = () => openBook(page + 1); $('bkx').onclick = closeHelp;
  $('recipes').onclick = e => { const b = e.target.closest('[data-b]'); if (b) { openBook(+b.dataset.b); $('bknext').focus({ preventScroll: true }); } };
  addEventListener('keydown', e => { if (mode !== 'book') return; if (e.key === 'ArrowLeft') openBook(page - 1); else if (e.key === 'ArrowRight') openBook(page + 1); });
  I.initTouch($('zone'), $('knob'), $('tgrab'), $('tact'), $('tdash'));
  addEventListener('contextmenu', e => { if (I.active) e.preventDefault(); });
  ui = CP.StoryUI({ view, S, icon, rate, chip, haz, toast, cook, home: () => { lobby(); $('go').focus({ preventScroll: true }); }, free: () => { cfg.mode = 'solo'; lobby(); $('go').focus({ preventScroll: true }); }, me: () => cfg.slots[0].animal, wear: () => mineWear(cfg.slots[0].animal), needs: r => r.need.map(k => `<li>${icon(need(k), '')}<span>${CP.INGS[k].name}<small>${how(k)}</small></span></li>`).join('') });
  CP.debug = { view, cfg, start, ui, shop, cook, skip() { count = 0; }, get w() { return w; }, get mode() { return mode; }, on, connect };
  show('lobby'); drawLobby(); $('load').remove(); requestAnimationFrame(frame);
  // เตรียมโมเดลอาหารไว้ก่อน จะได้ไม่สะดุดตอนหยิบชิ้นแรก
  const warm = [...CP.RECIPES.flatMap(r => [() => view.icon('plate:' + r.id, 320), () => view.img('plate:' + r.id)]), ...Object.keys(CP.INGS).flatMap(i => [...['raw', CP.INGS[i].chop && 'chop', 'burnt'].filter(Boolean).map(s => () => CP.foodGeo(`ing:${i}:${s}`)), () => CP.foodGeo('bit:' + i), () => view.img(need(i))])];
  (function next() { const f = warm.pop(); if (!f) return; if (!w && mode !== 'book') f(); else warm.push(f); setTimeout(next, w ? 1500 : 40); })();
  const inv = /^#room-([a-z0-9]{5})$/i.exec(location.hash); if (inv) askRoom(inv[1].toUpperCase());
}
