// หน้าจอ เมนู ลูปเกม
{
  const $ = id => document.getElementById(id), S = CP.audio, I = CP.input, DT = 1 / 120;
  const touchy = matchMedia('(pointer: coarse)').matches;
  const cfg = { slots: [{ animal: 0, ctrl: 'p1' }, { animal: 2, ctrl: 'bot' }, { animal: 5, ctrl: 'bot' }, { animal: 3, ctrl: 'bot' }], map: 0, level: 0, time: 180, mute: false };
  try { const s = JSON.parse(localStorage.getItem('kuanpui') || '{}'); if (s.slots && s.slots.length === 4 && s.slots.every(a => CP.ANIMALS[a.animal]) && CP.MAPS[s.map] && CP.LEVELS[s.level]) Object.assign(cfg, s); } catch (e) { /* ใช้ค่าเริ่มต้น */ }
  cfg.slots.forEach(s => { if (/^(pad|net)/.test(s.ctrl) || (touchy && s.ctrl === 'p2')) s.ctrl = 'bot'; }); if (!cfg.slots.some(s => s.ctrl !== 'bot')) cfg.slots[0].ctrl = 'p1';
  const save = () => { if (on.role === 'guest') return; try { localStorage.setItem('kuanpui', JSON.stringify({ ...cfg, slots: cfg.slots.map(s => ({ animal: s.animal, ctrl: s.ctrl === 'net' ? 'bot' : s.ctrl })) })); } catch (e) { /* เก็บไม่ได้ก็เล่นต่อได้ */ } };

  const N = CP.net, esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const on = { role: null, link: null, code: '', peers: new Map(), gid: 0, seq: 0, ev: [], sent: 0, mine: -1 }; // สถานะออนไลน์
  const view = new CP.View($('gl'), $('ov')); let mode = 'lobby', w = null, count = 0, acc = 0, last = 0, cheer = null, overT = 0, slow = 1;
  const teamOf = i => i >> 1, ctrlName = c => ({ p1: 'ผู้เล่น 1', p2: 'ผู้เล่น 2', bot: 'บอท' }[c] || 'จอย ' + c.slice(3));
  const icon = (k, alt) => `<img src="${view.icon(k)}" alt="${alt}" draggable="false">`, need = i => `ing:${i}:${CP.INGS[i].chop ? 'chop' : 'raw'}`;
  const how = i => CP.INGS[i].chop ? 'สับ' : 'หยิบ', chip = m => `<b class="chip" style="background:${CP.METHODS[m].color}">${CP.METHODS[m].name}</b>`;
  const show = id => { for (const s of ['lobby', 'hud', 'pause', 'result', 'help', 'online', 'book']) $(s).hidden = !(s === id || (s === 'hud' && id === 'pause') || (s === 'lobby' && ['help', 'online', 'book'].includes(id))); $('lobby').inert = id !== 'lobby'; };

  /* ---------- ล็อบบี้ ---------- */
  const bar = (v, max) => `<i style="width:${Math.round((v - 0.6) / (max - 0.6) * 100)}%"></i>`;
  const guest = () => on.role === 'guest';
  function drawLobby() {
    $('cards').innerHTML = cfg.slots.map((s, i) => { const a = CP.ANIMALS[s.animal];
      const lock = s.ctrl === 'net' || (guest() && i !== on.mine) ? 'disabled' : '', who = guest() ? (i === on.mine ? s.name || 'ฉัน' : s.ctrl === 'bot' ? 'นั่งตรงนี้' : s.name) : s.ctrl === 'net' ? s.name : ctrlName(s.ctrl);
      return `<div class="card t${teamOf(i)}"><div class="pick"><button ${lock} data-a="${i},-1" aria-label="ตัวก่อนหน้า">‹</button><b>${a.name}</b><button ${lock} data-a="${i},1" aria-label="ตัวถัดไป">›</button></div>
      <small>${a.kind}</small><dl><dt>วิ่ง</dt><dd>${bar(a.speed, 1.15)}</dd><dt>แรง</dt><dd>${bar(a.power, 1.35)}</dd><dt>มีด</dt><dd>${bar(a.chef, 1.3)}</dd></dl>
      <button class="who ${s.ctrl === 'bot' ? '' : 'human'}" data-c="${i}" ${guest() ? (s.ctrl === 'bot' ? '' : 'disabled') : lock}>${esc(who)}</button></div>`; }).join('');
    const seg = (id, list, cur, key) => { $(id).innerHTML = list.map(([v, n]) => `<button data-${key}="${v}" ${guest() ? 'disabled' : ''} aria-pressed="${v === cur}">${n}</button>`).join(''); };
    seg('maps', CP.MAPS.map((m, i) => [i, m.name]), cfg.map, 'm'); seg('levels', CP.LEVELS.map((l, i) => [i, l.name]), cfg.level, 'l'); seg('times', [[120, '2 นาที'], [180, '3 นาที'], [300, '5 นาที']], cfg.time, 't');
    $('mapnote').textContent = CP.MAPS[cfg.map].note; $('mute').textContent = $('mute2').textContent = cfg.mute ? 'เปิดเสียง' : 'ปิดเสียง';
    view.setMap(cfg.map); view.setActors(cfg.slots.map((s, i) => ({ animal: s.animal, team: teamOf(i) }))); save();
    $('title').hidden = !!on.role; $('roombar').hidden = !on.role; $('onbtn').hidden = !!on.role; $('go').disabled = guest(); $('go').textContent = guest() ? 'รอโฮสต์เริ่ม' : 'เริ่มแข่ง!';
    if (on.role) { $('rcode').textContent = on.code; $('rcount').textContent = guest() ? (on.mine < 0 ? 'ที่นั่งเต็ม กำลังดู' : 'อยู่ในห้องแล้ว') : on.peers.size ? `เพื่อนเข้ามา ${on.peers.size} เครื่อง` : 'รอเพื่อนเข้าห้อง'; }
  }
  $('lobby').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; S.start(); S.play('ui'); const d = b.dataset;
    if (guest() && (d.a || d.c)) { if (d.a) on.d += +d.a.split(',')[1]; else on.w = [on.w[0] + 1, +d.c]; pubGuest(); return; }
    if (d.a) { const [i, k] = d.a.split(',').map(Number); cycle(i, k); drawLobby(); view.hop(i); document.querySelector(`[data-a="${d.a}"]`).focus(); }
    else if (d.c) { const i = +d.c, all = ['p1', ...(touchy ? [] : ['p2']), ...Array.from({ length: I.pads || 0 }, (_, k) => 'pad' + (k + 1)), 'bot']; const free = all.filter(c => c === 'bot' || c === cfg.slots[i].ctrl || !cfg.slots.some(s => s.ctrl === c)); cfg.slots[i].ctrl = free[(free.indexOf(cfg.slots[i].ctrl) + 1) % free.length]; drawLobby(); document.querySelector(`[data-c="${i}"]`).focus(); }
    else if (d.m) { cfg.map = +d.m; drawLobby(); } else if (d.l) { cfg.level = +d.l; drawLobby(); } else if (d.t) { cfg.time = +d.t; drawLobby(); }
  });
  function cycle(i, k) { const n = CP.ANIMALS.length; let a = cfg.slots[i].animal; do a = (a + k + n) % n; while (cfg.slots.some((s, j) => j !== i && s.animal === a)); cfg.slots[i].animal = a; }
  const toggleMute = () => { cfg.mute = !cfg.mute; S.mute(cfg.mute); drawLobby(); }; $('mute').onclick = $('mute2').onclick = toggleMute; S.mute(cfg.mute);

  /* ---------- เริ่ม/จบ ---------- */
  // มือถือ: ขอเต็มจอและล็อกแนวนอน ถ้าเบราว์เซอร์ไม่ยอมก็ชวนหมุนเครื่องเอง
  const tall = matchMedia('(orientation: portrait)'); let upright = false;
  async function wide() {
    try { if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch (e) { /* iPhone และหน้าที่ฝังอยู่ในเว็บอื่นทำไม่ได้ */ }
    for (let i = 0; i < 10 && tall.matches; i++) await new Promise(r => setTimeout(r, 60));
  }
  let turning = false;
  async function start() {
    if (guest() || turning) return;
    if (touchy && !upright) { turning = true; await wide(); turning = false; if (guest()) return; if (tall.matches) { $('rotate').hidden = false; $('upright').focus(); return; } }
    begin();
  }
  tall.addEventListener('change', () => { if (!tall.matches && !$('rotate').hidden) { $('rotate').hidden = true; begin(); } });
  $('upright').onclick = () => { upright = true; $('rotate').hidden = true; begin(); };
  function begin() {
    if (guest()) return; on.gid++; on.ev = []; for (const p of on.peers.values()) p.grab = p.act = undefined;
    S.start(); I.reset(); I.active = true; view.clearWorld(); noCards(); view.closePreview(); cheer = null;
    w = new CP.World({ map: cfg.map, level: cfg.level, duration: cfg.time, seed: (Math.random() * 1e9) | 0, players: cfg.slots.map((s, i) => ({ animal: s.animal, team: teamOf(i), ctrl: s.ctrl })) }); label();
    mode = 'count'; count = 3.6; overT = 0; slow = 1; acc = 0; show('hud'); $('touch').hidden = !(touchy && cfg.slots.some(s => s.ctrl === 'p1')); $('big').textContent = ''; $('hud').classList.remove('rush');
    ticketsKey = ''; hud(); document.activeElement && document.activeElement.blur();
  }
  const label = () => w.players.forEach((p, i) => { p.label = cfg.slots[i].ctrl === 'net' ? cfg.slots[i].name : ''; });
  function lobby() { mode = 'lobby'; w = null; cheer = null; I.active = false; view.clearWorld(); S.music(false); show('lobby'); drawLobby(); view.puff && (view.parts = []); }
  function pause() {
    if (mode === 'help' || mode === 'online' || mode === 'book') { closeHelp(); return; }
    if (guest()) { if (mode !== 'play') return; on.menu = !on.menu; I.reset(); show(on.menu ? 'pause' : 'hud'); if (on.menu) $('resume').focus(); else document.activeElement.blur(); pubGuest(); return; }
    if (mode === 'play') { mode = 'pause'; I.reset(); S.music(false); show('pause'); $('resume').focus(); } else if (mode === 'pause') { mode = 'play'; last = performance.now(); S.music(true); if (w.rush) S.rush(); show('hud'); document.activeElement.blur(); }
  }
  I.onPause = pause; document.addEventListener('visibilitychange', () => { if (!document.hidden) return; if (mode === 'play' && !on.menu) pause(); if (on.role === 'host') pubHost(true); });
  $('go').onclick = start; $('again').onclick = start; $('home').onclick = $('quit').onclick = () => guest() ? leave() : lobby(); $('resume').onclick = $('pausebtn').onclick = pause; $('restart').onclick = start;
  const closeHelp = () => { view.closePreview(); const back = mode === 'book' ? 'bookbtn' : 'helpbtn'; mode = 'lobby'; show('lobby'); $(back).focus(); }; $('helpbtn').onclick = () => { mode = 'help'; show('help'); $('helpx').focus({ preventScroll: true }); $('help').firstElementChild.scrollTop = 0; }; $('helpx').onclick = closeHelp;

  function finish() {
    mode = 'result'; I.active = false; S.music(false); view.clearWorld(); const [a, b] = w.score, win = a === b ? -1 : a > b ? 0 : 1, P = w.players;
    $('rtitle').textContent = win < 0 ? 'เสมอกันเป๊ะ!' : CP.TEAMS[win].name + 'ชนะ!'; $('result').dataset.win = win;
    $('rscore').innerHTML = `<span class="s0">${a}</span><span class="s1">${b}</span>`;
    const best = (k, f) => { const p = [...P].sort((x, y) => f(y.stat) - f(x.stat))[0]; return f(p.stat) > 0 ? [k, p, f(p.stat)] : null; };
    const aw = [best('เชฟมือทอง', s => s.pts), best('มือมีดประจำครัว', s => s.chop), best('เจ้าแห่งหน้าเตา', s => Math.round(s.cook)), best('ตัวป่วนแห่งค่ำคืน', s => s.bonk + s.ko * 2), best('ว่ายน้ำเก่งที่สุด', s => s.fell)].filter(Boolean).slice(0, 4), unit = { 'เจ้าแห่งหน้าเตา': ' วินาที', 'เชฟมือทอง': ' คะแนน', 'มือมีดประจำครัว': ' ชิ้น', 'ว่ายน้ำเก่งที่สุด': ' รอบ', 'ตัวป่วนแห่งค่ำคืน': ' แต้มป่วน' };
    $('awards').innerHTML = aw.map(([k, p, v]) => `<li class="t${p.team}"><b>${p.a.name}</b><span>${k}</span><em>${v}${unit[k]}</em></li>`).join('');
    $('again').hidden = guest(); $('home').textContent = guest() ? 'ออกจากห้อง' : 'เปลี่ยนตัว / สนาม';
    cheer = P.map(p => win < 0 || p.team === win); show('result'); $('again').focus();
  }

  /* ---------- HUD ---------- */
  let swell = 0; // 0 สงบ 1 เตือน 2 เอียง
  function waveBar() {
    const l = ['play', 'count'].includes(mode) ? CP.tilt(w) : null, n = !l ? 0 : l.k > 0 || l.warn >= 1 ? 2 : 1, e = $('wave');
    if (n !== swell) { swell = n; e.hidden = !n; e.classList.toggle('now', n === 2); if (n) { const r = l.dir > 0, t = (n === 1 ? 'คลื่นใหญ่! เรือจะเอียง' : 'หันเข้าเคาน์เตอร์ เกาะไว้! เอียง') + (r ? 'ขวา' : 'ซ้าย'); e.firstElementChild.textContent = r ? t + ' >>>' : '<<< ' + t; S.play(n === 1 ? 'wave' : 'tilt'); if (n === 2) view.shake = 0.25; } }
    if (n) e.lastElementChild.style.transform = `scaleX(${n === 1 ? 1 - l.warn : 0})`;
  }
  let ticketsKey = ''; const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const put = (e, t) => { t = '' + t; if (e.textContent !== t) e.textContent = t; }; // แตะ DOM เฉพาะเมื่อข้อความเปลี่ยน
  function hud() {
    put($('s0'), w.score[0]); put($('s1'), w.score[1]); put($('time'), mmss(Math.ceil(w.left)));
    const key = w.orders.map(o => o.id).join(); if (key !== ticketsKey) {
      ticketsKey = key; const box = $('orders'), old = new Map([...box.children].map(c => [c.dataset.id, c])), keep = new Set(w.orders.map(o => '' + o.id)); for (const [id, c] of old) if (!keep.has(id)) c.remove();
      for (const o of w.orders) if (!old.has('' + o.id)) { const d = document.createElement('div'); d.className = 'ticket' + (o.gold ? ' gold' : ''); d.dataset.id = o.id; d.innerHTML = `<div class="life"><i></i></div><div class="dish">${icon('plate:' + o.r.id, o.r.name)}<span>${chip(o.r.m)}${o.r.pts * (o.gold ? 2 : 1)}</span></div><ul>${o.r.need.map(i => `<li>${icon(need(i), CP.INGS[i].name)}<small>${how(i)}</small></li>`).join('')}</ul>`; box.append(d); }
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
      e.innerHTML = `<div class="plate"><i></i><img src="${view.icon('plate:' + q.r.id, 320)}" alt=""></div>${chip(q.r.m)}<strong>${q.r.name}</strong><span>+${q.pts}</span>`; e.hidden = false; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); cardT[i] = 2.8;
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
        case 'land': case 'poof': case 'respawn': v.puff(e.x ?? e.p.x, 0.15, e.z ?? e.p.z, 8, '#ffffff', { v: 1.8, up: 0.7, g: 0, s: 0.12, life: 0.4 }); break;
        case 'pick': case 'catch': if (a) a.pop = 0.88; break;
        case 'cooked': v.sparkle(e.x, 1.3, e.z, '#ffd23c', 10); v.present(e.x, e.z, e.r, w); break;
        case 'burnt': v.puff(e.x, 1.1, e.z, 14, ['#2d282c', '#5b5357'], { v: 1, up: 2, g: -1, s: 0.16, life: 1 }); break;
        case 'rush': S.rush(); big('30 วินาทีสุดท้าย คะแนน x2!', 2.2); $('hud').classList.add('rush'); break;
      }
    } w.events.length = 0;
  }

  /* ---------- ลูปหลัก ---------- */
  function lobbyCam(dt) { // จัดให้ตัวละครยืนตรงกับการ์ดของตัวเอง
    const row = mode === 'result' ? $('stand') : $('cards'), r = row.getBoundingClientRect(); if (!r.width) return; const n = 4, cols = mode === 'result' || row.children.length < 4 ? Array.from({ length: n }, (_, i) => r.left + r.width * (i + 0.5) / n) : [...row.children].map(c => { const b = c.getBoundingClientRect(); return b.left + b.width / 2; });
    view.camLobby(cols, (mode === 'result' ? r.bottom : r.top) - 14, mode === 'result' ? r.top : (on.role ? $('roombar') : $('title')).getBoundingClientRect().bottom, dt);
  }
  function frame(now) {
    requestAnimationFrame(frame); let dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; I.poll(); view.adapt(dt);
    if (on.role === 'host') pubHost(); if (guest() && w && ['count', 'play', 'over'].includes(mode)) { guestFrame(dt, now); return; }
    if (mode === 'book') turnBook(dt);
    if (['lobby', 'help', 'online', 'book', 'result'].includes(mode)) { lobbyCam(dt); view.lobby(cfg.slots, dt, cheer); I.clear(); return; }
    if (mode === 'pause') { return; }
    if (mode === 'count') { const c = Math.ceil(count - 0.6); count -= dt; const n = Math.ceil(count - 0.6); if (n !== c || $('big').textContent === '') { if (n > 0) { big(n, 9); S.play('beep'); } else { big('ลุย!', 0.9); S.play('go'); mode = 'play'; S.music(true); I.clear(); } } }
    if (mode === 'play') {
      acc += dt * slow; const humans = cfg.slots.filter(s => s.ctrl !== 'bot'), locals = humans.filter(s => s.ctrl !== 'net'), solo = locals.length === 1 && locals[0].ctrl === 'p1', left0 = w.left; let first = true;
      const read = w.players.map(p => p.bot || p.ctrl === 'net' ? null : I.read(p.ctrl, solo, (w.map.view || {}).yaw));
      while (acc >= DT) { acc -= DT; w.step(DT, w.players.map((p, i) => p.bot ? CP.botInput(w, p, DT) : p.ctrl === 'net' ? N.remoteInput(on.peers.get(cfg.slots[i].peer) || {}) : first ? read[i] : { ...read[i], grab: false, act: false })); if (first) { first = false; I.clear(); } if (w.over) break; }
      if (left0 <= 10.5 && Math.ceil(left0) !== Math.ceil(w.left) && w.left > 0 && Math.ceil(w.left) <= 10) S.play('beep');
      if (w.over && !overT) { overT = 1.8; big('หมดเวลา!', 3); fx(); mode = 'over'; S.music(false); } hud();
    }
    if (mode === 'over' && (overT -= dt) <= 0) { finish(); return; }
    if (bigT > 0 && (bigT -= dt) <= 0) $('big').textContent = '';
    fx(); draw(dt);
  }
  function draw(dt) {
    plateCard(dt); waveBar();
    view.game(w, dt, { p1: touchy || guest() ? 'ฉัน' : 'P1', p2: 'P2', pad1: 'จอย 1', pad2: 'จอย 2', pad3: 'จอย 3', pad4: 'จอย 4', hints: touchy ? null : HINTS });
    if (touchy) { const p = w.players.find(p => p.ctrl === 'p1'); if (p) { put($('tgrab'), w.grab(p, false) || 'หยิบ'); put($('tact'), (w.actName(p) || 'พุ่งชน').replace(' (กดค้าง)', '')); } }
  }

  /* ---------- ออนไลน์: ฝั่งโฮสต์ ---------- */
  function seats() { // จัดที่นั่งให้คนที่เข้ามา คืนให้บอทเมื่อหลุดเกิน 3 วินาที
    const now = performance.now(); let dirty = false; const set = (i, s) => { const old = cfg.slots[i]; cfg.slots[i] = { animal: old.animal, ...s }; dirty = true; if (w) { const p = w.players[i]; p.ctrl = s.ctrl; p.bot = s.ctrl === 'bot' ? {} : null; p.chopping = false; label(); } };
    cfg.slots.forEach((s, i) => { if (s.ctrl !== 'net') return; if (on.peers.has(s.peer)) { s.gone = 0; return; } s.gone = s.gone || now; if (now - s.gone > 3000) { toast(s.name + ' หลุดออกไป บอทเล่นแทนแล้ว'); set(i, { ctrl: 'bot' }); } });
    for (const [id, r] of on.peers) {
      const nm = [...String(r.data.nm || 'เพื่อน')].slice(0, 12).join(''); let at = cfg.slots.findIndex(s => s.peer === id);
      if (at < 0) { const c = t => cfg.slots.filter((s, i) => teamOf(i) === t && s.ctrl !== 'bot').length, free = [0, 1, 2, 3].filter(i => cfg.slots[i].ctrl === 'bot').sort((a, b) => c(teamOf(a)) - c(teamOf(b)))[0]; if (free === undefined) continue; at = free; r.d = r.d ?? 0; r.w = r.w ?? 0; r.grab = r.act = undefined; set(at, { ctrl: 'net', peer: id, name: nm }); toast(nm + ' เข้าห้องแล้ว'); }
      if (cfg.slots[at].name !== nm) { cfg.slots[at].name = nm; dirty = true; if (w) label(); }
      if (mode === 'play' || mode === 'count' || mode === 'pause' || mode === 'over') continue;
      const d = N.num(r.data.d); if (d !== r.d) { cycle(at, Math.sign(d - r.d)); r.d = d; view.hop(at); dirty = true; }
      const [n, to] = Array.isArray(r.data.w) ? r.data.w : [0]; if (n !== r.w) { r.w = n; if (cfg.slots[to] && cfg.slots[to].ctrl === 'bot') { const me = cfg.slots[at]; cfg.slots[at] = cfg.slots[to]; cfg.slots[to] = me; dirty = true; } }
    }
    if (dirty && !w) drawLobby(); return dirty;
  }
  function hostPeers(list) {
    const ids = new Set(list.map(p => p.id)); for (const id of [...on.peers.keys()]) if (!ids.has(id)) on.peers.delete(id); const n = on.peers.size;
    for (const { id, data } of list) { const r = on.peers.get(id); if (r) r.data = data; else if (on.peers.size < 12) on.peers.set(id, { data }); } seats(); if (n !== on.peers.size && !w) drawLobby();
  }
  const phase = () => ['help', 'online', 'book'].includes(mode) ? 'lobby' : mode;
  function pubHost(force) {
    if (!on.link) return; const now = performance.now(); if (!force && now - on.sent < 50) return; seats();
    const o = { h: 1, m: phase(), id: on.gid, l: { s: cfg.slots.map(s => [s.animal, s.ctrl === 'bot' ? 0 : 1, s.ctrl === 'net' ? s.name : s.ctrl === 'bot' ? '' : on.name, s.peer || '']), m: cfg.map, v: cfg.level, t: cfg.time } };
    if (w) { if (mode === 'count') o.c = Math.round(count * 100); o.g = N.encode(w, on.ev, cfg.slots.map(s => { const r = on.peers.get(s.peer); return r && Array.isArray(r.data.i) ? N.num(r.data.i[5], 0, 1e12) : 0; })); }
    else { const k = JSON.stringify(o); if (k === on.key && !force) return; on.key = k; }
    if (w) on.key = ''; on.sent = now; on.link.publish(N.fit(o));
  }

  /* ---------- ออนไลน์: ฝั่งผู้เข้าห้อง ---------- */
  function pubGuest() { const i = on.in || [0, 0, 0]; if (on.link) { on.sent = performance.now(); on.link.publish({ nm: on.name, d: on.d, w: on.w, i: [...(on.menu || mode !== 'play' || document.hidden ? [0, 0, 0] : i), on.g, on.a, Math.round(on.sent)] }); } }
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
      cfg.slots = L.s.slice(0, 4).map(([a, c, name, peer], i) => ({ animal: CP.ANIMALS[a] ? a : i, ctrl: c ? 'net' : 'bot', name: [...String(name)].slice(0, 12).join(''), peer: String(peer) }));
      on.mine = on.link && on.link.me ? cfg.slots.findIndex(s => s.peer === on.link.me) : -1; if (on.mine >= 0) cfg.slots[on.mine].ctrl = 'p1';
      cfg.map = CP.MAPS[L.m] ? L.m : 0; cfg.level = CP.LEVELS[L.v] ? L.v : 0; cfg.time = N.num(L.t);
      if (w) { w.players.forEach((p, i) => { p.ctrl = cfg.slots[i].ctrl; }); label(); $('touch').hidden = !(touchy && on.mine >= 0); } else { drawLobby(); cfg.slots.forEach((s, i) => { if (s.animal !== old[i]) view.hop(i); }); }
    }
    const m = o.m;
    if (m === 'lobby') { if (w) { on.menu = false; lobby(); } return; }
    if (!o.g || !o.g.p || o.g.p.length !== 4) return;
    if (!w || on.gid !== o.id) { // เริ่มเกมใหม่ หรือเพิ่งเข้ามากลางเกม
      on.gid = o.id; S.start(); I.reset(); I.active = true; view.clearWorld(); noCards(); view.closePreview(); cheer = null; on.menu = false; on.buf = []; on.hist = []; on.seen = m === 'count' ? 0 : Math.max(0, ...o.g.e.map(e => N.num(e[0]))); on.off = null; on.pred = null;
      w = new CP.World({ map: cfg.map, level: cfg.level, players: cfg.slots.map((s, i) => ({ animal: s.animal, team: teamOf(i), ctrl: s.ctrl })) }); w.players.forEach(p => { p.bot = null; }); label();
      view.setMap(cfg.map); view.setActors(cfg.slots.map((s, i) => ({ animal: s.animal, team: teamOf(i) }))); mode = m === 'count' ? 'count' : 'play'; count = N.num(o.c) / 100; overT = 0; on.hm = ''; show('hud'); $('touch').hidden = !(touchy && on.mine >= 0); $('big').textContent = ''; $('hud').classList.toggle('rush', m !== 'count' && N.num(o.g.f) <= CP.RUSH * 10); ticketsKey = ''; document.activeElement && document.activeElement.blur(); if (mode === 'play') S.music(true);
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
    if (inp.grab) on.g++; if (inp.act) on.a++; const i = [Math.round((inp.x || 0) * 100), Math.round((inp.z || 0) * 100), inp.held ? 1 : 0], edge = inp.grab || inp.act || (on.in && on.in[2] !== i[2]); on.in = i;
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
    Object.assign(on, { code, peers: new Map(), raw: null, lkey: '', key: '', hostId: null, lost: 0, d: 0, w: [0, 0], g: 0, a: 0, in: null, menu: false, mine: -1, ev: [], buf: [], hm: '', keep: JSON.stringify(cfg) }); let early = null;
    try {
      const link = await N.open(role === 'host', code, { peers: l => { if (!on.link) { early = l; return; } role === 'host' ? hostPeers(l) : guestPeers(l); }, closed: m => leave(m) });
      on.link = link; on.role = role; setHash('room-' + code.toLowerCase()); closeHelp(); if (role === 'guest') { pubGuest(); if (early) guestPeers(early); } else { if (early) hostPeers(early); pubHost(true); } drawLobby(); $('onmsg').textContent = '';
    } catch (e) { $('onmsg').textContent = e.message; }
    busy = false; $('mkroom').disabled = $('joinroom').disabled = false;
  }
  function leave(msg) {
    if (!on.role) return; const g = guest(); clearTimeout(on.lost); on.role = null; if (on.link) on.link.close(); on.link = null; on.menu = false; setHash('');
    if (g) Object.assign(cfg, { slots: JSON.parse(on.keep).slots, map: JSON.parse(on.keep).map, level: JSON.parse(on.keep).level, time: JSON.parse(on.keep).time }); else cfg.slots.forEach((s, i) => { if (s.ctrl === 'net') { cfg.slots[i] = { animal: s.animal, ctrl: 'bot' }; if (w) { w.players[i].ctrl = 'bot'; w.players[i].bot = {}; } } });
    on.peers.clear(); if (g || !w) lobby(); if (msg) toast(msg);
  }
  const askRoom = code => { mode = 'online'; show('online'); $('onmsg').textContent = ''; if (code) { $('code').value = code; } $(code ? 'joinroom' : 'nick').focus(); };
  $('onbtn').onclick = () => askRoom(); $('onx').onclick = closeHelp; $('mkroom').onclick = () => connect('host', N.newCode()); $('leaveroom').onclick = () => leave();
  $('joinform').onsubmit = e => { e.preventDefault(); const c = $('code').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 5) { $('onmsg').textContent = 'รหัสห้องมี 5 ตัว'; $('code').focus(); return; } connect('guest', c); };
  $('copyroom').onclick = async () => { const t = N.onClaude() || location.protocol === 'file:' ? on.code : location.href; try { await navigator.clipboard.writeText(t); toast(t === on.code ? 'คัดลอกรหัสแล้ว' : 'คัดลอกลิงก์แล้ว'); } catch (e) { toast('คัดลอกไม่ได้ บอกรหัส ' + on.code + ' ให้เพื่อนแทน'); } };
  try { $('nick').value = localStorage.getItem('kuanpui-nick') || ''; } catch (e) { /* ว่างไว้ */ }

  const HINTS = { p1: ['J', 'K'], p2: [',', '.'], pad1: ['A', 'X'], pad2: ['A', 'X'], pad3: ['A', 'X'], pad4: ['A', 'X'] };
  const list = r => r.need.map(i => CP.INGS[i].name + (CP.INGS[i].chop ? ' (สับ)' : '')).join(' + ');
  $('recipes').innerHTML = CP.RECIPES.map((r, i) => `<li><button data-b="${i}">${icon('plate:' + r.id, '')}<div><b>${r.name}</b><span>${list(r)}</span></div>${chip(r.m)}</button></li>`).join('');

  /* ---------- สมุดเมนู: เปิดดูทีละจาน ---------- */
  const STEP = {
    steam: ['เรียงของในซึ้ง', 'ปิดฝา ไอน้ำพุ่ง', 'เปิดฝาแล้วจัดใส่จาน'], bake: ['วางของบนพาย', 'ดันเข้าเตา อบจนฟูเหลือง', 'ดึงออกมาร้อน ๆ'], blend: ['ใส่ของลงโถ', 'ปั่นจนเนื้อเนียน', 'เทใส่แก้ว ไม่มีไหม้'],
    boil: ['ใส่ของลงหม้อน้ำ', 'น้ำเดือดปุด คนไปเรื่อย ๆ', 'ตักใส่ชามร้อน ๆ'], stir: ['ใส่ของลงกระทะ', 'ผัดไฟลุก สะบัดกระทะ', 'ตักขึ้นจาน'], curry: ['ใส่ของลงหม้อกะทิ', 'เคี่ยวจนน้ำแกงข้นได้สี', 'ตักใส่ชาม'],
    fry: ['วางของในตะแกรง', 'จุ่มลงน้ำมัน เขย่าตะแกรง', 'ยกขึ้นสะเด็ดน้ำมัน'], grill: ['เรียงของบนตะแกรง', 'พลิกทีละชิ้น ไฟลุกตามจังหวะ', 'เสียบไม้วางใบตอง'], dessert: ['ใส่ของลงชามเย็น', 'ตีครีมให้ขึ้นฟู', 'แต่งหน้าแล้วเสิร์ฟเย็น'],
    set: ['วางของบนเสื่อไผ่', 'คีบเรียงทีละชิ้นให้สวย', 'ยกใส่จาน ไม่ต้องรีบ ไม่มีไหม้'],
  };
  let page = 0, step3 = -1;
  function openBook(i) {
    page = (i + CP.RECIPES.length) % CP.RECIPES.length; step3 = -1; const r = CP.RECIPES[page]; mode = 'book'; show('book');
    $('bkn').textContent = `${page + 1} / ${CP.RECIPES.length}`; $('bkm').innerHTML = chip(r.m); $('bkname').textContent = r.name; $('bkpts').textContent = r.pts + ' คะแนน';
    $('bkneed').innerHTML = r.need.map(k => `<li>${icon(need(k), '')}<span>${CP.INGS[k].name}<small>${how(k)}</small></span></li>`).join('');
    $('bkstep').innerHTML = ['ก่อนทำ', 'ระหว่างทำ', 'เสร็จแล้ว'].map((t, k) => `<li><b>${t}</b><span>${STEP[r.m][k]}</span></li>`).join('');
  }
  function turnBook(dt) { const k = view.preview($('bkc'), CP.RECIPES[page], dt); if (k !== step3) { step3 = k; [...$('bkstep').children].forEach((e, i) => e.classList.toggle('on', i === k)); } }
  $('bookbtn').onclick = () => { openBook(page); $('bknext').focus({ preventScroll: true }); }; $('bkprev').onclick = () => openBook(page - 1); $('bknext').onclick = () => openBook(page + 1); $('bkx').onclick = closeHelp;
  $('recipes').onclick = e => { const b = e.target.closest('[data-b]'); if (b) { openBook(+b.dataset.b); $('bknext').focus({ preventScroll: true }); } };
  addEventListener('keydown', e => { if (mode !== 'book') return; if (e.key === 'ArrowLeft') openBook(page - 1); else if (e.key === 'ArrowRight') openBook(page + 1); });
  I.initTouch($('zone'), $('knob'), $('tgrab'), $('tact'));
  addEventListener('contextmenu', e => { if (I.active) e.preventDefault(); });
  CP.debug = { view, cfg, start, skip() { count = 0; }, get w() { return w; }, get mode() { return mode; }, on, connect };
  show('lobby'); drawLobby(); $('load').remove(); requestAnimationFrame(frame);
  // เตรียมโมเดลอาหารไว้ก่อน จะได้ไม่สะดุดตอนหยิบชิ้นแรก
  const warm = [...CP.RECIPES.flatMap(r => [() => view.icon('plate:' + r.id, 320), () => view.img('plate:' + r.id)]), ...Object.keys(CP.INGS).flatMap(i => [...['raw', CP.INGS[i].chop && 'chop', 'burnt'].filter(Boolean).map(s => () => CP.foodGeo(`ing:${i}:${s}`)), () => CP.foodGeo('bit:' + i), () => view.img(need(i))])];
  (function next() { const f = warm.pop(); if (!f) return; if (!w && mode !== 'book') f(); else warm.push(f); setTimeout(next, w ? 1500 : 40); })();
  const inv = /^#room-([a-z0-9]{5})$/i.exec(location.hash); if (inv) askRoom(inv[1].toUpperCase());
}
