// โปรไฟล์: ฉายา จานโปรด และสถิติรวม  ส่วนบนใช้ร่วมกับเซิร์ฟเวอร์ ฉายาจึงโกงไม่ได้ ส่วนล่างวาดหน้าโปรไฟล์
globalThis.CP = globalThis.CP || {};
{
  const obj = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
  // [รหัส, ฉายา, สถิติที่ดู, ต้องถึงเท่าไร, วิธีได้]  เพิ่มใหม่ต่อท้ายกลุ่ม ห้ามเปลี่ยนรหัสเดิม
  CP.TITLES = [
    ['new', 'เชฟมือใหม่', 'n', 0, 'มีตั้งแต่วันแรก'],
    ['kid', 'ลูกมือคุณยาย', 'n', 10, 'ผ่าน 10 ภารกิจ'], ['hand', 'มือขวาคุณยาย', 'n', 50, 'ผ่าน 50 ภารกิจ'], ['boss', 'เจ้าของร้าน', 'n', 100, 'ผ่าน 100 ภารกิจ'], ['twin', 'เถ้าแก่สองสาขา', 'n', 200, 'ผ่าน 200 ภารกิจ'],
    ['taste', 'นักชิม', 'dish', 12, 'มีสูตร 12 จาน'], ['page', 'ตำราเดินได้', 'dish', 45, 'มีสูตรครบ 45 จาน'],
    ['chic', 'สายแฟ', 'wear', 30, 'มีชุด 30 ชิ้น'], ['closet', 'ตู้เสื้อผ้าแตก', 'wear', 40, 'มีชุด 40 ชิ้น'],
    ['every', 'ขาประจำทุกครัว', 'medal', 7, 'เก็บ 7 เหรียญรางวัล'], ['gold', 'เหรียญล้นมือ', 'medal', 21, 'เก็บครบ 21 เหรียญรางวัล'],
    ['fight', 'ขาบู๊', 'games', 10, 'แข่งจัดอันดับ 10 ตา'], ['champ', 'แชมป์ครัว', 'wins', 50, 'ชนะแข่งจัดอันดับ 50 ตา'], ['sous', 'มือรองเชฟใหญ่', 'best', 36, 'ไต่ถึงขั้นซูเชฟ'], ['myth', 'ตำนานมีชีวิต', 'best', 54, 'ไต่ถึงขั้นเชฟตำนาน'],
  ];
  CP.titleOk = (t, f) => (f[t[2]] || 0) >= t[3];
  CP.titleOf = (id, f) => CP.TITLES.find(t => t[0] === id && CP.titleOk(t, f)) || CP.TITLES[0]; // ยังไม่ถึงเกณฑ์ใช้ฉายาแรกแทน
  CP.cardClean = c => { c = obj(c); const fav = (Array.isArray(c.fav) ? c.fav : []).filter((id, i, a) => CP.RECIPES.some(r => r.id === id) && a.indexOf(id) === i).slice(0, 3); return { title: CP.TITLES.some(t => t[0] === c.title) ? c.title : 'new', fav, frame: /^[a-z]{2,8}$/.test(c.frame) ? c.frame : '', pal: CP.ANIMALS.some(a => a.id === c.pal) ? c.pal : CP.ANIMALS[0].id, at: Number.isFinite(c.at) && c.at > 0 && c.at < 1e14 ? Math.floor(c.at) : 0 }; };
  CP.cardMerge = (mine, old) => { mine = CP.cardClean(mine); old = CP.cardClean(old); return { ...(old.at > mine.at ? old : mine), pal: mine.pal }; }; // แก้ทีหลังชนะ ตัวละครใช้ของเครื่องที่เพิ่งเล่น
  // สถิติรวมจากเซฟ: n = ภารกิจที่จบ, extra = { bag, stars }, rank = ยอดรวมทุกซีซัน, made = จานที่เคยทำ (มีเฉพาะในเครื่อง)
  CP.factsOf = ({ n = 0, extra = {}, rank = {}, made = null }) => {
    const b = new CP.Bag(extra.bag), medal = CP.MAPS.reduce((s, m) => s + (+obj(extra.stars)[m.id] || 0), 0);
    return { n, medal, dish: CP.RECIPES.filter(r => CP.STARTERS.includes(r) || b.got['f:' + r.id] || (made && made.has(r.id)) || CP.MISSIONS.some(m => m.kind === 'page' && m.r.id === r.id && m.n <= n)).length, wear: CP.wearList().filter(x => b.has(x.k, x.i, medal)).length, best: rank.best || 0, games: rank.games || 0, wins: rank.wins || 0 };
  };

  CP.Profile = function (c) { // c = { $, icon, badge, stars3, esc, S, acc(), extra(), n(), made, card(), keep(card), dishes(): สูตรที่มี, animal(), wear(), name() }
    const { $, esc } = c, P = { code: '' }; let view = '', seen = null, at = 0, total = null;
    const month = t => new Date(t).toLocaleDateString('th-TH', { month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' }), own = () => !P.code;
    const local = () => ({ name: c.name(), animal: c.animal(), wear: c.wear(), card: CP.cardClean(c.card()), facts: CP.factsOf({ n: c.n(), extra: c.extra(), rank: total ? total.all : {}, made: c.made }), rank: total ? total.rank : null, last: total ? total.last : [], since: total ? total.since : 0 });
    function face(d) {
      const t = CP.titleOf(d.card.title, d.facts);
      const fr = d.card.frame && (!own() || c.acc().wallet.own['f:' + d.card.frame]) ? d.card.frame : ''; $('pfcard').className = 'card' + (fr ? ' fr-' + fr : '');
      $('pfcard').innerHTML = `<img src="${c.big(d.animal, d.wear)}" alt="${CP.ANIMALS[d.animal].name}" draggable="false"><h3>${esc(d.name)}${own() && c.acc().on ? `<button class="mini" data-go="acc" aria-label="เปลี่ยนชื่อ">แก้</button>` : ''}</h3>${own() ? `<button class="ttl" data-pf="title">${t[1]}<small>เปลี่ยน</small></button>` : `<p class="ttl">${t[1]}</p>`}${own() || !c.pal ? '' : c.pal(P.code)}${d.since ? `<p class="since">เข้าครัวตั้งแต่ ${month(d.since)}</p>` : ''}`;
    }
    function body(d) {
      const f = d.facts, R = CP.rankOf(d.rank ? d.rank.stars : 0), tile = (pic, v, max, name) => `<li>${pic}<span><b>${v}<small>/${max}</small></b>${name}</span></li>`, fav = [0, 1, 2].map(i => CP.RECIPES.find(r => r.id === d.card.fav[i]));
      const rank = !d.rank ? '' : `<div class="pfrank">${c.badge(R, 'big')}<div><h3>${R.name}${c.stars3(R)}</h3><p>${f.games ? `ชนะ ${f.wins} จาก ${f.games} ตา (${Math.round(f.wins / f.games * 100)}%)${d.rank.streak > 1 ? ` <span>ชนะติดกัน ${d.rank.streak}</span>` : ''}` : 'ยังไม่เคยแข่งนับดาว'}</p>${d.last.length ? `<p class="last" role="img" aria-label="${d.last.length} ตาล่าสุด ชนะ ${d.last.filter(x => x > 0).length}">${d.last.map(x => `<i class="${x > 0 ? 'w' : x < 0 ? 'l' : ''}">${x > 0 ? 'ช' : x < 0 ? 'พ' : 'ส'}</i>`).join('')}<small>ล่าสุด</small></p>` : ''}</div></div>`;
      $('pfmain').innerHTML = `${rank}<ul class="pfstat">${tile(CP.ico('recipe'), f.n, CP.MISSIONS.length, 'ภารกิจ')}${tile(CP.ico('page'), f.dish, CP.RECIPES.length, 'สูตรอาหาร')}${tile(CP.ico('wear'), f.wear, CP.wearList().length, 'ชุด')}${tile('<i class="coin got"></i>', f.medal, CP.MAPS.length * 3, 'เหรียญรางวัล')}</ul>
        ${own() || d.card.fav.length ? `<div class="pffav"><h4>จานโปรด</h4>${fav.map((r, i) => own() ? `<button data-pf="fav" data-n="${i}" aria-label="${r ? r.name + ' เปลี่ยนจานโปรด' : 'เลือกจานโปรด'}">${r ? c.icon('plate:' + r.id) + `<span>${r.name}</span>` : '<b>+</b><span>เลือกจาน</span>'}</button>` : r ? `<div>${c.icon('plate:' + r.id)}<span>${r.name}</span></div>` : '').join('')}</div>` : ''}`;
    }
    function titles(d) {
      $('pfmain').innerHTML = `<header><h3>เลือกฉายา</h3><button data-pf="">เสร็จ</button></header><div class="pftitles">${CP.TITLES.map(t => { const ok = CP.titleOk(t, d.facts); return `<button data-t="${t[0]}" aria-pressed="${CP.titleOf(d.card.title, d.facts) === t}" ${ok ? '' : 'disabled'}><b>${t[1]}</b><small>${ok ? t[4] : `${t[4]} (${Math.min(d.facts[t[2]], t[3])}/${t[3]})`}</small></button>`; }).join('')}</div>`;
    }
    function dishes(d) {
      $('pfmain').innerHTML = `<header><h3>จานโปรด <small>${d.card.fav.length}/3</small></h3><button data-pf="">เสร็จ</button></header><div class="pfdish">${c.dishes().map(r => `<button data-r1="${r.id}" aria-pressed="${d.card.fav.includes(r.id)}">${c.icon('plate:' + r.id)}<span>${r.name}</span></button>`).join('')}</div>`;
    }
    const paint = () => { const d = own() ? local() : seen; if (!d) return; face(d); if (own() && view === 'title') titles(d); else if (own() && view === 'fav') dishes(d); else body(d); };
    // หน้าของตัวเองวาดจากเครื่องก่อนแล้วเติมแรงก์จากเซิร์ฟเวอร์ ของคนอื่นรอเซิร์ฟเวอร์อย่างเดียว
    P.draw = async () => {
      const id = ++at, A = c.acc(), mine = own(); view = ''; $('pft').textContent = mine ? 'โปรไฟล์' : 'โปรไฟล์ผู้เล่น'; $('prof').classList.toggle('other', !mine); $('pfbar').hidden = !mine; $('pfacc').hidden = $('pfrk').hidden = !A.on;
      if (mine) { paint(); A.saved(); if (!A.on || !A.me) return; } else { seen = null; $('pfcard').innerHTML = ''; $('pfmain').innerHTML = '<p class="none">กำลังโหลด…</p>'; }
      try {
        const r = await A.card(P.code); if (id !== at) return; const all = { best: r.facts.best, games: r.facts.games, wins: r.facts.wins };
        if (mine) total = { all, rank: r.rank, last: r.last, since: r.since }; else { const a = CP.ANIMALS.findIndex(x => x.id === r.card.pal); seen = { ...r, card: CP.cardClean(r.card), animal: Math.max(0, a), wear: CP.wearCode(CP.wearParse(r.wear)) }; } paint(); if (!mine && c.seen) c.seen();
      } catch (e) { if (id === at && !mine) $('pfmain').innerHTML = `<p class="none">${e.message === 'none' ? 'ไม่พบผู้เล่นคนนี้แล้ว' : A.say(e)}</p>`; }
    };
    P.open = code => { const A = c.acc(); P.code = code && !(A.me && A.me.card === code) ? code : ''; };
    $('prof').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || !own()) return; const d = b.dataset, card = CP.cardClean(c.card()), save = () => { card.at = Date.now(); c.keep(card); const top = $('pfmain').lastElementChild.scrollTop; paint(); $('pfmain').lastElementChild.scrollTop = top; };
      if (d.pf !== undefined) { const was = view; view = d.pf; paint(); const f = view ? $('pfmain').querySelector('[aria-pressed=true]') || $('pfmain').querySelector('button') : was === 'title' ? $('pfcard').querySelector('[data-pf]') : $('pfmain').querySelector('[data-pf]'); if (f) f.focus({ preventScroll: true }); }
      else if (d.t) { card.title = d.t; save(); $('pfmain').querySelector(`[data-t="${d.t}"]`).focus({ preventScroll: true }); }
      else if (d.r1) { const i = card.fav.indexOf(d.r1); if (i >= 0) card.fav.splice(i, 1); else { if (card.fav.length > 2) card.fav.shift(); card.fav.push(d.r1); } save(); $('pfmain').querySelector(`[data-r1="${d.r1}"]`).focus({ preventScroll: true }); }
    });
    return P;
  };
}
