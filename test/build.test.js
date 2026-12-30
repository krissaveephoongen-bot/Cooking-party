// ชุดไฟล์ที่ขึ้นเว็บจริง: ครบ ชี้ไฟล์ที่มีอยู่ และไม่หนักเกินเป้า
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), os = require('os'), zlib = require('zlib'), crypto = require('crypto'), { execFileSync } = require('child_process');
const R = path.join(__dirname, '..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'cp-')), size = f => fs.statSync(path.join(D, f)).size;
test.after(() => fs.rmSync(D, { recursive: true, force: true }));
test('ชุดเว็บจริงครบและไม่หนักเกินเป้า', () => {
  execFileSync('node', [path.join(R, 'tools/build.js'), path.relative(R, D)]); const html = fs.readFileSync(path.join(D, 'index.html'), 'utf8'), b = fs.readdirSync(path.join(D, 'b')), app = fs.readFileSync(path.join(D, 'b', b.find(f => /^app.*js$/.test(f))), 'utf8');
  assert.equal(b.length, 3); for (const f of b) assert.ok(html.includes('b/' + f), 'หน้าเว็บไม่ได้เรียก ' + f); assert.ok(!/src="js\//.test(html));
  const css = fs.readFileSync(path.join(D, 'b', b.find(f => /css$/.test(f))), 'utf8'), refs = [...(html + css).matchAll(/((?:art|snd)\/[\w\/.-]+\.\w+)(\?v=)?/g)]; assert.ok(refs.length > 10); for (const [, f, v] of refs) { assert.ok(fs.existsSync(path.join(D, f)), 'ไม่มีไฟล์ ' + f); assert.ok(v, 'ไม่มีรหัสไฟล์ ' + f); }
  const files = JSON.parse(/globalThis\.FILES=(\{[^}]*\})/.exec(app)[1].replace(/([{,])([A-Za-z_]\w*):/g, '$1"$2":')); for (const f of ['snd/m_home.mp3', 'art/ui/icons.webp', 'vendor/peerjs.min.js']) assert.ok(files[f], 'ไม่มีในรายการ ' + f);
  const kb = b.reduce((n, f) => n + zlib.gzipSync(fs.readFileSync(path.join(D, 'b', f))).length, 0) / 1024, art = ['art/ui/icons.webp', 'art/ui/load.jpg', 'art/ui/logo.svg'].reduce((n, f) => n + size(f), 0) / 1024;
  assert.ok(kb < 620, `โค้ดหนัก ${kb | 0} KB (เป้า 620)`); assert.ok(art < 1150, `ภาพหน้าแรกหนัก ${art | 0} KB (เป้า 1150)`);
});
test('แผ่นรวมไอคอนตรงกับไฟล์ไอคอนล่าสุด', () => {
  require('../js/icons.js'); const want = CP.PICS.map(n => n + ' ' + crypto.createHash('sha256').update(fs.readFileSync(path.join(R, 'art/ui/ico', n + '.webp'))).digest('hex').slice(0, 12));
  assert.deepEqual(fs.readFileSync(path.join(R, 'tools/atlas.txt'), 'utf8').trim().split('\n'), want, 'รัน python3 tools/atlas.py ใหม่');
});
test('สรุปจังหวะเฟรม', () => {
  require('../js/perf.js'); const s = CP.frames([...Array(98).fill(16), 60, 120]); assert.equal(s.jank, 2); assert.equal(s.mid, 16); assert.equal(s.max, 120); assert.equal(CP.frames([]), null);
});
