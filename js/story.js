// เนื้อเรื่องโหมดเล่นคนเดียว: 100 ภารกิจเรียงตามลำดับ สำเร็จหนึ่งครั้งได้ดาวหนึ่งดวงไปซ่อมร้าน จบครัวหนึ่งจึงเปิดครัวถัดไป
// ไฟล์นี้มีแต่กติกากับบท (ทดสอบใน node ได้) ฉากร้านอยู่ที่ js/resto.js หน้าจออยู่ที่ js/storyui.js
globalThis.CP = globalThis.CP || {};
{
  // บทละหนึ่งครัว เรียงตาม CP.MAPS  rank = ชื่อร้านเมื่อซ่อมงานของบทนั้นครบ
  // บท: [คนพูด, สีหน้า, ข้อความ]  คนพูดดูที่ CP.CAST ใน js/tale.js  คำขอของแต่ละภารกิจกับสตอรี่บอร์ดก็อยู่ที่นั่น
  CP.CHAPTERS = [
    { title: 'ลมหอบสูตรยาย', rank: 'เพิงริมทาง', open: [
      ['b', 'Neutral', 'หน้าสูตรตกอยู่ตามครัวเพื่อนเก่าของยาย ทำอาหารให้เขาชิม แล้วเขาจะคืนให้ทีละหน้า'],
      ['b', 'Happy', 'ช่วยหนึ่งครั้งได้ดาวหนึ่งดวง เอาดาวมาซ่อมร้านกัน ยายกลับมาจะได้มีที่นั่ง'],
    ], close: [['k0', 'Happy', 'ยายเอ็งฝากโน้ตไว้ “บอกหลานว่าไฟแรงไป หรี่ลงหน่อย”'], ['me', 'Laugh', 'ยายแอบดูอยู่หรือไง!'], ['b', 'Excited', 'คนตลาดน้ำได้กลิ่นกุ้งย่าง ฝากเรือมารับแล้ว ไปต่อกัน']] },
    { title: 'กลิ่นเครื่องแกง', rank: 'ร้านห้องแถว', open: [
      ['k1', 'Happy', 'หน้าแกงของยายอยู่หลังตู้กับข้าวป้าเองจ้ะ อยากได้ก็เข้าครัวเลย'],
      ['me', 'Excited', 'มีผนังกับหลังคาเมื่อไร ฝนตกก็ไม่กลัวแล้ว'],
    ], close: [['k1', 'Loved', 'โน้ตจากยายจ้ะ “หลานชอบกินเผ็ด แต่ลูกค้าไม่ใช่ทุกคน”'], ['me', 'Cheeky', 'จำไว้แล้วน่า'], ['b', 'Laugh', 'แกงหอมไปสามซอย มีคนมาถามแล้วว่าร้านเปิดวันไหน']] },
    { title: 'ทาร์ตถาดที่ร้อย', rank: 'ร้านครัวเปิด', open: [
      ['k2', 'Tired', 'ฉันมีหน้าสูตรของคุณยายนะคะ แต่ทำยังไงก็ไม่เหมือน ช่วยฉันหน่อยได้ไหม'],
      ['b', 'Neutral', 'ได้เลย แต่เห็นรอยร้าวบนน้ำแข็งเมื่อไรให้รีบถอยนะ'],
    ], close: [['k2', 'Loved', 'เจอโน้ตใต้ถาดค่ะ “เคล็ดลับคือรอให้เย็นก่อน แล้วค่อยแบ่งคนอื่น”'], ['me', 'Loved', 'รสเดียวกับวันเปิดร้านเลย… ยายไปไหนต่อ?'], ['b', 'Neutral', 'รถไฟขบวนนั้นไปอ่าวตะวันตก']] },
    { title: 'เพื่อนเก่าสี่สิบปี', rank: 'ร้านประจำย่าน', open: [
      ['k3', 'Neutral', 'ผมกับยายของคุณแลกสูตรกันตอนหนุ่มสาว ผมหวงหน้าพวกนั้นมากนะ'],
      ['b', 'Cheeky', 'ระวังนกนางนวลด้วย ของวางทิ้งไว้มันคาบไปหมด'],
    ], close: [['k3', 'Happy', 'เธอฝากโน้ตไว้ “ถ้าตาปันยอมคืนให้ แปลว่าหลานเก่งแล้วจริง ๆ”'], ['me', 'Proud', 'อาจารย์คืนให้ครบทุกหน้าเลยนะ'], ['k3', 'Cheeky', 'ผมแค่อยากให้ร้านคุณมีบาร์ จะได้ไปนั่ง']] },
    { title: 'คืนไฟดับ', rank: 'ร้านต้องจอง', open: [
      ['k4', 'Laugh', 'ยายปุยลูกค้าประจำเฮีย นั่งเก้าอี้แดงทุกคืน จนอาทิตย์ก่อนก็หายไป'],
      ['me', 'Excited', 'งั้นทำให้หอมที่สุดในตลาด เผื่อยายเดินกลับมา'],
    ], close: [['k4', 'Loved', 'ใต้เก้าอี้แดงมีโน้ตอีกใบ “ร้านดังแล้วอย่าลืมคนที่ยืนต่อแถวตั้งแต่วันแรก”'], ['b', 'Laugh', 'โทรศัพท์ร้านดังทั้งคืน จองโต๊ะยาวไปถึงเดือนหน้าแล้ว']] },
    { title: 'ซึ้งร้อนกลางหิมะ', rank: 'ร้านดังในเมือง', open: [
      ['k5', 'Happy', 'ยายเพิ่งไปเมื่อเช้า รอยเท้ายังอยู่บนหิมะเลย แต่ลมแรงแบบนี้ตามไม่ทันหรอก'],
      ['me', 'Sad', 'คลาดกันอีกแล้ว…'], ['k5', 'Loved', 'งั้นอุ่นท้องก่อน แล้วเอาหน้าติ่มซำกลับไปให้ครบ'],
    ], close: [['k5', 'Happy', 'โน้ตใบนี้ยายเขียนมือสั่นเลย “เหลืออีกครัวเดียว ยายรออยู่ที่โต๊ะ”'], ['me', 'Shocked', 'รออยู่ที่โต๊ะ? โต๊ะไหน?'], ['b', 'Excited', 'มีตั๋วเรือยอชต์สองใบสอดอยู่ในโน้ต!']] },
    { title: 'โต๊ะสุดท้ายกลางทะเล', rank: 'ร้านอันดับหนึ่งของเมือง', open: [
      ['k6', 'Proud', 'ผมถือหน้าสุดท้ายไว้ให้ แต่ต้องทำเมนูของทุกครัวบนเรือผมให้ได้ก่อน'],
      ['b', 'Scared', 'เรือเอียงนะ หันเข้าเคาน์เตอร์ไว้ตอนคลื่นมา'],
    ], close: [['g', 'Loved', 'ยายตามเก็บหน้าสูตรไปฝากไว้ทีละครัว อยากรู้ว่าเอ็งจะเดินมาถึงไหม'], ['me', 'Crying', 'ร้อยภารกิจเลยนะยาย!'], ['g', 'Laugh', 'ก็ร้อยพอดีไง ไป กลับบ้าน ยายอยากเห็นร้านของเรา']] },
  ];
  CP.FINALE = [['g', 'Shocked', 'นี่… ร้านของเราจริง ๆ เหรอ'], ['me', 'Laugh', 'ขอบคุณทุกคนที่มา วันนี้ยายเลี้ยงเอง!'], ['g', 'Cheeky', 'รูปปั้นนั่นจมูกใหญ่ไปนะ แต่ยายชอบ'], ['b', 'Excited', 'เปลี่ยนแบบของในร้านได้ตลอด แล้วเตรียมตัวไว้ เรายังมีที่ดินริมทะเลอีกผืน']];

  // งานซ่อมร้าน  ch = บท, cost = ดาว, styles = แบบให้เลือก (ไม่มี = แบบเดียว), at = จุดในฉากที่ป้ายงานลอยอยู่, say = พี่เลี้ยงพูดตอนเสร็จ
  const t = (ch, id, cost, name, at, say, styles) => ({ ch, id, cost, name, at, say, styles });
  CP.TASKS = [
    t(0, 'clear', 1, 'เก็บซากพายุ ถางหญ้า', [0, 1, 0.5], 'โล่งแล้ว! เห็นเป็นร้านในหัวเลย'),
    t(0, 'floor', 3, 'ปูพื้นร้าน', [2.5, 0.4, 1.5], 'พื้นใหม่เดินแล้วเด้งเท้าเลย', ['ไม้อุ่น', 'กระเบื้องหมากรุก', 'หินขัดพาสเทล']),
    t(0, 'stove', 2, 'ตั้งเตาตัวแรก', [-5.4, 1.4, -3.6], 'ไฟติดแล้ว! จะผัดอะไรก่อนดี'),
    t(0, 'table', 4, 'โต๊ะชุดแรก', [-3.2, 1.2, 1], 'ลูกค้าคนแรกมานั่งแล้ว เห็นไหม!', ['โต๊ะไม้ปิกนิก', 'โต๊ะผ้าลายตาราง', 'โต๊ะหินอ่อน']),
    t(1, 'walls', 4, 'ก่อผนังร้าน', [4, 2.4, -4.6], 'มีผนังแล้ว ลมไม่พัดผ้ากันเปื้อนปลิวอีก', ['ครีมไม้สน', 'อิฐแดง', 'เขียวมินต์']),
    t(1, 'roof', 4, 'มุงหลังคา', [-3, 4.9, -4.2], 'ฝนตกก็ขายได้แล้ว', ['กระเบื้องแดง', 'กันสาดลายทาง', 'หลังคาทองแดงเขียว']),
    t(1, 'sign', 2, 'แขวนป้ายร้าน', [0, 5.6, -3.6], 'ป้ายใหม่ ชื่อเดิม ยายต้องยิ้มแน่'),
    t(1, 'lamps', 2, 'แขวนโคมไฟ', [4.6, 3.9, 3.8], 'ไฟนวล ๆ แบบนี้ อะไรก็น่ากินไปหมด'),
    t(2, 'kitchen', 5, 'สร้างครัวเปิด', [-3.6, 1.6, -2.6], 'ใครเดินผ่านก็เห็นเราผัดไฟลุก', ['เคาน์เตอร์ไม้โอ๊ก', 'ครัวสเตนเลส', 'กระเบื้องฟ้าขาว']),
    t(2, 'shelf', 2, 'ชั้นหม้อกระทะ', [-4.4, 2.9, -4.6], 'หม้อทองแดงของยายกลับมาแขวนที่เดิม'),
    t(2, 'cake', 4, 'ตู้ขนม', [2.4, 1.9, -3.8], 'เด็ก ๆ เอาหน้าแนบกระจกกันทั้งแถวแล้ว', ['ตู้ชมพู', 'ตู้ไม้วินเทจ', 'ตู้กระจกทอง']),
    t(2, 'window', 3, 'หน้าต่างบานใหญ่', [5.2, 2.8, -4.6], 'แดดเช้าส่องถึงโต๊ะพอดี', ['บานโค้ง', 'บานสี่เหลี่ยม', 'กระจกสี']),
    t(3, 'tables', 4, 'เพิ่มโต๊ะให้เต็มร้าน', [2.2, 1.2, 1.4], 'รับลูกค้าได้ทั้งครอบครัวแล้ว'),
    t(3, 'plants', 2, 'ต้นไม้ในร้าน', [-7, 1.7, 2.8], 'เขียวไปทั้งร้าน อย่าลืมรดน้ำล่ะ'),
    t(3, 'board', 3, 'กระดานเมนูหน้าร้าน', [2.5, 1.7, 9.3], 'เขียนเมนูวันนี้ตัวโต ๆ คนเดินผ่านต้องหยุดอ่าน'),
    t(3, 'bar', 6, 'บาร์นั่งดูเชฟ', [6.2, 1.8, -1.6], 'นั่งตรงนี้ดีสุดแล้ว เห็นเชฟผัดใกล้ ๆ', ['ไม้ฮิโนกิ', 'บาร์หินดำ', 'บาร์ทะเลฟ้า']),
    t(4, 'terrace', 4, 'ลานนั่งหน้าร้าน', [-5, 1.4, 6.8], 'กินข้าวรับลมเย็น ๆ ดีจะตาย', ['ร่มแดงขาว', 'ร่มฟ้าทะเล', 'ร่มใบจาก']),
    t(4, 'fairy', 2, 'ไฟราวหน้าร้าน', [4.6, 3.4, 8], 'เหมือนมีดาวลงมากินข้าวด้วย'),
    t(4, 'art', 2, 'ภาพบนผนัง', [0.1, 2.9, -4.6], 'รูปยายวันเปิดร้านวันแรก', ['ภาพวาดยาย', 'ภาพทะเล', 'ภาพผลไม้']),
    t(4, 'music', 4, 'เวทีเปียโน', [6, 2, 2.4], 'มีเพลงสดทุกเย็น ลูกค้านั่งยาวเลย', ['เปียโนดำ', 'เปียโนขาว', 'เปียโนแดง']),
    t(4, 'scooter', 3, 'รถส่งอาหาร', [10.8, 1.8, 6.4], 'ทีนี้คนอยู่ไกลก็ได้กินแล้ว ปี๊น ๆ', ['คันแดง', 'คันเหลือง', 'คันฟ้า']),
    t(5, 'hearth', 5, 'เตาผิง', [-7.2, 2, -0.4], 'อุ่นถึงอุ้งเท้าเลย', ['เตาอิฐ', 'เตาหินอ่อน', 'เตาไม้แกะ']),
    t(5, 'rug', 3, 'พรมผืนใหญ่', [0, 0.5, 2.8], 'พรมนุ่มจนไม่กล้าเหยียบ', ['พรมแดงทอง', 'พรมน้ำเงิน', 'พรมใบไม้']),
    t(5, 'chandelier', 5, 'โคมระย้า', [0, 3.8, 0.8], 'ใครเข้ามาก็ต้องเงยหน้ามอง', ['คริสตัล', 'กระทะทองแดง', 'ดอกไม้แก้ว']),
    t(5, 'balloon', 3, 'บอลลูนโฆษณาร้าน', [-12.2, 6.4, -2.4], 'เห็นชื่อร้านเราไปถึงเมืองข้าง ๆ', ['ลายแดงขาว', 'ลายฟ้าทอง', 'ลายสายรุ้ง']),
    t(6, 'loft', 6, 'ต่อชั้นสอง', [4.6, 5.6, -3.8], 'ชั้นสองเห็นวิวทั้งเมือง โต๊ะนี้ต้องจองข้ามปี'),
    t(6, 'gate', 4, 'ซุ้มทางเข้ากับพรมแดง', [0, 3.6, 4.6], 'เดินเข้าร้านทีอย่างกับดารา', ['เสาทอง', 'ซุ้มดอกไม้', 'ซุ้มหินขาว']),
    t(6, 'statue', 4, 'รูปปั้นยาย', [-10.8, 3.2, 6.2], 'ยายถือทัพพีคู่ใจ มองร้านของเราอยู่ตรงนี้แล้ว'),
    t(6, 'fountain', 4, 'น้ำพุหน้าร้าน', [0, 2, 9.4], 'ตรงนี้เคยมีแต่หญ้ารก ดูตอนนี้สิ มีน้ำพุด้วย!'),
  ];
  // ภาคสอง (js/tale2.js): บทต่อจากเดิม ใช้ครัวเดิมซ้ำด้วยโจทย์ใหม่ และของต่อเติมร้านที่ต้องผ่าน "ภารกิจอัปเกรด" ของมันก่อน
  const P2 = CP.PART2 || { chapters: [], tasks: [], plan: [] }, ONE = CP.PART_ONE = CP.CHAPTERS.length;
  CP.CHAPTERS.push(...P2.chapters); CP.TASKS.push(...P2.tasks.map(a => t(...a)));
  // ร้านแต่ละแห่ง: บท from ถึงก่อน to เป็นของร้านนั้น ดาวแยกกระเป๋ากัน  เพิ่มร้านใหม่ = เพิ่มบท งาน และหนึ่งบรรทัดตรงนี้ (ฉากอยู่ที่ LOT ใน js/resto.js)
  // ชื่อระดับไต่ข้ามร้าน: ร้านแรกจบที่ร้านดัง ร้านสองจบที่ภัตตาคาร คำว่า "สุดยอดภัตตาคาร" เก็บไว้ให้ร้านสุดท้ายของเกม
  CP.SHOPS = [{ name: 'ร้านคุณยาย', zero: 'ลานร้าง', from: 0, to: ONE }, { name: 'สาขาริมน้ำ', zero: 'ตึกเก่าริมน้ำ', from: ONE, to: CP.CHAPTERS.length }];
  const shopOf = CP.shopOf = c => Math.max(0, CP.SHOPS.findIndex(s => c < s.to));
  const mapOf = c => c % CP.TALE_MAPS; // บทที่ c เล่นที่ครัวไหน  (CP.TALE_MAPS จาก data.js: ครัวปกติ ครัวใหญ่ 4x4 ไม่อยู่ในเนื้อเรื่อง ถึงจะไม่เลื่อนบท)

  /* ---------- 100 ภารกิจ เรียงตามลำดับเล่น ----------
     'จาน' = เก็บหน้าสูตรใหม่  'ชนิด:จาน+จาน|ชื่อภารกิจ' = โจทย์จากลูกค้า ใช้เฉพาะจานที่เก็บสูตรแล้ว
     ในบทหนึ่งไล่จากจานง่ายไปยาก: สูตรใหม่ เล่นซ้ำจานที่เพิ่งได้ แล้วค่อยหลายจาน ลำดับบทพูดใน js/tale.js ต้องตรงกัน
     จำนวนต่อบทต้องเท่ากับราคางานซ่อมของบทนั้นรวมกัน (มีเทสต์คุม) */
  CP.JOBS = {
    page: ['สูตรใหม่', 'เสิร์ฟให้สำเร็จ 1 จาน'], fast: ['ด่วน', 'จานเดียว แต่เวลาน้อย'], set: ['ชุดใหญ่', 'เสิร์ฟให้ครบทุกจาน ทำจานไหนก่อนก็ได้'],
    queue: ['ตามคิว', 'ออร์เดอร์มาทีละใบ เสิร์ฟแล้วใบถัดไปจึงมา'], clean: ['ห้ามไหม้', 'เสิร์ฟให้ครบ ถ้ามีอะไรไหม้แม้แต่ครั้งเดียวต้องเริ่มใหม่'],
    swap: ['แลกสูตร', 'ทำเมนูของครัวอื่นที่นี่ เตากับลังย้ายที่แล้ว'], batch: ['สั่งซ้ำ', 'จานเดิมหลายที่ เตรียมทีเดียวพร้อมกันจะไวกว่า'], hurry: ['ลูกค้าใจร้อน', 'แต่ละใบมีเวลาของตัวเอง ใบไหนหมดเวลาก่อนต้องเริ่มใหม่'],
    storm: ['พายุเข้า', 'อุปสรรคของครัวนี้มาถี่กว่าปกติ'], feast: ['งานใหญ่', 'ห้าจาน บนรางมีได้ครั้งละสามใบ เสิร์ฟหนึ่งใบใบใหม่ก็มา'],
  };
  const PLAN = [
    ['friedeggs', 'friedchicken', 'grillfish', 'set:friedeggs+friedchicken|มื้อเช้าคนออกเรือ', 'cocoshake', 'grillsquid', 'set:grillfish+cocoshake|คู่รักริมหาด', 'bbqshrimp', 'set:grillfish+friedchicken+cocoshake|โต๊ะใหญ่ของกำนันเกาะ', 'steamfish'],
    ['tomyum', 'mangorice', 'pudding', 'queue:mangorice+pudding|ของหวานทีละลำเรือ', 'clearsoup', 'set:clearsoup+clearsoup|ซุปอุ่น ๆ ให้ฝาแฝด', 'fast:tomyum|แม่ค้าเรือเร่จะออกแล้ว', 'redcurry', 'somtam', 'greencurry', 'queue:tomyum+clearsoup+mangorice|สำรับพระฉันเพล', 'set:tomyum+greencurry+mangorice|งานบุญตลาดน้ำ'],
    ['berryshake', 'mangoshake', 'set:berryshake+mangoshake|เด็กสเกตหิวน้ำ', 'twinshake', 'fast:twinshake|พักครึ่งฮอกกี้', 'eggtart', 'clean:eggtart+eggtart|ทาร์ตหน้าเนียน', 'queue:twinshake+eggtart+berryshake|กรรมการสามคน', 'berrycake', 'set:eggtart+berrycake+mangoshake|วันเกิดเพนกวิน', 'shrimppizza', 'pizza', 'clean:pizza+shrimppizza|เตาอบใบเก่าของยาย', 'set:pizza+eggtart+twinshake|ปาร์ตี้ปิดลานน้ำแข็ง'],
    ['sushi', 'set:sushi+sushi|นักดำน้ำสองคน', 'tempura', 'fast:tempura|ทันก่อนพระอาทิตย์ตก', 'takoyaki', 'fast:takoyaki|เรือเที่ยวสุดท้าย', 'queue:takoyaki+sushi|คู่รักสั่งเพิ่ม', 'clean:tempura+takoyaki|กรอบทองไม่มีดำ', 'bibimbap', 'ramen', 'set:ramen+sushi+tempura|ช่างภาพแสงเย็น', 'okonomiyaki', 'queue:sushi+okonomiyaki+tempura|นักชิมปลอมตัว', 'clean:ramen+bibimbap|ข้าวก้นหม้อต้องพอดี', 'set:sushi+takoyaki+ramen+bibimbap|เทศกาลโคมลอยน้ำ'],
    ['mooping', 'porkfry', 'fast:mooping|วินมอเตอร์ไซค์รอหน้าร้าน', 'friedrice', 'omeletrice', 'clean:friedrice+omeletrice|ไข่ต้องเหลืองนวล', 'set:porkfry+friedrice+mooping|กะดึกโรงพยาบาล', 'kale', 'fast:kale|ลูกค้าจอดรถรอ', 'queue:mooping+mooping+kale|แถวยาวหน้าเตา', 'padthai', 'queue:friedrice+padthai+omeletrice|ดารามากินเงียบ ๆ', 'set:padthai+padthai+mooping|ทัวร์ลงสองโต๊ะ', 'clean:kale+padthai+porkfry|กระทะร้อนแต่ห้ามไหม้', 'set:padthai+kale+omeletrice+mooping|คืนปิดถนนคนเดิน'],
    ['steamegg', 'hakao', 'set:hakao+steamegg|มื้อเช้ากลางหิมะ', 'fast:steamegg|นักสกีมือชา', 'baopork', 'fast:baopork|รถไฟจอดห้านาที', 'queue:baopork+hakao+hakao|เข่งซ้อนเข่ง', 'teppan', 'clean:teppan+steamegg+hakao|กระทะเหล็กของปู่', 'spaghetti', 'set:spaghetti+steamegg+hakao|ครอบครัวหมีขาว', 'clean:baopork+spaghetti|เส้นลวกพอดี', 'queue:teppan+spaghetti|เชฟคู่แข่งมาลองของ', 'set:baopork+baopork+teppan|ทีมกู้ภัยหิมะ', 'queue:spaghetti+hakao+teppan+steamegg|กรรมการดาวทองมาแล้ว', 'set:teppan+spaghetti+baopork+hakao|งานเลี้ยงข้ามปี'],
    ['grillsquid', 'grillfish', 'fast:grillfish|กัปตันเหลือเวลาไม่มาก', 'mooping', 'set:grillsquid+grillfish+mooping|ลูกเรือเปลี่ยนกะ', 'tomyum', 'clean:mooping+tomyum|คลื่นโยกก็ห้ามไหม้', 'tempura', 'fast:tempura|ก่อนคลื่นลูกถัดไป', 'clearsoup', 'queue:clearsoup+tempura+grillsquid|ดาดฟ้าชั้นหนึ่ง', 'steamfish', 'set:tomyum+steamfish+mooping|โต๊ะเจ้าของเรือ', 'clean:grillfish+tempura+clearsoup|เชฟรับเชิญบนเรือ', 'queue:steamfish+tomyum+grillfish|นักวิจารณ์สามสำนัก', 'set:tempura+tempura+mooping+clearsoup|งานแต่งกลางทะเล', 'clean:tomyum+steamfish+grillsquid|หน้าสุดท้ายของยาย', 'queue:tomyum+steamfish+tempura+grillfish|มื้อเปิดร้านใหม่'],
  ];
  const LAST = () => CP.CHAPTERS.length;
  CP.QUEST_TIME = [0, 120, 150, 180]; // วินาทีของภารกิจสูตรใหม่ ตามดาวความยาก
  const WORK = [0, 34, 42, 52]; // วินาทีที่คนเล่นคล่องใช้ต่อจาน ใช้คิดเวลาของโจทย์ลูกค้า
  const EASE = { swap: 1.4, batch: 1.1, hurry: 1.3, storm: 1.35, feast: 1.35, set: 1.15, queue: 1.2, clean: 1.25, fast: 1.2 };
  const PACE = { snow: 1.6 }, SLOW = { blend: 18 }, RICE = 6; // ครัวหิมะทำช้ากว่าครัวอื่นมาก ของปั่นต้องรอเครื่อง จานข้าวต้องรอหม้อหุง จึงให้เวลาเพิ่ม
  const LOOSE = [1.9, 1.8, 1.7, 1.6, 1.5, 1.4, 1.3, 1.2, 1.17, 1.14, 1.11, 1.08, 1.05, 1]; // เวลาตึงขึ้นทีละบท ภาคสองเป็นตัวคูณของ EASE
  // บทแรก ๆ อาหารไหม้ช้าและอุปสรรคมาห่างกว่าปกติ แล้วค่อย ๆ กลับมาเต็มที่ในบทสี่
  // ภาคแรกทุกครัวไล่สามขั้น: calm ข้อแรกมีรั้วและไม่มีอุปสรรค → ถึงข้อที่ rail มีอุปสรรคแต่ยังมีรั้ว (ข้อแรกของช่วงนี้คือบทเรียน อุปสรรคมาเร็ว) → เอารั้วออก
  const SOFT = [{ burn: 1.8, gap: 1.6, calm: 6, rail: 8 }, { burn: 1.5, gap: 1.4, calm: 4, rail: 6 }, { burn: 1.25, gap: 1.2, calm: 4, rail: 6 }, { calm: 3, rail: 5 }, { calm: 3, rail: 5 }, { calm: 3, rail: 5 }, { calm: 3, rail: 5 }, ...Array(6).fill({ calm: 1 })];
  CP.MISSIONS = [...PLAN, ...P2.plan].flatMap((list, c) => list.map((line, at) => {
    const [body, title, up = ''] = line.split('|'), [a, b] = body.split(':'), kind = b ? a : 'page', map = mapOf(c), dishes = (b || a).split('+').map(id => CP.RECIPES.find(r => r.id === id)); // up = ของต่อเติมที่ภารกิจนี้ปลดล็อก
    if (dishes.some(r => !r)) throw new Error('ภารกิจอ้างจานที่ไม่มีในครัว: ' + line);
    const job = r => (WORK[r.star] + (SLOW[r.m] || 0) + (r.need.includes('rice') ? RICE : 0)) * (PACE[CP.MAPS[map].id] || 1), work = dishes.reduce((n, r) => n + job(r), 0), loose = c < ONE ? LOOSE[c] : (EASE[kind] || 1.25) * (LOOSE[c] || 1), soft = SOFT[c] || {}; // ภาคสองคิดเวลาตามชนิดโจทย์
    const time = kind === 'page' ? CP.QUEST_TIME[dishes[0].star] : kind === 'fast' ? 25 + work * loose : 40 + work * loose;
    let sum = 0; const due = kind === 'hurry' ? dishes.map(r => (sum += job(r), (55 + sum * loose) / (55 + work * loose))) : null; // ใบแรกหมดเวลาก่อน ใบสุดท้ายหมดพร้อมภารกิจ
    const learn = !!soft.rail && at === soft.calm, W = CP.MAPS[map].wave || CP.MAPS[map].hazard; // lead = เร่งนาฬิกาของอุปสรรค ให้คำเตือนแรกของบทเรียนมาที่วินาทีที่ 10
    return { c, map, up, due, kind, calm: at < (soft.calm || 0), rail: at < (soft.rail || 0), learn, lead: learn ? Math.round(W.every * (soft.gap || 1)) - W.warn - W.hold - 10 : 0, burn: soft.burn || 1, gap: soft.gap || 1, storm: kind === 'storm' || (kind === 'feast' && c % 2 === 1), open: kind === 'feast' ? 3 : 0, dishes, r: dishes[0], title: title || dishes[0].name, time: Math.round(time / 5) * 5, clean: kind === 'clean', queue: kind === 'queue' };
  })).map((m, i) => ({ ...m, n: i + 1, ask: CP.SAY[i][0], thanks: CP.SAY[i][1] }));
  for (const m of CP.MISSIONS) if (m.up) CP.TASKS.find(k => k.id === m.up).from = m.n; // งานต่อเติมชิ้นนี้เปิดหลังผ่านภารกิจที่ from

  /* ---------- โควตาต่อวัน ----------
     นับเฉพาะภารกิจที่ทำสำเร็จ แพ้แล้วลองใหม่ไม่เสียสิทธิ์  วันแรกได้มากกว่าเพื่อให้จบบทแรกและเห็นร้านโตหนึ่งขั้น */
  CP.DAILY = { on: false, first: 10, each: 5 }; // ปิดโควตาชั่วคราว ตั้ง on: true เพื่อเปิดกลับ (เซิร์ฟเวอร์ใช้ค่าเดียวกัน)
  CP.OPEN_ALL = false; // ปกติเปิดทีละด่านตามที่ผ่าน ตั้ง true เฉพาะตอนลองเล่นในเครื่อง: เล่นข้อไหนก็ได้ ไม่มีโควตา ทุกครัวไม่ล็อก
  CP.clock = () => Date.now(); // เทสต์เปลี่ยนเวลาได้ตรงนี้
  CP.zone = null; // นาทีที่เร็วกว่า UTC ถ้ามีบัญชีจะใช้เวลาไทยเหมือนเซิร์ฟเวอร์ (420)
  const local = () => { const t = CP.clock(); return t + (CP.zone ?? -new Date(t).getTimezoneOffset()) * 6e4; }, today = () => Math.floor(local() / 864e5); // วันตามเวลาเครื่อง ขึ้นวันใหม่ตอนเที่ยงคืน

  // สูตรตั้งต้นที่ทุกคนใช้ตั้งด่านแบทเทิลได้: สี่จานแรกของเนื้อเรื่อง ที่เหลือต้องเปิดสูตรเองก่อน
  CP.STARTERS = [...new Set(CP.MISSIONS.flatMap(m => m.dishes))].slice(0, 4);
  class Story {
    // เซฟแยกตามร้าน { v, shops: { home: {…} }, day } ร้านใหม่ในอนาคตเพิ่มคีย์ใน shops ได้เลย คีย์ที่เวอร์ชันนี้ไม่รู้จักจะถูกเก็บไว้ครบ
    constructor(save, shop = 'home') { this.load(save, shop); }
    load(save, shop = this.shop) { // save จากเครื่องอาจเก่าหรือเสีย
      const ob = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : {}), file = ob(save), s = ob(ob(file.shops)[shop]); this.shop = shop; this.file = file; const int = (v, a, b) => (Number.isInteger(v) ? Math.max(a, Math.min(b, v)) : a); this.built = {}; this.seen = {};
      this.n = int(s.n, 0, CP.MISSIONS.length); this.tries = int(s.tries, 0, 99); // n = ภารกิจที่ทำสำเร็จแล้ว, tries = แพ้ภารกิจปัจจุบันมากี่ครั้ง
      const d = ob(file.day); this.day = { d: int(d.d, 0, 1e6), used: int(d.used, 0, 99), max: d.max === CP.DAILY.first ? CP.DAILY.first : CP.DAILY.each }; if (!this.day.d) this.day = { d: today(), used: 0, max: this.n ? CP.DAILY.each : CP.DAILY.first };
      for (const k of CP.TASKS) { const v = ob(s.built)[k.id]; if (Number.isInteger(v) && v >= 0 && v < (k.styles || [0]).length && this.stars(shopOf(k.ch)) >= k.cost && (k.from ? this.n >= k.from : this.ready(k))) this.built[k.id] = v; } // ของที่ผ่านภารกิจอัปเกรดแล้วยังอยู่เสมอ แม้เพิ่มงานใหม่แทรกในบทก่อนหน้า
      if (this.view > this.active) this.view = null;
      for (const k in ob(s.seen)) this.seen[k] = 1;
    }
    // โควตา: ขึ้นวันใหม่จึงเติม ย้อนนาฬิกากลับไม่ได้เพิ่ม
    get left() { if (CP.OPEN_ALL || !CP.DAILY.on) return Infinity; if (today() > this.day.d) this.day = { d: today(), used: 0, max: CP.DAILY.each }; return Math.max(0, this.day.max - this.day.used); }
    get wait() { return Math.ceil((864e5 - local() % 864e5) / 6e4) + Math.max(0, this.day.d - today()) * 1440; } // นาทีจนกว่าจะเติม
    list(c) { return CP.MISSIONS.filter(m => m.c === c); }
    has(c, r) { const L = CP.MISSIONS.filter(m => m.kind === 'page' && m.r === r), own = L.filter(m => m.c === c); return (own.length ? own : L).some(m => m.n <= this.n); } // บางจานของครัวนี้ได้สูตรจากบทอื่น
    count(c) { return this.list(c).filter(m => m.n <= this.n).length; }
    full(c) { return this.count(c) === this.list(c).length; }
    open(c) { return c === 0 || this.full(c - 1); } // ทำภารกิจครัวก่อนหน้าครบแล้วจึงเข้าได้
    get next() { return CP.MISSIONS[this.n] || null; }
    can(m) { return !!m && (CP.OPEN_ALL || m.n <= this.n || (m === this.next && this.left > 0 && !this.gate)); }
    get gate() { return !CP.OPEN_ALL && !!this.next && this.next.c >= ONE && this.level < ONE; } // ภาคสองเริ่มเมื่อซ่อมร้านภาคแรกครบ (จบภาคแรกมีดาวพอเสมอ) // ข้อที่ผ่านแล้วเล่นซ้ำได้เสมอ (ไม่ได้ดาวเพิ่ม ไม่ใช้โควตา) ข้อถัดไปเปิดเมื่อผ่านข้อก่อนหน้า
    get chapter() { return this.next ? this.next.c : LAST() - 1; }
    time(m) { return m !== this.next ? m.time : m.time + Math.round(m.time * 0.15 * Math.min(3, this.tries) / 5) * 5; } // แพ้แล้วได้เวลาเพิ่ม 15% ต่อครั้ง สูงสุดสามครั้ง
    win(m) { if (m !== this.next || !this.left) return false; this.n++; if (this.left !== Infinity) this.day.used++; this.tries = 0; return true; }
    lose(m) { if (m === this.next) this.tries = Math.min(99, this.tries + 1); }
    get pages() { return CP.MISSIONS.filter(m => m.kind === 'page' && m.n <= this.n).length; }
    get allPages() { return CP.MISSIONS.filter(m => m.kind === 'page').length; }
    get total() { return CP.MISSIONS.length; }
    // ร้านที่กำลังทำเนื้อเรื่องอยู่ กับร้านที่กำลังเปิดดู (view ตั้งจากหน้าจอ ไม่ลงเซฟ)
    get active() { return this.level < ONE ? 0 : this.next ? shopOf(this.next.c) : CP.SHOPS.length - 1; }
    get at() { return this.view ?? this.active; }
    stars(sh = this.at) { const S = CP.SHOPS[sh], own = CP.MISSIONS.reduce((n, m) => n + (m.n <= this.n && m.c >= S.from && m.c < S.to ? 1 : 0), 0); return own - CP.TASKS.reduce((n, k) => n + (k.id in this.built && shopOf(k.ch) === sh ? k.cost : 0), 0); }
    items(sh = this.at) { return CP.TASKS.filter(k => shopOf(k.ch) === sh); } // งานทั้งหมดของร้านนั้น
    // งานเปิดให้ทำเมื่อบทก่อนหน้าซ่อมครบ และงานแรกสุดคือเก็บซาก
    ready(k) { return !(k.id in this.built) && this.n >= (k.from || 0) && (k.id === 'clear' || 'clear' in this.built) && CP.TASKS.every(q => q.ch >= k.ch || q.id in this.built); }
    tasks(sh = this.at) { return this.items(sh).filter(k => this.ready(k)); }
    build(id, style = 0) { const k = CP.TASKS.find(k => k.id === id); if (!k || !this.ready(k) || this.stars(shopOf(k.ch)) < k.cost) return false; this.built[id] = 0; return this.restyle(id, style); }
    restyle(id, style) { const k = CP.TASKS.find(k => k.id === id); if (!(id in this.built) || !(style >= 0 && style < (k.styles || [0]).length)) return false; this.built[id] = style; return true; }
    parts(c) { return CP.TASKS.filter(k => k.ch === c); } // งานในร้านของบทนั้น
    get level() { let n = 0; while (n < LAST() && CP.TASKS.every(k => k.ch !== n || k.id in this.built)) n++; return n; } // 0 = ลานร้าง … 7 = ร้านแรกเสร็จ 14 = ร้านสองเสร็จ
    get step() { const S = CP.SHOPS[this.at]; return Math.max(S.from, Math.min(S.to - 1, this.level)); } // บทที่ร้านนี้กำลังซ่อมอยู่
    get rank() { return this.rankOf(this.at); }
    rankOf(sh) { const S = CP.SHOPS[sh], n = Math.min(this.level, S.to); return n > S.from ? CP.CHAPTERS[n - 1].rank : S.zero; }
    // บทสนทนาที่ยังไม่ได้เล่น เรียงตามลำดับเรื่อง
    talk() {
      const out = [], ONE_DONE = this.level >= ONE, add = (id, c, kind, o) => { if (!this.seen[id]) out.push({ id, c, kind, ...o }); };
      CP.CHAPTERS.forEach((ch, c) => { if (c === ONE && ONE_DONE) { add('bz', ONE - 1, 'board', { pages: CP.BOARD_END.slice(1) }); add('end', ONE - 1, 'end', { lines: CP.FINALE }); } if (!this.open(c) || (c >= ONE && !ONE_DONE)) return; const half = this.count(c) >= Math.ceil(this.list(c).length / 2); add('b' + c, c, 'board', { pages: CP.BOARDS[c] }); add('o' + c, c, 'open', { lines: ch.open }); if (half) add('m' + c, c, 'beat', { lines: CP.BEATS[c] }); if (this.full(c)) { if (c === ONE - 1) add('bg', c, 'board', { pages: CP.BOARD_END.slice(0, 1) }); add('c' + c, c, 'close', { lines: ch.close }); } });
      if (this.level === LAST() && LAST() > ONE) { add('by', LAST() - 1, 'board', { pages: CP.BOARD_LAST }); add('fin', LAST() - 1, 'end', { lines: P2.finale }); } return out;
    }
    save() { const shops = this.file.shops; return { ...this.file, v: 1, day: this.day, shops: { ...(shops && typeof shops === 'object' && !Array.isArray(shops) ? shops : {}), [this.shop]: { n: this.n, tries: this.tries, built: this.built, seen: this.seen } } }; }
  }
  CP.Story = Story;
}
