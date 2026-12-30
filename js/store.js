// หน้าร้านค้าเหรียญ: ตัวละครชุด 2 ไอเทม กรอบโปรไฟล์ และหน้าเติมเหรียญ (ยังไม่เปิด)  ราคากับกติกาอยู่ที่ js/shop.js
CP.Store = function (c) { // c = { $, S, toast, acc(), go(id), big(animal), bio(id), use(animal), frame(): กรอบที่ใช้อยู่, setFrame(id), own(): ของทั้งหมดรวมตัวจากเนื้อเรื่อง, n(): ภารกิจที่ผ่าน }
  const { $ } = c, paw = CP.ico('paw'), TABS = ['ตัวละคร', 'ไอเทม', 'กรอบ', 'เติม'], W = () => c.acc().wallet, num = n => n.toLocaleString('en-US');
  let tab = 0, sel = {}, sure = '', busy = false, form = { born: '', terms: false, parent: false }, asked = 0;
  const L = () => CP.SHOP.filter(x => x.tab === tab), cur = () => CP.shopItem(sel[tab]) || L()[0];
  const pic = (x, big) => x.kind === 'set' ? `<span class="crew">${CP.ANIMALS.map((a, i) => a.set ? `<img src="${c.big(i)}" alt="" draggable="false">` : '').join('')}</span>` : x.kind === 'animal' ? `<img src="${c.big(x.animal)}" alt="" draggable="false">` : x.kind === 'frame' ? `<span class="frp fr-${x.id.slice(2)}"><img src="${c.big(c.me())}" alt="" draggable="false"></span>` : CP.ico(x.pic, big ? 'huge' : 'mid');
  const P = {
    tally() { for (const e of document.querySelectorAll('[data-coins]')) e.textContent = num(W().coins); },
    open(id) { const x = CP.shopItem(id); if (x) { tab = x.tab; sel[tab] = id; } else if (id === 'top') tab = 3; sure = ''; },
    async draw() {
      paint(); if (performance.now() - asked > 4000) { asked = performance.now(); try { await c.acc().purse(); if (!$('store').hidden) paint(); } catch (e) { /* ใช้ยอดเดิมไปก่อน */ } }
    },
  };
  // บัญชี Guest ดูของได้แต่ซื้อไม่ได้  เว็บที่ไม่มีปุ่มเข้าสู่ระบบบอกว่าไปเข้าที่ไหน
  const perk = () => CP.CBT.on ? ` เข้าสู่ระบบรับ ${num(CP.CBT.coins)} เหรียญฟรี` : ' เข้าสู่ระบบได้';
  const tie = () => c.acc().line || c.acc().google ? `<p class="stlack">บัญชี Guest ซื้อของไม่ได้${perk()}</p>`+'<button id="sttie" class="cta">เข้าสู่ระบบ</button>' : `<p class="stlack">บัญชี Guest ซื้อของไม่ได้${perk()} ที่ cookingparty.vercel.app</p>`;
  function paint() {
    P.tally(); const own = c.own(); $('sttabs').innerHTML = TABS.map((n, i) => `<button data-k="${i}" aria-pressed="${i === tab}">${n}</button>`).join('');
    $('store').classList.toggle('top', tab === 3); if (tab === 3) { topup(); return; }
    const top = $('stgrid').scrollTop, x = cur(), out = CP.soldOut(x, own), price = CP.priceOf(x, own), lack = price - W().coins, n = own[x.id] || 0;
    $('stgrid').innerHTML = L().map(y => { const o = CP.soldOut(y, own), k = own[y.id] || 0; return `<button data-i="${y.id}" class="${y.kind}" aria-pressed="${y === x}">${pic(y)}<b>${y.name}</b>${o ? '<em class="have">มีแล้ว</em>' : `<em class="pay">${paw}${num(CP.priceOf(y, own))}</em>`}${y.kind === 'use' && k ? `<i class="dot">${k}</i>` : ''}</button>`; }).join(''); $('stgrid').scrollTop = top;
    const A = x.kind === 'animal' && CP.ANIMALS[x.animal], note = A ? `${A.kind} ${c.bio(A.id)}` : x.note || 'เพื่อนเห็นในโปรไฟล์', wearing = x.kind === 'frame' && c.frame() === x.id.slice(2);
    const guest = !c.acc().tied, act = !out ? guest ? tie() : `<button id="stbuy" class="cta" ${lack > 0 || busy ? 'disabled' : ''}>${sure === x.id ? `ยืนยันซื้อ ${paw}${num(price)}` : `ซื้อ ${paw}${num(price)}`}</button>` : A ? '<button id="stuse" class="cta">ใช้ตัวนี้</button>' : x.kind === 'frame' ? `<button id="stuse" class="${wearing ? '' : 'cta'}">${wearing ? 'ถอดกรอบ' : 'ใช้กรอบนี้'}</button>` : '';
    $('stcard').innerHTML = `<div class="stpic">${pic(x, true)}</div><h3>${x.name}</h3><p>${note}</p>${x.kind === 'use' ? `<p class="sthave">มีอยู่ ${n} ใบ</p>` : ''}${A && !out ? `<p class="stfree">ได้ฟรีเมื่อผ่านภารกิจที่ ${x.free} <small>(ตอนนี้ ${c.n()})</small></p>` : ''}${!out && !guest && lack > 0 ? `<p class="stlack">ขาดอีก ${num(lack)} เหรียญ</p>` : ''}${act}`;
    $('stnote').textContent = `ภารกิจใหม่ได้ ${CP.EARN.quest} เหรียญ จบเกมได้ตาละ ${CP.EARN.play} (วันละ ${CP.EARN.plays} ตา)`;
  }
  // เติมเหรียญ: ซ้ายเป็นแพ็ก ขวาเป็นการยืนยันอายุกับเงื่อนไข
  function topup() {
    const ok = CP.consentOk(W().consent), y = new Date().getFullYear(), band = form.born ? CP.ageBand(+form.born, y) : '', C = CP.CONSENT;
    $('stgrid').innerHTML = CP.PACKS.map(p => `<button class="pack" disabled>${CP.ico('pouch', 'mid')}<b>${num(p.coins)} เหรียญ</b><em class="have">฿${p.baht}</em></button>`).join('');
    $('stcard').innerHTML = !c.acc().tied ? `<h3>ก่อนเติมเหรียญ</h3>${tie()}` : ok ? `<h3>ยืนยันแล้ว</h3><p>${W().consent.age === 'teen' ? 'ผู้ปกครองยินยอมให้เติมเหรียญแล้ว' : 'อายุถึงเกณฑ์ และยอมรับเงื่อนไขแล้ว'}</p><p>เปิดให้เติมเมื่อไร ซื้อได้จากหน้านี้เลย</p><button id="stoff" type="button">ถอนความยินยอม</button>`
      : `<form id="stform"><h3>ก่อนเติมเหรียญ</h3><label class="yr">ปีเกิด <select id="stborn"><option value="">เลือกปี</option>${Array.from({ length: 90 }, (_, i) => y - 4 - i).map(v => `<option value="${v}" ${+form.born === v ? 'selected' : ''}>${v + 543}</option>`).join('')}</select></label>
        ${band === 'child' ? `<p class="stlack">ต้องอายุ ${C.min} ปีขึ้นไปถึงเติมเหรียญได้ ระหว่างนี้เก็บเหรียญจากการเล่นไปก่อน</p>` : `<ul>${C.terms.map(t => `<li>${t}</li>`).join('')}</ul><label class="ck"><input type="checkbox" id="stterms" ${form.terms ? 'checked' : ''}>อ่านแล้วและยอมรับเงื่อนไข</label>${band === 'teen' ? `<label class="ck"><input type="checkbox" id="stparent" ${form.parent ? 'checked' : ''}>ผู้ปกครองรับทราบและยินยอมให้เติมเหรียญ</label>` : ''}<button class="cta" ${band && form.terms && (band !== 'teen' || form.parent) && !busy ? '' : 'disabled'}>ยืนยัน</button>`}</form>`;
    $('stnote').textContent = 'ยังไม่เปิดให้เติม ราคาที่เห็นเป็นราคาทดลอง';
  }
  const run = async (f, done) => { if (busy) return; busy = true; paint(); try { await f(); busy = false; done(); } catch (e) { busy = false; c.toast(c.acc().say(e)); if (['price', 'owned', 'coins'].includes(e.message)) asked = -1e9; P.draw(); } paint(); };
  $('store').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, x = cur();
    if (d.k) { tab = +d.k; sure = ''; $('stgrid').scrollTop = 0; paint(); $('sttabs').children[tab].focus(); }
    else if (d.i) { sel[tab] = d.i; sure = ''; paint(); $('stgrid').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); }
    else if (b.id === 'sttie') c.go('acc');
    else if (b.id === 'stbuy') { if (sure !== x.id) { sure = x.id; paint(); $('stbuy').focus(); return; } sure = ''; run(() => c.acc().buy(x.id, CP.priceOf(x, c.own())), () => { c.S.play('unlock'); c.toast(`ได้${x.name}แล้ว`); }); }
    else if (b.id === 'stuse') { if (x.kind === 'animal') c.use(x.animal); else { c.setFrame(c.frame() === x.id.slice(2) ? '' : x.id.slice(2)); paint(); $('stuse').focus(); } }
    else if (b.id === 'stoff') run(() => c.acc().consent({ off: true }), () => { form = { born: '', terms: false, parent: false }; c.toast('ถอนความยินยอมแล้ว'); });
  });
  $('stcard').addEventListener('change', e => { const t = e.target, top = $('stcard').scrollTop; if (t.id === 'stborn') form.born = t.value; else if (t.id === 'stterms') form.terms = t.checked; else if (t.id === 'stparent') form.parent = t.checked; topup(); $('stcard').scrollTop = top; const f = $(t.id); if (f) f.focus({ preventScroll: true }); });
  $('stcard').addEventListener('submit', e => { e.preventDefault(); run(() => c.acc().consent({ v: CP.CONSENT.v, born: +form.born, terms: form.terms, parent: form.parent }), () => c.toast('ยืนยันแล้ว')); });
  return P;
};
