// งบสามเหลี่ยมของแต่ละครัว: เกินเมื่อไรเทสต์จะเตือน ก่อนที่มือถือจะเริ่มอืด (ตัวเลขคือทั้งฉาก ไม่รวมตัวละคร)
const test = require('node:test'), assert = require('node:assert');
const ctx = { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), measureText: () => ({ width: 1 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }) };
const pen = new Proxy(ctx, { get: (t, k) => k in t ? t[k] : () => {}, set: () => true });
globalThis.Path2D = class { constructor() { return new Proxy(this, { get: () => () => {} }); } };
globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: () => pen }) }; globalThis.matchMedia = () => ({ matches: false });
const warn = console.warn; console.warn = () => {}; globalThis.THREE = require('../vendor/three.min.js'); console.warn = warn;
const html = require('fs').readFileSync(require('path').join(__dirname, '../index.html'), 'utf8'), all = [...html.matchAll(/src="js\/(\w+)\.js"/g)].map(m => m[1]);
for (const f of all.slice(0, all.indexOf('render'))) { try { require(`../js/${f}.js`); } catch (e) { if (['fmath', 'data', 'sim', 'models', 'islands', 'props', 'boat'].includes(f)) throw e; } }
const tris = o => { let n = 0; o.traverse(m => { const g = m.geometry; if (!g || m.type === 'Sprite') return; const r = g.drawRange.count, c = g.index ? g.index.count : g.attributes.position.count; n += Math.min(c, r) / 3 * (m.isInstancedMesh ? m.count : 1); }); return Math.round(n / 1000); };
const MAX = { island: 1540, market: 920, ice: 630, sunset: 1660, street: 890, snow: 660, yacht: 1770, festival: 1100 }; // ครัวใหญ่ 4x4 แผนที่กว้าง 17x15 // พันสามเหลี่ยม รวมภูมิทัศน์รอบครัวและตัวทอดเงาที่ไม่ได้วาดพร้อมกันทั้งหมด
for (const [i, m] of CP.MAPS.entries()) test(`${m.name}: สามเหลี่ยมไม่เกินงบ`, () => { const n = tris(CP.makeMap(CP.buildStage(i, m.menu.slice(0, 4)))); assert.ok(n <= MAX[m.id], `${m.id}: ${n}k เกินงบ ${MAX[m.id]}k`); });
