// หน้าจอโหมดเนื้อเรื่อง: ร้านของเรา บทสนทนา งานซ่อม สมุดสูตร และการ์ดภารกิจ
globalThis.CP = globalThis.CP || {};
CP.StoryUI = function (c) { // c = ของที่ main.js ให้มา: view, S(เสียง), icon, rate, chip, needs, haz, me(), wear(), cook(ภารกิจ), home(), toast
  const $ = id => document.getElementById(id), KEY = 'kuanpui-story', read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  const story = new CP.Story(read()), save = () => { try { localStorage.setItem(KEY, JSON.stringify(story.save())); } catch (e) { /* จำไม่ได้ก็เล่นต่อได้ */ } if (c.saved) c.saved(); };
  let R = null, lastLeft = -1, talk = null, pick = null, pending = [], shown = -1, party = 0, sel = null; // sel = ภารกิจในการ์ดที่เปิดอยู่
  const task = id => CP.TASKS.find(k => k.id === id), img = (id, s = 0) => `<img src="${id === 'art' ? CP.artIcon(s) : c.view.icon(`part:${id}:${s}`, 160)}" alt="" draggable="false">`;
  const mins = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, wait = () => { const m = story.wait; return m >= 60 ? `${Math.floor(m / 60)} ชม. ${m % 60 ? m % 60 + ' นาที' : ''}`.trim() : `${m} นาที`; };
  const thumb = m => c.icon('plate:' + m.r.id, ''), tag = m => `<b class="qtag ${m.kind}">${CP.ico(CP.JOBICON[m.kind] || m.kind)}${CP.JOBS[m.kind][0]}</b>`;
  // คนในเรื่อง → ตัวละคร ชุด ชื่อ
  const who = k => k === 'me' ? { animal: c.me(), wear: c.wear(), team: 0, name: CP.ANIMALS[c.me()].name } : k === 'b' ? { animal: R.pal, wear: '', team: 1, name: CP.ANIMALS[R.pal].name } : { animal: CP.ANIMALS.findIndex(a => a.id === CP.CAST[k].animal), wear: CP.castWear(k), team: 0, name: CP.CAST[k].name };
  const board = CP.BoardUI({ view: c.view, S: c.S, who, resto: () => R, story }), shut = () => { R.pk = ''; R.sync(story); R.snap = true; };
  const busy = () => board.on || talk || pick || !$('qcard').hidden;

  /* ---------- หน้าร้าน ---------- */
  function draw() {
    const n = story.stars(), jobs = story.tasks(), can = jobs.filter(k => k.cost <= n).length, m = story.next, left = story.left, done = story.items().filter(k => k.id in story.built).length, set = story.parts(story.step); // แถบ = งานของขั้นนี้ ไม่บอกจำนวนทั้งเกม
    $('qrank').textContent = story.rank; $('qshops').hidden = story.level < CP.PART_ONE; $('qlevel').textContent = `ต่อเติมแล้ว ${done} อย่าง`; $('qbar').style.width = Math.round(set.filter(k => k.id in story.built).length / set.length * 100) + '%'; $('qstars').textContent = n; if (shown >= 0 && n > shown) { $('qstar').classList.remove('bump'); void $('qstar').offsetWidth; $('qstar').classList.add('bump'); } shown = n;
    $('qbadge').textContent = can; $('qbadge').hidden = !can; $('qpages').textContent = story.pages; lastLeft = left; $('qday').innerHTML = CP.OPEN_ALL ? 'เปิดทุกด่าน' : m && left === Infinity ? `ผ่านแล้ว <b>${story.n}</b>` : m ? `วันนี้เหลือ <b>${left}</b>/${story.day.max}` : 'ทำครบทุกภารกิจแล้ว'; $('qday').hidden = left === Infinity && !!m; $('qjobs').classList.toggle('hot', can > 0);
    $('qcook').innerHTML = m ? story.gate ? '<span><small>งานในร้านยังไม่ครบ</small>ซ่อมให้เสร็จก่อนออกเดินทาง</span>' : left ? `${thumb(m)}<span><small>${m.up ? 'ภารกิจต่อเติม' : 'ทำภารกิจ'} ${m.n}</small>${m.title}</span>` : `<span><small>วันนี้ทำครบแล้ว</small>เปิดอีกใน ${wait()}</span>` : '<span>จัดงานเลี้ยง</span>';
    $('qpins').innerHTML = jobs.map(k => `<button data-job="${k.id}" class="${k.cost <= n ? 'ok' : ''}" aria-label="${k.name} ใช้ ${k.cost} ดาว"><svg aria-hidden="true"><use href="#i-hammer"/></svg><span>${k.name}<b>${CP.ico('star')} ${Math.min(n, k.cost)}/${k.cost}</b></span></button>`).join('');
    const b = busy(); for (const e of [document.querySelector('.qfoot'), $('qpins'), $('qback')]) { e.classList.toggle('away', !!b); e.inert = !!b; } if (b && !$('qknob').hidden) CP.input.freeStick(); $('qknob').hidden = !!b; $('qpick').hidden = !pick; $('qsay').hidden = !talk;
  }
  function visit(sh) { if (sh === story.at) return; story.view = sh; shown = -1; R.focus = null; R.sync(story); R.snap = true; draw(); }
  const shopPic = i => `<img src="${c.view.icon('part:shop:' + i, 240)}" alt="">`;
  function shops() { // เลือกไปร้านไหน
    card(`<h2>ไปร้านไหนดี</h2><div class="qshops">${CP.SHOPS.map((s, i) => `<button data-shop="${i}" ${i === story.at ? 'class="on"' : ''}>${shopPic(i)}<b>${s.name}</b><small>${i === story.at ? 'อยู่ที่นี่' : story.rankOf(i)}</small></button>`).join('')}<div class="soon"><svg aria-hidden="true"><use href="#i-lock"/></svg><b>ที่ดินริมทะเล</b><small>ยังไม่เปิด</small></div></div><button data-ok class="cta">ปิด</button>`, true);
  }
  function enter(play) { // play = มาจากปุ่มเล่นต่อ: ถ้าไม่มีเรื่องค้างหรืองานซ่อมรออยู่ เปิดการ์ดภารกิจให้เลย
    c.view.g.clearRect(0, 0, c.view.w, c.view.h); R = R || new CP.Resto(c.view); talk = pick = null; pending = []; card(''); R.focus = null; story.view = null; story.view = story.active; R.enter(story, c.me(), 0, c.wear()); flow(); draw(); if (!busy()) $('qcook').focus({ preventScroll: true }); if (play && !busy() && story.n && story.can(story.next) && !story.tasks().some(k => k.cost <= story.stars())) mission(); }

  /* ---------- บทสนทนา ---------- */
  function flow() { // เล่นบทที่ค้างอยู่ทีละตอน แล้วตามด้วยการ์ดปลดล็อก
    if (board.on || talk || pick || !$('qcard').hidden) return; const t = pending.shift() || story.talk()[0]; if (!t) { draw(); return; } if (t.id) visit(CP.shopOf(t.c));
    if (t.kind === 'board') { board.open(t.pages, `บทที่ ${t.c + 1} ${CP.CHAPTERS[t.c].title}`, () => { story.seen[t.id] = 1; save(); shut(); flow(); }); draw(); return; }
    talk = { ...t, i: 0 }; R.focus = t.focus || null; line(); draw(); $('qnext').focus({ preventScroll: true });
  }
  function line() { const [k, mood, text] = talk.lines[talk.i], p = who(k); talk.who = k; talk.mood = mood; $('qface').src = c.view.portrait(p.animal, mood, p.wear, p.team); $('qwho').textContent = p.name; $('qline').textContent = text.replace(/ ๆ/g, '\u00a0ๆ'); $('qline').className = ''; void $('qline').offsetWidth; $('qline').className = 'in'; c.talk(p.animal, text); $('qsay').classList.toggle('mine', k === 'me'); $('qskip').hidden = talk.lines.length < 2 || talk.i === talk.lines.length - 1; }
  function next(skip) {
    if (!talk) return; if (!skip && ++talk.i < talk.lines.length) { line(); return; } const t = talk; talk = null; R.focus = null; if (t.id) { story.seen[t.id] = 1; save(); }
    if (t.up) { party = 3.5; card(`<h2>ร้านเลื่อนขั้น!</h2><p class="qbig">${story.rank}</p><p>ใคร ๆ ก็พูดถึงร้านเรา</p><button class="cta" data-ok>เยี่ยมไปเลย</button>`); c.S.play('rankup'); }
    else if (t.kind === 'close' && CP.CHAPTERS[t.c + 1] && t.c + 1 !== CP.PART_ONE) unlock(t.c + 1); else if (t.kind === 'end') { R.party(); c.S.play('rankup'); card(t.id === 'end' ? `<h2>ร้านของเราเปิดเต็มตัวแล้ว</h2><p>ยายยกตึกเก่าริมน้ำสามคูหาให้ทำเป็นสาขาสอง กลับมาร้านนี้ได้ทุกเมื่อ</p><div class="qshops"><div>${shopPic(1)}<b>${CP.SHOPS[1].name}</b></div></div><button class="cta" data-ok>ไปต่อ</button>` : `<h2>ขอบคุณที่ช่วยกันสร้างร้าน</h2><p>ได้แบบร้านริมทะเลแล้ว ระหว่างนี้เล่นภารกิจเดิมหรือแต่งร้านต่อได้</p><button class="cta" data-ok>กลับร้าน</button>`); }
    draw(); flow();
  }
  const gifts = ch => `<p>งานร้านที่รออยู่</p><div class="qrow">${story.parts(ch).map(k => `<figure class="qgift">${img(k.id)}<figcaption>${k.name}</figcaption></figure>`).join('')}</div>`;
  function unlock(ch) { const m = CP.MAPS[ch % CP.MAPS.length]; c.S.play('unlock'); if (ch >= CP.PART_ONE) { card(`<p>${m.name}</p><h2>${CP.CHAPTERS[ch].title}</h2>${gifts(ch)}<button class="cta" data-ok>ไปต่อ</button>`); return; } card(`<p>ปลดล็อกครัวใหม่</p><h2>${m.name}</h2><p>${m.kitchen}</p><div class="qrow">${m.menu.map(r => c.icon('plate:' + r.id, r.name)).join('')}</div><button class="cta" data-ok>ไปต่อ</button>`); }
  function card(html, wide) { const e = $('qcard'); e.hidden = !html; $('qcardin').innerHTML = html || ''; $('qcardin').classList.toggle('wide', !!wide); if (html) { $('qcardin').scrollTop = 0; const b = $('qcardin').querySelector('[data-ok],.cta,button'); if (b) b.focus({ preventScroll: true }); } if (R) draw(); }

  /* ---------- งานซ่อมร้าน ---------- */
  function jobs() {
    const n = story.stars(), T = story.tasks(), B = story.items().filter(k => k.id in story.built && k.styles), over = story.items().every(k => k.id in story.built);
    const nxt = CP.CHAPTERS[story.step].rank, soon = T.length ? null : story.items().find(k => k.from > story.n && k.ch === story.chapter);
    card(`<h2>งานในร้าน <span class="qn">${CP.ico('star')} ${n}</span></h2>${T.length ? `<p>ทำครบชุดนี้ ร้านจะเลื่อนเป็น <b>${nxt}</b></p><ul class="qjobs">${T.map(k => `<li>${img(k.id)}<div><b>${k.name}</b><small>${k.styles ? 'เลือกได้ 3 แบบ' : 'แบบเดียว'}</small></div><button data-job="${k.id}" class="${n >= k.cost ? 'ok' : ''}">${CP.ico('star')} ${k.cost} ${n >= k.cost ? 'ทำเลย' : 'ดาวไม่พอ'}</button></li>`).join('')}</ul>` : soon ? `<ul class="qjobs"><li>${img(soon.id)}<div><b>${soon.name}</b><small>ผ่านภารกิจต่อเติมที่ ${soon.from} แล้วสร้างได้เลย</small></div></li></ul>` : story.next && !over ? '<p>งานครบแล้ว ทำภารกิจต่อเพื่อเปิดงานใหม่</p>' : '<p>ร้านนี้ต่อเติมครบทุกงานแล้ว</p>'}${B.length ? `<h3>เปลี่ยนแบบได้ฟรี</h3><div class="qrow">${B.map(k => `<button data-re="${k.id}">${img(k.id, story.built[k.id])}<small>${k.name}</small></button>`).join('')}</div>` : ''}<button data-ok class="cta">ปิด</button>`, true);
  }
  function build(id) {
    const k = task(id); if (story.stars() < k.cost) { card(''); c.toast(`ต้องมี ★ ${k.cost} ทำอีก ${k.cost - story.stars()} ภารกิจก่อนนะ`); return; }
    const was = story.level; if (!story.build(id, 0)) return; save(); card(''); R.sync(story); R.focus = id; R.pop(id); c.S.play('hammer'); setTimeout(() => c.S.play('built'), 480); const up = story.level > was;
    if (k.styles) styles(id, true, up); else { pick = null; pending.push({ lines: [['b', 'Excited', k.say]], focus: id, up }); flow(); } draw();
  }
  function styles(id, fresh, up) { const k = task(id); pick = { id, fresh, up }; R.focus = id; $('qpname').textContent = fresh ? `เลือกแบบ: ${k.name}` : `เปลี่ยนแบบ: ${k.name}`; $('qphint').hidden = !fresh; swatch(); draw(); $('qstyles').children[story.built[id]].focus({ preventScroll: true }); }
  const swatch = () => { const k = task(pick.id); $('qstyles').innerHTML = k.styles.map((n, i) => `<button data-st="${i}" aria-pressed="${i === story.built[k.id]}">${img(k.id, i)}<span>${n}</span></button>`).join(''); };
  function chosen() { const p = pick, k = task(p.id); pick = null; R.focus = null; if (p.fresh) pending.push({ lines: [['b', 'Loved', k.say]], focus: p.id, up: p.up }); draw(); flow(); if (!busy()) $('qjobs').focus({ preventScroll: true }); }

  /* ---------- สมุดสูตรและการ์ดภารกิจ ---------- */
  function album() { // สมุดสูตร: หน้าที่เก็บได้ กับแถวภารกิจของแต่ละครัว
    const now = story.next, ch = story.chapter, all = CP.OPEN_ALL, list = CP.CHAPTERS.map((_, i) => i).filter(i => all || (story.open(i) && (i < CP.PART_ONE || story.level >= CP.PART_ONE))), more = !all && list.length < CP.CHAPTERS.length; // เห็นเฉพาะที่ผ่านแล้วกับข้อถัดไป ไม่บอกว่าเหลืออีกเท่าไร
    const sec = i => { const L = story.list(i).filter(m => all || m.n <= story.n || m === now), P = L.filter(m => m.kind === 'page'); return `<section><h3>${CP.CHAPTERS[i].title} <small>${CP.MAPS[i % CP.MAPS.length].name}</small>${story.seen['b' + i] ? `<button class="qre" data-board="${i}">ดูภาพต้นเรื่อง</button>` : ''}</h3><div class="qdots">${L.map(m => `<button ${story.can(m) ? '' : 'disabled'} data-m="${m.n}" class="${m.n <= story.n ? 'on' : m === now ? 'now' : ''} ${m.kind === 'page' ? '' : 'job'} ${m.up ? 'up' : ''}" aria-label="${m.up ? 'ภารกิจต่อเติม' : 'ภารกิจ'} ${m.n} ${m.title}${m.n <= story.n ? ' ทำแล้ว' : ''}">${m.n}</button>`).join('')}</div>${P.length ? `<div class="qdishes">${P.map(m => { const got = m.n <= story.n, on = m === now; return `<button ${story.can(m) ? `data-m="${m.n}"` : 'disabled'} class="${got ? 'got' : on ? 'on' : ''}${got || c.made(m.r.id) ? '' : ' new'}">${thumb(m)}<span>${m.r.name}</span>${c.rate(m.r)}${got ? '<em>เก็บแล้ว</em>' : ''}</button>`; }).join('')}</div>` : ''}</section>`; };
    card(`<h2>สมุดสูตรของยาย <span class="qn">${story.pages} หน้า</span></h2>${list.map(sec).join('')}${more ? '<section class="shut"><h3><svg aria-hidden="true"><use href="#i-lock"/></svg>??? <small>ยังมีเรื่องรออยู่ข้างหน้า</small></h3></section>' : ''}${story.seen.end ? '<button data-board="end">ดูภาพวันเปิดร้าน</button>' : ''}${story.seen.fin ? '<button data-board="fin">ดูภาพตอนจบ</button>' : ''}<button data-ok class="cta">ปิดสมุด</button>`, true);
    const s = $('qcardin').querySelectorAll('section')[ch]; if (s && ch) $('qcardin').scrollTop = s.offsetTop - 60;
  }
  function mission(m = story.next) {
    if (!m) { R.party(); c.S.play('win'); return; } if (m === story.next && story.gate) { jobs(); return; } if (!story.can(m)) { rest(); return; } sel = m; const real = m === story.next;
    const k = CP.MAPS[m.map], host = who('k' + m.map), up = m.up && task(m.up), one = m.dishes.length === 1, T = story.time(m), extra = T - m.time;
    const art = one ? `<img src="${c.view.icon('plate:' + m.r.id, 320)}" alt="">` : `<div class="qset n${m.dishes.length}">${m.dishes.map((r, i) => `<figure>${m.queue ? `<b>${i + 1}</b>` : ''}<img src="${c.view.icon('plate:' + r.id, 200)}" alt=""><figcaption>${r.name}</figcaption></figure>`).join('')}</div>`;
    card(`<div class="qmis">${art}<div><p>${up ? `<b class="qtag up">${CP.ico('up')}ต่อเติมร้าน</b> ` : ''}ภารกิจ ${m.n} · ${k.name}</p><h2>${m.title}</h2><div class="qask"><img src="${c.view.portrait(host.animal, 'Happy', host.wear)}" alt=""><span><b>${host.name}</b>${m.ask}</span></div><p>${tag(m)} ${one ? `${c.chip(m.r.m)} ${c.rate(m.r, true)}` : ''}</p>${one ? `<ol class="flow">${c.flow(m.r)}</ol>` : ''}${m.kind === 'page' ? '' : `<p>${CP.JOBS[m.kind][1]}</p>`}<p><b>เวลา ${mins(T)}</b>${extra ? ` <span class="qplus">เพิ่มให้ ${extra} วินาที</span>` : ''} ${real ? `ได้ ${CP.ico('star')} 1 ดวง${m.kind === 'page' ? ' กับหน้าสูตร' : ''}` : m.n <= story.n ? 'เล่นซ้ำ ไม่ได้ดาวเพิ่ม' : `ลองเล่นก่อน ยังไม่ได้ดาว เนื้อเรื่องอยู่ที่ภารกิจ ${story.n + 1}`}</p>${up ? `<div class="qup">${img(up.id)}<span>ผ่านแล้วได้แบบแปลน <b>${up.name}</b> ไปสร้างที่ร้าน</span></div>` : ''}<p class="qhaz${m.calm ? ' ok' : ''}">${m.calm ? 'มีรั้วกันตก ยังไม่มีอุปสรรค' : (m.rail ? 'มีรั้วกันตก' : '') + c.haz(k)} <button data-meet>ดูแนะนำด่าน</button></p><div class="qact"><button data-ok>ไว้ก่อน</button><button data-go class="cta">เริ่มทำ!</button></div></div></div>`, true); $('qcardin').querySelector('.cta').focus({ preventScroll: true });
  }
  function rest() { const n = story.stars(), can = story.tasks().some(k => k.cost <= n); card(`<h2>วันนี้พอแค่นี้ก่อน</h2><p>ทำภารกิจครบ ${story.day.max} ข้อแล้ว พรุ่งนี้มีให้อีก ${CP.DAILY.each} ข้อ</p><p class="qbig">อีก ${wait()}</p><p>${can ? 'ยังมีดาวเหลือ ซ่อมร้านต่อได้เลย' : 'เล่นอิสระกับแบทเทิลยังเล่นได้ไม่จำกัด'}</p><div class="qact">${can ? '<button data-jobs>งานในร้าน</button>' : '<button data-free>ไปเล่นอิสระ</button>'}<button data-ok class="cta">ตกลง</button></div>`); }

  $('resto').addEventListener('click', e => {
    if (e.target.closest('#qsay') && !e.target.closest('#qskip')) { c.S.play('ui'); next(); return; }
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.board) { const i = +d.board, end = { end: [CP.BOARD_END, 'วันเปิดร้าน'], fin: [CP.BOARD_LAST, 'ตอนจบ'] }[d.board]; card(''); board.open(end ? end[0] : CP.BOARDS[i], end ? end[1] : `บทที่ ${i + 1} ${CP.CHAPTERS[i].title}`, () => { shut(); draw(); album(); }); draw(); return; }
    if (b.id === 'qskip') next(true); else if (b.id === 'qback') c.home(); else if (b.id === 'qjobs') jobs(); else if (b.id === 'qshops') shops(); else if (d.shop) { card(''); visit(+d.shop); flow(); } else if (b.id === 'qbook') album(); else if (b.id === 'qcook') mission(); else if (d.m) mission(CP.MISSIONS[d.m - 1]); else if ('jobs' in d) jobs(); else if ('free' in d) c.free();
    else if (d.job) build(d.job); else if (d.re) { card(''); styles(d.re, false); } else if (d.st) { story.restyle(pick.id, +d.st); save(); R.sync(story); R.pop(pick.id); c.S.play('swap'); swatch(); $('qstyles').children[+d.st].focus({ preventScroll: true }); } else if (b.id === 'qpok') chosen();
    else if ('meet' in d) c.meet(CP.MAPS[sel.map], sel);
    else if ('go' in d) { const m = sel; card(''); if (story.can(m)) c.cook(m); else draw(); } else if ('ok' in d) { card(''); flow(); if (!busy()) $('qcook').focus({ preventScroll: true }); }
  });
  // ลากฉากเพื่อหมุนดูร้าน แตะพื้นเพื่อเดินไปตรงนั้น
  let drag = null; const own = e => !$('resto').hidden && e.target.closest && !e.target.closest('button,.modal,#qsay,#qpick,.bar,#qknob');
  addEventListener('pointerdown', e => { if (own(e) && R) drag = { id: e.pointerId, x: e.clientX, X: e.clientX, Y: e.clientY, t: performance.now(), far: false }; }); addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id) { if (!drag.far && Math.hypot(e.clientX - drag.X, e.clientY - drag.Y) < 8) return; drag.far = true; R.yaw = Math.max(-0.55, Math.min(0.55, R.yaw - (e.clientX - drag.x) * 0.004)); drag.x = e.clientX; } }); addEventListener('pointerup', e => { if (drag && e.pointerId === drag.id && !drag.far && !e.button && performance.now() - drag.t < 500 && !busy()) R.goto(e.clientX, e.clientY); drag = null; }); addEventListener('pointercancel', () => { drag = null; });

  let tick = 0;
  function frame(dt) {
    if ((tick += dt) > 20 || story.left !== lastLeft) { tick = 0; if (!busy()) draw(); } // นับถอยหลังโควตา และเติมเองตอนขึ้นวันใหม่
    if (board.on) return; // หน้าการ์ตูนบังทั้งจอ
    const u = c.view.u, h = innerHeight, w = innerWidth, side = pick && w > h; let bottom = talk ? $('qsay').getBoundingClientRect().height + 10 * u : pick && !side ? $('qpick').offsetHeight + 10 * u : document.querySelector('.qfoot').offsetHeight; if (party > 0) { party -= dt; R.show = Math.max(R.show, 0.1); }
    R.drive(busy() ? null : CP.input.read(R.camYaw || 0), dt); R.update(dt, [0, side ? Math.min(0.5, ($('qpick').offsetWidth + 16 * u) / w) : 0, Math.min(0.2, 60 * u / h), Math.min(0.5, bottom / h)], talk);
    if (!busy()) { // ป้ายงานซ่อมต้องไม่ทับกันเองและไม่ทับตัวละคร: ชนเมื่อไหร่ก็เลื่อนขึ้นไปเหนือของที่ชน
      const hit = [], top = 78 * u, low = h - document.querySelector('.qfoot').offsetHeight - 26 * u, put = (x, y, W, H) => ({ l: x - W / 2, r: x + W / 2, t: y - H / 2, b: y + H / 2 });
      for (const k of R.mine ? ['pal'] : ['me', 'pal']) { const a = R.cast[k]; if (!a) continue; const q = a.m.position, [x, y] = R.project([q.x, q.y, q.z]), [, t] = R.project([q.x, q.y + 2.1, q.z]); hit.push(put(x, (y + t) / 2, (y - t) * 0.8, y - t)); }
      const mp = R.mine && R.cast.me.m.position, me = mp && (([x, y], [, t]) => [x, y, t])(R.project([mp.x, 0, mp.z]), R.project([mp.x, 2.1, mp.z])), pins = [...$('qpins').children].map(b => ({ b, p: R.project(R.spot(task(b.dataset.job))), W: b.offsetWidth + 8 * u, H: b.offsetHeight + 8 * u })).sort((a, b) => b.p[1] - a.p[1]);
      for (const { b, p, W, H } of pins) {
        const x = Math.max(W / 2, Math.min(w - W / 2, p[0])); let y = Math.max(top, Math.min(low, p[1])), r = put(x, y, W, H), side = 0;
        for (let n = 0; n < 12; n++) { const o = hit.find(o => r.l < o.r && r.r > o.l && r.t < o.b && r.b > o.t); if (!o) break; y = o.t - H / 2 - 1; if (y < top) { y = Math.max(top, Math.min(low, p[1])); side += W; } r = put(Math.max(W / 2, Math.min(w - W / 2, x + (x < w / 2 ? -side : side))), y, W, H); }
        hit.push(r); const X = (r.l + r.r) / 2; b._x = b._x === undefined ? X : b._x + (X - b._x) * Math.min(1, dt * 6); b._y = b._y === undefined ? y : b._y + (y - b._y) * Math.min(1, dt * 6); b.style.transform = `translate(${b._x}px,${b._y}px) translate(-50%,-50%)`; b.classList.toggle('dim', !!me && Math.abs(me[0] - b._x) < W / 2 + 6 * u && me[2] < b._y + H / 2 && me[1] > b._y - H / 2); // ป้ายที่บังตัวเราจางลง
      }
    }
  }
  function back() { if (board.on) board.close(); else if (talk) next(true); else if (pick) chosen(); else if (!$('qcard').hidden) { card(''); flow(); } else c.home(); }
  return { story, enter, frame, back, win(m) { const ok = story.win(m); save(); return ok; }, lose(m) { story.lose(m); save(); }, wait, redraw() { if (R && !busy()) { R.sync(story); draw(); } }, get resto() { return R; }, get free() { return !!R && !busy(); }, save, get talking() { return !!(talk || pick); } };
};
