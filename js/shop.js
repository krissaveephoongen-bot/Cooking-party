// ร้านค้าเหรียญ: ราคา ของที่มี วิธีได้เหรียญ และความยินยอมก่อนเติมเงิน  หน้าเว็บกับเซิร์ฟเวอร์ใช้ไฟล์นี้ร่วมกัน
// ยอดเหรียญกับของที่ซื้ออยู่ที่เซิร์ฟเวอร์เท่านั้น (ตาราง wallets กับ ledger) เครื่องผู้เล่นแสดงผลอย่างเดียว
globalThis.CP = globalThis.CP || {};
{
  // เหรียญที่ได้จากการเล่น: quest = ภารกิจที่ผ่านครั้งแรก, play = เล่นอิสระถึงเหรียญรางวัลแรกหรือแข่งนับดาวจนจบ วันละ plays ครั้ง
  CP.EARN = { quest: 20, play: 10, plays: 3, dup: 400 }; // dup = ซื้อตัวละครไปก่อน แล้วมาผ่านด่านที่แจกตัวนั้น
  // ตัวละครชุด 2 ได้ฟรีจากเนื้อเรื่องครบทุกตัว: ผ่านภารกิจที่เท่านี้แล้วได้เลย ไม่ต้องกดรับ
  CP.GIFTS = { 112: 'fox', 125: 'redpanda', 137: 'penguin', 150: 'koala', 162: 'pig', 175: 'cow', 187: 'monkey', 200: 'tiger' };
  const PRICE = { fox: 800, redpanda: 800, penguin: 800, koala: 900, pig: 900, cow: 1000, monkey: 1000, tiger: 1200 };
  // own = { รหัสของ: จำนวน }  max = มีได้กี่ชิ้น
  CP.SHOP = [
    { id: 'set2', kind: 'set', tab: 0, name: 'ยกชุด 8 ตัว', note: 'ถูกกว่าซื้อแยก 25%', off: 0.25 },
    ...CP.ANIMALS.flatMap((a, i) => a.set ? [{ id: 'a:' + a.id, kind: 'animal', tab: 0, animal: i, name: a.name, price: PRICE[a.id], max: 1, free: +Object.keys(CP.GIFTS).find(n => CP.GIFTS[n] === a.id) }] : []),
    { id: 'rename', kind: 'use', tab: 1, pic: 'rename', name: 'ใบเปลี่ยนชื่อ', note: 'เปลี่ยนชื่อได้หนึ่งครั้ง', price: 200, max: 9 },
    { id: 'guard', kind: 'use', tab: 1, pic: 'guard', name: 'โล่กันดาว', note: 'แพ้แล้วไม่เสียดาว ใช้ให้อัตโนมัติวันละใบ แต่ออกกลางเกมไม่ช่วยนะ', price: 120, max: 9 },
    { id: 'f:leaf', kind: 'frame', tab: 2, name: 'กรอบใบไม้', price: 250, max: 1 }, { id: 'f:sea', kind: 'frame', tab: 2, name: 'กรอบคลื่นทะเล', price: 250, max: 1 },
    { id: 'f:fire', kind: 'frame', tab: 2, name: 'กรอบไฟเตา', price: 400, max: 1 }, { id: 'f:gold', kind: 'frame', tab: 2, name: 'กรอบทองคำ', price: 600, max: 1 },
  ];
  CP.shopItem = id => CP.SHOP.find(x => x.id === id);
  const obj = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
  CP.fullOwn = (own, n) => { own = { ...obj(own) }; for (const k in CP.GIFTS) if (n >= k) own['a:' + CP.GIFTS[k]] = 1; return own; }; // ของที่ซื้อ + ตัวที่ได้จากเนื้อเรื่อง (n = ภารกิจที่ผ่านแล้ว)
  CP.ownsAnimal = (own, i) => { const a = CP.ANIMALS[i]; return !!a && (!a.set || !!obj(own)['a:' + a.id]); };
  CP.setLeft = own => CP.SHOP.filter(x => x.kind === 'animal' && !obj(own)[x.id]);
  CP.priceOf = (it, own) => it.kind === 'set' ? Math.round(CP.setLeft(own).reduce((n, x) => n + x.price, 0) * (1 - it.off) / 10) * 10 : it.price;
  CP.soldOut = (it, own) => it.kind === 'set' ? !CP.setLeft(own).length : (obj(own)[it.id] || 0) >= it.max; // มีครบแล้ว
  CP.giveItem = (it, own, full = own) => { own = { ...obj(own) }; if (it.kind === 'set') for (const x of CP.setLeft(full)) own[x.id] = 1; else own[it.id] = (own[it.id] || 0) + 1; return own; };

  /* ---------- เติมเหรียญ ---------- ยังไม่เปิด
     เป้าหมายคือแอปมือถือ เหรียญเป็นของดิจิทัลจึงต้องขายผ่าน App Store กับ Google Play  sku = รหัสสินค้าที่จะตั้งในสองสโตร์ให้ตรงกัน
     วันเปิดจริง: แอปซื้อผ่านสโตร์ ส่งใบเสร็จมาที่ /api/topup เซิร์ฟเวอร์ตรวจกับสโตร์แล้วค่อยเพิ่มเหรียญ โดยใช้เลขใบเสร็จเป็น ref ใน ledger กันรับซ้ำ */
  CP.PACKS = [{ sku: 'coins_300', coins: 300, baht: 35 }, { sku: 'coins_1000', coins: 1000, baht: 99 }, { sku: 'coins_3200', coins: 3200, baht: 299 }, { sku: 'coins_5600', coins: 5600, baht: 499 }];
  // ความยินยอม: เก็บเฉพาะช่วงอายุ ไม่เก็บปีเกิด  แก้ข้อความเมื่อไรให้เปลี่ยน v ทุกคนจะต้องยืนยันใหม่
  CP.CONSENT = { v: '2026-12-30', min: 16, adult: 20, terms: [
    'เหรียญใช้ซื้อของในเกมนี้เท่านั้น แลกคืนเป็นเงินหรือโอนให้คนอื่นไม่ได้', 'เห็นของและราคาก่อนซื้อทุกครั้ง ไม่มีการสุ่ม', 'การขอคืนเงินเป็นไปตามกติกาของ App Store หรือ Google Play ที่ใช้ซื้อ',
    'เราเก็บช่วงอายุ เวลาที่ยินยอม และรายการซื้อ เพื่อให้บริการและตรวจสอบย้อนหลัง', 'ลบบัญชีแล้วเหรียญกับของที่ซื้อจะหายไปด้วย'] };
  // นับแบบเผื่อไว้ว่ายังไม่ถึงวันเกิดปีนี้  child = ยังเติมไม่ได้, teen = ต้องให้ผู้ปกครองยินยอม
  CP.ageBand = (born, year) => { const age = year - born - 1; return !Number.isInteger(born) || age < 0 || age > 110 ? null : age < CP.CONSENT.min ? 'child' : age < CP.CONSENT.adult ? 'teen' : 'adult'; };
  CP.consentOk = c => { c = obj(c); return c.v === CP.CONSENT.v && (c.age === 'adult' || (c.age === 'teen' && c.parent === true)); };
}
