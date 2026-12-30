// แกล้งกันเบา ๆ ในโหมดแบทเทิล: กติกาทั้งหมด (ภาพอยู่ที่ js/prankfx.js)
// ข้อตกลง: ของในมือไม่หล่น คะแนนไม่หาย ไม่ทำใครตกน้ำ เห็นของลอยมาก่อนเสมอ พุ่งหลบได้ และโดนแล้วมีเวลาพัก
globalThis.CP = globalThis.CP || {};
{
  const KINDS = CP.PRANKS = [
    { id: 'peel', name: 'เปลือกกล้วย', hit: 'ลื่น!', time: 0.9, stuck: true },
    { id: 'flour', name: 'แป้งฟุ้ง', hit: 'ฟุ้ง!', time: 3.6, slow: 0.85 },
    { id: 'duck', name: 'เป็ดเกาะหัว', hit: 'ก้าบ!', time: 7 },
    { id: 'dance', name: 'เพลงพาเต้น', hit: 'เต้นสิ!', time: 1.6, stuck: true },
  ];
  const R = CP.PRANK = { charge: 24, calm: 9, fly: 1.1, peel: 14, start: 6 }; // วินาที: เกจเต็ม, พักหลังโดน, ของลอย, เปลือกอยู่บนพื้น, ต้นเกมห้ามแกล้ง
  const far = (a, b) => CP.M.hypot(a.x - b.x, a.z - b.z);
  Object.assign(CP.World.prototype, {
    prankInit() { this.tossed = []; this.peels = []; for (const p of this.players) Object.assign(p, { juice: 0.3, trick: -1, gag: null, calm: R.start }); },
    // คู่แข่งที่แกล้งได้ตอนนี้ ใกล้สุดก่อน คนที่เพิ่งโดนหรือกำลังจะโดนอยู่แล้วไม่นับ
    prankOn(p) { return this.players.filter(q => q.team !== p.team && !q.gone && !q.heldBy && q.stun <= 0 && q.calm <= 0 && !q.gag && !this.tossed.some(t => t.to === q)).sort((a, b) => far(a, p) - far(b, p) || a.i - b.i)[0] || null; },
    prank(p) {
      const q = p.juice >= 1 && !CP.sweep(this) ? this.prankOn(p) : null; if (!q) { this.emit('deny', { p }); return false; } // ตอนคลื่นหรือลมมา ทุกคนต้องหาที่เกาะก่อน
      const t = { k: p.trick, by: p, to: q, t: R.fly, x: q.x, z: q.z };
      if (KINDS[t.k].id === 'peel') { // วางดักหน้าทางเดิน ไม่ใช่ใต้เท้า
        let best = 1e9; for (let z = Math.round(q.z) - 2; z <= Math.round(q.z) + 2; z++) for (let x = Math.round(q.x) - 2; x <= Math.round(q.x) + 2; x++) {
          const d = CP.M.hypot(x - q.x, z - q.z); if (this.tile(x, z) !== '.' || d < 0.9 || d > 2.3) continue;
          const v = CP.M.hypot(x - q.x - q.fx * 1.5, z - q.z - q.fz * 1.5); if (v < best) { best = v; t.x = x; t.z = z; }
        }
      }
      p.juice = 0; p.trick = -1; this.tossed.push(t); this.emit('prank', { p, k: t.k }); return true;
    },
    gagged(q, k, by) {
      q.gag = { k, t: KINDS[k].time, beat: 0 }; q.calm = KINDS[k].time + R.calm; q.juice = Math.min(1, q.juice + 0.35); if (KINDS[k].stuck) q.dashT = 0; // โดนแกล้งแล้วเกจขึ้น เอาคืนได้ไว
      by.stat.prank++; this.emit('gag', { x: q.x, z: q.z, p: q, k, by });
    },
    prankTick(dt) {
      const wave = !!CP.sweep(this);
      for (const p of this.players) {
        p.calm = Math.max(0, p.calm - dt); const g = p.gag;
        if (g) {
          g.t -= dt; if (g.t <= 0 || p.gone || (wave && KINDS[g.k].stuck)) p.gag = null;
          else if (KINDS[g.k].id === 'flour' && Math.floor((KINDS[g.k].time - g.t) / 1.1) > g.beat) { g.beat++; this.emit('sneeze', { x: p.x, z: p.z, p }); }
        }
        if (p.trick < 0) { p.juice = Math.min(1, p.juice + dt / R.charge * (this.score[p.team] < this.score[1 - p.team] ? 1.35 : 1)); if (p.juice >= 1) { p.trick = Math.floor(this.rnd() * KINDS.length); this.emit('ready', { p }); } }
      }
      for (const t of [...this.tossed]) {
        const q = t.to, peel = KINDS[t.k].id === 'peel'; if (!peel) { t.x = q.x; t.z = q.z; }
        if ((t.t -= dt) > 0) continue; this.tossed.splice(this.tossed.indexOf(t), 1);
        if (peel) { if (this.tile(t.x, t.z) === '.') this.peels.push({ x: t.x, z: t.z, t: R.peel, by: t.by }); continue; }
        if (q.dashT > 0 || q.gone || q.heldBy || q.stun > 0 || wave) { this.emit('dodge', { x: q.x, z: q.z, p: q, by: t.by }); continue; }
        this.gagged(q, t.k, t.by);
      }
      for (const b of [...this.peels]) {
        const q = this.players.find(q => q.team !== b.by.team && !q.gone && !q.heldBy && q.stun <= 0 && q.calm <= 0 && q.dashT <= 0 && q.y <= 0.02 && far(q, b) < 0.45);
        if ((b.t -= dt) > 0 && !q && this.tile(b.x, b.z) === '.') continue;
        this.peels.splice(this.peels.indexOf(b), 1); if (q && b.t > 0) this.gagged(q, 0, b.by);
      }
    },
  });
}
