// คนคุมเสียงของฉาก: เลือกเพลงตามหน้าจอ เปิดเสียงธรรมชาติตามด่านและสภาพอากาศ วางทิศเสียงตามมุมกล้อง
globalThis.CP = globalThis.CP || {};
// เสียงบรรยากาศแต่ละด่าน: ลูปที่เปิดค้าง เสียงที่โผล่มาเป็นระยะ [ชื่อ, ห่างน้อยสุด, มากสุด (วินาที), ดัง] และพื้นที่เดิน
CP.AMBIENT = {
  island: { bed: { waves: 1, birds: 0.35 }, now: [['gull', 14, 30, 0.35], ['bird', 7, 18, 0.5]], floor: 'sand' },
  market: { bed: { river: 0.9, crowd: 0.55, birds: 0.25 }, now: [['bird', 8, 20, 0.45], ['frog', 16, 36, 0.4]], floor: 'wood' },
  ice: { bed: { breeze: 1 }, now: [['creak', 14, 30, 0.35]], floor: 'ice' },
  sunset: { bed: { waves: 0.9, breeze: 0.4 }, now: [['gull', 9, 22, 0.45]], floor: 'wood' },
  street: { bed: { crowd: 1, night: 0.5 }, now: [['frog', 18, 40, 0.3]], floor: 'stone' },
  snow: { bed: { breeze: 1, blizzard: 0.12 }, now: [['creak', 18, 40, 0.25]], floor: 'snow' },
  festival: { bed: { crowd: 0.8, fireworks: 0.5, river: 0.3 }, now: [['bird', 9, 22, 0.4], ['frog', 20, 44, 0.3]], floor: 'wood' },
  yacht: { bed: { sea: 1 }, now: [['creak', 7, 16, 0.55], ['gull', 14, 30, 0.35], ['horn', 60, 110, 0.18]], floor: 'wood' },
};
CP.SHOPSOUND = [{ birds: 0.6, breeze: 0.35 }, { river: 0.6, birds: 0.4, crowd: 0.2 }]; // หน้าร้านแต่ละสาขา
CP.COOKSOUND = { boil: 'cook_boil', curry: 'cook_boil', steam: 'cook_boil', stir: 'cook_fry', fry: 'cook_fry', grill: 'cook_fire', bake: 'cook_fire' };
CP.VOICERATE = { shiba: 1.05, cat: 1.18, duck: 1.12, panda: 0.86, rabbit: 1.4, elephant: 0.72, croc: 0.78, capy: 0.94, fox: 1.22, redpanda: 1.28, koala: 0.9, tiger: 0.8, penguin: 1.3, pig: 0.95, cow: 0.74, monkey: 1.34 }; // เสียงพูดของแต่ละตัว
CP.Soundscape = function ({ S, view, flash }) {
  let next = [], on = '', burn = 0, sky = 0, warned = false, calm = matchMedia('(prefers-reduced-motion:reduce)').matches; const feet = [];
  const wait = ([, a, b]) => a + Math.random() * (b - a);
  function ear(x, z, me) { // ทิศซ้ายขวาตามจอ ไกลตัวเราแล้วเบาลง
    const p = view.project(x, 0.8, z), pan = p[0] < -999 ? 0 : (p[0] / view.w * 2 - 1) * 0.65, d = me ? Math.hypot(x - me.x, z - me.z) : 0; return { pan, gain: Math.max(0.35, 1 / (1 + (Math.max(0, d - 2) / 6) ** 2)) };
  }
  function event(e, w, me) { // เสียงของเหตุการณ์ในครัว
    const p = e.p, x = e.x ?? (p && p.x), z = e.z ?? (p && p.z), at = x === undefined || ['order', 'expire', 'rush', 'over'].includes(e.type) ? {} : ear(x, z, me), say = (k, q, g = 1) => { if (q && q.a) S.play(k + q.a.id, { ...at, gain: (at.gain || 1) * g }); };
    if (e.type === 'over') { if (!w.won) S.play('over'); return; }
    if (e.type === 'ready' && e.p !== me) return; if (e.type === 'gag') { S.play('gag_' + CP.PRANKS[e.k].id, at); if (e.k !== 2) say('ow_', p, 0.5); return; } if (e.type === 'sneeze') say('ow_', p, 0.7);
    const k = e.type === 'chop' && CP.INGS[e.ing].verb ? 'knead' : e.type === 'stir' ? 'stir_' + e.m : e.type === 'start' ? 'start_' + e.r.m : e.type === 'taste' ? (['เหยาะ', 'ราด', 'บีบ', 'เท'].includes(CP.SEAS[e.sea].verb) ? 'taste_wet' : 'taste_dry') : e.type === 'served' && e.o.gold ? 'gold' : e.type === 'splash' && e.big ? 'splash_big' : e.type;
    S.play(k, e.type === 'served' && me && e.team !== me.team ? { ...at, gain: 0.4 } : at);
    if (e.type === 'served') say('vo_', p); else if (e.type === 'ko' || e.type === 'bonk') say('ow_', p, e.type === 'ko' ? 1 : 0.7); else if (e.type === 'splash' && e.big) say('ow_', p, 0.8); else if (e.type === 'respawn' || (e.type === 'catch' && Math.random() < 0.4)) say('vo_', p, 0.6);
  }
  function hazard(l, n) { // n: 1 เตือน 2 เกิดแล้ว
    if (n === 1) { S.play(l.type === 'tilt' ? 'horn' : 'hz_warn'); if (l.type === 'rain') S.play('far', { gain: 0.9 }); else if (l.type === 'gull') S.play('gull'); else if (l.type === 'holes') S.play('creak'); } else S.play(l.type === 'tilt' ? 'tilt' : 'hz_' + l.type);
    if (l.type === 'dark') warned = true;
  }
  function strike(near) { // ฟ้าแลบก่อน แล้วเสียงตามมา ใกล้มากก็แทบพร้อมกัน
    const t = near ? 0.12 : 0.9 + Math.random() * 0.9; if (flash && !calm) { flash.className = ''; void flash.offsetWidth; flash.className = near ? 'near' : 'far'; } setTimeout(() => S.play(near ? 'bolt' : 'thunder', { gain: near ? 1 : 0.85, pan: Math.random() * 1.2 - 0.6 }), t * 1000);
  }
  function kitchen(w, l, dt, me, amb) {
    const D = CP.AMBIENT[w.map.id] || CP.AMBIENT.island, k = l ? Math.max(0, l.k) : 0; Object.assign(amb, D.bed);
    if (l) {
      if (l.type === 'rain') { amb.rain = Math.max(l.warn * 0.7 * (k ? 0 : 1), k * 0.4); amb.storm = k; amb.crowd *= 1 - k * 0.8; amb.birds = 0; if (k > 0.5 && l.u > 0) { if (sky === 0 && l.u > 0.9) { sky = 1; strike(true); } else if (sky === 1 && l.u > 5.2) { sky = 2; strike(false); } } }
      else if (l.type === 'wind') { amb.blizzard = Math.max(0.12, l.warn * 0.45 * (k ? 0 : 1), k); amb.breeze = 1 - k * 0.7; }
      else if (l.type === 'dark' && k > 0) { amb.crowd = 0.25; amb.night = 1; } else if (l.type === 'swash') amb.waves = 1 + k * 0.4; else if (l.type === 'tilt') { amb.sea = 1 + k * 0.4; amb.blizzard = k * 0.2; }
    } else { sky = 0; if (warned) { warned = false; S.play('lights'); } }
    // เตาที่กำลังทำงาน และเสียงเตือนใกล้ไหม้
    let late = null; for (const s of w.st) { if (s.type !== 'cook' || !s.dish) continue; const ph = CP.phase(s), c = CP.COOKSOUND[s.method]; if (ph === 'cook' && c) { const g = ear(s.x, s.z, me).gain; amb[c] = Math.min(1, Math.hypot(amb[c] || 0, 0.6 * g)); } if (ph === 'done' && s.burnP > 0.6 && (!me || s.side === -1 || s.side === me.team) && (!late || s.burnP > late.burnP)) late = s; }
    burn -= dt; if (late && burn <= 0) { burn = late.burnP > 0.82 ? 0.45 : 0.9; S.play('alarm', { ...ear(late.x, late.z, null), gain: 0.55 + late.burnP * 0.4 }); }
    // ฝีเท้า
    w.players.forEach((p, i) => { const f = feet[i] || (feet[i] = { x: p.x, z: p.z, d: 0 }), d = Math.hypot(p.x - f.x, p.z - f.z); f.x = p.x; f.z = p.z; if (d > 1 || p.y > 0.05 || p.gone > 0) { f.d = 0; return; } f.d += d; if (f.d > 0.72) { f.d = 0; const a = ear(p.x, p.z, me); if (p.gag && p.gag.k === 2) S.play('quack', { pan: a.pan, gain: a.gain * 0.7, rate: 1.35 }); S.play('step_' + D.floor, { pan: a.pan, gain: a.gain * (!me || p === me ? 1 : 0.4) }); } });
  }
  function idle(id, dt) { // เสียงที่โผล่มาเป็นระยะ
    const L = CP.AMBIENT[id].now; if (on !== id) { on = id; next = L.map(q => wait(q) * 0.5); } L.forEach((q, i) => { if ((next[i] -= dt) <= 0) { next[i] = wait(q); S.play(q[0], { gain: q[3], pan: Math.random() * 1.6 - 0.8, bus: 'amb' }); } });
  }
  function frame(dt, { screen, w, map, me, shop, board, paused }) { // screen: menu ร้าน shop เล่น play นับถอยหลัง count จบ over ผล result
    const amb = {}, l = w && (screen === 'play' || screen === 'count') ? CP.hazard(w) : null; let music = null;
    if (screen === 'shop') { music = board ? 'tale' : 'shop'; Object.assign(amb, CP.SHOPSOUND[shop] || CP.SHOPSOUND[0]); on = ''; if (board) for (const k in amb) amb[k] *= 0.5; }
    else if (w && screen !== 'result') { if (!paused) { kitchen(w, l, dt, me, amb); idle(w.map.id, dt); } else Object.assign(amb, CP.AMBIENT[w.map.id].bed); music = screen === 'play' ? w.map.id + (w.rush ? '_rush' : '') : null; }
    else { music = 'home'; const D = CP.AMBIENT[map] || CP.AMBIENT.island; for (const k in D.bed) amb[k] = D.bed[k] * 0.45; feet.length = 0; }
    S.scene({ music, amb, soft: !!paused });
  }
  // เสียงของปุ่มแต่ละแบบ
  function click(b) {
    const d = b.dataset, c = b.classList; if (b.disabled) return; S.play('back' in d || b.id === 'qback' || b.id === 'home2' || b.id === 'quit' ? 'ui_back' : b.id === 'bkprev' || b.id === 'bknext' || b.id === 'qbnext' ? 'page' : c.contains('cta') || 'start' in d ? 'ui_go' : d.go || d.f || d.pick || d.r || d.m || ['qbook', 'qjobs', 'qshops', 'optbtn2', 'setbtn', 'pwear'].includes(b.id) ? 'ui_open' : b.closest('.seg, [role=tablist], .chips') ? 'ui_on' : b.closest('#pgrid, #wgrid, #wdye, #wtabs, #mgrid, #maps, #qstyles') ? 'ui_pick' : 'ui');
  }
  return { event, frame, hazard, click, voice: (i, k = 'vo_', g = 1) => S.play(k + CP.ANIMALS[i].id, { gain: g }), talk: (i, text) => S.talk(text.length / 4 | 0, CP.VOICERATE[CP.ANIMALS[i].id] || 1) };
};
