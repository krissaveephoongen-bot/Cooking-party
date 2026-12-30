// ผู้ช่วยสอนเล่น: ชี้ขั้นต่อไปในครัวจริงทีละขั้น ใช้ความคิดชุดเดียวกับบอท (CP.nextStep) จึงสอนได้ทุกเมนูโดยไม่ต้องเขียนบทแยก
// ขึ้นทุกด่านทุกโหมด js/main.js เลือกขนาด (tipLevel): แถบใหญ่พร้อมลูกศรตอนหัดเล่น แถบเล็กหลังจากนั้น ถ้าค้างนานแถบเล็กจะกลายเป็นใหญ่เอง
// แถบบอกขั้นถัดไปเสมอ ถ้ายืนหน้าสถานีอื่นอยู่จะบอกเพิ่มว่าที่ตรงนั้นทำอะไรได้
globalThis.CP = globalThis.CP || {};
CP.Guide = function ({ view, icon, keys }) { // keys() = [หยิบ, ทำ] แต่ละตัวคืนข้อความสั่งกดตามอุปกรณ์ที่เล่น (กดค้างไหม)
  const $ = id => document.getElementById(id), box = $('guide'), arrow = $('garrow'), grab = $('tgrab'), act = $('tact'), dash = $('tdash'), knob = $('knob');
  const WAIT = 7, STAY = 0.3; let at = null, stay = 0, step = null, brain = {}, tick = 0, idle = 0, sig = '', world = null, moved = 0, text = '';
  // ข้อความของแต่ละขั้น: [ไอคอน, สิ่งที่ต้องทำ, ปุ่ม 0 หยิบ / 1 ทำ, ต้องกดค้างไหม]
  const say = (g, p) => {
    const s = g.s, h = p.hold, n = i => CP.INGS[i].name, M = CP.METHODS[s.method];
    if (g.verb === 'chop') return [`ing:${s.item.ing}:chop`, `${CP.INGS[s.item.ing].verb || 'สับ'}${n(s.item.ing)}`, 1, true];
    if (g.verb === 'stir') return [`plate:${s.dish.id}`, `${M.verb}จนเสร็จ`, 1, true];
    if (g.verb === 'wait') return [s.item && s.item.ing ? `ing:${s.item.ing}:raw` : '', 'รอสักครู่', -1];
    if (s.type === 'seas') { const k = brain.order.r.sea, S = CP.SEAS[k]; return [`sea:${k}`, h ? `เปลี่ยนเป็น${S.name}` : `หยิบ${S.name}`, 0]; }
    if (h && h.kind === 'sea') return [`sea:${h.sea}`, s.type === 'trash' ? 'ไม่ใช้แล้ว ทิ้งลงถัง' : CP.SEAS[h.sea].verb + CP.SEAS[h.sea].name + 'ลงไป', 0];
    if (s.type === 'crate') return [`ing:${s.ing}:raw`, `หยิบ${n(s.ing)}`, 0];
    if (s.type === 'plates') return [`plate:${brain.order.r.id}`, 'เสร็จแล้ว! หยิบภาชนะมาใส่', 0];
    if (s.type === 'deliver') return [`plate:${h.dish}`, 'เสิร์ฟให้ลูกค้า', 0];
    if (s.type === 'trash') return ['', 'ทิ้งลงถังแล้วเริ่มใหม่', 0];
    if (h && h.kind === 'plate') return [`plate:${s.dish ? s.dish.id : brain.order.r.id}`, 'ตักใส่ภาชนะ', 0];
    if (h && s.type === 'board') return [`ing:${h.ing}:raw`, 'วางบนเขียง', 0];
    if (h && s.type === 'pan') return [`ing:${h.ing}:raw`, 'ลงกระทะทอดก่อน', 0];
    if (h && s.type === 'ricer') return [`ing:${h.ing}:raw`, 'ใส่หม้อหุงก่อน', 0];
    if (h) return [`ing:${h.ing}:${h.chopped ? 'chop' : 'raw'}`, `วางลง${M.tool}`, 0];
    if (s.item && s.item.ing) return [`ing:${s.item.ing}:chop`, `หยิบ${n(s.item.ing)}ที่เตรียมแล้ว`, 0];
    return ['', 'เก็บของตรงนี้', 0];
  };
  // ยืนหน้าสถานีที่ไม่ใช่ขั้นถัดไป: [ชื่อสถานี, ทำอะไรได้ตอนนี้]
  const here = (w, s, p) => {
    if (!s || (s.side !== -1 && s.side !== p.team)) return null; const h = p.hold, M = CP.METHODS[s.method], S = CP.SELF[s.type], ing = h && h.kind === 'ing' ? h : null, can = i => i && CP.INGS[i.ing].chop && !i.chopped && !i.burnt;
    if (s.type === 'cook') {
      const ph = CP.phase(s), need = s.menu.filter(r => s.in.every(i => r.need.includes(i))), lack = need[0] ? need[0].need.filter(i => !s.in.includes(i)).map(i => CP.INGS[i].name).join(' ') : '';
      return [M.tool, ph === 'burnt' ? 'ไหม้แล้ว เอาไปทิ้งก่อน' : ph === 'done' ? `เสร็จแล้ว ใช้${CP.WARES[CP.wareOf(s.dish.id)]}ตัก` : ph === 'season' ? `รอ${CP.SEAS[s.dish.sea].name}` : ph === 'cook' ? `กดค้าง${M.verb}ให้เสร็จไวขึ้น` : ph === 'prep' ? `ยังขาด ${lack}` : ing && !CP.canAdd(s, ing) && s.menu.some(r => r.need.includes(ing.ing)) ? `${CP.prepOf(ing.ing, s.method)}${CP.INGS[ing.ing].name}ก่อน` : `ใช้ทำ${s.menu.slice(0, 2).map(r => r.name).join(' ')}`];
    }
    if (s.type === 'board') return ['เขียง', can(s.item) ? `กดค้าง${CP.prepOf(s.item.ing)}${CP.INGS[s.item.ing].name}` : can(ing) ? `วาง${CP.INGS[ing.ing].name}แล้ว${CP.prepOf(ing.ing)}` : 'วางของที่ต้องสับตรงนี้'];
    if (S) return [S.name, s.item ? 'รอให้สุก แล้วหยิบไปใช้' : `วางของแล้วเครื่อง${S.act}ให้เอง`];
    if (s.type === 'crate') return [`ลัง${CP.INGS[s.ing].name}`, h ? 'วางของในมือก่อนจึงหยิบได้' : 'กดหยิบได้เลย'];
    return { plates: ['ชั้นภาชนะ', 'หยิบไปตักอาหารที่เสร็จแล้ว'], seas: ['ชั้นเครื่องปรุง', 'กดซ้ำเพื่อเปลี่ยนขวด'], deliver: ['ช่องเสิร์ฟ', 'ถือจานที่เสร็จแล้วมาส่ง'], trash: ['ถังขยะ', 'ทิ้งของที่ไม่ใช้'] }[s.type] || null;
  };
  const mark = (b, on) => b.classList.toggle('hint', on);
  function hide() { if (!box.hidden) { box.hidden = arrow.hidden = true; text = ''; } mark(grab, false); mark(act, false); mark(knob, false); }
  function frame(w, level, dt) { // level: 0 ปิด, 1 แถบเล็ก, 2 แถบใหญ่กับลูกศรตลอด
    if (w !== world) { world = w; step = null; brain = {}; tick = idle = moved = 0; sig = ''; }
    const p = w && w.players.find(p => p.ctrl === 'p1'), t0 = !!p && idle >= WAIT, full = level > 1 || t0; if (!level || !p || w.over || p.gone || p.stun > 0) { hide(); return; }
    // คิดใหม่ทันทีที่ของในครัวเปลี่ยน ไม่งั้นป้ายจะพูดถึงขั้นที่ทำไปแล้วแวบหนึ่ง
    { const h = p.hold, now = [h && h.id, h && h.dish, h && h.sea, ...w.st.map(s => (s.item ? s.item.id + (s.item.chopped ? 'c' : '') : '') + s.in.length + CP.phase(s) + (s.sea ? 's' : '')), w.sent].join(); if (now !== sig || p.chopping || p.stirring) { if (now !== sig) tick = 0; sig = now; idle = 0; } else idle += dt; }
    if ((tick -= dt) <= 0) { tick = 0.15; step = CP.nextStep(w, p, brain); }
    moved += Math.hypot(p.vx, p.vz) * dt; if (!step || !step.s.type) { hide(); return; }
    const [pic, label, k, hold] = say(step, p), tg = w.target(p), near = tg === step.s, key = k < 0 ? '' : near ? keys()[k](hold) : full && moved < 1 ? 'เดินไปที่ลูกศร' : '';
    if (tg !== at) { at = tg; stay = 0; } else stay += dt; const side = !near && stay > STAY && here(w, tg, p);
    const t = pic + label + key + (side || ''); if (t !== text) { text = t; box.innerHTML = `${pic ? icon(pic) : ''}<b></b>${key ? '<span></span>' : ''}${side ? '<small><b></b> <i></i></small>' : ''}`; box.querySelector('b').textContent = label; if (side) { box.querySelector('small b').textContent = side[0]; box.querySelector('small i').textContent = side[1]; } if (key) box.querySelector('span').textContent = key; box.hidden = false; } arrow.hidden = false; box.classList.toggle('mini', !full); arrow.classList.toggle('mini', !full && !near);
    mark(grab, near && k === 0); mark(act, near && k === 1); mark(knob, !near && moved < 1);
    const [x, y, out, turn] = view.edge(step.s.x, 1.1, step.s.z), m = 26, ay = Math.max(m * 2, Math.min(view.h - m, y)); let ax = Math.max(m, Math.min(view.w - m, x));
    if (grab.offsetWidth) for (const b of [dash, grab, act]) { const r = b.getBoundingClientRect(); if (ax > r.left - 24 && ax < r.right + 40 && ay > r.top - 20 && ay < r.bottom + 40) ax = r.left - 28; } // ไม่ให้ลูกศรไปอยู่ใต้ปุ่ม
    arrow.style.transform = `translate(${ax}px,${ay}px)${out ? ` rotate(${(turn - Math.PI / 2).toFixed(2)}rad)` : ''}`; arrow.classList.toggle('near', near);
  }
  return { frame, hide, get order() { return !box.hidden && brain.order ? brain.order.id : 0; } }; // order = ใบสั่งที่กำลังสอนอยู่
};
