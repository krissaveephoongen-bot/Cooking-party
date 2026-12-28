const test = require('node:test'), assert = require('node:assert'), fs = require('fs');
require('../js/data.js'); globalThis.THREE = {}; require('../js/faces.js');
const P = o => ({ ko: false, heldBy: null, woozy: 0, gone: 0, y: 0, stun: 0, dashT: 0, dizzy: 0, ...o });

test('ทุกอารมณ์ที่เกมเรียกใช้มีภาพจริง และเรียงความสำคัญถูก', () => {
  const m = (p, a = {}, o = {}) => { const n = CP.mood(P(p), a, o); assert.ok(CP.FACES[n], n); return n; }, happy = { mood: { n: 'Excited', t: 1 } };
  assert.equal(m({}), 'Neutral'); assert.equal(m({}, {}, { shut: true }), 'Blink'); assert.equal(m({}, happy), 'Excited'); assert.equal(m({ ko: true }, happy), 'Panicked');
  assert.equal(m({}, {}, { tilt: { k: 0 } }), 'Scared'); assert.equal(m({}, {}, { tilt: { k: 1 } }), 'Shocked'); assert.equal(m({ chopping: true }), 'Focus'); assert.equal(m({ carry: {} }), 'EvilLaugh'); assert.equal(m({}, { still: 9 }), 'Sleepy');
  for (const f of ['js/main.js', 'js/render.js']) for (const [, n] of fs.readFileSync(f, 'utf8').matchAll(/'([A-Z][a-z]+(?:[A-Z][a-z]+)?)'/g)) if (/feel|face:/.test(f) || ['Loved', 'Excited', 'Laugh', 'Angry', 'EvilLaugh', 'Cheeky', 'Crying', 'Happy', 'Confused', 'Proud', 'Sad'].includes(n)) assert.ok(CP.FACES[n], n);
});

test('มีภาพ PNG ครบทุกตัวทุกอารมณ์', () => {
  for (const a of CP.ANIMALS) for (const n of Object.keys(CP.FACES)) assert.ok(fs.existsSync(`${__dirname}/../art/faces/${a.id}/${n}.png`), a.id + n);
});
