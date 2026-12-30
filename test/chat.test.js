// อีโมจิด่วนกับไมค์: การนับครั้ง การกันรัว และใครได้ยินใคร
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
require('../js/data.js'); globalThis.THREE = {}; require('../js/faces.js'); require('../js/chat.js'); const CP = globalThis.CP;
test('อีโมจิ 8 แบบมีสีหน้าจริงทุกแบบ', () => { assert.equal(CP.EMOTES.length, 8); for (const [e, t, f] of CP.EMOTES) assert.ok(e && t && CP.FACES[f], f); assert.equal(new Set(CP.EMOTES.map(e => e[2])).size, 8); });
test('นับเฉพาะครั้งใหม่ กันรัว และข้อมูลผิดรูปไม่พัง', () => {
  const r = {}; assert.equal(CP.emoteNew(r, [3, 1], 0), -1, 'เข้ามากลางทาง ไม่เล่นของเก่า'); assert.equal(CP.emoteNew(r, [3, 1], 50), -1); assert.equal(CP.emoteNew(r, [4, 2], 100), 2); assert.equal(CP.emoteNew(r, [5, 2], 200), -1, 'รัว'); assert.equal(CP.emoteNew(r, [6, 0], 2000), 0);
  for (const bad of [null, 0, 'x', [], [7], [8, 99], [9, '__proto__'], [-1, 1], [1.5, 1], {}]) assert.equal(CP.emoteNew(r, bad, 9e5), -1);
  const n = {}; assert.equal(CP.emoteNew(n, 0, 0), -1); assert.equal(CP.emoteNew(n, [1, 5], 10), 5, 'ครั้งแรกหลังเข้าห้อง');
});
test('ไมค์ส่งถึงคนจริงในห้อง หรือเฉพาะทีมเดียวกัน', () => {
  const S = [{ pid: 'a', team: 0 }, { pid: '', team: 0 }, { pid: 'b', team: 1 }, { pid: 'c', team: 1 }]; assert.deepEqual(CP.voiceTo(S, 2, false), ['a', 'c']); assert.deepEqual(CP.voiceTo(S, 2, true), ['c']); assert.deepEqual(CP.voiceTo(S, 0, true), []); assert.deepEqual(CP.voiceTo(S, -1, true), []);
  assert.equal(CP.pid('kuanpui-ab3de'), 'kuanpui-ab3de'); for (const v of ['"><b>', 5, null, 'x'.repeat(65), {}]) assert.equal(CP.pid(v), '');
});
test('ปิดไมค์คือหยุดใช้ไมค์จริง และไม่มีการอัดเสียง', () => { const s = fs.readFileSync(root + '/js/chat.js', 'utf8'); assert.match(s, /getTracks\(\)\.forEach\(t => t\.stop\(\)\)/); assert.doesNotMatch(s, /MediaRecorder|fetch\(/); });
