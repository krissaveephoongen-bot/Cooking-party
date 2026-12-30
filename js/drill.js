// บทฝึกแบทเทิล: ต้องผ่านครั้งแรกก่อนจึงเข้าห้องแข่งได้  1 พุ่งชน 2 แกล้ง 3 หลบ 4 เสิร์ฟช่วงคะแนน x2
// คู่ซ้อมยืนนิ่ง ไม่แย่งงาน และไม่มีทางแพ้: พลาดกี่ครั้งก็ลองใหม่ได้ ช่วงหลบกว้างขึ้นทุกครั้งที่พลาด
globalThis.CP = globalThis.CP || {};
CP.DRILL = [['พุ่งชน', 'dash'], ['แกล้ง', 'prank'], ['หลบ', 'guard'], ['คะแนน x2', 'cup']];
CP.Drill = class {
  constructor() { this.at = 0; this.miss = 0; this.wait = 1.6; this.rest = 0; this.base = 0; this.done = false; }
  static stage() { const r = CP.RECIPES.find(r => r.id === 'friedeggs'), s = CP.buildStage(0, [r]); return { duel: true, map: { ...s, rail: true, hazard: null, wave: null, key: s.key + '+ซ้อมแข่ง' }, card: { dishes: [r], title: 'ฝึกแบทเทิล' }, duration: 99 }; }
  get window() { return Math.min(1.5, 0.7 + this.miss * 0.25); } // เหลือกี่วินาทีก่อนของถึงตัวแล้วพุ่งหลบได้ เกมจริงแคบกว่านี้
  toss(w, p) { return w.tossed.find(t => t.to === p); }
  // เดินเวลาหนึ่งก้าวแทน w.step  p = ผู้เล่น q = คู่ซ้อม
  step(w, dt, inputs) {
    const [p, q] = w.players, n = w.events.length; inputs[1] = {};
    for (const o of w.orders) o.t = o.max; w.left = this.at < 3 ? 99 : Math.max(12, w.left); q.juice = 0; q.trick = -1; q.calm = 0; p.calm = this.at === 2 ? 0 : 9; this.wait -= dt;
    if (this.at !== 1 && this.at < 3) { p.juice = Math.min(0.5, p.juice); p.trick = -1; }
    if (this.at === 0 && !q.hold && q.stun <= 0 && !q.gone) q.hold = w.ing('egg', q);
    if (this.at === 1 && this.wait <= 0 && !w.tossed.length && !q.gag) { p.juice = 1; if (p.trick < 0) p.trick = 2; }
    if (this.at === 2) {
      if (p.gag) p.gag.t = Math.min(p.gag.t, 2); const t = this.toss(w, p);
      if (t) { if (p.dashT > 0 && t.t <= this.window) t.t = Math.min(t.t, dt / 2); } else if (this.wait <= 0 && !p.gag && !p.gone && p.stun <= 0 && !p.heldBy) { w.tossed.push({ k: 2, by: q, to: p, t: 1.7, x: q.x, z: q.z }); w.emit('prank', { p: q, k: 2 }); }
    }
    w.step(dt, inputs); const E = w.events.slice(n), got = f => E.some(f);
    if (this.at === 0 && got(e => (e.type === 'bonk' || e.type === 'ko') && e.p === q)) this.next(w, 1.8);
    else if (this.at === 1 && got(e => e.type === 'gag' && e.p === q)) this.next(w, 3);
    else if (this.at === 2) { if (got(e => e.type === 'dodge' && e.p === p)) this.next(w, 0); else if (got(e => e.type === 'gag' && e.p === p)) { this.miss++; this.wait = 3.4; } }
    else if (this.at === 3 && got(e => e.type === 'served' && e.team === p.team)) { this.next(w, 0); this.done = w.won = w.over = true; w.emit('over'); }
  }
  next(w, wait) { this.at++; this.wait = wait; w.emit('drill', { n: this.at }); if (this.at === 3) w.left = CP.RUSH; }
  // แถบบอกว่าตอนนี้ต้องทำอะไร { step, text, key, now: กดเดี๋ยวนี้, x, z: ลูกศรชี้ }
  tip(w) {
    const [p, q] = w.players, step = this.at; if (w.over || step > 3) return null;
    if (step < 3 && step !== 1 && (p.hold || p.carry)) return { step, text: 'มือไม่ว่าง วางของลงก่อน', key: 'grab' };
    if (step === 0) return CP.M.hypot(q.x - p.x, q.z - p.z) > 2.4 ? { step, text: 'เดินไปหาคู่แข่ง', key: '', x: q.x, z: q.z } : { step, text: 'หันหาคู่แข่ง แล้วพุ่งชน', key: 'dash', now: true, x: q.x, z: q.z };
    if (step === 1) return this.wait > 0 ? { step, text: 'ของในมือเขาหล่นแล้ว!', key: '' } : w.tossed.length ? { step, text: 'รอดูเลย…', key: '' } : { step, text: 'เกจเต็มแล้ว แกล้งเลย', key: 'prank', now: true };
    if (step === 2) { const t = this.toss(w, p); return t ? t.t <= this.window ? { step, text: 'หลบเลย!', key: 'dash', now: true } : { step, text: 'ของลอยมาแล้ว รอก่อน…', key: '' } : { step, text: this.miss ? 'โดนจนได้! เดี๋ยวลองใหม่' : 'คราวนี้เขาจะแกล้งคืน เตรียมพุ่งหลบ', key: '' }; }
    const c = CP.coach(w, p); return c && { ...c, step, text: 'คะแนน x2! ' + c.text };
  }
};
