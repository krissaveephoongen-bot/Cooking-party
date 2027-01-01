// หนังสือสองเล่มบนชั้น: สารานุกรมอาหาร และนิตยสารแฟชั่น  เปิดทีละหน้า หนึ่งหน้าคู่ต่อหนึ่งจานหรือหนึ่งชุด
globalThis.CP = globalThis.CP || {};
// บันทึกท้ายหน้าของแต่ละจาน [คนพูด, ข้อความ]
CP.NOTES = {
  friedeggs: ['g', 'ยายสอนจานนี้ก่อนทุกจาน น้ำมันต้องร้อน ขอบถึงจะกรอบ'], friedchicken: ['k0', 'ขอน่องนะ อกยกให้เพื่อน'],
  porkfry: ['k1', 'กระเทียมต้องกรอบ ถ้าไหม้นี่ขมทั้งจาน ป้าเคยมาแล้ว'], mooping: ['g', 'หมักนมสดไว้ก่อนนะหลาน เนื้อจะนุ่มเหมือนพุงยาย'], steamegg: ['g', 'ไฟแรงแล้วไข่เป็นรู ใจเย็นๆ'], mangoshake: ['k0', 'มะม่วงงอมที่ขายไม่ออกนั่นแหละ ปั่นแล้วอร่อยสุด'], berryshake: ['k2', 'สตรอว์เบอร์รีบนเขาหวานกว่าในเมือง ฉันพิสูจน์มาแล้วสามแก้ว'], cocoshake: ['k0', 'ลุงปีนเก็บเอง ตกมาสองรอบ คุ้ม'], twinshake: ['k2', 'เทช้าๆ สองสีจะไม่ปนกัน ถ้าปนก็บอกลูกค้าว่าตั้งใจ'],
  grillsquid: ['k0', 'พลิกบ่อยๆ หมึกเหนียวแล้วลุงเคี้ยวไม่ไหว'], grillfish: ['g', 'จานแรกที่ยายทำขาย พอกเกลือหนาๆ เนื้อจะได้ไม่แห้ง'], tomyum: ['k1', 'น้ำเดือดแล้วค่อยใส่กุ้ง ใส่ก่อนกุ้งหดเหลือตัวนิดเดียว'], friedrice: ['k5', 'ข้าวเมื่อวานผัดร่วนกว่าข้าวหุงใหม่ เจ๊ไม่เคยทิ้งข้าว'], tempura: ['k3', 'แป้งต้องเย็น น้ำมันต้องร้อน ส่วนคนทำต้องนิ่ง'], takoyaki: ['k4', 'หมุนให้กลมก่อนค่อยคุย ใครชวนคุยตอนนี้เฮียไม่ตอบ'], bbqshrimp: ['k0', 'เสียบให้ตรงๆ จะได้สุกพร้อมกันทั้งไม้'],
  mangorice: ['g', 'กะทิราดตอนข้าวยังอุ่น มันจะซึมเข้าไปทุกเม็ด'], sushi: ['k3', 'ปั้นเบาๆ เหมือนจับมือเพื่อน อย่าบีบ'], hakao: ['k3', 'แป้งบางจนเห็นสีกุ้ง ถึงเรียกว่าฮะเก๋า'], eggtart: ['k2', 'กลิ่นออกจากเตาเมื่อไร คนต่อแถวเมื่อนั้น'], omeletrice: ['k5', 'ไข่ฟูต้องน้ำมันเยอะ เรื่องอ้วนไว้พรุ่งนี้'], donburi: ['k3', 'วางปลาให้สวย แล้วรีบกินก่อนข้าวเย็น'],
  clearsoup: ['g', 'วันไหนเหนื่อยๆ ซดชามนี้ก่อน แล้วค่อยเล่าให้ยายฟัง'], kale: ['k4', 'ไฟแดงแรงๆ ผักสุกในอึดใจ กรอบทั้งผักทั้งหมู'], teppan: ['k6', 'เสียงฉ่าบนกระทะเหล็ก เพราะกว่าเพลงบนเรืออีก'], redcurry: ['k1', 'เคี่ยวจนน้ำมันลอยหน้า แล้วค่อยเรียกเพื่อนบ้าน'], greencurry: ['k1', 'เขียวเพราะพริกสด ไม่ใช่เพราะสีผสมอาหารนะจ๊ะ'], pizza: ['k5', 'แป้งบางขอบฟู เถียงกันเรื่องหน้าได้ แต่ห้ามเถียงเรื่องแป้ง'], pudding: ['k2', 'เขย่าแล้วเด้งดึ๋ง แปลว่าผ่าน'],
  somtam: ['k4', 'ตำเบาๆ พอช้ำ ครกเฮียแตกไปสองใบแล้ว'], baopork: ['k3', 'จีบสิบแปดกลีบ ใครนับได้สิบเจ็ด อาจารย์ให้ทำใหม่'], steamfish: ['g', 'ปลาสดไม่ต้องปรุงเยอะ มะนาวลูกเดียวก็พอ'], shrimppizza: ['k5', 'กุ้งตัวใหญ่ไว้ตรงกลาง คนตัดชิ้นแรกได้ไป'], berrycake: ['k2', 'ครีมเลอะจมูกไม่เป็นไร ถือว่าชิมแล้ว'], ramen: ['k3', 'ไข่ต้องเป็นยางมะตูม เกินไปครึ่งนาทีก็ไม่ได้'], padthai: ['k4', 'ผัดเร็วๆ มือห้ามหยุด เส้นติดกระทะเมื่อไรจบเลย'], spaghetti: ['k5', 'ลวกเส้นให้ยังสู้ฟันหน่อย ซอสร้อนๆ จะจัดการที่เหลือเอง'], bibimbap: ['k3', 'จัดสวยแค่ไหน สุดท้ายก็คลุกอยู่ดี'], okonomiyaki: ['k4', 'พลิกทีเดียวให้ผ่าน ไม่ผ่านก็เรียกว่าสูตรเฮีย'],
  meatball: ['k2', 'กัดแล้วรีบดื่ม พริกในซอสนี่เผาลิ้นไปครึ่งวัน'], cheeserice: ['k1', 'ชีสต้องใส่ตอนไฟยังแรง ไม่งั้นเย็นแล้วติดก้นหม้อ'],
  homok: ['g', 'กวนไปทางเดียวจนเหนียว แขนล้าก็สลับกับหลาน'], khaosoi: ['k1', 'เส้นนุ่มข้างล่าง เส้นกรอบข้างบน ห้ามใส่กลับกัน'], crepe: ['k2', 'แผ่นแรกเสียเสมอ กินเองแล้วทำแผ่นที่สอง'], drunken: ['k4', 'เผ็ดจนตื่น ลูกค้าหลับคาโต๊ะยังลุกมาขอน้ำ'], macaroni: ['k2', 'ชีสต้องยืดถึงหน้าผาก ไม่ถึงให้เติม'], seastew: ['k6', 'ตกอะไรได้ก็ใส่อันนั้น ยกเว้นรองเท้าบูต'],
};
CP.Tome = function (c) { // c = { $, icon, view, club, dishes: ทุกจาน, cooked(r), fresh(r), steps(r), chip(m), rate(r), homes(r): [[ภาพ, ชื่อ]], animal(), open(): เปิดหน้าจอนี้, on(): อยู่หน้านี้ไหม, flip(): เสียงพลิก }
  const { $, club } = c, T = { kind: 'menu' }, at = { menu: -1, fash: -1 }, wears = club.pages, food = () => T.kind === 'menu'; let step = -1, turning = null;
  const all = () => food() ? c.dishes : wears, isNew = x => food() ? c.fresh(x) : club.isNew(x), cur = () => all()[at[T.kind]], face = (a, w) => c.icon(`animal:${a}:0:${w}`, 420);
  const TABS = { menu: [['ง่าย', r => r.star === 1], ['กลาง', r => r.star === 2], ['ยาก', r => r.star === 3]], fash: CP.WEAR.map((w, k) => [w.name, x => x.k === k]) };
  function dish(r, no) {
    const n = CP.NOTES[r.id], w = CP.CAST[n[0]], done = c.cooked(r);
    return [`<div class="photo${done ? '' : ' dim'}"><canvas class="bkc" width="420" height="420" role="img" aria-label="ภาพขั้นตอนการทำ${r.name}"></canvas><i class="tape"></i></div><h3 class="bkname">${r.name}</h3><div class="bksub">${c.rate(r)}${done ? '' : '<span class="tag">ยังไม่เคยทำ</span>'}</div><i class="folio">${no}</i>`,
      `<p class="top">${c.chip(r.m)}<b>${r.pts} คะแนน</b></p><p class="note"><img src="${face(CP.ANIMALS.findIndex(a => a.id === w.animal), CP.castWear(n[0]))}" alt=""><q>${n[1]}</q><small>${w.name}</small></p><ol class="bkstep">${c.steps(r).map(([t, d, p]) => `<li><div>${p}</div><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol><p class="at"><b>ทำได้ที่</b>${c.homes(r).map(([p, t]) => `<span><img class="thumb" src="${p}" alt="">${t}</span>`).join('')}</p>`];
  }
  function look(x, no) {
    const q = club.card(x), v = CP.wearParse(CP.PLAIN); v[x.k] = x.i;
    return [`<b class="mast">LOOK</b><img class="bkimg${q.open ? '' : ' shd'}" src="${face(c.animal(), CP.wearCode(v))}" alt="" draggable="false"><i class="folio">${no}</i>`,
      `<p class="top"><b class="rk">${CP.RANKS[q.r]}</b><span>${CP.WEAR[x.k].name}</span>${q.open ? '' : '<span class="tag">ยังไม่มี</span>'}</p><h3 class="bkname">${x.it.name}</h3><div class="item${q.open ? '' : ' shade'}"><img src="${c.icon(`wear:${x.k}:${x.i}:0`, 420)}" alt="" draggable="false"></div><p class="how">${q.how}</p>${q.btn}`];
  }
  T.draw = () => {
    club.tally(); const A = all(); if (at[T.kind] < 0) at[T.kind] = Math.max(0, A.findIndex(isNew)); // เปิดครั้งแรกไปหน้าที่มีของใหม่ก่อน
    const i = at[T.kind], x = A[i]; if (isNew(x)) club.gain([food() ? 'f:' + x.id : club.key(x)]); step = -1; if (!food()) c.view.closePreview();
    const [l, r] = (food() ? dish : look)(x, `${i + 1} / ${A.length}`), news = A.filter(isNew).length; $('bkleft').innerHTML = l; $('bkright').innerHTML = r;
    $('book').className = 'scr ' + (food() ? 'ency' : 'mag r' + CP.wearRank(x.it)); $('tome').style.setProperty('--p', i / (A.length - 1)); // กองกระดาษซ้ายหนาขึ้นตามหน้าที่อ่านไป
    $('bktabs').innerHTML = `<button data-ix>สารบัญ</button>` + TABS[T.kind].map(([n, f], k) => `<button data-tab="${k}" aria-pressed="${f(x)}">${n}</button>`).join('') + (news ? `<button data-new class="hot">ใหม่ ${news}</button>` : '');
  };
  T.open = (kind, i) => { T.kind = kind; if (i >= 0) at[kind] = i; c.open(); };
  const copy = e => { const o = e.cloneNode(true), a = e.querySelector('canvas'), b = o.querySelector('canvas'); o.removeAttribute('id'); for (const q of o.querySelectorAll('[id]')) q.removeAttribute('id'); if (a) { b.width = a.width; b.height = a.height; b.getContext('2d').drawImage(a, 0, 0); } return o; };
  function settle() { if (!turning) return; for (const e of turning) e.remove(); turning = null; }
  // พลิกกระดาษหนึ่งแผ่นรอบสันเล่ม ด้านหน้าเป็นหน้าเก่า ด้านหลังเป็นหน้าใหม่
  function jump(i, k) {
    if (i === at[T.kind]) return; settle(); const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, l = !calm && copy($('bkleft')), r = !calm && copy($('bkright')); at[T.kind] = i; T.draw(); if (calm) return; T.tick(0);
    const leaf = document.createElement('div'), under = k > 0 ? l : r, front = k > 0 ? r : l, rear = copy(k > 0 ? $('bkleft') : $('bkright')); leaf.className = 'leaf ' + (k > 0 ? 'fwd' : 'rev'); leaf.append(front, rear); front.classList.add('front'); rear.classList.add('rear'); under.classList.add('under'); for (const e of [leaf, under]) { e.inert = true; e.setAttribute('aria-hidden', 'true'); $('pages').append(e); }
    turning = [leaf, under]; leaf.addEventListener('animationend', settle, { once: true });
  }
  T.turn = k => { const n = all().length; jump((at[T.kind] + k + n) % n, k); };
  T.tick = dt => { const r = cur(), v = $('bkleft').querySelector('canvas'); if (!food() || !v) return; let k = c.view.preview(v, r, dt); if (!r.sea && k > 2) k--; if (k !== step) { step = k; const o = $('bkright').querySelector('.bkstep'); if (o) [...o.children].forEach((e, i) => e.classList.toggle('on', i === k)); } };
  // ปกสองเล่มบนชั้น
  T.shelf = () => {
    club.tally(); const D = c.dishes, n = D.filter(c.cooked).length, o = wears.filter(x => club.has(x.k, x.i)).length, nd = D.filter(c.fresh).length, nw = wears.filter(club.isNew).length, hot = k => k ? `<em class="hot">ใหม่ ${k}</em>` : '', best = D.find(r => r.id === 'tomyum'), top = wears.filter(x => club.has(x.k, x.i)), v = CP.wearParse(CP.PLAIN); for (const x of top) v[x.k] = x.i;
    $('books').innerHTML = `<button class="vol ency" data-book="menu"><span class="cv"><b>สารานุกรม</b><small>อาหาร</small><img src="${c.icon('plate:' + best.id, 420)}" alt=""><i>ทำแล้ว ${n}/${D.length}</i></span>${hot(nd)}</button><button class="vol mag" data-book="fash"><span class="cv"><b>นิตยสาร</b><small>แฟชั่น<br>ชาวครัว</small><img src="${face(c.animal(), CP.wearCode(v))}" alt=""><i>มีแล้ว ${o}/${wears.length} ชิ้น</i></span>${hot(nw)}</button>`;
  };
  $('bkprev').onclick = () => T.turn(-1); $('bknext').onclick = () => T.turn(1);
  $('book').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, A = all(), hop = i => { c.flip(); jump(i, i - at[T.kind]); };
    if ('ix' in d) c.index(T.kind); else if (d.tab) { hop(A.findIndex(TABS[T.kind][d.tab][1])); $('bktabs').querySelector(`[data-tab="${d.tab}"]`).focus({ preventScroll: true }); } else if ('new' in d) hop(A.findIndex(isNew));
    else if (b.id === 'ftry') club.wear(cur()); else if (b.id === 'fcut' && club.cut(cur())) { T.draw(); const f = $('ftry'); if (f) f.focus(); }
  });
  let from = null; $('pages').addEventListener('pointerdown', e => { from = [e.clientX, e.clientY]; }); addEventListener('pointerup', e => { if (!from) return; const x = e.clientX - from[0], y = e.clientY - from[1]; from = null; if (c.on() && Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.4) { c.flip(); T.turn(x < 0 ? 1 : -1); } }); addEventListener('pointercancel', () => { from = null; });
  addEventListener('keydown', e => { if (!c.on()) return; const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { c.flip(); T.turn(k); } });
  return T;
};
