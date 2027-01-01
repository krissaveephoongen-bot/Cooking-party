// ระบบแฟชั่น: รายการของแต่งตัว และรหัสชุด (โมเดล 3D อยู่ที่ js/wardrobe.js)
// รหัสชุด = 8 ตัวอักษรฐาน 36: [หมวก แว่น ชุด หลัง] + [สีของแต่ละช่อง] ส่งในห้องออนไลน์ได้ทั้งก้อน
globalThis.CP = globalThis.CP || {};
{
  // ได้มาจากไหน: need = เหรียญรวมจากโหมดเล่นอิสระ, cost = ตัดด้วยกระดุม, by = อีเวนต์, ไม่มีสักอย่าง = ติดตู้มาแต่แรก  c = สีเดิม
  // ลำดับในรายการเป็นรหัสชุดที่บันทึกไว้แล้ว เพิ่มชิ้นใหม่ให้ต่อท้ายเท่านั้น
  const WEAR = CP.WEAR = [
    { id: 'hat', name: 'หมวก', items: [
      { id: 'own', name: 'ประจำตัว', fixed: true }, { id: 'none', name: 'ไม่ใส่', fixed: true }, { id: 'beret', name: 'เบเรต์', c: '#d8342c' }, { id: 'cap', name: 'หมวกแก๊ป', c: '#2f8fe0' }, { id: 'beanie', name: 'ไหมพรม', c: '#ff8a3d' }, { id: 'straw', name: 'หมวกฟาง', c: '#e9bd62' },
      { id: 'party', name: 'ปาร์ตี้', c: '#ff6fa5' }, { id: 'sprout', name: 'ต้นอ่อน', c: '#5fbf3f' }, { id: 'flowers', name: 'มงกุฎดอกไม้', c: '#ff8fb8' }, { id: 'cowboy', name: 'คาวบอย', c: '#9a5b2c', need: 2 }, { id: 'wizard', name: 'พ่อมด', c: '#5b3fc0', need: 6 }, { id: 'crown', name: 'มงกุฎทอง', c: '#ffc62e', need: 12 },
      { id: 'bandana', name: 'ผ้าโพกหัว', c: '#d8342c', cost: 15 }, { id: 'ngob', name: 'งอบ', c: '#dcb368', cost: 40 }, { id: 'egg', name: 'หมวกไข่ดาว', c: '#ffb21e', cost: 90 }, { id: 'cake', name: 'หมวกเค้กปีใหม่', c: '#ff9ec4', by: 'ny' }, { id: 'fez', name: 'หมวกงานวัด', c: '#e8432a', by: 'd' },
      { id: 'lantern', name: 'หมวกโคมลอย', c: '#ff9a3c', sp: 'khom' }, { id: 'jasmine', name: 'หมวกดอกมะลิ', c: '#fffaf0', sp: 'songk' }, { id: 'mango', name: 'หมวกมะม่วง', c: '#ffd23f', sp: 'fruit' },
      { id: 'cloud', name: 'หมวกก้อนเมฆ', c: '#cfd8ea', sp: 'rain' }, { id: 'mooncake', name: 'หมวกขนมไหว้พระจันทร์', c: '#c06f2a', sp: 'moon' }, { id: 'snow', name: 'หมวกหิมะแดง', c: '#e23b30', sp: 'winter' }] },
    { id: 'face', name: 'แว่น', items: [
      { id: 'none', name: 'ไม่ใส่', fixed: true }, { id: 'round', name: 'แว่นกลม', c: '#3a2a22' }, { id: 'shades', name: 'แว่นดำ', c: '#1c1a22' }, { id: 'heart', name: 'แว่นหัวใจ', c: '#ff4f7d' }, { id: 'goggles', name: 'แว่นว่ายน้ำ', c: '#2aa7c9' }, { id: 'star', name: 'แว่นดาว', c: '#ffc62e', need: 4 },
      { id: 'half', name: 'แว่นครึ่งกรอบ', c: '#6b3a22', cost: 15 }, { id: 'cateye', name: 'แว่นตาแมว', c: '#d8342c', cost: 40 }, { id: 'bloom', name: 'แว่นดอกไม้', c: '#ff8fb8', cost: 90 }, { id: 'mask', name: 'หน้ากากงานเลี้ยง', c: '#5b3fc0', cost: 160 }] },
    { id: 'body', name: 'ชุด', items: [
      { id: 'none', name: 'ไม่ใส่', fixed: true }, { id: 'apron', name: 'ผ้ากันเปื้อน', c: '#fffaf0' }, { id: 'tee', name: 'เสื้อลายทาง', c: '#2f6fd0' }, { id: 'hawaii', name: 'เสื้อฮาวาย', c: '#18a7a0' }, { id: 'overalls', name: 'เอี๊ยมยีน', c: '#3f6fae' }, { id: 'pakama', name: 'ผ้าขาวม้า', c: '#c9302c' },
      { id: 'jacket', name: 'เสื้อเชฟ', c: '#fffaf0' }, { id: 'tutu', name: 'กระโปรงฟู', c: '#ff9ec4' }, { id: 'tux', name: 'ทักซิโด้', c: '#26232d', need: 8 },
      { id: 'scarf', name: 'ผ้าพันคอ', c: '#fffaf0', cost: 15 }, { id: 'happi', name: 'เสื้อฮัปปิ', c: '#2f55b8', cost: 40 }, { id: 'thai', name: 'ชุดไทย', c: '#8a5bd6', cost: 90 }, { id: 'gala', name: 'เสื้อเชฟราตรี', c: '#262a5e', cost: 160 }] },
    { id: 'back', name: 'ติดหลัง', items: [
      { id: 'none', name: 'ไม่ใส่', fixed: true }, { id: 'pack', name: 'เป้', c: '#e8703a' }, { id: 'cape', name: 'ผ้าคลุม', c: '#e0322b' }, { id: 'shell', name: 'กระดองเต่า', c: '#4f9a4a' }, { id: 'angel', name: 'ปีกนางฟ้า', c: '#ffffff', need: 5 }, { id: 'fly', name: 'ปีกผีเสื้อ', c: '#ff8a2e', need: 10 },
      { id: 'balloon', name: 'ลูกโป่ง', c: '#e23b30', cost: 15 }, { id: 'wok', name: 'กระทะคู่ใจ', c: '#3a3a44', cost: 40 }, { id: 'rocket', name: 'จรวดครัว', c: '#e23b30', cost: 90 }, { id: 'dragon', name: 'ปีกมังกร', c: '#2f9e6a', cost: 160 }] },
  ];
  // สี 0 = สีเดิมของชิ้นนั้น
  const TINTS = CP.TINTS = [['', 'สีเดิม'], ['#e23b30', 'แดง'], ['#ff8f2b', 'ส้ม'], ['#ffd23f', 'เหลือง'], ['#4fae4a', 'เขียว'], ['#36a3e6', 'ฟ้า'], ['#3d52e0', 'น้ำเงิน'], ['#8a5bd6', 'ม่วง'], ['#ff8fb8', 'ชมพู'], ['#fffaf0', 'ขาว'], ['#2f2a35', 'ดำ']];
  // ระดับชุด: ของเดิมดูจากเหรียญที่ต้องใช้ ของใหม่ดูจากราคากระดุม ของอีเวนต์เป็น S+
  CP.RANKS = ['B', 'A', 'S', 'S+']; CP.wearRank = it => it.by || it.sp ? 3 : it.cost ? (it.cost < 40 ? 0 : it.cost < 90 ? 1 : it.cost < 160 ? 2 : 3) : !it.need ? 0 : it.need < 6 ? 1 : it.need < 10 ? 2 : 3;
  // ของจากซีซันพาส: มีเมื่อ wallets.own มีรหัส w:ช่อง.ชื่อ  (CP.spWear เติมจาก js/account.js ตอนรับสถานะจากเซิร์ฟเวอร์)
  CP.spWear = CP.spWear || {}; CP.spHas = (k, it) => !!CP.spWear[k + '.' + it.id];
  const PLAIN = CP.PLAIN = '00000000';
  // แปลงรหัส (อาจมาจากเครื่องอื่น) เป็นเลขที่ใช้ได้แน่นอน
  const parse = CP.wearParse = s => { s = typeof s === 'string' && s.length === 8 ? s : PLAIN; return Array.from({ length: 8 }, (_, i) => { const n = parseInt(s[i], 36), max = i < 4 ? WEAR[i].items.length : TINTS.length; return n >= 0 && n < max ? n : 0; }); };
  CP.wearCode = a => parse(a.map(n => n.toString(36)).join('')).map(n => n.toString(36)).join('');
  // has(ช่อง, ลำดับ) บอกว่ามีชิ้นนั้นหรือยัง  ไม่ส่งมาก็ใช้เฉพาะของติดตู้
  CP.wearRoll = (has = (k, i) => { const it = WEAR[k].items[i]; return !(it.need || it.cost || it.by); }, rnd = Math.random) => { const any = n => Math.floor(rnd() * n); return CP.wearCode([...WEAR.map((c, k) => { const ok = c.items.map((it, i) => i).filter(i => has(k, i)); return ok[any(ok.length)]; }), ...WEAR.map(() => any(TINTS.length))]); };
}
