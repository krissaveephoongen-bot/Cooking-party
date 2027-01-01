// ข้อมูลเกม: วัตถุดิบ สูตรอาหาร ตัวละคร และด่าน — แก้ไขไฟล์นี้เพื่อเพิ่มเนื้อหาใหม่
globalThis.CP = globalThis.CP || {};
{
  CP.TEAMS = [
    { name: 'ทีมพริก', color: '#ea3b2e', dark: '#a81f18' },
    { name: 'ทีมอัญชัน', color: '#3d52e0', dark: '#2633a0' },
  ];

  // chop = ต้องเตรียมบนเขียงก่อนใส่เตา verb = ท่าที่ใช้ (ไม่ระบุ = สับ), pan = วิธีทำที่ต้องทอดในกระทะเล็กก่อน วิธีอื่นใส่ดิบได้เลย, pot = ต้องหุงในหม้อหุงข้าวก่อนทุกวิธี
  CP.INGS = {
    lettuce: { name: 'ผัก', chop: true },
    tomato: { name: 'มะเขือเทศ', chop: true },
    meat: { name: 'หมู', chop: true },
    shrimp: { name: 'กุ้ง' },
    rice: { name: 'ข้าว', pot: true },
    coconut: { name: 'มะพร้าว', chop: true },
    mango: { name: 'มะม่วง', chop: true },
    dough: { name: 'แป้ง', chop: true, verb: 'นวด' },
    cheese: { name: 'ชีส' },
    octopus: { name: 'ปลาหมึก', chop: true },
    nori: { name: 'สาหร่าย' },
    papaya: { name: 'มะละกอ', chop: true },
    egg: { name: 'ไข่', pan: ['stir'] },
    noodle: { name: 'เส้น', chop: true, verb: 'รีด' },
    fish: { name: 'ปลา' },
    milk: { name: 'นม' },
    berry: { name: 'สตรอว์เบอร์รี' },
    chicken: { name: 'น่องไก่' },
  };

  // ขั้นเตรียมของวัตถุดิบ i ก่อนใส่เตาวิธี m คืนชื่อท่า ('' = ใส่ได้เลย)
  CP.prepOf = (i, m) => { const g = CP.INGS[i]; return g.chop ? g.verb || 'สับ' : g.pot ? 'หุง' : g.pan && g.pan.includes(m) ? 'ทอด' : ''; };
  // สถานีที่ทำขั้นเตรียมให้เองโดยไม่ต้องกดค้าง ('' = ไม่มี)
  CP.SELF = { pan: { name: 'กระทะเล็ก', time: 3.5, act: 'ทอดไข่' }, ricer: { name: 'หม้อหุงข้าว', time: 5, act: 'หุงข้าว' } };
  CP.selfAt = i => { const g = CP.INGS[i]; return g.pot ? 'ricer' : g.pan ? 'pan' : ''; };

  // เครื่องปรุงรส: verb = ท่าที่ใส่, color = สีที่โรยหรือราดลงอาหาร  แต่ละจานใช้ไม่เกินหนึ่งอย่าง (ช่อง sea ในสูตร)
  CP.SEAS = {
    fishsauce: { name: 'น้ำปลา', note: 'รสเค็ม', verb: 'เหยาะ', color: '#b5641c' },
    seasoning: { name: 'ซอสปรุงรส', note: 'กลมกล่อม', verb: 'เหยาะ', color: '#4a2410' },
    soy: { name: 'ซีอิ๊วขาว', note: 'หอมถั่วเหลือง', verb: 'เหยาะ', color: '#7a3d14' },
    darksoy: { name: 'ซีอิ๊วดำ', note: 'หวานเข้มข้น', verb: 'ราด', color: '#2a120a' },
    oyster: { name: 'ซอสหอยนางรม', note: 'เข้มข้นกลมกล่อม', verb: 'ราด', color: '#4b2412' },
    vinegar: { name: 'น้ำส้มสายชู', note: 'เปรี้ยวใส', verb: 'เหยาะ', color: '#e6efe9' },
    chilisauce: { name: 'ซอสพริก', note: 'เผ็ดหวาน', verb: 'บีบ', color: '#d8321a' },
    sugar: { name: 'น้ำตาลทราย', note: 'รสหวาน', verb: 'โรย', color: '#ffffff' },
    salt: { name: 'เกลือ', note: 'รสเค็มแท้', verb: 'โรย', color: '#f6f8fa' },
    chiliflakes: { name: 'พริกป่น', note: 'เผ็ดจัดจ้าน', verb: 'โรย', color: '#c22d12' },
    pepper: { name: 'พริกไทย', note: 'หอมฉุน', verb: 'โรย', color: '#4a4038' },
    msg: { name: 'ผงชูรส', note: 'นัวกลมกล่อม', verb: 'โรย', color: '#fdfdf8' },
    curry: { name: 'ผงกะหรี่', note: 'หอมเครื่องเทศ', verb: 'โรย', color: '#e09a14' },
    fivespice: { name: 'ผงพะโล้', note: 'หอมอบอวล', verb: 'โรย', color: '#8a4a20' },
    chilipaste: { name: 'น้ำพริกเผา', note: 'เผ็ดหวานมัน', verb: 'ตัก', color: '#8c1c0c' },
    oil: { name: 'น้ำมันพืช', note: 'สำหรับผัดทอด', verb: 'เท', color: '#f6c230' },
    sesame: { name: 'น้ำมันงา', note: 'หอมกลิ่นคั่ว', verb: 'เหยาะ', color: '#b0701c' },
    shrimppaste: { name: 'กะปิ', note: 'หอมเค็ม', verb: 'ตัก', color: '#6a3a44' },
    plara: { name: 'น้ำปลาร้า', note: 'นัวแซ่บ', verb: 'เหยาะ', color: '#7a5230' },
    lime: { name: 'น้ำมะนาว', note: 'เปรี้ยวจี๊ด', verb: 'บีบ', color: '#dfe98a' },
    ketchup: { name: 'ซอสมะเขือเทศ', note: 'เปรี้ยวหวาน', verb: 'บีบ', color: '#d3230f' },
  };
  CP.seasIn = menu => Object.keys(CP.SEAS).filter(k => menu.some(r => r.sea === k));

  // วิธีทำอาหาร สถานีละ 1 วิธี: time = วินาทีที่ใช้ถ้าปล่อยให้ทำเอง, verb = ท่าที่กดค้างเพื่อเร่ง, cold = ไม่ใช้ไฟ, keep = เสร็จแล้ววางทิ้งไว้ได้ไม่เสีย
  CP.METHODS = {
    boil: { name: 'ต้ม', tool: 'หม้อต้ม', verb: 'คนหม้อ', time: 9, color: '#1f6fb0', base: '#cfeaf2' },
    stir: { name: 'ผัด', tool: 'กระทะ', verb: 'ผัด', time: 8, color: '#b85410' },
    curry: { name: 'แกง', tool: 'หม้อแกง', verb: 'เคี่ยว', time: 11, color: '#b02a22', base: '#fbf3e0' },
    fry: { name: 'ทอด', tool: 'หม้อทอด', verb: 'เขย่า', time: 8, color: '#8f6500', base: '#eaa722' },
    grill: { name: 'ย่าง', tool: 'เตาย่าง', verb: 'พลิก', time: 9, color: '#5a4038' },
    dessert: { name: 'ของหวาน', tool: 'ชามขนม', verb: 'ตีครีม', time: 8, color: '#bf3f7c', base: '#fff3ea', cold: true },
    set: { name: 'จัดจาน', tool: 'โต๊ะจัดจาน', verb: 'จัดเรียง', time: 6, color: '#2a7550', cold: true, keep: true },
    steam: { name: 'นึ่ง', tool: 'ซึ้งนึ่ง', verb: 'เร่งไอน้ำ', time: 9, color: '#a8712f' },
    bake: { name: 'อบ', tool: 'เตาอบ', verb: 'เร่งไฟ', time: 10, color: '#b3472a' },
    blend: { name: 'ปั่น', tool: 'เครื่องปั่น', verb: 'ปั่น', time: 5, color: '#7a4fc0', cold: true, keep: true },
  };

  // m = วิธีทำ, sauce = สีน้ำซุป/น้ำแกง/น้ำปั่นตอนเสร็จ ไม่เกิน 3 อย่างต่อจาน เพิ่มเมนูใหม่ให้ต่อท้าย (ห้ามให้สูตรหนึ่งเป็นส่วนย่อยของอีกสูตรในวิธีเดียวกัน)
  CP.RECIPES = [
    { id: 'tomyum', m: 'boil', name: 'ต้มยำกุ้ง', need: ['shrimp', 'tomato'], sea: 'chilipaste', pts: 60, sauce: '#e86a2c' },
    { id: 'clearsoup', m: 'boil', name: 'ต้มจืดหมูสับ', need: ['meat', 'lettuce'], sea: 'msg', pts: 75, sauce: '#ecdfa6' },
    { id: 'friedrice', m: 'stir', name: 'ข้าวผัดกุ้ง', need: ['rice', 'shrimp'], sea: 'soy', pts: 60 },
    { id: 'kale', m: 'stir', name: 'ผัดผักหมูกรอบ', need: ['lettuce', 'meat'], sea: 'oyster', pts: 75 },
    { id: 'teppan', m: 'stir', name: 'เทปันยากิบกทะเล', need: ['meat', 'shrimp', 'tomato'], sea: 'pepper', pts: 100 },
    { id: 'redcurry', m: 'curry', name: 'แกงแดงกุ้ง', need: ['coconut', 'shrimp', 'tomato'], sea: 'shrimppaste', pts: 90, sauce: '#dd5a2b' },
    { id: 'greencurry', m: 'curry', name: 'แกงเขียวหวานหมู', need: ['coconut', 'meat', 'lettuce'], sea: 'fishsauce', pts: 110, sauce: '#93b44e' },
    { id: 'porkfry', m: 'fry', name: 'หมูทอดกระเทียม', need: ['meat'], sea: 'seasoning', pts: 40 },
    { id: 'tempura', m: 'fry', name: 'กุ้งชุบแป้งทอด', need: ['shrimp', 'lettuce'], sea: 'oil', pts: 60 },
    { id: 'takoyaki', m: 'fry', name: 'ทาโกะยากิ', need: ['dough', 'octopus'], pts: 60 },
    { id: 'mooping', m: 'grill', name: 'หมูปิ้งนมสด', need: ['meat'], sea: 'darksoy', pts: 40 },
    { id: 'bbqshrimp', m: 'grill', name: 'กุ้งย่างเสียบไม้', need: ['shrimp', 'tomato'], pts: 60 },
    { id: 'pizza', m: 'bake', name: 'พิซซ่ามาร์เกริต้า', need: ['dough', 'cheese', 'tomato'], sea: 'ketchup', pts: 90 },
    { id: 'mangorice', m: 'dessert', name: 'ข้าวเหนียวมะม่วง', need: ['rice', 'mango'], sea: 'sugar', pts: 60, sauce: '#fffaf0' },
    { id: 'pudding', m: 'dessert', name: 'พุดดิ้งมะม่วงกะทิ', need: ['coconut', 'mango'], sea: 'sugar', pts: 75, sauce: '#ffcf57' },
    { id: 'sushi', m: 'set', name: 'ซูชิหน้ากุ้ง', need: ['rice', 'nori', 'shrimp'], sea: 'vinegar', pts: 70 },
    { id: 'somtam', m: 'set', name: 'ส้มตำกุ้งสด', need: ['papaya', 'tomato', 'shrimp'], sea: 'plara', pts: 90 },
    { id: 'baopork', m: 'steam', name: 'ซาลาเปาหมูสับ', need: ['dough', 'meat'], sea: 'fivespice', pts: 75 },
    { id: 'hakao', m: 'steam', name: 'ฮะเก๋ากุ้ง', need: ['dough', 'shrimp'], sea: 'sesame', pts: 60 },
    { id: 'steamegg', m: 'steam', name: 'ไข่ตุ๋นกุ้ง', need: ['egg', 'shrimp'], sea: 'soy', pts: 55 },
    { id: 'steamfish', m: 'steam', name: 'ปลานึ่งผักสด', need: ['fish', 'tomato', 'lettuce'], sea: 'lime', pts: 90 },
    { id: 'shrimppizza', m: 'bake', name: 'พิซซ่าหน้ากุ้ง', need: ['dough', 'cheese', 'shrimp'], sea: 'ketchup', pts: 80 },
    { id: 'eggtart', m: 'bake', name: 'ทาร์ตไข่', need: ['dough', 'egg'], sea: 'sugar', pts: 60 },
    { id: 'berrycake', m: 'bake', name: 'เค้กสตรอว์เบอร์รี', need: ['dough', 'berry', 'milk'], sea: 'sugar', pts: 80 },
    { id: 'mangoshake', m: 'blend', name: 'มะม่วงปั่นนมสด', need: ['mango', 'milk'], pts: 50, sauce: '#ffc23a' },
    { id: 'berryshake', m: 'blend', name: 'สตรอว์เบอร์รีปั่น', need: ['berry', 'milk'], pts: 40, sauce: '#ff7f97' },
    { id: 'cocoshake', m: 'blend', name: 'มะพร้าวปั่นนมสด', need: ['coconut', 'milk'], pts: 50, sauce: '#fffaf0' },
    { id: 'twinshake', m: 'blend', name: 'สมูทตี้สองสี', need: ['mango', 'berry'], pts: 50, sauce: '#ff8a4a' },
    { id: 'ramen', m: 'boil', name: 'ราเม็งหมูไข่ต้ม', need: ['noodle', 'meat', 'egg'], sea: 'soy', pts: 90, sauce: '#d9964a' },
    { id: 'padthai', m: 'stir', name: 'ผัดไทยกุ้งสด', need: ['noodle', 'shrimp', 'egg'], sea: 'chiliflakes', pts: 80 },
    { id: 'spaghetti', m: 'stir', name: 'สปาเกตตีหมูสับ', need: ['noodle', 'meat', 'tomato'], sea: 'ketchup', pts: 100 },
    { id: 'bibimbap', m: 'stir', name: 'บิบิมบับ', need: ['rice', 'meat', 'egg'], sea: 'chilisauce', pts: 95 },
    { id: 'okonomiyaki', m: 'stir', name: 'โอโคโนมิยากิ', need: ['dough', 'egg', 'lettuce'], pts: 100 },
    { id: 'omeletrice', m: 'fry', name: 'ข้าวไข่เจียว', need: ['rice', 'egg'], sea: 'fishsauce', pts: 60 },
    { id: 'grillsquid', m: 'grill', name: 'หมึกย่าง', need: ['octopus'], sea: 'curry', pts: 40 },
    { id: 'grillfish', m: 'grill', name: 'ปลาเผาเกลือ', need: ['fish'], sea: 'salt', pts: 35 },
    // จานรับเชิญของภาคสอง ไม่อยู่ในเมนูประจำครัวไหน เปิดสูตรจากเนื้อเรื่องแล้วใช้ตั้งด่านแบทเทิลได้
    { id: 'homok', m: 'steam', name: 'ห่อหมกปลา', need: ['fish', 'coconut', 'egg'], sea: 'shrimppaste', pts: 90, guest: true },
    { id: 'khaosoi', m: 'curry', name: 'ข้าวซอยหมู', need: ['noodle', 'coconut', 'meat'], sea: 'curry', pts: 110, sauce: '#dc8a2c', guest: true },
    { id: 'crepe', m: 'dessert', name: 'เครปสตรอว์เบอร์รี', need: ['dough', 'egg', 'berry'], sea: 'sugar', pts: 80, sauce: '#fff1d8', guest: true },
    { id: 'donburi', m: 'set', name: 'ข้าวหน้าปลาสด', need: ['rice', 'fish', 'nori'], sea: 'soy', pts: 70, guest: true },
    { id: 'drunken', m: 'stir', name: 'เส้นผัดขี้เมาหมึก', need: ['noodle', 'octopus', 'lettuce'], sea: 'oyster', pts: 110, guest: true },
    { id: 'macaroni', m: 'bake', name: 'มักกะโรนีอบชีส', need: ['noodle', 'cheese', 'milk'], sea: 'salt', pts: 85, guest: true },
    { id: 'seastew', m: 'boil', name: 'ซุปทะเลกัปตัน', need: ['fish', 'octopus', 'tomato'], sea: 'pepper', pts: 95, sauce: '#e0622c', guest: true },
    // จานหัดทำของสองภารกิจแรก: ของอย่างเดียว ไม่ต้องสับ ไม่ต้องปรุงรส
    { id: 'friedeggs', m: 'fry', name: 'ไข่ดาว', need: ['egg'], pts: 30, guest: true },
    { id: 'friedchicken', m: 'fry', name: 'ไก่ทอด', need: ['chicken'], pts: 35, guest: true },
    // จานของลานตลาดพลุ ต่อท้ายเท่านั้น ลำดับใช้เป็นเลขในเซฟและห้องออนไลน์
    { id: 'meatball', m: 'fry', name: 'ลูกชิ้นทอดพริก', need: ['meat', 'egg'], sea: 'chilisauce', pts: 60, guest: true },
    { id: 'cheeserice', m: 'bake', name: 'ข้าวอบชีสหม้อดิน', need: ['rice', 'cheese'], sea: 'salt', pts: 70, sauce: '#fff1c9', guest: true },
  ];

  // ค่าห้าด้าน (1 = กลาง): วิ่งเร็ว ชนแรง หั่นไว คนเตาไว อึด (โดนชนแล้วลุกไว หายมึนไว)
  CP.STATS = [['speed', 'วิ่ง'], ['power', 'ชน'], ['tough', 'อึด'], ['stove', 'เตา'], ['chop', 'หั่น']];
  // แบทเทิล: ทุกตัวพลังรวมเท่ากัน คงความถนัดหั่น เตา ชน อึดไว้ แล้วชดเชยด้วยความเร็ว ตัวที่ซื้อมาจึงไม่ได้เปรียบ
  // น้ำหนัก = ค่านั้นเพิ่ม 1 มีผลต่อคะแนนเท่ากับความเร็วเพิ่มเท่าไร  หั่นกับเตาวัดจากบอทแข่งกัน ชนกับอึดบอทใช้ไม่เป็นจึงให้น้อย ๆ ไว้
  CP.WEIGH = { speed: 1, chop: 0.12, stove: 0.07, power: 0.03, tough: 0.03 };
  CP.weigh = a => CP.STATS.reduce((n, [k]) => n + (a[k] - 1) * CP.WEIGH[k], 0); // 0 = เท่าตัวกลาง
  CP.even = a => ({ ...a, speed: 1 - CP.weigh({ ...a, speed: 1 }) });
  CP.ANIMALS = [
    { id: 'cat', name: 'ส้มจี๊ด', kind: 'แมวส้ม', speed: 1.06, power: 0.95, chop: 1.05, stove: 0.95, tough: 0.95 },
    { id: 'shiba', name: 'ชิบุ', kind: 'ชิบะ', speed: 1, power: 1, chop: 1, stove: 1, tough: 1 },
    { id: 'panda', name: 'ปันปัน', kind: 'แพนด้า', speed: 0.94, power: 1.15, chop: 0.95, stove: 1.05, tough: 1.15 },
    { id: 'rabbit', name: 'ปุยฝ้าย', kind: 'กระต่าย', speed: 1.12, power: 0.8, chop: 1.05, stove: 0.95, tough: 0.85 },
    { id: 'duck', name: 'ก้าบก้าบ', kind: 'เป็ด', speed: 1, power: 0.85, chop: 1.15, stove: 1.3, tough: 0.9 },
    { id: 'croc', name: 'เข้โข่ง', kind: 'จระเข้', speed: 0.96, power: 1.2, chop: 0.95, stove: 0.85, tough: 1.1 },
    { id: 'capy', name: 'บาร่า', kind: 'คาปิบารา', speed: 0.93, power: 0.95, chop: 1.35, stove: 1.2, tough: 1.05 },
    { id: 'elephant', name: 'ตุ้ยนุ้ย', kind: 'ช้าง', speed: 0.88, power: 1.35, chop: 0.9, stove: 1, tough: 1.3 },
    // ชุด 2: เก่งกว่าชุดแรกราวหนึ่งในสิบ ซื้อด้วยเหรียญ (js/shop.js)  ต่อท้ายเท่านั้น ลำดับใช้เป็นเลขในเซฟและห้องออนไลน์
    { id: 'fox', name: 'แดงฉ่ำ', kind: 'จิ้งจอก', set: 2, speed: 1.16, power: 1, chop: 1.2, stove: 1.1, tough: 0.95 },
    { id: 'redpanda', name: 'มะตูม', kind: 'แพนด้าแดง', set: 2, speed: 1.08, power: 1, chop: 1.25, stove: 1.2, tough: 1.05 },
    { id: 'koala', name: 'ยูคาลิปตัส', kind: 'โคอาลา', set: 2, speed: 0.98, power: 1.05, chop: 1.15, stove: 1.45, tough: 1.15 },
    { id: 'tiger', name: 'เมฆหิมะ', kind: 'เสือขาว', set: 2, speed: 1.1, power: 1.4, chop: 1.05, stove: 1, tough: 1.15 },
    { id: 'penguin', name: 'เตาะแตะ', kind: 'เพนกวิน', set: 2, speed: 1.04, power: 1.05, chop: 1.3, stove: 1.2, tough: 1.05 },
    { id: 'pig', name: 'เบคอน', kind: 'หมู', set: 2, speed: 1, power: 1.25, chop: 1.05, stove: 1.3, tough: 1.25 },
    { id: 'cow', name: 'นมสด', kind: 'วัว', set: 2, speed: 0.97, power: 1.45, chop: 1.05, stove: 1.1, tough: 1.4 },
    { id: 'monkey', name: 'กล้วยตาก', kind: 'ลิง', set: 2, speed: 1.14, power: 0.95, chop: 1.4, stove: 1.05, tough: 0.95 },
  ];

  // # เคาน์เตอร์  C เขียง  P จาน  K ชั้นเครื่องปรุง  E กระทะไข่  R หม้อหุงข้าว  D ช่องเสิร์ฟ  T ถังขยะ  . พื้น  ~ น้ำ
  // 1 ต้ม  2 ผัด  3 แกง  4 ทอด  5 ย่าง  6 ของหวาน  7 จัดจาน  8 นึ่ง  9 อบ  B ปั่น
  // l ผัก  t มะเขือเทศ  m หมู  s กุ้ง  r ข้าว  c มะพร้าว  g มะม่วง
  // d แป้ง  e ชีส  o ปลาหมึก  n สาหร่าย  p มะละกอ
  // x ไข่  w เส้น  f ปลา  k นม  b สตรอว์เบอร์รี
  CP.CRATES = { l: 'lettuce', t: 'tomato', m: 'meat', s: 'shrimp', r: 'rice', c: 'coconut', g: 'mango', d: 'dough', e: 'cheese', o: 'octopus', n: 'nori', p: 'papaya', x: 'egg', w: 'noodle', f: 'fish', k: 'milk', b: 'berry', h: 'chicken' };
  // ภาชนะ: จานไหนใส่อะไร ไม่ระบุ = จาน
  CP.WARES = { plate: 'จาน', bowl: 'ชาม', glass: 'แก้ว', basket: 'เข่ง', board: 'ถาดไม้' };
  const WARE = { bowl: ['tomyum', 'clearsoup', 'redcurry', 'greencurry', 'ramen', 'bibimbap', 'steamegg', 'khaosoi', 'donburi', 'seastew'], glass: ['mangoshake', 'berryshake', 'cocoshake', 'twinshake'], basket: ['baopork', 'hakao'], board: ['pizza', 'shrimppizza', 'sushi', 'teppan'] };
  CP.wareOf = id => Object.keys(WARE).find(k => WARE[k].includes(id)) || 'plate';
  CP.waresIn = menu => Object.keys(CP.WARES).filter(k => menu.some(r => CP.wareOf(r.id) === k));
  CP.COOKERS = '123456789B'; // ตัวอักษรของเตาในผัง เรียงตาม CP.METHODS
  // แต่ละฉากเป็นครัวของตัวเอง: menu = จานที่ออกในฉากนี้ ผังต้องมีเฉพาะเตาและลังที่จานพวกนี้ใช้, look = ชุดฉากที่ใช้วาด, goals = คะแนนของเหรียญ 1-3 ในโหมดเล่นคนเดียว
  CP.MAPS = [
    {
      id: 'island', look: 'island', name: 'เกาะมะพร้าว', kitchen: 'ซีฟู้ดริมหาด', note: 'ของสดกองกลางเกาะ แย่งกันเอาเอง', grip: 13, goals: [300, 550, 850],
      hazard: { type: 'swash', every: 28, warn: 3, hold: 4.6, push: 4.2 },
      menu: ['bbqshrimp', 'grillsquid', 'grillfish', 'somtam', 'steamfish', 'cocoshake'],
      grid: [
        '##CC#P..s..P#CC##',
        '5...............5',
        '5.......o.......5',
        '7.......f.......7',
        '#.......t.......#',
        'D...............D',
        '#.......p.......#',
        '8.......l.......8',
        'B...............B',
        '#...............#',
        '~T.#..c.k.c..#.T~',
      ],
    },
    {
      id: 'market', look: 'market', name: 'ตลาดน้ำ', kitchen: 'อาหารไทย', note: 'หมูกับกุ้งอยู่กลางคลอง ระวังโดนผลักตกสะพาน', grip: 13, goals: [400, 700, 950],
      hazard: { type: 'rain', every: 34, warn: 3, hold: 10, grip: 2.6 },
      menu: ['tomyum', 'clearsoup', 'redcurry', 'greencurry', 'mangorice', 'pudding'],
      grid: [
        '#CC#P..~~~..P#CC#',
        '1......~~~......1',
        '1...............1',
        '3...............3',
        '#..l...~m~...l..#',
        'D..t...~~~...t..D',
        '#..c...~s~...c..#',
        '3...............3',
        '6...............6',
        '#......~~~......#',
        '~T.r.g.~~~.g.r.T~',
      ],
    },
    {
      id: 'ice', look: 'ice', name: 'ลานน้ำแข็ง', kitchen: 'คาเฟ่ขนมอบ', note: 'พื้นลื่น พุ่งแรงไปมีสิทธิ์ไถลลงทะเล', grip: 3.6, goals: [350, 600, 850],
      hazard: { type: 'holes', every: 26, warn: 3.5, hold: 7, sets: [[[4, 5], [12, 5], [6, 2], [10, 2]], [[5, 8], [11, 8], [7, 1], [9, 1]], [[5, 4], [11, 4], [6, 9], [10, 9]]] },
      menu: ['eggtart', 'berrycake', 'pizza', 'shrimppizza', 'berryshake', 'mangoshake', 'twinshake'],
      grid: [
        '~~PCC#d...d#CCP~~',
        '~...............~',
        '9..x....b....x..9',
        '9..k.........k..9',
        '#.....~~.~~.....#',
        'D.....~~g~~.....D',
        '#.....~~.~~.....#',
        'B..e.........e..B',
        '#..t....s....t..#',
        '~...............~',
        '~~T#..~~~~~..#T~~',
      ],
    },
    {
      id: 'sunset', look: 'island', name: 'อ่าวตะวันตก', kitchen: 'ครัวญี่ปุ่นเกาหลี', note: 'กุ้ง ไข่ หมูอยู่กลางหาด อย่าให้อีกทีมกวาดไปก่อน', grip: 13, goals: [400, 700, 1000],
      hazard: { type: 'gull', every: 22, warn: 3.5, hold: 2.4 },
      menu: ['sushi', 'ramen', 'tempura', 'takoyaki', 'okonomiyaki', 'bibimbap'],
      grid: [
        '~P#CC#.....#CC#P~',
        '1...............1',
        '2...r.......r...2',
        '7...n.......n...7',
        '#.......s.......#',
        'D.......x.......D',
        '#.......m.......#',
        '4...l.......l...4',
        '2...w.......w...2',
        '~...............~',
        '~T.#..o.d.o..#.T~',
      ],
    },
    {
      id: 'street', look: 'market', name: 'ตลาดกลางคืน', kitchen: 'สตรีทฟู้ด', note: 'ไข่กับเส้นอยู่บนสะพานแคบ ใครช้าโดนชนตกน้ำ', grip: 13, goals: [400, 750, 1050],
      hazard: { type: 'dark', every: 36, warn: 2.5, hold: 9 },
      menu: ['mooping', 'porkfry', 'omeletrice', 'friedrice', 'kale', 'padthai'],
      grid: [
        '~#CC#P.....P#CC#~',
        '~...............~',
        '2...m.......m...2',
        '4...r.......r...4',
        '#......~x~......#',
        'D......~.~......D',
        '#......~w~......#',
        '5...l.......l...5',
        '2...s.......s...2',
        '~...............~',
        '~~T#..~~~~~..#T~~',
      ],
    },
    {
      id: 'snow', look: 'ice', name: 'ทะเลสาบหิมะ', kitchen: 'ติ่มซำและจานร้อน', note: 'พื้นลื่น กุ้งกับไข่อยู่บนทางน้ำแข็งกลางทะเลสาบ', grip: 3.6, goals: [300, 550, 850],
      hazard: { type: 'wind', every: 28, warn: 3, hold: 5, push: 3 },
      menu: ['baopork', 'hakao', 'steamegg', 'spaghetti', 'teppan'],
      grid: [
        '~~P#CC#...#CC#P~~',
        '~...............~',
        '8...d...m...d...8',
        '#....~~...~~....#',
        '2....~~.s.~~....2',
        'D....~~...~~....D',
        '#....~~.x.~~....#',
        '8...w.......w...8',
        '#...t.......t...#',
        '~...............~',
        '~~T#..~~~~~..#T~~',
      ],
    },
    {
      id: 'yacht', look: 'yacht', name: 'เรือยอชต์', kitchen: 'รวมทะเลเดือด', note: 'ทุก 25 วินาทีคลื่นซัดจนเรือเอียง หันเข้าเคาน์เตอร์แล้วเกาะไว้ ไม่งั้นไถลตกน้ำ', grip: 13, goals: [300, 550, 850],
      reuse: true, // ยืมจานจากครัวอื่นมารวมกัน จานอื่นอยู่ได้ฉากเดียว
      menu: ['tomyum', 'clearsoup', 'steamfish', 'grillfish', 'grillsquid', 'mooping', 'tempura'],
      // แบทเทิล: ช่องวางเตาและลังครึ่งซ้าย [x, z] (หัวเรือโค้ง ใช้ขอบ x = 0 แบบฉากอื่นไม่ได้)
      slots: { cook: [[1, 1], [1, 2], [0, 4], [0, 6], [2, 0]], crate: [[6, 0], [7, 0], [4, 9], [7, 4], [7, 6], [2, 10], [6, 10], [8, 4], [8, 6], [8, 9]] },
      // every = รอบคลื่น, warn = เตือนล่วงหน้า, hold = เอียงนาน (วินาที), deg = องศาที่เอียง, push = แรงไถล, cam = สัดส่วนที่กล้องเอียงตามเรือ
      wave: { every: 25, warn: 3, hold: 4, deg: 16, push: 5.4, cam: 0.2 },
      fly: true, // นับถอยหลังด้วยกล้องบินดูเรือทั้งลำ
      view: { yaw: 0, up: 1.3, pts: [[-0.8, 2.6], [-0.8, 8.4], [1.3, 10.6], [14.7, 10.6], [16.8, 8.4], [16.8, 2.6], [14.8, -1.5], [1.2, -1.5]] },
      grid: [
        '~~#CCPlt#tlPCC#~~',
        '~1.............1~',
        '~5.............5~',
        '.................',
        '4......#s#......4',
        'D...............D',
        '8......#m#......8',
        '.................',
        'T...............T',
        '~...f...o...f...~',
        '~~.............~~',
      ],
    },
    {
      // ครัวใหญ่ 2 ชั้นที่ยาวขึ้น (17 x 15 ช่อง) สำหรับทีมละ 4 คน เตา 5 เครื่องต่อฝั่ง ของหายาก (มะม่วง สตรอว์เบอร์รี ชีส) อยู่กลางครัว ต้องแย่งกัน
      id: 'festival', look: 'festival', name: 'ตลาดพลุยักษ์', kitchen: 'มื้อใหญ่รวมญาติ', note: 'ตลาดยาวสองเท่า เตาฝั่งละห้าเครื่อง ของหายากอยู่กลางลาน พลุยิงเป็นแถบระวังวงแดง', grip: 13, goals: [250, 450, 700], squad: true, reuse: true, // ยืมจานจากครัวอื่นมารวมกัน ครัวใหญ่สำหรับ 4x4
      hazard: { type: 'fireworks', every: 24, warn: 3.5, hold: 3.2, sets: [[[4, 2], [12, 2], [4, 12], [12, 12]], [[8, 4], [8, 11], [2, 7], [14, 7]], [[3, 4], [13, 4], [3, 9], [13, 9]], [[5, 6], [11, 6], [5, 9], [11, 9]]] },
      menu: ['teppan', 'bibimbap', 'shrimppizza', 'twinshake', 'omeletrice', 'meatball', 'cheeserice'],
      // จุดเกิดของฝั่งละ 4 คน (หัวห้องคุมซ้าย ขวาเป็นทีมที่สอง)
      spawns: [[4, 2], [4, 4], [4, 6], [4, 9], [12, 2], [12, 4], [12, 6], [12, 9]],
      grid: [
        '##C#P...#...P#C##',
        '2...m.x.t.x.m...2',
        '#...............#',
        '2..g.e.....e.g..2',
        'D...............D',
        '4.......g.......4',
        '4...............4',
        '9.......D.......9',
        '9...............9',
        '......b...b......',
        '#.C#P.......P#C.#',
        'B...sx..s..xs...B',
        'B.....e...e.....B',
        '.r...t..d..t...r.',
        '~~.T....#....T.~~',
      ],
    },
  ];
  // ครัวในเนื้อเรื่อง: ครัวใหม่ที่ต่อท้ายหลังครัว 4x4 (yacht = 7 ครัวเดิม) ไม่ขยับบทที่ผู้เล่นผ่านมาแล้ว
  CP.TALE_MAPS = CP.MAPS.filter((m, i) => i < 7 || !m.squad).length;
  // ดาวความยาก 1-3 คิดจากงานจริง: จำนวนของที่ต้องหยิบ ของที่ต้องสับ เวลาบนเตา และเสี่ยงไหม้ไหม เมนูใหม่ได้ดาวเอง
  CP.STARS = ['', 'ง่าย', 'ปานกลาง', 'ยาก'];
  CP.effort = r => { const m = CP.METHODS[r.m]; return r.need.length * 2.5 + r.need.reduce((a, i) => a + (CP.prepOf(i, r.m) ? CP.selfAt(i) ? 0.5 : 1.5 : 0), 0) + m.time / 4 + (m.keep ? 0 : 1) + (r.sea ? 1 : 0); };
  for (const r of CP.RECIPES) { const e = CP.effort(r); r.star = e <= 9.25 ? 1 : e < 11.5 ? 2 : 3; }
  for (const m of CP.MAPS) m.menu = m.menu.map(id => CP.RECIPES.find(r => r.id === id));
  // ของที่วางให้เองตามเมนู แทนเคาน์เตอร์ว่างที่คนยืนถึง ข้างละชิ้น: กระทะไข่ (E) ใกล้เขียง หม้อหุงข้าว (R) ใกล้ลังข้าว ชั้นเครื่องปรุง (K) ใกล้เตา
  const withPan = (grid, menu) => {
    const g = grid.map(r => [...r.replace(/[EKR]/g, '#')]), all = f => g.flatMap((r, z) => r.map((c, x) => [x, z, c])).filter(([x, z, c]) => x < 8 && f(c, x, z)), D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const place = (ch, by, sum) => {
      const C = all(by), d = ([x, z]) => { const L = C.map(c => (c[0] - x) ** 2 + (c[1] - z) ** 2); return sum ? L.reduce((a, v) => a + Math.sqrt(v), 0) : Math.min(...L); };
      const near = c => all((k, x, z) => k === c && D.some(([a, b]) => (g[z + b] || [])[x + a] === '.')), two = near('C'); // เคาน์เตอร์เต็ม: ใช้เขียงใบที่สอง
      const open = n => near('.').filter(([x, z]) => x > 0 && D.some(([a, b]) => ![undefined, '.', '~'].includes((g[z + b] || [])[x + a])) && D.filter(([a, b]) => (g[z + b] || [])[x + a] === '.').length >= n);
      const wall = near('.').filter(([x, z]) => x > 0 && D.some(([a, b]) => (g[z + b] || [])[x + a] === '#') && D.filter(([a, b]) => (g[z + b] || [])[x + a] === '.').length > 2);
      const L = [near('#'), two.length > 1 ? two : [], wall, open(3)].find(l => l.length);
      const [x, z] = L.map(p => [d(p), p]).sort((a, b) => a[0] - b[0])[0][1]; g[z][x] = g[z][16 - x] = ch;
    };
    if (menu.some(r => r.need.some(i => CP.prepOf(i, r.m) === 'ทอด'))) place('E', c => c === 'C');
    if (menu.some(r => r.need.includes('rice'))) place('R', all(c => c === 'r').length ? c => c === 'r' : c => CP.COOKERS.includes(c));
    if (menu.some(r => r.sea)) place('K', c => CP.COOKERS.includes(c), true);
    return g.map(r => r.join(''));
  };
  for (const m of CP.MAPS) m.grid = withPan(m.grid, m.menu);

  // เว้นระยะ: ของที่กดใช้ได้ (เตา เขียง ชั้นปรุงรส ลัง จาน) ไม่วางชิดกัน มีเคาน์เตอร์ว่างหรือทางเดินคั่นอย่างน้อยหนึ่งช่อง จะได้เล็งหยิบไม่พลาด
  // ย้ายชิ้นที่ชิดไปช่องใกล้ที่สุดในสามแบบ: เคาน์เตอร์เดิม, ขอบครัว (ต่อเคาน์เตอร์เพิ่ม), แถวลังกลางครัวที่ยืดออกไป  ทางเดินต้องไม่ขาดและทุกชิ้นยังเดินถึง
  CP.airy = (grid, base) => {
    const g = grid.map(r => [...r]), H = g.length, used = c => !!c && !'.~#'.includes(c), at = (x, z) => (g[z] || [])[x], D = [[1, 0], [-1, 0], [0, 1], [0, -1]], solid = (x, z) => !'.~'.includes(base.grid[z][x]);
    const put = (x, z, c) => { g[z][x] = g[z][16 - x] = c; }, near = (x, z) => D.reduce((n, [a, b]) => n + (used(at(x + a, z + b)) ? 1 : 0), 0), open = (x, z) => D.some(([a, b]) => at(x + a, z + b) === '.');
    const rim = (x, z) => x === 0 || z === 0 || z === H - 1, lane = Array.from({ length: 9 }, (_, x) => x > 0 && base.grid.some((r, z) => !rim(x, z) && solid(x, z)));
    const spots = []; for (let z = 0; z < H; z++) for (let x = 0; x <= 8; x++) if (solid(x, z) || (rim(x, z) ? !base.slots || base.grid[z][x] === '.' : lane[x] && z > 1 && z < H - 2 && base.grid[z][x] === '.' && base.grid[z][x - 1] === '.')) spots.push([x, z]);
    const crowd = () => { let n = 0; for (let z = 0; z < H; z++) for (let x = 0; x <= 8; x++) if (used(g[z][x])) n += near(x, z); return n; };
    const parts = () => { const seen = new Set(); let n = 0; for (let z = 0; z < H; z++) for (let x = 0; x < 17; x++) { if (g[z][x] !== '.' || seen.has(z * 17 + x)) continue; n++; const q = [[x, z]]; seen.add(z * 17 + x); while (q.length) { const [a, b] = q.pop(); for (const [u, v] of D) if (at(a + u, b + v) === '.' && !seen.has((b + v) * 17 + a + u)) { seen.add((b + v) * 17 + a + u); q.push([a + u, b + v]); } } } return n; };
    const reach = () => g.every((r, z) => r.every((c, x) => !used(c) || open(x, z))), left = (x, z) => rim(x, z) || D.some(([a, b]) => at(x + a, z + b) === '#') ? '#' : '.', P0 = parts(), key = () => g.map(r => r.join('')).join('/'), seen = new Set([key()]); let top = [crowd(), key()];
    for (let k = 0, now = crowd(); k < 24 && now; k++) {
      const all = [];
      for (const [x, z] of spots) {
        const c = g[z][x]; if (!used(c) || 'DT'.includes(c) || !near(x, z)) continue; put(x, z, '#');
        for (const [u, v] of spots) {
          const was = g[v][u]; if ((x === 8) !== (u === 8) || used(was) || (u === x && v === z) || !open(u, v)) continue;
          put(u, v, c); const n = crowd(); put(u, v, was); if (n <= now) all.push([n * 9 + Math.abs(u - x) + Math.abs(v - z) + (was === '#' ? 0 : 1.5) + (v === H - 1 && CP.COOKERS.includes(c) ? 3 : 0) + (rim(u, v) || solid(u, v) || CP.CRATES[c] ? 0 : 3), x, z, u, v, c, n]);
        }
        put(x, z, c);
      }
      const go = all.sort((a, b) => a[0] - b[0]).find(([, x, z, u, v, c]) => { const a = g[z][x], b = g[v][u]; put(x, z, '#'); put(u, v, c); put(x, z, left(x, z)); if (!seen.has(key()) && reach() && parts() <= P0) return true; put(u, v, b); put(x, z, a); return false; });
      if (!go) break; now = go[6]; seen.add(key()); if (now < top[0]) top = [now, key()];
    }
    return top[1].split('/');
  };

  /* ---------- โหมดแบทเทิล: หัวห้องเลือกฉากกับเมนูเอง แล้วจัดเตากับลังให้พอดี ---------- */
  CP.LIMIT = { min: 3, dishes: 4, cookers: 4, ings: 8 };
  CP.ROUND = 3; // เล่นอิสระ: เมนูต่อรอบ น้อยไว้ให้จำง่าย ที่เหลือสลับมารอบหน้า
  const uniq = a => [...new Set(a)], METH = Object.keys(CP.METHODS), INGK = Object.keys(CP.INGS);
  // คืนเหตุผลที่เมนูชุดนี้ใส่ในครัวเดียวไม่ได้ ('' = ได้)
  // จานที่ของครบก่อนอีกจานในเตาเดียวกัน (ไข่ดาวกับข้าวไข่เจียว) อยู่เมนูเดียวกันไม่ได้ ใส่ไข่ก่อนแล้วเตาจะเริ่มทำไข่ดาวเลย
  CP.clash = menu => { for (const a of menu) for (const b of menu) if (a !== b && a.m === b.m && a.need.every(i => b.need.includes(i))) return [a, b]; return null; };
  CP.menuOver = menu => CP.clash(menu) ? `${CP.clash(menu)[0].name}กับ${CP.clash(menu)[1].name}ใช้ของซ้ำกันในเตาเดียว เลือกได้จานเดียว` : menu.length > CP.LIMIT.dishes ? `เลือกได้ไม่เกิน ${CP.LIMIT.dishes} จาน` : uniq(menu.map(r => r.m)).length > CP.LIMIT.cookers ? `ใช้เตาได้ไม่เกิน ${CP.LIMIT.cookers} แบบ ลองเลือกจานที่ใช้เตาซ้ำกัน` : uniq(menu.flatMap(r => r.need)).length > CP.LIMIT.ings ? `ใช้วัตถุดิบได้ไม่เกิน ${CP.LIMIT.ings} อย่าง ลองเลือกจานที่ใช้ของซ้ำกัน` : '';
  // รับรายการลำดับเมนูจากที่ไหนก็ได้ (ที่บันทึกไว้หรือจากเน็ต) คืนชุดที่เล่นได้แน่ ๆ
  CP.cleanMenu = list => {
    const out = []; for (const r of (Array.isArray(list) ? list.slice(0, 12) : []).map(i => CP.RECIPES[i])) if (r && !out.includes(r) && !CP.menuOver([...out, r])) out.push(r);
    return out.length < CP.LIMIT.min ? CP.MAPS[0].menu.slice(0, CP.LIMIT.dishes) : out;
  };
  CP.houseMenu = (menu, m) => menu.length === Math.min(CP.LIMIT.dishes, m.menu.length) && menu.every(r => m.menu.includes(r)); // เมนูประจำครัว ใช้นับอันดับทีม
  CP.rollMenu = (rnd = Math.random, pool = CP.RECIPES) => { // pool = จานที่หัวห้องเปิดสูตรแล้ว
    const all = pool.map(r => [rnd(), r]).sort((a, b) => a[0] - b[0]).map(a => a[1]), out = []; for (const r of all) if (r.pts <= 60 && out.length < 2 && !CP.clash([...out, r])) out.push(r); // จานง่ายอย่างน้อย 2 จานไว้เปิดเกม
    for (const r of all) if (!out.includes(r) && !CP.menuOver([...out, r])) out.push(r);
    return out;
  };
  // ครัวเดิมที่เหลือเฉพาะเตา ลัง และภาชนะของเมนูชุดนี้ ของที่เหลืออยู่ตำแหน่งเดิม
  CP.focusStage = (base, menu) => {
    const m = CP.MAPS[base], need = uniq(menu.flatMap(r => r.need)), use = uniq(menu.map(r => r.m)), H = m.grid.length;
    const grid = m.grid.map((row, z) => [...row].map((c, x) => {
      if (CP.COOKERS.includes(c)) return use.includes(METH[CP.COOKERS.indexOf(c)]) ? c : '#';
      if (!CP.CRATES[c] || need.includes(CP.CRATES[c])) return c;
      return z === 0 || (row[x - 1] === '#' && row[x + 1] === '#') ? '#' : '.'; // ริมหลังครัวเป็นเคาน์เตอร์ กลางครัวเป็นทางเดิน
    }).join(''));
    return { ...m, menu, grid: CP.airy(withPan(grid, menu), m), key: m.id + '=' + menu.map(r => r.id) };
  };
  CP.questStage = q => { // เมนูของครัวเองใช้ผังเดิม เมนูแลกมาจากครัวอื่นจัดเตากับลังใหม่
    const M = CP.MAPS[q.map], menu = uniq(q.dishes), s = menu.every(r => M.menu.includes(r)) ? CP.focusStage(q.map, menu) : { ...CP.buildStage(q.map, menu), kitchen: M.kitchen };
    if (q.rail) Object.assign(s, { rail: true, key: s.key + '|' });
    const k = M.wave ? 'wave' : 'hazard', h = s[k]; if (!q.storm) return q.gap > 1 ? { ...s, [k]: { ...h, every: Math.round(h.every * q.gap) }, key: s.key + '-' + q.gap } : s; return { ...s, [k]: { ...h, every: Math.max(h.warn + h.hold + 3, Math.round(h.every * 0.6)) }, key: s.key + '~' }; // พายุเข้า: มาถี่ขึ้น แรงเท่าเดิม
  };
  // เลือกเมนูของรอบ: ต้องมีจานเปิดเกม เตาไม่เกิน 3 แบบ คะแนนเฉลี่ยใกล้กับทั้งครัว แล้วเลือกชุดที่ cost รวมน้อยสุด
  CP.roundMenu = (base, cost = () => 0, rnd = Math.random) => {
    const M = CP.MAPS[base].menu, n = Math.min(CP.ROUND, M.length), avg = L => L.reduce((a, r) => a + r.pts, 0) / L.length, all = [], go = (i, L) => { if (L.length === n) { all.push(L); return; } for (let k = i; k < M.length; k++) go(k + 1, [...L, M[k]]); }; go(0, []);
    const val = L => L.reduce((a, r) => a + cost(r), 0) + Math.max(0, Math.abs(avg(L) / avg(M) - 1) - 0.12) * 40 + Math.max(0, uniq(L.flatMap(r => r.need)).length - 5) * 1.5 + rnd(), ok = all.filter(fair);
    return ok.map(L => [val(L), L]).sort((a, b) => a[0] - b[0])[0][1];
  };
  // เมนูที่เล่นอิสระสุ่มออกมาได้จริง (จากครัวนั้น มีจานเปิดเกม เตาไม่เกิน 3 แบบ) เซิร์ฟเวอร์ใช้ตรวจก่อนนับอันดับ
  const fair = L => L.some(r => r.star < 3 && r.pts <= 60) && uniq(L.map(r => r.m)).length <= 3;
  CP.roundOk = (base, menu) => menu.length === Math.min(CP.ROUND, CP.MAPS[base].menu.length) && uniq(menu).length === menu.length && menu.every(r => CP.MAPS[base].menu.includes(r)) && fair(menu);
  CP.buildStage = (base, menu) => {
    const m = CP.MAPS[base], S = m.slots, H = m.grid.length, g = withPan(m.grid, []).map(r => [...r]), old = [], cook = [];
    for (let z = 0; z < H; z++) for (let x = 0; x <= 8; x++) {
      if (CP.CRATES[g[z][x]]) { old.push([x, z]); g[z][x] = g[z][16 - x] = '.'; }
      if (S ? S.cook.some(c => c[0] === x && c[1] === z) : x === 0 && z > 0 && z < H - 1 && (g[z][0] === '#' || CP.COOKERS.includes(g[z][0]))) { cook.push([x, z]); g[z][x] = g[z][16 - x] = '#'; }
    }
    const pairs = a => a.sort((p, q) => (p[0] === 8) - (q[0] === 8)), edge = (z, c) => pairs(Array.from({ length: 8 }, (_, i) => [i + 1, z]).filter(([x]) => g[z][x] === c && g[z ? z - 1 : 1][x] === '.' && !old.some(o => o[0] === x && o[1] === z)));
    const slots = S ? S.crate : [...pairs(old), ...edge(0, '.'), ...edge(H - 1, '.'), ...edge(0, '#'), ...edge(H - 1, '#')], uses = i => menu.filter(r => r.need.includes(i)).length;
    uniq(menu.flatMap(r => r.need)).sort((a, b) => uses(b) - uses(a) || INGK.indexOf(a) - INGK.indexOf(b)).forEach((ing, k) => { const [x, z] = slots[k]; g[z][x] = g[z][16 - x] = Object.keys(CP.CRATES).find(c => CP.CRATES[c] === ing); });
    const set = uniq(menu.map(r => r.m)), load = k => menu.filter(r => r.m === k).length / set.filter(s => s === k).length;
    while (set.length < CP.LIMIT.cookers) { const k = uniq(set).sort((a, b) => load(b) - load(a) || METH.indexOf(a) - METH.indexOf(b))[0]; if (load(k) < 2) break; set.push(k); } // เตาที่มีหลายเมนูได้เพิ่มอีกใบ
    set.sort((a, b) => METH.indexOf(a) - METH.indexOf(b)).forEach((k, i) => { const [x, z] = cook[i]; g[z][x] = g[z][16 - x] = CP.COOKERS[METH.indexOf(k)]; });
    return { ...m, kitchen: 'เมนูจัดเอง', menu, grid: CP.airy(withPan(g.map(r => r.join('')), menu), m), key: m.id + ':' + menu.map(r => r.id) };
  };
  // ข้อความเตือนของอุปสรรค [ก่อนเกิด, ตอนเกิด, คำแนะนำในล็อบบี้] ← → เติมเองเมื่ออุปสรรคมีทิศ
  CP.HAZARDS = {
    tilt: ['คลื่นใหญ่! เรือจะเอียง', 'หันเข้าเคาน์เตอร์ เกาะไว้! เอียง', 'คลื่นซัดเรือเอียง หันเข้าเคาน์เตอร์แล้วเกาะไว้'],
    swash: ['คลื่นกำลังซัดขึ้นหาด!', 'หันเข้าเคาน์เตอร์ เกาะไว้!', 'คลื่นซัดขึ้นหาดแล้วลากกลับ หันเข้าเคาน์เตอร์แล้วเกาะไว้'],
    rain: ['ฟ้าครึ้ม ฝนกำลังมา!', 'ฝนเท! พื้นไม้ลื่น ระวังไถล', 'ฝนเทเป็นพัก ๆ พื้นไม้จะลื่น'],
    holes: ['น้ำแข็งร้าว! ออกจากรอยแตก', 'น้ำแข็งแตก! อย่าตกหลุม', 'น้ำแข็งแตกเป็นหลุม เห็นรอยร้าวให้รีบหลบ'],
    gull: ['นกนางนวลเล็งของอยู่!', 'นกโฉบแล้ว!', 'นกนางนวลโฉบของที่วางทิ้งไว้ ยืนเฝ้าหรือถือแล้ววิ่ง'],
    dark: ['ไฟตกแล้ว…', 'ไฟดับ! มองแสงจากเตา', 'ไฟดับเป็นพัก ๆ จำที่วางของไว้ให้ดี'],
    wind: ['พายุหิมะกำลังมา! พัดไปทาง', 'ลมแรง! เกาะเคาน์เตอร์ไว้ พัดไปทาง', 'พายุหิมะพัดจนไถล หันเข้าเคาน์เตอร์แล้วเกาะไว้'],
    fireworks: ['ช่างยิงพลุจุดประทัด! วงแดงอันตราย', 'พลุแตก! ออกจากวงแดง', 'พลุแตกเป็นจังหวะ จานในมือกระเด็นหลุด ออกจากวงแดงไว้'],
  };
  CP.LEVELS = [
    { name: 'ชิลล์', speed: 0.72, think: 0.75, fight: 0.12 },
    { name: 'ปกติ', speed: 0.86, think: 0.38, fight: 0.35 },
    { name: 'เชฟโหด', speed: 1.0, think: 0.12, fight: 0.6 },
  ];
}
