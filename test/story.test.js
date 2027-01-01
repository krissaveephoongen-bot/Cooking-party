const test = require('node:test'), assert = require('node:assert');
for (const f of ['data', 'sim', 'bot', 'tale', 'tale2', 'story']) require(`../js/${f}.js`);
CP.OPEN_ALL = false; CP.DAILY.on = true; // เทสต์กติกาเต็มของเนื้อเรื่อง รวมโควตา
const M = CP.MISSIONS, DAY = 864e5; let now = new Date(2027, 0, 5, 12).getTime(); CP.clock = () => now;
const copy = (s, shop) => new CP.Story(JSON.parse(JSON.stringify(s.save())), shop);
const play = (s, n) => { for (let i = 0; i < n; i++) { if (!s.left) now += DAY; assert.ok(s.win(s.next)); } };
const world = (m, o) => new CP.World({ map: CP.questStage(m), quest: m, duration: m.time, seed: 1, players: [{ animal: 0, team: 0, ctrl: 'p1' }], ...o }), hand = (w, id) => w.deliver(w.players[0], { dish: id }, { x: 0, z: 0 });

test('มี 200 ภารกิจ ครบทุกจานทุกครัว และโจทย์ลูกค้าใช้เฉพาะจานที่เก็บสูตรแล้ว', () => {
  assert.equal(M.length, 200); assert.equal(CP.CHAPTERS.length, 14); assert.equal(CP.PART_ONE, CP.TALE_MAPS); const got = new Set(), any = new Set();
  for (const m of M) { assert.equal(m.n, M.indexOf(m) + 1); assert.ok(m.dishes.length <= (m.kind === 'feast' ? 5 : 4) && m.title && CP.JOBS[m.kind], m.title); if (m.kind === 'page') { assert.ok(!got.has(m.c + m.r.id)); got.add(m.c + m.r.id); if (m.c >= CP.PART_ONE) assert.ok(!any.has(m.r.id)); any.add(m.r.id); } else for (const r of m.dishes) assert.ok(m.c < CP.PART_ONE ? got.has(m.c + r.id) : any.has(r.id), `${m.n} ${r.id}`); assert.equal(CP.menuOver([...new Set(m.dishes)]), '', m.n + ''); }
  CP.MAPS.forEach((k, c) => k.menu.forEach(r => assert.ok([...any].includes(r.id) || M.some(m => m.kind === 'page' && m.r === r && m.c <= c + 1), k.id + r.id))); assert.equal(new Set(M.filter(m => m.kind !== 'page').map(m => m.title)).size, 146);
  for (const m of M.filter(m => m.clean)) assert.ok(m.dishes.some(r => !CP.METHODS[r.m].keep), 'ห้ามไหม้ต้องมีของที่ไหม้ได้ ' + m.n);
});
test('ดาวที่ได้ในแต่ละบทพอดีกับงานซ่อมของบทนั้น จึงซ่อมร้านครบได้เสมอ', () => {
  CP.CHAPTERS.forEach((_, c) => assert.equal(CP.TASKS.filter(k => k.ch === c).reduce((n, k) => n + k.cost, 0), M.filter(m => m.c === c).length, 'บท ' + c));
  assert.equal(new Set(CP.TASKS.map(k => k.id)).size, CP.TASKS.length); assert.ok(CP.TASKS.every(k => !k.styles || k.styles.length === 3));
});
test('ภารกิจอัปเกรด: ของต่อเติมภาคสองทุกชิ้นมีภารกิจของตัวเอง ผ่านแล้วดาวพอสร้างทันที และสร้างก่อนผ่านไม่ได้', () => {
  const two = CP.TASKS.filter(k => k.ch >= CP.PART_ONE), s = new CP.Story(); assert.equal(two.length, 34); assert.equal(new Set(M.filter(m => m.up).map(m => m.up)).size, 21); assert.ok(two.filter(k => k.from).every(k => M[k.from - 1].up === k.id && M[k.from - 1].c === k.ch));
  while (s.next) { if (s.gate || M[s.n].c > 0) for (let k; (k = CP.TASKS.find(k => k.ch < CP.PART_ONE && s.ready(k) && s.stars(0) >= k.cost));) s.build(k.id); const m = s.next; if (m.up) assert.equal(s.build(m.up), false, m.up); play(s, 1); if (m.up) { for (const k of CP.TASKS.slice(0, CP.TASKS.findIndex(k => k.id === m.up))) if (!k.from) s.build(k.id); assert.ok(s.build(m.up), m.up); } }
  assert.equal(s.level, 14);
});
test('เซฟเก่าที่จบ 100 ภารกิจ: ซ่อมครบแล้วไปต่อได้ทันที ยังซ่อมไม่ครบต้องซ่อมก่อน', () => {
  const built = Object.fromEntries(CP.TASKS.filter(k => k.ch < CP.PART_ONE).map(k => [k.id, 0])), seen = { end: 1, bz: 1, bg: 1 }; for (let i = 0; i < 7; i++) for (const q of 'bomc') seen[q + i] = 1;
  let s = new CP.Story({ v: 1, shops: { home: { n: 100, built, seen } } }); assert.equal(s.next.n, 101); assert.ok(!s.gate && s.can(s.next)); assert.deepEqual(s.talk().map(t => t.id), ['b7', 'o7']);
  delete built.fountain; delete seen.end; delete seen.bz; s = new CP.Story({ v: 1, shops: { home: { n: 100, built, seen } } }); assert.ok(s.gate); assert.equal(s.can(s.next), false); assert.deepEqual(s.talk(), []); assert.ok(s.build('fountain')); assert.ok(s.can(s.next)); assert.deepEqual(s.talk().map(t => t.id), ['bz', 'end', 'b7', 'o7']);
});
test('หลายร้าน: ดาวแยกกระเป๋า ฉายาสุดท้ายยังไม่ถูกใช้ และเซฟเดิมไม่เสียของต่อเติมที่สร้างไว้', () => {
  assert.ok(!CP.CHAPTERS.some(c => c.rank.includes('สุดยอด'))); CP.SHOPS.forEach((S, i) => { const inS = c => c >= S.from && c < S.to; assert.equal(CP.TASKS.filter(k => inS(k.ch)).reduce((n, k) => n + k.cost, 0), M.filter(m => inS(m.c)).length); assert.ok(CP.TASKS.filter(k => inS(k.ch)).every(k => CP.shopOf(k.ch) === i)); });
  const one = CP.TASKS.filter(k => k.ch < CP.PART_ONE), up = CP.TASKS.filter(k => k.from), save = (n, L) => new CP.Story({ v: 1, shops: { home: { n, built: Object.fromEntries(L.map(k => [k.id, 0])), seen: {} } } });
  for (const n of [101, 120, 150, 177, 200]) { const L = [...one, ...up.filter(k => k.from <= n)], s = save(n, L); assert.deepEqual(L.filter(k => !(k.id in s.built)).map(k => k.id), [], 'n=' + n); assert.equal(s.stars(0), 0); assert.ok(s.stars(1) >= 0); assert.equal(s.at, 1); s.view = 0; assert.equal(s.rank, CP.CHAPTERS[6].rank); assert.equal(s.stars(), 0); }
  const s = save(200, [...one, ...up]); for (let k; (k = s.tasks()[0]);) assert.ok(s.build(k.id), k.id); assert.equal(s.level, 14); assert.equal(s.stars(1), 0);
  const g = save(100, one.filter(k => k.ch < 6)); g.view = 1; assert.equal(g.active, 0);
});
test('โจทย์ใหม่: ลูกค้าใจร้อนลุกแล้วแพ้ งานใหญ่รับทีละสามใบ พายุมาถี่กว่าปกติ', () => {
  let m = M.find(m => m.kind === 'hurry' && m.dishes.length === 3), w = world(m); const late = w.orders[0]; while (!w.over) w.step(1 / 60, []); assert.equal(w.fail, 'late'); assert.equal(w.won, false); assert.ok(late.max < m.time - 5);
  m = M.find(m => m.kind === 'feast'); w = world(m); let n = 0; while (!w.over) { assert.equal(w.orders.length, Math.min(3, m.dishes.length - n)); assert.ok(hand(w, w.orders[0].r.id)); n++; } assert.ok(w.won && n === 5);
  for (const m of M.filter(m => m.storm)) { const s = CP.questStage(m), o = CP.MAPS[m.map], a = s.hazard || s.wave, b = o.hazard || o.wave; if (b) assert.ok(a.every < b.every, m.n + ''); }
});
test('ทำตามลำดับ ได้ครั้งละดาว จบครัวจึงเปิดครัวถัดไป', () => {
  const s = new CP.Story(); assert.ok(s.open(0) && !s.open(1)); assert.equal(s.win(M[1]), false); assert.ok(s.win(M[0])); assert.equal(s.win(M[0]), false); assert.equal(s.stars(), 1); assert.ok(s.has(0, M[0].r));
  play(s, 8); assert.ok(!s.open(1)); play(s, 1); assert.ok(s.open(1) && !s.open(2)); assert.equal(s.chapter, 1);
});
test('โควตาต่อวัน: วันแรก 10 วันถัดไป 5 แพ้ไม่เสียสิทธิ์ ไม่สะสม และย้อนนาฬิกาไม่ได้เพิ่ม', () => {
  let s = new CP.Story(); assert.equal(s.left, 10); s.lose(s.next); assert.equal(s.left, 10); play(s, 10); assert.equal(s.left, 0); assert.equal(s.win(s.next), false); assert.equal(s.wait, 720);
  s = copy(s); assert.equal(s.left, 0); now -= 3 * DAY; assert.equal(s.left, 0); assert.ok(s.wait > 3 * 1440); now += 3 * DAY; assert.equal(s.left, 0);
  now += 4 * DAY; assert.equal(s.left, 5); play(s, 2); s = copy(s); assert.equal(s.left, 3);
  s = new CP.Story(); let days = 1; while (s.n < 100) { if (!s.left) { now += DAY; days++; } s.win(s.next); } assert.equal(days, 19);
});
test('แพ้แล้วได้เวลาเพิ่มทีละขั้น ไม่เกินสามขั้น ชนะแล้วกลับเป็นปกติ', () => {
  const s = new CP.Story(), m = s.next, t = [s.time(m)]; for (let i = 0; i < 4; i++) { s.lose(m); t.push(s.time(m)); } assert.ok(t[1] > t[0] && t[2] > t[1] && t[3] > t[2]); assert.equal(t[4], t[3]); s.win(m); assert.equal(s.time(s.next), s.next.time);
});
test('ซ่อมร้านต้องมีดาวพอ ทำบทก่อนให้ครบก่อน และเปลี่ยนแบบฟรีภายหลัง', () => {
  const s = new CP.Story(); assert.equal(s.build('clear'), false); play(s, 10); assert.equal(s.build('floor'), false, 'ต้องเก็บซากก่อน'); assert.equal(s.build('walls'), false);
  for (const id of ['clear', 'floor', 'stove', 'table']) { assert.equal(s.level, 0); assert.ok(s.build(id)); assert.equal(s.build(id), false); }
  assert.equal(s.level, 1); assert.equal(s.stars(), 0); assert.ok(s.restyle('floor', 2)); assert.equal(s.stars(), 0); assert.equal(s.restyle('floor', 3), false); assert.equal(s.restyle('walls', 0), false);
});
test('เล่นจนจบสองร้าน บทพูดมาครบตามลำดับ และเซฟกลับมาเหมือนเดิม', () => {
  let s = new CP.Story(), heard = []; const hear = () => s.talk().forEach(t => { heard.push(t.id); s.seen[t.id] = 1; });
  CP.CHAPTERS.forEach((_, c) => { hear(); play(s, s.list(c).length); hear(); CP.TASKS.filter(k => k.ch === c).forEach(k => assert.ok(s.build(k.id, k.styles ? 1 : 0), k.id)); s = copy(s); assert.equal(s.level, c + 1); assert.equal(s.stars(), 0); }); hear();
  assert.equal(s.rank, 'ภัตตาคารริมน้ำ'); assert.equal(s.next, null); assert.deepEqual(heard, [...[0, 1, 2, 3, 4, 5].flatMap(c => ['b' + c, 'o' + c, 'm' + c, 'c' + c]), 'b6', 'o6', 'm6', 'bg', 'c6', 'bz', 'end', ...[7, 8, 9, 10, 11, 12, 13].flatMap(c => ['b' + c, 'o' + c, 'm' + c, 'c' + c]), 'by', 'fin']);
});
test('เซฟแยกตามร้าน ร้านที่เวอร์ชันนี้ไม่รู้จักไม่หาย', () => {
  const s = new CP.Story({ v: 9, coins: 7, shops: { beach: { n: 3, x: 1 } } }); play(s, 1); const f = s.save(); assert.deepEqual(f.shops.beach, { n: 3, x: 1 }); assert.equal(f.coins, 7); assert.equal(f.shops.home.n, 1); assert.equal(new CP.Story(f, 'beach').n, 3);
});
test('เซฟเสียหรือโกงดาวไม่ทำให้พัง', () => {
  for (const x of [null, 5, 'x', [], { shops: [], day: 3 }, { shops: { home: { n: 'a', built: [] } } }, { shops: { home: { n: -4, built: { loft: 0, clear: 9 } } } }]) { const s = new CP.Story(x); assert.equal(s.stars(), 0); assert.equal(s.level, 0); assert.ok(s.left > 0); s.save(); }
});
test('ออร์เดอร์ในภารกิจ: ชุดมาพร้อมกัน คิวมาทีละใบ ไม่หมดอายุก่อนเวลา', () => {
  let m = M.find(m => m.kind === 'set' && m.dishes.length === 3), w = world(m); while (w.t < 60) w.step(1 / 60, []); assert.equal(w.orders.length, 3); assert.equal(hand(w, 'nope'), false);
  for (const r of [...m.dishes].reverse()) { assert.ok(!w.over); assert.ok(hand(w, r.id)); } assert.ok(w.over && w.won);
  m = M.find(m => m.queue); w = world(m); assert.equal(w.orders.length, 1); assert.equal(hand(w, m.dishes[1].id), false); m.dishes.forEach(r => assert.ok(hand(w, r.id))); assert.ok(w.won);
  w = world(M[0]); while (!w.over) w.step(1 / 60, []); assert.equal(w.won, false); assert.ok(w.t > M[0].time - 1);
});
test('ห้ามไหม้: ไหม้ครั้งเดียวจบทันที ภารกิจอื่นไหม้แล้วทำต่อได้', () => {
  for (const kind of ['clean', 'page']) { const m = M.find(m => m.kind === kind && !CP.METHODS[m.r.m].keep), w = world(m), s = w.st.find(s => s.method === m.r.m); s.in = [...m.r.need]; s.dish = m.r; while (!w.over && s.burnP < 1) w.step(1 / 60, []); assert.equal(w.over, kind === 'clean'); assert.equal(w.fail, kind === 'clean' ? 'burnt' : ''); assert.equal(w.won, false); }
});
for (const part of [0, 1, 2, 3]) if (!process.env.PART || +process.env.PART === part) test(`ทุกภารกิจทำสำเร็จได้ในเวลาที่ให้ โดยเหลือเวลาให้คนพอสมควร (ส่วนที่ ${part + 1})`, () => {
  const bad = []; for (const m of M.filter(m => m.n % 4 === part)) { let ok = 0; for (let seed = 1; seed < 3; seed++) { const w = world(m, { seed, players: [{ animal: 0, team: 0, ctrl: 'bot' }] }); while (!w.over) w.step(1 / 60, w.players.map(p => CP.botInput(w, p, 1 / 60))); if (w.won && w.t < m.time * 0.75) ok++; } if (!ok) bad.push(`${m.n} ${m.title}`); } assert.deepEqual(bad, []);
});

