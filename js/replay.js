// บันทึกปุ่มที่กดระหว่างเล่น แล้วเดินเกมซ้ำจากบันทึกนั้น  เบราว์เซอร์ใช้บันทึก เซิร์ฟเวอร์ใช้เดินซ้ำเพื่อคิดคะแนนเอง
globalThis.CP = globalThis.CP || {};
{
  const DT = 1 / 120, KEYS = ['held', 'grab', 'act', 'dash', 'prank'];
  // ปัดคันโยกเป็นจำนวนเต็มร้อยส่วนก่อนส่งเข้าเกม บันทึกกับของจริงจะได้เท่ากันพอดี
  CP.tidy = o => { const q = v => Math.max(-100, Math.min(100, Math.round((v || 0) * 100))) / 100, r = { x: q(o.x), z: q(o.z) }; for (const k of KEYS) r[k] = !!o[k]; return r; };
  // บันทึกของคนหนึ่งคน = [กี่ก้าว, x, z, ปุ่ม, กี่ก้าว, x, z, ปุ่ม, …] ค่าซ้ำติดกันรวมเป็นช่องเดียว
  CP.logPut = (log, o) => {
    const x = Math.round(o.x * 100), z = Math.round(o.z * 100), f = KEYS.reduce((n, k, i) => n | (o[k] ? 1 << i : 0), 0), n = log.length;
    if (n && log[n - 3] === x && log[n - 2] === z && log[n - 1] === f) log[n - 4]++; else log.push(1, x + 0, z + 0, f);
  };
  // เปลี่ยนมือที่นั่งกลางเกม: คนหลุดให้บอทเล่นแทน กลับมาก็คืนให้  เครื่องหัวห้องกับเซิร์ฟเวอร์ต้องทำเหมือนกันทุกอย่าง
  CP.handOver = (w, i, bot) => { const p = w.players[i]; p.ctrl = bot ? 'bot' : 'net'; p.bot = bot ? {} : null; p.chopping = false; };
  const reader = log => { let i = 0, left = log[0] || 0; return () => { while (left <= 0) { i += 4; if (i >= log.length) return null; left = log[i]; } left--; const f = log[i + 3], r = { x: log[i + 1] / 100, z: log[i + 2] / 100 }; KEYS.forEach((k, j) => { r[k] = !!(f & 1 << j); }); return r; }; };
  const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  // spec = ค่าที่ใช้สร้าง World, logs = บันทึกตามที่นั่ง (บอท = null), swaps = [[ก้าวที่, ที่นั่ง, 1 = บอทรับช่วง 0 = คนกลับมา], …]  คืน { w } หรือ { bad: เหตุผล }
  CP.replay = (spec, logs, swaps = []) => {
    const max = Math.ceil(spec.duration / DT) + 2; let press = 0;
    if (!Array.isArray(logs) || logs.length !== spec.players.length) return { bad: 'shape' };
    if (!Array.isArray(swaps) || swaps.length > 60 || !swaps.every((s, k) => Array.isArray(s) && int(s[0], k ? swaps[k - 1][0] : 0, max) && int(s[1], 0, logs.length - 1) && spec.players[s[1]].ctrl === 'net' && int(s[2], 0, 1))) return { bad: 'shape' };
    for (let i = 0; i < logs.length; i++) {
      const l = logs[i]; if (spec.players[i].ctrl === 'bot') { if (l) return { bad: 'shape' }; continue; }
      if (!Array.isArray(l) || (!l.length && !swaps.some(s => s[1] === i)) || l.length % 4 || l.length > max * 4) return { bad: 'shape' };
      let n = 0, was = 0, hits = 0; for (let k = 0; k < l.length; k += 4) { if (!int(l[k], 1, max) || !int(l[k + 1], -100, 100) || !int(l[k + 2], -100, 100) || !int(l[k + 3], 0, 31)) return { bad: 'shape' }; n += l[k]; const f = l[k + 3] & 30; if (f & ~was) hits++; was = f; }
      if (n > max) return { bad: 'long' }; press = Math.max(press, hits / Math.max(5, n * DT));
    }
    if (press > 14) return { bad: 'macro' }; // คนกดรัวเกิน 14 ครั้งต่อวินาทีตลอดเกมไม่ได้
    const w = new CP.World(spec), read = logs.map(l => l && reader(l)); let at = 0;
    for (let n = 0; n < max && !w.over; n++) { for (; at < swaps.length && swaps[at][0] === n; at++) CP.handOver(w, swaps[at][1], swaps[at][2] === 1); const inp = w.players.map((p, i) => p.bot ? CP.botInput(w, p, DT) : read[i]()); if (inp.some(o => !o)) return { bad: 'short' }; w.step(DT, inp); w.events.length = 0; }
    return w.over ? { w } : { bad: 'short' };
  };
}
