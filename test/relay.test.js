// ช่องทางสำรอง: หัวห้องกับผู้เข้าห้องคุยกันผ่านตาราง relay  และปฏิเสธข้อมูลแปลก ๆ
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { PGlite } = require('@electric-sql/pglite'), relay = require('../api/_relay.js');
async function boot(table = true) {
  const pg = new PGlite(); await pg.exec(fs.readFileSync(path.join(__dirname, '../server/schema.sql'), 'utf8')); if (!table) await pg.exec('drop table relay');
  const h = relay({ q: async (t, p) => (await pg.query(t, p)).rows });
  // fetch ปลอมของหน้าเว็บ ส่งตรงเข้าตัวจัดการเซิร์ฟเวอร์
  let ip = 0;
  globalThis.fetch = async (u, o) => { const op = new URL('http://x' + u).searchParams.get('op'), r = await h({ op, body: JSON.parse(o.body), ip: 'ip' + (ip++ % 3) }); return { ok: r.status < 400, status: r.status, json: async () => r.body }; };
  globalThis.localStorage = { getItem: () => 'AbC123xyz', setItem() {} }; globalThis.addEventListener = () => {};
  return { pg };
}
const sleep = ms => new Promise(ok => setTimeout(ok, ms));
test('หัวห้องกับผู้เข้าห้องส่งสถานะถึงกัน และรู้ว่ามีใครอยู่ในห้อง', async () => {
  await boot(); require('../js/relay.js'); const CP = globalThis.CP;
  let got = null, closed = null, peers = null;
  const H = await CP.Relay.open(true, 'abcde', { peers: l => { peers = l; }, closed: m => { closed = m; } }); H.publish({ h: 1, nm: 'หัว' });
  const G = await CP.Relay.open(false, 'ABCDE', { peers: l => { got = l[l.length - 1].data; }, closed: m => { closed = m; } });
  assert.equal(G.me, 'g-abc123xyz'); await sleep(400); assert.equal(peers && peers[0].id, G.me); assert.equal(peers[0].data.hi, 1);
  G.publish({ nm: 'น้อง', s: 'abc' }); H.publish({ h: 1, nm: 'หัว', m: 'lobby', x: 1 });
  await sleep(500); assert.equal(got.m, 'lobby'); assert.equal(peers[0].data.nm, 'น้อง');
  H.kick(G.me, 'เต็ม'); await sleep(400); assert.ok(/เต็ม/.test(closed)); H.close(); G.close();
});
test('ข้อมูลแปลก ๆ ไม่ผ่าน และฐานข้อมูลยังไม่มีตาราง = บอกว่ายังไม่เปิด', async () => {
  await boot(); const h = relay({ q: async (t, p) => (await (await new PGlite()).query(t, p)).rows });
  const send = (op, body) => h({ op, body, ip: 'x' + Math.random() });
  assert.equal((await send('send', { room: 'abc', who: 'h', to: '*', d: {} })).status, 400);
  assert.equal((await send('send', { room: 'ABCDE', who: 'h', to: '*', d: 'x' })).status, 400);
  assert.equal((await send('send', { room: 'ABCDE', who: 'h', to: '<b>', d: {} })).status, 400);
  assert.equal((await send('send', { room: 'ABCDE', who: 'h', to: '*', d: { a: 'x'.repeat(9500) } })).status, 400);
  assert.equal((await send('nope', { room: 'ABCDE', who: 'h' })).status, 404);
  await boot(false); assert.equal((await h({ op: 'poll', body: { room: 'ABCDE', who: 'h' }, ip: 'y' })).status, 503);
});
