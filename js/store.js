// หน้าร้านค้าเหรียญ: หมวดอยู่ซ้าย ของที่เลือกยืนกลางร้าน (ฉาก 3 มิติอยู่ที่ js/den.js) การ์ดสินค้าอยู่ขวา  ราคากับกติกาอยู่ที่ js/shop.js
CP.Store = function (c) { // c = { $, S, toast, acc(), go(id), big(animal), bio(id), use(animal), frame(): กรอบที่ใช้อยู่, setFrame(id), show(): เปลี่ยนตัวที่ยืนโชว์, feel(อารมณ์เจ้าของร้าน), own(): ของทั้งหมดรวมตัวจากเนื้อเรื่อง, n(): ภารกิจที่ผ่าน }
  const { $ } = c, paw = CP.ico('paw'), TABS = [['แนะนำ', 'star'], ['ตัวละคร', 'me'], ['ไอเทม', 'rename'], ['กรอบ', 'page'], ['เติม', 'pouch']], TOP = 4, W = () => c.acc().wallet, num = n => n.toLocaleString('en-US');
  let tab = 0, sel = {}, sure = '', busy = false, form = { born: '', terms: false, parent: false }, asked = 0, pick = [], say = '';
  // ของเด่นวันนี้: ตัวละคร กรอบ และไอเทมอย่างละชิ้น หมุนตามวันที่ (เวลาไทย) ข้ามชิ้นที่มีแล้ว ราคาเท่าเดิม
  const today = () => { const d = Math.floor((Date.now() + 252e5) / 864e5), own = c.own(), one = k => { const A = CP.SHOP.filter(x => x.kind === k), B = A.filter(x => !CP.soldOut(x, own)), Q = B.length ? B : A; return Q[d % Q.length]; }; return [CP.shopItem('set2'), one('animal'), one('frame'), one('use')]; };
  const L = () => tab ? CP.SHOP.filter(x => x.tab === tab - 1 && x.kind !== 'set') : pick.length ? pick : pick = today(), cur = () => CP.shopItem(sel[tab]) || L()[0];
  const pic = (x, big) => x.kind === 'set' ? `<span class="crew">${CP.ANIMALS.map((a, i) => a.set ? `<img src="${c.big(i)}" alt="" draggable="false">` : '').join('')}</span>` : x.kind === 'animal' ? `<img src="${c.big(x.animal)}" alt="" draggable="false">` : x.kind === 'frame' ? `<span class="frp fr-${x.id.slice(2)}"><img src="${c.big(c.me())}" alt="" draggable="false"></span>` : CP.ico(x.pic, big ? 'huge' : 'mid');
  const P = {
    tally() { for (const e of document.querySelectorAll('[data-coins]')) e.textContent = num(W().coins); },
    open(id) { const x = CP.shopItem(id); if (x) { tab = x.tab + 1; sel[tab] = id; } else if (id === 'top') tab = TOP; else tab = 0; sure = ''; },
    // ตัวที่ยืนโชว์กลางร้าน: ยกชุดยืนสามตัว ไอเทมกับกรอบไม่มีใครยืน เจ้าของร้านมารับหน้าเอง
    cast() { const x = tab === TOP ? {} : cur(), S2 = CP.ANIMALS.map((a, i) => a.set ? i : -1).filter(i => i >= 0), A = x.kind === 'set' ? [S2[3], S2[0], S2[4]] : x.kind === 'animal' ? [x.animal] : []; return [0, 1, 2].map(i => A[i] === undefined ? null : { animal: A[i] }); },
    greet() { say = 'ยินดีต้อนรับ เลือกดูได้เลย'; if (!$('store').hidden) $('stsay').textContent = say; },
    async draw() {
      pick = today(); paint(); if (performance.now() - asked > 4000) { asked = performance.now(); try { await c.acc().purse(); if (!$('store').hidden) paint(); } catch (e) { /* ใช้ยอดเดิมไปก่อน */ } }
    },
  };
  // บัญชี Guest ดูของได้แต่ซื้อไม่ได้ บอกครั้งเดียวเป็นแถบเหนือสินค้า
  function warn() {
    const A = c.acc(), can = A.line || A.google || A.site, gift = CP.CBT.on ? ` รับ ${num(CP.CBT.coins)} เหรียญฟรี` : ''; $('stwarn').hidden = A.tied; if (A.tied) return;
    $('stwarn').innerHTML = `<p>บัญชี Guest ซื้อของไม่ได้<b>เข้าสู่ระบบ${gift || 'ก่อนซื้อ'}${can ? '' : ' ที่ cookingparty.vercel.app'}</b></p>${can ? '<button id="sttie">เข้าสู่ระบบ</button>' : ''}`;
  }
  function paint() {
    P.tally(); warn(); const own = c.own(), S1 = $('store'); $('sttabs').innerHTML = TABS.map(([n, i], k) => `<button data-k="${k}" aria-pressed="${k === tab}">${CP.ico(i)}${n}</button>`).join('');
    S1.classList.toggle('top', tab === TOP); if (tab === TOP) { topup(); return; }
    const top = $('stgrid').scrollTop, x = cur(), out = CP.soldOut(x, own), price = CP.priceOf(x, own), lack = price - W().coins, n = own[x.id] || 0, guest = !c.acc().tied; S1.classList.toggle('trio', x.kind === 'set'); S1.classList.toggle('still', x.kind === 'use' || x.kind === 'frame');
    $('stgrid').innerHTML = L().map((y, i) => { const o = CP.soldOut(y, own), k = own[y.id] || 0; return `${!tab && i === 1 ? '<h3>ของเด่นวันนี้</h3>' : ''}<button data-i="${y.id}" class="${y.kind}" aria-pressed="${y === x}">${pic(y)}<b>${y.name}</b>${o ? '<em class="have">มีแล้ว</em>' : `<em class="pay">${paw}${num(CP.priceOf(y, own))}</em>`}${y.kind === 'use' && k ? `<i class="dot">${k}</i>` : ''}</button>`; }).join('') + `<p id="stnote">ภารกิจใหม่ได้ ${CP.EARN.quest} เหรียญ จบเกมได้ตาละ ${CP.EARN.play} (วันละ ${CP.EARN.plays} ตา)</p>`; $('stgrid').scrollTop = top;
    const A = x.kind === 'animal' && CP.ANIMALS[x.animal], note = A ? `${A.kind} ${c.bio(A.id)}` : x.note || 'เพื่อนเห็นในโปรไฟล์', wearing = x.kind === 'frame' && c.frame() === x.id.slice(2);
    const act = !out ? `<button id="stbuy" class="cta" ${guest || lack > 0 || busy ? 'disabled' : ''}>${sure === x.id ? 'ยืนยันซื้อ' : 'ซื้อ'} ${paw}${num(price)}</button>` : A ? '<button id="stuse" class="cta">ใช้ตัวนี้</button>' : x.kind === 'frame' ? `<button id="stuse" class="${wearing ? '' : 'cta'}">${wearing ? 'ถอดกรอบ' : 'ใช้กรอบนี้'}</button>` : '';
    $('stitem').innerHTML = x.kind === 'use' || x.kind === 'frame' ? pic(x, true) : ''; $('stsay').textContent = say; $('stsay').hidden = !say;
    $('stcard').innerHTML = `<h3>${x.name}</h3><p>${note}</p>${x.kind === 'use' ? `<p class="sthave">มีอยู่ ${n} ใบ</p>` : ''}${A && !out ? `<p class="stfree">ได้ฟรีเมื่อผ่านภารกิจที่ ${x.free} <small>(ตอนนี้ ${c.n()})</small></p>` : ''}${!out && !guest && lack > 0 ? `<p class="stlack">ขาดอีก ${num(lack)} เหรียญ</p>` : ''}${act}`;
  }
  // เจ้าของร้านพูดตามสิ่งที่ผู้เล่นทำ
  const talk = (t, mood) => { say = t; $('stsay').textContent = t; $('stsay').hidden = !t; if (mood) c.feel(mood); };
  const pitch = x => { const own = c.own(), out = CP.soldOut(x, own), lack = c.acc().tied && CP.priceOf(x, own) > W().coins; if (out) talk('ชิ้นนี้มีแล้วนี่นา', 'Laugh'); else if (lack) talk('เก็บเหรียญอีกนิดนะ', 'Worried'); else talk(x.kind === 'set' ? 'ยกไปทั้งแก๊งเลย คุ้มสุด' : x.kind === 'animal' ? `${x.name}พร้อมลงครัวแล้ว` : x.kind === 'frame' ? 'ใส่แล้วโปรไฟล์เด่นเลย' : 'มีติดกระเป๋าไว้อุ่นใจ', x.kind === 'set' ? 'Excited' : 'Proud'); };
  // เติมเหรียญ: แพ็กอยู่ฝั่งสินค้า การยืนยันอายุกับเงื่อนไขอยู่ในการ์ด
  function topup() {
    const ok = CP.consentOk(W().consent), y = new Date().getFullYear(), band = form.born ? CP.ageBand(+form.born, y) : '', C = CP.CONSENT;
    $('stgrid').innerHTML = CP.PACKS.map(p => `<button class="pack" disabled>${CP.ico('pouch', 'mid')}<b>${num(p.coins)} เหรียญ</b><em class="have">฿${p.baht}</em></button>`).join('') + '<p id="stnote">ยังไม่เปิดให้เติม ราคาที่เห็นเป็นราคาทดลอง</p>';
    $('stcard').innerHTML = !c.acc().tied ? `<h3>เติมเหรียญ</h3><p>เข้าสู่ระบบก่อน แล้วค่อยยืนยันอายุกับเติมเหรียญ</p>` : ok ? `<h3>ยืนยันแล้ว</h3><p>${W().consent.age === 'teen' ? 'ผู้ปกครองยินยอมให้เติมเหรียญแล้ว' : 'อายุถึงเกณฑ์ และยอมรับเงื่อนไขแล้ว'}</p><p>เปิดให้เติมเมื่อไร ซื้อได้จากหน้านี้เลย</p><button id="stoff" type="button">ถอนความยินยอม</button>`
      : `<form id="stform"><h3>ก่อนเติมเหรียญ</h3><label class="yr">ปีเกิด <select id="stborn"><option value="">เลือกปี</option>${Array.from({ length: 90 }, (_, i) => y - 4 - i).map(v => `<option value="${v}" ${+form.born === v ? 'selected' : ''}>${v + 543}</option>`).join('')}</select></label>
        ${band === 'child' ? `<p class="stlack">ต้องอายุ ${C.min} ปีขึ้นไปถึงเติมเหรียญได้ ระหว่างนี้เก็บเหรียญจากการเล่นไปก่อน</p>` : `<ul>${C.terms.map(t => `<li>${t}</li>`).join('')}</ul><label class="ck"><input type="checkbox" id="stterms" ${form.terms ? 'checked' : ''}>อ่านแล้วและยอมรับเงื่อนไข</label>${band === 'teen' ? `<label class="ck"><input type="checkbox" id="stparent" ${form.parent ? 'checked' : ''}>ผู้ปกครองรับทราบและยินยอมให้เติมเหรียญ</label>` : ''}<button class="cta" ${band && form.terms && (band !== 'teen' || form.parent) && !busy ? '' : 'disabled'}>ยืนยัน</button>`}</form>`;
  }
  const run = async (f, done) => { if (busy) return; busy = true; paint(); try { await f(); busy = false; done(); } catch (e) { busy = false; c.toast(c.acc().say(e)); if (['price', 'owned', 'coins'].includes(e.message)) asked = -1e9; P.draw(); } paint(); };
  $('store').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, x = cur();
    if (d.k) { tab = +d.k; sure = ''; $('stgrid').scrollTop = 0; paint(); c.show(); if (tab !== TOP) pitch(cur()); $('sttabs').children[tab].focus(); }
    else if (d.i) { sel[tab] = d.i; sure = ''; paint(); c.show(); pitch(cur()); $('stgrid').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); }
    else if (b.id === 'sttie') c.go('acc');
    else if (b.id === 'stbuy') { if (sure !== x.id) { sure = x.id; paint(); talk('เอาอันนี้ใช่ไหม', 'Thinking'); $('stbuy').focus(); return; } sure = ''; run(() => c.acc().buy(x.id, CP.priceOf(x, c.own())), () => { c.S.play('unlock'); c.toast(`ได้${x.name}แล้ว`); talk('ขอบคุณที่อุดหนุน!', 'Excited'); c.show(); }); }
    else if (b.id === 'stuse') { if (x.kind === 'animal') c.use(x.animal); else { c.setFrame(c.frame() === x.id.slice(2) ? '' : x.id.slice(2)); paint(); $('stuse').focus(); } }
    else if (b.id === 'stoff') run(() => c.acc().consent({ off: true }), () => { form = { born: '', terms: false, parent: false }; c.toast('ถอนความยินยอมแล้ว'); });
  });
  $('stcard').addEventListener('change', e => { const t = e.target, top = $('stcard').scrollTop; if (t.id === 'stborn') form.born = t.value; else if (t.id === 'stterms') form.terms = t.checked; else if (t.id === 'stparent') form.parent = t.checked; topup(); $('stcard').scrollTop = top; const f = $(t.id); if (f) f.focus({ preventScroll: true }); });
  $('stcard').addEventListener('submit', e => { e.preventDefault(); run(() => c.acc().consent({ v: CP.CONSENT.v, born: +form.born, terms: form.terms, parent: form.parent }), () => c.toast('ยืนยันแล้ว')); });
  return P;
};