test('ทุกภารกิจมีคำขอกับคำขอบคุณ ทุกบทมีสตอรี่บอร์ดกับบทกลางเรื่อง และอ้างคนกับจานที่มีจริง', () => {
  assert.equal(CP.SAY.length, 200); for (const m of M) assert.ok(m.ask.length > 8 && m.thanks.length > 5, m.n); assert.equal(new Set(CP.SAY.flat()).size, 400);
  const ok = k => k === 'me' || k === 'b' || CP.CAST[k], moods = [...require('fs').readFileSync(__dirname + '/../js/faces.js', 'utf8').matchAll(/^    ([A-Z][A-Za-z]+): \[/gm)].map(m => m[1]); assert.ok(moods.length >= 36); assert.equal(CP.BOARDS.length, 14); assert.equal(CP.BEATS.length, 14);
  for (const [k, mood, text] of [...CP.CHAPTERS.flatMap(c => [...c.open, ...c.close]), ...CP.BEATS.flat(), ...CP.FINALE, ...CP.PART2.finale]) { assert.ok(ok(k) && moods.includes(mood) && text, text); }
  for (const p of [...CP.BOARDS.flat(2), ...CP.BOARD_END.flat(), ...CP.BOARD_LAST.flat()]) { assert.ok(p.cap || p.say); assert.ok(p.at === 'shop' || CP.MAPS[p.c]); for (const [k, , , , mood] of p.cast || []) assert.ok(ok(k) && moods.includes(mood)); if (p.say) assert.ok(ok(p.say[0])); for (const [k] of p.props || []) if (k.startsWith('plate:')) assert.ok(CP.RECIPES.some(r => r.id === k.slice(6)), k); }
});

test('เปิดทุกด่าน: เล่นข้อไหนก็ได้ไม่มีโควตา เล่นข้ามลำดับไม่ได้ดาวและไม่ทำเนื้อเรื่องพัง', () => {
  CP.OPEN_ALL = true; try {
    const s = new CP.Story(); assert.ok(M.every(m => s.can(m))); assert.equal(s.win(M[49]), false); assert.equal(s.n, 0); assert.equal(s.time(M[49]), M[49].time);
    for (const m of M) { assert.equal(s.win(m), true, m.n + ''); } assert.equal(s.next, null); assert.ok(s.can(M[0])); assert.equal(s.day.used, 0); assert.equal(copy(s).n, 200);
    CP.OPEN_ALL = false; const f = new CP.Story(); assert.ok(f.can(M[0]) && !f.can(M[1])); assert.equal(f.left, 10);
  } finally { CP.OPEN_ALL = false; }
});

test('ครัวของทุกภารกิจสร้างได้โดยไม่มีคนเล่น (ฉากใช้ตอนวาด) รวมถึงภารกิจที่มีเมนูเดียว', () => {
  for (const m of CP.MISSIONS) { const w = new CP.World({ map: CP.questStage(m), players: [] }); assert.ok(w.orders.length > 0, m.n + ''); }
});

test('เปิดตามลำดับ: ผ่านแล้วข้อถัดไปเปิด ข้อเก่าเล่นซ้ำได้แม้หมดโควตา และไม่ได้ดาวเพิ่ม', () => {
  const s = new CP.Story(); for (let i = 0; i < CP.DAILY.first; i++) { assert.deepEqual(M.filter(m => s.can(m)).map(m => m.n), M.slice(0, i + 1).map(m => m.n)); assert.ok(s.win(M[i])); }
  assert.equal(s.left, 0); assert.ok(!s.can(M[s.n])); assert.ok(s.can(M[0])); const n = s.n, d = s.day.used; assert.equal(s.win(M[0]), false); assert.equal(s.n, n); assert.equal(s.day.used, d);
});
test('ของที่ขึ้นเว็บต้องไม่เปิดทุกด่านค้างไว้', () => assert.match(require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/story.js'), 'utf8'), /CP\.OPEN_ALL = false;/));
test('ปิดโควตา: เล่นต่อเนื่องได้ครบทุกข้อในวันเดียว แต่ยังต้องผ่านตามลำดับ', () => {
  CP.DAILY.on = false; try { const s = new CP.Story(); for (const m of M) { if (s.gate) for (let k; (k = CP.TASKS.find(k => s.ready(k) && s.stars() >= k.cost));) s.build(k.id); assert.ok(s.can(m), m.n + ''); if (M[m.n]) assert.ok(!s.can(M[m.n])); assert.ok(s.win(m)); } assert.equal(s.next, null); assert.equal(s.day.used, 0); const f = new CP.Story({ v: 1, day: { d: s.day.d, used: 10, max: 10 }, shops: { home: { n: 10 } } }); assert.ok(f.can(M[10])); } finally { CP.DAILY.on = true; }
});
test('ตัวสอนเล่นชี้ทางได้จนเสิร์ฟ และไม่เปลี่ยนผลเกม', () => {
  require('../js/bot.js'); const DT = 1 / 120;
  const run = (m, guide) => { // บอทเล่นแทนคน เทียบเกมที่มีกับไม่มีตัวสอน
    const w = new CP.World({ map: CP.questStage(m), duration: m.time, quest: m, seed: 9, level: 0, players: [{ animal: 0, team: 0, ctrl: 'bot' }] }), brain = {}, log = []; let n = 0;
    while (!w.over) { if (guide && n++ % 18 === 0) { const g = CP.nextStep(w, w.players[0], brain); if (g) log.push(g.s.type + ':' + g.verb); } w.step(DT, [CP.botInput(w, w.players[0], DT)]); w.events.length = 0; } return { w, log };
  };
  for (const m of [M[0], M[3], M[5]]) { const a = run(m), b = run(m, true); assert.deepEqual([b.w.t, b.w.won, b.w.seed, b.w.score, b.w.players[0].x], [a.w.t, a.w.won, a.w.seed, a.w.score, a.w.players[0].x]); assert.ok(b.w.won); for (const k of ['crate:grab', 'plates:grab', 'deliver:grab', ...(m.r && m.r.sea ? ['seas:grab'] : [])]) assert.ok(b.log.includes(k), m.title + ' ' + k + ' ' + [...new Set(b.log)]); }
});
test('ภาคแรกทุกครัวไล่สามขั้น: มีรั้วไม่มีอุปสรรค มีรั้วกับอุปสรรค แล้วเอารั้วออก', () => {
  for (let c = 0; c < CP.PART_ONE; c++) {
    const L = M.filter(m => m.c === c), step = L.map(m => m.calm ? 0 : m.rail ? 1 : 2); assert.deepEqual(step, [...step].sort()); assert.ok(step.filter(s => s === 0).length >= 3 && step.filter(s => s === 1).length === 2 && step.includes(2)); assert.ok(L.every(m => !m.calm || m.rail));
    const E = L.filter(m => m.learn); assert.equal(E.length, 1); assert.equal(step[L.indexOf(E[0])], 1); const w = world(E[0]); w.t = 9; assert.equal(CP.hazard(w), null); w.t = 11; assert.ok(CP.hazard(w).warn > 0, 'บทเรียนต้องเตือนเร็ว ' + E[0].n);
  }
  assert.ok(M.slice(100).every(m => !m.rail));
});
test('รั้วกั้นได้จริง: พุ่ง โดนพัด หรือขว้างของก็ไม่ลงน้ำ และเมื่อไม่มีรั้วตกได้', () => {
  let fell = 0; for (let c = 0; c < CP.PART_ONE; c++) for (const rail of [true, false]) {
    const m = M.find(m => m.c === c && m.learn), q = { ...m, rail }, w = new CP.World({ map: CP.questStage(q), quest: q, duration: 90, seed: c + 3, players: [{ animal: 0, team: 0, ctrl: 'p1' }] }), p = w.players[0]; let k = 5 + c, lost = 0; const r = () => (k = k * 16807 % 2147483647) / 2147483647; let x = 1, z = 0;
    for (let i = 0; i < 7200 && !w.over; i++) { if (i % 50 === 0) { x = r() * 2 - 1; z = r() * 2 - 1; } if (i % 200 === 0 && !p.hold) p.hold = w.ing('tomato', p); w.step(1 / 120, [{ x, z, dash: i % 90 === 0, act: i % 200 === 60 }]); for (const e of w.events.splice(0)) if (e.type === 'splash') lost++; if (rail) assert.ok(!w.deep(p.x, p.z), `${m.n} ${p.x} ${p.z}`); }
    if (rail && w.map.hazard && w.map.hazard.type === 'holes') continue; if (rail) assert.equal(lost, 0, m.n + ''); else fell += lost;
  } assert.ok(fell > 5, 'ไม่มีรั้วต้องตกบ้าง ' + fell);
});
test('ต้นบทแรกไม่มีอุปสรรค ข้อถัดมามีแต่ห่าง', () => { for (const [i, calm] of [[0, true], [5, true], [6, false]]) { const w = new CP.World({ map: CP.questStage(M[i]), duration: 90, quest: M[i], players: [{ animal: 0, team: 0, ctrl: 'p1' }] }); let hit = false; while (w.t < 60) { w.t += 0.5; hit = hit || !!CP.hazard(w); } assert.equal(hit, !calm); } });
test('หัวห้องตั้งด่านได้จากสูตรที่เปิดแล้ว: สูตรตั้งต้นใช้ได้ทันทีและการสุ่มไม่หลุดไปจานที่ล็อก', () => {
  assert.equal(CP.STARTERS.length, 4); assert.equal(CP.menuOver(CP.STARTERS), '');
  for (let i = 0; i < 50; i++) { const m = CP.rollMenu(Math.random, CP.STARTERS); assert.ok(m.length >= CP.LIMIT.min && m.every(r => CP.STARTERS.includes(r))); }
  for (let b = 0; b < CP.MAPS.length; b++) assert.ok(CP.buildStage(b, CP.STARTERS).grid.length);
  for (const r of CP.RECIPES) assert.ok(CP.MISSIONS.some(m => m.dishes.includes(r)), r.id + ' ต้องมีภารกิจที่เปิดสูตรได้');
});

test('ของต่อเติมภาคสองปลดล็อกที่ข้อเดิมเสมอ เซฟเก่าจะได้ไม่เสียของ', () => {
  assert.deepEqual(CP.TASKS.filter(k => k.from).map(k => k.id + k.from).join(' '), 'palm104 aquarium109 herb114 pond118 raft123 lantern128 oven132 icecream137 swing142 zen146 tea151 wheel156 truck160 neon165 photo170 snowman174 pine179 sled185 lighthouse189 anchor194 star200');
});
test('ความยากไล่ขึ้น: ต้นบทเป็นจานง่ายของครัวนั้น สามดาวไม่มาก่อนครึ่งบท และบทแรกผ่อนกว่าบทหลัง', () => {
  const E = m => m.dishes.reduce((n, r) => n + CP.effort(r), 0), avg = L => L.reduce((n, m) => n + E(m), 0) / L.length, all = CP.CHAPTERS.map((_, c) => M.filter(m => m.c === c)), one = CP.CHAPTERS.slice(0, CP.PART_ONE).map((_, c) => M.filter(m => m.c === c));
  all.forEach((L, c) => {
    const k = Math.ceil(L.length / 3), a = avg(L.slice(0, k)), b = avg(L.slice(k, 2 * k)), d = avg(L.slice(2 * k)); assert.ok(a < b && b < d, `บท ${c}: ${a} ${b} ${d}`);
    assert.ok(L[0].dishes.every(r => r.star < 3) && L[1].dishes.every(r => r.star < 3), 'ต้นบท ' + c); assert.equal(E(L.at(-1)) >= avg(L), true);
  });
  assert.ok(M.slice(0, 7).every(m => m.dishes.every(r => r.star < 3)), 'เจ็ดข้อแรกไม่มีจานสามดาว'); assert.ok(M.slice(0, 36).every(m => m.dishes.length < 4), 'สามบทแรกไม่เกินสามจาน');
  for (let c = 1; c < one.length; c++) assert.ok(one[c][0].burn <= one[c - 1][0].burn && one[c][0].gap <= one[c - 1][0].gap);
});
test('การ์ดแนะนำด่าน: ครัวใหม่ก่อน แล้วอุปสรรค แล้วค่อยบอกว่าเอารั้วออก ใบละครั้ง ครบทุกครัว', () => {
  require('../js/meet.js'); const seen = new Set(), fs = require('fs'), at = {};
  for (const m of M) for (const c of CP.meetCards(CP.MAPS[m.map], m, seen)) { const id = CP.MAPS[m.map].id; seen.add(c + id); (at[id] = at[id] || []).push([c, m]); }
  for (const s of CP.MAPS.filter(s => !s.squad)) { // ครัวใหญ่ 4x4 ไม่อยู่ในเนื้อเรื่อง จึงไม่มีการ์ดแนะนำด่าน
    const L = at[s.id]; assert.deepEqual(L.map(x => x[0]), ['s', 'h', 'r'], s.id); assert.ok(L[0][1].calm && L[0][1].rail && L[1][1].learn && L[1][1].rail && !L[2][1].rail);
    assert.equal(CP.TOUR[s.id].length, 2); assert.equal(CP.LESSON[CP.hazType(s)].length, 4); for (const n of [1, 2, 3]) assert.ok(fs.existsSync(`${__dirname}/../art/ui/haz/${CP.hazType(s)}-${n}.webp`));
    assert.deepEqual(CP.meetCards(s, null, new Set()), ['s', 'h']); // เล่นอิสระกับแบทเทิลเจอของจริงเลย จึงเห็นสองใบ
  }
});
