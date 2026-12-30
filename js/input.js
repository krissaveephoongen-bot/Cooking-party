// ปุ่มของผู้เล่นบนเครื่องนี้ เครื่องละคนเดียว: คีย์บอร์ดกับเมาส์ จอยเกม หรือจอสัมผัส ใช้ปนกันได้
globalThis.CP = globalThis.CP || {};
{
  const KEYS = {
    u: ['KeyW', 'ArrowUp'], d: ['KeyS', 'ArrowDown'], l: ['KeyA', 'ArrowLeft'], r: ['KeyD', 'ArrowRight'], grab: ['MouseL', 'KeyF', 'Space'], act: ['MouseR', 'KeyG'], prank: ['KeyR'],
  };
  const none = new Set(), down = new Set(), edge = new Set(), pad = { x: 0, z: 0 }, touch = { x: 0, z: 0, held: false, grab: false, act: false, dash: false, prank: false };
  const all = new Set(Object.values(KEYS).flat()), dirs = new Set([...KEYS.u, ...KEYS.d, ...KEYS.l, ...KEYS.r]);
  const I = CP.input = {
    look: [0, 0, false], pad: false, onPause: null, active: false, walk: false, mouse: true, float: true, // walk: เดินเล่นในร้าน รับเฉพาะปุ่มทิศ ปุ่มอื่นยังกดเมนูได้, pad: ใช้จอยเป็นอย่างล่าสุด, mouse: คลิกซ้ายขวาเป็นปุ่ม, float: วงล้อย้ายไปอยู่ใต้นิ้ว
    // ฉากที่กล้องเฉียง: หมุนทิศปุ่มให้ตรงกับจอ
    read(yaw = 0) { const o = I.raw(); if (yaw && (o.x || o.z)) { const s = Math.sin(yaw), c = Math.cos(yaw), { x, z } = o; o.x = x * c + z * s; o.z = z * c - x * s; } return o; },
    raw() {
      const any = (n, s) => KEYS[n].some(c => s.has(c)), o = { x: any('r', down) - any('l', down), z: any('d', down) - any('u', down), held: any('act', down) || touch.held || !!pad.held, dash: touch.dash };
      for (const k of ['grab', 'act', 'prank']) o[k] = any(k, edge) || touch[k] || !!pad[k];
      const s = touch.x || touch.z ? touch : pad.x || pad.z ? pad : null; if (s) { o.x = s.x; o.z = s.z; } return o;
    },
    poll() { // เรียกต้นเฟรม
      const list = navigator.getGamepads ? navigator.getGamepads() : []; const o = pad; let hit = false; o.x = o.z = 0; o.held = false; const L = I.look; L[0] = L[1] = 0; L[2] = false;
      for (const g of list) {
        if (!g || !g.connected) continue; const m = o[g.index] || (o[g.index] = {}), b = i => !!(g.buttons[i] && g.buttons[i].pressed), dz = v => Math.abs(v) < 0.22 ? 0 : v;
        const x = dz(g.axes[0] || 0) || b(15) - b(14), z = dz(g.axes[1] || 0) || b(13) - b(12); if (x || z) { o.x = x; o.z = z; }
        const G = b(0), A = b(2) || b(1), S = b(9); o.grab = o.grab || (G && !m.G); o.act = o.act || (A && !m.A); o.prank = o.prank || (b(3) && !m.Y); o.held = o.held || A; if (S && !m.S && I.onPause) I.onPause(); L[0] = L[0] || dz(g.axes[2] || 0); L[1] = L[1] || dz(g.axes[3] || 0); if (b(11) && !m.R) L[2] = true; Object.assign(m, { Y: b(3), R: b(11), G, A, S }); hit = hit || x || z || G || A || b(3) || L[0] || L[1];
      }
      if (hit) I.pad = true;
    },
    clear() { edge.clear(); touch.grab = touch.act = touch.dash = touch.prank = false; pad.grab = pad.act = pad.prank = false; },
    reset() { down.clear(); I.clear(); touch.x = touch.z = 0; touch.held = false; if (I.freeStick) I.freeStick(); },
  };
  addEventListener('keydown', e => {
    if (e.code === 'Escape' || e.code === 'KeyP') { if (I.onPause) I.onPause(); return; }
    if (!(I.active ? all : I.walk && !e.ctrlKey && !e.metaKey && !e.altKey ? dirs : none).has(e.code)) return; e.preventDefault(); I.pad = false; if (!e.repeat) { down.add(e.code); edge.add(e.code); }
  });
  addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => { down.clear(); touch.x = touch.z = 0; touch.held = false; });
  // คลิกซ้าย = หยิบ/วาง คลิกขวา = สับ/ขว้าง/พุ่งชน กดค้างได้ ไม่นับคลิกบนปุ่มหน้าจอ และไม่นับการแตะที่เบราว์เซอร์แปลงเป็นคลิก
  const BTN = { 0: 'MouseL', 2: 'MouseR' }; let kind = 'mouse';
  addEventListener('pointerdown', e => { kind = e.pointerType; }, true);
  addEventListener('mousedown', e => { const c = BTN[e.button]; if (!c || !I.active || !I.mouse || kind !== 'mouse' || (e.target.closest && e.target.closest('button, .modal, #touch'))) return; e.preventDefault(); I.pad = false; down.add(c); edge.add(c); });
  addEventListener('mouseup', e => down.delete(BTN[e.button]));
  const frees = []; I.freeStick = () => { for (const f of frees) f(); };
  I.stick = (zone, knob) => {
    let id = null, ox = 0, oy = 0, R = 46; const nub = knob.firstElementChild;
    const mv = e => { const dx = e.clientX - ox, dy = e.clientY - oy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / R), dead = d < 9; touch.x = dead ? 0 : dx / d * k; touch.z = dead ? 0 : dy / d * k; nub.style.transform = `translate(${dx / d * Math.min(d, R)}px,${dy / d * Math.min(d, R)}px)`; };
    zone.addEventListener('pointerdown', e => {
      if (id !== null) return; e.preventDefault(); id = e.pointerId; zone.setPointerCapture(id); const b = knob.getBoundingClientRect(); R = b.width * 0.38; ox = b.left + b.width / 2; oy = b.top + b.height / 2;
      if (I.float && zone !== knob && Math.hypot(e.clientX - ox, e.clientY - oy) > b.width / 2) { knob.style.translate = `${e.clientX - ox}px ${e.clientY - oy}px`; ox = e.clientX; oy = e.clientY; } // แตะนอกวงล้อ: วงล้อมาหานิ้ว
      knob.classList.add('on'); mv(e);
    });
    zone.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); });
    const free = () => { id = null; touch.x = touch.z = 0; knob.classList.remove('on'); knob.style.translate = nub.style.transform = ''; };
    const end = e => { if (e.pointerId === id) free(); }; frees.push(free); zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end); addEventListener('blur', free);
  };
  I.initTouch = (zone, knob, grab, act, dash, prank) => {
    I.stick(zone, knob);
    const press = (b, on, off) => { b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('press'); on(); }); const up = () => { b.classList.remove('press'); if (off) off(); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); };
    press(grab, () => { touch.grab = true; }); press(dash, () => { touch.dash = true; }); press(prank, () => { touch.prank = true; });
    press(act, () => { touch.held = true; if (!act.classList.contains('idle')) touch.act = true; }, () => { touch.held = false; });
  };
}
