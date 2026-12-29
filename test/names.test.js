// ชื่อบน CP ใช้ร่วมกันทุกไฟล์ ประกาศซ้ำคนละไฟล์จะเขียนทับกันเงียบ ๆ
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
// clock กับ zone: account.js ตั้งใจแทนนาฬิกาเครื่องด้วยเวลาเซิร์ฟเวอร์
test('ไม่มีชื่อบน CP ที่ประกาศซ้ำสองไฟล์', () => {
  const dir = path.join(__dirname, '../js'), at = {};
  for (const f of fs.readdirSync(dir)) for (const m of fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/\bCP\.([A-Za-z]\w*) = (?!=)/g)) (at[m[1]] = at[m[1]] || new Set()).add(f);
  assert.deepEqual(Object.entries(at).filter(([k, s]) => s.size > 1 && !['clock', 'zone'].includes(k)).map(([k, s]) => `${k}: ${[...s].join(', ')}`), []);
});
