// เลขรุ่นของกติกาเกม คิดจากเนื้อไฟล์ที่มีผลต่อคะแนน  รันใหม่เมื่อแก้ไฟล์เหล่านี้: node tools/simver.js
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '../js/');
const ver = () => require('crypto').createHash('sha256').update(['fmath', 'data', 'sim', 'prank', 'bot', 'tale2', 'story', 'replay'].map(f => fs.readFileSync(dir + f + '.js', 'utf8')).join('\0')).digest('hex').slice(0, 10);
module.exports = ver;
if (require.main === module) { fs.writeFileSync(dir + 'simver.js', `// สร้างโดย tools/simver.js ห้ามแก้มือ  หน้าเว็บกับเซิร์ฟเวอร์ต้องใช้กติการุ่นเดียวกันคะแนนจึงจะตรวจได้\nglobalThis.CP = globalThis.CP || {};\nCP.SIM = '${ver()}';\n`); console.log(ver()); }
