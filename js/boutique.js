// ชุดที่ตัดเพิ่มตามระดับ B A S S+ ใช้เครื่องมือวัดตัวเดียวกับ js/wardrobe.js และต้องผ่าน test/fit.test.js เหมือนกัน
{
  const { HAT, FACE, BODY, BACK, HATS, EARS, New, pts, girth, onBody, stick, sew, wrap, sleeve, trouser, strap, button, bow, flower, leaf, outline, STAR, HEART, perch, crownOf, cap, cover, edge, short, lens, oval, wide, rim, pane, temple, harness, sm, gau, lerp, hex, shade } = CP.CUT;
  const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, min, max, sqrt, hypot } = Math, WHITE = '#fffaf0', GOLD = '#ffc93a';
  const cell = (v, d) => ((v / d) % 1 + 1.5) % 1 - 0.5;

  /* ---------- หมวก ---------- */
  HAT.bandana = (b, q, c) => {
    const E = edge(q), f = cover(q), dot = (a, t) => { const x = t * sin(a), z = t * cos(a), i = Math.floor(z / 0.17 + 0.5); return hypot(cell(x + (i % 2 ? 0.095 : 0), 0.19) * 0.19, cell(z, 0.17) * 0.17) < 0.034; };
    cap(b, q, 0.001, E, (a, t) => 0.006 + 0.012 * sm(0.8, 0.1, t) + 0.004 * sin(a * 9 + t * 4) * sm(0.3, 1, t), (a, t) => dot(a, t) ? WHITE : c, { nu: 150, nv: 60 }); cap(b, q, E - 0.09, E + 0.01, 0.018, shade(c, 0.86), { nv: 6 });
    const p = f(PI, E - 0.06, 0.03), k = New().as('cloth'); k.ball(shade(c, 0.86), 0, 0, 0.012, 0.045, 0.036, 0.034);
    for (const s of [-1, 1]) k.skin(9, 16, (u, v) => { const w = (u - 0.5) * (0.03 + 0.1 * v) * (v > 0.85 ? 1 - (v - 0.85) * 1.6 : 1); return [s * (0.02 + 0.09 * v) + w, -0.17 * v + w * s * 0.5, 0.012 + 0.03 * sin(v * 3.4 + s), dot(w * 3 + s, v) ? WHITE : c]; }, { th: 0.01 }); stick(b, k, p, [0, 0.1, -1]);
  };
  HAT.ngob = (b, q, c, tc) => {
    const at = perch(q, 0.26), side = { elephant: 0.22, cat: 0.16, shiba: 0.12, panda: 0.3, capy: 0.36, fox: 0.16, redpanda: 0.22, koala: 0.24, tiger: 0.3, pig: 0.14, cow: 0.2, monkey: 0.12 }[q.who] || 0, S = at.S; b.as('grain');
    crownOf(b, at, q.who === 'croc' ? [[0.262, 0, 1], [0.262, 0.06, 0.6], [0.24, 0.12, 0.1]] : [[0.262, 0, 1], [0.264, 0.03, 0.95], [0.25, 0.05, 0.85]], shade(c, 0.8), { nu: 72, nv: 8 }); // รังงอบรัดหัว
    b.skin(120, 40, (u, v) => { const a = u * TAU - PI, R = (q.who === 'croc' ? 0.46 : 0.52) * short(q, a) * (1 - side * abs(sin(a)) ** 3), r = max(0.0004, v * R), e = at(a, r, 0.004 + 0.285 * (1 - v) ** 1.12 + 0.016 * sm(0.9, 1, v) + (q.who === 'croc' ? 0.09 : 0)), rib = abs(sin(a * 14)) > 0.985 ? 0.72 : 1; return [e[0], e[1], e[2], v > 0.955 ? shade(tc, 0.9) : abs(v - 0.62) < 0.018 || abs(v - 0.3) < 0.016 ? shade(c, 0.62) : shade(c, rib * (0.9 + 0.1 * sin(v * 90)))]; }, { th: 0.014 });
    const p = at(0, 0, 0.285 + (q.who === 'croc' ? 0.09 : 0)); b.ball(shade(c, 0.7), p[0], p[1], p[2], 0.03 * S, 0.026 * S, 0.03 * S);
  };
  HAT.egg = (b, q, c) => {
    const at = perch(q, 0.2), R = a => (0.335 + 0.045 * sin(a * 3 + 0.6) + 0.028 * sin(a * 5 + 2)) * (q.who === 'croc' ? 0.94 * short(q, a) : 1);
    b.as('juicy').skin(84, 28, (u, v) => { const a = u * TAU - PI, r = max(0.0004, v * R(a)); return [...at(a, r, 0.045 * sqrt(max(0, 1 - v ** 6)) + 0.014 * gau(v - 0.86, 0.09) + 0.004, sm(0.2, 0.55, v)), hex('#fffdf6', '#f0c98a', 0.85 * sm(0.93, 1, v))]; }, { th: 0.016 });
    b.as('gloss').skin(40, 18, (u, v) => { const a = u * TAU - PI, r = 0.15 * v, dx = 0.03, dz = 0.03; return [...at(a, max(0.0004, r), 0.03 + 0.135 * sqrt(max(0, 1 - v * v)), v * 0.5, dx, dz), hex(c, '#ff7a00', 0.35 * v)]; }, { c: at(0, 0, 0) });
    for (const [a, r] of [[0.9, 0.18], [2.4, 0.2], [-1.9, 0.19], [-0.5, 0.2], [3.4, 0.16]]) b.ball('#3a2a22', ...at(a, r + 0.07, 0.05, 0.9), 0.01, 0.007, 0.01); for (const [a, k] of [[1.5, 0.4], [1.75, 2.2]]) stick(b, leaf('#5fae3f', 0.075, 0.5), at(a, 0.25, 0.05, 0.85), [sin(a) * 0.3, 1, cos(a) * 0.3], k);
  };
  HAT.cake = (b, q, c, tc) => {
    const at = perch(q, 0.24), S = at.S, drip = a => 0.075 - 0.03 * abs(sin(a * 5)) - 0.018 * sin(a * 3 + 1); b.as('paint');
    crownOf(b, at, [[0.246, 0, 1], [0.252, 0.04, 0.5], [0.25, 0.135, 0], [0.225, 0.158, 0], [0, 0.16, 0]], (a, v, o) => o[1] > drip(a) && o[1] > 0 ? c : '#fff1cf', { nu: 110, nv: 44 });
    crownOf(b, at, [[0.16, 0.155, 0], [0.158, 0.26, 0], [0.14, 0.28, 0], [0, 0.282, 0]], (a, v, o) => o[1] > 0.155 + drip(a * 0.8) + 0.02 ? WHITE : hex(c, '#ffffff', 0.35), { nu: 84, nv: 30 }); crownOf(b.as('cloth'), at, [[0.254, 0.004, 0.95], [0.268, 0.02, 0.6], [0.254, 0.04, 0.5]], tc, { nv: 6 });
    b.as('plain'); for (let i = 0; i < 14; i++) b.ball(WHITE, ...at(i / 14 * TAU, 0.222, 0.17), 0.024 * S, 0.022 * S, 0.024 * S); b.as('juicy'); for (let i = 0; i < 7; i++) { const e = at((i + 0.5) / 7 * TAU, 0.2, 0.188); b.ball('#e23b30', ...e, 0.024 * S, 0.03 * S, 0.024 * S); b.ball('#5fae3f', e[0], e[1] + 0.026 * S, e[2], 0.015 * S, 0.007 * S, 0.015 * S); }
    const t = at(0, 0, 0.28); for (const [x, z, h, k] of [[0, 0.02, 0.15, tc], [-0.075, -0.035, 0.12, '#36a3e6'], [0.075, -0.035, 0.12, '#4fae4a']]) { const X = t[0] + x * S, Z = t[2] + z * S; b.as('paint').rope([[X, t[1] - 0.01, Z], [X, t[1] + h * S, Z]], () => 0.014 * S, v => sin(v * 26) > 0 ? k : WHITE, 24, 12); b.as('gloss').ball('#ffb52e', X, t[1] + (h + 0.045) * S, Z, 0.017 * S, 0.034 * S, 0.017 * S); b.ball('#fff3b0', X, t[1] + (h + 0.035) * S, Z + 0.006, 0.01 * S, 0.018 * S, 0.014 * S); }
  };

  HAT.fez = (b, q, c) => { // หมวกเฟซงานวัดแดง + ขอบทอง + ตรางานวัด
    const at = perch(q, 0.23), S = at.S, red = hex(c, '#7a1a12', 0.12);
    b.as('cloth'); crownOf(b, at, [[0.222, 0.0, 0.95], [0.228, 0.012, 0.6], [0.218, 0.2, 0.1], [0.212, 0.206, 0]], () => red, { nu: 96, nv: 22 });
    crownOf(b, at, [[0.212, 0.202, 0], [0, 0.204, 0]], () => shade(red, 0.82), { nu: 48, nv: 3 });
    crownOf(b.as('gloss'), at, [[0.224, 0.006, 0.95], [0.23, 0.02, 0.6], [0.224, 0.03, 0.5]], GOLD, { nu: 64, nv: 5 });
    b.as('gloss'); b.ball('#ffd23a', ...at(0, 0.12, 0.125), 0.03 * S, 0.034 * S, 0.012); b.as('juicy'); b.ball('#1d2a4a', ...at(0, 0.22, 0.206), 0.03 * S, 0.02 * S, 0.03 * S);
  };

  /* ---------- แว่น ---------- */
  FACE.half = (b, q, c) => {
    const w = wide(q), f = a => [w * Math.sign(cos(a)) * abs(cos(a)) ** 0.8, w * 0.8 * Math.sign(sin(a)) * abs(sin(a)) ** 0.8]; b.as('gloss'); rim(b, q, f, 0.0055, GOLD); for (const s of [-1, 1]) { const L = lens(q, s, f); pts(b, t => L(lerp(-0.12, PI + 0.12, t)), 26, 0.0165, c, false, 10); for (const t of [-0.12, PI + 0.12]) b.ball(c, ...L(t), 0.0165); } temple(b, q, w, 0.011, c); pane(b.clear(), q, a => f(a).map(v => v * 0.97), '#ffffff');
  };
  const winged = (w, s) => a => { const x = cos(a), y = sin(a), k = max(0, x * s) ** 2 * max(0, y + 0.25); return [w * (x + s * 0.3 * k), w * (0.8 * y + 0.42 * k)]; };
  FACE.cateye = (b, q, c) => {
    const w = wide(q) * 0.98; b.as('gloss'); for (const s of [-1, 1]) { const L = lens(q, s, winged(w, s)); pts(b, t => L(t * TAU), 48, 0.0165, c, true, 10); for (const a of [0.3, 0.55, 0.8]) b.ball(WHITE, ...L(s > 0 ? a : PI - a, 1.02, 0.014), 0.0075); } temple(b, q, w, 0.0125, c); const g = b.clear(); for (const s of [-1, 1]) { const L = lens(q, s, winged(w, s)); g.skin(40, 6, (u, v) => [...L(u * TAU, max(0.001, v * 0.97), 0.01 * (1 - v * v)), '#ffffff'], { c: [0, 0, 0] }); }
  };
  FACE.bloom = (b, q, c) => {
    const w = wide(q) * 0.8; b.as('leaf'); for (const s of [-1, 1]) { const N = 6; for (let i = 0; i < N; i++) { const m = (i + 0.5) / N * TAU; let cur = [0, 0]; const L = lens(q, s, () => cur); b.skin(9, 9, (u, v) => { const e = u * 2 - 1, r = w * lerp(0.96, 1.62, v), h = w * 0.56 * sqrt(max(0, sin(PI * min(1, 0.2 + v * 0.8)))) * e; cur = [cos(m) * r - sin(m) * h, sin(m) * r + cos(m) * h]; return [...L(0, 1, 0.004 + 0.012 * sin(v * 2.6) + (i % 2) * 0.003), hex(c, '#ffffff', 0.55 * sm(0.5, 0, v) + 0.1 * (1 - abs(e)))]; }, { th: 0.008 }); } } b.as('gloss'); rim(b, q, oval(w, w), 0.013, GOLD); temple(b, q, w * 1.2, 0.0105, GOLD); pane(b.clear(), q, oval(w * 0.96, w * 0.96), '#ffffff');
  };
  FACE.mask = (b, q, c) => {
    const w = wide(q), ex = CP.FACE_AT[q.who].eye[0], hole = a => [w * 0.92 * cos(a), w * 0.76 * sin(a)];
    for (const s of [-1, 1]) {
      const out = a => { const x = cos(a), y = sin(a), i = max(0, -x * s), o = max(0, x * s); return [x * (i ? ex + 0.004 : w * (q.who === 'croc' ? 1.3 : 1.42)), y * w * (1.22 - 0.35 * i ** 2) + w * (0.42 * o ** 2 * max(0, y + 0.45) - 0.05 * i * (y > 0 ? 1 : -0.6))]; }; let cur = [0, 0]; const L = lens(q, s, () => cur), at = (a, v, up) => { const p = hole(a), o = out(a); cur = [lerp(p[0], o[0], v), lerp(p[1], o[1], v)]; return L(0, 1, up); };
      b.as('cloth').skin(64, 10, (u, v) => { const a = u * TAU; return [...at(a, v, 0.004 + 0.008 * sin(v * PI)), hex(c, '#ffffff', 0.12 * (0.5 + 0.5 * sin(a * 12)) * v)]; }, { th: 0.012 }); b.as('gloss'); pts(b, t => at(t * TAU, 0, 0.012), 44, 0.0095, GOLD, true, 8); pts(b, t => at(t * TAU, 1, 0.006), 56, 0.0105, GOLD, true, 8);
      for (const a of [0.95, 1.35, 1.75]) { const A = s > 0 ? a : PI - a; b.ball(a === 1.35 ? '#ff5f8f' : WHITE, ...at(A, 0.55, 0.02), a === 1.35 ? 0.016 : 0.009); } for (const [a, v] of [[-0.5, 0.55], [-0.9, 0.5]]) b.ball(GOLD, ...at(s > 0 ? a : PI - a, v, 0.016), 0.0085);
    }
    temple(b.as('gloss'), q, w * 1.02, 0.009, GOLD);
  };

  /* ---------- ชุด ---------- */
  BODY.scarf = { bare: true, lift: 0, body(b, q, L, c) { // พันแทนผ้าผูกคอ พื้นเป็นสีทีม แถบเป็นสีที่ย้อม
    const knit = (a, y) => 0.88 + 0.12 * abs(sin(a * 34 + y * 60)), round = (y0, y1, g) => ({ top: y0, bot: y1, g, hem: 0 });
    b.as('cloth').skin(120, 16, (u, v) => { const a = u * TAU - PI, y = lerp(0.945, 0.775, v), k = sin(v * PI); return [...onBody(q, a, y, 0.024 + 0.05 * k + 0.006 * sin(a * 6 + v * 5)), shade(cell(a, 0.9) > 0.2 ? L : c, knit(a, y))]; }, { th: 0.016 });
    b.skin(90, 14, (u, v) => { const a = lerp(-2.2, 2.2, u), y = lerp(0.84, 0.69, v) - 0.05 * cos(a / 2) ** 2, k = sin(v * PI) * sm(0, 0.12, u) * sm(1, 0.88, u); return [...onBody(q, a, y, 0.022 + 0.052 * k), shade(cell(a + 0.3, 0.9) > 0.2 ? L : c, knit(a, y))]; }, { th: 0.016 });
    for (const [a0, y1, g] of [[0.36, 0.42, 0.045], [0.13, 0.5, 0.062]]) { wrap(b, q, { ...round(0.76, y1, g), from: a0 - 0.17, to: a0 + 0.17, hang: 0.3, nu: 18, nv: 34, th: 0.02, col: (a, y) => shade(cell(y, 0.1) > 0.18 ? L : c, 0.9 + 0.1 * abs(sin(a * 40))) }); for (let i = 0; i < 6; i++) { const p = onBody(q, a0 - 0.14 + i * 0.056, y1 + 0.005, g + 0.004, 0.3); b.rope([p, [p[0], p[1] - 0.045, p[2] + 0.004]], () => 0.0085, L, 5, 6); } }
  } };
  BODY.happi = { lift: 0.022, sleeve: 0.2, body(b, q, c) {
    const op = 0.2, wave = (a, y) => y < 0.37 + 0.028 * sin(a * 9) ? (y < 0.31 + 0.02 * sin(a * 9 + 1.6) ? hex(c, WHITE, 0.72) : WHITE) : c;
    b.as('cloth').skin(120, 40, (u, v) => { const y = lerp(0.93, 0.25, v), a = lerp(op, TAU - op, u), hem = 0.006 * gau((v - 1) / 0.03, 1); return [...onBody(q, a, y, (q.bird ? 0.037 : 0.032) + hem + 0.02 * v * v, q.bird ? 0.7 : 0.4), wave(a, y)]; }, { th: 0.014 });
    for (const s of [-1, 1]) wrap(b, q, { top: 0.92, bot: 0.25, from: s > 0 ? 0.1 : -0.29, to: s > 0 ? 0.29 : -0.1, g: 0.05, hang: 0.4, flare: 0.018, col: (a, y) => cell(y, 0.13) > 0.4 ? shade('#2b2630', 1.6) : '#2b2630', nu: 12, nv: 34 });
    wrap(b, q, { top: 0.5, bot: 0.435, g: 0.062, hang: 0.4, col: a => abs(sin(a * 16)) > 0.93 ? '#ffffff' : '#e23b30', nu: 130, nv: 6, fold: 0 }); sew(b, q, bow('#e23b30', 0.8, 0.8), 0, 0.468, 0.075, 0, 0.4);
    const d = New().as('paint'); d.merge(outline(a => [0.13 * cos(a), 0.13 * sin(a)], 0.012, WHITE, 0.05)); d.skin(30, 8, (u, v) => { const a = u * TAU; return [0.075 * cos(a) * v, (sin(a) < 0 ? 0.062 : 0.012) * sin(a) * v, 0.018 + 0.006 * (1 - v), '#e23b30']; }, { c: [0, 0, -0.1] }); for (const x of [-0.03, 0, 0.03]) d.rope([[x, 0.028, 0.02], [x + 0.008, 0.048, 0.02], [x - 0.006, 0.07, 0.02]], () => 0.0055, '#e23b30', 8, 6); if (q.bird) for (let i = 0; i < d.p.length; i++) d.p[i] *= 0.74; sew(b, q, d, PI, 0.7, q.bird ? 0.08 : 0.045, 0, 0.4); // ชามร้อนบนหลังเสื้อ
  }, arm(b, q, c) { sleeve(b, q, 0.2, (a, y) => y < -0.15 ? WHITE : c, { cuff: ['#2b2630', 0.026], puff: 0.026 }); } };
  BODY.thai = { lift: 0.014, cuff: 0.1, body(b, q, c) {
    const gold = shade(GOLD, 0.94), deep = shade(c, 0.72), kra = (a, y) => { const x = cell(a, 0.34), z = cell(y, 0.105), r = abs(x) + abs(z); return r < 0.11 ? '#ffe9a8' : abs(r - 0.25) < 0.035 ? gold : deep; };
    wrap(b, q, { top: a => 0.52 + 0.02 * cos(a), bot: 0.175, g: q.bird ? 0.042 : 0.03, hang: 0.12, col: (a, y, v) => v > 0.95 ? gold : kra(a, y), nu: 140, nv: 46 }); wrap(b, q, { top: 0.5, bot: 0.2, from: -0.13, to: 0.13, g: 0.046, hang: 0.12, col: (a, y) => abs(a) > 0.1 ? gold : hex(deep, '#ffffff', 0.12), nu: 12, nv: 26 }); // จีบหน้านาง
    wrap(b, q, { top: 0.79, bot: 0.5, g: q.bird ? 0.034 : 0.028, col: (a, y, v) => v < 0.08 ? gold : hex(c, '#ffffff', 0.62), nv: 20 }); strap(b, q, [[0.62, 0.95, 0.05], [0.42, 0.72, 0.62], [0.05, 0.3, 1], [-0.45, -0.02, 0.9], [-0.95, -0.1, 0.1], [-0.55, 0.02, -0.85], [0.05, 0.36, -1], [0.45, 0.78, -0.6], [0.62, 0.95, -0.05]], 0.2, q.bird ? 0.062 : 0.046, c, { nv: 60, th: 0.014 });
    for (const k of [-1, 1]) strap(b, q, [[0.62, 0.95 + k * 0.02, 0.05], [0.42 + k * 0.1, 0.72 + k * 0.06, 0.62], [0.05 + k * 0.1, 0.3 + k * 0.12, 1], [-0.45 + k * 0.09, -0.02 + k * 0.14, 0.9], [-0.95, -0.1 + k * 0.16, 0.1], [-0.55 + k * 0.08, 0.02 + k * 0.14, -0.85], [0.05 + k * 0.1, 0.36 + k * 0.12, -1], [0.45 + k * 0.1, 0.78 + k * 0.05, -0.6], [0.62, 0.95 + k * 0.02, -0.05]], 0.026, q.bird ? 0.076 : 0.06, gold, { nv: 60, th: 0.01 });
    wrap(b, q, { top: 0.535, bot: 0.475, g: 0.054, hang: 0.12, col: a => abs(cell(a, 0.16)) < 0.1 ? '#ffe9a8' : gold, nu: 110, nv: 5, fold: 0 }); const k = New().as('gloss'); k.merge(outline(a => [0.062 * cos(a), 0.046 * sin(a)], 0.02, GOLD, 0.2)); k.ball('#e23b30', 0, 0, 0.02, 0.022, 0.018, 0.012); sew(b, q, k, 0, 0.505, 0.066, 0, 0.12); sew(b, q, flower(WHITE, 0.05), 0.52, 0.76, 0.075);
  }, leg(b, q, c) { trouser(b, q, 0.1, shade(c, 0.72), shade(GOLD, 0.94)); } };
  BODY.gala = { lift: 0.02, sleeve: 0.27, body(b, q, c) {
    const g = GOLD, vine = (a, y) => { const t = y - 0.31 - 0.016 * sin(a * 14); return y < 0.262 || abs(t) < 0.0075 || hypot(cell(a, TAU / 28) * 0.1, (y - 0.31) * 0.5) < 0.011; };
    wrap(b, q, { top: 0.93, bot: 0.24, g: 0.028, hang: 0.35, flare: 0.016, col: (a, y) => vine(a, y) ? g : c, nu: 150, nv: 44 }); wrap(b, q, { top: 0.88, bot: 0.245, from: -0.42, to: 0.36, g: 0.042, hang: 0.35, flare: 0.016, col: (a, y) => a > 0.315 || a < -0.375 || vine(a, y) ? g : hex(c, '#ffffff', 0.1), nu: 44, nv: 40 }); for (const a of [-0.24, 0.18]) for (const y of [0.65, 0.55, 0.45, 0.36]) { sew(b, q, button(g, 0.023), a, y, 0.057, 0, 0.35); }
    for (const y of [0.65, 0.55, 0.45]) wrap(b, q, { top: y + 0.006, bot: y - 0.006, from: -0.2, to: 0.14, g: 0.05, hang: 0.35, col: g, nu: 14, nv: 3, hem: 0.002, fold: 0 });
    for (const s of [-1, 1]) { wrap(b, q, { top: a => 0.93, bot: a => 0.855 - 0.03 * cos((a - s * 1.55) * 2.2), from: s * 1.55 - 0.62, to: s * 1.55 + 0.62, g: 0.05, col: (a, y, v) => v > 0.75 ? shade(g, 0.8) : g, nu: 34, nv: 10 }); for (let i = 0; i < 9; i++) { const p = onBody(q, s * 1.55 - 0.52 + i * 0.13, 0.845, 0.052); b.rope([p, [p[0] * 1.02, p[1] - 0.045, p[2] * 1.02]], () => 0.0095, g, 5, 7); } }
    sew(b, q, outline(STAR(0.05), 0.016, g), 0.68, 0.64, 0.05); wrap(b, q, { top: 0.72, bot: 0.665, from: 0.62, to: 0.74, g: 0.044, col: a => a < 0.68 ? '#e23b30' : WHITE, nu: 8, nv: 6, hem: 0 }); sew(b, q, outline(a => [0.036 * cos(a), 0.036 * sin(a)], 0.014, '#ff8fb8'), 0.94, 0.655, 0.05);
  }, arm(b, q, c) { sleeve(b, q, 0.27, (a, y) => y < -0.19 && y > -0.206 ? GOLD : c, { cuff: [GOLD, 0.045], puff: 0.014 }); } };

  /* ---------- ติดหลัง ---------- */
  const rear = (q, x, y) => { const A = PI - Math.asin(max(-0.95, min(0.95, x / 0.42))); return -cos(A) * girth(q, A, max(0.18, y)); };
  BACK.balloon = (b, q, c, tc, over) => {
    harness(b, q, shade(c, 0.8), over, 0.042); const y0 = 0.62, z0 = -(max(...[0.57, 0.62, 0.67].map(y => rear(q, 0, y))) + 0.034 + over), k = New().as('gloss'); k.ball(GOLD, 0, 0, 0, 0.05, 0.05, 0.026); b.merge(k, 0, y0, z0);
    for (const [x, y, z, r, col] of [[-0.3, 1.62, -0.72, 0.17, '#ffd23f'], [0.27, 1.72, -0.7, 0.18, c], [0.0, 1.5, -0.92, 0.17, '#36a3e6']]) { b.as('gloss').skin(28, 20, (u, v) => { const a = u * TAU, t = v * PI, w = r * (1 - 0.13 * sm(0.55, 1, v)); return [x + sin(t) * cos(a) * w, y + cos(t) * r * 1.16, z + sin(t) * sin(a) * w, hex(col, '#ffffff', 0.35 * gau(hypot(cos(a) + 0.5, t - 0.95), 0.4))]; }, { c: [x, y, z] }); b.ball(shade(col, 0.85), x, y - r * 1.2, z, 0.02, 0.018, 0.02); b.as('plain').rope([[0, y0, z0 - 0.02], [x * 0.35, y0 + 0.36, lerp(z0, z, 0.6) - 0.06], [x, y - r * 1.2, z]], () => 0.0055, '#fffaf0', 18, 6); }
  };
  BACK.wok = (b, q, c, tc, over) => {
    const Y = q.bird ? 0.735 : 0.7, R = 0.262, up = 0.034 + (q.bird ? 0.036 : 0) + over, sk = (x, y) => [x * R, Y + y * R, rear(q, x * R, Y + y * R) + up]; harness(b, q, '#8a5a30', over, 0.05);
    b.as('gloss').skin(72, 26, (u, v) => { const a = u * TAU, r = sin(v * PI / 2), p = sk(cos(a) * r, sin(a) * r); return [p[0], p[1], -(p[2] + 0.17 * cos(v * PI / 2) ** 0.9 + 0.002 * sin(r * 60)), hex(c, '#ffffff', 0.2 * gau(hypot(cos(a) * r + 0.35, sin(a) * r - 0.4), 0.22))]; }, { c: [0, Y, -0.35 - over] }); pts(b, t => { const p = sk(cos(t * TAU) * 1.02, sin(t * TAU) * 1.02); return [p[0], p[1], -(p[2] + 0.012)]; }, 44, 0.016, hex(c, '#ffffff', 0.28), true, 9);
    for (const s of [-1, 1]) { const h = t => { const y = lerp(-0.26, 0.26, t), p = sk(s * 0.97, y); return [p[0] + s * 0.075 * sin(PI * t), p[1], -(p[2] + 0.02)]; }; pts(b, h, 14, 0.015, hex(c, '#ffffff', 0.35), false, 8); }
    const m = -(rear(q, 0, Y) + up + 0.195); b.as('grain').rope([[-0.17, Y - 0.2, m + 0.045], [0.0, Y + 0.01, m - 0.012], [0.21, Y + 0.27, m + 0.045]], () => 0.018, '#c98a4a', 22, 10); b.as('gloss').ball('#d9dde6', 0.25, Y + 0.32, m + 0.045, 0.075, 0.075, 0.034); b.as('cloth').rope([[-0.1, Y - 0.02, m + 0.03], [0, Y + 0.02, m - 0.02], [0.1, Y + 0.02, m + 0.02]], () => 0.013, tc, 12, 8); // ทัพพีมัดผ้า
  };
  BACK.rocket = (b, q, c, tc, over) => {
    const U = q.bird ? 0.1 : 0.09, Z = max(...[0.45, 0.55, 0.65, 0.75].flatMap(y => [0.05, 0.1, 0.15].map(x => rear(q, x, y + U)))) + 0.03 + over, r = 0.098; harness(b, q, '#3a3540', over, 0.05);
    for (const s of [-1, 1]) { const x = s * 0.125, z = -(Z + r), P = [[0.0004, 0.93], [0.045, 0.9], [0.082, 0.83], [r, 0.74], [r, 0.5], [0.09, 0.44], [0.055, 0.415], [0.078, 0.36], [0.066, 0.36], [0.0004, 0.4]], cv = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], p[1] + U, 0)), false, 'centripetal').getPoints(70);
      b.as('gloss').skin(40, 70, (u, v) => { const a = u * TAU, p = cv[Math.round(v * 70)], y = p.y - U; return [x + sin(a) * p.x, p.y, z + cos(a) * p.x, y > 0.8 ? c : y > 0.77 ? GOLD : y < 0.43 ? '#55505c' : abs(y - 0.6) < 0.03 ? c : '#f4f1ea']; }, { c: [x, 0.62 + U, z] });
      b.as('gloss').skin(20, 12, (u, v) => { const a = u * TAU, w = 0.05 * sin(PI * min(1, 0.3 + v * 0.7)) ** 0.8; return [x + sin(a) * w, 0.385 + U - 0.1 * v, z + cos(a) * w, hex('#fff2a0', '#ff6a1e', sm(0.1, 0.85, v))]; }, { c: [x, 0.33 + U, z] }); // เปลวไฟ
      b.as('paint').skin(8, 10, (u, v) => { const o = v, y = lerp(0.62, 0.42, u) - 0.09 * o; return [x + s * (r - 0.01 + 0.1 * o * (0.5 + 0.5 * u)), y + U, z, u > 0.86 ? shade(c, 0.75) : c]; }, { th: 0.018 }); }
    b.as('paint').box('#55505c', 0, 0.62 + U, -(Z + 0.06), 0.13, 0.17, 0.07, 0.02); b.as('gloss').ball('#7fe08a', 0, 0.66 + U, -(Z + 0.105), 0.022, 0.022, 0.012); b.ball(GOLD, 0, 0.585 + U, -(Z + 0.105), 0.016, 0.016, 0.01);
  };
  BACK.dragon = (b, q, c, tc, over) => {
    const z0 = -(max(...[0.5, 0.58, 0.66, 0.74].map(y => rear(q, 0.05, y))) + (q.bird ? 0.075 : 0.05) + over), N = 4, ang = u => lerp(1.12, -0.62, u), len = u => { const k = u * N, f = abs(sin(PI * k)); return (0.72 - 0.3 * u + 0.05 * sin(u * 3)) * (1 - 0.17 * f ** 0.8); };
    for (const s of [-1, 1]) { const P = (u, l, g = 0) => { const a = ang(u), x = 0.06 + cos(a) * l, y = 0.68 + sin(a) * l + 0.1 * sin(min(1, l / 0.4) * PI) * (1 - u); return [s * x, y, z0 - 0.02 - 0.16 * sin(min(1.4, l * 1.9)) + g]; };
      b.as('cloth').skin(72, 22, (u, v) => { const l = len(u) * v, w = abs(sin(PI * u * N)); return [...P(u, l, 0.022 * w * sin(v * PI)), hex(hex(c, '#ffe27a', 0.55 * sm(0.3, 1, v) * w), '#123a2c', 0.35 * sm(0.35, 0, v))]; }, { th: 0.01 });
      b.as('gloss'); for (let i = 0; i <= N; i++) { const u = i / N, L = len(u); b.rope([0, 0.25, 0.5, 0.75, 1].map(v => P(u, L * v)), t => 0.026 * (1 - 0.7 * t) + 0.004, shade(c, 0.72), 22, 10); b.ball(GOLD, ...P(u, L), 0.014, 0.014, 0.014); }
      b.ball(shade(c, 0.72), s * 0.07, 0.68, z0 - 0.02, 0.06, 0.075, 0.04); }
    b.as('gloss'); for (const [y, r] of [[0.8, 0.03], [0.7, 0.036], [0.59, 0.032]]) b.ball(GOLD, 0, y, -(rear(q, 0, y) + (q.bird ? 0.056 : 0.034) + over), r, r * 0.8, r * 0.8);
  };
}
