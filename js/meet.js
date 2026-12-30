// การ์ดแนะนำด่าน: เปิดครั้งแรกที่เข้าครัวใหม่ ครั้งแรกที่เจออุปสรรค และตอนเอารั้วออก  แต่ละใบขึ้นครั้งเดียว ดูซ้ำได้จากการ์ดภารกิจและหน้าเลือกครัว
// ภาพอุปสรรค art/ui/haz/<ชนิด>-<1 เตือน 2 เกิด 3 หลบ>.webp ถ่ายจากเกมจริงด้วย tools/hazpics.js
globalThis.CP = globalThis.CP || {};
CP.TOUR = { // ด่านละเรื่อง: [พื้นที่เป็นยังไง, เดินยังไงให้คล่อง]
  island: ['ลานทรายกว้าง พื้นไม่ลื่น', 'เดินอ้อมลังกลางครัวได้ทุกทาง'],
  market: ['มีคลองผ่ากลางครัว', 'ข้ามฝั่งตรงทางเดินหัวกับท้ายคลอง'],
  ice: ['พื้นน้ำแข็งลื่น ปล่อยปุ่มแล้วยังไถลต่อ', 'ปล่อยปุ่มก่อนถึงที่หมายนิดหนึ่ง'],
  sunset: ['ครัวริมหาด ลังเรียงเป็นแถว', 'เดินระหว่างแถวลังได้ ไม่ต้องอ้อมไกล'],
  street: ['กลางครัวเป็นสะพานแคบ สองข้างเป็นน้ำ', 'เดินช้า ๆ บนสะพาน อย่ากดพุ่ง'],
  snow: ['ทะเลสาบน้ำแข็ง พื้นลื่น มีบ่อน้ำสองฝั่ง', 'ใช้ทางเดินตรงกลาง แล้วเบรกเผื่อไว้'],
  yacht: ['ครัวบนเรือ ของวางอยู่รอบลำ', 'จำไว้ว่าเคาน์เตอร์ไหนอยู่ใกล้ ต้องใช้เกาะ'],
};
CP.LESSON = { // ชนิด: [ชื่อ, เห็นอะไรก่อน, แล้วเกิดอะไร, ทำยังไง]
  swash: ['คลื่นซัดหาด', 'ป้ายเตือนขึ้น นับถอยหลัง', 'คลื่นซัดขึ้นมาแล้วลากลงทะเล', 'หันเข้าเคาน์เตอร์แล้วยืนนิ่ง จะเกาะไว้เอง'],
  rain: ['ฝนตก', 'ฟ้าครึ้ม ป้ายเตือนขึ้น', 'ฝนเท พื้นไม้ลื่น หยุดช้าลง', 'เดินสั้น ๆ ห่างขอบคลอง และอย่าพุ่ง'],
  holes: ['น้ำแข็งแตก', 'เห็นรอยร้าวบนพื้น', 'ตรงรอยร้าวยุบเป็นหลุมน้ำ', 'รีบออกจากรอยร้าว แล้วเดินอ้อม'],
  gull: ['นกนางนวล', 'เงานกเล็งของที่วางทิ้งไว้', 'นกโฉบคาบของไป', 'ยืนเฝ้าใกล้ ๆ หรือถือของไว้กับตัว'],
  dark: ['ไฟดับ', 'ไฟกะพริบ ป้ายเตือนขึ้น', 'ครัวมืดพักหนึ่ง', 'มองแสงจากเตา แล้วเดินตามลูกศร'],
  wind: ['พายุหิมะ', 'ป้ายบอกว่าลมจะพัดไปทางไหน', 'ลมพัดจนไถล', 'หันเข้าเคาน์เตอร์แล้วยืนนิ่ง จะเกาะไว้เอง'],
  tilt: ['เรือเอียง', 'ป้ายบอกว่าเรือจะเอียงไปทางไหน', 'คนกับของไถลไปข้างเรือ', 'หันเข้าเคาน์เตอร์แล้วยืนนิ่ง จะเกาะไว้เอง'],
};
CP.hazType = M => M.wave ? 'tilt' : M.hazard ? M.hazard.type : '';
// ใบไหนควรขึ้นตอนเข้าครัวนี้  m = ภารกิจ (ไม่มี = เล่นอิสระหรือแบทเทิล), seen = ใบที่เคยดูแล้ว
CP.meetCards = (M, m, seen) => {
  const calm = !!m && !!m.calm, rail = !!m && !!m.rail, has = k => seen.has(k + M.id), out = [];
  if (!has('s')) out.push('s'); if (!calm && !has('h') && CP.hazType(M)) out.push('h'); if (m && !rail && !has('r') && has('h')) out.push('r');
  return out;
};
CP.Meet = function ({ $, S, chip, pic, svg }) {
  const box = $('meet'), KEY = 'kuanpui-meet'; let seen = new Set(), L = [], at = 0, then = null, M = null, m = null;
  try { seen = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) { /* เริ่มใหม่ */ }
  const row = (i, t, d) => `<li>${svg(i)}<span><b>${t}</b>${d}</span></li>`;
  const PAGE = {
    s: () => { const [a, b] = CP.TOUR[M.id], use = [...new Set(M.menu.map(r => r.m))], safe = m && m.calm; return ['ครัวใหม่', M.name, `<img class="mtpic" src="${pic(M.id)}" alt=""><ul class="mtlist">${row('turn', a, b)}<li>${svg('pan')}<span><b>ครัวนี้ใช้</b><i class="mtchips">${use.map(chip).join('')}</i></span></li>${safe ? row('check', 'ช่วงแรกมีรั้วกันตก', 'ยังไม่มีอุปสรรค ทำอาหารให้คล่องก่อน') : m && m.rail ? row('check', 'ยังมีรั้วกันตก', 'ลองหลบอุปสรรคได้ ไม่ตกน้ำ') : row('wave', 'ขอบครัวเป็นน้ำ', 'เดินเองไม่ตก แต่พุ่งหรือโดนพัดตกได้')}</ul>`]; },
    h: () => { const k = CP.hazType(M), [name, ...say] = CP.LESSON[k]; return ['อุปสรรคของครัวนี้', name, `<ol class="mthaz">${['1 เตือนก่อน', '2 แล้วเกิดขึ้น', '3 หลบแบบนี้'].map((t, i) => `<li${i === 2 ? ' class="ok"' : ''}><img src="art/ui/haz/${k}-${i + 1}.webp" alt=""><b>${t}</b><span>${say[i]}</span></li>`).join('')}</ol>${m && m.rail ? `<p class="mtnote">${svg('check')}รอบนี้ยังมีรั้วกั้น ลองซ้อมหลบได้เลย ไม่ตกน้ำ</p>` : ''}`]; },
    r: () => ['พร้อมแล้ว', 'เอารั้วออกแล้วนะ', `<img class="mtpic" src="${pic(M.id)}" alt=""><ul class="mtlist">${row('wave', 'จากนี้ตกน้ำได้', 'ตกแล้วของในมือหาย รอแป๊บเดียวก็กลับมา')}${row('check', CP.LESSON[CP.hazType(M)][0], CP.LESSON[CP.hazType(M)][3])}</ul>`],
  };
  function draw() {
    const free = Array.isArray(L[at]), [tag, title, body, label] = free ? L[at] : PAGE[L[at]](), last = at === L.length - 1;
    $('meetin').innerHTML = `<header><span class="tag">${tag}</span><h2 id="meett">${title}</h2></header>${body}<div class="mtgo">${L.length > 1 ? `<small>${at + 1}/${L.length}</small>` : ''}${free ? '<button data-no>ไว้ก่อน</button>' : ''}<button class="cta" data-ok>${label ? label : !last ? 'ต่อไป' : then ? 'เข้าครัว' : 'เข้าใจแล้ว'}</button></div>`;
    $('meetin').querySelector('.cta').focus({ preventScroll: true });
  }
  function shut(go) { box.hidden = true; const f = then; then = null; if (go && f) f(); }
  function next() { if (!Array.isArray(L[at])) seen.add(L[at] + M.id); try { localStorage.setItem(KEY, JSON.stringify([...seen])); } catch (e) { /* ไม่จำก็ได้ */ } S.play('ui'); if (++at < L.length) draw(); else shut(true); }
  function show(cards, map, q, f) { L = cards; at = 0; M = map; m = q; then = f; box.hidden = false; draw(); }
  box.onclick = e => { if (e.target.closest('[data-ok]')) next(); else if (e.target.closest('[data-no]')) shut(false); };
  addEventListener('keydown', e => { if (box.hidden) return; if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (then && !Array.isArray(L[at])) next(); else shut(false); } else if (e.code !== 'Tab' && e.code !== 'Enter' && e.code !== 'Space') e.stopImmediatePropagation(); }, true);
  return {
    get open() { return !box.hidden; },
    before(map, q, f) { const c = CP.meetCards(map, q, seen); if (!c.length) return false; show(c, map, q, f); return true; }, // true = ขึ้นการ์ดแล้ว จะเรียก f เมื่ออ่านจบ
    offer(tag, title, body, label, f) { show([[tag, title, body, label]], null, null, f); }, // ใบถามก่อน กดไว้ก่อนได้
    again(map, q) { show(['s', ...(q && q.calm ? [] : ['h'])], map, q, null); },
  };
};
