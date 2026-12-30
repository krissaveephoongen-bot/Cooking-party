// ครูสอนครัว: ดูสถานะของครัวแล้วบอกว่าตอนนี้ควรทำอะไร ที่สถานีไหน  ใช้ในรอบฝึก (ภารกิจในเรื่องใช้ js/guide.js)
globalThis.CP = globalThis.CP || {};
{
  CP.COACH = [['หยิบ', 'grab'], ['เตรียม', 'knife'], ['ใส่เตา', 'put'], ['ทำ', 'pan'], ['ปรุงรส', 'grab'], ['ตักเสิร์ฟ', 'check']];
  // คืน { step: ลำดับใน CP.COACH, x, z: สถานีเป้าหมาย, text, key: 'grab' | 'act' }
  CP.coach = (w, p) => {
    const o = w.orders[0]; if (!o || w.over) return null; const r = o.r, h = p.hold, mine = s => s.side === -1 || s.side === p.team, d = s => (s.x - p.x) ** 2 + (s.z - p.z) ** 2, near = f => w.st.filter(s => mine(s) && f(s)).sort((a, b) => d(a) - d(b))[0];
    const say = (step, s, text, key = 'grab') => s ? { step, x: s.x, z: s.z, text, key } : null, I = CP.INGS, free = () => near(s => s.type === 'counter' && !s.item), drop = (step, t) => say(step, near(s => s.type === 'trash'), t);
    const pots = w.st.filter(s => mine(s) && s.method === r.m), on = pots.find(s => s.dish === r) || pots.find(s => s.in.length && !s.dish && s.in.every(i => r.need.includes(i))) || pots.find(s => !s.in.length) || pots[0]; if (!on) return null;
    const ph = CP.phase(on), burnt = pots.find(s => CP.phase(s) === 'burnt'), ware = CP.WARES[CP.wareOf(r.id)], M = CP.METHODS[r.m];
    if (h && h.kind === 'plate' && h.dish) return h.dish === r.id ? say(5, near(s => s.type === 'deliver'), `ถือ${r.name}ไปส่งที่ช่องเสิร์ฟ`) : drop(5, 'ไม่มีใครสั่งจานนี้ ทิ้งลงถัง');
    if (h && h.burnt) return drop(3, 'ไหม้แล้ว ทิ้งลงถัง'); if (burnt && !h) return say(3, burnt, 'ไหม้แล้ว หยิบออกจากเตา');
    if (ph === 'done') return h && h.kind === 'plate' ? h.ware === CP.wareOf(r.id) ? say(5, on, `ใช้${ware}ตัก${r.name}`) : say(5, near(s => s.type === 'plates'), `เปลี่ยนเป็น${ware}`) : h ? say(5, free(), 'วางของในมือลงก่อน') : say(5, near(s => s.type === 'plates'), `เสร็จแล้ว ไปหยิบ${ware}`);
    if (ph === 'season') { const S = CP.SEAS[r.sea]; return h && h.kind === 'sea' ? h.sea === r.sea ? say(4, on, `${S.verb}${S.name}ลงไป`) : say(4, near(s => s.type === 'seas'), `กดอีกครั้งให้เป็น${S.name}`) : h ? say(4, free(), 'วางของในมือลงก่อน') : say(4, near(s => s.type === 'seas'), `เสร็จแล้ว ไปหยิบ${S.name}ที่ชั้นเครื่องปรุง`); }
    if (ph === 'cook') return h ? say(3, free(), 'วางของในมือลงก่อน') : say(3, on, `กดค้าง${M.verb}ให้เสร็จไวขึ้น`, 'act');
    const left = r.need.filter(i => !on.in.includes(i)), verb = i => CP.prepOf(i, r.m), ready = it => it.kind === 'ing' && left.includes(it.ing) && !it.burnt && (!verb(it.ing) || it.chopped);
    if (h) {
      if (ready(h)) return say(2, on, `ใส่${I[h.ing].name}ลง${CP.METHODS[r.m].name}`);
      if (h.kind === 'ing' && left.includes(h.ing)) { const k = CP.selfAt(h.ing); return k ? say(1, near(s => s.type === k && !s.item), `วาง${I[h.ing].name}ลง${CP.SELF[k].name}`) : say(1, near(s => s.type === 'board' && !s.item), `วาง${I[h.ing].name}บนเขียง`); }
      return drop(0, 'ยังไม่ใช้ชิ้นนี้ ทิ้งลงถัง');
    }
    const lying = near(s => s.item && s.item.kind === 'ing' && left.includes(s.item.ing));
    if (lying) { const it = lying.item, v = verb(it.ing), n = I[it.ing].name; return ready(it) ? say(1, lying, `${v ? v + 'เสร็จแล้ว ' : ''}หยิบ${n}`) : v && CP.SELF[lying.type] ? say(1, lying, `รอ${n}ใน${CP.SELF[lying.type].name}สุก`, '') : lying.type === 'board' ? say(1, lying, `กดค้าง${v}${n}`, 'act') : say(0, lying, `หยิบ${n}`); }
    return say(0, near(s => s.type === 'crate' && s.ing === left[0]), `หยิบ${I[left[0]].name}จากลัง`);
  };
  // ครัวฝึก: จานเดียว ไม่มีอุปสรรค เวลาเหลือเฟือ
  CP.practice = (id = 'tomyum') => { const r = CP.RECIPES.find(r => r.id === id), i = CP.MAPS.findIndex(m => m.menu.includes(r)), s = i < 0 ? CP.buildStage(0, [r]) : CP.focusStage(i, [r]); return { map: { ...s, rail: true, hazard: null, wave: null, key: s.key + '+ฝึก' }, quest: { dishes: [r], title: 'ฝึกทำ' + r.name }, duration: 600 }; };
}
