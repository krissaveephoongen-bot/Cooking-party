const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('ค่าเริ่มต้น: กล้องตามตัวละคร แผนที่ย่อปิด', () => { const m = src('js/main.js').match(/const ctl = (\{[^}]*\})/); const c = eval('(' + m[1] + ')'); assert.equal(c.view, 'lock'); assert.equal(c.map, 'off'); });
test('แผนที่ย่อวาดได้ทุกด่าน และมีจุดครบทุกคน', () => {
  globalThis.devicePixelRatio = 1; for (const f of ['fmath', 'data', 'sim', 'minimap']) require('../js/' + f + '.js'); let arcs = 0; const g = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'arc' ? (...a) => { arcs++; assert.ok(a.every(Number.isFinite)); } : () => {}, set: (o, k, v) => { if (k === 'fillStyle') assert.ok(v); o[k] = v; return true; } });
  for (const map of CP.MAPS) { arcs = 0; const w = new CP.World({ map, seed: 3, players: [0, 1, 2, 3].map(i => ({ animal: i, team: i >> 1, ctrl: i ? 'bot' : 'p1' })) }); CP.Minimap({ getContext: () => g, clientWidth: 140, clientHeight: 94, width: 0, height: 0 })(w, 0, 1e6); assert.ok(arcs >= 9, map.id); }
});
