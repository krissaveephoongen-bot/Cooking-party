// ทุกไอคอนที่หน้าเว็บเรียกต้องมีอยู่จริง และภาพของมันต้องอยู่ใน art/ui/ico
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
for (const f of ['fmath', 'data', 'sim', 'bot', 'tale', 'tale2', 'story', 'icons']) require(`../js/${f}.js`);
test('ไอคอนที่ใช้มีครบ', () => {
  const src = ['index.html', ...fs.readdirSync(path.join(R, 'js')).map(f => 'js/' + f)].map(f => fs.readFileSync(path.join(R, f), 'utf8')).join('\n'), used = new Set([...src.matchAll(/['"#]i-([a-z]+)['"]|\b(?:svg|CP\.ico)\('([a-z]+)'/g)].map(m => m[1] || m[2]));
  assert.ok(used.size > 20); for (const n of [...used, ...Object.keys(CP.METHODS), ...Object.keys(CP.JOBS).map(k => CP.JOBICON[k] || k)]) assert.ok(CP.ICONS.includes(n), 'ไม่มีไอคอน ' + n);
  for (const n of CP.DISHPICS) { assert.ok(CP.RECIPES.some(r => r.id === n), 'ไม่มีสูตร ' + n); assert.ok(fs.existsSync(path.join(R, CP.dishPic('plate:' + n))), 'ไม่มีภาพจาน ' + n); }
  for (const n of [...CP.PICS, 'coin', 'coinoff']) assert.ok(fs.existsSync(path.join(R, 'art/ui/ico', n + '.webp')), 'ไม่มีภาพ ' + n);
});
