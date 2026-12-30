// ผู้ช่วยสอนเล่น: ชี้ขั้นต่อไปในครัวจริงทีละขั้น ใช้ความคิดชุดเดียวกับบอท (CP.nextStep) จึงสอนได้ทุกเมนูโดยไม่ต้องเขียนบทแยก
// จะชี้ตลอดหรือชี้เฉพาะตอนที่ผู้เล่นหยุดคืบหน้า js/main.js เป็นคนเลือก (tipLevel)
globalThis.CP = globalThis.CP || {};
CP.Guide = function ({ view, icon, keys }) { // keys() = [หยิบ, ทำ] แต่ละตัวคืนข้อความสั่งกดตามอุปกรณ์ที่เล่น (กดค้างไหม)
  const $ = id => document.getElementById(id), box = $('guide'), arrow = $('garrow'), grab = $('tgrab'), act = $('tact'), knob = $('knob');
  const WAIT = 7; let step = null, brain = {}, tick = 0, idle = 0, sig = '', world = null, moved = 0, text = '';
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
  const mark = (b, on) => b.classList.toggle('hint', on);
  function hide() { if (!box.hidden) { box.hidden = arrow.hidden = true; text = ''; } mark(grab, false); mark(act, false); mark(knob, false); }
  function frame(w, level, dt) { // level: 0 ปิด, 1 ช่วยเมื่อค้าง, 2 ชี้ตลอด
    if (w !== world) { world = w; step = null; brain = {}; tick = idle = moved = 0; sig = ''; }
    const p = w && w.players.find(p => p.ctrl === 'p1'), full = level > 1; if (!level || !p || w.over || p.gone || p.stun > 0) { hide(); return; }
    // คิดใหม่ทันทีที่ของในครัวเปลี่ยน ไม่งั้นป้ายจะพูดถึงขั้นที่ทำไปแล้วแวบหนึ่ง
    { const h = p.hold, now = [h && h.id, h && h.dish, h && h.sea, ...w.st.map(s => (s.item ? s.item.id + (s.item.chopped ? 'c' : '') : '') + s.in.length + CP.phase(s) + (s.sea ? 's' : '')), w.sent].join(); if (now !== sig || p.chopping || p.stirring) { if (now !== sig) tick = 0; sig = now; idle = 0; } else idle += dt; }
    if ((tick -= dt) <= 0) { tick = 0.15; step = CP.nextStep(w, p, brain); }
    moved += Math.hypot(p.vx, p.vz) * dt; if (!step || !step.s.type || (!full && idle < WAIT)) { hide(); return; }
    const [pic, label, k, hold] = say(step, p), near = w.target(p) === step.s, key = k < 0 ? '' : near ? keys()[k](hold) : full && moved < 1 ? 'เดินไปที่ลูกศร' : '';
    const t = pic + label + key; if (t !== text) { text = t; box.innerHTML = `${pic ? icon(pic) : ''}<b></b>${key ? '<span></span>' : ''}`; box.querySelector('b').textContent = label; if (key) box.querySelector('span').textContent = key; box.hidden = arrow.hidden = false; }
    mark(grab, near && k === 0); mark(act, near && k === 1); mark(knob, !near && moved < 1);
    const [x, y, out, turn] = view.edge(step.s.x, 1.1, step.s.z), m = 26; arrow.style.transform = `translate(${Math.max(m, Math.min(view.w - m, x))}px,${Math.max(m * 2, Math.min(view.h - m, y))}px)${out ? ` rotate(${(turn - Math.PI / 2).toFixed(2)}rad)` : ''}`; arrow.classList.toggle('near', near);
  }
  return { frame, hide, get order() { return !box.hidden && brain.order ? brain.order.id : 0; } }; // order = ใบสั่งที่กำลังสอนอยู่
};
