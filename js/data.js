// ข้อมูลเกม: วัตถุดิบ สูตรอาหาร ตัวละคร และด่าน — แก้ไขไฟล์นี้เพื่อเพิ่มเนื้อหาใหม่
globalThis.CP = globalThis.CP || {};
{
  CP.TEAMS = [
    { name: 'ทีมพริก', color: '#ea3b2e', dark: '#a81f18' },
    { name: 'ทีมอัญชัน', color: '#3d52e0', dark: '#2633a0' },
  ];

  // chop = ต้องสับก่อนใส่เตา
  CP.INGS = {
    lettuce: { name: 'ผัก', chop: true },
    tomato: { name: 'มะเขือเทศ', chop: true },
    meat: { name: 'หมู', chop: true },
    shrimp: { name: 'กุ้ง' },
    rice: { name: 'ข้าว' },
    coconut: { name: 'มะพร้าว', chop: true },
    mango: { name: 'มะม่วง', chop: true },
    dough: { name: 'แป้ง' },
    cheese: { name: 'ชีส' },
    octopus: { name: 'ปลาหมึก', chop: true },
    nori: { name: 'สาหร่าย' },
    papaya: { name: 'มะละกอ', chop: true },
  };

  // วิธีทำอาหาร สถานีละ 1 วิธี: time = วินาทีที่ใช้ถ้าปล่อยให้ทำเอง, verb = ท่าที่กดค้างเพื่อเร่ง, cold = ไม่ใช้ไฟ, keep = เสร็จแล้ววางทิ้งไว้ได้ไม่เสีย
  CP.METHODS = {
    boil: { name: 'ต้ม', tool: 'หม้อต้ม', verb: 'คนหม้อ', time: 9, color: '#1f6fb0', base: '#cfeaf2' },
    stir: { name: 'ผัด', tool: 'กระทะ', verb: 'ผัด', time: 8, color: '#b85410' },
    curry: { name: 'แกง', tool: 'หม้อแกง', verb: 'เคี่ยว', time: 11, color: '#b02a22', base: '#fbf3e0' },
    fry: { name: 'ทอด', tool: 'หม้อทอด', verb: 'เขย่า', time: 8, color: '#8f6500', base: '#eaa722' },
    grill: { name: 'ย่าง', tool: 'เตาย่าง', verb: 'พลิก', time: 9, color: '#5a4038' },
    dessert: { name: 'ของหวาน', tool: 'ชามขนม', verb: 'ตีครีม', time: 8, color: '#bf3f7c', base: '#fff3ea', cold: true },
    set: { name: 'จัดจาน', tool: 'โต๊ะจัดจาน', verb: 'จัดเรียง', time: 6, color: '#2a7550', cold: true, keep: true },
  };

  // m = วิธีทำ, sauce = สีน้ำซุป/น้ำแกงตอนเสร็จ (ห้ามให้สูตรหนึ่งเป็นส่วนย่อยของอีกสูตรในวิธีเดียวกัน)
  CP.RECIPES = [
    { id: 'tomyum', m: 'boil', name: 'ต้มยำกุ้ง', need: ['shrimp', 'tomato'], pts: 60, sauce: '#e86a2c' },
    { id: 'clearsoup', m: 'boil', name: 'ต้มจืดหมูสับ', need: ['meat', 'lettuce'], pts: 70, sauce: '#ecdfa6' },
    { id: 'friedrice', m: 'stir', name: 'ข้าวผัดกุ้ง', need: ['rice', 'shrimp'], pts: 50 },
    { id: 'kale', m: 'stir', name: 'ผัดผักหมูกรอบ', need: ['lettuce', 'meat'], pts: 70 },
    { id: 'teppan', m: 'stir', name: 'เทปันยากิบกทะเล', need: ['meat', 'shrimp', 'tomato'], pts: 100 },
    { id: 'redcurry', m: 'curry', name: 'แกงแดงกุ้ง', need: ['coconut', 'shrimp', 'tomato'], pts: 90, sauce: '#dd5a2b' },
    { id: 'greencurry', m: 'curry', name: 'แกงเขียวหวานหมู', need: ['coconut', 'meat', 'lettuce'], pts: 110, sauce: '#93b44e' },
    { id: 'porkfry', m: 'fry', name: 'หมูทอดกระเทียม', need: ['meat'], pts: 40 },
    { id: 'tempura', m: 'fry', name: 'กุ้งชุบแป้งทอด', need: ['shrimp', 'lettuce'], pts: 60 },
    { id: 'takoyaki', m: 'fry', name: 'ทาโกะยากิ', need: ['dough', 'octopus'], pts: 60 },
    { id: 'mooping', m: 'grill', name: 'หมูปิ้งนมสด', need: ['meat'], pts: 40 },
    { id: 'bbqshrimp', m: 'grill', name: 'กุ้งย่างเสียบไม้', need: ['shrimp', 'tomato'], pts: 60 },
    { id: 'pizza', m: 'grill', name: 'พิซซ่ามาร์เกริต้า', need: ['dough', 'cheese', 'tomato'], pts: 80 },
    { id: 'mangorice', m: 'dessert', name: 'ข้าวเหนียวมะม่วง', need: ['rice', 'mango'], pts: 60, sauce: '#fffaf0' },
    { id: 'pudding', m: 'dessert', name: 'พุดดิ้งมะม่วงกะทิ', need: ['coconut', 'mango'], pts: 70, sauce: '#ffcf57' },
    { id: 'sushi', m: 'set', name: 'ซูชิหน้ากุ้ง', need: ['rice', 'nori', 'shrimp'], pts: 70 },
    { id: 'somtam', m: 'set', name: 'ส้มตำกุ้งสด', need: ['papaya', 'tomato', 'shrimp'], pts: 90 },
  ];

  // speed = วิ่ง, power = แรงพุ่งชน, chef = ความเร็วสับ
  CP.ANIMALS = [
    { id: 'cat', name: 'ส้มจี๊ด', kind: 'แมวส้ม', speed: 1.06, power: 0.95, chef: 1.0 },
    { id: 'shiba', name: 'ชิบุ', kind: 'ชิบะ', speed: 1.0, power: 1.0, chef: 1.0 },
    { id: 'panda', name: 'ปันปัน', kind: 'แพนด้า', speed: 0.94, power: 1.15, chef: 1.0 },
    { id: 'rabbit', name: 'ปุยฝ้าย', kind: 'กระต่าย', speed: 1.12, power: 0.8, chef: 1.0 },
    { id: 'duck', name: 'ก้าบก้าบ', kind: 'เป็ด', speed: 1.0, power: 0.85, chef: 1.25 },
    { id: 'croc', name: 'เข้โข่ง', kind: 'จระเข้', speed: 0.96, power: 1.2, chef: 0.9 },
    { id: 'capy', name: 'บาร่า', kind: 'คาปิบารา', speed: 0.93, power: 0.95, chef: 1.3 },
    { id: 'elephant', name: 'ตุ้ยนุ้ย', kind: 'ช้าง', speed: 0.88, power: 1.35, chef: 0.95 },
  ];

  // # เคาน์เตอร์  C เขียง  P จาน  D ช่องเสิร์ฟ  T ถังขยะ  . พื้น  ~ น้ำ
  // 1 ต้ม  2 ผัด  3 แกง  4 ทอด  5 ย่าง  6 ของหวาน  7 จัดจาน
  // l ผัก  t มะเขือเทศ  m หมู  s กุ้ง  r ข้าว  c มะพร้าว  g มะม่วง
  // d แป้ง  e ชีส  o ปลาหมึก  n สาหร่าย  p มะละกอ
  CP.CRATES = { l: 'lettuce', t: 'tomato', m: 'meat', s: 'shrimp', r: 'rice', c: 'coconut', g: 'mango', d: 'dough', e: 'cheese', o: 'octopus', n: 'nori', p: 'papaya' };
  CP.MAPS = [
    {
      id: 'island', name: 'เกาะมะพร้าว', note: 'วัตถุดิบกองกลางเกาะและริมหาด แย่งกันเอาเอง', grip: 13,
      grid: [
        '##CC#P..g..P#CC##',
        '1...............1',
        '2.......l.......2',
        '3.......t.......3',
        '7.......r.......7',
        'D...............D',
        '#.......m.......#',
        '4.......s.......4',
        '5.......c.......5',
        '6...............6',
        '~T.ndep.o.pedn.T~',
      ],
    },
    {
      id: 'market', name: 'ตลาดน้ำ', note: 'หมูกับกุ้งอยู่กลางคลอง ระวังโดนผลักตกสะพาน', grip: 13,
      grid: [
        '#CC#Pde~~~edP#CC#',
        '1......~~~......1',
        '2...............2',
        '3...............3',
        '7..l...~m~...l..7',
        'D..t...~~~...t..D',
        '#..r...~s~...r..#',
        '4...............4',
        '5...............5',
        '6..c...~~~...c..6',
        '~T.pgno~~~ongp.T~',
      ],
    },
    {
      id: 'ice', name: 'ลานน้ำแข็ง', note: 'พื้นลื่น พุ่งแรงไปมีสิทธิ์ไถลลงทะเล', grip: 3.6,
      grid: [
        '~~PCCnpdedpnCCP~~',
        '7...............7',
        '1..l....m....l..1',
        '2..t.........t..2',
        '3.....~~.~~.....3',
        'D.....~~s~~.....D',
        '4.....~~.~~.....4',
        '5..r.........r..5',
        '6..c...gog...c..6',
        '~...............~',
        '~~T#..~~~~~..#T~~',
      ],
    },
  ];
  CP.LEVELS = [
    { name: 'ชิลล์', speed: 0.72, think: 0.75, fight: 0.12 },
    { name: 'ปกติ', speed: 0.86, think: 0.38, fight: 0.35 },
    { name: 'เชฟโหด', speed: 1.0, think: 0.12, fight: 0.6 },
  ];
}
