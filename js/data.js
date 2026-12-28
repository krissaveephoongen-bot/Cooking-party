// ข้อมูลเกม: วัตถุดิบ สูตรอาหาร ตัวละคร และด่าน — แก้ไขไฟล์นี้เพื่อเพิ่มเนื้อหาใหม่
globalThis.CP = globalThis.CP || {};
{
  CP.TEAMS = [
    { name: 'ทีมพริก', color: '#ea3b2e', dark: '#a81f18' },
    { name: 'ทีมอัญชัน', color: '#3d52e0', dark: '#2633a0' },
  ];

  // chop = ต้องสับก่อน, cook = ต้องขึ้นเตา
  CP.INGS = {
    lettuce: { name: 'ผักกาด', chop: true },
    tomato: { name: 'มะเขือเทศ', chop: true },
    meat: { name: 'เนื้อ', chop: true, cook: true },
    shrimp: { name: 'กุ้ง', cook: true },
    rice: { name: 'ข้าว', cook: true, verb: 'หุง' },
    bun: { name: 'ขนมปัง' },
    dough: { name: 'แป้ง', cook: true, verb: 'อบ' },
    cheese: { name: 'ชีส' },
    octopus: { name: 'ปลาหมึก', chop: true, cook: true },
    nori: { name: 'สาหร่าย' },
    papaya: { name: 'มะละกอ', chop: true },
  };

  // คะแนน = ของ×10 + สับ×10 + ขึ้นเตา×15 + โบนัส (3 อย่าง +15, 4 อย่าง +35) ภาพมาจาก id เดียวกันใน js/menu.js
  // เพิ่มเมนูใหม่ให้ต่อท้าย เพราะโหมดออนไลน์อ้างด้วยลำดับ และจานหนึ่งใส่ได้ไม่เกิน 4 อย่าง
  CP.RECIPES = [
    { id: 'salad', name: 'สลัดสวนหลังบ้าน', need: ['lettuce', 'tomato'], pts: 40 },
    { id: 'shrimprice', name: 'ข้าวหน้ากุ้ง', need: ['rice', 'shrimp'], pts: 50 },
    { id: 'steakrice', name: 'ข้าวหน้าเนื้อ', need: ['rice', 'meat'], pts: 60 },
    { id: 'burger', name: 'เบอร์เกอร์อุ้งเท้า', need: ['bun', 'meat', 'lettuce'], pts: 80 },
    { id: 'yum', name: 'ยำกุ้งแซ่บ', need: ['shrimp', 'tomato', 'lettuce'], pts: 80 },
    { id: 'tomatotoast', name: 'ขนมปังหน้ามะเขือเทศ', need: ['bun', 'tomato'], pts: 30 },
    { id: 'shrimproll', name: 'ขนมปังไส้กุ้ง', need: ['bun', 'shrimp'], pts: 35 },
    { id: 'slider', name: 'เบอร์เกอร์เนื้อล้วน', need: ['bun', 'meat'], pts: 45 },
    { id: 'shrimpskewer', name: 'กุ้งเสียบไม้มะเขือเทศ', need: ['shrimp', 'tomato'], pts: 45 },
    { id: 'veggieburger', name: 'เบอร์เกอร์สวนผัก', need: ['bun', 'lettuce', 'tomato'], pts: 65 },
    { id: 'shrimpburger', name: 'เบอร์เกอร์กุ้ง', need: ['bun', 'shrimp', 'lettuce'], pts: 70 },
    { id: 'beefsalad', name: 'สลัดเนื้อย่าง', need: ['meat', 'tomato', 'lettuce'], pts: 90 },
    { id: 'mixskewer', name: 'ไม้ย่างรวมมิตร', need: ['meat', 'shrimp', 'tomato'], pts: 95 },
    { id: 'beeftomatorice', name: 'ข้าวราดเนื้อมะเขือเทศ', need: ['rice', 'meat', 'tomato'], pts: 95 },
    { id: 'riceburger', name: 'เบอร์เกอร์ข้าว', need: ['rice', 'meat', 'lettuce'], pts: 95 },
    { id: 'twinrice', name: 'ข้าวหน้าบกทะเล', need: ['rice', 'meat', 'shrimp'], pts: 100 },
    { id: 'shrimpfullrice', name: 'ข้าวหน้ากุ้งสวนผัก', need: ['rice', 'shrimp', 'tomato', 'lettuce'], pts: 125 },
    { id: 'bigburger', name: 'เบอร์เกอร์จัดเต็ม', need: ['bun', 'meat', 'tomato', 'lettuce'], pts: 120 },
    { id: 'towerburger', name: 'เบอร์เกอร์หอคอย', need: ['bun', 'meat', 'shrimp', 'lettuce'], pts: 125 },
    { id: 'grandsalad', name: 'สลัดจานยักษ์', need: ['meat', 'shrimp', 'tomato', 'lettuce'], pts: 135 },
    { id: 'pizza', name: 'พิซซ่ามาร์เกริต้า', need: ['dough', 'cheese', 'tomato'], pts: 70 },
    { id: 'takoyaki', name: 'ทาโกะยากิ', need: ['dough', 'octopus'], pts: 60 },
    { id: 'sushi', name: 'ซูชิหน้ากุ้ง', need: ['rice', 'nori', 'shrimp'], pts: 75 },
    { id: 'teppan', name: 'เทปันยากิบกทะเล', need: ['meat', 'shrimp', 'lettuce'], pts: 95 },
    { id: 'somtam', name: 'ส้มตำกุ้งสด', need: ['papaya', 'tomato', 'shrimp'], pts: 80 },
  ];
  CP.orderTime = r => r.need.length > 3 ? 110 : 85; // วินาทีก่อนออร์เดอร์หมดอายุ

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

  // # เคาน์เตอร์  C เขียง  S เตา  P จาน  D ช่องเสิร์ฟ  T ถังขยะ  . พื้น  ~ น้ำ
  // l ผักกาด  t มะเขือเทศ  m เนื้อ  s กุ้ง  r ข้าว  b ขนมปัง  d แป้ง  c ชีส  o ปลาหมึก  n สาหร่าย  p มะละกอ
  CP.CRATES = { l: 'lettuce', t: 'tomato', m: 'meat', s: 'shrimp', r: 'rice', b: 'bun', d: 'dough', c: 'cheese', o: 'octopus', n: 'nori', p: 'papaya' };
  CP.MAPS = [
    {
      id: 'island', name: 'เกาะมะพร้าว', note: 'วัตถุดิบกองกลางเกาะและริมหาดใช้ร่วมกัน แย่งกันเอาเอง', grip: 13,
      grid: [
        '##CC#P..o..P#CC##',
        '#...............#',
        'S.......l.......S',
        'S.......t.......S',
        '#.......b.......#',
        'D...............D',
        '#.......m.......#',
        'S.......s.......S',
        'T.......r.......T',
        '.................',
        '~..##dcnpncd##..~',
      ],
    },
    {
      id: 'market', name: 'ตลาดน้ำ', note: 'เนื้อกับกุ้งอยู่กลางคลอง ระวังโดนผลักตกสะพาน', grip: 13,
      grid: [
        '#CC#Pdc~~~cdP#CC#',
        '#......~~~......#',
        'S...............S',
        'S...............S',
        '#..l...~m~...l..#',
        'D..t...~~~...t..D',
        '#..b...~s~...b..#',
        'S...............S',
        'S...............S',
        'T..r...~~~...r..T',
        '~..#npo~~~opn#..~',
      ],
    },
    {
      id: 'ice', name: 'ลานน้ำแข็ง', note: 'พื้นลื่น พุ่งแรงไปมีสิทธิ์ไถลลงทะเล', grip: 3.6,
      grid: [
        '~~#CC#PdcdP#CC#~~',
        '~...............~',
        'S..l....m....l..S',
        'S..t.........t..S',
        '#.....~~.~~.....#',
        'D.....~~s~~.....D',
        '#.....~~o~~.....#',
        'S..b.........b..S',
        'T..r....m....r..T',
        '~...............~',
        '~~##np~~~~~pn##~~',
      ],
    },
  ];
  CP.LEVELS = [
    { name: 'ชิลล์', speed: 0.72, think: 0.75, fight: 0.12 },
    { name: 'ปกติ', speed: 0.86, think: 0.38, fight: 0.35 },
    { name: 'เชฟโหด', speed: 1.0, think: 0.12, fight: 0.6 },
  ];
}
