// กระเป๋าผู้เล่น: ของที่ตัดแล้ว รางวัลที่รับแล้ว และความคืบหน้าอีเวนต์  หน้าเว็บกับเซิร์ฟเวอร์ใช้ไฟล์นี้ร่วมกัน
// ไม่เก็บจำนวนกระดุม คิดจาก "รับอะไรไปแล้ว" ลบ "ตัดอะไรไปแล้ว" ทุกครั้ง รวมเซฟสองเครื่องจึงไม่มีทางได้รางวัลซ้ำ
globalThis.CP = globalThis.CP || {};
{
  const DAY = 864e5, TH = 7 * 36e5, obj = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : {}), year = ms => new Date(ms + TH).getUTCFullYear(), at = (y, m, d) => Date.UTC(y, m - 1, d) - TH;
  /* ---------- อีเวนต์ ----------
     goals = [สถิติจาก sim หรือ 'game' 'win', จำนวน, ข้อความ, กระดุม]  นับจากทุกโหมดตอนจบเกม */
  const NEW_YEAR = { name: 'ครัวฉลองปีใหม่', note: 'ปิดปีเก่าด้วยครัวที่ยุ่งที่สุด ทำครบสามข้อได้หมวกเค้กไปใส่', prize: 'hat.cake', goals: [['game', 3, 'เล่นจบ 3 เกม', 20], ['served', 15, 'เสิร์ฟ 15 จาน', 25], ['served', 40, 'เสิร์ฟ 40 จาน', 30]] };
  const WEEKS = [
    { name: 'สัปดาห์มีดไว', note: 'เขียงว่างเมื่อไรก็สับ', pic: 'knife', goals: [['chop', 20, 'สับ 20 ครั้ง', 15], ['served', 15, 'เสิร์ฟ 15 จาน', 20], ['chop', 60, 'สับ 60 ครั้ง', 25]] },
    { name: 'สัปดาห์เตาร้อน', note: 'เฝ้าเตาให้ดี อย่าให้ไหม้', pic: 'pan', goals: [['game', 3, 'เล่นจบ 3 เกม', 15], ['served', 20, 'เสิร์ฟ 20 จาน', 20], ['cook', 90, 'อยู่หน้าเตา 90 วินาที', 25]] },
    { name: 'สัปดาห์เพื่อนซี้', note: 'ชวนเพื่อนมาแบทเทิล จะแข่งกับ AI ก็นับ', pic: 'cup', goals: [['duel', 2, 'แบทเทิล 2 ตา', 15], ['served', 15, 'เสิร์ฟ 15 จาน', 20], ['win', 3, 'ชนะแบทเทิล 3 ตา', 25]] },
    { name: 'สัปดาห์จอมป่วน', note: 'แกล้งกันพอขำ เสิร์ฟให้ทันด้วย', pic: 'throw', goals: [['prank', 3, 'แกล้ง 3 ครั้ง', 15], ['served', 15, 'เสิร์ฟ 15 จาน', 20], ['prank', 8, 'แกล้ง 8 ครั้ง', 25]] },
  ];
  // ภารกิจประจำวัน: สุ่มสามข้อจากคลังตามวัน (ทุกเครื่องในวันเดียวกันได้ชุดเดียวกัน) ข้อที่มีของแถมจะแถมหมวก/ผ้าพันคอ
  const DAILY = [
    ['served', 8, 'เสิร์ฟ 8 จาน', 10], ['served', 15, 'เสิร์ฟ 15 จาน', 15], ['served', 25, 'เสิร์ฟ 25 จาน', 20],
    ['chop', 15, 'สับวัตถุดิบ 15 ครั้ง', 10], ['cook', 60, 'อยู่หน้าเตา 1 นาที', 10], ['game', 2, 'เล่นจบ 2 เกม', 10],
    ['duel', 1, 'แบทเทิล 1 ตา', 15], ['win', 1, 'ชนะแบทเทิล 1 ตา', 20], ['prank', 2, 'แกล้งเพื่อน 2 ครั้ง', 10], ['gold', 1, 'เสิร์ฟจานทอง 1 จาน', 15],
  ];
  const DPIC = { served: 'put', chop: 'knife', cook: 'pan', game: 'star', duel: 'cup', win: 'star', prank: 'throw', gold: 'star' };
  const hash = n => { let h = (n * 2654435761) % 4294967296; h = ((h >>> 13) ^ h) * 1274126177 % 4294967296; return h; };
  CP.eventOf = id => {
    let m = /^d(\d{1,7})$/.exec(id);
    if (m) { const n = +m[1], h = hash(n), from = n * DAY - TH, pick = [...DAILY.keys()].sort((a, b) => hash(n * 31 + a) - hash(n * 31 + b)).slice(0, 3); return { id, name: 'ภารกิจประจำวัน', note: 'ทำครบสามข้อได้หมวกงานวัด', pic: DPIC[DAILY[pick[0]][0]], from, end: from + DAY, prize: 'hat.fez', goals: pick.map((k, i) => [...DAILY[k].slice(0, 3), DAILY[k][3] + (i === 2 ? 10 : 0)]) }; }
    m = /^ny(\d{4})$/.exec(id); if (m) return { id, ...NEW_YEAR, from: at(m[1] - 1, 12, 28), end: at(+m[1], 1, 11) };
    m = /^w(\d{1,5})$/.exec(id); if (m) { const from = (+m[1] * 7 - 3) * DAY - TH; return { id, ...WEEKS[m[1] % WEEKS.length], from, end: from + 7 * DAY }; } return null; // เริ่มทุกวันจันทร์ เวลาไทย
  };
  const dayOf = ms => Math.floor((ms + TH) / DAY);
  CP.eventsAt = ms => { const y = year(ms); return [`ny${y}`, `ny${y + 1}`, `w${Math.floor((dayOf(ms) + 3) / 7)}`, `d${dayOf(ms)}`].map(CP.eventOf).filter(e => ms >= e.from && ms < e.end); };
  CP.DAILYQ = (ms = Date.now()) => CP.eventOf('d' + dayOf(ms)); // ใช้ในหน้าจอโชว์ภารกิจวันนี้

  /* ---------- ความสำเร็จ ---------- สถิติสะสมทั้งชีวิต */
  CP.AWARDS = [
    { id: 'serve1', s: 'served', n: 1, t: 'เสิร์ฟจานแรก', pay: 5, pic: 'put' }, { id: 'serve30', s: 'served', n: 30, t: 'เสิร์ฟ 30 จาน', pay: 10, pic: 'put' }, { id: 'serve150', s: 'served', n: 150, t: 'เสิร์ฟ 150 จาน', pay: 20, pic: 'put' }, { id: 'serve500', s: 'served', n: 500, t: 'เสิร์ฟ 500 จาน', pay: 40, pic: 'star' },
    { id: 'gold1', s: 'gold', n: 1, t: 'จานทองใบแรก', pay: 10, pic: 'star' }, { id: 'gold10', s: 'gold', n: 10, t: 'จานทอง 10 ใบ', pay: 25, pic: 'star' },
    { id: 'game10', s: 'game', n: 10, t: 'เล่นจบ 10 เกม', pay: 10, pic: 'cup' }, { id: 'game50', s: 'game', n: 50, t: 'เล่นจบ 50 เกม', pay: 30, pic: 'cup' },
    { id: 'win10', s: 'win', n: 10, t: 'ชนะแบทเทิล 10 ตา', pay: 20, pic: 'cup' }, { id: 'win50', s: 'win', n: 50, t: 'ชนะแบทเทิล 50 ตา', pay: 50, pic: 'star' },
    { id: 'duel10', s: 'duel', n: 10, t: 'แบทเทิล 10 ตา', pay: 15, pic: 'cup' }, { id: 'chop100', s: 'chop', n: 100, t: 'สับ 100 ครั้ง', pay: 10, pic: 'knife' }, { id: 'chop500', s: 'chop', n: 500, t: 'สับ 500 ครั้ง', pay: 25, pic: 'knife' },
    { id: 'cook300', s: 'cook', n: 300, t: 'เฝ้าเตา 5 นาที', pay: 10, pic: 'pan' }, { id: 'cook1800', s: 'cook', n: 1800, t: 'เฝ้าเตาครบ 30 นาที', pay: 30, pic: 'pan' }, { id: 'prank10', s: 'prank', n: 10, t: 'แกล้งเพื่อน 10 ครั้ง', pay: 10, pic: 'throw' }, { id: 'daily7', s: 'daily', n: 7, t: 'ทำภารกิจรายวันครบ 7 วัน', pay: 30, pic: 'star' },
  ];
  const AKEY = x => 'a:' + x.id, LIFE = ['served', 'gold', 'game', 'win', 'duel', 'chop', 'cook', 'prank', 'daily'], lifeClean = o => Object.fromEntries(LIFE.map(k => [k, Math.max(0, Math.min(1e7, Math.floor(Number(obj(o)[k]) || 0)))]));
  /* ---------- จดหมาย ---------- ch = จบบทนี้แล้วถึงส่ง */
  // ของขวัญช่วงทดสอบ (CBT): เหรียญเข้าบัญชีที่เข้าสู่ระบบแล้วครั้งเดียว (เซิร์ฟเวอร์จดใน ledger ด้วย ref = id) กระดุมแนบมากับจดหมาย
  // จบช่วงทดสอบให้ตั้ง on เป็น false คนที่รับไปแล้วไม่ถูกเก็บคืน  จะแจกเหรียญอีกรอบให้เปลี่ยน id
  CP.CBT = { on: true, id: '1', coins: 2000, studs: 200 };
  const MAIL = [
    { id: 'hello', by: 'g', title: 'ถึงหลาน', text: 'ยายฝากกระดุมมาให้ตัดชุดใส่เข้าครัว อย่าลืมกินข้าวด้วยนะ', pay: 20 },
    { id: 'shop', by: 'k2', title: 'ห้องเสื้อเปิดแล้ว', text: 'มีชุดใหม่สิบหกชิ้นค่ะ เปิดนิตยสารแล้วกดตัดได้เลย ใส่แล้วส่งรูปมาให้ดูบ้างนะ', pay: 30 },
    ...[['k0', 'เกาะเงียบไปเลย', 'พอหลานไปแล้วไม่มีใครย่างกุ้งหอมเท่านั้นอีก แวะมาบ้างนะ'], ['k1', 'แกงหม้อใหม่', 'ป้าลองทำตามที่เอ็งบอก ลูกค้าขอเติมข้าวกันทั้งแพ'], ['k2', 'ทาร์ตไม่แตกแล้วค่ะ', 'รอให้เย็นก่อนตามโน้ตคุณยาย ถาดนี้สวยทุกชิ้นเลย'], ['k3', 'เรื่องบาร์', 'ผมจองเก้าอี้ตัวริมไว้ตัวหนึ่ง ห้ามขายให้ใคร'], ['k4', 'เก้าอี้แดง', 'เฮียเช็ดไว้ให้ทุกคืน เผื่อยายกับเอ็งมานั่งด้วยกัน'], ['k5', 'ซึ้งยังร้อนอยู่', 'หิมะตกหนักกว่าเดิมอีก ใส่อะไรอุ่น ๆ ด้วยล่ะ'], ['g', 'ขอบใจนะ', 'ร้านสวยกว่าตอนยายเปิดเองเสียอีก คืนนี้ยายล้างจานให้'],
      ['k0', 'เรือยังลอยอยู่', 'แข่งจบแล้วแต่ลุงยังพายไม่หยุดเลย สนุกดี'], ['k1', 'โคมลอยไปไกล', 'เมื่อคืนมีโคมลอยไปติดหลังคาบ้านป้า สวยจนไม่อยากเอาลง'], ['k2', 'ขนมหมดเกลี้ยง', 'เด็ก ๆ ถามทุกวันว่าจะแข่งกันอีกเมื่อไร'], ['k3', 'ชาถ้วยที่ร้อย', 'ผมเก็บใบชาที่ดีที่สุดไว้ให้คุณห่อหนึ่ง มาเอาด้วยตัวเองนะ'], ['k4', 'ตลาดนอนดึก', 'หลอดไฟขาดไปสามดวง แต่คนไม่ลดเลยสักคน'], ['k5', 'รถไฟออกแล้ว', 'ผู้โดยสารฝากขอบคุณข้าวต้มคืนนั้น เขียนมาเต็มสมุดเลย'], ['k6', 'ถึงกัปตันครัว', 'เจ็ดลำจอดเรียงกันอยู่ ขาดแค่คุณมาทำมื้อเย็น']].map(([by, title, text], ch) => ({ id: 'c' + ch, ch, by, title, text, pay: 15 })),
    { id: 'cbt', title: 'ขอบคุณที่มาช่วยทดสอบ', text: `ฝากกระดุมไว้ตัดชุดที่ชอบนะ ถ้าเข้าสู่ระบบแล้ว ที่ร้านค้ามีอีก ${CP.CBT.coins.toLocaleString('en-US')} เหรียญรออยู่`, pay: CP.CBT.studs },
  ];
  const PAYF = [0, 3, 5, 8], PAYW = [2, 4, 8, 15], KEY = /^(d:duel|f:[a-z]{2,16}|w:[a-z]{2,8}\.[a-z]{2,12}|m:[a-z0-9]{1,8}|e:(ny\d{4}|w\d{1,5}|d\d{1,7}):[0-2]|a:[a-z0-9]{3,16})$/, LA = /^a:[a-z0-9]{3,16}$/, WKEY = /^[a-z]{2,8}\.[a-z]{2,12}$/;
  const items = () => CP.WEAR.flatMap((c, k) => c.items.map((it, i) => ({ it, k, i }))).filter(x => !x.it.fixed);
  CP.wearList = items; CP.wearKey = (k, i) => `${CP.WEAR[k].id}.${CP.WEAR[k].items[i].id}`;

  CP.Bag = class {
    constructor(s) { this.load(s); }
    load(s) { Object.assign(this, CP.Bag.clean(s)); }
    save() { return { got: { ...this.got }, buy: { ...this.buy }, ev: { ...this.ev }, life: { ...this.life }, ld: this.ld || '' }; } // life = สถิติสะสม, ld = วันสุดท้ายที่ทำภารกิจรายวันครบ
    // ตัดของแปลกปลอมทิ้ง ใช้ทั้งตอนอ่านจากเครื่องและตอนเซิร์ฟเวอร์รับเซฟ
    static clean(s) {
      s = obj(s); const set = (o, re, n) => Object.fromEntries(Object.keys(obj(o)).filter(k => re.test(k)).slice(0, n).map(k => [k, 1])), ev = {};
      for (const id of Object.keys(obj(s.ev)).filter(id => CP.eventOf(id)).sort((a, b) => CP.eventOf(b).from - CP.eventOf(a).from).slice(0, 12)) { const o = obj(s.ev[id]), v = {}; for (const [k, n] of CP.eventOf(id).goals) if (o[k] > 0 && Number.isFinite(o[k])) v[k] = Math.min(9999, Math.floor(o[k])); ev[id] = v; }
      return { got: set(s.got, KEY, 3000), buy: set(s.buy, WKEY, 300), ev, life: lifeClean(s.life), ld: typeof s.ld === 'string' && /^d\d{1,7}$/.test(s.ld) ? s.ld : '' };
    }
    static merge(a, b) { a = CP.Bag.clean(a); b = CP.Bag.clean(b); const ev = { ...a.ev }; for (const id in b.ev) { ev[id] = { ...ev[id] }; for (const k in b.ev[id]) ev[id][k] = Math.max(ev[id][k] || 0, b.ev[id][k]); } const life = { ...a.life }, ld = [a.ld, b.ld].filter(Boolean).sort().pop() || ''; for (const k in b.life) life[k] = (life[k] || 0) + b.life[k]; return CP.Bag.clean({ got: { ...a.got, ...b.got }, buy: { ...a.buy, ...b.buy }, ev, life, ld }); } // สถิติบวกรวม แต่ภารกิจรายวันที่ครบแล้วนับวันละครั้ง
    pay(key) {
      const [t, a, b] = key.split(':'); if (t === 'f') { const r = CP.RECIPES.find(r => r.id === a); return r ? PAYF[r.star] || 0 : 0; } if (t === 'm') { const m = MAIL.find(m => m.id === a); return m ? m.pay : 0; } if (t === 'a') { const x = CP.AWARDS.find(x => x.id === a); return x ? x.pay : 0; } if (t === 'e') { const e = CP.eventOf(a); return e && e.goals[b] ? e.goals[b][3] : 0; }
      const x = items().find(x => CP.wearKey(x.k, x.i) === a); return x ? PAYW[CP.wearRank(x.it)] : 0;
    }
    get studs() { let n = 0; for (const k in this.got) n += this.pay(k); for (const x of items()) if (x.it.cost && this.buy[CP.wearKey(x.k, x.i)]) n -= x.it.cost; return Math.max(0, n); }
    has(k, i, medals) { const it = CP.WEAR[k].items[i], key = CP.wearKey(k, i); if (it.cost) return !!this.buy[key]; if (it.by) return Object.keys(this.got).some(g => g.startsWith('e:' + it.by) && g.endsWith(':2')); return !it.need || medals >= it.need; }
    free(it) { return it.fixed || !(it.need || it.cost || it.by); } // ของติดตู้มาตั้งแต่แรก ไม่มีรางวัลเปิดหน้า
    take(key) { if (this.got[key] || !KEY.test(key)) return 0; const n = this.pay(key); if (n) this.got[key] = 1; return n; }
    cut(k, i) { const it = CP.WEAR[k].items[i], key = CP.wearKey(k, i); if (!it.cost || this.buy[key] || this.studs < it.cost) return false; this.buy[key] = 1; return true; }
    count(add, ms) { const done = []; for (const e of CP.eventsAt(ms)) { const v = this.ev[e.id] = this.ev[e.id] || {}, was = { ...v }; for (const k of new Set(e.goals.map(g => g[0]))) if (add[k] > 0) v[k] = Math.min(9999, (v[k] || 0) + Math.floor(add[k])); e.goals.forEach((g, i) => { if ((was[g[0]] || 0) < g[1] && (v[g[0]] || 0) >= g[1]) done.push({ e, i }); }); } return done; }
    // สถิติสะสม: บวกรวมแล้วเปิดความสำเร็จใหม่ คืนดัชนีที่เพิ่งเปิด (กระดุมได้ทันที)
    tally(add = {}) { const life = this.life = { ...this.life }; for (const k of LIFE) if (add[k] > 0) life[k] = Math.min(1e7, (life[k] || 0) + Math.floor(add[k])); const out = []; CP.AWARDS.forEach((x, ai) => { if (!this.got[AKEY(x)] && (life[x.s] || 0) >= x.n) { this.take(AKEY(x)); out.push(ai); } }); return out; }
    // ภารกิจรายวันที่ครบทุกข้อ คืน true ครั้งแรกของวันนั้น
    dailyDone(ms) { const e = CP.eventOf('d' + dayOf(ms)), v = this.ev[e.id]; if (!v || this.ld === e.id || !e.goals.every(g => (v[g[0]] || 0) >= g[1])) return false; this.ld = e.id; this.tally({ daily: 1 }); return true; }
    awards() { return CP.AWARDS.map((x, ai) => ({ ...x, ai, a: Math.min(x.n, this.life[x.s] || 0), got: !!this.got[AKEY(x)] })); }
    // จดหมายที่มาถึงแล้ว ยังไม่รับขึ้นก่อน
    mail(level) {
      const L = MAIL.filter(m => m.id === 'cbt' ? CP.CBT.on || this.got['m:cbt'] : m.ch === undefined || m.ch < level).map(m => ({ ...m, key: 'm:' + m.id }));
      for (const id in this.ev) { const e = CP.eventOf(id); e.goals.forEach((g, i) => { if ((this.ev[id][g[0]] || 0) >= g[1]) L.push({ key: `e:${id}:${i}`, title: g[2], text: e.name + (i === 2 && e.prize ? ' ครบทุกข้อแล้ว แนบหมวกมาด้วย' : ' สำเร็จแล้ว รับรางวัลได้เลย'), pay: g[3], prize: i === 2 ? e.prize : '' }); }); }
      CP.AWARDS.forEach(x => { const k = AKEY(x); if (this.got[k]) L.push({ key: k, title: 'ความสำเร็จ: ' + x.t, text: 'ทำครบแล้ว ' + x.t, pay: x.pay, prize: '', got: true }); }); // ความสำเร็จที่ได้แล้ว
      return L.reverse().map(m => ({ ...m, got: !!this.got[m.key] })).sort((a, b) => a.got - b.got);
    }
  };
}
