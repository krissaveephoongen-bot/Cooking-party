// ไอคอนทั้งเกม เรียกด้วย <use href="#i-ชื่อ"/> หรือ CP.ico('ชื่อ')  โหลดก่อนไฟล์อื่น
// ของจริงเป็นภาพ 3D เรนเดอร์ไว้แล้วใน art/ui/ico (แก้โมเดลที่ tools/icons3d.py)  ลูกศรกับปุ่มควบคุมเป็นเส้น ใช้ currentColor ตามสีปุ่ม
globalThis.CP = globalThis.CP || {};
CP.url = p => { const h = (globalThis.FILES || {})[p]; return h ? p + '?v=' + h : p; }; // บนเว็บจริงต่อท้ายด้วยรหัสของเนื้อไฟล์ (tools/build.js) เครื่องจึงจำไฟล์ได้ถาวร ไฟล์ไหนเปลี่ยนรหัสก็เปลี่ยน
{
  const CUR = 'currentColor', P = (d, c, w) => `<path d="${d}" fill="${c}" stroke="${c}" stroke-width="${w}"/>`, L = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`, R = (x, y, w, h, r, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="none"/>`;
  const I = { // ปุ่มควบคุม
    back: L('M20 7 11 16l9 9', CUR, 4.6), next: L('M12 7l9 9-9 9', CUR, 4.6), pause: R(7.5, 6, 6, 20, 2.6, CUR) + R(18.500, 6, 6, 20, 2.6, CUR), check: L('M7 17l6 6L25 9.500', CUR, 4.8),
    full: L('M5.500 12V5.500H12M20 5.500h6.500V12M26.500 20v6.500H20M12 26.500H5.500V20', CUR, 4), small: L('M12 5.500V12H5.500M26.500 12H20V5.500M20 26.500V20h6.500M5.500 20H12v6.500', CUR, 4),
    redo: L('M8.500 10.500A10 10 0 1 1 6 17', CUR, 4) + P('M5.500 4.500v8.500h8.500z', CUR, 2), turn: L('M7 19C1.500 14 7 8 16 8s14.500 5.500 10 10c-1.800 1.800-4.600 2.900-8 3.400', CUR, 3.4) + P('M18.500 16.500v9.500l-7-4.500z', CUR, 2),
    chef: '<path fill="currentColor" d="M6.500 1.500 12 5q4-1 8 0l5.500-3.500q1.800 5 1.300 9.500 0 6-6.300 7.300h-9Q5.200 17 5.200 11q-.500-4.500 1.300-9.500zM9.500 20q6.500 2 13 0 4.500 4 4 10.500h-21Q5 24 9.500 20z"/>', // เงาร่างตัวละคร บอกจำนวนคนต่อทีม
    pals: '<path fill="#f2a35c" stroke="#4a2a1e" stroke-width="1.500" d="M14.500 8.500l2.500 3q3-.7 6 0l2.500-3q1.700 4 1.200 7.500.300 5-6.700 5.500-7-.500-6.700-5.500-.500-3.500 1.200-7.500zM11.500 29q.500-6.500 8.500-6.500t8.500 6.500z"/><path fill="#fffaf0" stroke="#4a2a1e" stroke-width="1.500" d="M5 5.500l3 2.700q3-.8 6 0l3-2.700q1.700 4 1.200 7.500.300 5.500-7.200 6-7.500-.500-7.200-6Q3.300 9.500 5 5.500zM2 29q.500-8 9-8t9 8z"/><circle cx="8.300" cy="13" r="1.200" fill="#4a2a1e"/><circle cx="13.700" cy="13" r="1.200" fill="#4a2a1e"/>', // เพื่อน
    swap: L('M6 11.500h14M26 21.500H12', CUR, 4) + P('M20 6.500l6.500 5-6.500 5zM12 16.500l-6.500 5 6.500 5z', CUR, 2),
    smile: '<circle cx="16" cy="16" r="12.500" fill="#ffd23c" stroke="#7a4a12" stroke-width="1.600"/><circle cx="11.500" cy="13" r="2" fill="#4a2a1e"/><circle cx="20.500" cy="13" r="2" fill="#4a2a1e"/>' + P('M9 17.500q7 2.500 14 0q-1 7-7 7t-7-7z', '#8a2430', 1) + P('M12.800 22.800q3.200-2 6.400 0q-3.200 2.800-6.400 0z', '#ff8585', 0.6),
    mic: R(11.500, 3.500, 9, 16, 4.5, CUR) + L('M7 15.500a9 9 0 0 0 18 0M16 24.500v4M11.500 28.500h9', CUR, 3),
    micoff: R(11.500, 3.500, 9, 16, 4.5, CUR) + L('M7 15.500a9 9 0 0 0 18 0M16 24.500v4M11.500 28.500h9', CUR, 3) + L('M5 4.500 27 27', '#fffaf0', 6.4) + L('M5 4.500 27 27', '#ea3b2e', 3.4),
    ear: P('M5 12.500h5l6.500-5.500v18L10 19.500H5z', CUR, 2) + L('M21 11.500q3.500 4.500 0 9M25 8q6 8 0 16', CUR, 3), mute: P('M5 12.500h5l6.500-5.500v18L10 19.500H5z', CUR, 2) + L('M21 12l7 8M28 12l-7 8', '#ea3b2e', 3.4),
    prank: '<circle cx="16" cy="16" r="12.500" fill="#ffd23c" stroke="#7a4a12" stroke-width="1.600"/>' + L('M8.500 12.500q3-3 6 0', '#4a2a1e', 2.4) + '<circle cx="21" cy="12.500" r="2.100" fill="#4a2a1e"/>' + P('M9 18q7 3.500 14 0q-1 7.500-7 7.500t-7-7.500z', '#8a2430', 1) + P('M13.500 22q3-1.500 5.500 0v4q-2.700 3-5.500 0z', '#ff8585', 1), // หน้าทะเล้นแลบลิ้น
  };
  CP.PICS = ['grab', 'put', 'knife', 'pan', 'dash', 'throw', 'view', 'cup', 'me', 'page', 'lock', 'hammer', 'gear', 'dice', 'copy', 'exit', 'home', 'shop', 'wear', 'wave', 'help', 'star', 'stud', 'mail', 'gift',
    'boil', 'stir', 'curry', 'fry', 'grill', 'dessert', 'set', 'steam', 'bake', 'blend', // วิธีทำอาหาร
    'paw', 'rename', 'guard', 'pouch', 'fast', 'many', 'queue', 'clean', 'batch', 'hurry', 'storm', 'feast', 'recipe', 'up']; // ป้ายโจทย์
  CP.DISHPICS = ['friedeggs', 'friedchicken', 'tomyum', 'clearsoup', 'friedrice', 'kale', 'teppan', 'redcurry', 'greencurry', 'porkfry', 'tempura', 'takoyaki', 'mooping', 'bbqshrimp', 'pizza', 'mangorice', 'pudding', 'sushi', 'somtam', 'baopork', 'hakao', 'steamegg', 'steamfish', 'shrimppizza', 'eggtart', 'berrycake', 'mangoshake', 'berryshake', 'cocoshake', 'twinshake', 'ramen', 'padthai', 'spaghetti', 'bibimbap', 'okonomiyaki', 'omeletrice', 'grillsquid', 'grillfish', 'homok', 'khaosoi', 'crepe', 'donburi', 'drunken', 'macaroni', 'seastew', 'meatball', 'cheeserice']; // จานที่มีภาพปั้นพิเศษใน art/ui/food (tools/food3d.py) จานอื่นใช้ภาพจากโมเดลในเกม
  CP.dishPic = key => key.startsWith('plate:') && CP.DISHPICS.includes(key.slice(6)) ? CP.url(`art/ui/food/${key.slice(6)}.webp`) : '';
  // ภาพไอคอนรวมอยู่แผ่นเดียว art/ui/icons.webp (tools/atlas.py) แต่ละช่อง 264 จุด ขอบโปร่ง 4 จุด
  CP.PICS.forEach((n, i) => { I[n] = `<svg width="32" height="32" viewBox="${i % 7 * 264 + 4} ${(i / 7 | 0) * 264 + 4} 256 256"><image href="${CP.url('art/ui/icons.webp')}" width="1848" height="1848"/></svg>`; });
  CP.ICONS = Object.keys(I);
  CP.ico = (n, c = '') => `<svg class="em ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`; // ไอคอนในบรรทัดตัวหนังสือ
  CP.JOBICON = { page: 'recipe', set: 'many' }; // ชื่อโจทย์ที่ซ้ำกับชื่อวิธีทำอาหาร
  if (globalThis.document) document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(I).map(([k, s]) => `<symbol id="i-${k}" viewBox="0 0 32 32">${s}</symbol>`).join('')}</defs></svg>`);
}
