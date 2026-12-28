// ส่งออกภาพเมนูจาก js/menu.js เป็นไฟล์: node tools/menu-art.js → art/menu/*.svg และ menu.json
'use strict';
const fs = require('fs'), path = require('path');
require('../js/menu.js');
const out = path.join(__dirname, '..', 'art', 'menu'); fs.mkdirSync(out, { recursive: true });
for (const m of CP.MENU) fs.writeFileSync(path.join(out, m[0] + '.svg'), CP.menuSvg(m) + '\n');
fs.writeFileSync(path.join(out, 'menu.json'), JSON.stringify(CP.MENU.map(([id, name, need]) => ({ id, name, need, file: id + '.svg' })), null, 1) + '\n');
console.log(CP.MENU.length + ' เมนู');
