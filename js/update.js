// บังคับอัปเดต: ถามเซิร์ฟเวอร์ว่าเว็บขึ้นรุ่นใหม่หรือยัง แล้วโหลดหน้าใหม่เองตอนที่ไม่ได้เล่นอยู่
// รุ่นของหน้านี้ = รุ่นแรกที่เซิร์ฟเวอร์ตอบหลังเปิดหน้า  ไม่มีเซิร์ฟเวอร์ (เปิดจากไฟล์) ก็ไม่ทำอะไร
globalThis.CP = globalThis.CP || {};
CP.Updater = function (c) { // c = { ask() → { ver, sim }, safe() ปลอดภัยไหม, show() ขึ้นป้าย, hide(), reload(), box ที่จำข้ามการโหลด { get, set }, stuck() โหลดแล้วยังไม่ใหม่ }
  const EVERY = 120, HOLD = 2.5; let mine = null, due = '', wait = EVERY, hold = 0, asking = false, gone = false;
  const U = {
    get due() { return !!due; },
    // เจอรุ่นใหม่  โหลดเพื่อรุ่นเดียวกันนี้ไปแล้วแต่กติกายังเก่าอยู่ = แคชค้าง ไม่โหลดวนซ้ำ
    want(id) { if (due || gone) return; if (c.box.get() === id) { gone = true; c.stuck(); return; } due = id; hold = 0; },
    async check() {
      if (asking || due || gone) return; asking = true; wait = EVERY;
      try { const r = await c.ask(); if (r && r.sim) { if (r.sim !== CP.SIM) U.want('sim:' + r.sim); else if (r.ver) { if (mine === null) mine = r.ver; else if (r.ver !== mine) U.want('ver:' + r.ver); } } } catch (e) { /* เน็ตหลุด รอบหน้าถามใหม่ */ }
      asking = false;
    },
    tick(dt) { // เรียกเรื่อย ๆ ขณะหน้าเปิดอยู่
      if (gone) return; if (!due) { if ((wait -= dt) <= 0) U.check(); return; }
      if (!c.safe()) { if (hold) { hold = 0; c.hide(); } return; }
      if (!hold) c.show(); hold += dt; if (hold >= HOLD) U.now();
    },
    now() { if (!due || gone) return; gone = true; c.box.set(due); c.reload(); },
  };
  return U;
};
