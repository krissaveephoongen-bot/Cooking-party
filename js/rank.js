// แรงก์ระบบดาวประจำซีซัน (หนึ่งเดือน เวลาไทย)  ดาวเปลี่ยนเฉพาะผลแข่งที่เซิร์ฟเวอร์ตรวจแล้ว หน้าเว็บกับเซิร์ฟเวอร์ใช้กติกาในไฟล์นี้ร่วมกัน
// เก็บเป็นจำนวนดาวรวมเลขเดียว: ขั้นย่อยละ 3 ดาว ขั้นใหญ่ละ 9 ดาว ตั้งแต่ 54 ดาวเป็นเชฟตำนาน สะสมต่อได้ไม่จำกัด
globalThis.CP = globalThis.CP || {};
CP.LEAGUE = ['ลูกมือ', 'ผู้ช่วยกุ๊ก', 'กุ๊ก', 'หัวหน้าเตา', 'ซูเชฟ', 'เฮดเชฟ', 'เชฟตำนาน'];
CP.STAR = { step: 3, tier: 9, top: 54, bot: 26, streak: 3, bonus: 36, pair: 3 }; // bot = เล่นกับบอทได้ถึงดาวสุดท้ายของขั้นกุ๊ก, bonus = โบนัสชนะติดกันใช้ก่อนถึงขั้นซูเชฟ, pair = คู่เดิมนับกี่ตาต่อวัน
// ดาวรวม → { t: ขั้น 0-6, d: ขั้นย่อย 3-1 (0 = ขั้นสูงสุดไม่มีขั้นย่อย), s: ดาวในขั้นย่อย, name, all }
CP.rankOf = stars => {
  const K = CP.STAR, all = Math.max(0, Math.floor(+stars || 0)); if (all >= K.top) return { t: 6, d: 0, s: all - K.top, name: CP.LEAGUE[6], all };
  const t = Math.floor(all / K.tier), d = 3 - Math.floor(all % K.tier / K.step); return { t, d, s: all % K.step, name: `${CP.LEAGUE[t]} ${['I', 'II', 'III'][d - 1]}`, all };
};
// ผลหนึ่งตา: win 1 ชนะ 0 เสมอ -1 แพ้, bot = อีกฝั่งไม่มีคนจริง, top = คะแนนสูงสุดในเกม 2 ต่อ 2, left = ออกกลางเกม (นับเป็นแพ้เสมอ), mate = เพื่อนร่วมทีมออก แพ้ไม่เสียดาว  → { stars, streak, why }
CP.rankStep = ({ stars, streak }, { win, bot, top, left, mate }) => {
  const K = CP.STAR; if (bot && stars > K.bot) return { stars, streak, why: 'bot' };
  if (left) return stars < K.tier ? { stars, streak: 0, why: 'safe' } : { stars: stars - 1, streak: 0, why: 'left' };
  if (win > 0) { const run = streak + 1, plus = run >= K.streak && stars < K.bonus ? 2 : 1, to = bot ? Math.min(K.bot, stars + plus) : stars + plus; return { stars: to, streak: run, why: to === stars ? 'cap' : plus > 1 && to - stars > 1 ? 'streak' : '' }; }
  if (!win) return { stars, streak: 0, why: '' };
  if (stars < K.tier) return { stars, streak: 0, why: 'safe' }; return top || mate ? { stars, streak: 0, why: top ? 'top' : 'mate' } : { stars: stars - 1, streak: 0, why: '' };
};
// ขึ้นซีซันใหม่ ลดหนึ่งขั้นใหญ่ต่อเดือน  เชฟตำนานเริ่มที่เฮดเชฟ III
CP.rankFade = (stars, months) => { for (; months > 0 && stars > 0; months--) stars = stars >= CP.STAR.top ? CP.STAR.top - CP.STAR.tier : Math.max(0, stars - CP.STAR.tier); return stars; };
CP.seasonOf = ms => { const d = new Date(ms + 7 * 36e5); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
