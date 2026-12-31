// ปรับมุมกล้องตอนเล่น: ซูม หมุน และก้มเงย  มุมบุคคลที่สามหมุนรอบตัวละครได้ 360 องศา  แก้แค่ view.user ไม่แตะกติกา (ทิศเดินหมุนตามจอที่ I.read ก่อนบันทึก เซิร์ฟเวอร์จึงเล่นซ้ำได้เหมือนเดิม)
// เมาส์: ขยับเพื่อหมุน (มุมบุคคลที่สาม ล็อกเมาส์ไว้กับเกม Esc ปล่อย) ล้อซูม  มุมทั้งครัวกดล้อค้างแล้วลาก  คีย์บอร์ด: Q E หมุน, Z X ซูม, C คืนมุมเดิม  จอยเกม: ก้านขวา
// มุมล็อกทิศ (view.fix): หมุนและก้มเงยไม่ได้ ซูมได้อย่างเดียว
// จอสัมผัส: ลากนิ้วเดียวบนฉากเพื่อหมุน สองนิ้วหุบกางเพื่อซูม บิดเพื่อหมุน
globalThis.CP = globalThis.CP || {};
CP.Orbit = function ({ view, on, changed, grab = () => null, freed = () => {} }) { // on() = ตอนนี้ปรับกล้องได้ไหม
  const U = view.user, PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), held = new Set(), touch = new Map(); let mid = null, two = null, late = 0, hand = -9, clock = 0;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), base = () => (view.stage && view.stage.view && view.stage.view.yaw) || 0, behind = (p, u) => wrap(Math.atan2(-p.fx, -p.fz) - base() - u.yaw), locked = () => typeof document !== 'undefined' && !!document.pointerLockElement;
  const mine = () => view.who; // ตัวละครที่กล้องตามอยู่ ไม่มีเมื่อใช้มุมเห็นทั้งครัว
  const turn = r => { if (view.fix) return; U.yaw += r; hand = clock; }, zoom = k => { U.zoom = clamp(U.zoom * k, 0.6, 3); }, tilt = v => { if (view.fix) return; U.up = clamp(U.up + v, -0.75, 2.5); };
  const note = () => { clearTimeout(late); late = setTimeout(() => { U.yaw = Math.atan2(Math.sin(U.yaw), Math.cos(U.yaw)); view.orb.yaw = U.yaw; changed(); }, 500); };
  const reset = () => { U.yaw = Math.atan2(Math.sin(U.yaw), Math.cos(U.yaw)); view.orb.yaw = Math.atan2(Math.sin(view.orb.yaw), Math.cos(view.orb.yaw)); U.yaw = U.up = 0; U.zoom = 1; const p = mine(); if (p) U.yaw = wrap(view.orb.yaw + behind(p, view.orb)); clearTimeout(late); changed(); };
  const free = e => !(e.target.closest && e.target.closest('button, .modal, .card, .scr'));
  addEventListener('wheel', e => { if (!on() || !free(e)) return; e.preventDefault(); const px = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1); zoom(Math.exp(-clamp(px, -160, 160) * (e.ctrlKey ? 0.01 : 0.0016))); note(); }, { passive: false }); // ctrlKey = หุบกางนิ้วบนทัชแพด
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || !on()) return; if (e.code === 'KeyC' && !e.repeat) reset(); else if (/^Key[QEZX]$/.test(e.code)) held.add(e.code); });
  addEventListener('keyup', e => held.delete(e.code)); addEventListener('blur', () => { held.clear(); touch.clear(); mid = two = null; });
  const drag = (dx, dy) => { turn(-dx * 0.006); tilt(dy * 0.006); note(); };
  addEventListener('pointerdown', e => {
    if (!on() || !free(e)) return;
    if (e.pointerType === 'mouse') { if (e.button === 1) { e.preventDefault(); mid = { x: e.clientX, y: e.clientY }; } return; }
    const now = performance.now(), q = { x: e.clientX, y: e.clientY, t: now, stick: e.target.id === 'zone' }; touch.set(e.pointerId, q);
    // สองนิ้วแตะเกือบพร้อมกัน = ปรับกล้อง แม้นิ้วหนึ่งจะตกในเขตวงล้อเดิน  ถ้ากำลังเดินอยู่ก่อนแล้ว นิ้วใหม่แค่หมุนฉาก
    const L = [...touch.entries()].filter(([, p]) => !p.stick || now - p.t < 220); if (!two && L.length >= 2) { two = L.slice(-2).map(([id]) => id); if (two.some(id => touch.get(id).stick)) { for (const id of two) touch.get(id).stick = false; CP.input.freeStick(); } }
  });
  addEventListener('pointermove', e => {
    if (mid && e.pointerType === 'mouse') { if (!(e.buttons & 4) || !on()) { mid = null; return; } drag(e.clientX - mid.x, e.clientY - mid.y); mid = { x: e.clientX, y: e.clientY }; return; }
    const q = touch.get(e.pointerId); if (!q) return; const ox = q.x, oy = q.y; if (!on()) { touch.clear(); two = null; return; }
    if (two && two.includes(e.pointerId)) {
      const o = touch.get(two[0] === e.pointerId ? two[1] : two[0]), a = [ox - o.x, oy - o.y], b = [e.clientX - o.x, e.clientY - o.y], da = Math.hypot(...a), db = Math.hypot(...b); q.x = e.clientX; q.y = e.clientY;
      if (da > 24 && db > 24) { zoom(db / da); const r = Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]); turn(Math.atan2(Math.sin(r), Math.cos(r))); } tilt((e.clientY - oy) * 0.003); note();
    } else if (!q.stick && !two) { if (q.go || Math.hypot(e.clientX - ox, e.clientY - oy) > 8) { if (q.go) drag(e.clientX - ox, e.clientY - oy); q.go = true; q.x = e.clientX; q.y = e.clientY; } }
  });
  const end = e => { if (e.pointerType === 'mouse') { if (e.button === 1) mid = null; return; } touch.delete(e.pointerId); if (two && two.includes(e.pointerId)) two = null; for (const q of touch.values()) q.go = false; };
  addEventListener('pointerup', end); addEventListener('pointercancel', end); addEventListener('auxclick', e => { if (e.button === 1 && on()) e.preventDefault(); });
  addEventListener('mousedown', e => { if (e.button === 1 && on() && free(e)) e.preventDefault(); }); // กันโหมดเลื่อนหน้าอัตโนมัติ
  // ล็อกเมาส์ไว้กับเกมเมื่อเริ่มเดินหรือคลิกในมุมบุคคลที่สาม
  const catchMouse = () => { const el = on() && mine() && !locked() && grab(); if (!el || !el.requestPointerLock) return; try { const q = el.requestPointerLock(); if (q && q.catch) q.catch(() => {}); } catch (e) { /* ใช้ Q E แทนได้ */ } };
  addEventListener('mousedown', e => { if (e.button !== 1 && free(e)) catchMouse(); }); addEventListener('keydown', e => { if (/^Key[WASD]$/.test(e.code) && !e.repeat) catchMouse(); });
  let fresh = 0; const cap = v => Math.max(-120, Math.min(120, v)); // ตอนเพิ่งล็อกเมาส์ บางเบราว์เซอร์ส่งระยะกระโดดมาก้อนใหญ่ ไม่นับ
  addEventListener('mousemove', e => { if (!locked() || !on()) return; if (fresh > 0) { fresh--; return; } if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return; turn(-cap(e.movementX) * 0.0032); tilt(cap(e.movementY) * 0.006); });
  if (typeof document !== 'undefined') document.addEventListener('pointerlockchange', () => { if (locked()) fresh = 2; else if (on() && mine()) freed(); });
  // เดินไปทางไหน กล้องค่อย ๆ วนไปอยู่ข้างหลัง ไม่ทำตอนผู้เล่นหมุนเองหรือกำลังทำอาหาร และไม่กลับหลังตอนเดินเข้าหากล้อง
  const follow = (u, p, dt, k) => { if (p && !p.chopping && !p.stirring && Math.hypot(p.vx, p.vz) > 1.2) u.yaw += Math.sin(behind(p, u)) * k * dt; };
  const tick = dt => {
    clock += dt; if (!on() || !mine()) { if (locked()) document.exitPointerLock(); }
    if (on() && mine() && !locked() && clock - hand > 0.9 && ![...touch.values()].some(q => !q.stick)) follow(U, mine(), dt, 0.9);
    if (!on()) { held.clear(); return; } if (mine()) { const l = CP.input.look, r = held.has('KeyQ') - held.has('KeyE') - l[0], z = held.has('KeyZ') - held.has('KeyX'); if (r) turn(r * dt * (l[0] ? 2.8 : 1.9)); if (l[1]) tilt(l[1] * dt * 2.4); if (z) zoom(Math.exp(z * dt * 1.3)); if (l[2]) reset(); else if (r || z || l[1]) note(); return; } const k = c => held.has('Key' + c), [px, py, home] = CP.input.look; let any = false;
    const r = k('E') - k('Q') + px, z = k('Z') - k('X') - py; if (r) { turn(r * dt * 1.9); any = true; } if (z) { zoom(Math.exp(z * dt * 1.3)); any = true; } if (home) reset(); else if (any) note();
  };
  return { tick, reset, get moved() { return Math.abs(Math.atan2(Math.sin(U.yaw), Math.cos(U.yaw))) > 0.03 || Math.abs(U.zoom - 1) > 0.03 || Math.abs(U.up) > 0.03; } };
};
