// กติกาและฟิสิกส์ของเกม ไม่ยุ่งกับการวาดภาพ จึงรันทดสอบใน Node ได้
globalThis.CP = globalThis.CP || {};
if (!CP.M) require("./fmath.js"); // หน้าเว็บโหลดมาก่อนแล้ว บรรทัดนี้ใช้ตอนรันใน Node
{
  const W = 17, H = 11, R = 0.36, GRAV = 20, TOP = 0.8;
  const BURN = 15, WAIT = 3, CHOP = 1.7, RUSH = 30, HASTE = 1.3;
  const INGS = CP.INGS, METHODS = CP.METHODS, KEYS = Object.keys(METHODS);

  const ready = (i, m) => i.kind === 'ing' && !i.burnt && !!CP.prepOf(i.ing, m) === !!i.chopped; // เตรียมถูกแบบสำหรับเตาวิธี m แล้ว
  const canFry = i => i.kind === 'ing' && !!CP.selfAt(i.ing) && !i.chopped && !i.burnt;
  const canChop = i => i.kind === 'ing' && INGS[i.ing].chop && !i.chopped && !i.burnt;
  const match = (s, on) => s.menu.find(r => r.need.length === on.length && on.every(i => r.need.includes(i))) || null;
  // สถานะของสถานีทำอาหาร: empty → prep (ของยังไม่ครบ) → cook → season (สุกแล้วรอเครื่องปรุง) → done → burnt
  const phase = s => !s.in.length ? 'empty' : !s.dish ? 'prep' : s.cookP < 1 ? 'cook' : s.burnP >= 1 ? 'burnt' : s.dish.sea && !s.sea ? 'season' : 'done';
  const lacks = s => !!s.dish && !!s.dish.sea && !s.sea && phase(s) !== 'burnt'; // เตานี้ยังรอเครื่องปรุง ใส่ได้ตั้งแต่เริ่มทำ
  const suits = (s, i) => s.type === 'cook' && i.kind === 'ing' && !s.dish && !s.in.includes(i.ing) &&
    s.menu.some(r => r.need.includes(i.ing) && s.in.every(k => r.need.includes(k))), canAdd = (s, i) => suits(s, i) && ready(i, s.method);

  // จังหวะอุปสรรคของด่าน คิดจากเวลาในเกมล้วน ๆ ทุกเครื่องในห้องออนไลน์จึงตรงกันเอง
  // null = สงบ, warn 0-1 = กำลังเตือน, k 0-1 = แรงแค่ไหน, u = เกิดมาแล้วกี่วินาที, fx fz = แรงที่พัดคนและของ, n = รอบที่
  const hazard = w => {
    const W = w.map.wave || w.map.hazard; if (!W || (w.quest && w.quest.calm)) return null; const at = w.t + (w.quest && w.quest.lead || 0), n = Math.floor(at / W.every), c = at % W.every - (W.every - W.warn - W.hold), dir = CP.M.sin(n * 2.4 + 1) > 0 ? 1 : -1, type = W.type || 'tilt'; if (c < 0) return null;
    if (c < W.warn) return { type, n, dir, warn: c / W.warn, k: 0, left: W.warn - c, u: 0, fx: 0, fz: 0, front: 20 };
    const u = c - W.warn, q = Math.max(0, Math.min(1, u / 0.7, (W.hold - u) / 0.7)), a = u / W.hold, h = { type, n, dir, warn: 1, k: q * q * (3 - 2 * q), left: 0, u, fx: 0, fz: 0, front: 20 };
    if (type === 'tilt' || type === 'wind') h.fx = dir * h.k * W.push;
    if (type === 'swash') { h.k = CP.M.sin(Math.PI * a); h.front = 11.6 - 8 * h.k; h.fz = -CP.M.sin(2 * Math.PI * a) * W.push * (a < 0.5 ? 1 : 0.8); } // ซัดขึ้นแล้วลากกลับลงทะเล
    return h;
  };
  const tilt = w => w.map.wave ? hazard(w) : null;
  const sweep = w => { const h = hazard(w); return h && ['tilt', 'wind', 'swash'].includes(h.type) ? h : null; }; // อุปสรรคที่ต้องเกาะเคาน์เตอร์
  // ช่องน้ำแข็งที่จะแตกรอบนี้: all = มีรอยร้าว, open = เป็นหลุมแล้ว
  const NOHIT = { all: [], open: false }, blast = w => { // จุดพลุของรอบนี้ (ฝั่งละจุดเท่ากัน จุดสมมาตรกัน)
    const HZ = w.map.hazard; if (!HZ || HZ.type !== 'fireworks') return NOHIT; if (w.hc && w.hc.t === w.t) return w.hc; const h = hazard(w);
    return w.hc = h ? { t: w.t, all: HZ.sets[h.n % HZ.sets.length].filter(([x, z]) => w.map.grid[z][x] === '.'), open: h.k > 0.6, n: h.n } : { ...NOHIT, t: w.t };
  };
  const NONE = { all: [], open: false }, holes = w => {
    const H = w.map.hazard; if (!H || H.type !== 'holes') return NONE; if (w.hc && w.hc.t === w.t) return w.hc; const h = hazard(w); return w.hc = h ? { t: w.t, all: H.sets[h.n % H.sets.length].filter(([x, z]) => w.map.grid[z][x] === '.'), open: h.k > 0.5 } : { ...NONE, t: w.t };
  };

  class World {
    constructor({ map = 0, players, duration = 180, level = 1, seed = 1, quest = null, prank = false }) { // quest = ภารกิจเนื้อเรื่อง { dishes: [สูตร], queue: ออร์เดอร์มาทีละใบ, clean: ห้ามไหม้ }
      this.quest = quest; this.won = false; this.sent = 0; this.fail = '';
      this.map = typeof map === 'number' ? CP.MAPS[map] : map; this.wares = CP.waresIn(this.map.menu); this.seas = CP.seasIn(this.map.menu); this.level = CP.LEVELS[level];
      this.seed = seed >>> 0; this.t = 0; this.left = duration; this.over = false;
      this.score = [0, 0]; this.events = []; this.loose = []; this.orders = [];
      this.nextId = 1; this.orderT = 7; this.lastRecipe = ''; this.rush = false; this.prey = [];
      this.st = []; this.at = {};
      this.map.grid.forEach((row, z) => [...row].forEach((c, x) => {
        if (c === '.' || c === '~') return;
        const type = CP.CRATES[c] ? 'crate' : CP.COOKERS.includes(c) ? 'cook' : { '#': 'counter', C: 'board', P: 'plates', D: 'deliver', T: 'trash', E: 'pan', R: 'ricer', K: 'seas' }[c];
        const s = { x, z, type, ing: CP.CRATES[c], side: x < 8 ? 0 : x > 8 ? 1 : -1, item: null, idle: 0, method: KEYS[CP.COOKERS.indexOf(c)], in: [], dish: null, sea: false, cookP: 0, burnP: 0 };
        s.menu = this.map.menu.filter(r => r.m === s.method); if (type === 'plates') s.wares = this.wares; if (type === 'seas') s.seas = this.seas;
        this.st.push(s); this.at[x + ',' + z] = s;
      }));
      // จุดเกิด: ฉากเล็กมีฝั่งละสองจุด ฉากใหญ่ (map.spawns) ฝั่งละสี่จุด
      const spawns = this.map.spawns || [[3, 4], [3, 7], [13, 4], [13, 7]], side = team => spawns.slice(team * spawns.length / 2, (team + 1) * spawns.length / 2);
      const n = [0, 0], versus = players.some(q => q.team !== players[0].team);
      this.players = players.map((q, i) => {
        const L0 = side(q.team % 2), [sx, sz] = L0[n[q.team]++ % L0.length];
        const [hx, hz] = this.freeNear(sx, sz);
        const a = versus ? CP.even(CP.ANIMALS[q.animal]) : CP.ANIMALS[q.animal];
        return {
          i, animal: q.animal, team: q.team, ctrl: q.ctrl, a, home: [hx, hz],
          x: hx, z: hz, y: 0, vx: 0, vz: 0, vy: 0, fx: q.team ? -1 : 1, fz: 0,
          hold: null, carry: null, heldBy: null, stun: 0, ko: false, dizzy: 0, inv: 0,
          dashT: 0, dashCd: 0, gone: 0, chopping: false, stirring: false, walk: 0,
          bot: q.ctrl === 'bot' ? {} : null,
          stat: { served: 0, pts: 0, chop: 0, cook: 0, bonk: 0, ko: 0, splash: 0, fell: 0, prank: 0, gold: 0 },
        };
      });
      this.prankOk = prank && !quest; if (this.prankOk) this.prankInit(); // แกล้งกันได้เฉพาะแบทเทิล (js/prank.js)
      if (quest) quest.dishes.slice(0, quest.queue ? 1 : quest.open || 9).forEach((r, i) => this.ask(r, quest.due && quest.due[i])); else { this.spawnOrder(); this.spawnOrder(); }
    }
    ask(r, part) { const t = part ? this.left * part : this.left; this.orders.push({ id: this.nextId++, r, t, max: t, gold: false }); } // part = สัดส่วนเวลาของใบนี้ (ลูกค้าใจร้อน)
    rnd() { // mulberry32
      let t = (this.seed = (this.seed + 0x6D2B79F5) >>> 0);
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    emit(type, o = {}) { this.events.push({ type, ...o }); }
    tile(x, z) { x = Math.round(x); z = Math.round(z); return x < 0 || z < 0 || x >= W || z >= this.map.grid.length ? '~' : this.cracked(x, z) ? '~' : this.map.grid[z][x]; }
    cracked(x, z) { const h = holes(this); return h.open && h.all.some(q => q[0] === x && q[1] === z); }
    water(x, z) { return this.tile(x, z) === '~'; }
    deep(x, z) { x = Math.round(x); z = Math.round(z); return x < 0 || z < 0 || x >= W || z >= this.map.grid.length || this.map.grid[z][x] === '~'; } // น้ำถาวร ไม่นับหลุมน้ำแข็ง
    // ด่านช่วงหัดเล่นมีรั้วรอบขอบน้ำ (map.rail): คนกับของข้ามไม่ได้ไม่ว่าโดนอะไรพัด
    fence(o, x, z, m = 0) {
      if (this.deep(o.x + Math.sign(o.x - x) * m, z)) { o.x = x; o.vx = m ? 0 : -o.vx * 0.3; } if (this.deep(o.x, o.z + Math.sign(o.z - z) * m)) { o.z = z; o.vz = m ? 0 : -o.vz * 0.3; }
    }
    station(x, z) { return this.at[Math.round(x) + ',' + Math.round(z)]; }
    freeNear(x, z) {
      for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0]]) if (this.tile(x + a, z + b) === '.') return [x + a, z + b];
      return [x, z];
    }

    /* ---------- ออร์เดอร์ ---------- */
    spawnOrder() {
      const pool = this.map.menu.filter(r => r.id !== this.lastRecipe && this.orders.filter(o => o.r === r).length < 2 && !(this.t < 15 && r.pts > 60));
      if (!pool.length) { const M = this.map.menu, rest = M.length > 1 ? M.filter(r => r.id !== this.lastRecipe) : M, low = Math.min(...rest.map(r => r.pts)); pool.push(...rest.filter(r => r.pts === low)); }
      const r = pool[Math.floor(this.rnd() * pool.length)];
      this.lastRecipe = r.id;
      const life = 85 + 12 * Math.max(0, r.need.filter(i => CP.prepOf(i, r.m)).length - 1) + (r.sea ? 8 : 0); // เตรียมหลายอย่างหรือต้องปรุง ลูกค้ารอนานขึ้น
      const o = { id: this.nextId++, r, t: life, max: life, gold: this.t > 25 && this.rnd() < 0.18 };
      this.orders.push(o); this.emit('order', { o });
    }
    wanted(dish, gold) { return this.orders.find(o => o.r.id === dish && (o.gold || !gold)); }
    deliver(p, plate, s) {
      const o = this.wanted(plate.dish, true) || this.wanted(plate.dish);
      if (!o) return false;
      const pts = (o.r.pts + Math.round(20 * o.t / o.max)) * (o.gold ? 2 : 1) * (this.rush ? 2 : 1);
      this.score[p.team] += pts; p.stat.served++; p.stat.pts += pts; if (o.gold) p.stat.gold++;
      this.orders.splice(this.orders.indexOf(o), 1);
      this.emit('served', { x: s.x, z: s.z, team: p.team, pts, o, p });
      if (this.quest) { const q = this.quest; if (++this.sent >= q.dishes.length) { this.won = this.over = true; this.emit('over'); } else if (q.queue) this.ask(q.dishes[this.sent]); else if (q.open && q.dishes[this.sent + q.open - 1]) this.ask(q.dishes[this.sent + q.open - 1]); }
      return true;
    }

    /* ---------- ไอเทม ---------- */
    ing(ing, p) { return { id: this.nextId++, kind: 'ing', ing, chopped: false, burnt: false, chopP: 0, owner: p.i }; }
    plate(p, dish = null, ware = dish ? CP.wareOf(dish) : 'plate') { return { id: this.nextId++, kind: 'plate', dish, ware, owner: p.i }; }
    // ภาชนะที่น่าจะต้องใช้ตอนนี้: จานที่เสร็จแล้ว > จานที่ใกล้เสร็จ > ออร์เดอร์ที่ใกล้หมดเวลา โดยหักใบที่เพื่อนถืออยู่แล้ว
    wareFor(p) {
      if (this.wares.includes(p.want)) return p.want;
      const alone = this.players.every(q => q.team === p.team), held = this.players.filter(q => q !== p && q.team === p.team && q.hold && q.hold.kind === 'plate' && !q.hold.dish).map(q => q.hold.ware);
      const L = this.st.filter(s => s.type === 'cook' && s.dish && phase(s) !== 'burnt' && (alone || s.side === -1 || s.side === p.team)).sort((a, b) => (phase(b) === 'done') - (phase(a) === 'done') || b.cookP - a.cookP).map(s => s.dish.id);
      for (const id of [...L, ...[...this.orders].sort((a, b) => a.t - b.t).map(o => o.r.id)]) { const k = CP.wareOf(id), i = held.indexOf(k); if (i < 0) return k; held.splice(i, 1); }
      return this.wares[0];
    }
    sea(sea, p) { return { id: this.nextId++, kind: 'sea', sea, owner: p.i }; }
    // เครื่องปรุงที่น่าจะต้องใช้ตอนนี้: เตาที่สุกแล้วรออยู่ > เตาที่ใกล้สุก > ออร์เดอร์ที่ใกล้หมดเวลา หักขวดที่เพื่อนถืออยู่แล้ว
    seaFor(p) {
      if (p.ctrl === 'bot' && this.seas.includes(p.wantSea)) return p.wantSea;
      const alone = this.players.every(q => q.team === p.team), held = this.players.filter(q => q !== p && q.team === p.team && q.hold && q.hold.kind === 'sea').map(q => q.hold.sea);
      const L = this.st.filter(s => s.type === 'cook' && lacks(s) && (alone || s.side === -1 || s.side === p.team)).sort((a, b) => b.cookP - a.cookP).map(s => s.dish.sea);
      for (const k of [...L, ...[...this.orders].sort((a, b) => a.t - b.t).map(o => o.r.sea)]) { if (!k) continue; const i = held.indexOf(k); if (i < 0) return k; held.splice(i, 1); }
      return this.seas[0];
    }
    taste(s, item, p) { // ปรุงรส ถ้าสุกรออยู่แล้วก็เสร็จทันที
      const e = { x: s.x, z: s.z }; s.sea = true; s.idle = 0; this.emit('taste', { p, ...e, sea: item.sea }); if (s.cookP >= 1) { s.burnP = 0; this.emit('cooked', { ...e, r: s.dish }); }
    }
    put(s, item) { s.item = item; s.idle = 0; }
    empty(s) { s.in = []; s.dish = null; s.sea = false; s.cookP = s.burnP = s.idle = 0; }
    // ใส่วัตถุดิบลงเตา ครบสูตรเมื่อไรเริ่มทำเอง
    add(s, item, p) {
      s.in.push(item.ing); s.idle = 0; this.emit('add', { p, x: s.x, z: s.z });
      s.dish = match(s, s.in); if (s.dish) this.emit('start', { x: s.x, z: s.z, r: s.dish });
    }
    accepts(s, item) {
      if (s.item) return false;
      return s.type === 'counter' || (s.type === 'board' && item.kind === 'ing') || (canFry(item) && s.type === CP.selfAt(item.ing));
    }
    addLoose(item, x, y, z, vx = 0, vy = 0, vz = 0, by = null) {
      if (this.map.rail && by && this.deep(x, z)) { x = by.x; z = by.z; }
      this.loose.push({ item, x, y, z, vx, vy, vz, by, age: 0, hot: CP.M.hypot(vx, vz) > 4 });
    }
    // หันหน้าเข้าเคาน์เตอร์ (มีกรอบไฮไลต์) = เกาะไว้ ไม่ไถลตอนเรือเอียง
    braced(p) { return p.stun <= 0 && !!this.target(p); }
    // สถานีที่ผู้เล่นกำลังหันหน้าเข้าหา
    target(p) {
      const px = p.x + p.fx * 0.75, pz = p.z + p.fz * 0.75;
      let best = null, bd = 0.72;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const s = this.station(p.x + dx, p.z + dz); if (!s) continue;
        const d = CP.M.hypot(s.x - px, s.z - pz); if (d < bd) { bd = d; best = s; }
      }
      return best;
    }
    koNear(p) {
      return this.players.find(q => q.team !== p.team && q.ko && q.stun > 0 && !q.heldBy && !q.gone && CP.M.hypot(q.x - p.x, q.z - p.z) < 1.05);
    }
    looseNear(p) {
      let best = null, bd = 0.95;
      for (const l of this.loose) {
        const d = CP.M.hypot(l.x - p.x - p.fx * 0.3, l.z - p.z - p.fz * 0.3);
        if (d < bd && l.y < 1 && l.age > 0.15) { bd = d; best = l; }
      }
      return best;
    }

    // คืนชื่อสิ่งที่ปุ่ม "หยิบ" จะทำ; do=true คือทำจริง
    grab(p, doit = true) {
      const s = this.target(p), h = p.hold;
      const take = item => { if (doit) { item.owner = p.i; p.hold = item; this.emit('pick', { p }); } return 'หยิบ'; };
      if (p.carry) { if (doit) this.release(p, 1.5, 1); return 'วางลง'; }
      if (h) {
        const drop = (ev = 'place') => { if (doit) { p.hold = null; this.emit(ev, { p, x: s.x, z: s.z }); } };
        if (!s) {
          if (doit) {
            let x = p.x + p.fx * 0.55, z = p.z + p.fz * 0.55; if (this.water(x, z)) { x = p.x; z = p.z; }
            p.hold = null; this.addLoose(h, x, 0.5, z); this.emit('place', { p, x, z });
          }
          return 'วางพื้น';
        }
        if (s.type === 'trash') {
          if (h.kind === 'plate' && h.dish) { if (doit) { h.dish = null; this.emit('trash', { x: s.x, z: s.z }); } return 'เททิ้ง'; }
          drop('trash'); return 'ทิ้ง';
        }
        if (s.type === 'deliver') {
          if (h.kind !== 'plate' || (s.side !== -1 && s.side !== p.team) || !h.dish) return null; // แผงเสิร์ฟกลาง (side -1) ใครก็เสิร์ฟได้ ฝั่งไหนส่งก่อนได้คะแนนฝั่งนั้น
          if (!doit) return this.wanted(h.dish) ? 'เสิร์ฟ!' : null;
          if (this.deliver(p, h, s)) { p.hold = null; return 'เสิร์ฟ!'; }
          return null;
        }
        if (s.type === 'crate') {
          if (h.kind === 'ing' && h.ing === s.ing && !h.chopped && !h.burnt) { drop(); return 'เก็บคืน'; }
          return null;
        }
        if (s.type === 'plates') {
          if (h.kind === 'plate' && !h.dish) { // กดซ้ำที่ชั้น = เปลี่ยนภาชนะไปเรื่อย ๆ ครบทุกแบบแล้วจึงเก็บคืน
            const L = this.wares, k = L[(L.indexOf(h.ware) + 1) % L.length]; if (k === (h.first || h.ware)) { drop(); return 'เก็บคืน'; }
            if (doit) { h.first = h.first || h.ware; h.ware = k; this.emit('pick', { p }); } return 'เปลี่ยนเป็น' + CP.WARES[k];
          }
          return null;
        }
        if (s.type === 'seas') {
          if (h.kind === 'sea') { // กดซ้ำ = เปลี่ยนขวด ครบทุกอย่างแล้วเก็บคืน
            const L = this.seas, k = L[(L.indexOf(h.sea) + 1) % L.length]; if (k === (h.first || h.sea)) { drop(); return 'เก็บคืน'; }
            if (doit) { h.first = h.first || h.sea; h.sea = k; this.emit('pick', { p }); } return 'เปลี่ยนเป็น' + CP.SEAS[k].name;
          }
          return null;
        }
        if (s.type === 'cook') {
          if (h.kind === 'sea') {
            if (!lacks(s)) return null; const k = s.dish.sea, S = CP.SEAS[k]; if (k !== h.sea) return doit ? null : 'ต้องใช้' + S.name;
            if (doit) { p.hold = null; this.taste(s, h, p); } return S.verb + S.name;
          }
          if (h.kind === 'plate') {
            if (!doit && !h.dish && phase(s) === 'season') return 'ต้องใส่' + CP.SEAS[s.dish.sea].name + 'ก่อน';
            if (h.dish || phase(s) !== 'done') return null;
            const k = CP.wareOf(s.dish.id); if (h.ware !== k) return doit ? null : 'ต้องใช้' + CP.WARES[k];
            if (doit) { h.dish = s.dish.id; this.empty(s); this.emit('plate', { p, x: s.x, z: s.z }); } return 'ตักใส่' + CP.WARES[k];
          }
          if (!canAdd(s, h)) return !doit && !h.burnt && !h.chopped && suits(s, h) ? 'ต้อง' + CP.prepOf(h.ing, s.method) + 'ก่อน' : null;
          if (doit) { p.hold = null; this.add(s, h, p); } return 'ใส่' + METHODS[s.method].tool;
        }
        if (!s.item) {
          if (!this.accepts(s, h)) return null;
          if (doit) { this.put(s, h); if (s.type === 'pan') this.emit('sizzle', { x: s.x, z: s.z }); } drop(); return CP.SELF[s.type] ? CP.SELF[s.type].act : 'วาง';
        }
        return null;
      }
      const v = this.koNear(p);
      if (v) { if (doit) { p.carry = v; v.heldBy = p; v.stun = Math.max(v.stun, 1.8); this.emit('lift', { p }); } return 'อุ้ม!'; }
      if (s) {
        if (s.type === 'crate') return take(doit ? this.ing(s.ing, p) : null);
        if (s.type === 'plates') return take(doit ? this.plate(p, null, this.wareFor(p)) : null);
        if (s.type === 'seas') return take(doit ? this.sea(this.seaFor(p), p) : null);
        if (s.type === 'cook') {
          if (!doit && phase(s) === 'season') return 'ต้องใส่' + CP.SEAS[s.dish.sea].name;
          const ph = phase(s), back = burnt => { const it = this.ing(burnt ? s.in[0] : s.in.pop(), p); it.burnt = burnt; it.chopped = burnt || !!CP.prepOf(it.ing, s.method); if (burnt) this.empty(s); else s.idle = 0; return it; };
          if (ph === 'prep') { take(doit ? back(false) : null); return 'หยิบออก'; }
          if (ph === 'burnt') { take(doit ? back(true) : null); return 'เอาของไหม้ออก'; }
        }
        if (s.item) { const it = s.item; if (doit) s.item = null; return take(it); }
      }
      const l = this.looseNear(p);
      if (l) { if (doit) this.loose.splice(this.loose.indexOf(l), 1); return take(l.item); }
      return null;
    }
    actName(p) {
      const s = this.target(p);
      if (p.carry) return 'เหวี่ยง!';
      if (p.hold) return s && s.type === 'board' && !s.item && canChop(p.hold) ? 'วาง' : 'ขว้าง';
      if (s && s.type === 'board' && s.item && canChop(s.item)) return CP.prepOf(s.item.ing) + ' (กดค้าง)';
      if (s && s.type === 'cook' && phase(s) === 'cook') return METHODS[s.method].verb + ' (กดค้าง)';
      return null;
    }
    act(p) {
      const s = this.target(p);
      if (p.carry) { this.release(p, 8.5, 6.5); this.emit('throw', { p }); return; }
      if (p.hold) {
        if (s && s.type === 'board' && !s.item && canChop(p.hold)) { this.grab(p); return; }
        const it = p.hold; p.hold = null;
        this.addLoose(it, p.x + p.fx * 0.3, 1.1, p.z + p.fz * 0.3, p.fx * 8 + p.vx * 0.2, 3.6, p.fz * 8 + p.vz * 0.2, p);
        this.emit('throw', { p }); return;
      }
      if (s && s.type === 'board' && s.item && canChop(s.item)) return;
      if (s && s.type === 'cook' && phase(s) === 'cook') return;
      this.dash(p);
    }
    dash(p) { if (p.dashCd <= 0) { p.dashT = 0.2; p.dashCd = 0.85; this.emit('dash', { p }); } }
    release(p, speed, up) {
      const v = p.carry; p.carry = null; v.heldBy = null;
      v.x = p.x + p.fx * 0.3; v.z = p.z + p.fz * 0.3; v.y = 1.1; v.vy = up;
      v.vx = p.fx * speed; v.vz = p.fz * speed; v.stun = Math.max(v.stun, 0.9); v.thrownBy = p;
    }
    dropAll(p) {
      if (p.hold) { this.addLoose(p.hold, p.x, 1, p.z, (this.rnd() - 0.5) * 4, 4, (this.rnd() - 0.5) * 4); p.hold = null; }
      if (p.carry) this.release(p, 1, 2);
    }
    hit(q, dx, dz, power, by) {
      if (q.inv > 0 || q.gone || q.heldBy) return false;
      this.dropAll(q);
      q.vx = dx * 7.5 * power; q.vz = dz * 7.5 * power; q.vy = 3; q.y = Math.max(q.y, 0.02);
      q.dizzy += power; q.dashT = 0; q.thrownBy = by;
      if (by) by.stat.bonk++;
      if (q.dizzy >= 1.9) {
        q.ko = true; q.stun = 3.2 / q.a.tough; q.dizzy = 0; if (by) by.stat.ko++;
        this.emit('ko', { x: q.x, z: q.z, p: q });
      } else { q.stun = Math.max(q.stun, 0.75 / q.a.tough); this.emit('bonk', { x: q.x, z: q.z, p: q }); }
      return true;
    }

    /* ---------- เดินเวลา ---------- */
    step(dt, inputs) {
      if (this.over) return;
      this.t += dt; this.left -= dt;
      if (!this.rush && !this.quest && this.left <= RUSH) { this.rush = true; this.emit('rush'); }
      if (this.left <= 0) { this.left = 0; this.over = true; this.emit('over'); return; }
      for (const o of [...this.orders]) if ((o.t -= dt) <= 0) { this.orders.splice(this.orders.indexOf(o), 1); this.emit('expire', { o }); if (this.quest && this.quest.due) { this.over = true; this.fail = 'late'; this.emit('over'); return; } }
      this.orderT -= dt;
      if (!this.quest && (this.orders.length < 2 || (this.orderT <= 0 && this.orders.length < 4))) { this.spawnOrder(); this.orderT = this.rush ? 5 : 9; }
      for (const s of this.st) {
        s.idle += dt; if (CP.SELF[s.type] && s.item && canFry(s.item) && (s.item.chopP += dt / CP.SELF[s.type].time) >= 1) { s.item.chopP = 1; s.item.chopped = true; s.idle = 0; this.emit('chopped', { x: s.x, z: s.z }); }
        if (s.dish) this.heat(s, dt);
      }
      this.hz = hazard(this); if (this.map.hazard && this.map.hazard.type === 'gull') this.stepGull(this.hz); if (this.map.hazard && this.map.hazard.type === 'fireworks') this.stepBlast(this.hz); if (this.prankOk) this.prankTick(dt);
      this.players.forEach((p, i) => this.stepPlayer(p, inputs[i] || {}, dt));
      this.bump(); this.stepLoose(dt);
    }
    // พลุยิง: แตกเป็นจุด ใครยืนในวงแดงโดนดีดกระเด็น มึน และของในมือหลุดหล่น
    stepBlast(h) {
      const B = blast(this); if (!B.all.length) return;
      if (!B.open) return;
      if (this.boomN !== B.n) { this.boomN = B.n; B.all.forEach(([x, z]) => this.emit('boom', { x, z })); }
      for (const p of this.players) {
        if (p.gone || p.heldBy || p.blastN === B.n) continue;
        const t = B.all.find(([x, z]) => CP.M.hypot(p.x - x, p.z - z) < 0.95); if (!t) continue;
        p.blastN = B.n; const dx = p.x - t[0], dz = p.z - t[1], d = CP.M.hypot(dx, dz) || 1;
        this.dropAll(p); p.vx = dx / d * 8.5; p.vz = dz / d * 8.5; p.vy = 4; p.y = Math.max(p.y, 0.02); p.dashT = 0; p.stun = Math.max(p.stun, 0.7 / p.a.tough);
        this.emit('bump', { x: p.x, z: p.z, p });
      }
    }
    // นกนางนวลเล็งของฝั่งละชิ้น: ของที่วางทิ้งไว้นานสุดก่อน ไม่มีก็เล็งของในมือ ยืนเฝ้าหรือวิ่งหนีทันนกจะพลาด
    stepGull(h) {
      if (!h) { this.prey = []; return; }
      if (this.preyN !== h.n) {
        this.preyN = h.n; this.prey = [0, 1].map(k => {
          const at = x => (x < 8 ? 0 : 1) === k, s = this.st.filter(s => s.item && !CP.SELF[s.type] && at(s.x)).sort((a, b) => b.idle - a.idle)[0], l = this.loose.find(l => at(l.x) && l.y < 0.5), p = this.players.find(p => p.team === k && p.hold && !p.gone);
          return s ? { s, x: s.x, z: s.z } : l ? { l, x: l.x, z: l.z } : p ? { p, x: p.x, z: p.z } : null;
        }).filter(Boolean);
      }
      for (const q of this.prey) {
        if (q.done) continue; const o = q.l || q.p; if (o) { q.x = o.x; q.z = o.z; }
        if (q.s ? !q.s.item : q.l ? !this.loose.includes(q.l) : !q.p.hold || q.p.gone) { q.done = 2; continue; }
        if (h.u < 0.5) continue;
        const safe = q.p ? CP.M.hypot(q.p.vx, q.p.vz) > 2 : this.players.some(p => !p.gone && p.stun <= 0 && CP.M.hypot(p.x - q.x, p.z - q.z) < 1.3); q.done = safe ? 2 : 1;
        if (!safe) { if (q.s) q.s.item = null; else if (q.l) this.loose.splice(this.loose.indexOf(q.l), 1); else q.p.hold = null; }
        this.emit(safe ? 'shoo' : 'snatch', { x: q.x, z: q.z });
      }
    }
    heat(s, dt) {
      const ph = phase(s);
      if (ph === 'cook') { s.cookP += dt / METHODS[s.method].time; if (s.cookP >= 1) { s.cookP = 1; s.burnP = 0; this.emit(phase(s) === 'season' ? 'season' : 'cooked', { x: s.x, z: s.z, r: s.dish }); } }
      else if ((ph === 'done' || ph === 'season') && !METHODS[s.method].keep) { s.burnP += dt / (ph === 'done' ? BURN : BURN * WAIT) / (this.quest && this.quest.burn || 1); // รอเครื่องปรุงอยู่ ไหม้ช้ากว่าสามเท่า
        if (s.burnP >= 1) { s.burnP = 1; this.emit('burnt', { x: s.x, z: s.z }); if (this.quest && this.quest.clean && !this.over) { this.over = true; this.fail = 'burnt'; this.emit('over'); } } }
    }
    stepPlayer(p, inp, dt) {
      p.chopping = p.stirring = false;
      p.inv = Math.max(0, p.inv - dt); p.dashCd = Math.max(0, p.dashCd - dt); p.dizzy = Math.max(0, p.dizzy - dt * 0.18 * p.a.tough); p.woozy = Math.max(0, (p.woozy || 0) - dt);
      if (p.gone > 0) {
        p.y -= dt * 3;
        if ((p.gone -= dt) <= 0) { Object.assign(p, { gone: 0, x: this.map.wave ? [6, 7, 10, 9][this.players.length === 2 ? p.i * 2 : p.i] : p.home[0], z: this.map.wave ? 7 : p.home[1], woozy: this.map.wave ? 1.8 : 0, y: 4, vy: 0, vx: 0, vz: 0, stun: 0, ko: false, dizzy: 0, inv: 2 }); this.emit('respawn', { p }); }
        return;
      }
      if (p.stun > 0) {
        p.stun -= dt;
        if (p.stun <= 0) {
          p.stun = 0; if (p.ko) { p.ko = false; p.inv = 1.5; }
          if (p.heldBy) { const q = p.heldBy; q.carry = null; p.heldBy = null; p.vy = 4; p.vx = -q.fx * 3; p.vz = -q.fz * 3; q.stun = 0.5; }
        }
      }
      if (p.heldBy) { const q = p.heldBy; p.x = q.x; p.z = q.z; p.y = 1.15; p.vx = p.vz = p.vy = 0; return; }

      const gag = p.gag && CP.PRANKS[p.gag.k], ok = p.stun <= 0 && p.y <= 0.02 && !(gag && gag.stuck);
      let ix = ok ? inp.x || 0 : 0, iz = ok ? inp.z || 0 : 0;
      const m = CP.M.hypot(ix, iz); if (m > 1) { ix /= m; iz /= m; }
      if (m > 0.15) { const a = CP.M.atan2(p.fx, p.fz), d = CP.M.atan2(ix, iz) - a, b = a + CP.M.atan2(CP.M.sin(d), CP.M.cos(d)) * Math.min(1, dt * 18); p.fx = CP.M.sin(b); p.fz = CP.M.cos(b); }
      if (ok) {
        if (inp.grab && !this.grab(p)) this.emit('deny', { p });
        if (inp.act) this.act(p);
        if (inp.dash && !p.hold && !p.carry && !p.chopping) this.dash(p); // ปุ่มพุ่งชนแยกบนจอ ใช้ได้แม้ยืนหน้าเตา
        if (inp.prank && this.prankOk) this.prank(p);
        const s = this.target(p);
        if (inp.held && !p.hold && !p.carry && p.dashT <= 0 && s && s.type === 'board' && s.item && canChop(s.item)) {
          p.chopping = true; s.idle = 0; ix *= 0.1; iz *= 0.1;
          const it = s.item, b = Math.floor(it.chopP * 7);
          it.chopP += dt * p.a.chop / CHOP;
          if (Math.floor(it.chopP * 7) !== b) this.emit('chop', { x: s.x, z: s.z, ing: it.ing });
          if (it.chopP >= 1) { it.chopped = true; p.stat.chop++; this.emit('chopped', { x: s.x, z: s.z }); }
        }
        if (inp.held && !p.hold && !p.carry && p.dashT <= 0 && s && s.type === 'cook' && phase(s) === 'cook') { // ลงมือเองเสร็จเร็วกว่าปล่อยทิ้ง
          p.stirring = true; ix *= 0.1; iz *= 0.1; const b = Math.floor(this.t * 4); p.stat.cook += dt;
          if (b !== p.beat) { p.beat = b; this.emit('stir', { x: s.x, z: s.z, m: s.method }); } this.heat(s, dt * HASTE * p.a.stove);
        }
      }
      const max = 4.6 * p.a.speed * (p.carry ? 0.7 : 1) * (p.woozy > 0 ? 0.6 : 1) * (gag && gag.slow || 1) * (p.bot ? this.level.speed * (this.hz && this.hz.type === 'dark' && this.hz.k > 0 ? 0.75 : 1) : 1);
      const hz = this.hz, blown = hz && (hz.fx || hz.fz) && p.z > hz.front - 20 * (hz.type !== 'swash') - 0.3 && !this.braced(p), sx = blown ? hz.fx : 0, sz = blown ? hz.fz : 0, slide = sx || sz;
      const grip = hz && hz.type === 'rain' ? this.map.grip + (this.map.hazard.grip - this.map.grip) * hz.k : this.map.grip;
      if (p.dashT > 0) {
        p.dashT -= dt; p.vx = p.fx * 9.5; p.vz = p.fz * 9.5;
        for (const q of this.players) {
          if (q === p || q.gone || q.heldBy) continue;
          const dx = q.x - p.x, dz = q.z - p.z, d = CP.M.hypot(dx, dz) || 1;
          if (d < 0.95 && (dx * p.fx + dz * p.fz) / d > 0.3 && q.y < 0.8) {
            if (q.team === p.team) { q.vx += p.fx * 5; q.vz += p.fz * 5; p.dashT = 0; }
            else if (this.hit(q, p.fx, p.fz, p.a.power, p)) { p.dashT = 0; p.vx *= -0.25; p.vz *= -0.25; }
          }
        }
      } else if (p.y <= 0.02) {
        const k = 1 - CP.M.exp(-(p.stun > 0 ? Math.min(4, grip) : grip) * dt);
        p.vx += (ix * max + sx - p.vx) * k; p.vz += (iz * max + sz - p.vz) * k;
        if (gag && gag.id === 'peel' && !slide) { const v = 4.6 * p.gag.t / gag.time; p.vx = p.fx * v; p.vz = p.fz * v; } // ไถลไปข้างหน้า ช้าลงเรื่อย ๆ ขอบน้ำกันไว้ให้
      }
      // เดินเองจะไม่ตกน้ำ แต่ถ้าโดนชน โดนเหวี่ยง หรือพุ่งเอง ตกได้
      const guard = !slide && p.stun <= 0 && p.dashT <= 0 && p.y <= 0.02 && CP.M.hypot(p.vx, p.vz) < 6 && !this.water(p.x, p.z);
      const ox = p.x, oz = p.z; let nx = p.x + p.vx * dt, nz = p.z + p.vz * dt;
      if (guard && this.water(nx, p.z)) { nx = p.x; p.vx = 0; }
      if (guard && this.water(nx, nz)) { nz = p.z; p.vz = 0; }
      p.x = nx; p.z = nz; p.walk += CP.M.hypot(p.vx, p.vz) * dt;
      this.collide(p, R, TOP); if (this.map.rail && !this.deep(ox, oz)) this.fence(p, ox, oz, 0.28);
      if (p.y > 0 || p.vy > 0) { p.vy -= GRAV * dt; p.y += p.vy * dt; if (p.y <= 0 && !this.water(p.x, p.z)) { p.y = 0; if (p.vy < -5) this.emit('land', { x: p.x, z: p.z }); p.vy = 0; } }
      if (p.y <= 0 && this.water(p.x, p.z)) {
        if (p.hold) p.hold = null; this.dropAll(p);
        p.gone = this.map.wave ? 1.3 : 2.6; p.y = -0.3; p.stat.fell++; this.emit('splash', { x: p.x, z: p.z, big: true, p });
        const by = p.thrownBy; if (by && by.team !== p.team) by.stat.splash++;
      }
      if (p.y <= 0 && p.stun <= 0) p.thrownBy = null;
    }
    collide(o, r, top) {
      if (o.y > top) return false;
      let hit = false;
      for (let k = 0; k < 2; k++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const s = this.station(o.x + dx, o.z + dz); if (!s) continue;
        const cx = Math.max(s.x - 0.5, Math.min(s.x + 0.5, o.x)), cz = Math.max(s.z - 0.5, Math.min(s.z + 0.5, o.z));
        let nx = o.x - cx, nz = o.z - cz, d = CP.M.hypot(nx, nz);
        if (d >= r) continue;
        hit = true;
        if (d < 1e-6) { // จุดศูนย์กลางอยู่ในกล่อง: ดันออกไปทางช่องว่างที่ใกล้สุด
          let best = null, bd = 9;
          for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            if (this.station(s.x + a, s.z + b)) continue;
            const e = 0.5 - (a * (o.x - s.x) + b * (o.z - s.z)) + (this.water(s.x + a, s.z + b) ? 2 : 0);
            if (e < bd) { bd = e; best = [a, b]; }
          }
          if (!best) best = [s.x < 8 ? 1 : -1, 0];
          if (best[0]) o.x = s.x + best[0] * (0.5 + r); if (best[1]) o.z = s.z + best[1] * (0.5 + r);
          continue;
        }
        nx /= d; nz /= d; o.x = cx + nx * r; o.z = cz + nz * r;
        const vn = o.vx * nx + o.vz * nz; if (vn < 0) { o.vx -= vn * nx; o.vz -= vn * nz; }
      }
      return hit;
    }
    bump() {
      const P = this.players;
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
        const a = P[i], b = P[j];
        if (a.gone || b.gone || a.heldBy || b.heldBy || Math.abs(a.y - b.y) > 0.8) continue;
        const dx = b.x - a.x, dz = b.z - a.z, d = CP.M.hypot(dx, dz) || 0.01, o = 2 * R - d;
        if (o <= 0) continue;
        const push = (p, x, z) => { if (!this.water(p.x + x, p.z + z)) { p.x += x; p.z += z; } };
        push(a, -dx / d * o / 2, -dz / d * o / 2); push(b, dx / d * o / 2, dz / d * o / 2);
      }
    }
    stepLoose(dt) {
      const hz = this.hz;
      for (const l of [...this.loose]) {
        const kill = () => this.loose.splice(this.loose.indexOf(l), 1);
        l.age += dt; l.vy -= GRAV * 0.8 * dt; const ox = l.x, oz = l.z; l.y += l.vy * dt; l.x += l.vx * dt; l.z += l.vz * dt; if (this.map.rail) { if (this.tile(ox, oz) === '.') { l.ox = ox; l.oz = oz; } if (!this.deep(ox, oz)) this.fence(l, ox, oz); }
        if (l.hot) {
          const q = this.players.find(q => q !== l.by && !q.gone && !q.heldBy && CP.M.hypot(q.x - l.x, q.z - l.z) < 0.6 && l.y < 1.5);
          if (q && l.by && q.team === l.by.team && !q.hold && !q.carry && q.stun <= 0) { l.item.owner = q.i; q.hold = l.item; this.emit('catch', { p: q, x: q.x, z: q.z }); kill(); continue; }
          if (q && l.by && q.team !== l.by.team && q.inv <= 0) { const s = CP.M.hypot(l.vx, l.vz); this.hit(q, l.vx / s, l.vz / s, 0.6, l.by); l.hot = false; l.vx *= -0.3; l.vz *= -0.3; l.vy = 3; }
        }
        const s = this.station(l.x, l.z);
        if (s && l.y < 1 && l.vy < 0) {
          if (l.y > 0.5 && canAdd(s, l.item)) { this.add(s, l.item, l.by); kill(); continue; }
          if (l.y > 0.5 && l.item.kind === 'sea' && s.type === 'cook' && lacks(s) && s.dish.sea === l.item.sea) { this.taste(s, l.item, l.by); kill(); continue; }
          if (l.y > 0.5 && this.accepts(s, l.item)) { this.put(s, l.item); this.emit('place', { x: s.x, z: s.z }); kill(); continue; }
          if (l.y > 0.5 && s.type === 'trash') { this.emit('trash', { x: s.x, z: s.z }); kill(); continue; }
          this.collide(l, 0.2, 1);
        } else this.collide(l, 0.2, TOP);
        if (this.map.rail && l.ox !== undefined && this.deep(l.x, l.z)) { l.x = l.ox; l.z = l.oz; l.vx = l.vz = 0; } // เคาน์เตอร์ริมน้ำดันของออกนอกรั้ว เอากลับมาที่พื้นล่าสุด
        if (l.y <= 0.12) {
          if (this.water(l.x, l.z)) { this.emit('splash', { x: l.x, z: l.z }); kill(); continue; }
          l.y = 0.12; l.vy = l.vy < -3 ? -l.vy * 0.35 : 0; l.hot = false;
          const k = CP.M.exp(-6 * dt); const b = hz && (hz.type !== 'swash' || l.z > hz.front) ? 6 * dt : 0; l.vx = l.vx * k + (b && hz.fx * b); l.vz = l.vz * k + (b && hz.fz * b);
        }
        if (l.age > 25) { this.emit('poof', { x: l.x, z: l.z }); kill(); }
      }
    }
  }
  Object.assign(CP, { World, hazard, sweep, holes, blast, tilt, W, H, ready, canChop, canFry, canAdd, match, phase, lacks, RUSH });
}
