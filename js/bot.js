// สมองบอท: เลือกออร์เดอร์ เดินหาเส้นทาง ทำอาหาร และแวะไปชนคนอื่นบ้าง
globalThis.CP = globalThis.CP || {};
{
  const { W } = CP, rows = w => w.map.grid.length; // ครัวยาวได้ไม่เท่ากัน (ครัวใหญ่ 4x4 ยาว 15)
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  // Dijkstra บนตารางเล็ก ๆ เลี่ยงริมน้ำและผู้เล่นคนอื่น
  function field(w, p) {
    const H = rows(w), dist = new Float32Array(W * H).fill(1e9), prev = new Int16Array(W * H).fill(-1), done = new Uint8Array(W * H);
    const [sx, sz] = w.tile(p.x, p.z) === '.' ? [Math.round(p.x), Math.round(p.z)] : w.freeNear(Math.round(p.x), Math.round(p.z));
    dist[sz * W + sx] = 0;
    const extra = {};
    for (const q of w.players) if (q !== p && !q.gone) extra[Math.round(q.z) * W + Math.round(q.x)] = 3;
    for (const [x, z] of CP.holes(w).all) extra[z * W + x] = 12; // เห็นรอยร้าวแล้วเดินอ้อม
    for (;;) {
      let c = -1, b = 1e9;
      for (let i = 0; i < W * H; i++) if (!done[i] && dist[i] < b) { b = dist[i]; c = i; }
      if (c < 0) break; done[c] = 1;
      const x = c % W, z = (c / W) | 0;
      for (const [a, d] of DIRS) {
        if (w.tile(x + a, z + d) !== '.') continue;
        const n = (z + d) * W + x + a;
        const edge = DIRS.some(([e, f]) => w.tile(x + a + e, z + d + f) === '~') ? 0.4 : 0;
        const nd = b + 1 + edge + (extra[n] || 0);
        if (nd < dist[n]) { dist[n] = nd; prev[n] = c; }
      }
    }
    return { dist, prev, H };
  }
  const access = (w, s) => DIRS.map(([a, b]) => [s.x + a, s.z + b]).filter(([x, z]) => w.tile(x, z) === '.');
  function reach(w, f, s) { // ช่องยืนที่ใกล้ที่สุดของสถานี
    let best = null, d = 1e8;
    for (const [x, z] of access(w, s)) { const v = f.dist[z * W + x]; if (v < d) { d = v; best = [x, z]; } }
    return best && { spot: best, d };
  }

  function decide(w, p, f) {
    const b = p.bot, h = p.hold;
    const near = test => {
      let best = null, bd = 1e8;
      for (const s of w.st) { if (!test(s) || busy.has(s)) continue; const r = reach(w, f, s); if (r && r.d < bd) { bd = r.d; best = { s, spot: r.spot, d: r.d }; } }
      return best;
    };
    const mine = s => s.side === -1 || s.side === p.team; // แผงกลางในครัวใหญ่ใครก็ใช้ได้
    // ที่ที่เพื่อนบอทจองไว้ ไม่ไปแย่ง
    const busy = new Set(w.players.filter(q => q !== p && q.team === p.team && q.bot && q.bot.goal && ['board', 'counter', 'pan', 'ricer'].includes(q.bot.goal.s.type)).map(q => q.bot.goal.s));
    const go = (test, verb = 'grab') => { const n = near(test); return n && { ...n, verb }; };
    const trash = () => go(s => s.type === 'trash' && mine(s));

    if (p.carry) { // แบกคนอยู่ พาไปโยนน้ำ
      let best = null, bd = 1e8;
      for (let z = 0; z < f.H; z++) for (let x = 0; x < W; x++) for (const [a, c] of DIRS)
        if (w.tile(x, z) === '.' && w.tile(x + a, z + c) === '~' && f.dist[z * W + x] < bd) { bd = f.dist[z * W + x]; best = { spot: [x, z], s: { x: x + a, z: z + c }, verb: 'toss' }; }
      return best;
    }
    // เตาแบบเดียวกันมีได้หลายใบ เลือกใบที่จานนี้คืบหน้าสุด แล้วค่อยใบที่ว่าง
    const rank = (s, r) => { const q = CP.phase(s); return s.dish === r && q !== 'burnt' ? (q === 'done' ? 0 : 1) : q === 'prep' && s.in.every(i => r.need.includes(i)) ? 2 : q === 'empty' ? 3 : q === 'burnt' ? 4 : 5; };
    const pot = o => w.st.filter(s => s.type === 'cook' && s.method === o.r.m && mine(s)).reduce((a, s) => !a || rank(s, o.r) < rank(a, o.r) ? s : a, null);
    // เตาของออร์เดอร์นี้ว่าง หรือกำลังทำจานเดียวกันอยู่
    const fits = o => { if (h && h.dish) return h.dish === o.r.id; const s = pot(o), ph = CP.phase(s); return ph === 'empty' || ph === 'burnt' || (ph === 'prep' ? s.in.every(i => o.r.need.includes(i)) : s.dish === o.r); };
    if (!b.order || !w.orders.includes(b.order) || !fits(b.order)) {
      const mates = w.players.filter(q => q !== p && q.team === p.team && q.bot && q.bot.order).map(q => q.bot.order);
      const done = o => (h && h.dish) || CP.phase(pot(o)) === 'done';
      const opts = w.orders.filter(o => fits(o) && (o.t > 22 || done(o)));
      const val = o => (done(o) && !mates.includes(o) ? 500 : 0) + o.r.pts * (o.gold ? 1.6 : 1) - o.r.need.length * 14 + pot(o).in.length * 20 - (w.quest && w.quest.due ? o.t * 6 : 0) - (mates.includes(o) ? 400 : mates.some(q => q.r.m === o.r.m) ? 150 : 0) + w.rnd() * 25;
      let top = -1e9; b.order = null; for (const o of opts) { const v = val(o); if (v > top) { top = v; b.order = o; } } // สุ่มใบละครั้ง ไม่สุ่มในตัวเรียง เพราะแต่ละเบราว์เซอร์เรียงด้วยจำนวนครั้งไม่เท่ากัน
    }
    const s0 = b.order && pot(b.order), ph = s0 && CP.phase(s0), miss = b.order && !s0.dish ? b.order.r.need.filter(i => !s0.in.includes(i)) : [];

    p.want = b.order ? CP.wareOf(b.order.r.id) : ''; // ภาชนะที่จะหยิบ
    p.wantSea = (b.order && b.order.r.sea) || ''; // เครื่องปรุงที่จะหยิบ
    if (h && h.kind === 'sea') return s0 && s0.dish === b.order.r && CP.lacks(s0) ? (h.sea === p.wantSea ? go(s => s === s0) : go(s => s.type === 'seas' && mine(s))) : trash();
    if (h && h.kind === 'plate') {
      if (h.dish) return b.order ? go(s => s.type === 'deliver' && mine(s)) : trash();
      if (ph === 'done' && h.ware === p.want) return go(s => s === s0);
      return go(s => s.type === 'plates' && mine(s));
    }
    if (h) {
      if (h.burnt || !miss.includes(h.ing)) return trash();
      if (CP.canChop(h)) return go(s => s.type === 'board' && mine(s) && !s.item) || go(s => s.type === 'board' && mine(s), 'wait');
      if (CP.canFry(h) && CP.prepOf(h.ing, s0.method)) { const k = CP.selfAt(h.ing); return go(s => s.type === k && mine(s) && !s.item) || go(s => s.type === k && mine(s), 'wait'); }
      return go(s => s === s0 && CP.canAdd(s, h)) || trash();
    }
    // มือว่าง: เก็บของไหม้/ของค้างก่อน
    const ours = s => w.players.some(q => q !== p && q.team === p.team && q.bot && q.bot.order && q.bot.order.r.m === s.method && s.in.every(i => q.bot.order.r.need.includes(i))); // เพื่อนกำลังทำอยู่ อย่าเก็บทิ้ง
    const junk = go(s => mine(s) && ((s.type === 'cook' && (CP.phase(s) === 'burnt' || (CP.phase(s) === 'prep' && s.idle > 18 && s !== s0 && !ours(s)))) ||
      (['board', 'pan', 'ricer'].includes(s.type) && s.item && s.item.kind === 'ing' && (s.item.burnt || (s.item.chopped && b.order && !CP.prepOf(s.item.ing, b.order.r.m)) || (s.idle > 16 && (s.item.owner === p.i ? !miss.includes(s.item.ing) : true))))));
    if (junk) return junk;
    if (!b.order) return null;
    if (ph === 'done') return go(s => s.type === 'plates' && mine(s));
    if (s0.dish && CP.lacks(s0) && !w.players.some(q => q !== p && q.team === p.team && q.hold && q.hold.sea === p.wantSea)) return go(s => s.type === 'seas' && mine(s)); // หยิบเครื่องปรุงระหว่างรอสุก
    if (ph === 'cook') return go(s => s === s0, 'stir');
    let best = null, bs = 1e8;
    const consider = (g, cost) => { if (g && cost + g.d * 0.12 < bs) { bs = cost + g.d * 0.12; best = g; } };
    for (const i of miss) {
      const s = w.st.find(s => s.item && s.item.kind === 'ing' && s.item.ing === i && s.item.owner === p.i && mine(s) && !s.item.burnt);
      if (!s) consider(go(t => t.type === 'crate' && t.ing === i && (t.side === -1 || mine(t))), 3);
      else if (s.type === 'board' && CP.canChop(s.item)) consider(go(t => t === s, 'chop'), 1);
      else if (CP.SELF[s.type] && CP.canFry(s.item)) consider(go(t => t === s, 'wait'), 8); // ไข่หรือข้าวยังไม่สุก ไปทำอย่างอื่นก่อน
      else consider(go(t => t === s), 1);
    }
    return best;
  }

  // ขั้นต่อไปที่คนเล่นควรทำ { s: สถานี, spot, verb } ใช้ชี้ทางเท่านั้น ห้ามเปลี่ยนอะไรในเกม แม้แต่ลำดับเลขสุ่ม (เซิร์ฟเวอร์เล่นซ้ำโดยไม่มีตัวสอน)
  CP.nextStep = (w, p, brain) => { const { seed } = w, { bot, want, wantSea } = p; p.bot = brain; try { return decide(w, p, field(w, p)); } finally { p.bot = bot; p.want = want; p.wantSea = wantSea; w.seed = seed; } };

  CP.botInput = function (w, p, dt) {
    const b = p.bot, inp = { x: 0, z: 0, grab: false, act: false, held: false }, L = w.level;
    b.cd = (b.cd || 0) - dt; b.fcd = (b.fcd === undefined ? 5 : b.fcd) - dt; b.rt = (b.rt || 0) - dt;
    if (p.gone || p.stun > 0 || p.heldBy) { b.goal = null; b.fight = null; return inp; }
    if (w.prankOk && p.juice >= 1) { if (b.gt === undefined) b.gt = (2 + w.rnd() * 8) / (0.5 + L.fight); if ((b.gt -= dt) <= 0) { b.gt = undefined; inp.prank = !!w.prankOn(p) && !CP.sweep(w); } }
    const move = (x, z) => { const dx = x - p.x, dz = z - p.z, d = CP.M.hypot(dx, dz) || 1, m = Math.min(1, d * 3); inp.x = dx / d * m; inp.z = dz / d * m; return d; };

    const follow = c => {
      let from = b.f.prev[c], guard = 200;
      while (from >= 0 && b.f.prev[from] >= 0 && guard--) { c = from; from = b.f.prev[c]; }
      move(c % W, (c / W) | 0); const m = CP.M.hypot(inp.x, inp.z) || 1; inp.x /= m; inp.z /= m;
    };
    const unstick = () => { // วัดจากระยะที่ขยับได้จริง ถ้าติดให้เบี่ยงออกข้าง
      b.sx = b.sx ?? p.x; b.sz = b.sz ?? p.z; b.st = (b.st || 0) + dt;
      if (b.st > 0.8) { if (CP.M.hypot(p.x - b.sx, p.z - b.sz) < 0.5 && !(b.side > 0)) { b.side = 0.35 + w.rnd() * 0.5; b.sd = w.rnd() * 6.28; } b.st = 0; b.sx = p.x; b.sz = p.z; }
      if (b.side > 0) { b.side -= dt; inp.x = CP.M.cos(b.sd); inp.z = CP.M.sin(b.sd); inp.act = false; }
      return inp;
    };
    // คลื่น ลม หรือเรือเอียง: รีบไปเกาะเคาน์เตอร์ที่ใกล้ที่สุด แล้วค่อยทำต่อเมื่อคลื่นผ่าน
    const tl = CP.sweep(w);
    if (!tl) b.alert = undefined;
    else if (!p.carry) {
      if (b.alert === undefined) b.alert = w.rnd() < 0.5 + L.fight * 0.75 ? 1.3 + w.rnd() : 0.15; // ระดับง่ายเผลอบ่อยกว่า
      if (tl.k > 0 || tl.left < b.alert) {
        b.fight = null; const held = w.braced(p), g = b.goal;
        if (!held) {
          if (b.rt <= 0 || !b.f) { b.rt = 0.22; b.f = field(w, p); }
          const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => w.station(p.x + a, p.z + b)).find(s => s && CP.M.hypot(s.x - p.x, s.z - p.z) < 1.15);
          if (near) { const m = CP.M.hypot(near.x - p.x, near.z - p.z); inp.x = (near.x - p.x) / m; inp.z = (near.z - p.z) / m; return inp; }
          let c = -1, d = 1e8; for (const s of w.st) for (const [x, z] of access(w, s)) { const v = b.f.dist[z * W + x]; if (v < d) { d = v; c = z * W + x; } }
          if (c >= 0) { if (d < 1.5) move(c % W, (c / W) | 0); else follow(c); } return inp;
        }
        if (!g || !g.spot || CP.M.hypot(g.spot[0] - p.x, g.spot[1] - p.z) > 0.3) { b.rt = Math.min(b.rt, 0); return inp; }
      }
    }
    // จังหวะหาเรื่อง
    if (!p.hold && !p.carry) {
      const ko = w.koNear(p);
      if (ko && b.cd <= 0) { b.cd = 0.5; if (w.rnd() < L.fight + 0.3) { inp.grab = true; b.goal = null; return inp; } }
      if (b.fcd <= 0) { // ออกล่าคู่แข่งที่ใกล้ที่สุดเป็นพัก ๆ
        b.fcd = (9 + w.rnd() * 9) / (0.5 + L.fight);
        const q = w.players.filter(q => q.team !== p.team && !q.gone && !q.heldBy && q.inv <= 0).sort((a, c) => CP.M.hypot(a.x - p.x, a.z - p.z) - CP.M.hypot(c.x - p.x, c.z - p.z))[0];
        if (q && w.rnd() < L.fight + 0.35 && CP.M.hypot(q.x - p.x, q.z - p.z) < 9) { b.fight = q; b.ft = 5; }
      }
      if (b.fight) {
        const q = b.fight, dx = q.x - p.x, dz = q.z - p.z, d = CP.M.hypot(dx, dz) || 1;
        if ((b.ft -= dt) <= 0 || q.gone || q.heldBy || q.inv > 0) { b.fight = null; b.rt = 0; }
        else {
          if (b.rt <= 0) { b.rt = 0.22; b.f = field(w, p); }
          const c = Math.round(q.z) * W + Math.round(q.x);
          if (d > 1.8 && b.f && b.f.dist[c] < 1e8) follow(c); else move(q.x, q.z);
          if (d < 1.8 && !q.ko && (p.fx * dx + p.fz * dz) / d > 0.92 && p.dashCd <= 0) { b.ac = (b.ac || 0) + dt; if (b.ac > L.think * 0.6) { inp.act = true; b.ac = 0; } }
          return unstick();
        }
      }
    }
    if (b.rt <= 0) { b.rt = 0.22; b.f = field(w, p); b.goal = decide(w, p, b.f); }
    const g = b.goal;
    if (!g) { b.wt = (b.wt || 0) + dt; move(p.home[0] + CP.M.sin(b.wt), p.home[1] + CP.M.cos(b.wt * 0.7)); return inp; }

    const [gx, gz] = g.spot, near = CP.M.hypot(gx - p.x, gz - p.z);
    if (near > 0.3) {
      if (near < 0.8) move(gx, gz); else follow(gz * W + gx);
      b.arr = 0; return unstick();
    }
    b.st = 0; b.sx = p.x; b.sz = p.z; b.side = 0;
    // ถึงแล้ว หันหน้าเข้าสถานีแล้วลงมือ
    const dx = g.s.x - p.x, dz = g.s.z - p.z, d = CP.M.hypot(dx, dz) || 1;
    const facing = (p.fx * dx + p.fz * dz) / d > 0.93;
    if (!facing) { inp.x = dx / d * 0.3; inp.z = dz / d * 0.3; }
    b.arr = (b.arr || 0) + dt;
    if (!facing || b.cd > 0 || b.arr < L.think) return inp;
    if (g.verb === 'grab') { inp.grab = w.target(p) === g.s; if (!inp.grab) { inp.x = dx / d * 0.4; inp.z = dz / d * 0.4; } else { b.cd = 0.15; b.rt = 0; b.arr = 0; b.goal = null; } }
    else if (g.verb === 'toss') { inp.act = true; b.cd = 0.4; b.rt = 0; }
    else if (g.verb === 'chop') { inp.held = true; inp.act = !!(g.s.item && CP.canChop(g.s.item)) && b.chopOn !== g.s.item; b.chopOn = g.s.item; if (!g.s.item || g.s.item.chopped) { b.rt = 0; b.arr = 0; inp.act = inp.held = false; } }
    else if (g.verb === 'stir') { inp.held = true; if (CP.phase(g.s) !== 'cook') { b.rt = 0; b.arr = 0; inp.held = false; } }
    else if (g.verb === 'wait' && b.arr > 9 && p.hold) { inp.grab = false; b.arr = 0; p.bot.order = null; }
    return inp;
  };
}
