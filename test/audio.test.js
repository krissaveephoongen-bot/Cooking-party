// ทุกชื่อเสียงที่เกมเรียกต้องมีไฟล์และตำแหน่งจริง ชื่อผิดในเกมจะเงียบเฉย ๆ ไม่มีใครรู้
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), dir = path.join(__dirname, '../js');
globalThis.window = globalThis; for (const f of ['fmath', 'data', 'sim', 'prank', 'sounds', 'audio', 'soundscape']) require('../js/' + f + '.js');
const src = Object.fromEntries(fs.readdirSync(dir).map(f => [f, fs.readFileSync(path.join(dir, f), 'utf8')])), D = CP.SOUNDS, A = CP.audio.ALIAS, shots = new Set(Object.values(D.sprites).flatMap(Object.keys)), ok = k => A[k] ? A[k].every(([n]) => n === k ? shots.has(n) : ok(n)) : shots.has(k), has = k => fs.existsSync(path.join(__dirname, '../snd', k + '.mp3'));
test('ชื่อเสียงที่เขียนตรง ๆ ในโค้ดมีครบ', () => { const L = Object.values(src).flatMap(s => [...s.matchAll(/S\.play\(([^()]*)/g)].flatMap(m => [...m[1].replace(/===? '\w+'|'\w+' in/g, '').matchAll(/'(\w+)'/g)].map(q => q[1]))).filter(k => !/_$/.test(k)); assert.ok(L.length > 25); assert.deepEqual([...new Set(L)].filter(k => !ok(k)), []); });
test('เหตุการณ์ในครัวมีเสียงครบทุกแบบ', () => {
  const ev = new Set([...(src['sim.js'] + src['prank.js'].replace(/'gag'/g, "'gag_dance'")).matchAll(/emit\([^)]*?'(\w+)'(?: : '(\w+)')?/g)].flatMap(m => [m[1], m[2]]).filter(Boolean)); for (const k of ['stir', 'start', 'taste', 'over']) ev.delete(k); assert.ok(ev.size > 20);
  const L = [...ev, 'knead', 'taste_wet', 'taste_dry', 'gold', 'splash_big', 'alarm', ...Object.keys(CP.METHODS).flatMap(m => ['start_' + m, 'stir_' + m]), ...CP.ANIMALS.flatMap(a => ['vo_' + a.id, 'ow_' + a.id]), ...CP.MAPS.filter(m => m.hazard).map(m => 'hz_' + m.hazard.type), 'tilt', 'quack', ...CP.PRANKS.map(k => 'gag_' + k.id)]; assert.deepEqual(L.filter(k => !ok(k)), []);
  for (const a of CP.ANIMALS) assert.ok(CP.VOICERATE[a.id], a.id);
});
test('ทุกด่านมีเพลงสองจังหวะ เสียงธรรมชาติ และเสียงฝีเท้า', () => {
  for (const m of CP.MAPS) { const q = CP.AMBIENT[m.id]; assert.ok(q, m.id); for (const k of ['m_' + m.id, 'm_' + m.id + '_rush', ...Object.keys(q.bed).map(k => 'a_' + k)]) assert.ok(D.loops[k] && has(k), k); assert.ok(shots.has('step_' + q.floor)); for (const n of q.now) assert.ok(ok(n[0]), n[0]); }
  for (const k of ['m_home', 'm_shop', 'm_tale', 'a_rain', 'a_storm', 'a_blizzard', 'a_night', ...Object.values(CP.COOKSOUND).map(k => 'a_' + k), ...CP.SHOPSOUND.flatMap(o => Object.keys(o).map(k => 'a_' + k))]) assert.ok(D.loops[k] && has(k), k); assert.ok(CP.SHOPSOUND.length >= 2);
});
test('ไฟล์รวมเสียงไม่ทับกัน และไม่มีไฟล์เกินมา', () => {
  for (const [s, v] of Object.entries(D.sprites)) { assert.ok(has('s_' + s)); const L = Object.values(v).flat().sort((a, b) => a[0] - b[0]); L.forEach(([a, d], i) => { assert.ok(d > 0.02); if (i) assert.ok(a >= L[i - 1][0] + L[i - 1][1] + 0.08); }); }
  const want = new Set([...Object.keys(D.loops), ...Object.keys(D.sprites).map(k => 's_' + k)]); assert.deepEqual(fs.readdirSync(path.join(__dirname, '../snd')).filter(f => f.endsWith('.mp3') && !want.has(f.slice(0, -4))), []);
});
