// หน้าจอ เมนู ลูปเกม
{
  const $ = id => document.getElementById(id), S = CP.audio, I = CP.input, DT = 1 / 120;
  const touchy = matchMedia('(pointer: coarse)').matches;
  const cfg = { slots: [{ animal: 0, ctrl: 'p1' }, { animal: 2, ctrl: 'bot' }, { animal: 5, ctrl: 'bot' }, { animal: 3, ctrl: 'bot' }], map: 0, level: 0, time: 180, mute: false };
  try { const s = JSON.parse(localStorage.getItem('kuanpui') || '{}'); if (s.slots && s.slots.length === 4 && s.slots.every(a => CP.ANIMALS[a.animal]) && CP.MAPS[s.map] && CP.LEVELS[s.level]) Object.assign(cfg, s); } catch (e) { /* ใช้ค่าเริ่มต้น */ }
  cfg.slots.forEach(s => { if (/^pad/.test(s.ctrl) || (touchy && s.ctrl === 'p2')) s.ctrl = 'bot'; }); if (!cfg.slots.some(s => s.ctrl !== 'bot')) cfg.slots[0].ctrl = 'p1';
  const save = () => { try { localStorage.setItem('kuanpui', JSON.stringify(cfg)); } catch (e) { /* เก็บไม่ได้ก็เล่นต่อได้ */ } };

  const view = new CP.View($('gl'), $('ov')); let mode = 'lobby', w = null, count = 0, acc = 0, last = 0, cheer = null, overT = 0, slow = 1;
  const teamOf = i => i >> 1, ctrlName = c => ({ p1: 'ผู้เล่น 1', p2: 'ผู้เล่น 2', bot: 'บอท' }[c] || 'จอย ' + c.slice(3));
  const icon = (k, alt) => `<img src="${view.icon(k)}" alt="${alt}" draggable="false">`, need = i => { const d = CP.INGS[i]; return `ing:${i}:${d.cook ? 'cook' : d.chop ? 'chop' : 'raw'}`; };
  const how = i => { const d = CP.INGS[i]; return [d.chop && 'สับ', d.cook && (d.verb || 'ย่าง')].filter(Boolean); };
  const show = id => { for (const s of ['lobby', 'hud', 'pause', 'result', 'help']) $(s).hidden = !(s === id || (s === 'hud' && id === 'pause')); };

  /* ---------- ล็อบบี้ ---------- */
  const bar = (v, max) => `<i style="width:${Math.round((v - 0.6) / (max - 0.6) * 100)}%"></i>`;
  function drawLobby() {
    $('cards').innerHTML = cfg.slots.map((s, i) => { const a = CP.ANIMALS[s.animal];
      return `<div class="card t${teamOf(i)}"><div class="pick"><button data-a="${i},-1" aria-label="ตัวก่อนหน้า">‹</button><b>${a.name}</b><button data-a="${i},1" aria-label="ตัวถัดไป">›</button></div>
      <small>${a.kind}</small><dl><dt>วิ่ง</dt><dd>${bar(a.speed, 1.15)}</dd><dt>แรง</dt><dd>${bar(a.power, 1.35)}</dd><dt>มีด</dt><dd>${bar(a.chef, 1.3)}</dd></dl>
      <button class="who ${s.ctrl === 'bot' ? '' : 'human'}" data-c="${i}">${ctrlName(s.ctrl)}</button></div>`; }).join('');
    const seg = (id, list, cur, key) => { $(id).innerHTML = list.map(([v, n]) => `<button data-${key}="${v}" aria-pressed="${v === cur}">${n}</button>`).join(''); };
    seg('maps', CP.MAPS.map((m, i) => [i, m.name]), cfg.map, 'm'); seg('levels', CP.LEVELS.map((l, i) => [i, l.name]), cfg.level, 'l'); seg('times', [[120, '2 นาที'], [180, '3 นาที'], [300, '5 นาที']], cfg.time, 't');
    $('mapnote').textContent = CP.MAPS[cfg.map].note; $('mute').textContent = $('mute2').textContent = cfg.mute ? 'เปิดเสียง' : 'ปิดเสียง';
    view.setMap(cfg.map); view.setActors(cfg.slots.map((s, i) => ({ animal: s.animal, team: teamOf(i) }))); save();
  }
  $('lobby').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; S.start(); S.play('ui'); const d = b.dataset;
    if (d.a) { const [i, k] = d.a.split(',').map(Number), n = CP.ANIMALS.length; let a = cfg.slots[i].animal; do a = (a + k + n) % n; while (cfg.slots.some((s, j) => j !== i && s.animal === a)); cfg.slots[i].animal = a; drawLobby(); view.hop(i); document.querySelector(`[data-a="${d.a}"]`).focus(); }
    else if (d.c) { const i = +d.c, all = ['p1', ...(touchy ? [] : ['p2']), ...Array.from({ length: I.pads || 0 }, (_, k) => 'pad' + (k + 1)), 'bot']; const free = all.filter(c => c === 'bot' || c === cfg.slots[i].ctrl || !cfg.slots.some(s => s.ctrl === c)); cfg.slots[i].ctrl = free[(free.indexOf(cfg.slots[i].ctrl) + 1) % free.length]; drawLobby(); document.querySelector(`[data-c="${i}"]`).focus(); }
    else if (d.m) { cfg.map = +d.m; drawLobby(); } else if (d.l) { cfg.level = +d.l; drawLobby(); } else if (d.t) { cfg.time = +d.t; drawLobby(); }
  });
  const toggleMute = () => { cfg.mute = !cfg.mute; S.mute(cfg.mute); drawLobby(); }; $('mute').onclick = $('mute2').onclick = toggleMute; S.mute(cfg.mute);

  /* ---------- เริ่ม/จบ ---------- */
  function start() {
    S.start(); I.reset(); I.active = true; view.clearWorld(); cheer = null;
    w = new CP.World({ map: cfg.map, level: cfg.level, duration: cfg.time, seed: (Math.random() * 1e9) | 0, players: cfg.slots.map((s, i) => ({ animal: s.animal, team: teamOf(i), ctrl: s.ctrl })) });
    mode = 'count'; count = 3.6; overT = 0; slow = 1; acc = 0; show('hud'); $('touch').hidden = !(touchy && cfg.slots.some(s => s.ctrl === 'p1')); $('big').textContent = ''; $('hud').classList.remove('rush');
    ticketsKey = ''; hud(); document.activeElement && document.activeElement.blur();
  }
  function lobby() { mode = 'lobby'; w = null; cheer = null; I.active = false; view.clearWorld(); S.music(false); show('lobby'); drawLobby(); view.puff && (view.parts = []); }
  function pause() {
    if (mode === 'help') { closeHelp(); return; }
    if (mode === 'play') { mode = 'pause'; I.reset(); S.music(false); show('pause'); $('resume').focus(); } else if (mode === 'pause') { mode = 'play'; last = performance.now(); S.music(true); if (w.rush) S.rush(); show('hud'); document.activeElement.blur(); }
  }
  I.onPause = pause; document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(); });
  $('go').onclick = start; $('again').onclick = start; $('home').onclick = $('quit').onclick = lobby; $('resume').onclick = $('pausebtn').onclick = pause; $('restart').onclick = start;
  const closeHelp = () => { mode = 'lobby'; show('lobby'); $('helpbtn').focus(); }; $('helpbtn').onclick = () => { mode = 'help'; show('help'); $('helpx').focus({ preventScroll: true }); $('help').firstElementChild.scrollTop = 0; }; $('helpx').onclick = closeHelp;

  function finish() {
    mode = 'result'; I.active = false; S.music(false); view.clearWorld(); const [a, b] = w.score, win = a === b ? -1 : a > b ? 0 : 1, P = w.players;
    $('rtitle').textContent = win < 0 ? 'เสมอกันเป๊ะ!' : CP.TEAMS[win].name + 'ชนะ!'; $('result').dataset.win = win;
    $('rscore').innerHTML = `<span class="s0">${a}</span><span class="s1">${b}</span>`;
    const best = (k, f) => { const p = [...P].sort((x, y) => f(y.stat) - f(x.stat))[0]; return f(p.stat) > 0 ? [k, p, f(p.stat)] : null; };
    const aw = [best('เชฟมือทอง', s => s.pts), best('มือมีดประจำครัว', s => s.chop), best('ตัวป่วนแห่งค่ำคืน', s => s.bonk + s.ko * 2), best('ว่ายน้ำเก่งที่สุด', s => s.fell)].filter(Boolean), unit = { 'เชฟมือทอง': ' คะแนน', 'มือมีดประจำครัว': ' ชิ้น', 'ว่ายน้ำเก่งที่สุด': ' รอบ', 'ตัวป่วนแห่งค่ำคืน': ' แต้มป่วน' };
    $('awards').innerHTML = aw.map(([k, p, v]) => `<li class="t${p.team}"><b>${p.a.name}</b><span>${k}</span><em>${v}${unit[k]}</em></li>`).join('');
    cheer = P.map(p => win < 0 || p.team === win); show('result'); $('again').focus();
  }

  /* ---------- HUD ---------- */
  let ticketsKey = ''; const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  function hud() {
    $('s0').textContent = w.score[0]; $('s1').textContent = w.score[1]; $('time').textContent = mmss(Math.ceil(w.left));
    const key = w.orders.map(o => o.id).join(); if (key !== ticketsKey) {
      ticketsKey = key; const box = $('orders'), old = new Map([...box.children].map(c => [c.dataset.id, c])), keep = new Set(w.orders.map(o => '' + o.id)); for (const [id, c] of old) if (!keep.has(id)) c.remove();
      for (const o of w.orders) if (!old.has('' + o.id)) { const d = document.createElement('div'); d.className = 'ticket' + (o.gold ? ' gold' : ''); d.dataset.id = o.id; d.innerHTML = `<div class="life"><i></i></div><div class="dish">${icon('plate:' + [...o.r.need].sort().join(','), o.r.name)}<span>${o.r.pts * (o.gold ? 2 : 1)}</span></div><ul>${o.r.need.map(i => `<li>${icon(need(i), CP.INGS[i].name)}<small>${how(i).join('<br>') || 'หยิบ'}</small></li>`).join('')}</ul>`; box.append(d); }
    }
    for (const o of w.orders) { const c = $('orders').querySelector(`[data-id="${o.id}"]`), k = o.t / o.max; c.querySelector('.life i').style.width = k * 100 + '%'; c.classList.toggle('late', k < 0.25); }
  }
  let bigT = 0; const big = (t, s = 1.2) => { const e = $('big'); e.textContent = t; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); bigT = s; };

  const CRUMB = { lettuce: '#8fd24f', tomato: '#e8352a', meat: '#e2686a' };
  function fx() {
    const v = view; for (const e of w.events) {
      S.play(e.type); const a = e.p && v.actors[e.p.i];
      switch (e.type) {
        case 'chop': v.puff(e.x, 0.95, e.z, 3, CRUMB[e.ing], { v: 1.2, up: 1.6, s: 0.05, life: 0.4 }); break;
        case 'served': v.float(e.x, 1.6, e.z, '+' + e.pts, '#ffe14a', 34); v.puff(e.x, 1, e.z, 22, ['#ffe14a', CP.TEAMS[e.team].color, '#ffffff'], { v: 2.6, up: 4, s: 0.1, life: 0.9 }); $('s' + e.team).classList.remove('bump'); void $('s' + e.team).offsetWidth; $('s' + e.team).classList.add('bump'); break;
        case 'bonk': v.puff(e.x, 0.9, e.z, 8, ['#ffffff', '#ffe14a'], { v: 3, up: 2 }); v.float(e.x, 1.6, e.z, 'โป๊ก!', '#ffffff', 22); v.shake = 0.08; if (a) a.pop = 0.6; break;
        case 'ko': v.puff(e.x, 0.9, e.z, 18, ['#ffffff', '#ffe14a', '#ff7a4a'], { v: 4, up: 3, s: 0.14 }); v.float(e.x, 1.7, e.z, 'สลบ!', '#ff8a4a', 32); v.shake = 0.2; if (a) a.pop = 0.5; break;
        case 'splash': v.puff(e.x, -0.8, e.z, e.big ? 26 : 9, ['#ffffff', '#bfeefa'], { v: e.big ? 2.6 : 1.4, up: e.big ? 6 : 3, g: 12, s: e.big ? 0.15 : 0.08, life: 0.8 }); if (e.big) { v.float(e.x, 0.8, e.z, 'ตูม!', '#9fe8ff', 30); v.shake = 0.14; } break;
        case 'dash': v.puff(e.p.x, 0.15, e.p.z, 6, '#ffffff', { v: 1.4, up: 0.8, g: 0, s: 0.12, life: 0.35 }); if (a) a.pop = 0.75; break;
        case 'land': case 'poof': case 'respawn': v.puff(e.x ?? e.p.x, 0.15, e.z ?? e.p.z, 8, '#ffffff', { v: 1.8, up: 0.7, g: 0, s: 0.12, life: 0.4 }); break;
        case 'pick': case 'catch': if (a) a.pop = 0.88; break;
        case 'burnt': v.puff(e.x, 1.1, e.z, 14, ['#2d282c', '#5b5357'], { v: 1, up: 2, g: -1, s: 0.16, life: 1 }); break;
        case 'rush': S.rush(); big('30 วินาทีสุดท้าย คะแนน x2!', 2.2); $('hud').classList.add('rush'); break;
      }
    } w.events.length = 0;
  }

  /* ---------- ลูปหลัก ---------- */
  function lobbyCam(dt) { // จัดให้ตัวละครยืนตรงกับการ์ดของตัวเอง
    const row = mode === 'result' ? $('stand') : $('cards'), r = row.getBoundingClientRect(); const n = 4, cols = mode === 'result' || row.children.length < 4 ? Array.from({ length: n }, (_, i) => r.left + r.width * (i + 0.5) / n) : [...row.children].map(c => { const b = c.getBoundingClientRect(); return b.left + b.width / 2; });
    view.camLobby(cols, (mode === 'result' ? r.bottom : r.top) - 14, mode === 'result' ? r.top : $('title').getBoundingClientRect().bottom, dt);
  }
  function frame(now) {
    requestAnimationFrame(frame); let dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; I.poll(); view.adapt(dt);
    if (mode === 'lobby' || mode === 'help' || mode === 'result') { lobbyCam(dt); view.lobby(cfg.slots, dt, cheer); I.clear(); return; }
    if (mode === 'pause') { return; }
    if (mode === 'count') { const c = Math.ceil(count - 0.6); count -= dt; const n = Math.ceil(count - 0.6); if (n !== c || $('big').textContent === '') { if (n > 0) { big(n, 9); S.play('beep'); } else { big('ลุย!', 0.9); S.play('go'); mode = 'play'; S.music(true); I.clear(); } } }
    if (mode === 'play') {
      acc += dt * slow; const humans = cfg.slots.filter(s => s.ctrl !== 'bot'), solo = humans.length === 1 && humans[0].ctrl === 'p1', left0 = w.left; let first = true;
      const read = w.players.map(p => p.bot ? null : I.read(p.ctrl, solo));
      while (acc >= DT) { acc -= DT; w.step(DT, w.players.map((p, i) => p.bot ? CP.botInput(w, p, DT) : first ? read[i] : { ...read[i], grab: false, act: false })); if (first) { first = false; I.clear(); } if (w.over) break; }
      if (left0 <= 10.5 && Math.ceil(left0) !== Math.ceil(w.left) && w.left > 0 && Math.ceil(w.left) <= 10) S.play('beep');
      if (w.over && !overT) { overT = 1.8; big('หมดเวลา!', 3); fx(); mode = 'over'; S.music(false); } hud();
    }
    if (mode === 'over' && (overT -= dt) <= 0) { finish(); return; }
    if (bigT > 0 && (bigT -= dt) <= 0) $('big').textContent = '';
    fx(); view.game(w, dt, { p1: touchy ? 'ฉัน' : 'P1', p2: 'P2', pad1: 'จอย 1', pad2: 'จอย 2', pad3: 'จอย 3', pad4: 'จอย 4', hints: touchy ? null : HINTS });
    if (touchy) { const p = w.players.find(p => p.ctrl === 'p1'); if (p) { $('tgrab').textContent = w.grab(p, false) || 'หยิบ'; $('tact').textContent = (w.actName(p) || 'พุ่งชน').replace(' (กดค้าง)', ''); } }
  }
  const HINTS = { p1: ['J', 'K'], p2: [',', '.'], pad1: ['A', 'X'], pad2: ['A', 'X'], pad3: ['A', 'X'], pad4: ['A', 'X'] };
  $('recipes').innerHTML = CP.RECIPES.map(r => `<li>${icon('plate:' + [...r.need].sort().join(','), '')}<div><b>${r.name}</b><span>${r.need.map(i => CP.INGS[i].name + (how(i).length ? ` (${how(i).join('+')})` : '')).join(' + ')}</span></div><em>${r.pts}</em></li>`).join('');
  I.initTouch($('zone'), $('knob'), $('tgrab'), $('tact'));
  addEventListener('contextmenu', e => { if (I.active) e.preventDefault(); });
  CP.debug = { view, cfg, start, skip() { count = 0; }, get w() { return w; }, get mode() { return mode; } };
  show('lobby'); drawLobby(); $('load').remove(); requestAnimationFrame(frame);
}
