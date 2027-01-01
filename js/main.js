// หน้าจอ เมนู ลูปเกม
{
  const $ = id => document.getElementById(id), S = CP.audio, I = CP.input, DT = 1 / 120;
  const touchy = matchMedia('(pointer: coarse)').matches;
  const cfg = { slots: [{ animal: 0, ctrl: 'p1' }, { animal: 2, ctrl: 'bot' }, { animal: 5, ctrl: 'bot' }, { animal: 3, ctrl: 'bot' }], map: 0, level: 0, time: 180, mute: false, mode: 'solo', prank: true, bmap: 0, duel: false, squad: false, rest: [], menu: CP.MAPS[0].menu.map(r => CP.RECIPES.indexOf(r)) }; // map = ครัวของโหมดเล่นคนเดียว, bmap + menu = ด่านแบทเทิลที่หัวห้องตั้ง
  try { const s = JSON.parse(localStorage.getItem('kuanpui') || '{}'), all = s.slots ? [...s.slots, ...(s.slots.length === 2 && s.duel && s.rest || [])] : [], ok = all.length === 4 || [2, 8].includes(s.slots ? s.slots.length : 0); // เซฟเก่าเก็บ 4 ที่ แบทเทิล Solo/Duo เก็บ 2-4 ที่ ห้อง 4x4 เก็บ 8 ที่
    if (ok && all.every(a => a && CP.ANIMALS[a.animal]) && CP.MAPS[s.map] && CP.LEVELS[s.level]) Object.assign(cfg, s); } catch (e) { /* ใช้ค่าเริ่มต้น */ }
  cfg.squad = cfg.slots.length === 8; cfg.duel = cfg.slots.length === 2; // ขนาดทีมอ่านจากจำนวนที่นั่ง
  try { if (!['story', 'solo', 'battle'].includes(cfg.mode) || (cfg.mode === 'solo' && !localStorage.getItem('kuanpui-story'))) cfg.mode = 'story'; } catch (e) { cfg.mode = 'story'; } cfg.prank = cfg.prank !== false; if (!CP.MAPS[cfg.bmap]) cfg.bmap = 0; const ids = menu => menu.map(r => CP.RECIPES.indexOf(r)); cfg.menu = ids(CP.cleanMenu(cfg.menu));
  let stars = {}; try { stars = JSON.parse(localStorage.getItem('kuanpui-stars') || '{}') || {}; } catch (e) { /* ยังไม่มีดาว */ }
  let coach = null; const solo = () => !!coach || cfg.mode !== 'battle', tale = () => cfg.mode === 'story', // เนื้อเรื่องกับเล่นอิสระเป็นการเล่นคนเดียวทั้งคู่
     seated = () => coach && coach.duel ? [{ animal: cfg.slots[0].animal, ctrl: 'p1' }, { animal: cfg.slots[1].animal, ctrl: 'bot' }] : solo() ? [{ animal: cfg.slots[0].animal, ctrl: 'p1' }] : cfg.slots; // คนที่ลงเล่นตามโหมด
  let acc = null, ui = null, quest = null, after = null; const openMap = i => CP.OPEN_ALL || ui.story.open(i) || stars[CP.MAPS[i].id] > 0; // ui = หน้าร้านในเนื้อเรื่อง, quest = ภารกิจที่กำลังทำ (CP.MISSIONS)
  // เล่นอิสระสุ่มเมนูทีละไม่กี่จาน: เอาจานที่ไม่ได้เจอนานและยังไม่เคยทำก่อน เล่นจบรอบแล้วจึงเปลี่ยนชุด
  let round = null; const met = {}, rounds = () => { if (!round || round.i !== cfg.map) { const menu = CP.roundMenu(cfg.map, r => (met[r.id] || 0) * 6 + (cooked(r.id) ? 2 : 0)); round = { i: cfg.map, s: CP.focusStage(cfg.map, menu) }; } return round.s; };
  let built = null, qs = null; const stage = () => { if (coach) return coach.map; if (tale()) { if (!quest) return CP.MAPS[ui.story.chapter % CP.MAPS.length]; if (!qs || qs.q !== quest) qs = { q: quest, s: CP.questStage(quest) }; return qs.s; } if (solo()) return rounds(); const k = cfg.bmap + ':' + cfg.menu; if (!built || built.k !== k) { built = CP.buildStage(cfg.bmap, CP.cleanMenu(cfg.menu)); built.k = k; } return built; };
  { const me = Math.max(0, cfg.slots.findIndex(s => s.ctrl === 'p1')); cfg.slots.forEach((s, i) => { s.ctrl = i === me ? 'p1' : 'bot'; }); } // เครื่องละคนเดียว ที่เหลือเป็นบอทหรือเพื่อนจากห้องออนไลน์
  // การควบคุม: เก็บแยกจาก cfg เพราะเป็นของเครื่องนี้ ไม่เกี่ยวกับห้อง
  const ctl = { by: 'auto', stick: 'float', size: 'm', side: 'r', full: 'on', tip: 'auto', cam: '', gfx: 'auto', view: 'near', map: 'off', music: 'm', sfx: 'l', amb: 'm', voice: 'l', talk: 'all', emo: 'on' }; try { const s = JSON.parse(localStorage.getItem('kuanpui-ctl') || '{}'); for (const k in ctl) if (typeof s[k] === 'string') ctl[k] = s[k]; if (!s.view) ctl.cam = ''; } catch (e) { /* ใช้ค่าเริ่มต้น */ }
  document.documentElement.classList.toggle('touchy', touchy); addEventListener('keydown', () => document.documentElement.classList.remove('touchy'), { once: true });
  const onPad = () => ctl.by === 'touch' || (ctl.by !== 'keys' && touchy); // ใช้วงล้อกับปุ่มบนจอไหม
  // เต็มจอ: เข้าเองตั้งแต่กดครั้งแรก กด Esc ออกได้และจะไม่ดึงกลับจนกว่าจะกดปุ่ม  iPhone ไม่มีคำสั่งนี้ ต้องเพิ่มเกมไปที่หน้าจอโฮม
  const doc = document, root = doc.documentElement, isFull = () => !!(doc.fullscreenElement || doc.webkitFullscreenElement), canFull = !!((root.requestFullscreen && doc.fullscreenEnabled) || (root.webkitRequestFullscreen && doc.webkitFullscreenEnabled)), app = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true; let nope = false;
  const grow = async () => { if (!canFull || isFull()) return; try { await (root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen()); } catch (e) { /* เบราว์เซอร์ไม่ยอม เล่นในหน้าต่างต่อได้ */ } }, shrink = () => { if (isFull()) (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc); };
  const save = () => { if (on.role === 'guest') return; try { localStorage.setItem('kuanpui', JSON.stringify({ ...cfg, slots: cfg.slots.map(s => ({ animal: s.animal, ctrl: s.ctrl === 'net' ? 'bot' : s.ctrl })) })); } catch (e) { /* เก็บไม่ได้ก็เล่นต่อได้ */ } };

  const N = CP.net, esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const on = { role: null, link: null, code: '', peers: new Map(), gid: 0, seq: 0, ev: [], sent: 0, mine: -1 }; // สถานะออนไลน์
  const view = new CP.View($('gl'), $('ov')); let mode = 'lobby', w = null, count = 0, late = 0, last = 0, cheer = null, overT = 0, slow = 1; view.setLevel(ctl.gfx);
  const teamOf = i => cfg.duel || (coach && coach.duel) ? i : cfg.squad ? i >> 2 : i >> 1, // Solo ฝั่งละตัว, Duo ฝั่งละสอง, Squad 4x4 ฝั่งละสี่
    ctrlName = c => c === 'p1' ? 'คุณ' : 'AI Player';
  const icon = (k, alt = '') => `<img src="${view.icon(k)}" alt="${alt}" draggable="false">`, need = (i, m) => `ing:${i}:${CP.prepOf(i, m) ? 'chop' : 'raw'}`, svg = n => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const how = (i, m) => CP.prepOf(i, m) || 'หยิบ', chip = m => `<b class="chip" style="background:${CP.METHODS[m].color}">${CP.ico(m)}${CP.METHODS[m].name}</b>`;
  // PAGES = ทุกจานในสารานุกรม รวมเมนูรับเชิญจากเนื้อเรื่อง  MENU = จานที่มีครัวประจำ ใช้ตั้งด่านแบทเทิล  เรียงจากง่ายไปยาก: ดาวก่อน แล้วจำนวนขั้นตอนกับเวลาทำ
  const PAGES = [...CP.RECIPES].sort((a, b) => a.star - b.star || CP.effort(a) - CP.effort(b) || a.pts - b.pts), MENU = PAGES.filter(r => CP.STARTERS.includes(r) || CP.MAPS.some(m => m.menu.includes(r)));
  const pic = id => CP.url(`art/ui/map-${id}.jpg`), bird = (a, t, w = CP.PLAIN) => icon(`animal:${a}:${t}:${w}`);

  const bag = new CP.Bag((() => { try { return JSON.parse(localStorage.getItem('kuanpui-bag') || '{}'); } catch (e) { return {}; } })()); let club; // กระดุม ชุดที่ตัด อีเวนต์
  // เมนูที่เคยทำสำเร็จเอง: เสิร์ฟได้ครั้งแรกแล้วภาพจึงมีสี นับหน้าสูตรจากเนื้อเรื่องด้วย
  const made = new Set(); try { for (const id of JSON.parse(localStorage.getItem('kuanpui-made') || '[]')) if (CP.RECIPES.some(r => r.id === id)) made.add(id); } catch (e) { /* เริ่มใหม่ */ }
  const cooked = id => made.has(id) || !!bag.got['f:' + id] || CP.MISSIONS.some(m => m.kind === 'page' && m.r.id === id && m.n <= ui.story.n);
  const newDish = r => cooked(r.id) && !CP.STARTERS.includes(r) && !bag.got['f:' + r.id]; // ทำได้แล้วแต่ยังไม่ได้เปิดหน้าในสารานุกรม
  const collect = id => { if (made.has(id)) return false; const fresh = !cooked(id); made.add(id); try { localStorage.setItem('kuanpui-made', JSON.stringify([...made])); } catch (e) { /* จำไม่ได้ก็เล่นต่อได้ */ } return fresh; };

  /* ---------- เปลี่ยนหน้าจอ: enter = ไปเลย, go = ไปแล้วจำทางกลับ, back = ย้อนกลับ ---------- */
  const SCR = ['home', 'solo', 'room', 'online', 'league', 'setup', 'pick', 'wear', 'menu', 'fash', 'shelf', 'event', 'mail', 'book', 'help', 'opts', 'rank', 'prof', 'pals', 'acc', 'store', 'gate', 'brief', 'rotate', 'result', 'resto'], LOB = ['lobby', ...SCR.slice(3, -2)]; // LOB = โหมดที่อยู่นอกเกม
  // ล็อกหน้าจอไม่ให้ดับระหว่างเล่นหรืออยู่ในห้อง (Screen Wake Lock) ปลดเมื่อออกไปหน้าจออื่น
  const KEEP = new Set(['hud', 'pause', 'room', 'brief', 'rotate']); let wl = null, wakeScr = 'home';
  const wake = on => { try { if (on && !wl && !document.hidden && navigator.wakeLock) navigator.wakeLock.request('screen').then(s => { wl = s; s.addEventListener('release', () => { wl = null; }); }, () => { /* เบราว์เซอร์ไม่ให้ล็อกก็เล่นได้ */ }); else if (!on && wl) { const s = wl; wl = null; s.release().catch(() => {}); } } catch (e) { /* ไม่รองรับ Wake Lock */ } };
  const show = id => { wakeScr = id; wake(KEEP.has(id)); for (const s of [...SCR, 'hud', 'pause']) $(s).hidden = !(s === id || (s === 'hud' && (id === 'pause' || (id === 'opts' && w)))); };
  let scr = 'home'; const trail = [], here = () => mode === 'lobby' ? scr : mode;
  const mark = e => { const k = e && Object.keys(e.dataset || {})[0]; return !e || e === document.body ? '' : e.id ? '#' + e.id : k ? `[data-${k}="${e.dataset[k]}"]` : ''; };
  const trained = () => !!bag.got['d:duel'], barred = id => ['room', 'online', 'league'].includes(id) && !on.role && !trained(); // ยังไม่ผ่านบทฝึกแบทเทิล เข้าห้องแข่งไม่ได้
  function enter(id, at) {
    if (barred(id)) { drillFirst(() => enter(id)); return; }
    if (id === 'resto') { shop(); return; } if (id === 'home' && gated()) id = 'gate'; if (!on.role && ['home', 'solo', 'online', 'league'].includes(id)) lad = false; if (id === 'online') plaza.load(); if (id === 'league' && !on.role) cfg.mode = 'story';
    if (id !== 'help') $('leaf').textContent = ''; // ออกจากวิธีเล่นแล้วเลิกเล่นคลิป
    if (mode === 'wear' || mode === 'pick') { const a = view.actors[wi]; if (a) a.turn = a.spin = 0; } view.closePreview();
    if (id === 'store') { view.den(true); view.keeperFeel('', true); store.greet(); }
    if (['home', 'solo', 'room'].includes(id)) { mode = 'lobby'; scr = id; trail.length = 0; if (id !== 'home') trail.push(['home', '']); quest = coach = null; if (!on.role) cfg.mode = { room: 'battle', solo: 'solo', home: 'story' }[id]; if (id === 'room') legal(); } else mode = id;
    show(id); drawLobby(); const f = (at && $(id).querySelector(at)) || (id === 'home' && $('gostory')) || $(id).querySelector('.cta:not(:disabled):not([hidden])') || $(id).querySelector('button'); if (f) f.focus({ preventScroll: true });
  }
  const go = id => { if (barred(id)) { drillFirst(() => go(id)); return; } trail.push([here(), mark(document.activeElement)]); enter(id); };
  const back = () => { prof.open(''); if (w && mode !== 'opts' && !$('opts').hidden) { show('pause'); $('optbtn2').focus(); return; } if (here() === 'room' && on.role) { leave(); return; } const [id, at] = trail.pop() || ['home', '']; enter(id, at); };
  $('ui').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if ('back' in d) back(); else if (d.card) { prof.open(d.card); go('prof'); } else if (d.go) { if (d.go === 'prof') prof.open(''); go(d.go); } else if (d.f) openWear(+d.f); else if (d.pick) openPick(+d.pick); else if (d.book) tome.open(d.book); else if (d.r) openBook(PAGES.findIndex(r => r.id === d.r)); });
  $('opts').querySelector('[data-back]').onclick = () => back();

  /* ---------- สูตรที่เปิดแล้ว: หัวห้องตั้งด่านได้เฉพาะจานที่ตัวเองเคยทำ กับสูตรตั้งต้นสี่จาน ---------- */
  const owned = r => CP.OPEN_ALL || CP.STARTERS.includes(r) || cooked(r.id);
  let lad = false;
  const rivals = () => cfg.slots.some(s => s.ctrl === 'net'); // มีผู้เล่นจริงร่วมห้อง จึงห้ามหัวห้องพักเกม

  /* ---------- ห้องรอ: ทุกคนต้องกดพร้อม หัวห้องจึงเริ่มได้ ---------- */
  const netSeats = () => cfg.slots.filter(s => s.ctrl === 'net' && s.peer);
  const seatData = id => (on.peers.get(id) || { data: {} }).data || {};
  const notReady = () => on.role === 'host' ? netSeats().filter(s => seatData(s.peer).rd !== 1) : [];
  const allReady = () => on.role !== 'host' || !netSeats().length || !notReady().length;
  let warnT = 0;
  function drawReady(g) { // ปุ่มพร้อมของผู้เข้าห้อง และสถานะของหัวห้อง
    $('readybtn').hidden = !g || on.mine < 0; $('readybtn').setAttribute('aria-pressed', on.ready ? 'true' : 'false');
    $('readybtn').textContent = on.cf > 0 ? 'ยืนยันพร้อม' : on.ready ? 'พร้อมแล้ว ✓' : 'กดพร้อม';
    $('readybtn').classList.toggle('pulse', !!(on.cf > 0 || (g && !on.ready && Date.now() < warnT)));
    const nr = notReady(), n = netSeats().length;
    $('nudge').hidden = !on.role || on.role !== 'host' || !nr.length;
    $('readynote').hidden = !on.role; $('readynote').textContent = !on.role ? '' : on.role === 'host'
      ? nr.length ? `ยังไม่กดพร้อม ${nr.length}/${n}: ${nr.map(s => s.name || 'เพื่อน').join(', ')}${on.confirm ? ` · อีก ${Math.max(1, Math.ceil((on.confirm.until - performance.now()) / 1000))} วินาที ไม่งั้นเชิญออก` : ''}` : n ? `พร้อมครบ ${n} คน เริ่มได้เลย` : 'ยังไม่มีเพื่อนเข้า'
      : on.cf > 0 ? `ยืนยันพร้อมภายใน ${on.cf} วินาที ไม่งั้นถูกเชิญออก` : on.ready ? 'ส่งพร้อมแล้ว รอหัวห้องเริ่ม' : 'กดพร้อม ให้หัวห้องเริ่มได้';
  }
  // สัญญาณชีพ: หัวห้องส่งสถานะทุก 250 ms ผู้เข้าห้องประกาศตัวทุก 2 วินาที ถึงหน้าจอจะช้าจากภาพ 3D ห้องก็ไม่คิดว่าใครหลุด
  setInterval(() => { if (!on.role || !on.link || busy) return; if (on.role === 'guest') pubGuest(); else pubHost(); }, 250);
  $('readybtn').onclick = () => { if (!guest()) return; on.ready = on.cf > 0 ? true : !on.ready; if (!on.ready) warnT = Date.now() + 6000; S.play('tap'); pubGuest(); drawLobby(); }; // ช่วงยืนยัน กดแล้วคือพร้อมแน่นอน
  $('nudge').onclick = () => { if (on.role !== 'host' || !notReady().length) return; on.nd = { id: (on.nd ? on.nd.id : 0) + 1, by: on.name }; toast('เตือนแล้ว รอเขากดพร้อม'); pubHost(true); drawLobby(); };
  // หัวห้องกดเริ่ม: ทุกคนกดพร้อมแล้วเริ่มทันที  ยังมีคนไม่พร้อมเปิดเวลาให้ 15 วินาที คนที่ยังไม่กดในเวลานั้นถูกเชิญออก
  const CONFIRM = 15000;
  function beginConfirm() {
    if (allReady()) { on.confirm = null; pubHost(true); start(); return; } // ทุกคนกดพร้อมแล้ว ไม่ต้องรอยืนยันซ้ำ
    on.confirm = { until: performance.now() + CONFIRM, nr: notReady().map(s => s.name || 'เพื่อน') };
    toast(`รอ ${on.confirm.nr.join(', ')} กดพร้อม อีก 15 วินาที ไม่งั้นถูกเชิญออก`); pubHost(true); drawLobby();
    clearInterval(on.cft); on.cft = setInterval(() => {
      if (!on.confirm || on.role !== 'host' || w) { clearInterval(on.cft); on.confirm = null; return; }
      if (allReady()) { clearInterval(on.cft); on.confirm = null; toast('ทุกคนพร้อมแล้ว เริ่ม!'); pubHost(true); start(); return; } // คนสุดท้ายกดพร้อมแล้วเริ่มเลย
      if (performance.now() >= on.confirm.until) {
        clearInterval(on.cft); on.confirm = null; const late = [];
        for (const s of netSeats()) if (seatData(s.peer).rd !== 1) { late.push(s.name || 'เพื่อน'); if (on.link && on.link.kick) on.link.kick(s.peer); const r = on.peers.get(s.peer); if (r) r.data.rd = 2; }
        if (late.length) toast(`เชิญ ${late.join(', ')} ออกจากห้อง เพราะไม่ได้ยืนยันในเวลา`); pubHost(true); drawLobby();
        setTimeout(() => { if (on.role === 'host' && !w && !on.confirm) start(); }, 900); return;
      }
      pubHost(true); drawLobby();
    }, 500);
  }

  /* ---------- พักเกม: ต้องให้ทุกคนยอม ยอมไม่ครบใน 8 วินาที = เล่นต่อ ---------- */
  const votes = () => ['host', ...netSeats().map(s => s.peer)];
  function startVote(by) {
    if (on.vote || !on.role || mode !== 'play') return;
    on.vote = { id: (on.voteN = (on.voteN || 0) + 1), by: by || on.name, yes: new Set() };
    toast(`${on.vote.by} ขอพักเกม รอทุกคนยอม 8 วินาที`); $('yepause').hidden = false; pubHost(true);
    let t0 = performance.now();
    clearInterval(on.vt); on.vt = setInterval(() => {
      if (!on.vote || !on.role) { clearInterval(on.vt); on.vote = null; $('yepause').hidden = true; return; }
      if (votes().every(k => on.vote.yes.has(k))) {
        clearInterval(on.vt); on.vote = null; $('yepause').hidden = true; mode = 'pause'; I.reset(); show('pause'); $('resume').focus(); pubHost(true); toast('ทุกคนยอม พักเกม'); return;
      }
      if (performance.now() - t0 > 8000) { clearInterval(on.vt); on.vote = null; $('yepause').hidden = true; pubHost(true); toast('มีคนไม่ได้ยอม พักไม่ได้ เล่นต่อ'); }
    }, 250);
  }
  $('yepause').onclick = () => {
    if (!on.vote) return; if (on.role === 'host') { on.vote.yes.add('host'); } else { on.py = on.vote.id; pubGuest(); }
    $('yepause').hidden = true; toast('ยอมแล้ว รอคนอื่น');
  };
  $('askpause').onclick = () => { // ผู้เข้าห้องขอพัก: ต้องให้หัวห้องและคนอื่นยอม
    if (!guest() || mode !== 'play') return; if (on.pq && Date.now() - on.pq < 10000) { toast('ส่งคำขอแล้ว รอคำตอบ'); return; }
    on.pq = Date.now(); pubGuest(); toast('ส่งคำขอพักแล้ว รอทุกคนยอม'); if (on.menu) $('resume').click();
  }; // ห้องจัดอันดับ: ครัวกับเมนูสุ่มโดยเกม ไม่ใช่หัวห้องเลือก จึงไม่ต้องเปิดสูตรก่อน
  function legal() { if (guest() || lad) return; const now = CP.cleanMenu(cfg.menu), ok = now.filter(owned); if (ok.length === now.length) return; for (const r of [...CP.MAPS[cfg.bmap].menu, ...CP.STARTERS]) if (owned(r) && !ok.includes(r) && !CP.menuOver([...ok, r])) ok.push(r); cfg.menu = ids(ok.length < CP.LIMIT.min ? CP.STARTERS : ok); }

  /* ---------- หน้าแรก เลือกครัว ห้องแข่ง ---------- */
  const guest = () => on.role === 'guest';
  Object.defineProperty(globalThis, '__cp', { get: () => ({ role: on.role, mode, code: on.code, mine: on.mine, left: w && w.left, slots: cfg.slots.map(s => [s.ctrl, s.name || '']), mig: !!mig, link: on.link ? (on.link.relay ? 'relay' : on.link.fallback ? 'fallback' : 'peer') : '' }), configurable: true }); // ให้สคริปต์เทสต์อ่านสถานะ (อ่านอย่างเดียว)
  const rate = r => `<span class="rate" role="img" aria-label="ความยาก ${CP.STARS[r.star]}">${CP.ico('star').repeat(r.star)}</span>`;
  const coins = n => [1, 2, 3].map(i => `<i class="coin${i <= n ? ' got' : ''}"></i>`).join('');
  const seg = (id, list, cur, key) => { $(id).innerHTML = list.map(([v, n]) => `<button data-${key}="${v}" aria-pressed="${v === cur}">${n}</button>`).join(''); };
  const actors = () => { const deal = mode === 'store' && store ? store.cast() : null, L = deal || seated(); view.setActors(L.map((_, i) => { if (!L[i]) return null; const p = mode === 'pick' && i === wi; return { animal: p ? pa : L[i].animal, team: deal ? 0 : teamOf(i), wear: p ? mineWear(pa) : deal ? mineWear(L[i].animal) : wearOf(i) }; })); };
  let closet = {}; try { closet = JSON.parse(localStorage.getItem('kuanpui-wear') || '{}') || {}; } catch (e) { /* ยังไม่เคยแต่ง */ } // ตู้เสื้อผ้า: แต่ละตัวมีชุดของตัวเอง เก็บในเครื่องนี้
  const medals = () => CP.MAPS.reduce((n, m) => n + (+stars[m.id] || 0), 0), mineWear = a => CP.wearCode(CP.wearParse(closet[CP.ANIMALS[a].id]));
  const wearOf = i => { const s = cfg.slots[i]; return !solo() && (s.ctrl === 'net' || (guest() && i !== on.mine)) ? s.wear || CP.PLAIN : mineWear(s.animal); };
  const canWear = i => solo() ? i === 0 : guest() ? i === on.mine : cfg.slots[i].ctrl !== 'net' && !(on.role && cfg.slots[i].ctrl === 'bot');
  const dishes = menu => menu.map(r => `<button data-r="${r.id}" title="${r.name}" aria-label="${r.name}">${icon('plate:' + r.id)}${rate(r)}</button>`).join('');
  const haz = M => { const h = CP.HAZARDS[M.wave ? 'tilt' : M.hazard && M.hazard.type]; return h ? ` ${h[2]}` : ''; };
  const fresh = () => !ui.story.n && !Object.keys(ui.story.seen).length && !medals() && !Object.keys(best).length; // ผู้เล่นใหม่: หน้าแรกมีปุ่มเล่นปุ่มเดียว แตะแล้วเข้าครัวแรกเลย เรื่องราวเล่าหลังเสิร์ฟจานแรก
  const PAINT = {
    home() {
      for (const b of document.querySelectorAll('.ic.net')) b.hidden = !acc.on;
      const s = cfg.slots, a = s[0].animal, face = bird(a, 0); $('heroname').textContent = CP.ANIMALS[a].name; $('pfbtn').innerHTML = face; const Y = ui.story, m = Y.next, neu = fresh(),  k = m && CP.MAPS[m.map]; $('home').classList.toggle('fresh', neu); $('hasacc').hidden = !loginable(); $('hasacc').textContent = neu ? 'มีบัญชีแล้ว' : 'เข้าสู่ระบบ';
      $('gostory').innerHTML = neu ? '<span><b>เริ่มเล่น</b>ทำจานแรกของคุณ</span>' : m ? `<img src="${view.icon('plate:' + m.r.id, 200)}" alt=""><span><b>${Y.n ? 'เล่นต่อ' : 'เนื้อเรื่อง'}</b><small>ภารกิจ ${m.n} ${m.title}</small><i class="qbar" title="${k.name}"><i style="width:${Y.count(m.c) / Y.list(m.c).length * 100}%"></i></i></span>` : `<span><b>ร้านของเรา</b><small>ทำครบทุกภารกิจแล้ว</small></span>`; $('tnet').textContent = neu ? 'มีรหัสห้อง' : 'ออนไลน์'; $('tnets').textContent = neu ? '' : 'เล่นกับเพื่อน';
      $('tsolo').textContent = prize() ? 'ลุ้นชุดใหม่' : 'ทำลายสถิติ'; $('gorank').hidden = neu || !acc.on; $('home').classList.toggle('lg', !$('gorank').hidden);
      const nd = PAGES.filter(newDish).length, nf = club.fresh(), nm = club.unread(); pals.paint(); const dot = n => n ? `<i class="dot">${n > 99 ? '99+' : n}</i>` : ''; club.pill();
      $('homenav').innerHTML = `<button data-pick="0">${face}ตัวละคร</button><button data-f="0">${icon('wear:0:5:0')}แต่งตัว</button><button data-go="shelf">${CP.ico('page', 'pic')}ชั้นหนังสือ${dot(nd + nf)}</button><button data-go="mail">${CP.ico('mail', 'pic')}จดหมาย${dot(nm)}</button>${acc && acc.on ? `<button data-go="store" id="navshop">${CP.ico('shop', 'pic')}ร้านค้า</button>` : ''}`;
    },
    solo() {
      { const x = prize(); $('kprize').hidden = !x; if (x) $('kprize').innerHTML = `${icon(`wear:${x.k}:${x.i}:0`)}<span>อีก ${x.it.need - medals()} เหรียญ<b>ได้${x.it.name}</b></span>`; }
      if (round && round.done) { round = null; view.setMap(stage()); } const M = stage(), st = stars[M.id] || 0, shut = !openMap(cfg.map); $('go').disabled = shut; $('go').textContent = shut ? 'ยังล็อกอยู่' : 'เข้าครัว'; $('kpic').src = pic(M.id); $('kname').textContent = M.name; $('kkind').textContent = M.kitchen; $('knote').textContent = shut ? `จบภารกิจที่${CP.MAPS[cfg.map - 1].name}ในเนื้อเรื่องก่อน` : M.note + (M.wave ? '' : haz(M));
      $('kgoals').innerHTML = M.goals.map((g, i) => `<span><i class="coin big${i < st ? ' got' : ''}"></i><b>${g}</b></span>`).join('') + '<small>คะแนนใน 3 นาที</small>'; $('kmenu').innerHTML = dishes(M.menu) + `<p><b>เมนูรอบนี้</b>อีก ${CP.MAPS[cfg.map].menu.length - M.menu.length} เมนูสลับมารอบหน้า</p>`;
      $('maps').innerHTML = CP.MAPS.map((m, i) => `<button data-m="${i}" aria-pressed="${i === cfg.map}" aria-label="${m.name} ได้ ${stars[m.id] || 0} จาก 3 เหรียญรางวัล${openMap(i) ? '' : ' ยังไม่ปลดล็อก'}" class="${openMap(i) ? '' : 'shut'}"><img src="${pic(m.id)}" alt="" draggable="false">${openMap(i) ? `<span>${coins(stars[m.id] || 0)}</span>` : svg('lock')}</button>`).join('');
      const on = $('maps').children[cfg.map]; if (on.offsetLeft < $('maps').scrollLeft || on.offsetLeft + on.offsetWidth > $('maps').scrollLeft + $('maps').clientWidth) $('maps').scrollLeft = on.offsetLeft - 20;
    },
    room() {
      const M = stage(), g = guest(); $('room').classList.toggle('duel', cfg.duel); $('room').classList.toggle('squad', cfg.squad); $('rsize').hidden = g || lad; const size = cfg.slots.length; [...$('rsize').children].forEach(b => b.setAttribute('aria-pressed', +b.dataset.v * 2 === size)); $('roomt').textContent = lad ? 'ห้องจัดอันดับ' : !on.role ? 'ห้องแข่ง' : on.pub ? 'ห้องสาธารณะ' : g ? 'ห้องของเพื่อน' : 'ห้องของคุณ'; $('invite').hidden = !!on.role; pals.paint(); $('roomemo').hidden = !on.role; chat.paint(); $('copyroom').hidden = !on.role; $('rcode').textContent = on.code;
      $('seats').innerHTML = cfg.slots.map((s, i) => {
        const a = CP.ANIMALS[s.animal], open = on.role && s.ctrl === 'bot', mine = canWear(i), boss = on.role && (g ? !s.peer && !open : s.ctrl === 'p1');
        const who = open ? (g ? 'ย้ายมานั่งตรงนี้' : 'รอคนเข้า') : (g ? (i === on.mine ? 'คุณ' : s.name) : s.ctrl === 'net' ? s.name : ctrlName(s.ctrl)) + (boss ? ' · หัวห้อง' : '');
        return `<div class="seat t${teamOf(i)}">${open ? `<button class="sit" data-sit="${i}" aria-label="${g ? 'นั่งตรงนี้' : 'ชวนเพื่อนมานั่งตรงนี้'}">${svg('exit')}</button>` : `<i class="spot" data-i="${i}"></i>`}<div class="name">${mine ? `<button data-pick="${i}" aria-label="เปลี่ยนตัวละคร">${svg('swap')}</button>` : ''}<button class="who" ${s.ctrl === 'net' && s.card ? `data-card="${s.card}" aria-label="ดูโปรไฟล์ ${esc(s.name)}"` : `data-c="${i}" ${(g && !open) || (!g && s.ctrl === 'net') ? 'disabled' : ''}`}><b>${open ? (g ? 'ที่ว่าง · แตะย้าย' : 'ที่ว่าง') : a.name}</b><small>${s.ctrl !== 'bot' && (s.ctrl === 'net' ? s.mic : chat.on) ? CP.ico('mic') : ''}${esc(who)}</small></button>${mine ? `<button data-f="${i}" aria-label="แต่งตัว ${a.name}">${svg('wear')}</button>` : ''}</div></div>`;
      }).join('');
      $('rpic').src = pic(CP.MAPS[cfg.bmap].id); $('rmap').textContent = M.name + (!acc.on ? '' : counted() ? ' · จัดอันดับ' : ranked() && on.role ? ' · จัดอันดับเมื่อคนครบ' : ' · ไม่จัดอันดับ'); $('rset').textContent = `${cfg.time / 60} นาที${on.role ? '' : ` · AI ${CP.LEVELS[cfg.level].name}`}${cfg.prank ? ' · แกล้งกันได้' : ''}`; $('rmenu').innerHTML = dishes(M.menu);
      $('setbtn').hidden = g || lad; $('gob').disabled = g; $('gob').textContent = g ? (on.mine < 0 ? 'ที่นั่งเต็ม กำลังดู' : 'รอหัวห้องเริ่ม') : 'เริ่มแข่ง!';
      drawReady(g); plaza.wait();
    },
    rank: () => drawRank(), prof: () => prof.draw(), pals: () => pals.draw(), acc: () => drawAcc(), store: () => store.draw(), gate: () => drawGate(), book: () => tome.draw(), shelf: () => tome.shelf(), brief: () => drawBrief(), setup: () => drawSetup(), pick: () => drawPick(), wear: () => drawWear(), opts: () => drawOpts(), help: () => drawHelp(), menu: () => drawMenu(), fash: () => club.fash(), event: () => club.event(), mail: () => club.mail(), online: () => { drawCode(); plaza.draw(); }, league: () => plaza.league(),
  };
  function paint() {
    if ((mode === 'wear' || mode === 'pick') && !canWear(wi)) { back(); return; }
    for (const e of document.querySelectorAll('[data-medals]')) e.textContent = medals(); for (const e of document.querySelectorAll('[data-medalmax]')) e.textContent = CP.MAPS.length * 3;
    if (PAINT[here()]) PAINT[here()]();
  }
  function drawLobby() { rightful(); $('coinbtn').hidden = !acc || !acc.on; if (acc) { for (const e of document.querySelectorAll('[data-coins]')) e.textContent = acc.wallet.coins.toLocaleString('en-US'); $('nick').readOnly = !!acc.me; if (acc.me) $('nick').value = acc.me.name; } if (mode !== 'result') view.setMap(stage()); actors(); save(); paint(); }
  $('gostory').onclick = () => { if (fresh()) { cfg.mode = 'story'; cook(CP.MISSIONS[0]); } else shop(true); }; $('gosolo').onclick = () => enter('solo'); $('gobattle').onclick = () => enter('room'); $('onbtn').onclick = $('invite').onclick = () => go('online');
  $('solo').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; cfg.map = +b.dataset.m; drawLobby(); $('maps').children[cfg.map].focus({ preventScroll: true }); });
  $('room').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, i = +(d.c ?? d.sit); if (!d.c && !d.sit) return;
    if (guest()) { on.w = [on.w[0] + 1, i]; pubGuest(); return; } if (d.sit) { if (pals.live) go('pals'); else share(); return; }
    const me = cfg.slots.findIndex(s => s.ctrl === 'p1'); if (i === me || cfg.slots[i].ctrl !== 'bot') return; [cfg.slots[me], cfg.slots[i]] = [cfg.slots[i], cfg.slots[me]]; // ย้ายไปนั่งตรงนั้นพร้อมตัวละคร
    drawLobby(); view.hop(i); const f = document.querySelector(`[data-c="${i}"]`); if (f) f.focus();
  });
  // สลับขนาดทีม Solo (ฝั่งละ 1) / Duo (ฝั่งละ 2) / Squad (ฝั่งละ 4)  คนที่นั่งอยู่แล้วไม่โดนเตะ คนเกินจะถูกย้ายไปฝั่งที่มีคนว่างน้อยสุด
  const squadMap = () => CP.MAPS.findIndex(m => m.squad);
  function setSize(n) {
    if (guest()) return; if (n * 2 === cfg.slots.length) return; // n = คนต่อฝั่ง  ที่นั่งรวม 2n (Solo 2, Duo 4, 4x4 8)
    if (n === 1 && cfg.slots.filter(s => s.ctrl !== 'bot').length > 2) { toast('ในห้องมีเกิน 2 คน สลับเป็น Solo ไม่ได้'); return; }
    const F = squadMap(); if (n === 4 && F < 0) return;
    const team = i => n === 1 ? i : n === 4 ? i >> 2 : i >> 1, humans = cfg.slots.filter(s => s.ctrl !== 'bot'), used = new Set(), take = a => { const i = a != null ? a : CP.ANIMALS.findIndex((x, k) => !x.set && !used.has(k)); used.add(i); return i; };
    const slots = Array.from({ length: n * 2 }, (_, i) => ({ animal: -1, ctrl: 'bot' })), free = slots.map((_, i) => i), placed = [];
    // คนจริงที่ลงอยู่ยังอยู่ฝั่งเดิม (หรือที่นั่งแรกที่ว่าง) ส่วนที่เหลือเป็นบอท  ตัวละครไม่ซ้ำกัน
    for (const h of humans) { const at = free.find(k => team(k) === team(cfg.slots.indexOf(h))) ?? free[0]; if (at === undefined) continue; free.splice(free.indexOf(at), 1); slots[at] = { ...h }; placed.push(h); }
    for (const s of slots) s.animal = take(s.animal >= 0 ? s.animal : null);
    cfg.slots = slots; cfg.rest = humans.filter(h => !placed.includes(h)).map(s => ({ animal: s.animal, ctrl: 'bot' }));
    cfg.duel = n === 1; cfg.squad = n === 4; round = null;
    if (n === 4 && F >= 0) { cfg.bmap = F; cfg.menu = ids(CP.rollMenu(Math.random, CP.MAPS[F].menu.filter(r => CP.OPEN_ALL || CP.STARTERS.includes(r)))); if (cfg.menu.length < CP.LIMIT.min) cfg.menu = ids(CP.MAPS[F].menu); } // ครัวใหญ่ใช้เมนูประจำครัว
    drawLobby(); const b = [...$('rsize').children].find(b => +b.dataset.v === n); if (b) b.focus({ preventScroll: true });
  }
  function setDuel(yes) { setSize(yes ? 1 : 2); }

  $('rsize').onclick = e => { const b = e.target.closest('button'); if (b) setSize(+b.dataset.v || 2); };
  $('setbtn').onclick = () => openSetup();
  // เสียง: ปุ่มทุกปุ่มมีเสียงตามหน้าที่ เพลงกับเสียงบรรยากาศเปลี่ยนตามหน้าจอ
  const LOUD = { off: 0, s: 0.3, m: 0.65, l: 1 }, scape = CP.Soundscape({ S, view, flash: $('bolt') }), sound = () => { for (const k of ['music', 'sfx', 'amb']) S.vol(k, LOUD[ctl[k]] ?? 0.65); }; sound(); S.mute(cfg.mute);
  const solist = () => { if (!w) return null; const L = guest() ? [w.players[on.mine]] : w.players.filter(p => p.ctrl !== 'bot' && p.ctrl !== 'net'); return L.length === 1 && L[0] ? L[0] : null; }; // คนเล่นบนเครื่องนี้ ถ้ามีคนเดียวเสียงจะยึดตำแหน่งนั้น
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && !b.closest('#touch')) scape.click(b); }, true);
  const hear = dt => scape.frame(dt, { screen: mode === 'resto' ? 'shop' : mode === 'pause' ? 'play' : ['play', 'count', 'over', 'result'].includes(mode) || !w ? mode : 'play', w, map: CP.MAPS[solo() ? cfg.map : cfg.bmap].id, me: solist(), shop: ui.story.at, board: !$('qboard').hidden, paused: mode === 'pause' || on.menu || on.hm === 'pause' });

  /* ---------- เลือกตัวละคร ---------- */
  let wi = 0, wc = 0, pa = 0; // ตัวที่กำลังแต่งหรือเปลี่ยน, ช่องแต่งตัวที่เลือกอยู่, ตัวละครที่กำลังดู
  const BIO = { cat: 'วิ่งไว ทำได้ทุกอย่าง เล่นง่าย', shiba: 'เก่งเท่ากันทุกด้าน เหมาะกับมือใหม่', panda: 'ตัวหนัก ชนแรง ล้มยาก', rabbit: 'วิ่งเร็วที่สุด แต่โดนชนแล้วมึนง่าย', duck: 'ของบนเตาสุกไวกว่าใคร', croc: 'พุ่งชนได้เจ็บ', capy: 'หั่นไวที่สุดในก๊วน', elephant: 'แรงเยอะ อึด ล้มยากสุด',
    fox: 'วิ่งเร็วกว่าใคร พุ่งไกล แต่ตัวเบา', redpanda: 'หั่นไว เดินไว งานเตรียมของไม่มีค้าง', koala: 'ไม่รีบ แต่หั่นกับเฝ้าเตาเก่งมาก', tiger: 'เก่งแทบทุกด้าน ชนก็แรง', penguin: 'ของบนเตาสุกไวที่สุด', pig: 'พุ่งชนเจ็บ ล้มยาก แถมทำอาหารไว', cow: 'ล้มยากที่สุดในก๊วน', monkey: 'หั่นไวที่สุดในเกม มือเท้าคล่อง' };
  const allOwn = () => CP.fullOwn(acc ? acc.wallet.own : {}, ui ? ui.story.n : 0), mineOK = a => CP.ownsAnimal(allOwn(), a), spare = () => CP.ANIMALS.findIndex((a, i) => !a.set && !cfg.slots.some(s => s.animal === i)); // ตัวชุด 2 ใช้ได้เฉพาะเจ้าของ บอทกับคนมาใหม่ได้ตัวชุดแรก
  function rightful() { if (!acc || !ui || !acc.on || guest()) return; for (const s of cfg.slots) if ((s.ctrl === 'p1' || s.ctrl === 'bot') && !mineOK(s.animal)) { s.animal = spare(); save(); } } // คนที่ออกจากห้องทิ้งตัวไว้ให้บอท
  const taken = a => !solo() && cfg.slots.some((s, k) => k !== wi && s.animal === a && s.ctrl !== 'bot'); // คนอื่นใช้อยู่ ส่วนตัวของบอทสลับกันได้
  function take(i, a) { const j = cfg.slots.findIndex((s, k) => k !== i && s.animal === a); if (j >= 0) { if (!solo() && cfg.slots[j].ctrl !== 'bot') return false; const old = cfg.slots[i].animal; cfg.slots[j].animal = CP.ANIMALS[old].set ? spare() : old; } cfg.slots[i].animal = a; return true; }
  function openPick(i) { if (!canWear(i)) return; wi = i; pa = cfg.slots[i].animal; go('pick'); }
  // กราฟห้าเหลี่ยมค่าประจำตัว เทียบกันในก๊วน: ริมในสุด = น้อยสุด ขอบนอก = มากสุด  เปลี่ยนตัวแล้วทรงค่อย ๆ เปลี่ยน
  let shape = CP.STATS.map(() => 0), morph = 0;
  function radar(A) {
    const R = 58, at = (i, k) => { const a = (i * 72 - 90) * Math.PI / 180; return [105 + Math.cos(a) * R * k, 86 + Math.sin(a) * R * k]; }, ring = k => CP.STATS.map((_, i) => at(i, k).map(v => v.toFixed(1)).join()).join(' ');
    const to = CP.STATS.map(([k]) => { const all = CP.ANIMALS.map(a => a[k]), lo = Math.min(...all); return 0.2 + 0.8 * (A[k] - lo) / (Math.max(...all) - lo); }), lv = to.map(v => Math.round(v * 5)), best = Math.max(...to), from = shape, t0 = performance.now(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('radar').setAttribute('aria-label', 'ค่าประจำตัวเต็ม 5: ' + CP.STATS.map(([, n], i) => `${n} ${lv[i]}`).join(' '));
    $('radar').innerHTML = [1, 0.8, 0.6, 0.4, 0.2].map(k => `<polygon class="ring" points="${ring(k)}"/>`).join('') + CP.STATS.map((_, i) => { const [x, y] = at(i, 1); return `<path class="spoke" d="M105 86L${x} ${y}"/>`; }).join('') + '<polygon class="shape"/>' + CP.STATS.map(([, n], i) => { const [x, y] = at(i, 1), dx = [0, 7, 6, -6, -7][i], dy = [-8, 2, 16, 16, 2][i]; return `<circle r="3.4"/><text class="${to[i] === best ? 'top' : ''}" x="${x + dx}" y="${y + dy}" text-anchor="${['middle', 'start', 'start', 'end', 'end'][i]}">${n} <tspan>${lv[i]}</tspan></text>`; }).join('');
    const poly = $('radar').querySelector('.shape'), dots = $('radar').querySelectorAll('circle'), id = ++morph;
    (function go() { if (id !== morph) return; const t = still ? 1 : Math.min(1, (performance.now() - t0) / 260), e = 1 - (1 - t) ** 3; shape = to.map((v, i) => from[i] + (v - from[i]) * e); const P = shape.map((v, i) => at(i, v)); poly.setAttribute('points', P.map(q => q.join()).join(' ')); dots.forEach((d, i) => { d.setAttribute('cx', P[i][0]); d.setAttribute('cy', P[i][1]); }); if (t < 1) requestAnimationFrame(go); })();
  }
  function drawPick() {
    const A = CP.ANIMALS[pa];
    const top = $('pgrid').scrollTop; $('pgrid').innerHTML = CP.ANIMALS.map((a, i) => `<button data-n="${i}" aria-pressed="${i === pa}" class="${mineOK(i) ? '' : 'off'}" ${taken(i) ? 'disabled' : ''}>${bird(i, teamOf(wi))}<b>${a.name}</b>${mineOK(i) ? '' : `<em>${CP.ico('paw')}${CP.shopItem('a:' + a.id).price}</em>`}</button>`).join(''); $('pgrid').scrollTop = top;
    $('pok').textContent = mineOK(pa) ? 'เลือก' : 'ดูในร้านค้า'; $('pwear').disabled = !mineOK(pa); { const e = $('pgrid').children[pa], g = $('pgrid'); if (e.offsetTop < g.scrollTop || e.offsetTop + e.offsetHeight > g.scrollTop + g.clientHeight) g.scrollTop = e.offsetTop - 8; }
    if (!$('radar')) $('pinfo').innerHTML = '<h3></h3><svg id="radar" viewBox="0 0 210 164" role="img"></svg><p class="bio"></p><small class="even">ในแบทเทิล ทุกตัวพลังรวมเท่ากัน</small>';
    $('pinfo').querySelector('h3').innerHTML = `${A.name} <small>${A.kind}</small>`; $('pinfo').querySelector('.bio').textContent = mineOK(pa) ? BIO[A.id] || '' : `ฟรีเมื่อผ่านภารกิจ ${CP.shopItem('a:' + A.id).free}`; radar(A); 
  }
  $('pgrid').onclick = e => { const b = e.target.closest('button'); if (!b) return; pa = +b.dataset.n; scape.voice(pa); actors(); drawPick(); view.hop(wi); $('pgrid').children[pa].focus({ preventScroll: true }); };
  function choose() { if (!mineOK(pa)) return false; if (pa === cfg.slots[wi].animal) return true; if (guest()) { on.c = [on.c[0] + 1, pa]; pubGuest(); return true; } if (!take(wi, pa)) { toast('มีคนใช้ตัวนี้อยู่'); return false; } save(); return true; }
  $('pok').onclick = () => { if (!mineOK(pa)) { store.open('a:' + CP.ANIMALS[pa].id); go('store'); return; } if (choose()) back(); };
  $('pwear').onclick = () => { if (guest() ? pa === cfg.slots[wi].animal : choose()) openWear(wi); else toast('เลือกตัวนี้ก่อน'); };

  /* ---------- ห้องแต่งตัว: ช่องสวมใส่รอบตัวละคร + ตู้เสื้อผ้า ---------- */
  const wIcon = (c, i, t, a) => { const it = CP.WEAR[c].items[i]; return it.id === 'none' ? '<i class="nil"></i>' : icon(it.id === 'own' ? `wear:0:0:${a}` : `wear:${c}:${i}:${t}`); };
  function drawWear(msg) {
    const A = cfg.slots[wi].animal, v = CP.wearParse(mineWear(A)), all = CP.WEAR[wc].items, t = v[4 + wc], cur = all[v[wc]];
    CP.WEAR.forEach((c, k) => { const it = c.items[v[k]], b = $('wslot' + k); b.className = `wslot r${CP.wearRank(it)}${it.id === 'none' ? ' bare' : ''}`; b.setAttribute('aria-pressed', k === wc); b.innerHTML = `<b>${c.name}</b>${wIcon(k, v[k], v[4 + k], A)}<span>${it.id === 'none' ? 'ว่าง' : it.name}</span>`; });
    $('wtabs').innerHTML = CP.WEAR.map((c, k) => `<button data-s="${k}" aria-pressed="${k === wc}">${c.name}</button>`).join('') + `<span>${all.filter((it, i) => club.has(wc, i)).length} ชิ้น</span>`; club.tally();
    $('wgrid').innerHTML = all.map((it, i) => club.has(wc, i) ? `<button data-w="${i}" class="r${CP.wearRank(it)}" aria-pressed="${i === v[wc]}" aria-label="${it.name}${it.fixed ? '' : ` ระดับ ${CP.RANKS[CP.wearRank(it)]}`}">${wIcon(wc, i, 0, A)}<span>${it.name}</span>${it.fixed ? '' : `<b class="rk">${CP.RANKS[CP.wearRank(it)]}</b>`}</button>` : '').join('') + `<button data-go="fash" class="more">${CP.ico('page')}<span>หาชุดเพิ่ม</span></button>`;
    $('wdye').innerHTML = CP.TINTS.map(([c, n], i) => `<button data-t="${i}" aria-label="${n}" title="${n}" aria-pressed="${i === t}" ${cur.fixed ? 'disabled' : ''} style="--dye:${c || cur.c || '#d9c9b0'}"></button>`).join('');
    $('wmsg').textContent = msg || ''; $('wmsg').hidden = !msg;
  }
  function setWear(v, msg) { closet[CP.ANIMALS[cfg.slots[wi].animal].id] = CP.wearCode(v); try { localStorage.setItem('kuanpui-wear', JSON.stringify(closet)); } catch (e) { /* ไม่จำก็ใส่ได้ */ } acc.saved(); actors(); drawWear(msg); if (guest()) pubGuest(); }
  function face(c) { const a = view.actors[wi]; if (a) { a.spin = 0; a.turn = c === 3 ? 2.6 : 0; } } // ช่องหลัง: หันหลังให้ดู
  function openWear(i, c = 0) { if (!canWear(i)) return; wi = i; wc = c; go('wear'); face(c); $('wgrid').scrollTop = 0; }
  $('wear').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || mode !== 'wear') return; const d = b.dataset, A = cfg.slots[wi].animal, v = CP.wearParse(mineWear(A));
    if (d.s) { wc = +d.s; face(wc); drawWear(); $('wgrid').scrollTop = 0; if (!b.isConnected) $('wtabs').children[wc].focus(); }
    else if (d.w) { const i = +d.w; if (!club.has(wc, i)) return; v[wc] = i === v[wc] ? CP.WEAR[wc].items.findIndex(x => x.id === 'none') : i; setWear(v); view.hop(wi); $('wgrid').querySelector(`[data-w="${i}"]`).focus({ preventScroll: true }); }
    else if (d.t) { v[4 + wc] = +d.t; setWear(v); $('wdye').children[+d.t].focus({ preventScroll: true }); }
    else if (b.id === 'wroll') { setWear(CP.wearParse(CP.wearRoll(club.has))); view.hop(wi); }
    else if (b.id === 'wbare') setWear(CP.wearParse(CP.PLAIN)); else if (b.id === 'wok') back();
  });

  /* ---------- ตั้งค่า ---------- */
  const OPTS = [['gfx', 'ความละเอียด', [['auto', 'ออโต้'], ['0', 'สูงสุด'], ['1', 'สูง'], ['2', 'กลาง'], ['3', 'ต่ำ'], ['4', 'ต่ำสุด']]], ['mute', 'เสียงทั้งหมด', [['on', 'เปิด'], ['off', 'ปิด']]], ...[['music', 'เพลง'], ['sfx', 'เสียงเอฟเฟกต์'], ['amb', 'เสียงธรรมชาติ']].map(([k, t]) => [k, t, [['off', 'ปิด'], ['s', 'เบา'], ['m', 'กลาง'], ['l', 'ดัง']]]), ['voice', 'เสียงพูดของเพื่อน', [['off', 'ปิด'], ['s', 'เบา'], ['m', 'กลาง'], ['l', 'ดัง']]], ['talk', 'เปิดไมค์แล้วใครได้ยิน', [['all', 'ทุกคน'], ['team', 'ทีมเดียวกัน']]], ['emo', 'อีโมจิของเพื่อน', [['on', 'แสดง'], ['off', 'ซ่อน']]], ['view', 'มุมกล้อง', [['near', 'บุคคลที่สาม'], ['wide', 'เห็นทั้งครัว']]], ['map', 'แผนที่ย่อ', [['off', 'ปิด'], ['on', 'เปิด']]], ['by', 'การควบคุม', [['auto', 'อัตโนมัติ'], ['touch', 'ปุ่มบนจอ'], ['keys', 'คีย์บอร์ด']]], ['stick', 'วงล้อเดิน', [['float', 'ตามนิ้ว'], ['fixed', 'อยู่กับที่']]], ['size', 'ขนาดปุ่ม', [['s', 'เล็ก'], ['m', 'กลาง'], ['l', 'ใหญ่']]], ['side', 'ปุ่มกดอยู่ฝั่ง', [['l', 'ซ้าย'], ['r', 'ขวา']]], ['tip', 'ตัวช่วยชี้ทาง', [['auto', 'อัตโนมัติ'], ['on', 'เปิดตลอด'], ['off', 'ปิด']]], ['full', 'เต็มจอ', [['on', 'เปิด'], ['off', 'ปิด']]]];
  const optVal = k => k === 'mute' ? (cfg.mute ? 'off' : 'on') : ctl[k];
  function lens() { // มุมบุคคลที่สามตามตัวละครของเครื่องนี้ กล้องของใครของมัน
    const me = w ? w.players.filter(p => p.ctrl !== 'bot' && p.ctrl !== 'net') : [], b = $('viewbtn'), near = ctl.view === 'near'; view.near = near; view.mine = me.length === 1 ? me[0].team : -1; b.hidden = !me.length; $('cambtn').hidden = !(near && me.length === 1 || orbit.moved); b.setAttribute('aria-pressed', near); b.setAttribute('aria-label', near ? 'เปลี่ยนเป็นมุมเห็นทั้งครัว' : 'เปลี่ยนเป็นมุมบุคคลที่สาม'); $('map').hidden = !(view.mapOn = !!w && ctl.map === 'on');
  }
  function setLens(v) { ctl.view = v; orbit.reset(); lens(); }
  function pads() { // วงล้อกับปุ่มสกิลตามที่ตั้งไว้
    $('playemo').hidden = !w || solo() || !!coach || !!quest; chat.paint(); const t = $('touch'), use = onPad(); t.hidden = !(use && w && (guest() ? on.mine >= 0 : seated().some(s => s.ctrl === 'p1'))); t.className = `z-${ctl.size}${ctl.side === 'l' ? ' flip' : ''}`; $('hud').classList.toggle('pads', !t.hidden); I.mouse = !use; I.float = ctl.stick !== 'fixed'; lens();
  }
  function drawOpts() { $('opthelp').hidden = !!w;
    $('optrows').innerHTML = OPTS.map(([k, t, vs]) => { const off = (['stick', 'size', 'side'].includes(k) && !onPad()) || (k === 'full' && !canFull); return `<div class="optrow${off ? ' off' : ''}"><b>${t}</b><div class="seg" role="group" aria-label="${t}">${vs.map(([v, n]) => `<button data-k="${k}" data-v="${v}" ${off ? 'disabled' : ''} aria-pressed="${v === optVal(k)}">${n}</button>`).join('')}</div></div>`; }).join('');
    $('optres').textContent = `ภาพ ${view.r.domElement.width} × ${view.r.domElement.height}${ctl.gfx === 'auto' ? ' ปรับตามเครื่องนี้' : ''}`;
    $('optres').previousElementSibling.textContent = onPad() ? 'ตัวอย่างบนจอ' : touchy ? 'ต้องต่อคีย์บอร์ดกับเมาส์ก่อน' : 'WASD เดิน คลิกซ้ายหยิบ คลิกขวาสับ'; $('optpic').className = onPad() ? `z-${ctl.size}${ctl.side === 'l' ? ' flip' : ''}` : 'keys';
  }
  // ปุ่มเต็มจอ
  const fullIcon = () => { for (const b of doc.querySelectorAll('[data-full]')) { b.hidden = !canFull || app; b.setAttribute('aria-label', isFull() ? 'ออกจากเต็มจอ' : 'เต็มจอ'); b.querySelector('use').setAttribute('href', isFull() ? '#i-small' : '#i-full'); } };
  for (const b of doc.querySelectorAll('[data-full]')) b.onclick = () => { if (isFull()) { nope = true; shrink(); } else { nope = false; grow(); } };
  for (const n of ['fullscreenchange', 'webkitfullscreenchange']) doc.addEventListener(n, () => { if (!isFull()) nope = true; fullIcon(); view.resize(); }); fullIcon();
  addEventListener('click', e => { if (canFull && !app && !nope && ctl.full === 'on' && !isFull() && !(e.target.closest && e.target.closest('[data-full],input,a,[data-k=full]'))) grow(); }, true);
  if (!canFull && !app && touchy) { const t = $('fulltip'); t.hidden = false; }
  $('train').onclick = () => topic === 'cook' ? practice() : topic === 'battle' ? drill() : go(acc.on ? 'league' : 'room'); $('rklist').addEventListener('click', e => { if (e.target.closest('[data-gd]')) howTo('rank'); }); $('optbtn2').onclick = () => { show('opts'); drawOpts(); };
  $('optrows').onclick = e => { const b = e.target.closest('button'); if (!b) return; const { k, v } = b.dataset; if (k === 'mute') { cfg.mute = v === 'off'; S.mute(cfg.mute); save(); } else { ctl[k] = v; try { localStorage.setItem('kuanpui-ctl', JSON.stringify(ctl)); } catch (e) { /* ไม่จำก็ได้ */ } } if (k === 'full') { nope = false; if (v === 'on') grow(); else shrink(); } if (k === 'gfx') view.setLevel(v); if (['music', 'sfx', 'amb'].includes(k)) { sound(); if (k !== 'music') S.play(k === 'sfx' ? 'cooked' : 'bird', { gain: k === 'amb' ? 1.6 : 1 }); } if (k === 'view') setLens(v); if (['voice', 'mute'].includes(k)) chat.tune(); if (k === 'talk') chat.sync(); pads(); drawOpts(); $('optrows').querySelector(`[data-k="${k}"][data-v="${v}"]`).focus(); };

  /* ---------- วิธีเล่น ---------- */
  const slowly = matchMedia('(prefers-reduced-motion:reduce)');
  const clip = n => `<video src="${CP.url(`art/ui/how/${n}.mp4`)}" poster="${CP.url(`art/ui/how/${n}.webp`)}" muted loop playsinline ${slowly.matches ? 'controls' : 'autoplay'} preload="auto" disablepictureinpicture draggable="false"></video>`, still = n => `<img src="${CP.url(`art/ui/how/${n}.webp`)}" alt="" draggable="false">`; // คลิปกับภาพจากเกมจริง อัดด้วย tools/clips.js
  const PRESS = { // ปุ่มที่ใช้ในการ์ด: รูป ชื่อบนจอสัมผัส ปุ่มบนคีย์บอร์ดกับเมาส์
    walk: ['turn', 'ลากวงล้อเพื่อเดิน', 'W A S D หรือลูกศร'], cam: ['turn', 'ลากบนฉากเพื่อหมุน', 'ขยับเมาส์ หรือ Q E'],
    grab: ['grab', 'ปุ่มหยิบ วาง', 'คลิกซ้าย หรือ F'], act: ['knife', 'ปุ่มสับ ทำ (กดค้าง)', 'คลิกขวาค้าง หรือ G ค้าง'], dash: ['dash', 'ปุ่มพุ่ง', 'คลิกขวาตอนมือว่าง'], prank: ['prank', 'ปุ่มแกล้ง', 'R'],
  };
  const GUIDE = { // คู่มือแยกเรื่อง ใบละหนึ่งขั้น: [ต้องทำอะไร, ทำยังไง, ภาพ, ปุ่มที่ใช้]
    cook: ['ทำอาหาร', () => [
      ['ดูออร์เดอร์', 'ด้านบนบอกว่าใช้อะไรบ้าง ดูแล้วเดินไปที่ลัง', clip('walk'), 'walk'],
      ['หมุนกล้องรอบตัว', 'กล้องหันทางไหน กดเดินหน้าก็ไปทางนั้น', clip('look'), 'view'],
      ['หยิบของ', 'ยืนหน้าลังแล้วกดหยิบ ถือได้ทีละชิ้น', clip('grab'), 'grab'],
      ['เตรียมบนเขียง', 'วางของบนเขียง แล้วกดค้างจนเสร็จ นวดแป้งกับรีดเส้นก็ทำแบบนี้', clip('chop'), 'act'],
      ['หุงข้าว ทอดไข่', 'ใส่ข้าวในหม้อหุง ใส่ไข่ในกระทะเล็ก แล้วไปทำอย่างอื่นรอ', clip('rice'), 'grab'],
      ['ขึ้นเตา', 'ใส่ของให้ครบ แล้วกดค้างหน้าเตา จะสุกไวขึ้น', clip('stove'), 'act'],
      ['ปรุงรส', 'เหนือเตาขึ้นขวดไหน ไปหยิบขวดนั้นจากชั้นมาใส่', clip('taste'), 'grab'],
      ['ตักแล้วเสิร์ฟ', 'รีบหยิบภาชนะมาตักก่อนไหม้ แล้วส่งที่ช่องสีทีมเรา', clip('serve'), 'grab']]],
    battle: ['แบทเทิล', () => [
      ['จัดทีม', 'เลือก Solo (ฝั่งละคน) หรือ Duo (ฝั่งละสองคน) แล้วแตะที่นั่งที่อยากเล่น', still('team')],
      ['ทำแต้ม', 'ส่งอาหารที่ช่องสีทีมเรา หมดเวลาใครคะแนนเยอะกว่าชนะ', clip('score'), 'grab'],
      ['พุ่งชน', 'หันหาคู่แข่งแล้วกดพุ่ง ของในมือเขาจะหล่น', clip('bump'), 'dash'],
      ['แกล้ง', 'เกจเต็มแล้วกดได้เลย จะได้แกล้งแบบไหนต้องลุ้น', clip('prank'), 'prank'],
      ['หลบ', 'อย่าเพิ่งรีบ รอของเกือบถึงตัวค่อยกดพุ่ง', clip('dodge'), 'dash'],
      ['เร่งท้ายเกม', `ทำจานรอไว้ เหลือ ${CP.RUSH} วินาทีค่อยส่ง ได้คะแนน x2`, clip('rush'), 'grab']]],
    rank: ['จัดอันดับ', () => [
      ['หาคู่แข่ง', 'กดแข่งจัดอันดับแล้วหาคู่ ตาที่มีคนจริงครบถึงจะนับดาว', still('ranked')],
      ['เก็บดาว', 'ชนะได้ 1 ดาว แพ้หรือออกกลางเกมเสีย 1 ดาว ครบ 3 ดาวเลื่อนขั้น', still('star')],
      ['คนไม่ครบก็เล่นได้', 'ให้ AI Player มาลงแทนได้ แต่ตานั้นไม่จัดอันดับ', still('bot')],
      ['ชนะให้ติดกัน', 'ตาที่ 3 เป็นต้นไปได้เพิ่มตาละ 1 ดาว จนถึงขั้นหัวหน้าเตา', still('streak')],
      ['ไปแข่งกับคนจริง', 'ส่งรหัสชวนเพื่อนมาแข่งก็นับดาว ขอแค่ใช้เมนูประจำครัวและเล่น 3 นาที คู่เดิมนับวันละ 3 ตา', still('online')],
      ['ไต่ก่อนสิ้นเดือน', 'ขึ้นเดือนใหม่ทุกคนลดหนึ่งขั้น', still('ladder')]]],
  };
  const TOPICS = Object.keys(GUIDE), thai = t => window.Intl && Intl.Segmenter ? [...new Intl.Segmenter('th', { granularity: 'word' }).segment(t)].map(x => esc(x.segment)).join('<wbr>') : esc(t);
  let topic = 'cook', leaf = 0, flipA = null, swipe = null;
  const howTo = t => { topic = t; leaf = 0; go('help'); };
  function drawHelp() {
    const L = GUIDE[topic][1](), [t, d, p, k] = L[leaf], K = PRESS[k];
    $('gdtabs').innerHTML = TOPICS.map(k => `<button data-gd="${k}" aria-pressed="${k === topic}">${GUIDE[k][0]}</button>`).join('');
    $('leaf').innerHTML = `<div>${p}</div><section><em>${leaf + 1}</em><h3>${t}</h3><p>${thai(d)}</p>${K ? `<span class="press"><i>${svg(K[0])}</i>${K[onPad() ? 1 : 2]}</span>` : ''}</section>`;
    const v = $('leaf').querySelector('video'); if (v) { v.muted = true; if (!slowly.matches) v.play().catch(() => {}); }
    $('leafs').innerHTML = L.map((x, i) => `<button data-leaf="${i}" aria-label="ใบที่ ${i + 1} ${x[0]}" aria-pressed="${i === leaf}"></button>`).join('');
    $('train').textContent = topic !== 'rank' ? 'ลองทำเลย' : acc.on ? 'ไปหาคู่แข่ง' : 'ไปห้องแข่ง';
  }
  function turnTo(t, i, s) { // พลิกการ์ด: หมุนจนเห็นแค่สัน เปลี่ยนเนื้อหา แล้วหมุนต่อจนหน้าใหม่หันมา
    if (t === topic && i === leaf) return; const c = $('leaf'), quick = slowly.matches || !c.animate; if (flipA) flipA.cancel(); topic = t; leaf = i; S.play('page');
    if (quick) { drawHelp(); return; }
    flipA = c.animate([{ transform: 'none' }, { transform: `rotateY(${-90 * s}deg) scale(.96)` }], { duration: 170, easing: 'ease-in' });
    flipA.onfinish = () => { drawHelp(); flipA = c.animate([{ transform: `rotateY(${90 * s}deg) scale(.96)` }, { transform: 'none' }], { duration: 230, easing: 'ease-out' }); };
  }
  function turnLeaf(s) { // สุดเรื่องแล้วพลิกต่อไปเรื่องถัดไป
    let i = leaf + s, t = topic; const n = TOPICS.length; if (i < 0 || i >= GUIDE[t][1]().length) { t = TOPICS[(TOPICS.indexOf(t) + s + n) % n]; i = s > 0 ? 0 : GUIDE[t][1]().length - 1; } turnTo(t, i, s);
  }
  $('help').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const { gd, leaf: l, turn } = b.dataset; if (gd) { turnTo(gd, 0, TOPICS.indexOf(gd) < TOPICS.indexOf(topic) ? -1 : 1); $('gdtabs').querySelector(`[data-gd="${gd}"]`).focus(); } else if (l) turnTo(topic, +l, +l < leaf ? -1 : 1); else if (turn) turnLeaf(+turn); });
  $('leaf').onpointerdown = e => { swipe = e.clientX; }; $('leaf').onpointerup = e => { if (swipe === null) return; const d = e.clientX - swipe; swipe = null; turnLeaf(d > 30 ? -1 : 1); }; $('leaf').onpointercancel = () => { swipe = null; };
  addEventListener('keydown', e => { if (mode === 'help' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) turnLeaf(e.key === 'ArrowLeft' ? -1 : 1); });
  const SKILL = { board: 'i-knife', throw: 'i-throw' }; let dashing = false;
  // เกจแกล้ง: บนจอสัมผัสเป็นปุ่มในวงนิ้วโป้ง เล่นด้วยปุ่มอื่นเป็นป้ายมุมจอ คนละป้าย
  const mine = p => guest() ? p.i === on.mine : !!p.ctrl && !['bot', 'net'].includes(p.ctrl), gkey = () => I.pad ? 'Y' : 'R';
  function gagHud() {
    const T1 = $('tgag'), box = $('gags'), ok = !!w.prankOk && ['count', 'play', 'over'].includes(mode), L = ok ? w.players.filter(mine) : [], pad = !$('touch').hidden, chips = L.filter(p => !(pad && p.ctrl === 'p1'));
    if (T1.hidden !== !(ok && pad)) T1.hidden = !(ok && pad); if (box.hidden !== !chips.length) box.hidden = !chips.length;
    const key = chips.map(p => p.i + gkey()).join(); if (box.dataset.k !== key) { box.dataset.k = key; box.innerHTML = chips.map(p => `<div data-p="${p.i}" class="t${p.team}"><i></i>${svg('prank')}<img alt=""><p><b>แกล้ง</b><span></span></p><kbd>${gkey()}</kbd></div>`).join(''); }
    for (const p of L) {
      const e = pad && p.ctrl === 'p1' ? T1 : box.querySelector(`[data-p="${p.i}"]`); if (!e) continue; const full = p.juice >= 1 && p.trick >= 0, j = Math.round(p.juice * 50) / 50, k = full ? CP.PRANKS[p.trick] : null, s = e.querySelector('span');
      if (e.jj !== j) { e.jj = j; e.style.setProperty('--j', j); } if (e.kk !== (k ? k.id : '')) { e.kk = k ? k.id : ''; e.classList.toggle('full', full); e.classList.toggle('idle', !full); if (k) e.querySelector('img').src = view.icon('gag:' + k.id); if (e === T1) e.setAttribute('aria-label', k ? 'แกล้งด้วย' + k.name : 'แกล้ง รอเกจเต็ม'); else put(s, k ? k.name : 'รอเกจเต็ม'); }
    }
  }
  function skills() { // ปุ่มสกิลเปลี่ยนรูปกับชื่อตามสิ่งที่ทำได้ตอนนี้
    if ($('touch').hidden) return; const p = w.players.find(p => p.ctrl === 'p1'); if (!p) return; const a = w.grab(p, false), b = w.actName(p), s = w.target(p), full = !!(p.hold || p.carry);
    const set = (e, t, idle, ic) => { put(e.lastElementChild, t); e.classList.toggle('idle', idle); const u = e.querySelector('use'); if (ic && u.getAttribute('href') !== '#' + ic) u.setAttribute('href', '#' + ic); };
    set($('tgrab'), a || 'หยิบ', !a, full ? 'i-put' : 'i-grab'); set($('tact'), b ? b.replace(' (กดค้าง)', '') : 'ทำ', !b, full ? SKILL.throw : s && s.type === 'cook' ? 'i-' + s.method : SKILL.board); $('tdash').classList.toggle('idle', full);
    const d = p.dashT > 0; if (d && !dashing) { const c = $('tdash').querySelector('i'); c.style.animation = 'none'; c.offsetWidth; c.style.animation = ''; $('tdash').classList.add('cool'); } dashing = d;
  }

  /* ---------- สอนเมนูก่อนเริ่ม: ขั้นตอนของทุกจานในรอบ แตะจานเพื่อฝึกทำก่อนได้ ---------- */
  // ขั้นตอนของหนึ่งจาน [ชื่อขั้น, รายละเอียด, ภาพ] ใช้ทั้งหน้าสูตร การ์ดภารกิจ และหน้านี้
  const prepText = r => { const g = new Map(); for (const k of r.need) { const v = how(k, r.m); g.set(v, [...(g.get(v) || []), CP.INGS[k].name]); } return [...g].map(([v, n]) => v + n.join(' ')).join(' '); }; // ท่าเดียวกันพูดครั้งเดียว
  const steps = r => { const m = CP.METHODS[r.m]; return [['เตรียม', prepText(r), r.need.map(k => icon(need(k, r.m))).join('')], [m.name, `กดค้าง${m.verb}`, icon('stove:' + r.m)], r.sea ? ['ปรุงรส', CP.SEAS[r.sea].verb + CP.SEAS[r.sea].name, icon('sea:' + r.sea)] : null, ['เสิร์ฟ', `ใส่${CP.WARES[CP.wareOf(r.id)]}${m.keep ? '' : 'ก่อนไหม้'}`, icon('plate:' + r.id)]].filter(Boolean); };
  const flow = r => steps(r).map(([t, d, p]) => `<li><i>${p}</i><span><b>${t}</b>${d}</span></li>`).join('');
  let briefed = '', brief = false; const BRIEF = 12, briefKey = () => cfg.mode + stage().key; // brief = ห้องออนไลน์กำลังดูเมนูพร้อมกัน นับถอยหลังให้ทุกเครื่อง
  // อุปสรรคกับวิธีหลบของครัวนี้ ห้องออนไลน์ทุกคนเห็นพร้อมกันตอนดูเมนู
  function drawBrief() { { const k = CP.hazType(stage()), h = CP.LESSON[k]; $('brhaz').hidden = !h; if (h) $('brhaz').innerHTML = `<img src="${CP.url(`art/ui/haz/${k}-3.webp`)}" alt=""><span><b>ระวัง${h[0]}</b>${h[3]}</span>`; }
    const M = stage(), live = !!on.role; $('brmap').textContent = `${M.name} · ${(solo() ? 180 : cfg.time) / 60} นาที`; $('brcards').className = 'n' + M.menu.length;
    $('brcards').innerHTML = M.menu.map(r => `<${live ? 'div' : 'button'} class="card dishcard" data-tr="${r.id}"><header>${icon('plate:' + r.id)}<p><b>${r.name}</b>${rate(r)}<span>${r.pts} คะแนน</span></p></header><ol class="flow">${flow(r)}</ol>${live ? '' : `<em>${svg('pan')}ฝึกทำจานนี้</em>`}</${live ? 'div' : 'button'}>`).join('');
    $('brtips').innerHTML = (solo() ? [['page', 'ทำตามออร์เดอร์ด้านบน จานไหนก่อนก็ได้'], ['pan', 'สุกแล้วรีบตัก ก่อนไหม้']] : [['page', 'หมดเวลาใครคะแนนเยอะกว่าชนะ'], cfg.prank ? ['prank', 'เกจเต็มแล้วกดแกล้งคู่แข่งได้'] : ['dash', 'พุ่งชนคู่แข่งให้ของหล่น'], ['cup', `${CP.RUSH} วินาทีท้าย คะแนน x2`]]).map(([i, t]) => `<li>${svg(i)}${t}</li>`).join('');
    $('brgo').disabled = guest(); $('brgo').textContent = guest() ? 'รอหัวห้อง' : 'พร้อมแล้ว!'; $('brback').hidden = live;
  }
  function openBrief() { mode = 'lobby'; trail.length = 0; trail.push(['home', ''], [solo() ? 'solo' : 'room', '']); w = null; cheer = null; view.clearWorld(); enter('brief'); }
  function liveBrief() { brief = true; briefed = briefKey(); drawBrief(); show('brief'); }
  function endBrief() { brief = false; show('hud'); pads(); }
  $('brgo').onclick = () => { if (guest()) return; if (brief) { count = Math.min(count, 3.6); return; } briefed = briefKey(); start(); };
  $('brcards').onclick = e => { const b = e.target.closest('button[data-tr]'); if (b) practice(b.dataset.tr); };
  // ตัวช่วยชี้ทาง: ครั้งแรกชี้ตลอด หลังจากนั้นช่วยเมื่อค้าง พอเล่นเป็นแล้วก็เงียบไป
  let bouts = 0; try { bouts = +localStorage.getItem('kuanpui-bouts') || 0; } catch (e) { /* นับใหม่ */ }
  const tipLevel = () => { if (mode !== 'play' || coach || ctl.tip === 'off') return 0; if (ctl.tip === 'on') return 2; if (quest) return quest.n <= 7 ? 2 : 1; return solo() ? (medals() < 1 ? 2 : 1) : bouts < 2 ? 2 : 1; }; // ทุกด่านมีแถบบอกขั้นถัดไป ช่วงหัดเล่นเป็นแถบใหญ่

  /* ---------- เริ่ม/จบ ---------- */
  // มือถือ: ขอเต็มจอและล็อกแนวนอน ถ้าเบราว์เซอร์ไม่ยอมก็ชวนหมุนเครื่องเอง
  const tall = matchMedia('(orientation: portrait)'); let upright = false;
  async function wide() {
    try { if (ctl.full === 'on') await grow(); await screen.orientation.lock('landscape'); } catch (e) { /* iPhone และหน้าที่ฝังอยู่ในเว็บอื่นทำไม่ได้ */ }
    for (let i = 0; i < 10 && tall.matches; i++) await new Promise(r => setTimeout(r, 60));
  }
  let turning = false;
  async function start() {
    if (guest() || turning) return;
    if (on.role === 'host' && !w && rivals()) { // ต้องรอทุกคนกดพร้อม แล้วยืนยันภายในเวลา
      if (on.confirm) return; warnT = 0; beginConfirm(); return; } if (!coach && tale() && !quest) { shop(); return; }
    if (touchy && !upright) { turning = true; await wide(); turning = false; if (guest()) return; if (tall.matches) { if (mode === 'pause') { const q = quest; w = null; view.clearWorld(); if (q) shop(); else lobby(); quest = q; } go('rotate'); return; } }
    begin();
  }
  tall.addEventListener('change', () => { if (!tall.matches && mode === 'rotate') begin(); });
  $('upright').onclick = () => { upright = true; begin(); };
  function intro() { // การ์ดเมนูของด่านระหว่างนับถอยหลัง
    const M = w.map; $('cards').innerHTML = ((coach || quest) ? (coach ? coach.card || coach.quest : quest).dishes : M.menu).map(r => `<div>${icon('plate:' + r.id, r.name)}<b>${quest ? rate(r) : r.pts}</b></div>`).join(''); $('bigsub').textContent = coach ? (coach.card || coach.quest).title : quest ? quest.title : M.name; swell = 0; $('wave').hidden = $('rushbar').hidden = true; rushT = 0;
  }
  // มีบัญชี: ขอเลขสุ่มกับรหัสรอบจากเซิร์ฟเวอร์ก่อนเริ่ม  ไม่มีเซิร์ฟเวอร์: เริ่มเลยและเก็บผลในเครื่อง
  let asking = false; const ranked = () => cfg.slots.filter(s => s.ctrl !== 'bot' && s.ctrl !== 'net').length === 1 && cfg.time === 180 && CP.houseMenu(CP.cleanMenu(cfg.menu), CP.MAPS[cfg.bmap]);
  const counted = () => ranked() && cfg.slots.every(s => s.ctrl !== 'bot'); let fair = false; // คนจริงครบทุกที่นั่ง = ตานี้จัดอันดับ  fair = ตาที่กำลังเล่นจัดอันดับไหม (คนออกกลางเกมก็ยังจัด)
  async function begin() {
    if (guest() || asking) return; acc.drop(); if (coach) { cookoff(); return; } if (round && round.done) round = null; if (!on.role && meet.before(stage(), quest, begin)) return; if (!quest && !on.role && briefKey() !== briefed) { openBrief(); return; } const team = !solo() && ranked(); if (!(acc.on || acc.lost) || (!solo() && !team) || (quest && quest !== ui.story.next)) { cookoff(); return; } // ภารกิจนอกลำดับไม่นับดาว จึงไม่ต้องขอรอบ
    rightful(); asking = true; const q = quest, m0 = mode, slow = setTimeout(() => toast('กำลังเตรียมครัว…'), 700), one = cfg.slots[0].animal; let t = null, err = null;
    try { t = await acc.ticket(q ? { kind: 'story', n: q.n, animal: one } : solo() ? { kind: 'solo', map: cfg.map, menu: ids(stage().menu), animal: one } : { kind: 'team', map: cfg.bmap, menu: cfg.menu, level: cfg.level, prank: cfg.prank, seat: cfg.slots.findIndex(s => s.ctrl !== 'bot' && s.ctrl !== 'net'), slots: cfg.slots.map(s => ({ animal: s.animal, human: s.ctrl !== 'bot' })) }, seated().map(s => s.ctrl === 'bot')); } catch (e) { err = e; }
    clearTimeout(slow); asking = false; if (quest !== q || mode !== m0 || guest()) { acc.drop(); return; }
    if (err && err.message === 'reload' && !on.role) { toast(acc.say(err)); w = null; upd.check(); if (q) shop(); else lobby(); return; } // กติกาเปลี่ยนแล้ว โหลดใหม่ก่อนเล่น
    if (err) { toast(acc.say(err) + (q || err.message === 'reload' ? '' : solo() ? ' รอบนี้ไม่นับอันดับ' : ' ตานี้ไม่จัดอันดับ')); if (['sync', 'quota'].includes(err.message)) acc.boot(); if (q) { w = null; shop(); return; } }
    cookoff(t);
  }
  function cookoff(t) {
    if (guest()) return; fair = !solo() && !!t && counted(); on.gid++; on.ev = []; N.reset(); for (const p of on.peers.values()) p.grab = p.act = p.dash = p.prank = undefined;
    S.start(); I.reset(); I.active = true; view.clearWorld(); noCards(); view.closePreview(); cheer = null; view.setMap(stage()); S.soon(stage().id); setTimeout(() => { if (w) S.soon(w.map.id + '_rush'); }, 9000);
    w = new CP.World({ map: stage(), level: cfg.level, duration: coach ? coach.duration : quest ? ui.story.time(quest) : solo() ? 180 : cfg.time, quest: coach ? coach.quest || null : quest, prank: coach ? !!coach.duel : !solo() && cfg.prank, seed: t ? t.seed : (Math.random() * 1e9) | 0, players: seated().map((s, i) => ({ animal: s.animal, team: teamOf(i), ctrl: s.ctrl })) }); label();
    if (coach && coach.duel) coach.drill = new CP.Drill();
    mode = 'count'; actors(); warmUp(); count = quest && quest.n === 1 && !ui.story.n ? 1.6 : 3.6; overT = 0; slow = 1; late = 0; show('hud'); pads(); $('hud').classList.toggle('alone', solo()); $('hud').querySelector('.s0 span').textContent = quest ? (quest.clean ? 'ห้ามไหม้' : 'ภารกิจ') : solo() ? 'คะแนน' : CP.TEAMS[0].name; $('hud').classList.toggle('quest', !!(quest || coach)); $('hud').classList.toggle('hurry', !!(quest && quest.due)); $('quit').lastChild.textContent = quest ? 'กลับร้าน' : 'ออกจากเกม'; $('hud').querySelector('.s1 span').textContent = CP.TEAMS[1].name; $('big').textContent = ''; $('hud').classList.remove('rush');
    ticketsKey = ''; intro(); hud(); document.activeElement && document.activeElement.blur(); if (on.role && briefKey() !== briefed) { count += BRIEF; liveBrief(); }
  }
  let prep = []; const warmUp = () => { view.compile(); prep = view.prep(stage().menu); prepare(120); }, prepare = ms => { const t = performance.now(); while (prep.length && performance.now() - t < ms) prep.shift()(); };
  const meet = CP.Meet({ $, S, chip, pic, svg }); $('kmeet').onclick = () => meet.again(stage(), null);
  const side = d => { const a = Math.cos(view.yaw || 0) * d, b = Math.sin(view.yaw || 0) * d; return Math.abs(a) >= Math.abs(b) ? (a > 0 ? 'ขวา' : 'ซ้าย') : b > 0 ? 'ล่าง' : 'บน'; }; // ทิศในโลกเป็นทิศบนจอตามมุมกล้อง
  const label = () => w.players.forEach((p, i) => { p.label = cfg.slots[i].ctrl === 'net' ? cfg.slots[i].name : ''; });
  const flyIn = () => { view.fly = mode === 'count' ? Math.max(0, Math.min(1, (count - 0.6) / 3)) : 0; };
  // เนื้อเรื่อง: หน้าร้าน แล้วเลือกภารกิจออกไปทำที่ครัว
  function shop(play) { if (on.role) return; coach = null; mode = 'resto'; cfg.mode = 'story'; w = null; quest = null; cheer = null; trail.length = 0; I.active = false; view.clearWorld(); view.parts = []; view.closePreview(); noCards(); save(); show('resto'); ui.enter(play === true); }
  function cook(m) { if (m.n > 1 && gated()) { lobby('gate'); then = () => cook(m); return; } quest = m; view.setMap(stage()); view.snap = true; start(); }
  function practice(id) { if (on.role) return; coach = { ...CP.practice(id), back: !!id }; quest = null; view.setMap(stage()); view.snap = true; start(); } // รอบฝึก ไม่นับคะแนนและไม่ส่งเซิร์ฟเวอร์
  let pend = null; // จะไปไหนต่อหลังผ่านบทฝึก
  function drill(f) { if (on.role) return; pend = f || null; coach = CP.Drill.stage(); quest = null; view.setMap(stage()); view.snap = true; start(); }
  const drillFirst = f => meet.offer('ก่อนลงแข่ง', 'ซ้อมกันก่อนแป๊บเดียว', `<ol class="mthaz four">${[['bump', 'พุ่งชน', 'ให้ของในมือเขาหล่น'], ['prank', 'แกล้ง', 'เกจเต็มแล้วกด'], ['dodge', 'หลบ', 'พุ่งหนีของที่ลอยมา'], ['rush', 'คะแนน x2', 'เสิร์ฟช่วงท้าย']].map(([k, t, d]) => `<li>${still(k)}<b>${t}</b><span>${d}</span></li>`).join('')}</ol><p class="mtnote">ราว 1 นาที ซ้อมครั้งเดียวพอ หลังจากนี้เข้าแข่งได้เลย</p>`, 'เริ่มซ้อม', () => drill(f));
  function drilled() { // จบบทฝึก
    const f = pend || (() => enter('room')); pend = null; if (!trained()) { bag.got['d:duel'] = 1; keepBag(); } S.play('win'); lobby('home'); f(); toast('ซ้อมผ่านแล้ว ลงแข่งได้เลย!');
  }
  function lobby(id) { coach = null; if (mode === 'resto') view.snap = true; mode = 'lobby'; w = null; cheer = null; I.active = false; view.clearWorld(); enter(id || (on.role || cfg.mode === 'battle' ? 'room' : 'solo')); view.puff && (view.parts = []); }
  function pause() {
    $('askpause').hidden = !(guest() && mode === 'play' && !lad);
    $('camtip').textContent = camTip(); chat.folks(); { const bad = !quest && fair && acc.risk(); $('quit').lastChild.textContent = quest ? 'กลับร้าน' : bad ? 'ออก (นับเป็นแพ้)' : 'ออกจากเกม'; }
    if (mode === 'resto') { ui.back(); return; }
    if (w && !$('opts').hidden) { back(); return; }
    if (LOB.includes(mode)) { if (here() !== 'home' && !(here() === 'room' && on.role)) back(); return; }
    if (guest()) { if (mode !== 'play') return; on.menu = !on.menu; I.reset(); show(on.menu ? 'pause' : 'hud'); $('restart').hidden = true; if (on.menu) $('resume').focus(); else document.activeElement.blur(); pubGuest(); return; }
    if (mode === 'play' && on.role === 'host' && rivals()) { startVote(on.name); return; } // ต้องให้ทุกคนยอมก่อนถึงพักได้
    if (mode === 'play') { mode = 'pause'; I.reset(); show('pause'); $('restart').hidden = !!acc.run && !solo(); $('resume').focus(); } else if (mode === 'pause') { mode = 'play'; last = performance.now(); show('hud'); document.activeElement.blur(); }
  }
  I.onPause = pause; document.addEventListener('visibilitychange', () => { if (!document.hidden) { wake(KEEP.has(wakeScr)); return; } if (mode === 'play' && !on.menu && !on.role) pause(); else if (mode === 'play' && !on.menu && on.role) toast('ยังแข่งอยู่ เกมไม่หยุดตอนสลับแอป'); if (on.role === 'host') pubHost(true); }); // ออนไลน์: สลับแอปแล้วเกมไม่พัก กันคนพักเพื่อหนีแพ้ // หัวห้องสลับแท็บก็ไม่พัก ผู้เล่นอื่นเล่นต่อ ถ้าหัวห้องหายเกิน 5 วินาที เกมตัดสินให้ผู้เล่นคนอื่นชนะ
  for (const b of document.querySelectorAll('[data-start]')) b.onclick = start;
  $('nextk').onclick = () => { cfg.map = (cfg.map + 1) % CP.MAPS.length; lobby('solo'); }; $('change').onclick = () => { lobby('room'); openSetup(); };
  $('home2').onclick = () => guest() ? leave() : quest ? shop() : lobby(on.role ? 'room' : 'home'); $('quit').onclick = () => { bail(); guest() ? leave() : quest ? shop() : lobby(coach && coach.duel ? 'home' : undefined); };
  // ออกกลางตานับดาว = แพ้ตานี้
  const bail = () => { if (!solo()) acc.quit().then(q => { if (q && q.stars < q.was) toast(`ออกกลางเกม เสีย ${q.was - q.stars} ดาว`); }); };
  addEventListener('pagehide', () => { if (solo() || !w || mode === 'result') return; const me = w.players[guest() ? on.mine : cfg.slots.findIndex(s => s.ctrl === 'p1')]; if (!(w.over && me && w.score[me.team] >= w.score[1 - me.team])) acc.quit(); });
  $('again').onclick = () => { if (quest && w && w.won) { if (after) cook(after); else shop(); return; } start(); }; $('resume').onclick = $('pausebtn').onclick = pause;

  let best = {}; try { best = JSON.parse(localStorage.getItem('kuanpui-best') || '{}') || {}; } catch (e) { /* ยังไม่มีสถิติ */ }
  const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* จำไม่ได้ก็เล่นต่อได้ */ } };
  function questEnd() { // จบภารกิจในเนื้อเรื่อง: ได้ดาวกับหน้าสูตร หรือชวนลองใหม่
    const gift = w.won && quest === ui.story.next && CP.ANIMALS.find(a => a.id === CP.GIFTS[quest.n]), m = quest, ok = w.won, Y = ui.story, k = CP.MAPS[m.map], real = m === Y.next, up = ok && real && m.up && CP.TASKS.find(q => q.id === m.up); if (ok) ui.win(m); else ui.lose(m); const more = ok && (real ? Y.next && Y.next.c === m.c && Y.left > 0 && !Y.talk().length : m.n < Y.total && Y.can(CP.MISSIONS[m.n]) && (m.n < Y.n || !Y.talk().length)), L = Y.list(m.c).length;
    after = more ? CP.MISSIONS[m.n] : null; $('rduel').hidden = true; $('rsolo').hidden = false;
    $('rcard').innerHTML = `<p class="rtop"><b>${ok ? (real && m.kind === 'page' ? 'เก็บสูตรได้แล้ว!' : 'ลูกค้าถูกใจ!') : w.fail === 'burnt' ? 'ไหม้ไปหนึ่ง!' : w.fail === 'late' ? 'ลูกค้าลุกไปแล้ว!' : 'หมดเวลาพอดี!'}</b><span class="tag">ภารกิจ ${m.n}</span></p><div class="rquest">${icon('plate:' + m.r.id)}<p><b>${m.title}</b>${ok ? `เสิร์ฟครบใน ${mmss(Math.ceil(w.t))} นาที` : m.dishes.length > 1 ? `เสิร์ฟไปแล้ว ${w.sent}/${m.dishes.length} จาน` : `ต้องใช้ ${m.r.need.map(i => CP.INGS[i].name).join(' ')}`}${ok && m.thanks ? `<q>${m.thanks}</q>` : ''}</p>${ok && real ? `<strong>${CP.ico('star')} +1</strong>` : ''}</div><div class="rbar"><i style="width:${Y.count(m.c) / L * 100}%"></i></div><p>${!real ? (m.n <= Y.n ? 'เล่นซ้ำ ไม่ได้ดาวเพิ่ม' : `เล่นนอกลำดับ ไม่นับดาว เนื้อเรื่องอยู่ที่ภารกิจ ${Math.min(Y.n + 1, Y.total)}`) : ok ? `${gift ? `<b>${gift.name}</b>เข้าก๊วนแล้ว` : up ? `ได้แบบแปลน <b>${up.name}</b> ไปต่อเติมที่ร้านได้เลย` : k.name}${Y.left === Infinity ? '' : ` · ${Y.left ? `วันนี้เหลือ ${Y.left}` : 'ครบของวันนี้แล้ว'}`}` : `${Y.left === Infinity ? '' : 'ไม่หักจำนวนวันนี้ '}รอบหน้าได้เวลา ${mmss(Y.time(m))}`}</p>`;
    $('home2').lastElementChild.textContent = ok ? (real && m.n === 1 ? 'ไปร้านคุณยาย' : 'กลับร้าน') : 'กลับร้านก่อน'; $('home2').classList.toggle('cta', ok && !more); $('change').hidden = $('nextk').hidden = true; $('again').hidden = ok && !more; $('again').innerHTML = ok ? `ภารกิจ ${m.n + 1}` : svg('redo') + 'ลองอีกครั้ง'; $('again').classList.add('cta');
    cheer = [ok]; S.play(ok ? 'win' : 'lose'); if (ok && real) { setTimeout(() => S.play('star'), 2600); if (gift) toast(`ได้${gift.name}ตัวละครใหม่แล้ว`); if (m.kind === 'page') setTimeout(() => S.play('page_got'), 3300); } show('result'); (ok && !more ? $('home2') : $('again')).focus();
  }
  function finish() {
    lastRep = on.role === 'host' && acc.run && acc.run.spec ? { spec: acc.run.spec, logs: acc.run.logs, left: acc.run.left } : null; // ก่อน acc.send() ล้างบันทึก
    on.queued = null; mode = 'result'; I.active = false; view.clearWorld(); const [a, b] = w.score, win = a === b ? -1 : a > b ? 0 : 1, P = w.players, M = w.map, alone = solo(); tallyEvent(!quest && !solo() && win === P[guest() ? on.mine : 0].team); if (quest) { questEnd(); proof(); return; }
    if (alone && round) { round.done = true; for (const r of M.menu) met[r.id] = (met[r.id] || 0) + 1; }
    const got = alone ? M.goals.filter(g => a >= g).length : 0; $('rduel').hidden = alone; $('rsolo').hidden = !alone; $('home2').classList.remove('cta');
    if (alone) {
      const had = medals(), top = +best[M.id] || 0, record = a > top; if (record) { best[M.id] = a; keep('kuanpui-best', best); } if (got > (stars[M.id] || 0)) { stars[M.id] = got; keep('kuanpui-stars', stars); }
      const now = medals(), all = CP.WEAR.flatMap((c, k) => c.items.map((it, i) => ({ it, k, i }))).filter(x => x.it.need).sort((x, y) => x.it.need - y.it.need), fresh = all.filter(x => x.it.need > had && x.it.need <= now), n = fresh[0] || all.find(x => x.it.need > now);
      $('rcard').innerHTML = `<p class="rtop"><b>${M.name}</b><span class="tag">${record ? 'สถิติใหม่' : 'สถิติ ' + top}</span></p><div class="rnum"><strong>${a}</strong>${M.goals.map((g, i) => `<span><i class="coin huge${i < got ? ' got' : ''}"></i><b>${g}</b></span>`).join('')}</div><div class="rbar"><i style="width:${Math.min(100, a / M.goals[2] * 100)}%"></i></div>
        <p>${got < 3 ? `อีก ${M.goals[got] - a} คะแนนได้เหรียญรางวัลที่${['หนึ่ง', 'สอง', 'สาม'][got]}` : 'เก็บเหรียญรางวัลครบแล้ว'}</p>${n ? `<div class="gift r${CP.wearRank(n.it)}">${icon(`wear:${n.k}:${n.i}:0`)}<p>${fresh.length ? `ได้ของแต่งตัวใหม่${fresh.length > 1 ? ` ${fresh.length} ชิ้น` : ''}` : `เก็บอีก ${n.it.need - now} เหรียญรางวัลจะได้`}<b>${n.it.name}</b></p>${fresh.length ? `<button data-try="${n.k}">ลองใส่</button>` : ''}</div>` : ''}`;
    } else {
      bouts++; keep('kuanpui-bouts', bouts); $('rtitle').textContent = win < 0 ? 'เสมอกันเป๊ะ' : CP.TEAMS[win].name + 'ชนะ'; $('rtitle').className = 'w' + win; $('rscore').innerHTML = `<b class="${win === 0 ? 'win' : ''}">${a}</b><i>:</i><b class="${win === 1 ? 'win' : ''}">${b}</b>`;
      const top = (k, f, unit) => { const p = [...P].sort((x, y) => f(y.stat) - f(x.stat))[0], v = f(p.stat); return v > 0 ? [k, p, unit.replace('#', v)] : null; };
      $('awards').innerHTML = [top('เสิร์ฟเยอะสุด', s => s.served, '# จาน'), top('จอมป่วนประจำครัว', s => s.prank, 'แกล้ง # ครั้ง'), top('มือมีดไวสุด', s => s.chop, 'สับ #'), top('นักชนตัวยง', s => s.bonk, '# ครั้ง'), top('เจ้าแห่งหน้าเตา', s => Math.round(s.cook), '# วินาที'), top('ว่ายน้ำเก่งสุด', s => s.fell, '# รอบ')].filter(Boolean).slice(0, 3).map(([k, p, v]) => `<li class="t${p.team}">${bird(p.animal ?? cfg.slots[p.i].animal, p.team, wearOf(p.i))}<p>${k}<b>${p.a.name} ${v}</b></p></li>`).join('');
      const order = P.map((_, i) => i).sort((a, b) => ((P[a].team === win) - (P[b].team === win)) || (P[a].team - P[b].team) || (a - b)); // ทีมแพ้ขึ้นก่อน ทีมชนะอยู่ท้ายสุด (เสมอเรียงตามที่นั่ง)
      if ($('stand').children.length !== order.length) $('stand').innerHTML = order.map(() => '<i class="spot"></i>').join(''); [...$('stand').children].forEach((e, i) => { e.hidden = i >= order.length; e.dataset.i = order[i] ?? -1; }); $('stand').className = (win < 0 ? 'even' : '') + (P.length === 2 ? ' duel' : '');
    }
    $('home2').lastElementChild.textContent = guest() ? 'ออกจากห้อง' : on.role ? 'กลับห้อง' : 'หน้าแรก'; $('change').hidden = alone || guest(); $('again').hidden = guest(); $('again').innerHTML = alone ? svg('redo') + 'เล่นซ้ำ' : 'แข่งอีกตา'; $('nextk').hidden = !alone || !got; $('rreport').hidden = alone || !on.role || !cfg.slots.some(s => s.ctrl !== 'bot' && s.card); $('rreport').onclick = openRep; $('again').classList.toggle('cta', !alone || !got);
    { const L = guest() ? [P[on.mine]] : P.filter(p => p.ctrl !== 'bot' && p.ctrl !== 'net'); S.play(alone ? got ? 'win' : 'draw' : win < 0 ? 'draw' : L.some(p => p && p.team === win) || !L.length ? 'win' : 'lose'); for (let i = 0; i < got; i++) setTimeout(() => S.play('coin'), 1700 + i * 260); }
    $('rstar').hidden = true; cheer = P.map(p => alone ? got > 0 : win < 0 || p.team === win); show('result'); if (!guest()) $(alone && got ? 'nextk' : 'again').focus(); acc.saved(); proof();
  }
  const WHY = { streak: 'ชนะติดกัน รับดาวโบนัส', safe: 'ขั้นลูกมือแพ้ไม่เสียดาว', top: 'ทำคะแนนสูงสุดในเกม ไม่เสียดาว', mate: 'เพื่อนร่วมทีมออก แพ้ไม่เสียดาว', quit: 'ออกกลางเกม นับเป็นแพ้', guard: 'โล่กันดาวรับไว้ให้ ไม่เสียดาว', pair: 'แข่งคู่นี้ครบ 3 ตาแล้ว เปลี่ยนคู่เพื่อเก็บดาวต่อ' };
  function showLeague(q) { // ดาวที่ได้หรือเสียจากตานี้
    if (mode !== 'result') return; const A = CP.rankOf(q.was), R = CP.rankOf(q.stars), d = q.stars - q.was, up = R.t > A.t || (R.t === A.t && R.d < A.d), e = $('rstar');
    e.className = 'league' + (up ? ' up' : ''); e.innerHTML = `${badge(R)}<p><b>${up ? 'เลื่อนขั้น! ' : ''}${R.name}${stars3(R)}</b>${WHY[q.why] || (d ? '' : 'เสมอ ดาวเท่าเดิม')}</p><strong${d < 0 ? ' class="down"' : ''}>${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d)} ดาว</strong>`; e.hidden = false; if (up) S.play('star');
  }
  // ส่งผลไปตรวจหลังขึ้นหน้าสรุป ถ้ามีอันดับจะเติมต่อท้ายป้ายสถิติ
  async function proof() {
    const it = w, star = q => { if (it !== w || mode !== 'result') return; if (q) showLeague(q); else toast('ผลจากเครื่องอื่นมาไม่ครบ ตานี้เลยไม่นับดาว'); }; if (on.role && !fair && acc.on && cfg.slots.some(s => s.ctrl === 'bot')) toast('ตานี้มี AI เล่นด้วย เลยไม่จัดอันดับ'); if (guest()) { if (acc.seat) { const q = await acc.confirm([...w.score], fair); if (fair) star(q); } return; } const alone = solo() && !quest, tag = $('rcard').querySelector('.tag'); if (!acc.run) return;
    const id = acc.run; try { const r = await acc.send(w.score[0]); if (r.coins) { acc.wallet.coins += r.coins; setTimeout(() => { if (it === w) toast(`ได้ ${r.coins} เหรียญ`); }, 1200); } if (r.kind === 'team' && fair) star(r.star || await acc.star(id)); if (alone && r.rank && tag.isConnected) tag.textContent += ` · อันดับ ${r.rank} สัปดาห์นี้`; if (r.kind === 'story' && r.won && !r.counted) toast('ภารกิจนี้นับไปแล้วจากอีกเครื่อง'); }
    catch (e) { toast(e.message === 'net' ? 'ส่งผลไม่ได้ จะส่งใหม่ตอนเปิดเกมครั้งหน้า' : acc.say(e)); }
  }
  $('rsolo').onclick = e => { const b = e.target.closest('[data-try]'); if (b) openWear(0, +b.dataset.try); };

  /* ---------- HUD ---------- */
  let swell = 0, rushT = 0; // swell: 0 สงบ 1 เตือน 2 กำลังเกิด
  const HZ = { tilt: ['คลื่นมา!', 'เรือเอียง!', 'หันเข้าเคาน์เตอร์แล้วเกาะไว้'], swash: ['คลื่นซัดหาด!', 'คลื่นมาแล้ว!', 'หันเข้าเคาน์เตอร์แล้วเกาะไว้'], rain: ['ฝนกำลังมา!', 'ฝนเท!', 'พื้นไม้ลื่น ระวังไถล'], holes: ['น้ำแข็งร้าว!', 'น้ำแข็งแตก!', 'ออกห่างจากรอยแตก'], gull: ['นกเล็งของอยู่!', 'นกโฉบแล้ว!', 'ยืนเฝ้าของ หรือถือแล้ววิ่ง'], dark: ['ไฟตกแล้ว…', 'ไฟดับ!', 'มองหาแสงจากเตา'], wind: ['พายุหิมะ!', 'ลมแรง!', 'หันเข้าเคาน์เตอร์แล้วเกาะไว้'] };
  function waveBar(dt) {
    const l = ['play', 'count'].includes(mode) ? CP.hazard(w) : null, n = !l ? 0 : l.u > 0 || l.warn >= 1 ? 2 : 1, e = $('wave');
    if (n !== swell) {
      swell = n; e.hidden = !n; e.classList.toggle('now', n === 2);
      if (n) { const way = l.type === 'tilt' || l.type === 'wind', p = e.children[1]; p.firstElementChild.textContent = HZ[l.type][n - 1]; p.lastElementChild.textContent = way ? `${l.type === 'tilt' ? 'เอียง' : 'พัด'}ไปทาง${side(l.dir)} ${HZ[l.type][2]}` : HZ[l.type][2]; scape.hazard(l, n); if (n === 2) view.shake = { gull: 0, dark: 0, rain: 0.05 }[l.type] ?? 0.25; }
    }
    if (n) put(e.lastElementChild, Math.max(1, Math.ceil(n === 1 ? l.left : (w.map.wave || w.map.hazard).hold - l.u)));
    if (rushT > 0) rushT -= dt; if ($('rushbar').hidden !== rushT <= 0) $('rushbar').hidden = rushT <= 0;
    const c = mode === 'count'; if ($('cards').hidden === c) { $('cards').hidden = !c; $('shade').hidden = !c || !!w.map.fly; $('orders').hidden = c; } if (!c && $('bigsub').textContent) $('bigsub').textContent = '';
  }
  let ticketsKey = ''; const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const put = (e, t) => { t = '' + t; if (e.textContent !== t) e.textContent = t; }; // แตะ DOM เฉพาะเมื่อข้อความเปลี่ยน
  function hud() {
    if (quest) { put($('s0'), w.sent + '/' + quest.dishes.length); put($('time'), mmss(Math.ceil(w.left))); } else { put($('s0'), w.score[0]); if (solo()) { const g = w.map.goals, k = g.filter(v => w.score[0] >= v).length; put($('s1'), k < 3 ? g[k] : 'ครบ!'); const e = $('s1').previousElementSibling; if (e.k !== k || !e.firstElementChild) { e.k = k; e.innerHTML = coins(k); } } else put($('s1'), w.score[1]); put($('time'), mmss(Math.ceil(w.left))); }
    const key = w.orders.map(o => o.id).join(); if (key !== ticketsKey) {
      ticketsKey = key; const box = $('orders'), old = new Map([...box.children].map(c => [c.dataset.id, c])), keep = new Set(w.orders.map(o => '' + o.id)); for (const [id, c] of old) if (!keep.has(id)) c.remove(); box.classList.toggle('four', w.orders.length > 3);
      for (const o of w.orders) if (!old.has('' + o.id)) { const d = document.createElement('div'); d.className = 'ticket' + (o.gold ? ' gold' : ''); d.dataset.id = o.id; d.innerHTML = `<div class="life"><i></i></div><div class="dish">${icon('plate:' + o.r.id, o.r.name)}<span><b></b>${chip(o.r.m)}</span></div><ul>${o.r.need.map(i => `<li>${icon(`ing:${i}:raw`, CP.INGS[i].name)}<small>${how(i, o.r.m)}</small></li>`).join('')}${o.r.sea ? `<li class="sea">${icon('sea:' + o.r.sea, CP.SEAS[o.r.sea].name)}<small>ปรุง</small></li>` : ''}</ul>`; box.append(d); }
    }
    for (const o of w.orders) { const c = $('orders').querySelector(`[data-id="${o.id}"]`), k = o.t / o.max; const pc = Math.round(k * 60); if (c.pc !== pc) { c.pc = pc; c.querySelector('.life i').style.transform = `scaleX(${k})`; c.classList.toggle('late', k < 0.25); } put(c.querySelector('.dish b'), quest && quest.due ? Math.ceil(o.t) + ' วิ' : o.r.pts * (o.gold || w.rush ? 2 : 1)); }
  }
  let bigT = 0; const big = (t, s = 1.2) => { const e = $('big'); e.textContent = t; e.classList.toggle('num', typeof t === 'number'); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); bigT = s; };

  const CRUMB = { lettuce: '#8fd24f', tomato: '#e8352a', meat: '#e2686a', coconut: '#fffaf0', mango: '#ffb81f', octopus: '#e58aa0', papaya: '#d9e58a', dough: '#fff6e2', noodle: '#fff0c8' };
  // ป้ายจานที่เสิร์ฟ: ต่อคิวกัน โชว์ทีละจาน หลบให้ป้ายเตือนอันตรายก่อน
  const served = []; let cardT = 0;
  function plateCard(dt) {
    const e = $('dish'); if (cardT > 0 && !swell && (cardT -= dt * (served.length ? 1.8 : 1)) > 0) return; cardT = 0; if (swell) { if (!e.hidden) e.hidden = true; served.length = Math.min(served.length, 2); return; } const q = served.shift(); if (!q) { if (!e.hidden) e.hidden = true; return; }
    e.className = 't' + q.team; e.innerHTML = `<img src="${view.icon('plate:' + q.r.id, 320)}" alt=""><p>${solo() ? 'เสิร์ฟแล้ว' : CP.TEAMS[q.team].name + 'เสิร์ฟแล้ว'}<strong>${q.r.name}</strong><span>${chip(q.r.m)}${rate(q.r)}<b>+${q.pts}</b></span></p>`; e.hidden = false; void e.offsetWidth; e.classList.add('in'); cardT = 2.6;
  }
  const noCards = () => { served.length = 0; cardT = 0; $('dish').hidden = true; };
  // อารมณ์บนหน้าจากเหตุการณ์ในเกม
  function feel(e) {
    const v = view, near = (r, n, t) => w.players.forEach(p => { if (Math.hypot(p.x - e.x, p.z - e.z) < r) v.feel(p, n, t); });
    if (e.type === 'served') w.players.forEach(p => v.feel(p, p === e.p ? (e.o.gold ? 'Loved' : 'Excited') : p.team === e.team ? (e.o.gold ? 'Touched' : 'Laugh') : e.o.gold ? 'Furious' : 'Angry', p === e.p ? 2.2 : 1.4, p === e.p ? 'Singing' : null));
    else if (e.type === 'ko' || e.type === 'bonk') v.feel(e.p.thrownBy, e.type === 'ko' ? 'EvilLaugh' : 'Cheeky', 1.5);
    else if (e.type === 'gag') { v.feel(e.p, ['Shocked', 'Disgusted', 'Confused', 'Laugh'][e.k], CP.PRANKS[e.k].time); v.feel(e.by, 'EvilLaugh', 2); } else if (e.type === 'dodge') { v.feel(e.p, 'Cheeky', 1.6); v.feel(e.by, 'Shocked', 1.2); }
    else if (e.type === 'respawn') v.feel(e.p, 'Crying', 2.2, 'Relieved'); else if (e.type === 'catch') v.feel(e.p, 'Happy', 1.2); else if (e.type === 'deny') v.feel(e.p, 'Confused', 0.9);
    else if (e.type === 'cooked') near(1.5, 'Proud', 1.5); else if (e.type === 'burnt') near(3.5, 'Sad', 2);
    else if (e.type === 'expire') w.players.forEach(p => v.feel(p, solo() ? 'Sad' : 'Speechless', 1.8)); else if (e.type === 'rush') w.players.forEach(p => v.feel(p, 'Determined', 2));
    else if (e.type === 'trash') near(1.6, 'Shy', 1.4); else if (e.type === 'taste') v.feel(e.p, 'Singing', 1.3); else if (e.type === 'chopped') near(1.4, 'Happy', 0.9);
  }
  function fx() {
    if (on.role === 'host') for (const e of w.events) on.ev.push([++on.seq, e]); if (on.ev.length > 24) on.ev = on.ev.slice(-24);
    const v = view; for (const e of w.events) {
      scape.event(e, w, solist()); const a = e.p && v.actors[e.p.i]; feel(e);
      switch (e.type) {
        case 'chop': v.squash(e.x, e.z); v.puff(e.x, 0.95, e.z, 3, CRUMB[e.ing], { v: 1.2, up: 1.6, s: 0.05, life: 0.4 }); break;
        case 'served': if (e.p && (guest() ? e.p.i === on.mine : !['bot', 'net'].includes(e.p.ctrl)) && collect(e.o.r.id)) v.float(e.x, 2.3, e.z, 'เมนูใหม่!', '#ffffff', 26); served.push({ r: e.o.r, pts: e.pts, team: e.team }); v.sparkle(e.x, 1.2, e.z, '#ffe14a', 14); for (let i = 0; i < 5; i++) v.steam(e.x, 1, e.z); v.float(e.x, 1.6, e.z, '+' + e.pts, '#ffe14a', 34); v.puff(e.x, 1, e.z, 22, ['#ffe14a', CP.TEAMS[e.team].color, '#ffffff'], { v: 2.6, up: 4, s: 0.1, life: 0.9 }); $('s' + e.team).classList.remove('bump'); void $('s' + e.team).offsetWidth; $('s' + e.team).classList.add('bump'); break;
        case 'bonk': v.impact(e.x, 0.9, e.z); v.puff(e.x, 0.9, e.z, 8, ['#ffffff', '#ffe14a'], { v: 3, up: 2 }); v.float(e.x, 1.6, e.z, 'โป๊ก!', '#ffffff', 22); v.shake = 0.08; if (a) a.pop = 0.6; break;
        case 'ko': v.impact(e.x, 0.9, e.z, true); v.puff(e.x, 0.9, e.z, 18, ['#ffffff', '#ffe14a', '#ff7a4a'], { v: 4, up: 3, s: 0.14 }); v.float(e.x, 1.7, e.z, 'สลบ!', '#ff8a4a', 32); v.shake = 0.2; if (a) a.pop = 0.5; break;
        case 'splash': v.puff(e.x, -0.8, e.z, e.big ? 26 : 9, ['#ffffff', '#bfeefa'], { v: e.big ? 2.6 : 1.4, up: e.big ? 6 : 3, g: 12, s: e.big ? 0.15 : 0.08, life: 0.8 }); if (e.big) { v.float(e.x, 0.8, e.z, 'ตูม!', '#9fe8ff', 30); v.shake = 0.14; } break;
        case 'dash': v.puff(e.p.x, 0.15, e.p.z, 6, '#ffffff', { v: 1.4, up: 0.8, g: 0, s: 0.12, life: 0.35 }); if (a) a.pop = 0.75; break;
        case 'boom': v.impact(e.x, 1.1, e.z, true); v.puff(e.x, 1.1, e.z, 40, ['#ffe14a', '#ff6a2a', '#6fe3ff', '#ff7fb0', '#ffffff'], { v: 5, up: 7, s: 0.16, life: 1.3 }); v.float(e.x, 1.9, e.z, 'พลุแตก!', '#ffe14a', 30); v.shake = 0.25; break; // พลุยักษ์ระเบิด
        case 'bump': if (mine(e.p)) { v.shake = 0.18; v.float(e.p.x, 1.8, e.p.z, 'โดนพลุ!', '#ff8a4a', 28); } break;
        case 'prank': { const o = w.tossed.find(o => o.by === e.p); if (a) a.pop = 0.7; if (o && mine(o.to)) v.float(o.to.x, 2.1, o.to.z, 'พุ่งหลบ!', '#ff8a4a', 28); break; }
        case 'gag': v.float(e.x, 1.9, e.z, CP.PRANKS[e.k].hit, '#ffe14a', 28); v.puff(e.x, e.k === 1 ? 1.2 : 0.5, e.z, e.k === 1 ? 24 : 8, '#fffdf6', { v: e.k === 1 ? 2.2 : 1.5, up: 1.2, g: 1, s: e.k === 1 ? 0.2 : 0.1, life: 0.9 }); if (a) a.pop = 0.6; break;
        case 'dodge': v.float(e.x, 1.9, e.z, 'หลบได้!', '#9dff8a', 26); break;
        case 'sneeze': v.float(e.x, 1.8, e.z, 'ฮัดเช้ย!', '#ffffff', 22); v.puff(e.x + e.p.fx * 0.5, 1, e.z + e.p.fz * 0.5, 8, '#fffdf6', { v: 1.6, up: 0.6, g: 1, s: 0.12, life: 0.6 }); if (a) a.pop = 0.55; break;
        case 'ready': if (mine(e.p)) { const b = onPad() && e.p.ctrl === 'p1' ? $('tgag') : $('gags').querySelector(`[data-p="${e.p.i}"]`); if (b) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } } break;
        case 'snatch': v.puff(e.x, 1, e.z, 8, '#ffffff', { v: 1.6, up: 1.2, g: 2, s: 0.1 }); v.float(e.x, 1.7, e.z, 'นกคาบไปแล้ว!', '#ff8a4a', 22); break;
        case 'shoo': v.float(e.x, 1.7, e.z, 'ไล่นกได้!', '#9dff8a', 22); break;
        case 'land': case 'poof': case 'respawn': v.puff(e.x ?? e.p.x, 0.15, e.z ?? e.p.z, 8, '#ffffff', { v: 1.8, up: 0.7, g: 0, s: 0.12, life: 0.4 }); break;
        case 'pick': case 'catch': if (a) a.pop = 0.88; break;
        case 'season': v.sparkle(e.x, 1.3, e.z, '#ffffff', 5); break;
        case 'taste': v.pour(e.x, e.z, e.sea); break;
        case 'cooked': v.sparkle(e.x, 1.3, e.z, '#ffd23c', 10); v.present(e.x, e.z, e.r, w); break;
        case 'burnt': v.puff(e.x, 1.1, e.z, 14, ['#2d282c', '#5b5357'], { v: 1, up: 2, g: -1, s: 0.16, life: 1 }); break;
        case 'rush': rushT = 6; $('hud').classList.add('rush'); break;
      }
    } w.events.length = 0;
  }

  /* ---------- ลากหมุนตัวละครในหน้าเลือกตัวและหน้าผล ---------- */
  const drags = new Map();
  const canTurn = e => ['lobby', 'result', 'wear', 'pick', 'rotate', 'store'].includes(mode) && e.target.closest && !e.target.closest('button, .card, .bar, input, #awards') ? view.pick(e.clientX, e.clientY) : -1;
  addEventListener('pointerdown', e => { if (e.button) return; const i = canTurn(e); if (i < 0 || [...drags.values()].some(d => d.i === i)) return; const a = view.actors[i]; a.drag = true; a.spin = 0; drags.set(e.pointerId, { i, a, who: mode === 'store' && store.cast()[i] ? store.cast()[i].animal : -1, x: e.clientX, t: e.timeStamp, v: 0, far: 0 }); document.body.classList.add('turning'); });
  addEventListener('pointermove', e => {
    const d = drags.get(e.pointerId); if (!d) { if (e.pointerType === 'mouse') document.body.classList.toggle('canturn', canTurn(e) >= 0); return; }
    const by = (e.clientX - d.x) * 0.012, s = Math.max(0.004, (e.timeStamp - d.t) / 1000); d.far += Math.abs(e.clientX - d.x); d.v = d.v * 0.5 + by / s * 0.5; d.x = e.clientX; d.t = e.timeStamp; view.turn(d.i, by, 0);
  });
  const drop = e => { const d = drags.get(e.pointerId); if (!d) return; drags.delete(e.pointerId); d.a.drag = false; if (d.far < 6) { d.a.turn = 0; view.hop(d.i); const s = mode === 'pick' ? pa : mode === 'store' ? d.who : seated()[d.i] && seated()[d.i].animal; if (s >= 0) scape.voice(s); } else d.a.spin = e.timeStamp - d.t > 90 ? 0 : Math.max(-14, Math.min(14, d.v)); if (!drags.size) document.body.classList.remove('turning'); }; // แตะเฉย ๆ = หันกลับมาข้างหน้า
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);

  /* ---------- ลูปหลัก ---------- */
  function lobbyCam(dt) { // ตัวละครยืนตามช่อง .spot ของหน้าจอนั้น ช่องสูงกว่า = ตัวใหญ่กว่า หน้าที่ไม่มีช่องเห็นแต่ฉาก
    const L = [], deal = mode === 'store', seat = deal ? store.cast() : seated(); for (const e of $(here()).querySelectorAll('.spot')) { if (!e.offsetParent) continue; const i = e.dataset.i === 'me' ? wi : +e.dataset.i, r = e.getBoundingClientRect(); if ((seat[i] || (deal && !i)) && r.height > 20) L.push({ i, x: r.left + r.width / 2, w: r.width, top: r.top, foot: r.bottom }); }
    view.camLobby(L, dt); return seat.map((s, i) => L.some(q => q.i === i) ? s : null);
  }
  function frame(now) {
    requestAnimationFrame(frame); let dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; I.poll();
    if (on.role && !w) { if (performance.now() - (on.tick || 0) > 1000) { on.tick = performance.now(); drawReady(guest()); if (guest() && !on.ready && on.mine >= 0 && now - (on.warn || (on.warn = now)) > 30000) { on.warn = now; warnT = now + 6000; toast('กดพร้อม เพื่อให้หัวห้องเริ่มได้'); } } } // เตือนทุก 30 วินาทีจนกว่าจะพร้อม orbit.tick(dt); view.adapt(dt); chat.frame(dt); view.den(mode === 'store');
    if (on.role === 'host') pubHost(); hear(dt); if (guest() && w && ['count', 'play', 'over'].includes(mode)) { if (on.role) guestFrame(dt, now); else { fx(); draw(dt); } return; } // หลุดอยู่: หยุดภาพรอเชื่อมต่อใหม่
    I.walk = mode === 'resto' && ui.free; if (mode === 'resto') { ui.frame(dt); I.clear(); return; }
    if (mode === 'book') tome.tick(dt);
    if (LOB.includes(mode) || mode === 'result') { const cast = lobbyCam(dt); view.lobby(cast, dt, mode === 'result' ? cheer : null); I.clear(); return; }
    if (mode === 'pause') { return; }
    if (mode === 'count') prepare(7); // ปั้นอาหารของตานี้ให้เสร็จก่อนเริ่ม
    if (mode === 'count' && brief) { count -= dt; $('brgo').textContent = `เริ่มเลย (${Math.max(1, Math.ceil(count - 3.6))})`; if (count <= 3.6) endBrief(); }
    else if (mode === 'count') { const c = Math.ceil(count - 0.6); count -= dt; const n = Math.ceil(count - 0.6); if (n !== c || $('big').textContent === '') { if (n > 0) { big(n, 9); S.play('beep'); } else { big('ลุย!', 0.9); S.play('go'); mode = 'play'; I.clear(); } } }
    if (mode === 'play') {
      late += dt * slow; const humans = seated().filter(s => s.ctrl !== 'bot'), left0 = w.left; let first = true;
      const read = w.players.map(p => p.bot || p.ctrl === 'net' ? null : I.read(view.yaw));
      while (late >= DT) { late -= DT; const inp = w.players.map((p, i) => p.bot ? CP.botInput(w, p, DT) : p.ctrl === 'net' ? N.remoteInput(on.peers.get(cfg.slots[i].peer) || {}) : first ? read[i] : { ...read[i], grab: false, act: false, dash: false, prank: false }); inp.forEach((o, i) => { if (!w.players[i].bot) inp[i] = CP.tidy(o); }); acc.put(inp); if (coach && coach.drill) coach.drill.step(w, DT, inp); else w.step(DT, inp); if (first) { first = false; I.clear(); } if (w.over) break; }
      if (left0 <= 10.5 && Math.ceil(left0) !== Math.ceil(w.left) && w.left > 0 && Math.ceil(w.left) <= 10) S.play(w.left <= 3 ? 'beep' : 'tick');
      if (w.over && !overT) { overT = 1.8; big(coach && coach.drill ? 'ผ่านแล้ว!' : w.won ? 'เสิร์ฟครบ!' : w.fail === 'late' ? 'ช้าไปแล้ว!' : w.fail ? 'ไหม้แล้ว!' : 'หมดเวลา!', 3); fx(); mode = 'over'; } hud();
    }
    if (mode === 'over' && (overT -= dt) <= 0) { if (coach && coach.drill) { drilled(); return; } if (coach) { const ok = w.won; if (coach.back) { coach = null; I.active = false; view.snap = true; openBrief(); toast(ok ? 'ทำเป็นแล้ว! ลองจานอื่นต่อ หรือกดพร้อมแล้ว' : 'หมดเวลาฝึก แตะจานเดิมเพื่อลองใหม่'); return; } lobby('home'); toast(ok ? 'ทำเป็นแล้ว! ไปลงครัวจริงกัน' : 'หมดเวลาฝึก ลองใหม่ได้ที่หน้าวิธีเล่น'); return; } finish(); return; }
    if (bigT > 0 && (bigT -= dt) <= 0) $('big').textContent = '';
    fx(); draw(dt);
  }
  // อีโมจิด่วนกับไมค์
  const sid = (() => { try { let v = localStorage.getItem('kuanpui-sid'); if (!v) { v = Date.now().toString(36) + Math.random().toString(36).slice(2, 10); localStorage.setItem('kuanpui-sid', v); } return v; } catch (e) { return 'x' + Math.random().toString(36).slice(2); } })(); // รหัสเครื่อง หลุดแล้วกลับมานั่งที่เดิมได้
  const myPid = () => on.link && on.link.peer ? CP.pid(on.link.peer.id) : '', myGid = () => on.link ? (on.link.peer && !on.link.peer.destroyed ? on.link.peer.id : on.link.me || '') : '', chat = CP.Chat({ $, view, S, toast, ctl, mute: () => cfg.mute, peer: () => on.role && on.link && on.link.peer && !on.link.peer.destroyed ? on.link.peer : null,
    seats: () => cfg.slots.map((s, i) => ({ animal: s.animal, name: s.name || 'เพื่อน', team: teamOf(i), pid: s.ctrl === 'bot' ? '' : s.ctrl === 'net' ? s.pid || '' : myPid() })),
    mine: () => guest() ? on.mine : cfg.slots.findIndex(s => s.ctrl !== 'bot' && s.ctrl !== 'net'), show: () => w ? ['count', 'play', 'pause', 'over'].includes(mode) && !brief && !solo() && !quest && !coach : here() === 'room' && !!on.role,
    sent: () => { if (!on.role) return; if (guest()) pubGuest(); else pubHost(true); if (here() === 'room') paint(); } });
  const guide = CP.Guide({ view, icon, keys: () => onPad() ? ['tgrab', 'tact'].map(id => hold => (hold ? 'กดค้างปุ่ม' : 'กดปุ่ม') + $(id).lastElementChild.textContent) : hints().map(k => hold => /คลิก/.test(k) ? k + (hold ? 'ค้าง' : '') : (hold ? 'กดค้าง ' : 'กด ') + k) });
  function draw(dt) {
    waveBar(dt); plateCard(dt);
    flyIn(); view.game(w, dt, { p1: 'คุณ', hints: { p1: onPad() ? null : hints() } });
    if (ctl.map === 'on') minimap(w, view.yaw || 0, performance.now());
    skills(); gagHud(); teach(); guide.frame(w, tipLevel(), dt); for (const c of $('orders').children) c.classList.toggle('aim', !quest && guide.order === +c.dataset.id);
  }
  // ครูสอนครัว: ลูกศรชี้สถานี กับแถบบอกขั้นตอน ใช้ในรอบฝึกเท่านั้น ภารกิจในเรื่องใช้ js/guide.js
  let said = ''; function teach() {
    const on = !!w && mode === 'play' && coach, p = on && w.players.find(p => p.ctrl === 'p1'), dr = on && coach.drill, c = p && (dr ? dr.tip(w) : CP.coach(w, p)), box = $('coach'); for (const [e, k] of [['tdash', 'dash'], ['tgag', 'prank']]) $(e).classList.toggle('hint', !!(dr && c && c.now && c.key === k)); box.classList.toggle('hot', !!(dr && c && c.now)); if (box.hidden !== !c) box.hidden = !c; if (!c) { said = ''; return; } if (c.x !== undefined) view.guide(c, $('orders').getBoundingClientRect().bottom);
    const key = !c.key ? '' : ['dash', 'prank'].includes(c.key) ? PRESS[c.key][onPad() ? 1 : 2] : onPad() ? `ปุ่ม${c.key === 'act' ? 'ทำ' : 'หยิบ'}` : c.key === 'act' ? 'คลิกขวา หรือ G' : 'คลิกซ้าย หรือ F', id = c.step + c.text + key; if (id === said) return; said = id;
    box.innerHTML = `<ol>${(dr ? CP.DRILL : CP.COACH).map(([t, i], k) => `<li class="${k < c.step ? 'ok' : k === c.step ? 'now' : ''}">${svg(k < c.step ? 'check' : i)}<span>${t}</span></li>`).join('')}</ol><p>${c.text}${key ? `<kbd>${key}</kbd>` : ''}</p>`;
  }

  const cardId = v => typeof v === 'string' && /^[0-9a-f]{32}$/.test(v) ? v : '', myCard = () => acc.me && acc.me.card || ''; // รหัสโปรไฟล์ ให้เพื่อนในห้องแตะดูได้
  /* ---------- ออนไลน์: ฝั่งโฮสต์ ---------- */
  function seats() { // จัดที่นั่งให้คนที่เข้ามา คืนให้บอทเมื่อหลุดเกิน 3 วินาที
    const now = performance.now(); let dirty = false; const set = (i, s) => { const old = cfg.slots[i]; cfg.slots[i] = { animal: old.animal, ...s }; dirty = true; if (w) { if (s.ctrl === 'bot') acc.gone(i); else acc.drop(); const p = w.players[i]; p.ctrl = s.ctrl; p.bot = s.ctrl === 'bot' ? {} : null; p.chopping = false; label(); } };
    cfg.slots.forEach((s, i) => { if (s.ctrl === 'bot' && s.away && now - s.away.at > 120000) delete s.away; if (s.ctrl !== 'net') return; if (on.peers.has(s.peer)) { s.gone = 0; return; } s.gone = s.gone || now; if (now - s.gone > 3000) { S.play('leave'); toast(s.name + ' หลุดไปแล้ว AI เล่นแทนให้' + (acc.run && fair ? ' เล่นต่อได้ ชนะยังได้ดาว' : '')); set(i, { ctrl: 'bot', away: { sid: s.sid || '', at: now } }); } }); // จำที่นั่งไว้ 2 นาที เจ้าของกลับมาได้ที่เดิม
    for (const [id, r] of on.peers) {
      const nm = [...String(r.data.nm || 'เพื่อน')].slice(0, 12).join(''); let at = cfg.slots.findIndex(s => s.peer === id);
      const back = at < 0 ? cfg.slots.findIndex(s => s.away && s.away.sid && s.away.sid === CP.pid(r.data.s)) : -1; // คนเดิมหลุดไปแล้วกลับมา
      if (at < 0 && back < 0 && acc.run && w && mode !== 'result') continue; // ตานับดาวเริ่มแล้ว คนมาใหม่รอดูจนจบ
      if (back >= 0) { const b = cfg.slots[back]; delete b.away; r.c = r.c ?? 0; r.w = r.w ?? 0; r.grab = r.act = r.dash = undefined; const pid0 = CP.pid(r.data.p); b.ctrl = 'net'; b.peer = id; b.name = nm; b.pid = pid0; b.sid = CP.pid(r.data.s); dirty = true; if (w) { const p = w.players[back]; p.ctrl = 'net'; p.bot = null; p.chopping = false; label(); } S.play('join'); toast(nm + ' กลับเข้าที่นั่งเดิมแล้ว'); at = back; }
      if (at < 0) { const c = t => cfg.slots.filter((s, i) => teamOf(i) === t && s.ctrl !== 'bot').length, qs = N.num(r.data.qs, -1), pick = qs >= 0 && qs < cfg.slots.length && cfg.slots[qs].ctrl === 'bot' && teamOf(qs) === (qs >= cfg.slots.length / 2 ? 1 : 0) ? qs : -1, free = pick >= 0 ? pick : [...cfg.slots.keys()].filter(i => cfg.slots[i].ctrl === 'bot').sort((a, b) => c(teamOf(a)) - c(teamOf(b)))[0]; if (free === undefined) continue; at = free; r.c = r.c ?? 0; r.w = r.w ?? 0; r.grab = r.act = r.dash = undefined; set(at, { ctrl: 'net', peer: id, name: nm, ...(CP.ANIMALS[cfg.slots[at].animal].set ? { animal: spare() } : {}) }); S.play('join'); toast(nm + ' เข้าห้องแล้ว'); }
      const S1 = cfg.slots[at], pid = CP.pid(r.data.p), gsid = CP.pid(r.data.s), mic = r.data.t === 1; const card = cardId(r.data.q); if (S1.pid !== pid || S1.sid !== gsid || !!S1.mic !== mic || S1.card !== card) { S1.card = card; S1.pid = pid; S1.sid = gsid; S1.mic = mic; dirty = true; } chat.hear(id, r.data.e, at);
      if (cfg.slots[at].name !== nm) { cfg.slots[at].name = nm; dirty = true; if (w) label(); }
      if (mode === 'play' || mode === 'count' || mode === 'pause' || mode === 'over') continue;
      const f = Array.isArray(r.data.f) && r.data.f[0] === cfg.slots[at].animal ? CP.wearCode(CP.wearParse(r.data.f[1])) : CP.PLAIN; if (cfg.slots[at].wear !== f) { cfg.slots[at].wear = f; dirty = true; }
      const [q, to2] = Array.isArray(r.data.c) ? r.data.c : [0]; if (q !== r.c) { r.c = q; if (CP.ANIMALS[to2] && take(at, to2)) { view.hop(at); dirty = true; } }
      const [n, to] = Array.isArray(r.data.w) ? r.data.w : [0]; if (n !== r.w) { r.w = n; if (cfg.slots[to] && cfg.slots[to].ctrl === 'bot') { const me = cfg.slots[at]; cfg.slots[at] = cfg.slots[to]; cfg.slots[to] = me; dirty = true; } }
    }
    if (dirty && !w) drawLobby(); return dirty;
  }
  function hostPeers(list) {
    const ids = new Set(list.map(p => p.id)); for (const id of [...on.peers.keys()]) if (!ids.has(id)) on.peers.delete(id); const n = on.peers.size;
    for (const { id, data } of list) { const r = on.peers.get(id); if (r) r.data = data; else if (on.peers.size < 12) on.peers.set(id, { data }); }
    on.lk = on.lk || {};
    for (const { id, data } of list) { if (!data || typeof data !== 'object') continue; const old = on.lk[id] || {};
      if (data.pq && data.pq !== old.pq && mode === 'play') startVote(data.nm || 'เพื่อน');
      if (on.vote && data.py === on.vote.id && old.py !== data.py) on.vote.yes.add(id);
      on.lk[id] = { pq: data.pq, py: data.py }; }
    for (const { id, data } of list) { const r = on.peers.get(id); if (r) r.data = data; else if (on.peers.size < 12) on.peers.set(id, { data }); } seats(); if (n !== on.peers.size && !w) drawLobby(); if (!w) drawReady(guest());
  }
  const phase = () => LOB.includes(mode) ? 'lobby' : mode;
  // ไอดี PeerJS ดิบกับรหัสเครื่องของแต่ละที่นั่ง ให้ทุกเครื่องรู้ว่าใครอยู่ในห้อง ใช้ตอนย้ายหัวห้อง
  const gidOf = i => { const s = cfg.slots[i]; if (s.ctrl === 'net') return ((on.peers.get(s.peer) || { data: {} }).data || {}).gid || ''; if (s.ctrl === 'bot') return ''; return myGid(); };
  const sidOf = i => { const s = cfg.slots[i]; if (s.ctrl === 'net') return ((on.peers.get(s.peer) || { data: {} }).data || {}).s || s.sid || ''; if (s.ctrl === 'bot') return ''; return sid; };
  function pubHost(force) {
    if (!on.link) return; const now = performance.now(); if (!force && now - on.sent < 50) return; seats();
    const o = { h: 1, m: phase(), id: on.gid, l: { s: cfg.slots.map((s, i) => [s.animal, s.ctrl === 'bot' ? 0 : 1, s.ctrl === 'net' ? s.name : s.ctrl === 'bot' ? '' : on.name, s.peer || '', wearOf(i), s.ctrl === 'net' ? s.pid || '' : s.ctrl === 'bot' ? '' : myPid(), s.ctrl === 'net' ? (s.mic ? 1 : 0) : chat.on ? 1 : 0, s.ctrl === 'net' ? s.card || '' : s.ctrl === 'bot' ? '' : myCard(), gidOf(i), sidOf(i)]), e: cfg.slots.map(s => s.ctrl === 'bot' ? 0 : s.ctrl === 'net' ? (on.peers.get(s.peer) || { data: {} }).data.e || 0 : chat.me), m: cfg.bmap, d: cfg.menu, v: cfg.level, t: cfg.time, g: cfg.prank ? 1 : 0 } };
    if (w) { if (acc.run) o.r = acc.run; if (mode === 'count') o.c = Math.round(count * 100); o.g = N.encode(w, on.ev, cfg.slots.map(s => { const r = on.peers.get(s.peer); return r && Array.isArray(r.data.i) ? N.num(r.data.i[5], 0, 1e12) : 0; })); o.g.u = cfg.slots.map(s => s.ctrl === 'net' ? s.peer || '' : s.ctrl === 'bot' ? '' : '#'); } // u = ใครนั่งช่องไหน ให้เครื่องอื่นรู้ที่นั่งของตัวเองแน่นอน
    if (on.vote) o.pv = { id: on.vote.id, by: on.vote.by };
    if (on.confirm) o.cf = Math.max(1, Math.ceil((on.confirm.until - performance.now()) / 1000));
    if (on.nd && (!on.nd.at || performance.now() - on.nd.at < 8000)) { o.nd = on.nd; on.nd.at = on.nd.at || performance.now(); }
    else { const k = JSON.stringify(o); if (k === on.key && !force) return; on.key = k; }
    if (w) on.key = ''; on.sent = now; on.link.publish(N.fit(o));
  }

  /* ---------- ออนไลน์: ฝั่งผู้เข้าห้อง ---------- */
  function pubGuest() { const i = on.in || [0, 0, 0]; if (on.link) { on.sent = performance.now(); on.link.publish({ nm: on.name, f: on.mine >= 0 ? [cfg.slots[on.mine].animal, mineWear(cfg.slots[on.mine].animal)] : 0, c: on.c, w: on.w, e: chat.me, p: myPid(), s: sid, gid: myGid(), qs: on.queued ? on.queued.seat : -1, q: myCard(), t: chat.on ? 1 : 0, i: [...(on.menu || mode !== 'play' || document.hidden ? [0, 0, 0] : i), on.g, on.a, Math.round(on.sent), on.k || 0, on.q || 0], rd: on.ready ? 1 : 0, pq: on.pq || 0, py: on.py || 0, lk: on.lk || 0 }); } }
  function guestPeers(list) {
    const h = list.find(p => p.id === on.hostId) || (!on.hostId && list[0]);
    if (!h) { if (on.hostId && !on.lost) on.lost = setTimeout(() => leave('หัวห้องออกจากห้องแล้ว'), 15000); return; }
    clearTimeout(on.lost); on.lost = 0; on.hostId = h.id; if (h.data === on.raw) return; on.raw = h.data;
    try { fromHost(h.data); } catch (e) { console.warn('ข้อมูลจากหัวห้องมีปัญหา', String(e).slice(0,300)); }
  }
  function fromHost(o) {
    // พักเกม: เห็นคำขอของคนอื่นแล้วต้องกดยอม ; ช่วงยืนยันพร้อม ; คำเตือนกดพร้อม
    if (!on.role) return;
    if (o.pv) { if (!on.vote || on.vote.id !== o.pv.id) { on.vote = { id: o.pv.id, by: String(o.pv.by || 'เพื่อน').slice(0, 12) }; if (on.py !== o.pv.id) $('yepause').hidden = false; toast(`${on.vote.by} ขอพักเกม ต้องให้ทุกคนยอม (8 วินาที)`); } }
    else if (on.vote) { on.vote = null; $('yepause').hidden = true; }
    const cf = N.num(o.cf); if (guest()) { if (cf > 0 && on.cf !== cf) { if (!on.cf && !on.ready) toast('หัวห้องกดเริ่มแล้ว กดพร้อมด้วย!'); on.cf = cf; warnT = Date.now() + 8000; } else if (!cf && on.cf) on.cf = 0; if (!w) drawReady(true); }
    if (o.nd && guest() && !on.ready && o.nd.id !== on.ndSeen) { on.ndSeen = o.nd.id; warnT = Date.now() + 8000; toast(`${String(o.nd.by || 'หัวห้อง').slice(0, 12)} เตือน: กดพร้อมด้วยนะ`); if (!w) drawReady(true); }
    const L = o.l; if (L && L.s && ![2, 4, 8].includes(L.s.length)) return; const E = Array.isArray(L.e) ? L.e : []; delete L.e; const key = JSON.stringify([L, on.link && on.link.me]); let fresh = false;
    if (key !== on.lkey) {
      on.lkey = key; fresh = true; const old = cfg.slots.map(s => s.animal);
      cfg.duel = L.s.length === 2; cfg.squad = L.s.length === 8; cfg.slots = L.s.slice(0, 8).map(([a, c, name, peer, f, pid, mic, card, gid, gs], i) => ({ animal: CP.ANIMALS[a] ? a : i, ctrl: c ? 'net' : 'bot', name: [...String(name)].slice(0, 12).join(''), peer: String(peer), wear: CP.wearCode(CP.wearParse(f)), pid: CP.pid(pid), mic: mic === 1, card: cardId(card), gid: typeof gid === 'string' ? gid.slice(0, 60) : '', sid: typeof gs === 'string' ? gs.slice(0, 40) : '' }));
      on.mine = on.link && on.link.me ? cfg.slots.findIndex(s => s.peer === on.link.me) : -1; if (on.mine >= 0) cfg.slots[on.mine].ctrl = 'p1'; const me = on.mine < 0 ? '' : on.mine + ':' + cfg.slots[on.mine].animal; if (me !== on.me) { on.me = me; pubGuest(); } // เปลี่ยนตัวแล้วบอกโฮสต์ว่าตัวนี้ใส่ชุดอะไร
      cfg.mode = 'battle'; cfg.bmap = CP.MAPS[L.m] ? L.m : 0; cfg.menu = ids(CP.cleanMenu(L.d)); cfg.level = CP.LEVELS[L.v] ? L.v : 0; cfg.time = N.num(L.t); cfg.prank = !!L.g;
      if (w) { w.players.forEach((p, i) => { if (cfg.slots[i]) p.ctrl = cfg.slots[i].ctrl; }); label(); pads(); } else { drawLobby(); cfg.slots.forEach((s, i) => { if (s.animal !== old[i]) view.hop(i); }); }
    }
    cfg.slots.forEach((s, i) => { if (s.ctrl === 'net') chat.hear(s.peer || 'host', E[i], i); });
    const m = o.m;
    if (m === 'lobby') { if (w) { hostGone(); on.menu = false; lobby(); } return; }
    if (!o.g || !Array.isArray(o.g.p) || !o.g.p.length) return;
    const nP = o.g.p.length;
    if (!w || on.gid !== o.id) { // ปรับที่นั่งให้ตรงกับสถานะเกมจริง เผื่อข้อความที่นั่งมาช้ากว่าข้อความเริ่มเกม
      if (cfg.slots.length !== nP) { cfg.slots = cfg.slots.slice(0, nP); while (cfg.slots.length < nP) cfg.slots.push({ animal: -1, ctrl: 'bot' }); cfg.slots.forEach(s => { if (s.animal < 0) s.animal = spare(); }); cfg.duel = nP === 2; cfg.squad = nP === 8; }
      const u = Array.isArray(o.g.u) && o.g.u.length === nP ? o.g.u : null;
      if (u) { cfg.slots.forEach((s, i) => { if (s.ctrl === 'net' && !u[i]) { s.ctrl = 'bot'; delete s.peer; } }); const at = on.link && on.link.me ? u.indexOf(on.link.me) : -1; if (at !== on.mine) { if (on.mine >= 0 && cfg.slots[on.mine]) cfg.slots[on.mine].ctrl = 'bot'; on.mine = at; if (at >= 0) cfg.slots[at].ctrl = 'p1'; pubGuest(); } else if (at >= 0 && cfg.slots[at].ctrl !== 'p1') cfg.slots[at].ctrl = 'p1'; }
      if (on.mine >= 0 && cfg.slots[on.mine]) cfg.slots[on.mine].ctrl = 'p1';
    }
    if (!w || on.gid !== o.id) { // เริ่มเกมใหม่ หรือเพิ่งเข้ามากลางเกม
      on.gid = o.id; N.reset(); fair = !!o.r && counted(); acc.join(o.r, on.mine); S.start(); I.reset(); I.active = true; view.clearWorld(); noCards(); view.closePreview(); cheer = null; on.menu = false; on.buf = []; on.hist = []; on.seen = m === 'count' ? 0 : Math.max(0, ...o.g.e.map(e => N.num(e[0]))); on.off = null; on.pred = null;
      w = new CP.World({ map: stage(), level: cfg.level, prank: cfg.prank, players: cfg.slots.map((s, i) => ({ animal: s.animal, team: teamOf(i), ctrl: s.ctrl })) }); w.players.forEach(p => { p.bot = null; }); label();
      S.soon(stage().id); view.setMap(stage()); actors(); warmUp(); $('hud').classList.remove('alone'); [0, 1].forEach(i => { $('s' + i).previousElementSibling.textContent = CP.TEAMS[i].name; }); mode = m === 'count' ? 'count' : 'play'; count = N.num(o.c) / 100; overT = 0; if (on.mine < 0 && !acc.run) { big('กำลังดูการแข่ง', 1e9); toast('รอบนี้เริ่มแล้ว คุณจะได้ลงรอบหน้า'); } on.hm = ''; show('hud'); pads(); $('big').textContent = ''; intro(); $('hud').classList.toggle('rush', m !== 'count' && N.num(o.g.f) <= CP.RUSH * 10); ticketsKey = ''; document.activeElement && document.activeElement.blur(); if (mode === 'play') brief = false; if (mode === 'count' && count > 4) liveBrief();
    }
    if (brief && m === 'count' && Math.abs(count - N.num(o.c) / 100) > 0.4) count = N.num(o.c) / 100; if (brief && m !== 'count') endBrief();
    const now = performance.now(), t = N.num(o.g.t), off = t - now; on.off = on.off === null || off > on.off ? off : on.off + (off - on.off) * 0.02; on.buf.push({ t, g: o.g, done: false }); if (on.buf.length > 20) on.buf.shift();
    if (on.hm !== m) {
      const was = on.hm; on.hm = m; if (m === 'count') count = N.num(o.c) / 100;
      if (m === 'play' && mode === 'count') { big('ลุย!', 0.9); S.play('go'); mode = 'play'; I.clear(); }
      // หัวห้องที่ยังพักได้ (เช่นแอปเก่า) ห้ามแช่แข็งผู้เล่นนานเกิน 10 วินาที: จบเกม ฝั่งหัวห้องนับเป็นแพ้
      if (m === 'pause') { big('หัวห้องพักเกม', 1e9); if (mode === 'play') { clearTimeout(on.hpz); on.hpz = setTimeout(() => { if (on.hm === 'pause' && on.role) { hostGone(); leave('หัวห้องพักเกมนานเกิน 10 วินาที เกมสิ้นสุด'); } }, 10000); } } if (was === 'pause' && m === 'play') { $('big').textContent = ''; on.off = null; }
      if (m === 'over') { on.menu = false; show('hud'); big('หมดเวลา!', 3); mode = 'over'; }
      if (m === 'result' && mode !== 'result') { on.menu = false; N.decode(w, o.g, on.seen); w.events = []; finish(); }
    }
  }
  function guestFrame(dt, now) {
    if (mode === 'count') prepare(7);
    if (mode === 'count' && brief) { count = Math.max(0.61, count - dt); $('brgo').textContent = `เริ่มใน ${Math.max(1, Math.ceil(count - 3.6))}`; if (count <= 3.6) endBrief(); }
    else if (mode === 'count') { const c = Math.ceil(count - 0.6); count = Math.max(0.61, count - dt); const n = Math.ceil(count - 0.6); if (n > 0 && (n !== c || $('big').textContent === '')) { big(n, 9); S.play('beep'); } }
    const inp = mode === 'play' && !on.menu && on.mine >= 0 ? I.read(view.yaw) : {}; I.clear();
    if (inp.grab) on.g++; if (inp.act) on.a++; if (inp.dash) on.k = (on.k || 0) + 1; if (inp.prank) on.q = (on.q || 0) + 1; const i = [Math.round((inp.x || 0) * 100), Math.round((inp.z || 0) * 100), inp.held ? 1 : 0], edge = inp.grab || inp.act || inp.dash || inp.prank || (on.in && on.in[2] !== i[2]); on.in = i;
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
    if (left0 <= 10.5 && Math.ceil(left0) !== Math.ceil(w.left) && w.left > 0 && w.left <= 10) S.play(w.left <= 3 ? 'beep' : 'tick');
    if (bigT > 0 && (bigT -= dt) <= 0) $('big').textContent = ''; fx(); hud(); draw(dt);
  }

  /* ---------- ออนไลน์: เข้า/ออกห้อง ---------- */
  $('evplay').onclick = () => enter('home'); { let n = 0, t = 0; const h = $('opts').querySelector('h2'); h.onclick = () => { const q = performance.now(); n = q - t < 900 ? n + 1 : 1; t = q; if (n >= 5) { n = 0; perf.toggle(); } }; } $('opthelp').onclick = () => { if (!w) go('help'); };
  let toastT; function toast(t) { $('toast').textContent = t; $('toast').hidden = false; S.play('toast'); clearTimeout(toastT); toastT = setTimeout(() => { $('toast').hidden = true; }, 3500); }
  const setHash = h => { try { history.replaceState(null, '', h ? '#' + h : location.pathname + location.search); } catch (e) { try { location.hash = h; } catch (_) { /* ไม่มีผลกับการเล่น */ } } };
  let busy = false;
  async function connect(role, code, opt = {}) { // คืน true เมื่อเข้าห้องได้  opt = { pub: ห้องสาธารณะ, lad: ห้องจัดอันดับ }
    if (busy || on.role) return false; busy = true; on.pub = !!opt.pub; on.auto = !!opt.auto; lad = !!opt.lad; S.start(); say('กำลังเชื่อมต่อ…'); $('mkroom').disabled = $('joinroom').disabled = true;
    on.name = $('nick').value.trim() || (acc.me && acc.me.name) || 'เพื่อนปุย'; try { localStorage.setItem('kuanpui-nick', on.name); } catch (e) { /* ไม่จำชื่อก็ได้ */ }
    Object.assign(on, { code, peers: new Map(), raw: null, lkey: '', key: '', hostId: null, lost: 0, c: [0, 0], w: [0, 0], g: 0, a: 0, in: null, menu: false, mine: -1, me: '', ev: [], buf: [], hm: '', keep: JSON.stringify(cfg) }); let early = null;
    acc.ensure().catch(() => {});
    let link = null;
    try {
      N.reclaim = !!opt.migrate; link = await N.open(role === 'host', code, { peers: l => { if (!on.link) { early = l; return; } role === 'host' ? hostPeers(l) : guestPeers(l); }, closed: m => lost(m) });
      N.reclaim = false; on.link = link; on.role = role;
      if (link.fallback) toast('เน็ตนี้ต่อตรงไม่ได้ ใช้ช่องทางสำรอง (ช้ากว่าเล็กน้อย)');
      if (opt.migrate) { adoptGame(); return true; } // รับช่วงเกมต่อจากหัวห้องเดิม ไม่กลับไปหน้าห้องรอ
      cfg.mode = 'battle'; setHash('room-' + code.toLowerCase()); enter('room'); if (role === 'guest') { pubGuest(); if (early) guestPeers(early); } else { if (early) hostPeers(early); pubHost(true); } drawLobby(); say();
    } catch (e) { N.reclaim = false; if (link) try { link.close(); } catch (_) { /* ปิดไปแล้ว */ } lad = on.pub = false; say(e.message); }
    busy = false; $('mkroom').disabled = false; drawCode(); return !!on.role;
  }
  // หัวห้องหายกลางเกม: แจ้งเซิร์ฟเวอร์ว่าเรายังอยู่ ถ้าได้ชนะบายจะขึ้นบอก
  function hostGone() { if (acc.seat && w && mode !== 'result') acc.here().then(q => { if (q && q.stars > q.was) toast(`หัวห้องออกกลางเกม คุณชนะ ได้ ${q.stars - q.was} ดาว`); }); }
  function teardown() { clearTimeout(on.lost); on.role = null; on.pub = on.auto = lad = false; chat.stop(); if (on.link) on.link.close(); on.link = null; on.menu = false; on.peers.clear(); on.key = ''; on.lkey = ''; setHash(''); }
  /* ผู้เล่นในห้องหลุด (เน็ตสะดุด ล็อกจอ ปิดแอป): ไม่นับแพ้ กลับเข้าที่นั่งเดิมเอง หัวห้องให้ AI เล่นแทนไปก่อน */
  const retry = { n: 0, t: 0 };
  function lost(msg) {
    if (!on.role) return; if (!guest()) { leave(msg); return; }
    if (canMove()) { moveHost(msg); return; } // ห้องเล่นทั่วไป: ย้ายหัวห้อง ไม่ตัดเกมทิ้ง
    const code = on.code; hostGone(); teardown(); $('reconnmsg').textContent = msg || 'สัญญาณขาดหาย'; retry.n = 0; $('reconn').hidden = false; tryAgain(code);
  }
  /* ---------- ย้ายหัวห้อง: หัวห้องหลุดระหว่างเกม (ห้องเล่นทั่วไป ไม่นับดาว) ----------
     ทุกเครื่องรู้ไอดี PeerJS ของกันจากหน้าห้องรอ คนที่ไอดียิ่งน้อยก็ยิ่งได้เป็นหัวห้องคนแรก (ทุกเครื่องเลือกคนเดียวกัน)
     หัวห้องใหม่ได้รหัสห้องเดิมคืนแล้วเปิดเกมต่อจากสถานะที่มันจำไว้  ตำแหน่งเดิมของหัวห้องเก่ากลายเป็นที่นั่งว่าง
     เจ้าของกลับมาทันใน 2 นาที ก็ได้ที่นั่งเดิมคืนเหมือนคนอื่น */
  let mig = null;
  const canMove = () => !acc.run && w && ['count', 'play', 'pause', 'over'].includes(mode) && cfg.slots.length > 1;
  function moveHost(msg) {
    const code = on.code, me = myGid(); clearTimeout(retry.t);
    const others = [...new Set(cfg.slots.filter(s => s.gid && s.gid !== me && /^kuanpui-g[a-z0-9]{5}-/.test(s.gid)).map(s => s.gid))]; // เฉพาะผู้เข้าห้อง PeerJS ไม่เอาไอดีหัวห้องเก่าหรือคนที่เข้ามาทางสำรอง
    teardown(); mig = { n: 0, boss: !others.length || others.every(g => g > me), code, why: msg };
    $('reconnmsg').textContent = mig.boss ? 'หัวห้องหลุด คุณรับช่วงเป็นหัวห้องใหม่…' : 'หัวห้องหลุด กำลังย้ายไปหัวห้องใหม่…'; $('reconn').hidden = false; migTry();
  }
  function migTry() {
    if (!mig) return; clearTimeout(mig.t); if (++mig.n > 30 || on.role) { if (on.role) { mig = null; return; } mig = null; $('reconn').hidden = true; leave('ย้ายหัวห้องไม่สำเร็จ ออกจากห้องแล้ว'); return; }
    $('reconntry').textContent = `${mig.boss ? 'รับช่วงห้อง' : 'เชื่อมต่อหัวห้องใหม่'} ครั้งที่ ${mig.n}`;
    mig.t = setTimeout(async () => {
      if (!mig || on.role) return;
      if (mig.boss) { const ok = await connect('host', mig.code, { migrate: 1 }); if (ok || on.role) return; mig.boss = false; migTry(); return; } // รับช่วงไม่ได้ ก็ลองไปเข้าหัวห้องที่อาจรับช่วงไปแล้ว
      const ok = await connect('guest', mig.code); if (!ok && !on.role) migTry();
    }, mig.n === 1 ? 50 : 1200);
  }
  function adoptGame() {
    const me = myGid(), now = performance.now();
    let mine = cfg.slots.findIndex(s => s.gid && s.gid === me); if (mine < 0) mine = cfg.slots.findIndex(s => s.ctrl !== 'bot' && s.pid === myPid()); if (mine < 0) mine = cfg.slots.findIndex(s => s.ctrl !== 'bot');
    cfg.slots = cfg.slots.map((s, i) => i === mine ? { animal: s.animal, ctrl: 'p1', name: on.name } : s.ctrl === 'net' ? { animal: s.animal, ctrl: 'bot', away: { sid: s.sid || '', at: now } } : { animal: s.animal, ctrl: 'bot' });
    if (w) { w.players.forEach((p, i) => { const s = cfg.slots[i]; if (!s) return; p.ctrl = s.ctrl; p.bot = s.ctrl === 'bot' ? {} : null; p.chopping = false; }); acc.drop(); label(); pads(); }
    fair = false; on.mine = -1; on.menu = false; on.hm = ''; on.ev = []; on.seq = on.seen || 0; on.buf = []; on.off = null; mig = null; $('reconn').hidden = true;
    toast('คุณเป็นหัวห้องใหม่ เพื่อนกลับมาได้ที่เดิม'); big('รับช่วงห้องแล้ว', 1.5); S.play('join'); pubHost(true);
  }
  function tryAgain(code) {
    clearTimeout(retry.t); retry.n++; if (retry.n > 20) { $('reconn').hidden = true; leave('เชื่อมต่อใหม่ไม่ได้ ออกจากห้องแล้ว'); return; } $('reconntry').textContent = `กำลังลองใหม่ (ครั้งที่ ${retry.n})`;
    retry.t = setTimeout(async () => { if (on.role) return; const ok = await connect('guest', code); if (!ok) { if (!on.role) tryAgain(code); return; } $('reconn').hidden = true; toast('กลับเข้าที่นั่งเดิมแล้ว'); big('กลับมาแล้ว!', 1.2); S.play('join'); }, Math.min(6000, 500 * retry.n));
  }
  $('reconnout').onclick = () => { clearTimeout(retry.t); $('reconn').hidden = true; if (!on.role) lobby('home'); toast('ออกจากห้องแล้ว'); };
  function leave(msg, to = 'home') {
    if (!on.role) return; const g = guest(); if (g && msg) hostGone(); clearTimeout(retry.t); $('reconn').hidden = true; on.quit = true;
    // หนีจากเกมหาคู่แข่งที่เริ่มไปแล้ว = ติดโทษรอ (เซิร์ฟเวอร์ลงโทษทุกคนในห้องที่ถูกทิ้ง)
    if (on.queued && ['count', 'play', 'over'].includes(mode)) { toast('ออกก่อนจบเกม ครั้งต่อไปต้องรอ 5 นาที'); CP.Queue.leave(true); }
    on.queued = null; teardown();
    if (g) { const { mute, ...k } = JSON.parse(on.keep); Object.assign(cfg, k); } else cfg.slots.forEach((s, i) => { if (s.ctrl === 'net') { cfg.slots[i] = { animal: s.animal, ctrl: 'bot' }; if (w) { acc.gone(i); CP.toBot(w.players[i]); } } });
    on.peers.clear(); if (g || !w) lobby(to); if (msg) toast(msg);
  }
  const say = t => { $('onmsg').textContent = t || 'รหัสมี 5 ตัว ดูได้จากหน้าห้องของเพื่อน'; };
  function drawCode() { const c = $('code').value = $('code').value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); [...$('boxes').children].forEach((b, i) => { b.textContent = c[i] || ''; b.className = i === c.length ? 'on' : ''; }); $('joinroom').disabled = busy || c.length < 5; }
  function askRoom(code, inv) { if (on.role || busy) return; if (barred('online') && !inv) { drillFirst(() => askRoom(code)); return; } go('online'); say(code ? `เพื่อนชวนเข้าห้อง ${code}` : ''); if (code) { $('code').value = code; drawCode(); $('joinroom').focus(); if (inv && ($('nick').value.trim() || (acc.me && acc.me.name))) setTimeout(() => { if ((mode === 'lobby' || mode === 'online') && !on.role && !busy && $('code').value.toUpperCase() === code) connect('guest', code); }, 1200); } } // มาจากลิงก์ชวน: มีชื่ออยู่แล้วเข้าห้องเอง
    setTimeout(() => { if ((mode === 'lobby' || mode === 'online') && !on.role && !busy && $('code').value.toUpperCase() === code) connect('guest', code); }, 1200); // หน้าลิงก์ชวนเป็นโหมด 'online' ไม่ใช่ 'lobby' } } // มาจากลิงก์ชวน: มีชื่ออยู่แล้วเข้าห้องเอง
  $('code').oninput = () => { say(); drawCode(); }; $('mkroom').onclick = () => connect('host', N.newCode(), { pub: plaza.open }); $('joinform').onsubmit = e => { e.preventDefault(); if ($('code').value.length === 5) connect('guest', $('code').value); };
  async function share() { const t = N.onClaude() || location.protocol === 'file:' ? on.code : location.href; { try { if (navigator.share && /^https?:/.test(t)) { await navigator.share({ title: 'Cooking Party', text: 'มาเล่นครัวเดียวกันหน่อย! ห้อง ' + on.code, url: t }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(t); toast(t === on.code ? 'คัดลอกรหัสแล้ว' : 'คัดลอกลิงก์แล้ว'); } catch (e) { toast('คัดลอกไม่ได้ บอกรหัส ' + on.code + ' ให้เพื่อนแทน'); } }
  $('copyroom').onclick = share;
  try { $('nick').value = localStorage.getItem('kuanpui-nick') || ''; } catch (e) { /* ว่างไว้ */ }

  /* ---------- หาคู่แข่งอัตโนมัติ: ใช้คิวจับคู่ตามดาว (api/_core.js queue) ---------- */
  CP.Queue.acc = acc; let qr = null, qk = 's4';
  $('qkind').onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; qk = b.dataset.q; for (const x of $('qkind').children) x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); $('qnote').textContent = ''; };
  const qsay = t => { $('qnote').textContent = t; };
  $('qgo').onclick = () => {
    if (on.role || busy) return; if (qr) { qr.stop(false); qr = null; $('qm').hidden = true; return; }
    const party = $('qparty').value.split(/[\s,]+/).map(x => x.toLowerCase().replace(/[^0-9a-f]/g, '')).filter(x => /^(?:[0-9a-f]{8}|[0-9a-f]{32})$/.test(x)).slice(0, CP.QKIND[qk].seats / 2 - 1);
    const tooMany = $('qparty').value.trim() && !party.length; if (tooMany) { qsay('รหัสเพื่อนไม่ถูกต้อง (ดูรหัส 8 ตัวในหน้าโปรไฟล์)'); return; }
    const t0 = Date.now(); qsay(''); $('qm').hidden = false; $('qmmsg').textContent = 'กำลังหาคู่แข่ง…';
    qr = CP.Queue.start({ kind: qk, sim: CP.SIM, party }, r => {
      if (r.state === 'wait') $('qmmsg').textContent = `รอคู่แข่ง ${r.n}/${r.need} คน · ${Math.round((Date.now() - (r.since || t0)) / 1000)} วินาที${party.length ? ` · เล่นกับเพื่อน ${party.length} คน` : ''}`;
      else if (r.state === 'net') $('qmmsg').textContent = 'เน็ตสะดุด กำลังลองใหม่…';
      else if (r.state === 'cool') { qr = null; $('qm').hidden = true; toast(`คุณออกก่อนจบเกม ต้องรออีก ${Math.max(1, Math.ceil((r.until - Date.now()) / 60000))} นาที`); }
      else if (r.state === 'ready') { qr = null; $('qmmsg').textContent = 'เจอคู่แข่งแล้ว กำลังเข้าห้อง…'; startQ(r); }
    });
  };
  $('qmout').onclick = () => { if (qr) qr.stop(false); qr = null; $('qm').hidden = true; };
  async function startQ(r) {
    if (r.host) setSize(qk === 's4' ? 4 : 2); // หัวห้องจัดที่นั่งตามลำดับในคิวก่อน ผู้เข้าห้องจะถูกพาไปที่นั่งที่คิวให้
    const ok = await connect(r.host ? 'host' : 'guest', r.code, { auto: true });
    if (!ok) { $('qmmsg').textContent = $('onmsg').textContent || 'เข้าห้องไม่สำเร็จ'; setTimeout(() => { $('qm').hidden = true; }, 2600); return; }
    on.queued = { kind: qk, code: r.code, seat: r.seat, team: r.team }; pubGuest(); if (r.host) pubHost(true);
    toast(`เจอคู่แข่งแล้ว คุณอยู่ทีม ${r.team ? 'อัญชัน' : 'พริก'}`); setTimeout(() => { $('qm').hidden = true; }, 900);
  }
  if (acc && acc.qstatus) setTimeout(() => acc.qstatus().then(r => { if (r && r.penaltyUntil > Date.now()) $('qnote').textContent = `ติดโทษจากตาก่อน อีก ${Math.ceil((r.penaltyUntil - Date.now()) / 60000)} นาที`; }, () => {}), 2500);

  /* ---------- รายงานผู้เล่น (หัวห้องแนบรีเพลย์ทั้งเกมไปให้เซิร์ฟเวอร์ตรวจได้) ---------- */
  let lastRep = null, repCard = '', repWhy = '';
  const RWHY = [['afk', 'ไม่เล่น/หนี'], ['grief', 'ป่วนทีม'], ['cheat', 'ใช้โปรแกรมโกง'], ['badname', 'ชื่อไม่เหมาะสม'], ['other', 'อื่น ๆ']];
  function openRep() {
    const g = guest(), me = g ? on.mine : cfg.slots.findIndex(s => s.ctrl !== 'bot' && s.ctrl !== 'net'), list = cfg.slots.map((s, i) => [s, i]).filter(([s, i]) => i !== me && s.ctrl !== 'bot' && s.card);
    if (!list.length) { toast('ในห้องนี้ไม่มีคนอื่นให้รายงาน (ต้องมีบัญชีเกม)'); return; }
    repCard = repWhy = ''; $('repwhy').innerHTML = RWHY.map(([k, n]) => `<button data-w="${k}" aria-pressed="false">${n}</button>`).join(''); $('repwho').innerHTML = `<span>รายงานใคร:</span> ` + list.map(([s, i]) => `<button data-c="${s.card}" aria-pressed="false">${s.name || 'เพื่อน'}</button>`).join(' '); $('repok').textContent = lastRep ? 'แนบรีเพลย์ทั้งเกมแล้ว (เฉพาะหัวห้อง)' : 'ส่งได้ แต่แนบรีเพลย์ได้เฉพาะเครื่องหัวห้อง'; $('rep').hidden = false;
  }
  $('rep').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'repout') { $('rep').hidden = true; return; } if (b.id !== 'repsend') { const grp = b.dataset.c ? 'repwho' : 'repwhy'; for (const x of $(grp).querySelectorAll('button')) x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); if (b.dataset.c) repCard = b.dataset.c; else repWhy = b.dataset.w; return; }
    if (!repCard) { $('repok').textContent = 'เลือกคนที่จะรายงานก่อน'; return; } if (!repWhy) { $('repok').textContent = 'เลือกเหตุผลก่อน'; return; }
    $('repsend').disabled = true; $('repok').textContent = 'กำลังส่ง…';
    acc.ensure().then(() => acc.report({ room: on.code, card: repCard, why: repWhy, note: $('repnote').value, replay: lastRep || undefined })).then(() => { $('rep').hidden = true; toast('ได้รับรายงานแล้ว ทีมงานจะตรวจสอบ'); }, e => { $('repok').textContent = { slow: 'ส่งบ่อยเกินไป ลองพรุ่งนี้', off: 'ยังไม่เปิดรับรายงาน', net: 'เน็ตไม่ดี ลองใหม่' }[e.message] || 'ส่งไม่ได้ ลองใหม่'; }).finally(() => { $('repsend').disabled = false; });
  };

  /* ---------- ตั้งด่านแบทเทิล: หัวห้องเลือกฉาก เมนู บอท เวลา ---------- */
  let draft = null; const chips = (id, cur, key) => { $(id).innerHTML = [['', 'ทั้งหมด'], ...Object.entries(CP.METHODS).map(([k, m]) => [k, m.name])].map(([k, n]) => `<button data-${key}="${k}" aria-pressed="${k === cur}">${k ? CP.ico(k) : ''}${n}</button>`).join(''); };
  const dishCard = (r, a) => `<button ${a}>${icon('plate:' + r.id)}<span>${r.name}</span>${rate(r)}${svg('check')}</button>`;
  function openSetup() { legal(); draft = { map: cfg.bmap, menu: CP.cleanMenu(cfg.menu), level: cfg.level, time: cfg.time, prank: cfg.prank, msg: '', only: '' }; $('sgrid').innerHTML = [...MENU].sort((a, b) => owned(b) - owned(a)).map(r => dishCard(r, `data-d="${r.id}"${owned(r) ? '' : ` class="shut" aria-label="${r.name} ยังไม่ได้เปิดสูตร"`}`)).join(''); for (const b of $('sgrid').querySelectorAll('.shut use')) b.setAttribute('href', '#i-lock'); go('setup'); $('sgrid').scrollTop = 0; }
  function drawSetup() {
    const d = draft, M = CP.MAPS[d.map], n = d.menu.length, ok = n >= CP.LIMIT.min, N = CP.MAPS.length; $('spic').src = pic(M.id);
    $('smap').innerHTML = `<button data-sm="${(d.map + N - 1) % N}" aria-label="ฉากก่อนหน้า">${svg('back')}</button><b aria-live="polite">${M.name}</b><button data-sm="${(d.map + 1) % N}" aria-label="ฉากถัดไป">${svg('next')}</button>`; seg('levels', CP.LEVELS.map((l, i) => [i, l.name]), d.level, 'l'); seg('times', [[120, '2 นาที'], [180, '3 นาที'], [300, '5 นาที']], d.time, 't'); seg('pranks', [[1, 'แกล้งกันได้'], [0, 'ไม่แกล้ง']], d.prank ? 1 : 0, 'g');
    chips('sfilter', d.only, 'o'); $('sowned').textContent = `เปิดสูตรแล้ว ${MENU.filter(owned).length}/${MENU.length}`;
    for (const b of $('sgrid').children) { b.setAttribute('aria-pressed', d.menu.some(r => r.id === b.dataset.d)); b.hidden = !!d.only && !PAGES.some(r => r.id === b.dataset.d && r.m === d.only); }
    $('scount').textContent = `${n}/${CP.LIMIT.dishes} จาน`; $('schosen').hidden = !n; $('schosen').innerHTML = d.menu.map(r => `<button data-d="${r.id}" aria-label="เอา${r.name}ออก" title="${r.name}">${icon('plate:' + r.id)}</button>`).join(''); $('smsg').textContent = d.msg || (ok ? '' : `เลือกอย่างน้อย ${CP.LIMIT.min} จาน`); $('sok').disabled = !ok;
  }
  $('setup').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || mode !== 'setup' || 'back' in b.dataset) return; const x = b.dataset, d = draft; d.msg = '';
    const at = s => { const f = $('setup').querySelector(s); if (f) f.focus({ preventScroll: true }); };
    if (x.d) { const r = CP.RECIPES.find(r => r.id === x.d); if (!owned(r)) d.msg = `${r.name} ยังไม่ได้เปิดสูตร เล่นเนื้อเรื่องต่อก่อน`; else if (d.menu.includes(r)) d.menu = d.menu.filter(q => q !== r); else { d.msg = CP.menuOver([...d.menu, r]); if (!d.msg) d.menu = [...d.menu, r]; } drawSetup(); }
    else if (x.sm) { const i = [...$('smap').children].indexOf(b); d.map = +x.sm; drawSetup(); $('smap').children[i].focus(); }
    else if (x.l) { d.level = +x.l; drawSetup(); at('#levels [aria-pressed=true]'); } else if (x.t) { d.time = +x.t; drawSetup(); at('#times [aria-pressed=true]'); } else if (x.g) { d.prank = x.g === '1'; drawSetup(); at('#pranks [aria-pressed=true]'); } else if ('o' in x) { d.only = x.o; $('sgrid').scrollTop = 0; const l = $('sfilter').scrollLeft; drawSetup(); $('sfilter').scrollLeft = l; at('#sfilter [aria-pressed=true]'); }
    else if (b.id === 'sroll') { d.menu = CP.rollMenu(Math.random, MENU.filter(owned)); if (d.menu.length < CP.LIMIT.min) d.menu = [...CP.STARTERS]; d.only = ''; drawSetup(); const f = $('sgrid').querySelector('[aria-pressed=true]'); if (f) f.scrollIntoView({ block: 'nearest' }); } else if (b.id === 'sclear') { d.menu = []; drawSetup(); }
    else if (b.id === 'sok') { if (cfg.squad && !CP.MAPS[d.map].squad) { toast('ทีม 4x4 เล่นได้เฉพาะครัวใหญ่ ลองสลับเป็น Duo ก่อน'); return; } Object.assign(cfg, { mode: 'battle', bmap: d.map, menu: ids(d.menu), level: d.level, time: d.time, prank: d.prank }); back(); }
  });

  /* ---------- เมนูอาหาร และหน้ารายละเอียดทีละจาน ---------- */
  let only = '';
  function drawMenu() { chips('mfilter', only, 'o'); club.tally(); const L = PAGES.filter(r => !only || r.m === only), N = PAGES.filter(newDish); $('mcount').textContent = `ทำแล้ว ${L.filter(r => cooked(r.id)).length}/${L.length}`; if (N.length > 2) $('mfilter').insertAdjacentHTML('afterbegin', `<button id="mgot" class="sun">รับทั้งหมด ${N.length}</button>`); if (!$('mgrid').children.length) $('mgrid').innerHTML = PAGES.map(r => dishCard(r, `data-r="${r.id}"`)).join(''); [...$('mgrid').children].forEach((b, i) => { b.hidden = !!only && PAGES[i].m !== only; const ok = cooked(PAGES[i].id); b.classList.toggle('new', !ok); b.classList.toggle('hot', newDish(PAGES[i])); b.setAttribute('aria-label', PAGES[i].name + (ok ? '' : ' ยังไม่เคยทำ')); }); }
  $('mfilter').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'mgot') { club.gain(PAGES.filter(newDish).map(r => 'f:' + r.id)); drawMenu(); return; } only = b.dataset.o; const l = $('mfilter').scrollLeft; $('mgrid').scrollTop = 0; drawMenu(); $('mfilter').scrollLeft = l; $('mfilter').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); };

  const hints = () => I.pad ? ['A', 'X'] : ['คลิกซ้าย', 'คลิกขวา'];
  // มุมกล้อง: จำไว้ในเครื่อง ปุ่มคืนมุมเดิมโผล่เฉพาะตอนที่ปรับไปแล้ว
  try { const [y, z, u] = JSON.parse(ctl.cam || '[]').map(Number); if ([y, z, u].every(Number.isFinite)) Object.assign(view.user, { yaw: y, zoom: Math.max(0.6, Math.min(3, z)), up: Math.max(-0.75, Math.min(2.5, u)) }); } catch (e) { /* ใช้มุมเดิม */ }
  const keepCam = () => { const U = view.user; ctl.cam = orbit.moved ? JSON.stringify([ctl.view === 'near' ? 0 : U.yaw, U.zoom, U.up].map(v => +v.toFixed(3))) : ''; lens(); try { localStorage.setItem('kuanpui-ctl', JSON.stringify(ctl)); } catch (e) { /* ไม่จำก็ได้ */ } };
  const orbit = CP.Orbit({ view, on: () => !!w && ['count', 'play', 'over'].includes(mode) && !on.menu && !brief, changed: keepCam, grab: () => !onPad() && matchMedia('(hover:hover) and (pointer:fine)').matches ? $('gl') : null, freed: () => { if (mode === 'play') pause(); } }); lens(); $('cambtn').onclick = orbit.reset;
  const minimap = CP.Minimap($('map')), swap = () => { setLens(ctl.view === 'near' ? 'wide' : 'near'); toast(ctl.view === 'near' ? 'มุมบุคคลที่สาม' : 'มุมเห็นทั้งครัว'); }; $('viewbtn').onclick = swap;
  addEventListener('keydown', e => { if (e.code === 'KeyV' && !e.repeat && !e.ctrlKey && !e.metaKey && w && !$('viewbtn').hidden && ['count', 'play'].includes(mode) && !on.menu && !brief) swap(); });
  const camTip = () => onPad() ? 'ลากฉากเพื่อหมุน กางหรือหุบสองนิ้วเพื่อซูม' : 'เมาส์หรือ Q E หมุน  ล้อเมาส์ซูม  C กล้องกลับหลังตัว  V เห็นทั้งครัว' + (w && !solo() && !quest ? `  T หรือ 1 ถึง 8 ส่งอีโมจิ${on.role ? '  B เปิดปิดไมค์' : ''}` : ''); $('camtip').textContent = camTip();
  I.initTouch($('zone'), $('knob'), $('tgrab'), $('tact'), $('tdash'), $('tgag')); I.stick($('qknob'), $('qknob'));
  addEventListener('contextmenu', e => { if (I.active) e.preventDefault(); });
  /* ---------- บัญชีและอันดับ ---------- */
  let card = {}; try { card = CP.cardClean(JSON.parse(localStorage.getItem('kuanpui-card') || '{}')); } catch (e) { /* ยังไม่เคยตั้ง */ }
  const pal = () => (cfg.slots[guest() ? on.mine : 0] || cfg.slots[0]).animal; // ตัวละครบนโปรไฟล์คือตัวที่ใช้อยู่
  function applyState(s, same) { // ยึดความคืบหน้าของเซิร์ฟเวอร์ งานซ่อมกับบทที่เพิ่งดูในเครื่องนี้รวมเข้าไปด้วยถ้าเป็นบัญชีเดิม
    const Y = ui.story, h = s.story.shops.home, was = same ? { built: Y.built, seen: Y.seen } : { built: {}, seen: {} }; Y.load({ ...s.story, shops: { home: { ...h, built: { ...was.built, ...h.built }, seen: { ...was.seen, ...h.seen } } } }, 'home');
    const more = Object.keys(Y.built).length > Object.keys(h.built).length || Object.keys(Y.seen).length > Object.keys(h.seen).length; if (!same) { card = {}; closet = {}; stars = {}; best = {}; bag.load({}); keep('kuanpui-best', best); }
    if (s.extra.card) { card = CP.cardMerge(card, s.extra.card); keep('kuanpui-card', card); }
    closet = { ...s.extra.wear, ...closet }; for (const k in s.extra.stars) stars[k] = Math.max(+stars[k] || 0, s.extra.stars[k]); keep('kuanpui-story', Y.save()); keep('kuanpui-wear', closet); keep('kuanpui-stars', stars); bag.load(CP.Bag.merge(s.extra.bag, bag.save())); keep('kuanpui-bag', bag.save());
    $('nick').value = s.player.name; if (more) acc.saved(); if (LOB.includes(mode) && here() !== 'acc') drawLobby(); else if (mode === 'resto') ui.redraw();
  }
  acc = CP.Account({ toast, local: () => ({ save: ui.story.save(), extra: { wear: closet, stars, bag: bag.save(), card: { ...card, pal: CP.ANIMALS[pal()].id } } }), apply: applyState, gift: n => setTimeout(() => toast(`ได้ ${n.toLocaleString('en-US')} เหรียญ ขอบคุณที่มาช่วยทดสอบ`), 2500) });
  const keepBag = () => { keep('kuanpui-bag', bag.save()); acc.saved(); };
  club = CP.Club({ page: i => tome.open('fash', i), bag, icon, S, toast, medals, done: () => ui.story.next ? ui.story.next.c : CP.CHAPTERS.length, saved: keepBag, wear: (k, i) => { const v = CP.wearParse(mineWear(cfg.slots[wi].animal)); v[k] = i; closet[CP.ANIMALS[cfg.slots[wi].animal].id] = CP.wearCode(v); keep('kuanpui-wear', closet); openWear(canWear(wi) ? wi : 0, k); } });
  const homes = r => { const q = !CP.MAPS.some(m => m.menu.includes(r)) && CP.MISSIONS.find(x => x.kind === 'page' && x.r === r); return q ? [[pic(CP.MAPS[q.map].id), `ภารกิจ ${q.n} ในเนื้อเรื่อง`]] : CP.MAPS.filter(m => m.menu.includes(r)).map(m => [pic(m.id), m.name]); };
  const tome = CP.Tome({ $, icon: (k, n) => view.icon(k, n), view, club, dishes: PAGES, cooked: r => cooked(r.id), fresh: newDish, steps, chip, rate, homes, animal: () => cfg.slots[0].animal, on: () => mode === 'book', flip: () => S.play('page'), index: k => go(k), open: () => { if (mode === 'menu' || mode === 'fash') back(); else if (mode === 'book') tome.draw(); else go('book'); } });
  const openBook = i => tome.open('menu', i);
  // จบเกมหนึ่งตา นับให้อีเวนต์
  function tallyEvent(won) { const p = w.players[guest() ? on.mine : 0], s = p.stat, add = { game: 1, duel: quest || solo() ? 0 : 1, win: won ? 1 : 0, served: s.served, chop: s.chop, cook: s.cook, prank: s.prank, gold: s.gold || 0 }, t = CP.clock ? CP.clock() : Date.now(), L = bag.count(add, t), AW = bag.awards(); if (bag.dailyDone(t)) L.push({ e: CP.DAILYQ(t), i: 2 }); for (const ai of bag.tally(add)) { const x = AW[ai]; S.play('unlock'); setTimeout(() => toast(`ได้ความสำเร็จ: ${x.t} +${x.pay} กระดุม`), 1800); } keepBag(); if (L.length) toast(`${L[0].e.name}: ${L[0].e.goals[L[0].i][2]}ครบแล้ว รางวัลอยู่ในจดหมาย`); }
  const rk = { kind: 'rank', week: 1, map: 0, n: 0 };
  const badge = (R, c = '') => `<img class="badge ${c}" src="${CP.url(`art/ui/rank/rank${R.t}.webp`)}" alt="" draggable="false">`;
  const stars3 = R => R.d ? `<span class="divs" role="img" aria-label="${R.s} จาก 3 ดาว">${[0, 1, 2].map(i => `<s class="${i < R.s ? 'on' : ''}"></s>`).join('')}</span>` : `<span class="divs"><s class="on"></s>${R.s}</span>`;
  const ladder = R => `<div class="ladder">${CP.LEAGUE.map((r, i) => `<p class="${R && R.t === i ? 'on' : ''}">${badge({ t: i })}<b>${r}</b></p>`).join('')}</div>`;
  const who = (name, card) => card ? `<button class="lnk" data-card="${card}" aria-label="ดูโปรไฟล์ ${esc(name)}">${esc(name)}</button>` : esc(name);
  async function drawLeague() { // แรงก์ของเรา ขั้นทั้งหมด และลำดับผู้เล่น
    const id = ++rk.n, box = $('rklist'); box.innerHTML = '<p class="none">กำลังโหลด…</p>';
    try {
      const { rows, mine } = await acc.board({ kind: 'rank', week: !!rk.week }); if (id !== rk.n) return; const R = CP.rankOf(mine ? mine.stars : 0), link = acc.google && !acc.tied, left = R.d ? 3 - R.s : 0;
      box.innerHTML = `${rk.week || mine ? `<div class="mine">${badge(R, 'big')}<div><h3>${R.name}${stars3(R)}</h3><p>${rk.week ? left ? `อีก ${left} ดาวเลื่อนขั้น` : 'ขั้นสูงสุดแล้ว เก็บดาวต่อเพื่อไต่ลำดับ' : ''}${mine && mine.n ? `${rk.week ? ' · ' : ''}ลำดับที่ ${mine.n}` : ''}</p></div>${mine && mine.games ? `<p class="tally"><b>${mine.wins}</b> ชนะจาก ${mine.games} ตา${mine.streak > 1 && rk.week ? `<br> ชนะติดกัน ${mine.streak} ตา` : ''}</p>` : ''}</div>` : ''}${ladder(rk.week || mine ? R : null)}
        <button data-gd="rank">${CP.ico('help')}วิธีเก็บดาว</button>
        <h3>ลำดับผู้เล่น</h3>${rows.length ? `<ol>${rows.map(r => { const q = CP.rankOf(r.stars); return `<li class="${r.me ? 'me' : ''}${r.n < 4 ? ' top' : ''}"><i>${r.n}</i>${badge(q)}<span>${who(r.name, r.card)} <small>${q.name}</small></span>${stars3(q)}</li>`; }).join('')}</ol>` : `<p class="none">${rk.week ? 'ซีซันนี้ยังว่าง แข่งตาเดียวก็ขึ้นลำดับ' : 'ซีซันก่อนยังไม่มีผู้เล่น'}</p>`}${link ? '<button data-go="acc">ผูกบัญชีเพื่อขึ้นลำดับ</button>' : ''}`;
    } catch (e) { if (id === rk.n) box.innerHTML = `<p class="none">${acc.say(e)}</p>`; }
  }
  async function drawRank() {
    const all = rk.kind === 'rank'; seg('rkkind', [['rank', 'ดาว'], ['solo', 'เดี่ยว'], ['team', 'ทีม']], rk.kind, 'v'); seg('rkweek', all ? [[1, 'ซีซันนี้'], [0, 'ซีซันก่อน']] : [[1, 'สัปดาห์นี้'], [0, 'ตลอดกาล']], rk.week, 'v'); $('rkmaps').parentNode.hidden = all; $('rank').classList.toggle('all', all); if (all) { drawLeague(); return; }
    $('rkmaps').innerHTML = CP.MAPS.map((m, i) => `<button data-m="${i}" aria-pressed="${i === rk.map}" aria-label="${m.name}"><img src="${pic(m.id)}" alt="" draggable="false"></button>`).join('');
    const id = ++rk.n, M = CP.MAPS[rk.map], head = `<h3>${M.name}</h3>`, box = $('rklist'); box.innerHTML = head + '<p class="none">กำลังโหลด…</p>';
    try {
      const { rows } = await acc.board({ kind: rk.kind, week: !!rk.week, map: M.id }); if (id !== rk.n) return;
      box.innerHTML = head + (rows.length ? `<ol>${rows.map(r => `<li class="${r.me ? 'me' : ''}${r.n < 4 ? ' top' : ''}"><i>${r.n}</i><span>${who(r.name, r.card)}${r.mate ? ` <small>กับ</small> ${who(r.mate, r.mcard)}` : ''}</span><b>${r.score}</b></li>`).join('')}</ol>` : `<p class="none">${rk.kind === 'team' ? 'ยังไม่มีทีมขึ้นกระดาน เล่นออนไลน์กับเพื่อน เมนูประจำครัว 3 นาที' : 'ยังไม่มีใครขึ้นกระดานครัวนี้'}</p>`) + (acc.google && !acc.tied ? '<button data-go="acc">ผูกบัญชีเพื่อขึ้นกระดาน</button>' : '');
    } catch (e) { if (id === rk.n) box.innerHTML = head + `<p class="none">${acc.say(e)}</p>`; }
  }
  $('rkkind').onclick = $('rkweek').onclick = e => { const b = e.target.closest('button'); if (!b) return; const s = b.parentNode.id, i = [...b.parentNode.children].indexOf(b); if (s === 'rkkind') rk.kind = b.dataset.v; else rk.week = +b.dataset.v; drawRank(); $(s).children[i].focus(); };
  $('rkmaps').onclick = e => { const b = e.target.closest('button'); if (!b) return; rk.map = +b.dataset.m; const l = $('rkmaps').scrollLeft; drawRank(); $('rkmaps').scrollLeft = l; $('rkmaps').children[rk.map].focus({ preventScroll: true }); };
  function drawAcc() {
    const m = acc.me; if (document.activeElement !== $('myname')) $('myname').value = m ? m.name : $('nick').value; const by = m ? [m.line && 'LINE', m.google && 'Google'].filter(Boolean).join(' และ ') : '', can = [acc.line && 'LINE', acc.google && 'Google'].filter(Boolean).join(' หรือ '), G = !!by; $('acch').textContent = G ? `ผูกกับ ${by} แล้ว` : 'ยังไม่ได้ผูกบัญชี';
    $('accp').textContent = G ? 'เล่นต่อเครื่องอื่นได้ด้วยบัญชีเดียวกัน เราไม่เก็บอีเมลหรือชื่อจริง' : 'เซฟอยู่แค่ในเบราว์เซอร์นี้ ล้างข้อมูลแล้วหาย' + (can ? ` ผูก ${can} แล้วจะเล่นต่อเครื่องอื่นได้` : acc.site ? ` เข้าสู่ระบบด้วย LINE ได้ที่ ${acc.site} เกมที่เล่นไว้ที่นี่ไม่ย้ายตามไป` : ''); $('accout').hidden = !G; $('acclose').hidden = !m; $('acclose').textContent = 'ลบบัญชี'; sure = 0;
    tieBtns($('lbtn'), $('gbtn')); nsure = ''; drawName();
  }
  function tieBtns(l, g) { // ปุ่มผูกบัญชี ใช้ร่วมกันทั้งหน้าบัญชีกับหน้า login
    const m = acc.me; l.hidden = !(acc.line || acc.site) || !!(m && m.line); l.lastChild.textContent = acc.site ? 'ไปเข้าสู่ระบบที่เว็บหลัก' : 'เข้าสู่ระบบด้วย LINE'; g.hidden = !!(m && m.google) || !acc.google; if (g.hidden || g.childElementCount) return;
    acc.button(g, e => { if (e) toast(acc.say(e)); else if (here() === 'gate') { toast('เข้าสู่ระบบแล้ว'); passGate(); } else { toast('ผูกบัญชีแล้ว'); drawAcc(); } }).catch(e => { g.textContent = acc.say(e); });
  }
  // ชุดถัดไปที่ได้จากเหรียญรางวัลในโหมดท้าคะแนน
  function prize() { const n = medals(); return CP.WEAR.flatMap((c, k) => c.items.map((it, i) => ({ it, k, i }))).filter(x => x.it.need > n).sort((a, b) => a.it.need - b.it.need)[0]; }
  // ครัวของห้องจัดอันดับ: สุ่มจากครัวที่ผู้เล่นเปิดแล้ว สี่จานประจำครัว เวลา 3 นาที ตรงเงื่อนไขนับดาวเสมอ
  function rankRoom() {
    const L = CP.MAPS.map((m, i) => i).filter(openMap), pick = L.length > 1 ? L.filter(i => i !== cfg.bmap) : L, i = pick[Math.random() * pick.length | 0] || 0; let menu = []; for (let k = 0; k < 40 && !CP.houseMenu(menu, CP.MAPS[i]); k++) menu = CP.rollMenu(Math.random, CP.MAPS[i].menu);
    Object.assign(cfg, { bmap: i, menu: ids(menu), time: 180, prank: true });
  }
  $('lghow').onclick = () => howTo('rank');
  const plaza = CP.Plaza({ $, acc: () => acc, esc, pic, svg, badge, stars3, toast, say, here, connect, rankRoom, begin, leave, role: () => on.role, seated: () => on.mine >= 0, duel: () => cfg.duel, setDuel,
    // ห้องที่รอคนจริง: ห้องสาธารณะกับห้องจัดอันดับรอก่อนแล้วค่อยเสนอ AI ห้องเพื่อนเติมได้เลย
    host: () => on.role === 'host' && !w && LOB.includes(mode) ? { pub: on.pub, auto: on.auto, code: on.code, map: cfg.bmap, duel: cfg.duel, free: cfg.slots.filter(s => s.ctrl === 'bot').length, rank: lad, star: ranked(), sim: CP.SIM, key: [...on.peers.keys()].join() } : null });
  const prof = CP.Profile({ $, icon, badge, stars3, esc, S, acc: () => acc, extra: () => ({ stars, bag: bag.save() }), n: () => ui.story.n, made, card: () => ({ ...card, pal: CP.ANIMALS[pal()].id }), keep: v => { card = v; keep('kuanpui-card', card); acc.saved(); }, dishes: () => PAGES.filter(r => CP.STARTERS.includes(r) || cooked(r.id)), animal: pal, pal: card => pals.btn(card), seen: () => { pals.paint(); pals.load(); }, wear: () => mineWear(pal()), name: () => acc.me ? acc.me.name : $('nick').value.trim() || 'เชฟปุย', big: (a, t) => view.icon(`animal:${a}:0:${t}`, 320) });
  const pals = CP.Pals({ $, acc: () => acc, esc, S, toast, here, face: id => icon(`animal:${CP.ANIMALS.findIndex(a => a.id === id)}:0:${CP.PLAIN}`), role: () => on.role, busy: () => !!w || !!on.role,
    room: () => on.role ? { code: on.code, map: cfg.bmap, duel: cfg.duel } : null, calm: () => !w && !on.role && !busy && !asking && !$('load') && (mode === 'resto' ? !ui.talking : LOB.includes(mode)) && !['gate', 'brief', 'rotate'].includes(mode),
    host: async () => { if (barred('online')) { drillFirst(() => go('pals')); return false; } const ok = await connect('host', N.newCode()); if (!ok) toast($('onmsg').textContent); return ok; }, join: joinPal });
  async function joinPal(code) { if (barred('online')) { drillFirst(() => joinPal(code)); return; } if (mode === 'resto') lobby('home'); toast('กำลังเข้าห้อง…'); if (!await connect('guest', code)) toast($('onmsg').textContent); }
  const store = CP.Store({ $, S, toast, go, acc: () => acc, me: pal, own: allOwn, n: () => ui.story.n, big: a => view.icon(`animal:${a}:0:${CP.PLAIN}`, 256), bio: id => BIO[id], show: () => { actors(); store.cast().forEach((s, i) => { const a = s && view.actors[i]; if (a) { a.turn = a.spin = 0; view.hop(i); a.mood = { n: ['Excited', 'Proud', 'Laugh'][(s.animal + i) % 3], t: 1.9 }; } }); }, feel: n => view.keeperFeel(n), use: a => { if (guest()) { on.c = [on.c[0] + 1, a]; pubGuest(); back(); return; } const i = Math.max(0, cfg.slots.findIndex(s => s.ctrl === 'p1')); if (take(i, a)) { save(); enter(on.role ? 'room' : 'home'); toast(`ใช้${CP.ANIMALS[a].name}แล้ว`); } else toast('มีคนใช้ตัวนี้อยู่'); }, frame: () => card.frame || '', setFrame: id => { card = { ...CP.cardClean(card), frame: id, at: Date.now() }; keep('kuanpui-card', card); acc.saved(); toast(id ? 'ใส่กรอบแล้ว' : 'ถอดกรอบแล้ว'); } });
  /* ---------- หน้า login ----------
     ผู้เล่นใหม่เล่นจานแรกกับดูเรื่องเปิดร้านให้จบก่อน แล้วจึงถามว่าจะเข้าสู่ระบบหรือเล่นแบบ guest
     หลังจากนั้นเปิดเกมมาเจอหน้านี้ก่อนทุกครั้ง คนที่ผูกบัญชีไว้แล้วเข้าเกมเลย  โหลดหน้าใหม่ในแท็บเดิมไม่ถามซ้ำ */
  const tab = { get: k => { try { return sessionStorage.getItem('cooking-party-' + k); } catch (e) { return null; } }, set: (k, v) => { try { v ? sessionStorage.setItem('cooking-party-' + k, v) : sessionStorage.removeItem('cooking-party-' + k); } catch (e) { /* ถามใหม่ครั้งหน้า */ } } };
  let then = null, inside = !!tab.get('in') || /^#(room|line|pal)-/.test(location.hash), met1 = false; try { met1 = !!localStorage.getItem('kuanpui-gate'); } catch (e) { /* นับจากความคืบหน้าแทน */ }
  function loginable() { return acc.on && !acc.tied && !!(acc.line || acc.google || acc.site); }
  function gated() { return !inside && !on.role && !acc.site && loginable() && (met1 || !fresh()); }
  function drawGate() { if (!loginable()) { passGate(); return; } met1 = true; keep('kuanpui-gate', 1); tieBtns($('gtline'), $('gtgoogle')); }
  function passGate() { inside = true; tab.set('in', '1'); const f = then; then = null; if (f) f(); else enter('home'); }
  $('gtguest').onclick = passGate; $('hasacc').onclick = () => enter('gate');
  $('gtline').onclick = async () => { $('gtline').disabled = true; tab.set('from', 'gate'); await tryIt(acc.toLine); $('gtline').disabled = false; };
  let sure = 0; const tryIt = async f => { try { await f(); } catch (e) { toast(acc.say(e)); } };
  // ชื่อ: ตั้งฟรีครั้งเดียว กดยืนยันสองครั้ง ต่อไปใช้ใบเปลี่ยนชื่อ
  let nsure = '';
  function drawName(msg) {
    const m = acc.me, set = !!(m && m.named), n = acc.wallet.own.rename || 0, v = $('myname').value.trim(); $('myname').readOnly = set && !n;
    $('namemsg').textContent = msg || (!set ? 'ตั้งฟรีครั้งเดียว ครั้งต่อไปใช้ใบเปลี่ยนชื่อ' : n ? `มีใบเปลี่ยนชื่อ ${n} ใบ ใช้ครั้งละใบ` : 'เปลี่ยนชื่อต้องใช้ใบเปลี่ยนชื่อ');
    $('nameok').textContent = set && !n ? 'ดูใบเปลี่ยนชื่อ' : nsure && nsure === v ? `ยืนยันชื่อ ${v}` : set ? 'เปลี่ยนชื่อ' : 'ตั้งชื่อนี้'; $('nameok').disabled = !(set && !n) && (!v || (set && v === m.name));
  }
  $('nameform').onsubmit = async e => {
    e.preventDefault(); const v = $('myname').value.trim(); if ($('myname').readOnly) { store.open('rename'); go('store'); return; } if (nsure !== v) { nsure = v; drawName(); return; } nsure = '';
    try { $('myname').value = $('nick').value = await acc.name(v); drawName('บันทึกแล้ว'); } catch (x) { drawName(acc.say(x)); }
  }; $('myname').oninput = () => { nsure = ''; drawName(); };
  $('lbtn').onclick = async () => { $('lbtn').disabled = true; tab.set('from', ''); await tryIt(acc.toLine); $('lbtn').disabled = false; };
  $('accout').onclick = () => { keep('kuanpui-gate', 1); tab.set('in', ''); tryIt(acc.logout); }; $('acclose').onclick = () => { if (!sure++) { $('acclose').textContent = 'กดอีกครั้งเพื่อลบถาวร'; return; } tryIt(acc.remove); };
  ui = CP.StoryUI({ talk: scape.talk,  saved: () => acc.saved(), made: id => made.has(id), view, S, icon, rate, chip, haz, toast, cook, meet: (M, m) => meet.again(M, m), home: () => lobby('home'), free: () => lobby('solo'), me: () => cfg.slots[0].animal, wear: () => mineWear(cfg.slots[0].animal), flow });
  /* ---------- บังคับอัปเดต ---------- */
  // โหลดใหม่เฉพาะตอนอยู่นอกเกม ไม่ตัดจบรอบ หน้าสรุปผล บทพูด ห้องออนไลน์ หรือตอนพิมพ์อยู่
  const calm = () => !w && !on.role && !on.link && !asking && !$('load') && !/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName) && (LOB.includes(mode) || (mode === 'resto' && !ui.talking));
  const UPD = 'cooking-party-update', upd = CP.Updater({
    ask: acc.ver, safe: calm, hide: () => { $('update').hidden = true; }, show: () => { $('update').hidden = false; $('updnow').focus({ preventScroll: true }); },
    reload: () => { acc.flush(); location.reload(); }, stuck: () => toast('มีเวอร์ชันใหม่ ปิดแล้วเปิดเกมใหม่'),
    box: { get: () => { try { return sessionStorage.getItem(UPD); } catch (e) { return null; } }, set: v => { try { sessionStorage.setItem(UPD, v); } catch (e) { /* จำไม่ได้ก็โหลดใหม่ได้ */ } } },
  });
  $('updnow').onclick = () => upd.now(); upd.check(); let updAt = performance.now();
  setInterval(() => { const t = performance.now(), dt = Math.min(5, (t - updAt) / 1000); updAt = t; if (!document.hidden) upd.tick(dt); }, 500);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) upd.check(); }); addEventListener('pageshow', e => { if (e.persisted) upd.check(); });
  const tie = /^#line-([a-z0-9]{2,8})$/.exec(location.hash); if (tie) setHash(''); // เพิ่งกลับจากหน้าล็อกอินของ LINE
  const perf = CP.Perf(view, () => mode + (w ? ' ' + w.map.id : '')); // แตะคำว่า ตั้งค่า 5 ครั้ง หรือเปิดด้วย #perf
  const online = acc.boot().then(() => { if (mode === 'lobby' && scr === 'home' && gated()) enter('gate'); else if (mode === 'lobby') drawLobby(); });
  const tied = () => online.then(() => { if (mode !== 'lobby') return; if (tab.get('from') !== 'gate') enter('acc'); else { tab.set('from', ''); if (tie[1] === 'ok') tab.set('in', '1'); else inside = false; enter(tie[1] === 'ok' ? 'home' : 'gate'); } toast(tie[1] !== 'ok' ? acc.say(new Error(tie[1])) : acc.me ? 'ผูก LINE แล้ว' : acc.say(new Error('net'))); });
  CP.debug = { practice, acc, chat, ui, shop, cook, view, cfg, start, enter, go, pals, openWear, openPick, openSetup, openBook, finish, skip() { count = 0; }, get w() { return w; }, get mode() { return mode; }, get at() { return here(); }, on, connect };
  // เตรียมโมเดลอาหารไว้ก่อน จะได้ไม่สะดุดตอนหยิบชิ้นแรก ภาพของครัวแรกทำระหว่างหน้าโหลด
  const warm = [...CP.RECIPES.flatMap(r => [() => CP.foodGeo('plate:' + r.id), () => view.icon('plate:' + r.id, 320), () => view.img('plate:' + r.id)]), ...Object.keys(CP.INGS).flatMap(i => [...['raw', (CP.INGS[i].chop || CP.selfAt(i)) && 'chop', 'burnt'].filter(Boolean).map(s => () => CP.foodGeo(`ing:${i}:${s}`)), () => CP.foodGeo('bit:' + i), () => view.img(`ing:${i}:raw`), () => view.img(need(i))])];
  for (let i = CP.ANIMALS.length; i--;) if (!cfg.slots.some(s => s.animal === i)) warm.push(...CP.animalParts(i).reverse()); // ตัวที่เหลือเตรียมต่อทันทีหลังเข้าหน้าแรก (หยิบจากท้ายรายการก่อน)
  const first = [...CP.MAPS[cfg.map].menu.flatMap(r => [() => CP.foodGeo('plate:' + r.id), () => view.img('plate:' + r.id)]), ...cfg.slots.flatMap(s => CP.animalParts(s.animal)), ...seated().map(s => () => bird(s.animal, 0)), () => view.warm(cfg.slots.map((s, i) => ({ animal: s.animal, team: teamOf(i), wear: wearOf(i) }))), () => enter('home'), () => requestAnimationFrame(frame)], total = first.length, fill = $('load').querySelector('.prog i'); let ready = false;
  (function boot() { const f = first.shift(); if (f) { f(); fill.style.animation = 'none'; fill.style.width = 40 + 60 * (1 - first.length / total) + '%'; setTimeout(boot, 0); return; }
    if (!ready && !inside && (met1 || !fresh())) { ready = true; Promise.race([online, new Promise(ok => setTimeout(ok, 2500))]).then(boot); return; } // รอรู้ก่อนว่าต้องเจอหน้า login ไหม จะได้ไม่แวบหน้าแรก
  $('load').classList.add('bye'); setTimeout(() => $('load').remove(), 350); if (globalThis.BOOT) BOOT.done(); perf.ready(); if (S.early) S.early(); if (/perf/.test(location.hash)) perf.show(); const inv = /^#room-([a-z0-9]{5})$/i.exec(location.hash); if (inv) online.then(() => setTimeout(() => askRoom(inv[1].toUpperCase(), true), 300), () => {}); const pl = /^#pal-([0-9a-f]{8})$/i.exec(location.hash); if (pl) { setHash(''); online.then(() => { if (!pals.live) return; go('pals'); pals.fill(pl[1]); }); } if (tie) tied();
    (function next() { const f = warm.pop(); if (!f) return; if (!w && mode !== 'book') f(); else warm.push(f); setTimeout(next, w ? 1500 : 40); })(); })();
}
