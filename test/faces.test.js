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

test('อารมณ์ตอนเล่นมาจากสถานการณ์จริง และทุกอารมณ์มีที่ใช้', () => {
  const p = P({ i: 0, team: 0, x: 3, z: 3, hold: null }), w = o => ({ over: false, left: 90, orders: [{ t: 60 }], players: [p], st: [], ...o }), now = (o, still = 0, mid = 'island', q = p) => { const n = CP.moodNow(w(o), q, still, mid); assert.ok(n === null || CP.FACES[n], n); return n; };
  assert.equal(now({}), null); assert.equal(now({}, 0, 'island', { ...p, hold: { burnt: true } }), 'Disgusted'); assert.equal(now({}, 0, 'island', { ...p, hold: { kind: 'plate', dish: 'pizza' } }), 'Drool'); assert.equal(now({ left: 5 }), 'Determined'); assert.equal(now({ orders: [{ t: 4 }] }), 'Worried');
  assert.equal(now({ players: [p, { ...p, team: 1, x: 4 }] }), 'Suspicious'); assert.equal(now({ players: [p, { ...p, x: 4 }] }), null); assert.equal(now({ st: [{ type: 'cook', dish: {}, x: 3, z: 2 }] }, 2), 'Hot'); assert.equal(now({}, 3, 'snow'), 'Cold');
  assert.equal(CP.mood(p, { still: 5 }, {}), 'Bored'); assert.equal(CP.mood(p, { still: 3 }, { base: 'Cold', now: true }), 'Cold'); assert.equal(CP.mood(P({ stun: 1 }), {}, {}), 'Ouch'); assert.equal(CP.mood(P({ team: 0, heldBy: { team: 0 } }), {}, {}), 'Pleading');
  const used = ['main', 'render', 'faces', 'resto', 'storyui', 'tale', 'tale2'].map(f => fs.readFileSync(`${__dirname}/../js/${f}.js`, 'utf8').replace(/^    [A-Z]\w+: \[k =>/gm, '')).join(''); for (const n of Object.keys(CP.FACES)) assert.ok(used.includes(`'${n}'`), 'ไม่มีที่ใช้ ' + n);
});

test('สัญลักษณ์อารมณ์ทุกแบบมีชิ้น 3 มิติ ไม่วาดทับหน้าในเกม', () => {
  for (const [n, [eyes, mouth]] of Object.entries(CP.FACES)) if (/k\.deco|flat2d/.test(eyes + '' + mouth)) assert.ok(CP.SIGN[n], n); for (const n of Object.keys(CP.SIGN)) assert.ok(CP.FACES[n], n);
});
