// หน้าจอโหมดเนื้อเรื่อง: ร้านของเรา บทสนทนา งานซ่อม สมุดสูตร และการ์ดภารกิจ
globalThis.CP = globalThis.CP || {};
CP.StoryUI = function (c) { // c = ของที่ main.js ให้มา: view, S(เสียง), icon, rate, chip, needs, haz, me(), wear(), cook(ภารกิจ), home(), toast
  const $ = id => document.getElementById(id), KEY = 'kuanpui-story', read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  const story = new CP.Story(read()), save = () => { try { localStorage.setItem(KEY, JSON.stringify(story.save())); } catch (e) { /* จำไม่ได้ก็เล่นต่อได้ */ } if (c.saved) c.saved(); };
  let R = null, lastLeft = -1, talk = null, pick = null, pending = [], shown = -1, party = 0, sel = null; // sel = ภารกิจในการ์ดที่เปิดอยู่
  const task = id => CP.TASKS.find(k => k.id === id), img = (id, s = 0) => `<img src="${id === 'art' ? CP.artIcon(s) : c.view.icon(`part:${id}:${s}`, 160)}" alt="" draggable="false">`;
  const mins = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, wait = () => { const m = story.wait; return m >= 60 ? `${Math.floor(m / 60)} ชม. ${m % 60 ? m % 60 + ' นาที' : ''}`.trim() : `${m} นาที`; };
  const thumb = m => c.icon('plate:' + m.r.id, ''), tag = m => `<b class="qtag ${m.kind}">${CP.JOBS[m.kind][0]}</b>`;
  // คนในเรื่อง → ตัวละคร ชุด ชื่อ
  const who = k => k === 'me' ? { animal: c.me(), wear: c.wear(), team: 0, name: CP.ANIMALS[c.me()].name } : k === 'b' ? { animal: R.pal, wear: '', team: 1, name: CP.ANIMALS[R.pal].name } : { animal: CP.ANIMALS.findIndex(a => a.id === CP.CAST[k].animal), wear: CP.castWear(k), team: 0, name: CP.CAST[k].name };
  const board = CP.BoardUI({ view: c.view, S: c.S, who, resto: () => R, story }), shut = () => { R.pk = ''; R.sync(story); R.snap = true; };
  const busy = () => board.on || talk || pick || !$('qcard').hidden;

  /* ---------- หน้าร้าน ---------- */
  function draw() {
    const n = story.stars(), jobs = story.tasks(), can = jobs.filter(k => k.cost <= n).length, m = story.next, left = story.left, all = CP.TASKS.length, done = Object.keys(story.built).length;
    $('qrank').textContent = story.rank; $('qlevel').textContent = `ซ่อมแล้ว ${done}/${all}`; $('qbar').style.width = Math.round(done / all * 100) + '%'; $('qstars').textContent = n; if (shown >= 0 && n > shown) { $('qstar').classList.remove('bump'); void $('qstar').offsetWidth; $('qstar').classList.add('bump'); } shown = n;
    $('qbadge').textContent = can; $('qbadge').hidden = !can; $('qpages').textContent = `${story.pages}/${story.allPages}`; lastLeft = left; $('qday').innerHTML = CP.OPEN_ALL ? 'เปิดทุกด่าน' : m && left === Infinity ? `ผ่านแล้ว <b>${story.n}</b>/${story.total}` : m ? `วันนี้เหลือ <b>${left}</b>/${story.day.max}` : 'ครบ 100 ภารกิจ'; $('qday').hidden = left === Infinity && !!m; $('qjobs').classList.toggle('hot', can > 0);
    $('qcook').innerHTML = m ? left ? `${thumb(m)}<span><small>ทำภารกิจ ${m.n}/${story.total}</small>${m.title}</span>` : `<span><small>ครบโควตาวันนี้แล้ว</small>เปิดอีกใน ${wait()}</span>` : '<span>จัดงานเลี้ยงฉลอง</span>';
    $('qpins').innerHTML = jobs.map(k => `<button data-job="${k.id}" class="${k.cost <= n ? 'ok' : ''}" aria-label="${k.name} ใช้ ${k.cost} ดาว"><svg aria-hidden="true"><use href="#i-hammer"/></svg><span>${k.name}<b>★ ${Math.min(n, k.cost)}/${k.cost}</b></span></button>`).join('');
    const b = busy(); for (const e of [document.querySelector('.qfoot'), $('qpins'), $('qback')]) { e.classList.toggle('away', !!b); e.inert = !!b; } $('qpick').hidden = !pick; $('qsay').hidden = !talk;
  }
  function enter(play) { // play = มาจากปุ่มเล่นต่อ: ถ้าไม่มีเรื่องค้างหรืองานซ่อมรออยู่ เปิดการ์ดภารกิจให้เลย
    c.view.g.clearRect(0, 0, c.view.w, c.view.h); R = R || new CP.Resto(c.view); talk = pick = null; pending = []; card(''); R.focus = null; R.enter(story, c.me(), 0, c.wear()); flow(); draw(); if (!busy()) $('qcook').focus({ preventScroll: true }); if (play && !busy() && story.n && story.can(story.next) && !story.tasks().some(k => k.cost <= story.stars())) mission(); }

  /* ---------- บทสนทนา ---------- */
  function flow() { // เล่นบทที่ค้างอยู่ทีละตอน แล้วตามด้วยการ์ดปลดล็อก
    if (board.on || talk || pick || !$('qcard').hidden) return; const t = pending.shift() || story.talk()[0]; if (!t) { draw(); return; }
    if (t.kind === 'board') { board.open(t.pages, `บทที่ ${t.c + 1} ${CP.CHAPTERS[t.c].title}`, () => { story.seen[t.id] = 1; save(); shut(); flow(); }); draw(); return; }
    talk = { ...t, i: 0 }; R.focus = t.focus || null; line(); draw(); $('qnext').focus({ preventScroll: true });
  }
  function line() { const [k, mood, text] = talk.lines[talk.i], p = who(k); talk.who = k; talk.mood = mood; $('qface').src = c.view.portrait(p.animal, mood, p.wear, p.team); $('qwho').textContent = p.name; $('qline').textContent = text.replace(/ ๆ/g, '\u00a0ๆ'); $('qline').className = ''; void $('qline').offsetWidth; $('qline').className = 'in'; $('qsay').classList.toggle('mine', k === 'me'); $('qskip').hidden = talk.lines.length < 2 || talk.i === talk.lines.length - 1; }
  function next(skip) {
    if (!talk) return; if (!skip && ++talk.i < talk.lines.length) { line(); return; } const t = talk; talk = null; R.focus = null; if (t.id) { story.seen[t.id] = 1; save(); }
    if (t.up) { party = 3.5; card(`<h2>ร้านเลื่อนขั้น!</h2><p class="qbig">${story.rank}</p><p>ระดับ ${story.level} จาก ${CP.CHAPTERS.length}</p><button class="cta" data-ok>เยี่ยมไปเลย</button>`); c.S.play('rush'); }
    else if (t.kind === 'close' && CP.MAPS[t.c + 1]) unlock(t.c + 1); else if (t.kind === 'end') { R.party(); c.S.play('rush'); }
    draw(); flow();
  }
  function unlock(ch) { const m = CP.MAPS[ch]; c.S.play('go'); card(`<p>ปลดล็อกครัวใหม่</p><h2>${m.name}</h2><p>${m.kitchen}</p><div class="qrow">${m.menu.map(r => c.icon('plate:' + r.id, r.name)).join('')}</div><button class="cta" data-ok>ไปต่อ</button>`); }
  function card(html, wide) { const e = $('qcard'); e.hidden = !html; $('qcardin').innerHTML = html || ''; $('qcardin').classList.toggle('wide', !!wide); if (html) { $('qcardin').scrollTop = 0; const b = $('qcardin').querySelector('[data-ok],.cta,button'); if (b) b.focus({ preventScroll: true }); } if (R) draw(); }

  /* ---------- งานซ่อมร้าน ---------- */
  function jobs() {
    const n = story.stars(), T = story.tasks(), B = CP.TASKS.filter(k => k.id in story.built && k.styles);
    const nxt = CP.CHAPTERS[Math.min(story.level, CP.CHAPTERS.length - 1)].rank;
    card(`<h2>งานในร้าน <span class="qn">★ ${n}</span></h2>${T.length ? `<p>ทำครบชุดนี้ ร้านจะเลื่อนเป็น <b>${nxt}</b></p><ul class="qjobs">${T.map(k => `<li>${img(k.id)}<div><b>${k.name}</b><small>${k.styles ? 'เลือกได้ 3 แบบ' : 'แบบเดียว'}</small></div><button data-job="${k.id}" class="${n >= k.cost ? 'ok' : ''}">★ ${k.cost} ${n >= k.cost ? 'ทำเลย' : 'ดาวไม่พอ'}</button></li>`).join('')}</ul>` : '<p>ซ่อมครบทุกงานแล้ว ร้านสวยที่สุดในเมือง</p>'}${B.length ? `<h3>เปลี่ยนแบบได้ฟรี</h3><div class="qrow">${B.map(k => `<button data-re="${k.id}">${img(k.id, story.built[k.id])}<small>${k.name}</small></button>`).join('')}</div>` : ''}<button data-ok class="cta">ปิด</button>`, true);
  }
  function build(id) {
    const k = task(id); if (story.stars() < k.cost) { card(''); c.toast(`ต้องมี ★ ${k.cost} ทำอีก ${k.cost - story.stars()} ภารกิจก่อนนะ`); return; }
    const was = story.level; if (!story.build(id, 0)) return; save(); card(''); R.sync(story); R.focus = id; R.pop(id); c.S.play('go'); const up = story.level > was;
    if (k.styles) styles(id, true, up); else { pick = null; pending.push({ lines: [['b', 'Excited', k.say]], focus: id, up }); flow(); } draw();
  }
  function styles(id, fresh, up) { const k = task(id); pick = { id, fresh, up }; R.focus = id; $('qpname').textContent = fresh ? `เลือกแบบ: ${k.name}` : `เปลี่ยนแบบ: ${k.name}`; swatch(); draw(); $('qstyles').children[story.built[id]].focus({ preventScroll: true }); }
  const swatch = () => { const k = task(pick.id); $('qstyles').innerHTML = k.styles.map((n, i) => `<button data-st="${i}" aria-pressed="${i === story.built[k.id]}">${img(k.id, i)}<span>${n}</span></button>`).join(''); };
  function chosen() { const p = pick, k = task(p.id); pick = null; R.focus = null; if (p.fresh) pending.push({ lines: [['b', 'Loved', k.say]], focus: p.id, up: p.up }); draw(); flow(); if (!busy()) $('qjobs').focus({ preventScroll: true }); }

  /* ---------- สมุดสูตรและการ์ดภารกิจ ---------- */
  function album() { // สมุดสูตร: หน้าที่เก็บได้ กับแถวภารกิจของแต่ละครัว
    const now = story.next, ch = story.chapter;
    card(`<h2>สมุดสูตรของยาย <span class="qn">${story.pages}/${story.allPages}</span></h2>${CP.MAPS.map((k, i) => { const open = CP.OPEN_ALL || story.open(i), L = story.list(i); return `<section class="${open ? '' : 'shut'}"><h3>${open ? '' : '<svg aria-hidden="true"><use href="#i-lock"/></svg>'}${i + 1}. ${k.name} <small>${open ? `ภารกิจ ${story.count(i)}/${L.length}` : `จบ${CP.MAPS[i - 1].name}ก่อน`}</small>${story.seen['b' + i] ? `<button class="qre" data-board="${i}">ดูสตอรี่บอร์ด</button>` : ''}</h3><div class="qdots">${L.map(m => `<button ${story.can(m) ? '' : 'disabled'} data-m="${m.n}" class="${m.n <= story.n ? 'on' : m === now ? 'now' : ''} ${m.kind === 'page' ? '' : 'job'}" aria-label="ภารกิจ ${m.n} ${open ? m.title : ''}${m.n <= story.n ? ' ทำแล้ว' : ''}">${m.n}</button>`).join('')}</div><div class="qdishes">${L.filter(m => m.kind === 'page').map(m => { const got = m.n <= story.n, on = m === now; return `<button ${story.can(m) ? `data-m="${m.n}"` : 'disabled'} class="${got ? 'got' : on ? 'on' : ''}${got || c.made(m.r.id) ? '' : ' new'}">${thumb(m)}<span>${open ? m.r.name : '???'}</span>${open ? c.rate(m.r) : ''}${got ? '<em>เก็บแล้ว</em>' : ''}</button>`; }).join('')}</div></section>`; }).join('')}${story.seen.end ? '<button data-board="7">ดูสตอรี่บอร์ดตอนจบ</button>' : ''}<button data-ok class="cta">ปิดสมุด</button>`, true);
    const s = $('qcardin').querySelectorAll('section')[ch]; if (s && ch) $('qcardin').scrollTop = s.offsetTop - 60;
  }
  function mission(m = story.next) {
    if (!m) { R.party(); c.S.play('rush'); return; } if (!story.can(m)) { rest(); return; } sel = m; const real = m === story.next;
    const k = CP.MAPS[m.c], one = m.dishes.length === 1, T = story.time(m), extra = T - m.time;
    const art = one ? `<img src="${c.view.icon('plate:' + m.r.id, 320)}" alt="">` : `<div class="qset n${m.dishes.length}">${m.dishes.map((r, i) => `<figure>${m.queue ? `<b>${i + 1}</b>` : ''}<img src="${c.view.icon('plate:' + r.id, 200)}" alt=""><figcaption>${r.name}</figcaption></figure>`).join('')}</div>`;
    card(`<div class="qmis">${art}<div><p>ภารกิจ ${m.n}/${story.total} · ${k.name}</p><h2>${m.title}</h2><div class="qask"><img src="${c.view.portrait(who('k' + m.c).animal, 'Happy', who('k' + m.c).wear)}" alt=""><span><b>${who('k' + m.c).name}</b>${m.ask}</span></div><p>${tag(m)} ${one ? `${c.chip(m.r.m)} ${c.rate(m.r, true)}` : ''}</p>${one ? `<ol class="flow">${c.flow(m.r)}</ol>` : ''}${m.kind === 'page' ? '' : `<p>${CP.JOBS[m.kind][1]}</p>`}<p><b>เวลา ${mins(T)}</b>${extra ? ` <span class="qplus">เพิ่มให้ ${extra} วินาที</span>` : ''} ${real ? `ได้ ★ 1 ดวง${m.kind === 'page' ? ' กับหน้าสูตร' : ''}` : m.n <= story.n ? 'เล่นซ้ำ ไม่ได้ดาวเพิ่ม' : `ลองเล่นก่อน ยังไม่ได้ดาว เนื้อเรื่องอยู่ที่ภารกิจ ${story.n + 1}`}</p>${m.calm ? '' : `<p class="qhaz">${c.haz(k)}</p>`}<div class="qact"><button data-ok>ไว้ก่อน</button><button data-go class="cta">เริ่มทำ!</button></div></div></div>`, true); $('qcardin').querySelector('.cta').focus({ preventScroll: true });
  }
  function rest() { const n = story.stars(), can = story.tasks().some(k => k.cost <= n); card(`<h2>วันนี้พอแค่นี้ก่อน</h2><p>ทำภารกิจครบ ${story.day.max} ข้อแล้ว พรุ่งนี้มีให้อีก ${CP.DAILY.each} ข้อ</p><p class="qbig">อีก ${wait()}</p><p>${can ? 'ยังมีดาวเหลือ ซ่อมร้านต่อได้เลย' : 'ระหว่างนี้เปลี่ยนแบบของในร้าน หรือไปเล่นอิสระกับแบทเทิลได้ไม่จำกัด'}</p><div class="qact">${can ? '<button data-jobs>งานในร้าน</button>' : '<button data-free>ไปเล่นอิสระ</button>'}<button data-ok class="cta">ตกลง</button></div>`); }

  $('resto').addEventListener('click', e => {
    if (e.target.closest('#qsay') && !e.target.closest('#qskip')) { c.S.play('ui'); next(); return; }
    const b = e.target.closest('button'); if (!b) return; c.S.start(); c.S.play('ui'); const d = b.dataset; if (d.board) { const i = +d.board, end = i > 6; card(''); board.open(end ? CP.BOARD_END : CP.BOARDS[i], end ? 'ตอนจบ' : `บทที่ ${i + 1} ${CP.CHAPTERS[i].title}`, () => { shut(); draw(); album(); }); draw(); return; }
    if (b.id === 'qskip') next(true); else if (b.id === 'qback') c.home(); else if (b.id === 'qjobs') jobs(); else if (b.id === 'qbook') album(); else if (b.id === 'qcook') mission(); else if (d.m) mission(CP.MISSIONS[d.m - 1]); else if ('jobs' in d) jobs(); else if ('free' in d) c.free();
    else if (d.job) build(d.job); else if (d.re) { card(''); styles(d.re, false); } else if (d.st) { story.restyle(pick.id, +d.st); save(); R.sync(story); R.pop(pick.id); swatch(); $('qstyles').children[+d.st].focus({ preventScroll: true }); } else if (b.id === 'qpok') chosen();
    else if ('go' in d) { const m = sel; card(''); if (story.can(m)) c.cook(m); else draw(); } else if ('ok' in d) { card(''); flow(); if (!busy()) $('qcook').focus({ preventScroll: true }); }
  });
  // ลากฉากเพื่อหมุนดูร้าน
  let drag = null; const own = e => !$('resto').hidden && e.target.closest && !e.target.closest('button,.modal,#qsay,#qpick,.bar');
  addEventListener('pointerdown', e => { if (own(e) && R) drag = { id: e.pointerId, x: e.clientX }; }); addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id) { R.yaw = Math.max(-0.55, Math.min(0.55, R.yaw - (e.clientX - drag.x) * 0.004)); drag.x = e.clientX; } }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { drag = null; });

  let tick = 0;
  function frame(dt) {
    if ((tick += dt) > 20 || story.left !== lastLeft) { tick = 0; if (!busy()) draw(); } // นับถอยหลังโควตา และเติมเองตอนขึ้นวันใหม่
    if (board.on) return; // หน้าการ์ตูนบังทั้งจอ
    const u = c.view.u, h = innerHeight, w = innerWidth, side = pick && w > h; let bottom = talk ? $('qsay').getBoundingClientRect().height + 10 * u : pick && !side ? $('qpick').offsetHeight + 10 * u : document.querySelector('.qfoot').offsetHeight; if (party > 0) { party -= dt; R.show = Math.max(R.show, 0.1); }
    R.update(dt, [0, side ? Math.min(0.5, ($('qpick').offsetWidth + 16 * u) / w) : 0, Math.min(0.2, 60 * u / h), Math.min(0.5, bottom / h)], talk);
    if (!busy()) { // ป้ายงานซ่อมต้องไม่ทับกันเองและไม่ทับตัวละคร: ชนเมื่อไหร่ก็เลื่อนขึ้นไปเหนือของที่ชน
      const hit = [], top = 78 * u, low = h - document.querySelector('.qfoot').offsetHeight - 26 * u, put = (x, y, W, H) => ({ l: x - W / 2, r: x + W / 2, t: y - H / 2, b: y + H / 2 });
      for (const k of ['me', 'pal']) { const a = R.cast[k]; if (!a) continue; const q = a.m.position, [x, y] = R.project([q.x, q.y, q.z]), [, t] = R.project([q.x, q.y + 2.1, q.z]); hit.push(put(x, (y + t) / 2, (y - t) * 0.8, y - t)); }
      const pins = [...$('qpins').children].map(b => ({ b, p: R.project(R.spot(task(b.dataset.job))), W: b.offsetWidth + 8 * u, H: b.offsetHeight + 8 * u })).sort((a, b) => b.p[1] - a.p[1]);
      for (const { b, p, W, H } of pins) {
        const x = Math.max(W / 2, Math.min(w - W / 2, p[0])); let y = Math.max(top, Math.min(low, p[1])), r = put(x, y, W, H), side = 0;
        for (let n = 0; n < 12; n++) { const o = hit.find(o => r.l < o.r && r.r > o.l && r.t < o.b && r.b > o.t); if (!o) break; y = o.t - H / 2 - 1; if (y < top) { y = Math.max(top, Math.min(low, p[1])); side += W; } r = put(Math.max(W / 2, Math.min(w - W / 2, x + (x < w / 2 ? -side : side))), y, W, H); }
        hit.push(r); const X = (r.l + r.r) / 2; b._x = b._x === undefined ? X : b._x + (X - b._x) * Math.min(1, dt * 6); b._y = b._y === undefined ? y : b._y + (y - b._y) * Math.min(1, dt * 6); b.style.transform = `translate(${b._x}px,${b._y}px) translate(-50%,-50%)`;
      }
    }
  }
  function back() { if (board.on) board.close(); else if (talk) next(true); else if (pick) chosen(); else if (!$('qcard').hidden) { card(''); flow(); } else c.home(); }
  return { story, enter, frame, back, win(m) { const ok = story.win(m); save(); return ok; }, lose(m) { story.lose(m); save(); }, wait, redraw() { if (R && !busy()) { R.sync(story); draw(); } }, get resto() { return R; }, save };
};
