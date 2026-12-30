// กฎความพอดีของชุดทุกชิ้นกับตัวละครทุกตัว วัดจากเนื้อโมเดลจริงเทียบกับผิวจริงของตัวละคร (หน่วยเดียวกับโมเดล หัวกว้างราว 0.95)
const test = require('node:test'), assert = require('node:assert');
globalThis.document = { createElement: () => ({ getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8Array(w * h * 4) }), putImageData() {} }) }) }; globalThis.matchMedia = () => ({ matches: false });
const warn = console.warn; console.warn = () => {}; globalThis.THREE = require('../vendor/three.min.js'); console.warn = warn;
for (const f of ['fmath', 'data', 'sim', 'faces', 'models', 'fashion', 'animals', 'wardrobe', 'boutique']) require(`../js/${f}.js`);
const LOOSE = { tutu: 0.26, apron: 0.19, tux: 0.22 }; // ชิ้นที่ตั้งใจให้บานออก
const put = (c, i, rest = [1, 0, 0, 0]) => { const z = [...rest, 0, 0, 0, 0]; z[c] = i; return CP.wearCode(z); };
const dist = (f, b, step = 1) => { const L = []; for (let i = 0; i < b.p.length; i += 3 * step) L.push(f(b.p[i], b.p[i + 1], b.p[i + 2])); return L; };
const mids = (f, b, step = 3) => { const L = [], P = b.p; for (let k = 0; k < b.i.length; k += 3 * step) { const [i, j, m] = [b.i[k] * 3, b.i[k + 1] * 3, b.i[k + 2] * 3]; L.push(f((P[i] + P[j] + P[m]) / 3, (P[i + 1] + P[j + 1] + P[m + 1]) / 3, (P[i + 2] + P[j + 2] + P[m + 2]) / 3)); } return L; };
const low = L => L.reduce((a, b) => Math.min(a, b), 9), high = L => L.reduce((a, b) => Math.max(a, b), -9), at = (L, k) => [...L].sort((a, b) => a - b)[Math.floor((L.length - 1) * k)], r3 = v => Math.round(v * 1000) / 1000;
function blocked(b, o, d) { // รังสีจากลูกตาชนหมวกไหม
  const P = b.p; for (let k = 0; k < b.i.length; k += 3) { const a = b.i[k] * 3, e = b.i[k + 1] * 3, f = b.i[k + 2] * 3, e1 = [P[e] - P[a], P[e + 1] - P[a + 1], P[e + 2] - P[a + 2]], e2 = [P[f] - P[a], P[f + 1] - P[a + 1], P[f + 2] - P[a + 2]], h = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], q = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2]; if (Math.abs(q) < 1e-9) continue; const s = [o[0] - P[a], o[1] - P[a + 1], o[2] - P[a + 2]], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / q; if (u < 0 || u > 1) continue; const w = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], v = (d[0] * w[0] + d[1] * w[1] + d[2] * w[2]) / q; if (v < 0 || u + v > 1) continue; if ((e2[0] * w[0] + e2[1] * w[1] + e2[2] * w[2]) / q > 0) return true; } return false;
}
const VIEWS = [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.25], [0.35, 0.2], [-0.35, 0.2]].map(([a, y]) => [Math.sin(a) * Math.cos(y), Math.sin(y), Math.cos(a) * Math.cos(y)]);

