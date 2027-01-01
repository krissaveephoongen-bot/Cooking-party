// ซีซันพาส: หนึ่งซีซัน = หนึ่งเดือนเวลาไทย (เลขซีซันใน js/rank.js) ธีมเปลี่ยนทุกสองเดือน  หน้าเว็บกับเซิร์ฟเวอร์ใช้ไฟล์นี้ร่วมกัน
// เก็บ XP ที่เซิร์ฟเวอร์คิดเองเท่านั้น (ตาราง season_pass)  รับรางวัลแล้วได้เหรียญ ของแต่งตัว สัตว์เลี้ยง หรือกรอบโปร์ไฟล์เข้า wallets.own
globalThis.CP = globalThis.CP || {};
{
  const DAY = 864e5, TH = 7 * 36e5, monthOf = s => ((s % 12) + 12) % 12;
  /* ---------- ธีม ---------- c = สีประจำธีม (ใช้แต่งหัวหน้าจอ)  hat = ของแต่งตัวที่แถม  pet = สัตว์เลี้ยงที่เดินตาม */
  CP.THEMES = [
    { id: 'khom', name: 'ครัวโคมลอย', note: 'ไฟโคมลอยลอยข้ามหลังคาครัว ใครทำจานออกมาสวยก่อนได้โคมไปแขวน', c: ['#ff9a3c', '#e8432a'], frame: 'fire',
      hat: { id: 'lantern', name: 'หมวกโคมลอย', c: '#ff9a3c' }, pet: { id: 'khomduck', name: 'น้องเป็ดโคม', animal: 4, wear: '05000037' } },
    { id: 'songk', name: 'ครัวสงกรานต์', note: 'น้ำมะลิหกเลอะโต๊ะ แต่ดอกมะลิยังหอม ใส่มาทำขนมวันสงกรานต์', c: ['#36a3e6', '#7fe0c0'], frame: 'sea',
      hat: { id: 'jasmine', name: 'หมวกดอกมะลิ', c: '#fffaf0' }, pet: { id: 'maiflower', name: 'น้องกระต่ายมะลิ', animal: 3, wear: '08000009' } },
    { id: 'fruit', name: 'ครัวสวนผลไม้', note: 'ทุเรียนหล่นข้างครัว มะม่วงล้นเข่ง เลือกซับให้ไว', c: ['#7cc242', '#ffd23f'], frame: 'leaf',
      hat: { id: 'mango', name: 'หมวกมะม่วง', c: '#ffd23f' }, pet: { id: 'mango', name: 'น้องลิงมะม่วง', animal: 15, wear: '07000004' } },
    { id: 'rain', name: 'ครัวฝนแรก', note: 'ฝนตกทั้งวัน เตายังร้อนอยู่ ข้างครัวมีกบร้องรับซัมเมอร์', c: ['#5b7fd6', '#9fc9ff'], frame: 'sea',
      hat: { id: 'cloud', name: 'หมวกก้อนเมฆ', c: '#cfd8ea' }, pet: { id: 'rainfox', name: 'น้องจิ้งจอกฝน', animal: 8, wear: '09000002' } },
    { id: 'moon', name: 'ครัวไหว้พระจันทร์', note: 'แป้งขนมไหว้พระจันทร์ขึ้นรูปใหม่ทุกคืน ฟ้าใต้ครัวจะสว่าง', c: ['#ffc93a', '#c06f2a'], frame: 'gold',
      hat: { id: 'mooncake', name: 'หมวกขนมไหว้พระจันทร์', c: '#c06f2a' }, pet: { id: 'mooncat', name: 'น้องแมวพระจันทร์', animal: 0, wear: '06000002' } },
    { id: 'winter', name: 'ครัวหิมะปลายปี', note: 'หิมะลงถึงขอบครัว ซุปยังร้อนฟู่ แต่งตัวอุ่น ๆ มาช่วยกัน', c: ['#e23b30', '#fffaf0'], frame: 'gold',
      hat: { id: 'snow', name: 'หมวกหิมะแดง', c: '#e23b30' }, pet: { id: 'snowpenguin', name: 'น้องเพนกวินหิมะ', animal: 12, wear: '03000007' } },
  ];
  // ซีซันที่ 1 = มกราคม 2027 (เลขซีซัน = ปี*12 + เดือน 0-11)  ธีมเปลี่ยนทุกสองเดือน
  CP.SEASON0 = 2027 * 12;
  CP.seasonInfo = season => { const y = Math.floor(season / 12), m = monthOf(season), th = CP.themeOf(season), from = Date.UTC(y, m, 1) - TH, end = Date.UTC(y, m + 1, 1) - TH;
    return { season, no: season - CP.SEASON0 + 1, theme: th.id, name: th.name, note: th.note, c: th.c, from, end, weeks: Math.round((end - from) / (7 * DAY)) }; };
  CP.themeOf = season => CP.THEMES[Math.floor(monthOf(season) / 2)];
  /* ---------- XP ---------- สตาร์ตเกมจัดอันดับที่เซิร์ฟเวอร์ตรวจแล้วเท่านั้น */
  CP.PASS = { step: 60, tiers: 30, price: 700, xp: { win: 60, draw: 25, loss: 15, quest: 40, solo: 20 } };
  CP.passTier = xp => Math.min(CP.PASS.tiers, Math.floor(Math.max(0, +xp || 0) / CP.PASS.step));
  // รางวัลหนึ่งขั้น  track 'f' = ฟรี 'p' = พาสพรีเมียม  { coins } หรือ { wear: รหัสในตู้เสื้อผ้า } { pet } { frame }
  const F = { 3: { coins: 60 }, 6: { coins: 100 }, 9: { coins: 140 }, 12: { coins: 180 }, 15: { frame: 1 }, 18: { coins: 240 }, 21: { coins: 300 }, 24: { coins: 360 }, 27: { coins: 450 }, 20: { wear: 1 }, 30: { frame: 2 } };
  const P = { 1: { coins: 100 }, 2: { coins: 80 }, 4: { coins: 120 }, 5: { coins: 160 }, 7: { coins: 150 }, 8: { coins: 200 }, 10: { coins: 260 }, 11: { coins: 220 }, 13: { coins: 300 }, 14: { coins: 340 }, 16: { coins: 380 }, 17: { coins: 300 }, 19: { coins: 420 }, 22: { coins: 500 }, 23: { coins: 460 }, 25: { coins: 600 }, 26: { coins: 500 }, 28: { coins: 700 }, 29: { coins: 800 }, 30: { coins: 1200 }, 20: { pet: 1 } };
  CP.passReward = (season, tier, track) => {
    const t = Math.round(+tier), th = CP.themeOf(season), r = (track === 'p' ? P : F)[t]; if (!r || t < 1 || t > CP.PASS.tiers) return null;
    if (r.coins) return { coins: r.coins }; if (r.wear) return { wear: th.hat.id, name: th.hat.name };
    if (r.pet) return { pet: th.pet.id, name: th.pet.name }; if (r.frame) return { frame: r.frame === 1 ? th.frame : 'gold', name: r.frame === 1 ? 'กรอบธีมซีซัน' : 'กรอบทองคำซีซัน' }; return null;
  };
  // รางวัลเป็นรหัสใน wallets.own: w:หมวก... / pet:... / f:กรอบ
  CP.passKey = r => r.coins ? '' : r.wear ? 'w:hat.' + r.wear : r.pet ? 'pet:' + r.pet : r.frame ? 'f:' + r.frame : '';
  CP.passOwn = r => { const k = CP.passKey(r); return k ? { [k]: 1 } : {}; };
  // สัตว์เลี้ยงทั้งหมด (มีหมวกประจำตัว ใช้รหัสชุดเดิม)  ใช้ทั้งในพาสและตู้สัตว์เลี้ยง
  CP.PETS = CP.THEMES.map(th => ({ ...th.pet, theme: th.id, season: th.id }));
  CP.petOf = id => CP.PETS.find(p => p.id === id) || null;
}
