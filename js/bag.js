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
    { name: 'สัปดาห์เพื่อนซี้', note: 'ชวนเพื่อนมาแบทเทิล หรือแข่งกับ AI ก็นับ', pic: 'cup', goals: [['duel', 2, 'แบทเทิล 2 ตา', 15], ['served', 15, 'เสิร์ฟ 15 จาน', 20], ['win', 3, 'ชนะแบทเทิล 3 ตา', 25]] },
    { name: 'สัปดาห์จอมป่วน', note: 'แกล้งกันพอขำ เสิร์ฟให้ทันด้วย', pic: 'prank', goals: [['prank', 3, 'แกล้ง 3 ครั้ง', 15], ['served', 15, 'เสิร์ฟ 15 จาน', 20], ['prank', 8, 'แกล้ง 8 ครั้ง', 25]] },
  ];
  CP.eventOf = id => {
    let m = /^ny(\d{4})$/.exec(id); if (m) return { id, ...NEW_YEAR, from: at(m[1] - 1, 12, 28), end: at(+m[1], 1, 11) };
    m = /^w(\d{1,5})$/.exec(id); if (m) { const from = (+m[1] * 7 - 3) * DAY - TH; return { id, ...WEEKS[m[1] % WEEKS.length], from, end: from + 7 * DAY }; } return null; // เริ่มทุกวันจันทร์ เวลาไทย
  };
  CP.eventsAt = ms => { const y = year(ms); return [`ny${y}`, `ny${y + 1}`, `w${Math.floor((Math.floor((ms + TH) / DAY) + 3) / 7)}`].map(CP.eventOf).filter(e => ms >= e.from && ms < e.end); };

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
  const PAYF = [0, 3, 5, 8], PAYW = [2, 4, 8, 15], KEY = /^(d:duel|f:[a-z]{2,16}|w:[a-z]{2,8}\.[a-z]{2,12}|m:[a-z0-9]{1,8}|e:(ny\d{4}|w\d{1,5}):[0-2])$/, WKEY = /^[a-z]{2,8}\.[a-z]{2,12}$/;
  const items = () => CP.WEAR.flatMap((c, k) => c.items.map((it, i) => ({ it, k, i }))).filter(x => !x.it.fixed);
  CP.wearList = items; CP.wearKey = (k, i) => `${CP.WEAR[k].id}.${CP.WEAR[k].items[i].id}`;

  CP.Bag = class {
    constructor(s) { this.load(s); }
    load(s) { Object.assign(this, CP.Bag.clean(s)); }
    save() { return { got: { ...this.got }, buy: { ...this.buy }, ev: { ...this.ev } }; }
    // ตัดของแปลกปลอมทิ้ง ใช้ทั้งตอนอ่านจากเครื่องและตอนเซิร์ฟเวอร์รับเซฟ
    static clean(s) {
      s = obj(s); const set = (o, re, n) => Object.fromEntries(Object.keys(obj(o)).filter(k => re.test(k)).slice(0, n).map(k => [k, 1])), ev = {};
      for (const id of Object.keys(obj(s.ev)).filter(id => CP.eventOf(id)).sort((a, b) => CP.eventOf(b).from - CP.eventOf(a).from).slice(0, 12)) { const o = obj(s.ev[id]), v = {}; for (const [k, n] of CP.eventOf(id).goals) if (o[k] > 0 && Number.isFinite(o[k])) v[k] = Math.min(9999, Math.floor(o[k])); ev[id] = v; }
      return { got: set(s.got, KEY, 3000), buy: set(s.buy, WKEY, 300), ev };
    }
    static merge(a, b) { a = CP.Bag.clean(a); b = CP.Bag.clean(b); const ev = { ...a.ev }; for (const id in b.ev) { ev[id] = { ...ev[id] }; for (const k in b.ev[id]) ev[id][k] = Math.max(ev[id][k] || 0, b.ev[id][k]); } return CP.Bag.clean({ got: { ...a.got, ...b.got }, buy: { ...a.buy, ...b.buy }, ev }); }
    pay(key) {
      const [t, a, b] = key.split(':'); if (t === 'f') { const r = CP.RECIPES.find(r => r.id === a); return r ? PAYF[r.star] || 0 : 0; } if (t === 'm') { const m = MAIL.find(m => m.id === a); return m ? m.pay : 0; } if (t === 'e') { const e = CP.eventOf(a); return e && e.goals[b] ? e.goals[b][3] : 0; }
      const x = items().find(x => CP.wearKey(x.k, x.i) === a); return x ? PAYW[CP.wearRank(x.it)] : 0;
    }
    get studs() { let n = 0; for (const k in this.got) n += this.pay(k); for (const x of items()) if (x.it.cost && this.buy[CP.wearKey(x.k, x.i)]) n -= x.it.cost; return Math.max(0, n); }
    has(k, i, medals) { const it = CP.WEAR[k].items[i], key = CP.wearKey(k, i); if (it.cost) return !!this.buy[key]; if (it.by) return Object.keys(this.got).some(g => g.startsWith('e:' + it.by) && g.endsWith(':2')); return !it.need || medals >= it.need; }
    free(it) { return it.fixed || !(it.need || it.cost || it.by); } // ของติดตู้มาตั้งแต่แรก ไม่มีรางวัลเปิดหน้า
    take(key) { if (this.got[key] || !KEY.test(key)) return 0; const n = this.pay(key); if (n) this.got[key] = 1; return n; }
    cut(k, i) { const it = CP.WEAR[k].items[i], key = CP.wearKey(k, i); if (!it.cost || this.buy[key] || this.studs < it.cost) return false; this.buy[key] = 1; return true; }
    count(add, ms) { const done = []; for (const e of CP.eventsAt(ms)) { const v = this.ev[e.id] = this.ev[e.id] || {}, was = { ...v }; for (const k of new Set(e.goals.map(g => g[0]))) if (add[k] > 0) v[k] = Math.min(9999, (v[k] || 0) + Math.floor(add[k])); e.goals.forEach((g, i) => { if ((was[g[0]] || 0) < g[1] && (v[g[0]] || 0) >= g[1]) done.push({ e, i }); }); } return done; }
    // จดหมายที่มาถึงแล้ว ยังไม่รับขึ้นก่อน
    mail(level) {
      const L = MAIL.filter(m => m.id === 'cbt' ? CP.CBT.on || this.got['m:cbt'] : m.ch === undefined || m.ch < level).map(m => ({ ...m, key: 'm:' + m.id }));
      for (const id in this.ev) { const e = CP.eventOf(id); e.goals.forEach((g, i) => { if ((this.ev[id][g[0]] || 0) >= g[1]) L.push({ key: `e:${id}:${i}`, title: g[2], text: e.name + (i === 2 && e.prize ? ' ครบทุกข้อแล้ว แนบหมวกมาด้วย' : ' สำเร็จแล้ว รับรางวัลได้เลย'), pay: g[3], prize: i === 2 ? e.prize : '' }); }); }
      return L.reverse().map(m => ({ ...m, got: !!this.got[m.key] })).sort((a, b) => a.got - b.got);
    }
  };
}