for (const { id: who, name } of CP.ANIMALS) test(`${name}: ใส่ได้พอดีทุกชิ้น`, () => {
  const q = CP.shape(who), bad = [], no = (ok, it, why, v) => { if (!ok) bad.push(`${it.id}: ${why} ${v === undefined ? '' : r3(v)}`); };
  CP.WEAR[0].items.forEach((it, i) => { // หมวก: นั่งบนหัวจริง ไม่ลอย ไม่จม ไม่บังตา ไม่กลืนหู
    const b = i ? CP.dress(who, put(0, i), '#e23b30').hat : null; if (!b) return; const D = dist(q.head, b); no(low(D) < q.fur.head * 0.8 + 0.008, it, 'ลอยเหนือหัว', low(D)); no(low(D) > (who === 'croc' ? -0.055 : -0.045), it, 'จมในหัว', low(D));
    if (it.id !== 'sprout') { const S = Array(12).fill(9); for (let k = 0; k < b.p.length; k += 3) { const s = Math.floor((Math.atan2(b.p[k], b.p[k + 2] - (who === 'croc' ? -0.12 : 0)) + Math.PI) / (Math.PI * 2) * 12) % 12; S[s] = Math.min(S[s], D[k / 3]); } no(high(S) < q.fur.head + 0.02, it, 'ขอบเผยอ', high(S)); }
    for (const s of [-1, 1]) { const e = CP.eyeSpot(who, s, 0.05); VIEWS.forEach((d, k) => { if (d[0] * s < -0.1 || blocked(b, e.p, d)) no(d[0] * s < -0.1, it, `บังตา มุม ${k}`); }); }
    if (q.tip) { let m = 9; for (let k = 0; k < b.p.length; k += 3) m = Math.min(m, Math.hypot(b.p[k] - q.tip[0], b.p[k + 1] - q.tip[1], b.p[k + 2] - q.tip[2])); no(m > 0.03, it, 'กลืนปลายหู', m); }
  });
  CP.WEAR[1].items.forEach((it, i) => { // แว่น: ตรงลูกตา ไม่จมแก้ม ขาแว่นแนบหัว
    const o = CP.dress(who, put(1, i), '#e23b30'), b = o.face; if (!b) return; const D = dist(q.head, b); no(low(D) > -0.012, it, 'จมในหน้า', low(D)); no(at(D, 0.95) < 0.13, it, 'ห่างหน้า', at(D, 0.95)); no(low(D) < 0.03, it, 'ไม่แตะหัว', low(D));
    for (const s of [-1, 1]) { const e = CP.FACE_AT[who].eye, L = CP.WEAR_FIT.lens(q, s, a => [0.1 * Math.cos(a), 0.1 * Math.sin(a)]), c = [0, 1, 2, 3].map(k => L(k * Math.PI / 2)), x = c.reduce((a, p) => a + p[0], 0) / 4, y = c.reduce((a, p) => a + p[1], 0) / 4; no(Math.hypot(x - s * e[0], y - e[1]) < 0.035, it, 'เลนส์ไม่ตรงตา', Math.hypot(x - s * e[0], y - e[1])); }
  });
  CP.WEAR[2].items.forEach((it, i) => { // ชุด: ผิวกับขนไม่ทะลุผ้า และผ้าไม่ลอยห่างตัว
    const o = CP.dress(who, put(2, i), '#e23b30'); if (!o.body) return; const D = dist(q.torso, o.body), M = mids(q.torso, o.body); no(low(D) > q.fur.body * 0.55, it, 'ตัวทะลุผ้า', low(D)); no(low(M) > q.fur.body * 0.35, it, 'ตัวทะลุกลางผืน', low(M)); no(at(D, 0.5) < 0.075 + (LOOSE[it.id] ? 0.05 : 0), it, 'หลวมไป', at(D, 0.5)); no(high(D) < (LOOSE[it.id] || 0.2), it, 'บานเกิน', high(D));
    if (o.arm) { const A = dist(q.arm, o.arm); no(low(A) > 0.006, it, 'แขนทะลุ', low(A)); no(high(A) < 0.085, it, 'แขนเสื้อหลวม', high(A)); }
    if (o.leg) { const A = dist(q.leg, o.leg); no(low(A) > 0.006, it, 'ขาทะลุ', low(A)); no(high(A) < (q.bird ? 0.14 : 0.09), it, 'ขากางเกงหลวม', high(A)); }
  });
  CP.WEAR[3].items.forEach((it, i) => { // ของติดหลัง: แนบหลัง ไม่เสียบตัว ไม่เสียบหาง และอยู่นอกเสื้อ
    for (const body of [0, 2, 6]) { const o = CP.dress(who, put(3, i, [1, 0, body, 0]), '#e23b30'), b = o.back; if (!b) return; const D = dist(q.torso, b), over = body ? 0.024 : 0; no(low(D) > over - 0.004, it, `เสียบตัว ชุด${body}`, low(D)); no(low(D) < over + 0.05, it, `ลอยจากหลัง ชุด${body}`, low(D));
      if (q.tail) { const t = q.tail(true), P = new THREE.CatmullRomCurve3(t.pts.map(p => new THREE.Vector3(...p))).getPoints(20); let m = 9; for (let k = 0; k < b.p.length; k += 3) for (let j = 4; j < 21; j++) m = Math.min(m, Math.hypot(b.p[k] - P[j].x, b.p[k + 1] - P[j].y, b.p[k + 2] - P[j].z) / t.at(j / 20)); no(m > (it.id === 'cape' ? 0.92 : 0.62), it, 'เสียบหาง', m); } }
  });
  assert.deepEqual(bad, []);
});
test('ชิ้นไหนก็ไม่หนักเกิน และไม่มีจุดเสีย', () => { CP.WEAR.forEach((c, k) => c.items.forEach((it, i) => { const o = CP.dress('cat', put(k, i), '#e23b30'); for (const n of ['hat', 'face', 'body', 'arm', 'leg', 'back']) if (o[n] && (k || i)) { assert.ok(o[n].p.length / 3 < 26000, `${it.id} ${o[n].p.length / 3}`); assert.ok(o[n].p.every(Number.isFinite) && o[n].n.every(Number.isFinite), it.id); } })); });
test('หลังหัวมีขนเต็ม ไม่มีรอยโล่งของตากับจมูก', () => { for (const { id } of CP.ANIMALS) if (id !== 'croc') for (const x of [-0.24, -0.2, -0.165, 0, 0.165, 0.2, 0.24]) for (const y of [-0.06, 0, 0.06, 0.09]) assert.ok(CP.furAt(id, x, y, -0.35) > 0.029, id); });
test('โคนหางอยู่กลางตัว ตรงยอดร่องก้น ไม่สูงหรือต่ำไป', () => { for (const { id } of CP.ANIMALS) { const q = CP.shape(id); if (!q.tail || id === 'croc') continue; const P = new THREE.CatmullRomCurve3(q.tail(false).pts.map(p => new THREE.Vector3(...p))).getPoints(60), out = P.find(p => q.torso(p.x, p.y, p.z) > 0); assert.ok(q.torso(P[0].x, P[0].y, P[0].z) < -0.02, id + ' โคนลอย'); assert.ok(out && Math.abs(out.x) < 0.03 && out.y > 0.42 && out.y < 0.5, `${id} ${out && [out.x, out.y]}`); } });
test('ก้นเป็ดเป็นก้อนเดียว นูนสุดตรงกลาง', () => { const q = CP.shape('duck'), z = a => q.cast(q.torso, [0, 0.4, 0], [Math.sin(a), 0, Math.cos(a)]) * -Math.cos(a); assert.ok(z(Math.PI) > z(Math.PI - 0.3) + 0.01 && z(Math.PI) > 0.44, z(Math.PI)); });
test('ก้นกลมสองแก้มทุกตัว (เว้นเป็ด เพนกวิน และจระเข้): นูนกว่าร่องกลาง และซ้ายขวาเท่ากัน', () => { for (const { id } of CP.ANIMALS) if (!['duck', 'croc', 'penguin'].includes(id)) { const q = CP.shape(id), at = a => q.cast(q.torso, [0, 0.33, 0], [Math.sin(a), 0, Math.cos(a)]); const l = at(Math.PI - 0.4), r = at(Math.PI + 0.4), c = at(Math.PI); assert.ok(Math.abs(l - r) < 0.003, id); assert.ok(l * Math.cos(0.4) > c + 0.004, `${id} ${l * Math.cos(0.4) - c}`); } });
test('โมเดลตัวละครไม่มีค่าเสีย (NaN) ทุกตัว', () => {
  globalThis.Path2D = globalThis.Path2D || class { constructor() { return new Proxy(this, { get: () => () => {} }); } };
  const was = document.createElement, c = new Proxy({}, { get: (_, k) => k === 'createImageData' || k === 'getImageData' ? (w, h) => ({ data: new Uint8ClampedArray(4 * (w * h || 1)) }) : k === 'measureText' ? () => ({ width: 1 }) : () => c, set: () => true }); document.createElement = () => ({ width: 1, height: 1, getContext: () => c });
  try { CP.ANIMALS.forEach((a, k) => CP.makeAnimal(k, 0, CP.PLAIN).traverse(o => { if (o.geometry && o.geometry.attributes.position) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), a.id); })); } finally { document.createElement = was; }
});
