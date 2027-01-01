// ตัวผสมเสียงของเกม: เพลง เอฟเฟกต์ และเสียงบรรยากาศ แยกช่องปรับดังได้ ไฟล์อยู่ใน snd/ รายการอยู่ใน js/sounds.js
// ทุกอย่างโหลดเมื่อจะใช้ ระหว่างที่ยังไม่มาเกมเล่นต่อได้ตามปกติ
globalThis.CP = globalThis.CP || {};
{
  const DIR = 'snd/', PRE = 0.1, MARK = 0.02; // PRE: ส่วนเกินหัวลูป  MARK: ตำแหน่งคลิกต้นไฟล์รวม ใช้หาว่าเบราว์เซอร์เติมความเงียบไว้เท่าไร
  const VOICES = 26, KEEP = 3, LOUD = 1.5; // เสียงพร้อมกันสูงสุด และจำนวนเพลงที่เก็บไว้ในหน่วยความจำ
  // ชื่อเหตุการณ์ในเกม -> เสียงที่เล่น [ชื่อ, ดัง, หน่วงเวลา]
  const ALIAS = {
    tilt: [['creak1', 1], ['creak2', 0.9, 0.7], ['swash', 0.55, 0.2]], hz_swash: [['swash', 1]], hz_rain: [], hz_gull: [['gull2', 1]], hz_wind: [], hz_fireworks: [['boom', 1]], tap: [['ui', 0.7]],
    prank: [['throw', 1]], micon: [['coin', 0.6]], micoff: [['place', 0.8]], ready: [['coin', 0.8]], dodge: [['dash', 1]], sneeze: [['poof', 0.9]], gag_peel: [['land', 1], ['bonk', 0.5, 0.25]], gag_flour: [['poof', 1]], gag_duck: [['vo_duck', 1]], gag_dance: [['gold', 0.6]], quack: [['vo_duck', 0.45]],
    creak: [['creak1', 1], ['creak2', 1], ['creak3', 1]], far: [['far1', 1], ['far2', 1], ['far3', 1]], thunder: [['thunder1', 1], ['thunder2', 1]], bolt: [['bolt1', 1], ['bolt2', 1]], gull: [['gull1', 1], ['gull3', 0.9]],
    // ตัวละครชุด 2 ยืมเสียงชุดแรกมาปรับสูงต่ำ [ชื่อ, ดัง, หน่วง, ความเร็ว]
    ...Object.fromEntries(Object.entries({ fox: ['shiba', 1.25], redpanda: ['cat', 0.84], koala: ['capy', 0.82], tiger: ['cat', 0.58], penguin: ['duck', 1.3], pig: ['panda', 1.3], cow: ['elephant', 0.8], monkey: ['rabbit', 0.8] }).flatMap(([k, [n, r]]) => ['vo_', 'ow_'].map(q => [q + k, [[q + n, 1, 0, r]]]))),
    bird: [['bird1', 1], ['bird2', 1], ['bird3', 0.9]],
  }, ANY = new Set(['creak', 'far', 'thunder', 'bolt', 'gull', 'bird']); // กลุ่มที่สุ่มมาหนึ่งเสียง
  const TUNED = /^(ui|star|coin|join|leave|toast|served|gold|cooked|season|order|chopped|catch|beep|tick|hz_|horn|alarm)/; // เสียงมีระดับโน้ต ไม่สุ่มความสูงต่ำ
  const DUCK = { go: 0.6, served: 0.45, gold: 0.6, rush: 0.85, over: 0.9, win: 0.95, lose: 0.9, draw: 0.9, unlock: 0.8, built: 0.7, rankup: 0.95, page_got: 0.6 }; // เพลงหลบให้เสียงสำคัญ
  let ac, out, bus = {}, pass, duckG, muted = false, vol = { music: 0.7, sfx: 1, amb: 0.7 }, live = [], want = { music: null, amb: {}, soft: false }, song = null, talkId = 0;
  const raw = new Map(), buf = new Map(), loops = new Map(), last = {}, at = {}, lag = {}, where = {};
  const file = k => CP.url(DIR + k + '.mp3');
  const fetchRaw = k => { if (!raw.has(k)) raw.set(k, fetch(file(k)).then(r => { if (!r.ok) throw new Error(k + ' ' + r.status); return r.arrayBuffer(); }).catch(() => { setTimeout(() => raw.delete(k), 8000); return null; })); return raw.get(k); };
  const decode = b => new Promise((ok, no) => { const p = ac.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); });
  function load(k) { // ได้ AudioBuffer หรือ null ถ้ายังโหลดไม่ได้
    if (!buf.has(k)) buf.set(k, fetchRaw(k).then(b => { raw.delete(k); return b ? decode(b) : null; }).then(b => { if (b && k[0] === 's') lag[k] = mark(b); if (!b) setTimeout(() => buf.delete(k), 8000); return b; }).catch(() => null));
    return buf.get(k);
  }
  function mark(b) { const d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate * 0.095 | 0); let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < n; i++) if (Math.abs(d[i]) > m * 0.5) return i / b.sampleRate - MARK; return 0; }
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  const slide = (p, v, t) => { const n = ac.currentTime; p.cancelScheduledValues(n); p.setTargetAtTime(v, n, Math.max(0.005, t / 3)); };
  function boot() {
    const K = window.AudioContext || window.webkitAudioContext; if (!K) return false;
    ac = new K({ latencyHint: 'interactive' }); const lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 8; lim.attack.value = 0.003; lim.release.value = 0.18; lim.connect(ac.destination);
    out = gain(muted ? 0 : LOUD, lim); for (const k in vol) bus[k] = gain(vol[k], out); pass = ac.createBiquadFilter(); pass.type = 'lowpass'; pass.frequency.value = 20000; pass.connect(bus.music); duckG = gain(1, pass); return true;
  }
  function start() { // เรียกจากการแตะหรือกดปุ่มครั้งแรก เบราว์เซอร์ไม่ให้มีเสียงก่อนนั้น
    if (!ac && !boot()) return; if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {}); if (start.done) return; start.done = true;
    for (const [s, v] of Object.entries(CP.SOUNDS.sprites)) for (const k in v) where[k] = s; load('s_ui'); load('s_jingle'); setTimeout(() => { load('s_game'); load('s_nature'); }, 1200); scene(want);
  }
  function fire(k, o = {}, late = 0) {
    const s = where[k]; if (!s) return; const now = ac.currentTime; if (now - (at[k] || -9) < 0.03) return; at[k] = now;
    const f = b => {
      if (!b || ac.currentTime - now > 0.6) return; const V = CP.SOUNDS.sprites[s][k]; let i = Math.random() * V.length | 0; if (V.length > 1 && i === last[k]) i = (i + 1) % V.length; last[k] = i;
      live = live.filter(v => v.end > ac.currentTime); if (live.length >= VOICES) { const q = live.shift(); slide(q.g.gain, 0, 0.03); q.n.stop(ac.currentTime + 0.05); }
      const n = ac.createBufferSource(), g = gain(o.gain ?? 1, bus[o.bus || (s === 'nature' ? 'amb' : 'sfx')]); n.buffer = b; const r = (o.rate || 1) * (TUNED.test(k) || s === 'jingle' ? 1 : 0.95 + Math.random() * 0.1); n.playbackRate.value = r;
      if (o.pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, o.pan)); n.connect(p).connect(g); } else n.connect(g);
      const t = ac.currentTime + late, [a, d] = V[i]; n.start(t, a + lag['s_' + s], d); live.push({ n, g, end: t + d / r }); n.onended = () => g.disconnect(); if (DUCK[k]) duck(DUCK[k], d);
    };
    const b = buf.get('s_' + s) || load('s_' + s); b.then(f);
  }
  function duck(k, d) { const g = duckG.gain, n = ac.currentTime; g.cancelScheduledValues(n); g.setTargetAtTime(1 - k * 0.85, n, 0.03); g.setTargetAtTime(1, n + d * 0.7, 0.35); }
  function play(k, o) { if (!ac || muted || ac.state === 'closed') return; const L = ALIAS[k]; if (!L) { fire(k, o); return; } for (const [n, v, t, r = 1] of ANY.has(k) ? [L[Math.random() * L.length | 0]] : L) if (v) { const p = { ...o, gain: (o && o.gain || 1) * v, rate: (o && o.rate || 1) * r }; if (ALIAS[n]) play(n, p); else fire(n, p, t); } }
  // ลูป: เพลงและเสียงบรรยากาศ เล่นวนในช่วงที่ตัดต่อหัวท้ายไว้แล้ว
  function spin(b, k, g) { const n = ac.createBufferSource(), d = CP.SOUNDS.loops[k]; n.buffer = b; n.loop = true; n.loopStart = PRE; n.loopEnd = Math.min(b.duration, PRE + d); n.connect(g); return n; }
  function level(k, v) { // เสียงบรรยากาศหรือเสียงเตา ปรับทีละนิด เงียบแล้วหยุดเอง
    let l = loops.get(k); if (!l) { if (v < 0.01) return; l = { g: gain(0, bus[k.startsWith('a_cook') ? 'sfx' : 'amb']), v: 0 }; loops.set(k, l); load(k).then(b => { if (!b || loops.get(k) !== l) { loops.delete(k); return; } l.n = spin(b, k, l.g); l.n.start(0, PRE + Math.random() * CP.SOUNDS.loops[k]); slide(l.g.gain, l.v, 1.2); }); }
    if (Math.abs(l.v - v) > 0.015 || (v < 0.01 && l.v)) { l.v = v < 0.01 ? 0 : v; slide(l.g.gain, l.v, k.startsWith('a_cook') ? 0.35 : 1.4); clearTimeout(l.off); if (!l.v) l.off = setTimeout(() => { if (l.n) l.n.stop(); l.g.disconnect(); loops.delete(k); }, 4000); }
  }
  function tune(k) { // เปลี่ยนเพลงแบบจางเข้าจางออก
    if (song && song.k === k) return; const old = song, quick = k && old && k === old.k + '_rush'; song = null; if (old) { slide(old.g.gain, 0, quick ? 0.12 : 0.7); setTimeout(() => { if (old.n) old.n.stop(); old.g.disconnect(); }, 1500); } if (!k) return;
    const me = song = { k, g: gain(0, duckG) }; load('m_' + k).then(b => { if (song !== me) return; if (!b) { song = null; return; } me.n = spin(b, 'm_' + k, me.g); me.n.start(ac.currentTime + (quick ? 0.75 : 0.02), PRE); slide(me.g.gain, 1, quick ? 0.05 : 0.5); const M = [...buf.keys()].filter(q => q[0] === 'm'); for (const q of M.slice(0, Math.max(0, M.length - KEEP))) if (q !== 'm_' + k) buf.delete(q); });
    const b = buf.get('m_' + k); if (b) { buf.delete('m_' + k); buf.set('m_' + k, b); }
  }
  // บอกว่าตอนนี้ควรได้ยินอะไร เรียกทุกเฟรมได้ ทำงานเฉพาะส่วนที่เปลี่ยน
  function scene(s) {
    want = s; if (!ac || !start.done || ac.state !== 'running') return; tune(s.music || null); const A = s.amb || {}; for (const k in A) level('a_' + k, A[k]); for (const k of loops.keys()) if (!(k.slice(2) in A)) level(k, 0);
    if (!!s.soft !== !!scene.soft) { scene.soft = !!s.soft; slide(pass.frequency, s.soft ? 620 : 20000, 0.4); }
  }
  function talk(n, rate = 1) { const id = ++talkId; for (let i = 0; i < Math.min(14, n); i++) setTimeout(() => { if (id === talkId) play('talk', { rate: rate * (0.94 + Math.random() * 0.14) }); }, i * 74); } // เสียงพูดงึมงำตามความยาวประโยค
  CP.audio = {
    start, play, scene, talk, duck(k, d) { if (ac && !muted) duck(k, d); }, hush() { talkId++; }, soon(k) { if (ac) load('m_' + k); else fetchRaw('m_' + k); },
    mute(v) { muted = v; if (ac) slide(out.gain, v ? 0 : LOUD, 0.08); }, vol(k, v) { vol[k] = v; if (ac) slide(bus[k].gain, v, 0.1); },
    get state() { return { on: !!ac && ac.state, song: song && song.k, playing: !!(song && song.n), loops: Object.fromEntries([...loops].map(([k, l]) => [k, l.v])), voices: live.filter(v => v.end > ac.currentTime).length, lag, soft: !!scene.soft }; }, get ctx() { return ac; }, get bus() { return out; }, ALIAS, load,
  };
  if (typeof document !== 'undefined' && document.addEventListener) {
    for (const e of ['pointerup', 'touchend', 'keydown', 'click']) document.addEventListener(e, () => { if (!ac || ac.state !== 'running') start(); }, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); });
    if (typeof fetch === 'function' && location.protocol !== 'file:') CP.audio.early = () => { fetchRaw('s_ui'); setTimeout(() => fetchRaw('m_home'), 1200); }; // เรียกหลังเข้าหน้าแรกแล้ว เสียงจึงไม่แย่งเน็ตกับตัวเกม
  }
}
