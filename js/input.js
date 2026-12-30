// คีย์บอร์ด 2 คน + เมาส์ (ผู้เล่น 1) + จอยเกม 4 ตัว + จอสัมผัส
globalThis.CP = globalThis.CP || {};
{
  const KEYS = {
    p1: { u: ['KeyW'], d: ['KeyS'], l: ['KeyA'], r: ['KeyD'], grab: ['MouseL', 'KeyF', 'Space'], act: ['MouseR', 'KeyG'], prank: ['KeyR'] },
    p2: { u: ['ArrowUp'], d: ['ArrowDown'], l: ['ArrowLeft'], r: ['ArrowRight'], grab: ['Comma', 'Numpad1', 'Enter'], act: ['Period', 'Numpad2', 'Slash'], prank: ['KeyM', 'Numpad3'] },
  };
  const down = new Set(), edge = new Set(), pad = {}, touch = { x: 0, z: 0, held: false, grab: false, act: false, dash: false, prank: false };
  const all = new Set(Object.values(KEYS).flatMap(k => Object.values(k).flat()));
  const I = CP.input = {
    look: [0, 0, false], onPause: null, active: false, mouse: true, float: true, // mouse: คลิกซ้ายขวาเป็นปุ่ม, float: วงล้อย้ายไปอยู่ใต้นิ้ว
    // ฉากที่กล้องเฉียง: หมุนทิศปุ่มให้ตรงกับจอ
    read(ctrl, solo, yaw = 0) { const o = I.raw(ctrl, solo); if (yaw && (o.x || o.z)) { const s = Math.sin(yaw), c = Math.cos(yaw), { x, z } = o; o.x = x * c + z * s; o.z = z * c - x * s; } return o; },
    raw(ctrl, solo) {
      if (KEYS[ctrl]) {
        const sets = solo ? [KEYS.p1, KEYS.p2] : [KEYS[ctrl]], any = (n, s) => sets.some(k => k[n].some(c => s.has(c)));
        const o = { x: any('r', down) - any('l', down), z: any('d', down) - any('u', down), held: any('act', down), grab: any('grab', edge), act: any('act', edge), prank: any('prank', edge) };
        if (ctrl === 'p1') { if (touch.x || touch.z) { o.x = touch.x; o.z = touch.z; } o.held = o.held || touch.held; o.grab = o.grab || touch.grab; o.act = o.act || touch.act; o.dash = touch.dash; o.prank = o.prank || touch.prank; }
        return o;
      }
      const p = pad[ctrl]; return p ? { x: p.x, z: p.z, held: p.held, grab: p.grab, act: p.act, prank: p.prank } : {};
    },
    poll() { // เรียกต้นเฟรม
      const list = navigator.getGamepads ? navigator.getGamepads() : []; let n = 0; const L = I.look; L[0] = L[1] = 0; L[2] = false;
      for (const g of list) {
        if (!g || !g.connected) continue; const k = 'pad' + ++n, o = pad[k] || (pad[k] = {}), b = i => !!(g.buttons[i] && g.buttons[i].pressed), dz = v => Math.abs(v) < 0.22 ? 0 : v;
        o.x = dz(g.axes[0] || 0) || b(15) - b(14); o.z = dz(g.axes[1] || 0) || b(13) - b(12);
        const G = b(0), A = b(2) || b(1), S = b(9); o.grab = o.grab || (G && !o.G); o.act = o.act || (A && !o.A); o.prank = o.prank || (b(3) && !o.Y); o.Y = b(3); o.held = A; if (S && !o.S && I.onPause) I.onPause(); L[0] = L[0] || dz(g.axes[2] || 0); L[1] = L[1] || dz(g.axes[3] || 0); if (b(11) && !o.R) L[2] = true; o.R = b(11); o.G = G; o.A = A; o.S = S;
      }
      I.pads = n;
    },
    clear() { edge.clear(); touch.grab = touch.act = touch.dash = touch.prank = false; for (const k in pad) pad[k].grab = pad[k].act = pad[k].prank = false; },
    reset() { down.clear(); I.clear(); touch.x = touch.z = 0; touch.held = false; if (I.freeStick) I.freeStick(); },
  };
  addEventListener('keydown', e => {
    if (e.code === 'Escape' || e.code === 'KeyP') { if (I.onPause) I.onPause(); return; }
    if (!I.active || !all.has(e.code)) return; e.preventDefault(); if (!e.repeat) { down.add(e.code); edge.add(e.code); }
  });
  addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => { down.clear(); touch.x = touch.z = 0; touch.held = false; });
  // คลิกซ้าย = หยิบ/วาง คลิกขวา = สับ/ขว้าง/พุ่งชน กดค้างได้ ไม่นับคลิกบนปุ่มหน้าจอ และไม่นับการแตะที่เบราว์เซอร์แปลงเป็นคลิก
  const BTN = { 0: 'MouseL', 2: 'MouseR' }; let kind = 'mouse';
  addEventListener('pointerdown', e => { kind = e.pointerType; }, true);
  addEventListener('mousedown', e => { const c = BTN[e.button]; if (!c || !I.active || !I.mouse || kind !== 'mouse' || (e.target.closest && e.target.closest('button, .modal, #touch'))) return; e.preventDefault(); down.add(c); edge.add(c); });
  addEventListener('mouseup', e => down.delete(BTN[e.button]));
  I.initTouch = (zone, knob, grab, act, dash, prank) => {
    let id = null, ox = 0, oy = 0, R = 46; const nub = knob.firstElementChild;
    const mv = e => { const dx = e.clientX - ox, dy = e.clientY - oy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / R), dead = d < 9; touch.x = dead ? 0 : dx / d * k; touch.z = dead ? 0 : dy / d * k; nub.style.transform = `translate(${dx / d * Math.min(d, R)}px,${dy / d * Math.min(d, R)}px)`; };
    zone.addEventListener('pointerdown', e => {
      if (id !== null) return; e.preventDefault(); id = e.pointerId; zone.setPointerCapture(id); const b = knob.getBoundingClientRect(); R = b.width * 0.38; ox = b.left + b.width / 2; oy = b.top + b.height / 2;
      if (I.float && Math.hypot(e.clientX - ox, e.clientY - oy) > b.width / 2) { knob.style.translate = `${e.clientX - ox}px ${e.clientY - oy}px`; ox = e.clientX; oy = e.clientY; } // แตะนอกวงล้อ: วงล้อมาหานิ้ว
      knob.classList.add('on'); mv(e);
    });
    zone.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); });
    I.freeStick = () => { id = null; touch.x = touch.z = 0; knob.classList.remove('on'); knob.style.translate = nub.style.transform = ''; };
    const end = e => { if (e.pointerId === id) I.freeStick(); }; zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end); addEventListener('blur', I.freeStick);
    const press = (b, on, off) => { b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('press'); on(); }); const up = () => { b.classList.remove('press'); if (off) off(); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); };
    press(grab, () => { touch.grab = true; }); press(dash, () => { touch.dash = true; }); press(prank, () => { touch.prank = true; });
    press(act, () => { touch.held = true; if (!act.classList.contains('idle')) touch.act = true; }, () => { touch.held = false; });
  };
}
