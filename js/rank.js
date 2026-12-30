// แรงก์ผู้เล่นประจำซีซัน (หนึ่งเดือน เวลาไทย) คิดจากคะแนนที่เซิร์ฟเวอร์ตรวจแล้วเท่านั้น
// แต้มต่อครัว = คะแนนดีที่สุดของซีซันเทียบเหรียญที่สามของครัวนั้น  เดี่ยวได้สูงสุด 200 ทีมได้สูงสุด 50  รวมทุกครัวเป็นแต้มแรงก์
globalThis.CP = globalThis.CP || {};
CP.LEAGUE = [
  { name: 'ลูกมือ', at: 0 }, { name: 'ผู้ช่วยกุ๊ก', at: 100 }, { name: 'กุ๊ก', at: 250 }, { name: 'หัวหน้าเตา', at: 450 },
  { name: 'ซูเชฟ', at: 700 }, { name: 'เฮดเชฟ', at: 900 }, { name: 'เชฟตำนาน', at: 1100 },
];
CP.RANK_MAX = { solo: 200, team: 50 };
CP.rankGain = (kind, map, score) => { const M = CP.MAPS.find(m => m.id === map), top = CP.RANK_MAX[kind]; return M && top && score > 0 ? Math.min(top, Math.floor((kind === 'team' ? 50 : 100) * score / M.goals[2])) : 0; };
// แต้ม → { t: ขั้น 0-6, d: ขั้นย่อย 3-1 (0 = ขั้นสูงสุดไม่มีขั้นย่อย), name, next: แต้มที่ต้องถึงเพื่อเลื่อน, p: คืบหน้า 0-1 }
CP.rankOf = pts => {
  pts = Math.max(0, Math.floor(+pts || 0)); let t = 0; while (CP.LEAGUE[t + 1] && pts >= CP.LEAGUE[t + 1].at) t++; const R = CP.LEAGUE[t], N = CP.LEAGUE[t + 1];
  if (!N) return { t, d: 0, name: R.name, next: null, p: 1, pts };
  const w = N.at - R.at, cut = k => R.at + Math.ceil(w * k / 3), k = pts >= cut(2) ? 2 : pts >= cut(1) ? 1 : 0, a = k ? cut(k) : R.at, b = k === 2 ? N.at : cut(k + 1);
  return { t, d: 3 - k, name: `${R.name} ${['I', 'II', 'III'][2 - k]}`, next: b, p: (pts - a) / (b - a), pts };
};
