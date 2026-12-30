// ห้องเสื้อ: ชุดและเครื่องสวมใส่ทุกชิ้นตัดตามผิวจริงของตัวละครแต่ละตัว (CP.shape ใน js/animals.js)
// ไม่มีชิ้นไหนใช้ขนาดกลาง ๆ ร่วมกัน: เสื้อวัดรอบตัว หมวกวัดยอดหัว แว่นวัดระยะตา  กฎความพอดีตรวจที่ test/fit.test.js
{
  const T = THREE, PI = Math.PI, TAU = PI * 2, { sin, cos, abs, min, max, sqrt, hypot, atan2 } = Math;
  const sat = t => max(0, min(1, t)), sm = (a, b, t) => { t = sat((t - a) / (b - a)); return t * t * (3 - 2 * t); }, gau = (v, w) => Math.exp(-((v / w) ** 2)), lerp = (a, b, t) => a + (b - a) * t;
  const C1 = new T.Color(), C2 = new T.Color(), hex = (a, b, k) => '#' + C1.set(a).lerp(C2.set(b), sat(k)).getHexString(), shade = (c, k) => '#' + C1.set(c).multiplyScalar(k).getHexString();
  const New = () => new CP.Builder(), WHITE = '#fffaf0', GOLD = '#ffc93a', CREAM = '#f6ead2';
  const pts = (b, f, n, r, c, closed = false, round = 8) => b.add(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: n + (closed ? 0 : 1) }, (_, i) => new T.Vector3(...f(i / n))), closed), n * 2, r, round, closed), c);

  /* ---------- วัดตัว ---------- */
  // รอบอกของแต่ละตัววัดครั้งเดียวเก็บเป็นตาราง (มุม x ความสูง) hang = ผ้าทิ้งตัวจากจุดที่กว้างสุดด้านบน ไม่สอบตามพุง
  const NA = 72, NY = 60, Y0 = 0.1, Y1 = 1.02, TAB = {};
  function tape(q) {
    if (TAB[q.who]) return TAB[q.who]; const G = new Float32Array((NA + 1) * (NY + 1)), H = new Float32Array(G.length);
    for (let i = 0; i <= NA; i++) { const a = i / NA * TAU - PI, d = [sin(a), 0, cos(a)]; let m = 0; H[i] = 0; for (let j = NY; j >= 0; j--) { const y = lerp(Y0, Y1, j / NY), r = q.torso(0, y, 0) < 0 ? q.cast(q.torso, [0, y, 0], d) : 0.02, k = j * (NA + 1) + i; m = max(m, r); G[k] = r; H[k] = m; } }
    // ผ้าขึงข้ามร่องก้น ไม่แทรกตามเข้าไป
    for (const A of [G, H]) for (let j = 0; j <= NY; j++) { const o = j * (NA + 1), z = d => { const i = ((Math.round(d / TAU * NA) % NA) + NA) % NA; return A[o + i] * cos(i / NA * TAU); }; let zm = 0; for (let k = -7; k <= 7; k++) zm = max(zm, z(k * TAU / NA)); for (let i = 0; i <= NA; i++) { const d = i / NA * TAU, e = min(d, TAU - d); if (e < 0.42) A[o + i] = max(A[o + i], lerp(A[o + i], zm / cos(e), 0.75)); } }
    const at = A => (a, y) => { a = ((a + PI) / TAU % 1 + 1) % 1 * NA; y = sat((y - Y0) / (Y1 - Y0)) * NY; const i = min(NA - 1, a | 0), j = min(NY - 1, y | 0), u = a - i, v = y - j, k = j * (NA + 1) + i; return lerp(lerp(A[k], A[k + 1], u), lerp(A[k + NA + 1], A[k + NA + 2], u), v); };
    return TAB[q.who] = { r: at(G), hang: at(H) };
  }
  const girth = (q, a, y, hang = 0) => { const t = tape(q); return hang ? lerp(t.r(a, y), t.hang(a, y), hang) : t.r(a, y); };
  const onBody = (q, a, y, g = 0.03, hang = 0) => { const R = girth(q, a, y, hang), ry = (girth(q, a, y + 0.012, hang) - girth(q, a, y - 0.012, hang)) / 0.024, ra = (girth(q, a + 0.03, y, hang) - girth(q, a - 0.03, y, hang)) / 0.06 / R, r = R + g * min(2.2, hypot(1, ry, ra)); return [sin(a) * r, y, cos(a) * r]; }; // ผิวลาดเท่าไรก็ห่างจากผิวเท่าเดิม
  const headTop = (q, x, z) => { let y = 0.8; for (let i = 0; i < 80; i++) { const e = q.head(x, y, z); if (e < 0.0006) break; y -= e * 0.8; if (y < -0.1) return -0.1; } return y; };
  const headSide = (q, y, z) => q.head(0, y, z) < 0 ? q.cast(q.head, [0, y, z], [1, 0, 0]) : 0.02; // ครึ่งความกว้างหัวตรงนั้น
  // วางชิ้นเล็กให้แนบผิวตามแนวตั้งฉาก (ชิ้นปั้นหันไปทาง +z)
  function stick(b, sub, p, n, spin = 0) { if (spin) sub.turn(0, 0, spin); const l = hypot(...n) || 1; sub.turn(-Math.asin(n[1] / l), 0, 0); sub.turn(0, atan2(n[0], n[2]), 0); return b.merge(sub, ...p); }
  const sew = (b, q, sub, a, y, g = 0.03, spin = 0, hang = 0) => { const p = onBody(q, a, y, g, hang), t = hang > 0.5 ? [sin(a), 0, cos(a)] : q.norm(q.torso, ...onBody(q, a, y, 0)); return stick(b, sub, p, t, spin); };

  /* ---------- ผ้าแนบตัว ----------
     top/bot = แนวบนล่าง (ค่าเดียวหรือฟังก์ชันของมุม), from/to = คลุมมุมไหนถึงไหน, g = ห่างจากผิว, col(a, y, v) */
  const num = (f, a) => typeof f === 'function' ? f(a) : f;
  function wrap(b, q, { top = 0.92, bot = 0.3, from = -PI, to = PI, g = 0.03, hang = 0, flare = 0, col, nu = 84, nv = 26, th = 0.014, hem = 0.006, fold = 0.004 }) {
    return b.as('cloth').skin(nu, nv, (u, v) => {
      const a = lerp(from, to, u), y0 = num(top, a), y1 = num(bot, a), y = lerp(y0, y1, v), H = max(0.02, y0 - y1), roll = hem * (gau((y0 - y) / 0.016, 1) + gau((y - y1) / 0.02, 1)), side = to - from < 6.2 ? hem * (gau((a - from) * 0.45 / 0.02, 1) + gau((to - a) * 0.45 / 0.02, 1)) : 0;
      const w = fold * (sin(a * 5 + y * 9) * 0.5 + 0.5) * sm(0.15, 0.8, v) + flare * v ** 1.6 * (1 + 0.16 * sin(a * 9 + 0.6)); return [...onBody(q, a, y, num(g, a) + roll + side + w, hang), typeof col === 'function' ? col(a, y, v, H) : col];
    }, { th });
  }
  // แขนเสื้อ: หุ้มหัวไหล่ลงมาตามแขนจริง ปลายแขนม้วนขอบ
  function sleeve(b, q, len, col, { cuff, puff = 0.012 } = {}) {
    const o = [0.004, -0.04, 0], g = q.fur.arm * 0.42 + 0.02; return b.as('cloth').skin(34, 22, (u, v) => {
      const a = u * TAU, k = sat(v / 0.42) * PI / 2, y = v < 0.42 ? 0 : lerp(o[1], -len, (v - 0.42) / 0.58), s = [sin(a), cos(a)], c = v < 0.42 ? o : [0.004 + (o[1] - y) * 0.07, y, 0.005], d = v < 0.42 ? [sin(k) * s[0], cos(k), sin(k) * s[1]] : [s[0], 0, s[1]], hem = v > 0.42 ? gau((y + len) / 0.026, 1) : 0;
      const r = q.cast(q.arm, c, d) + g + puff * sm(0.3, 0.9, v) + hem * 0.008 + 0.004 * sin(a * 3 + y * 30) * sm(0.3, 0.7, v); return [c[0] + d[0] * r, c[1] + d[1] * r, c[2] + d[2] * r, cuff && y < -len + (cuff[1] || 0.035) && v > 0.42 ? cuff[0] : typeof col === 'function' ? col(a, y, v) : col];
    }, { th: 0.012, c: [0, -0.08, 0] });
  }
  // ขากางเกง: ตามขาจริง เป็ดขาเล็กจึงเป็นขาบานหลวม
  function trouser(b, q, low, col, cuff) {
    return b.as('cloth').skin(36, 14, (u, v) => { const a = u * TAU, y = lerp(0.12, -low, v), d = [sin(a), 0, cos(a)], hem = gau((y + low) / 0.03, 1), r = q.bird ? 0.1 + 0.05 * v + hem * 0.008 : q.cast(q.leg, [0, y, 0], d) + q.fur.leg * 0.3 + 0.022 + hem * 0.012; return [d[0] * r, y, d[2] * r, v > 0.72 && cuff ? cuff : col]; }, { th: 0.012, c: [0, 0, 0] });
  }
  // สายคาด: ลากผ่านทิศต่าง ๆ จากกลางอก แนบผิวตลอดเส้น
  const CORE = [0, 0.56, 0];
  function strap(b, q, D, w, g, col, { nv = 34, th = 0.016 } = {}) {
    const cv = new T.CatmullRomCurve3(D.map(d => new T.Vector3(...d).normalize())), P = Array.from({ length: nv + 1 }, (_, i) => { const d = cv.getPoint(i / nv).normalize(), r = q.cast(q.torso, CORE, [d.x, d.y, d.z]), p = [CORE[0] + d.x * r, CORE[1] + d.y * r, CORE[2] + d.z * r], n = q.norm(q.torso, ...p); return { p: new T.Vector3(...p).addScaledVector(new T.Vector3(...n), g), n: new T.Vector3(...n) }; });
    return b.as('cloth').skin(6, nv, (u, v) => { const i = min(nv, Math.round(v * nv)), t = P[min(nv, i + 1)].p.clone().sub(P[max(0, i - 1)].p).normalize(), s = t.cross(P[i].n).normalize(), x = (u - 0.5) * w, p = P[i].p.clone().addScaledVector(s, x).addScaledVector(P[i].n, 0.004 * cos(x / w * PI)); return [p.x, p.y, p.z, abs(u - 0.5) > 0.4 ? shade(col, 0.82) : col]; }, { th });
  }

  /* ---------- ของประดับ (ปั้นหันไปทาง +z) ---------- */
  const button = (c, r = 0.021) => { const b = New().as('gloss'); b.ball(c, 0, 0, 0.004, r, r, r * 0.45); for (const x of [-1, 1]) b.ball(shade(c, 0.45), x * r * 0.3, 0, r * 0.45 + 0.003, r * 0.13); return b; };
  function bow(c, s = 1, tail = 1) { // โบว์ผ้า: ห่วงสองข้างพองมีรอยจีบ
    const b = New().as('cloth'); for (const k of [-1, 1]) {
      b.skin(18, 14, (u, v) => { const a = u * TAU, t = v, w = (0.018 + 0.055 * sin(PI * min(1, t * 0.62 + 0.02))) * s, x = k * (0.012 + 0.115 * t) * s; return [x, sin(a) * w * (t > 0.92 ? (1 - t) * 12.5 : 1), cos(a) * w * 0.42 * (t > 0.92 ? (1 - t) * 12.5 : 1) + 0.01, hex(c, '#3a1420', 0.3 * sm(0.3, 0, t) * (0.5 + 0.5 * sin(a * 5)))]; }, { c: [k * 0.07 * s, 0, 0] });
      if (tail) b.skin(5, 12, (u, v) => { const w = (u - 0.5) * (0.034 + 0.05 * v) * s; return [k * (0.012 + v * 0.07) * s + w, -v * 0.17 * s * tail + (v > 0.95 ? abs(u - 0.5) * 0.05 * s : 0), 0.004 + 0.012 * sin(v * 5), c]; }, { th: 0.01 });
    }
    return b.ball(shade(c, 0.88), 0, 0, 0.018, 0.026 * s, 0.03 * s, 0.022 * s);
  }
  function flower(c, r, core = GOLD, n = 5) { // กลีบโค้งซ้อนกัน ไล่สีเข้มที่โคน
    const b = New().as('leaf'); for (let i = 0; i < n; i++) { const a = i * TAU / n, ca = cos(a), sa = sin(a); b.skin(6, 7, (u, v) => { const w = (u * 2 - 1) * r * (0.62 - 0.05 * (n - 5)) * sqrt(max(0, sin(PI * min(1, v * 0.86 + 0.08)))), l = v * r; return [ca * l - sa * w, sa * l + ca * w, r * (0.1 + 0.34 * sin(v * 2.3) - 0.2 * v * v) + 0.0015 * i + abs(w) * 0.25, hex(c, '#8a1d3c', 0.45 * sm(0.45, 0.05, v))]; }, { th: 0.006 }); }
    b.as('plain').ball(core, 0, 0, r * 0.26, r * 0.24, r * 0.24, r * 0.18); return b;
  }
  function leaf(c, l, w = 0.42) { const b = New().as('leaf'); return b.skin(8, 12, (u, v) => { const x = (u * 2 - 1) * l * w * sin(PI * v ** 0.75) ** 0.9; return [x, v * l, l * (0.24 * sin(v * 2.6)) + abs(x) * 0.35, abs(u - 0.5) < 0.09 ? hex(c, '#f2ffd0', 0.55) : shade(c, 0.86 + 0.2 * v)]; }, { th: 0.008 }); }
  const outline = (f, d, c, k = 0.35) => New().as('gloss').skin(40, 6, (u, v) => { const [x, y] = f(u * TAU), t = v; return [x * t, y * t, d * sqrt(max(0, 1 - t ** 4)) , t > 0.8 ? shade(c, 1 - k * (t - 0.8) * 5) : c]; }, { c: [0, 0, -0.2] });
  const STAR = r => a => { const k = abs(((a / TAU * 5 + 0.75) % 1) * 2 - 1), q = r * lerp(1, 0.56, k ** 0.8); return [cos(a) * q, sin(a) * q]; };
  const HEART = r => a => [r * sin(a) ** 3 * 1.02, r * ((13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) / 15 + 0.12)];

  /* ---------- หมวก ----------
     at = [เลื่อนหน้าหลัง, ขนาด, เอนไปหลัง(องศา)] ให้หมวกอยู่ระหว่างหูและไม่บังตา */
  const EARS = { elephant: 0.13, panda: 0.2, capy: 0.24, redpanda: 0.12, koala: 0.13, tiger: 0.2 }, short = (q, a) => q.who === 'croc' ? 1 - 0.3 * max(0, cos(a)) ** 0.6 : 1; // ปีกหมวกแคบลงตรงที่หูตั้งอยู่
  const HATS = { cat: [-0.03, 1, 12], shiba: [-0.03, 1, 12], panda: [-0.03, 1, 12], rabbit: [0.02, 0.86, 14], duck: [-0.02, 1.02, 13], croc: [-0.185, 0.8, 44], capy: [-0.04, 0.95, 12], elephant: [-0.03, 1.02, 13], fox: [-0.03, 1, 12], redpanda: [-0.03, 1, 12], koala: [-0.03, 1, 12], tiger: [-0.03, 1, 12], penguin: [-0.02, 1.02, 13], pig: [-0.03, 0.98, 12], cow: [-0.03, 0.98, 12], monkey: [-0.03, 1, 12] };
  // วงบนหัว: รัศมี r สูง h  k = 1 แนบผิวหัวพอดี, 0 = อยู่บนระนาบเรียบเหนือหัว
  function perch(q, r0 = 0.25) {
    const [Z, S] = HATS[q.who]; let y0 = 0; for (let i = 0; i < 24; i++) y0 += headTop(q, sin(i / 24 * TAU) * r0 * S, Z + cos(i / 24 * TAU) * r0 * S) / 24; const f = q.fur.head * 0.35;
    const at = (a, r, h, k = 0, dx = 0, dz = 0) => { const x = sin(a) * r * S + dx * S, z = Z + cos(a) * r * S + dz * S; return [x, k ? lerp(y0 + f + h * S, headTop(q, x, z) + f + h * S, k) : y0 + f + h * S, z]; };
    at.S = S; at.Z = Z; at.y = y0 + f; return at;
  }
  // ทรงหมวกจากรายการ [รัศมี, สูง, แนบ] จากขอบล่างถึงยอด  mod(a, v, ค่า) ปรับรูปต่อจุด
  function crownOf(b, at, L, col, { nu = 60, nv = 26, mod, th = 0.014 } = {}) {
    const cv = new T.CatmullRomCurve3(L.map(p => new T.Vector3(p[0], p[1], p[2] || 0)), false, 'centripetal'); const V = cv.getPoints(80);
    return b.skin(nu, nv, (u, v) => { const a = u * TAU - PI, p = V[Math.round(v * 80)], o = [max(0.0004, p.x), p.y, sat(p.z), 0, 0]; if (mod) mod(a, v, o); return [...at(a, ...o), typeof col === 'function' ? col(a, v, o) : col]; }, { th });
  }
  // หมวกครอบหัว: วัดระยะจากกลางหัวออกไปทุกทิศ แกนเอนไปหลัง
  function cap(b, q, th0, th1, g, col, { nu = 72, nv = 26, th = 0.014 } = {}) {
    const f = cover(q); return b.as('cloth').skin(nu, nv, (u, v) => { const a = u * TAU - PI, t = lerp(th0, th1, v); return [...f(a, t, num2(g, a, t)), typeof col === 'function' ? col(a, t) : col]; }, { th, c: [0, 0, 0] });
  }
  const num2 = (f, a, t) => typeof f === 'function' ? f(a, t) : f;
  function shell(q, tilt = HATS[q.who][2]) { const s = sin(tilt * PI / 180), c = cos(tilt * PI / 180), base = q.fur.head * 0.8 + 0.005; return (a, t, g = 0) => { const x = sin(t) * sin(a), y0 = cos(t), z0 = sin(t) * cos(a), d = [x, y0 * c + z0 * s, z0 * c - y0 * s], r = q.cast(q.head, [0, 0, 0], d) + base + g; return [d[0] * r, d[1] * r, d[2] * r]; }; }
  // จระเข้มีเบ้าตานูน หมวกครอบจึงเป็นโดมที่ขอบแนบหัวหลังเบ้าตา ตัวอื่นครอบตามกะโหลก
  function cover(q) {
    if (q.who !== 'croc') return shell(q); const E = EDGE.croc, R = 0.27, at = perch(q, R); return (a, t, g = 0) => { const k = t / E, w = sin(min(1.12, k) * PI / 2); return at(a, R * w + g * 1.1, 0.012 + 0.25 * cos(min(1, k) * PI / 2) + g * cos(min(1, k) * PI / 2) - (k > 1 ? 0.1 * (k - 1) : 0), sm(0.72, 1, k) ** 2); };
  }
  const EDGE = { croc: 1.05, duck: 1.12, penguin: 1.12 }, edge = q => EDGE[q.who] || 1.1; // ขอบหมวกครอบอยู่ห่างยอดหัวเท่าไร (เรเดียน)
  const ribbon = (b, at, r, h, w, c, k = 0.5) => crownOf(b.as('cloth'), at, [[r + 0.012, h, k], [r + 0.02, h + w * 0.5, k * 0.6], [r + 0.012, h + w, k * 0.3]], c, { nv: 6, th: 0.01 });
  const pom = (b, x, y, z, r, c) => b.as('cloth').skin(34, 24, (u, v) => { const a = u * TAU, t = v * PI, k = 1 + 0.16 * sin(a * 11 + t * 7) * sin(t * 13 + a * 3) * sin(t), n = sin(a * 17 + t * 23); return [x + sin(t) * cos(a) * r * k, y + cos(t) * r * k, z + sin(t) * sin(a) * r * k, shade(c, 0.93 + 0.07 * n)]; }, { c: [x, y, z] });

  const HAT = {
    beret(b, q, c, tc) {
      const W = q.who === 'capy' ? 0.285 : 0.325, at = perch(q, q.who === 'capy' ? 0.2 : 0.24), lean = (a, v, o) => { const k = sm(0.12, 0.4, v); o[3] = 0.05 * k; o[4] = -0.02 * k; o[1] -= (sin(a) * 0.05 + 0.012 * sin(a * 3 + 1)) * k * (1 - 0.4 * v); };
      crownOf(b.as('cloth'), at, [[0.235, 0, 1], [0.24, 0.035, 0.8], [W * 0.89, 0.06, 0.4], [W, 0.1, 0.1], [W * 0.89, 0.15, 0], [0.17, 0.178, 0], [0, 0.185, 0]], (a, v) => v < 0.1 ? tc : shade(c, 0.94 + 0.06 * sin(a * 8) * sm(0.8, 0.3, v)), { mod: lean, nv: 30 }); const p = at(0, 0, 0.185, 0, 0.05, -0.02); b.rope([[p[0], p[1] - 0.01, p[2]], [p[0] + 0.004, p[1] + 0.02, p[2]], [p[0] + 0.022, p[1] + 0.045, p[2]]], () => 0.011, shade(c, 0.8), 8, 8);
    },
    cap(b, q, c, tc) {
      const E = edge(q), f = cover(q), front = 1.02, S = HATS[q.who][1]; cap(b, q, 0.001, E, (a, t) => 0.02 * sm(0.9, 0.2, t) + 0.004 * gau(t - E, 0.03) + 0.004 * cos(a * 6) ** 8, (a, t) => abs(a) < 0.52 && t > 0.25 ? hex(c, '#ffffff', 0.86) : cos(a * 3 + PI / 2) ** 2 < 0.004 ? shade(c, 0.78) : c);
      cap(b, q, E - 0.05, E + 0.02, 0.008, tc, { nv: 5 }); // แถบขอบ
      b.skin(30, 12, (u, v) => { const a = (u * 2 - 1) * front, p = f(a, E - 0.02, 0.012), w = sqrt(max(0, 1 - (a / front) ** 2)), l = v * 0.2 * S * w ** 0.7, h = hypot(p[0], p[2]) || 1, s = sin(a) * 0.8, z = 1; return [p[0] + s * l, p[1] + 0.05 * l + 0.012 * w - 1.1 * p[0] * p[0] * v * w * 0.5, p[2] + z * l, v > 0.9 ? shade(tc, 0.85) : tc]; }, { th: 0.018 }); const n = f(0, 0.001, 0.024); b.ball(tc, n[0], n[1], n[2], 0.03, 0.016, 0.03);
      const p = f(0, E * 0.66, 0.02), p2 = f(0, E * 0.66 + 0.05, 0.02), v = [0, p[2] - p2[2], p2[1] - p[1]], N = [0, abs(p2[2] - p[2]), abs(p2[1] - p[1])]; stick(b, outline(HEART(0.052 * S), 0.018, tc), p, N);
    },
    beanie(b, q, c, tc) {
      const E = edge(q) + 0.02, f = cover(q), rib = a => 0.5 + 0.5 * cos(a * 24); cap(b, q, 0.001, E - 0.1, (a, t) => 0.004 + 0.055 * sm(0.75, 0.1, t) + 0.007 * rib(a) * sm(0.1, 0.4, t), (a, t) => shade(sin(t * 17) > 0.55 ? hex(c, WHITE, 0.78) : c, 0.86 + 0.14 * rib(a)), { nu: 120 });
      cap(b, q, E - 0.24, E, (a, t) => 0.012 + 0.018 * sm(E, E - 0.05, t) * sm(E - 0.24, E - 0.2, t) + 0.008 * rib(a), a => shade(tc, 0.84 + 0.16 * rib(a)), { nu: 120, nv: 8, th: 0.018 }); const p = f(0, 0.001, 0.12); pom(b, p[0], p[1], p[2], 0.085 * HATS[q.who][1], WHITE);
    },
    straw(b, q, c, tc) {
      const at = perch(q, 0.27), wv = (a, r) => shade(c, (sin(r * 150) > 0 ? 1.02 : 0.88) * (0.95 + 0.07 * sin(a * 46 + (r * 150 / PI | 0) * PI))), side = q.who === 'elephant' ? 0.22 : EARS[q.who] || 0; b.as('grain');
      crownOf(b, at, [[0.265, 0, 1], [0.262, 0.06, 0.6], [0.25, 0.13, 0.1], [0.2, 0.185, 0], [0.1, 0.205, 0], [0, 0.208, 0]], (a, v, o) => wv(a, o[0] + o[1]), { nu: 84, nv: 34 });
      b.skin(96, 20, (u, v) => { const a = u * TAU - PI, r = lerp(0.262, 0.5 * short(q, a) * (1 - side * abs(sin(a)) ** 3), v), p = at(a, 0.262, 0.002, 1); const q2 = at(a, r, 0); return [q2[0], p[1] - 0.05 * v * at.S * (0.5 + 0.5 * cos(a * 2)) + 0.014 * sin(a * 3 + 0.8) * v + 0.02 * v * v, q2[2], v > 0.95 ? shade(c, 0.8) : wv(a, r)]; }, { th: 0.014 }); ribbon(b, at, 0.262, 0.012, 0.055, tc, 0.9);
      const e = at(-0.9, 0.282, 0.045, 0.6); stick(b, flower(WHITE, 0.062 * at.S), e, [sin(-0.9), 0.35, cos(-0.9)]); const e2 = at(-0.62, 0.285, 0.035, 0.7); stick(b, flower('#ff9db4', 0.045 * at.S), e2, [sin(-0.62), 0.3, cos(-0.62)]);
    },
    party(b, q, c, tc) {
      const at = perch(q, 0.17); crownOf(b.as('paint'), at, [[0.175, 0, 1], [0.15, 0.09, 0.2], [0.1, 0.23, 0], [0.012, 0.46, 0]], (a, v) => { const s = (v * 5 + a / TAU + 9) % 1; return s < 0.42 ? c : s < 0.5 ? GOLD : WHITE; }, { nu: 72, nv: 46 });
      crownOf(b.as('cloth'), at, [[0.165, 0.012, 1], [0.2, 0.004, 1], [0.205, 0.024, 0.9], [0.17, 0.04, 0.8]], tc, { nu: 90, nv: 7, mod: (a, v, o) => { o[1] += 0.012 * sin(a * 16) * sin(PI * v); o[0] += 0.008 * cos(a * 16) * sin(PI * v); } }); const p = at(0, 0, 0.47); pom(b, p[0], p[1], p[2], 0.06 * at.S, GOLD);
      const Z = at.Z * 0.6; b.as('plain'); for (const s of [-1, 1]) pts(b, t => { const a = lerp(0.42, 2.75, t), d = [s * sin(a), cos(a), Z * 0.9], l = hypot(...d), n = d.map(v => v / l), r = q.cast(q.head, [0, 0, 0], n) + q.fur.head * 0.3; return n.map(v => v * r); }, 18, 0.005, '#ffffff', false, 6); // ยางรัดคาง
    },
    sprout(b, q, c) {
      const at = perch(q, 0.05), p = at(0, 0, 0, 1), y = p[1], z = p[2]; b.as('leaf').skin(26, 8, (u, v) => { const a = u * TAU, r = lerp(0.085, 0, v), w = 1 + 0.12 * sin(a * 5); const e = at(a, r * w, 0, 1); return [e[0], e[1] + 0.028 * sqrt(max(0, v)), e[2], shade(c, 0.62 + 0.25 * v)]; }, { th: 0.01 });
      b.rope([[0, y, z], [0.012, y + 0.09, z + 0.006], [-0.004, y + 0.2, z]], t => 0.021 - 0.007 * t, shade(c, 0.84), 14, 12); for (const [s, l, k] of [[-1, 0.27, 0.95], [1, 0.23, 1.1]]) { const f = leaf(c, l * at.S ** 0.3, 0.46); f.turn(0, 0, -s * k); b.merge(f, -0.004, y + 0.195, z); }
      const e = [0.115, y + 0.285, z + 0.055]; b.as('gloss').ball('#e23b30', ...e, 0.03, 0.022, 0.034); b.ball('#241418', e[0], e[1] + 0.002, e[2] + 0.03, 0.016, 0.014, 0.014); for (const [x, w] of [[-0.012, 0.008], [0.014, 0.004], [0, -0.014]]) b.ball('#241418', e[0] + x, e[1] + 0.019, e[2] + w, 0.006, 0.004, 0.006); // เต่าทองเกาะใบ
    },
    flowers(b, q, c) {
      const ring = perch(q, 0.27), f = q.who === 'croc' ? (a, t, g = 0) => ring(a, 0.29 + (t - t0) * 0.4, 0.004 + g, 1, 0, 0.03) : shell(q), t0 = edge(q) - 0.2, P = a => f(a, t0 + 0.05 * sin(a * 3), -0.004), N = 13; b.as('leaf'); for (const k of [0, 1]) pts(b, u => { const a = u * TAU, p = f(a, t0 + 0.04 * sin(a * 9 + k * PI), 0.004 + 0.012 * cos(a * 9 + k * PI)); return p; }, 60, 0.014, k ? '#5d8f3a' : '#76a94a', true, 7);
      const nor = a => { const p = P(a); if (q.who === 'croc') return [sin(a) * 0.7, 1, cos(a) * 0.7]; const l = hypot(...p); return p.map(v => v / l); }; for (let i = 0; i < N * 2; i++) { const a = (i + 0.5) / (N * 2) * TAU, p = f(a, t0 + (i % 2 ? 0.07 : -0.07), 0.004); stick(b, leaf(i % 3 ? '#6fae45' : '#4f8f3a', 0.075), p, nor(a), i % 2 ? PI * 0.85 : 0.35); }
      for (let i = 0; i < N; i++) { const a = i / N * TAU, big = i % 3 === 0, p = f(a, t0, 0.012); stick(b, flower(big ? c : i % 3 === 1 ? WHITE : hex(c, '#fff6d8', 0.62), (big ? 0.088 : 0.062) * HATS[q.who][1] ** 0.5, i % 3 === 2 ? '#ff9a3a' : GOLD, big ? 6 : 5), p, nor(a), i * 0.7); }
    },
    cowboy(b, q, c, tc) {
      const at = perch(q, 0.26), S = at.S, side = EARS[q.who] || 0, tone = (a, v) => shade(c, 0.92 + 0.08 * sin(a * 5 + v * 9)); b.as('cloth');
      crownOf(b, at, [[0.255, 0, 1], [0.25, 0.07, 0.6], [0.232, 0.15, 0.1], [0.205, 0.225, 0], [0.14, 0.25, 0], [0, 0.235, 0]], tone, { nu: 72, nv: 34, mod: (a, v, o) => { const x = sin(a) * o[0], z = cos(a) * o[0]; o[1] -= 0.085 * gau(x, 0.055) * sm(0.55, 0.95, v); if (z > 0) o[0] *= 1 - 0.2 * sm(0.35, 0.75, v) * gau(abs(a) - 0.75, 0.42); } });
      b.skin(96, 20, (u, v) => { const a = u * TAU - PI, r = lerp(0.252, (0.47 - 0.03 * abs(sin(a))) * short(q, a) * (1 - side * abs(sin(a))), v), p = at(a, 0.252, 0.002, 1), e = at(a, r, 0), s = abs(sin(a)) ** 2.4; return [e[0], p[1] + (0.17 * s * v ** 1.8 - 0.035 * (1 - s) * v) * S, e[2], v > 0.94 ? shade(c, 0.72) : tone(a, v)]; }, { th: 0.016 }); ribbon(b, at, 0.25, 0.012, 0.045, tc, 0.9);
      stick(b, outline(STAR(0.052 * S), 0.016, GOLD), at(0, 0.272, 0.04, 0.8), [0, 0.12, 1]);
    },
    wizard(b, q, c, tc) {
      const at = perch(q, 0.26), S = at.S, side = EARS[q.who] || 0, bend = v => [0.17 * v ** 2.6, -0.1 * v ** 2], R = v => 0.255 * (1 - v) ** 0.86 + 0.012, Hh = v => 0.66 * v - 0.1 * v ** 3, wr = (a, v) => 0.012 * sin(v * 34 + sin(a) * 2) * sm(0.05, 0.3, v) * sm(1, 0.6, v), pt = (a, v, g = 0) => { const [dx, dz] = bend(v); return at(a, R(v) + wr(a, v) + g, Hh(v), sm(0.18, 0, v), dx, dz); };
      b.as('cloth').skin(60, 44, (u, v) => [...pt(u * TAU - PI, v), hex(c, '#1c1240', 0.28 * (0.5 - 0.5 * sin(v * 34)) + 0.1 * v)], { th: 0.012 }); b.skin(96, 18, (u, v) => { const a = u * TAU - PI, r = lerp(0.252, 0.47 * short(q, a) * (1 - side * abs(sin(a))), v), p = at(a, 0.252, 0.002, 1), e = at(a, r, 0); return [e[0], p[1] + (0.03 * sin(a * 3 + 0.5) * v - 0.03 * v + 0.05 * v * v) * S, e[2], v > 0.93 ? GOLD : c]; }, { th: 0.014 });
      ribbon(b, at, 0.25, 0.012, 0.05, tc, 0.9); for (const [a, v, r] of [[0.25, 0.27, 0.044], [-0.75, 0.38, 0.034], [1.25, 0.42, 0.038], [2.4, 0.3, 0.042], [-2.2, 0.35, 0.04], [0.35, 0.56, 0.026], [3.1, 0.55, 0.028]]) stick(b, outline(STAR(r * S), 0.01, '#ffe27a'), pt(a, v, 0.01), [sin(a), 0.42, cos(a)], a); stick(b, outline(a => [0.036 * S * cos(a), 0.036 * S * sin(a)], 0.012, GOLD), pt(0, 0.075, 0.03), [0, 0.2, 1]);
    },
    crown(b, q, c, tc) {
      const at = perch(q, 0.255), N = 7, S = at.S, spike = a => { const k = abs((((a / TAU * N) % 1) + 1) % 1 - 0.5) * 2; return k ** 1.5; }; b.as('gloss').skin(112, 12, (u, v) => { const a = u * TAU - PI, h = lerp(0.02, 0.12 + 0.15 * spike(a), v); return [...at(a, 0.255 + 0.034 * v, h, sm(0.14, 0, h)), shade(c, 0.9 + 0.1 * v)]; }, { th: 0.02 });
      crownOf(b.as('cloth'), at, [[0.248, 0, 1], [0.287, 0.005, 1], [0.293, 0.042, 0.9], [0.252, 0.06, 0.8]], (a, v) => sin(a * 9) > 0.93 && v > 0.3 && v < 0.75 ? '#2f2a35' : WHITE, { nu: 110, nv: 9 }); crownOf(b, at, [[0.238, 0.05, 0.7], [0.232, 0.12, 0.3], [0.17, 0.18, 0], [0, 0.195, 0]], tc, { nv: 10, nu: 36, mod: (a, v, o) => { o[1] += 0.01 * sin(a * 7) * sin(PI * v); } });
      b.as('gloss'); for (let i = 0; i < N; i++) { const a = i / N * TAU, t = at(a, 0.291, 0.284); b.ball(WHITE, ...t, 0.026 * S); const g = (i + 0.5) / N * TAU, e = at(g, 0.287, 0.1, 0.3), col = [tc, '#36a3e6', '#4fae4a'][i % 3], j = at(a, 0.284, 0.135, 0.25); b.ball(col, ...j, 0.026 * S, 0.034 * S, 0.026 * S); b.ball('#ffffff', ...e, 0.014 * S); }
    },
  };

  /* ---------- แว่น: เลนส์ตรงลูกตาจริง ขาแว่นแนบข้างหัว ---------- */
  // กรอบเลนส์ลอยเหนือผิวพอดี ถ้าแก้มนูนกว่ากรอบจะโค้งตามแก้ม
  function lens(q, s, f, g = q.who === 'croc' ? 0.052 : 0.034) {
    const e = CP.eyeSpot(q.who, s, 0.045), m = new T.Matrix4().makeRotationFromEuler(new T.Euler(...e.r)), v = new T.Vector3(); return (t, k = 1, up = 0) => { const [x, y] = f(t); v.set(x * k, y * k, up).applyMatrix4(m); const X = e.p[0] + v.x, Y = e.p[1] + v.y; return [X, Y, max(e.p[2] + v.z, q.head(X, Y, 0) < 0 ? CP.headZ(q.who, X, Y) + q.fur.head * 0.5 + g * k * k + up : -9)]; };
  }
  const oval = (w, h) => a => [w * cos(a), h * sin(a)], wide = q => max(0.12, min(0.15, CP.FACE_AT[q.who].eye[0] * 0.78));
  function rim(b, q, f, r, c) { for (const s of [-1, 1]) { const L = lens(q, s, f); pts(b, t => L(t * TAU), 40, r, c, true, 9); } }
  function pane(b, q, f, col, bulge = 0.012) { for (const s of [-1, 1]) { const L = lens(q, s, f); b.skin(40, 8, (u, v) => [...L(u * TAU, max(0.001, v), bulge * (1 - v * v)), typeof col === 'function' ? col(u * TAU, v) : col], { c: [0, 0, 0] }); } }
  function temple(b, q, w, r, c, hook = 1) { // สะพานจมูกกับขาแว่น
    const L = [-1, 1].map(s => lens(q, s, oval(w, w))), A = L[0](0), B = L[1](PI), y = (A[1] + B[1]) / 2 + 0.012, z = max(A[2], B[2], CP.headZ(q.who, 0, y) + q.fur.head * 0.5 + r) + (q.who === 'elephant' ? 0.12 : 0.006); pts(b, t => [lerp(A[0], B[0], t), lerp(A[1], B[1], t) + 0.024 * sin(PI * t), lerp(lerp(A[2], B[2], t), z, sin(PI * t))], 12, r, c);
    for (const s of [-1, 1]) { const h = L[s > 0 ? 1 : 0](s > 0 ? 0 : PI), y0 = h[1], P = [h]; for (const [z1, d] of [[min(h[2] - 0.05, 0.24), 0.0], [0.13, 0.004], [0.02, 0.012], [-0.08, 0.03], [-0.15, 0.085 * hook]]) { if (z1 >= P[P.length - 1][2]) continue; const Y = y0 - d - (q.who === 'croc' ? sm(0.24, -0.1, z1) * 0.1 : 0); P.push([s * max(headSide(q, Y, z1) + q.fur.head * 0.55 + r, z1 > 0.2 ? abs(h[0]) * 0.96 : 0), Y, z1]); } const cv = new T.CatmullRomCurve3(P.map(p => new T.Vector3(...p))); b.add(new T.TubeGeometry(cv, 30, r, 8), c); b.ball(c, ...P[P.length - 1], r * 1.05); b.ball(shade(c, 1.3), h[0], h[1], h[2], r * 1.35); }
  }
  const FACE = {
    round(b, q, c) { const w = wide(q); b.as('gloss'); rim(b, q, oval(w, w), 0.0125, c); temple(b, q, w, 0.0095, c); pane(b.clear(), q, oval(w * 0.97, w * 0.97), '#ffffff'); },
    shades(b, q, c) {
      const w = wide(q) * 1.04, f = a => { const x = cos(a), y = sin(a); return [w * Math.sign(x) * abs(x) ** 0.78, w * 0.78 * Math.sign(y) * abs(y) ** (y > 0 ? 0.6 : 0.9)]; }; b.as('gloss'); pane(b, q, f, (a, v) => { const y = sin(a) * v, x = cos(a) * v; return hex(c, '#8fb6ff', 0.55 * gau(y - 0.42 + x * 0.35, 0.13) * (v < 0.9 ? 1 : 0) + 0.16 * sm(0.2, -0.9, y)); }, 0.016); rim(b, q, f, 0.014, shade(c, 0.9)); temple(b, q, w, 0.014, shade(c, 0.9));
    },
    heart(b, q, c) { const w = wide(q), f = HEART(w * 1.02), g = a => { const p = f(PI / 2 - a); return p; }; b.as('gloss'); pane(b, q, g, (a, v) => hex(c, '#ffffff', 0.42 * gau(hypot(cos(a) * v + 0.4, sin(a) * v - 0.36), 0.2)), 0.02); rim(b, q, g, 0.013, hex(c, '#ffffff', 0.55)); temple(b, q, w * 0.9, 0.0105, hex(c, '#ffffff', 0.55)); },
    goggles(b, q, c) {
      const w = wide(q) * 1.02, f = oval(w, w * 0.84); b.as('paint'); rim(b, q, f, 0.026, c); b.as('cloth'); rim(b, q, a => f(a).map(v => v * 1.04), 0.017, shade(c, 0.55)); pane(b.clear(), q, f, hex(c, '#ffffff', 0.4), 0.02); temple(b.as('paint'), q, w * 0.98, 0.013, shade(c, 0.7), 0);
      const E = CP.eyeSpot(q.who, 1, 0.045).p, a0 = atan2(E[0] + w * 0.92, E[2] - 0.05), dy = q.who === 'croc' ? 0.17 : 0.02; b.as('cloth').skin(70, 6, (u, v) => { const a = lerp(a0, TAU - a0, u), k = sm(0, 0.3, u) * sm(1, 0.7, u), y = E[1] - dy * k + (v - 0.5) * 0.062, d = [sin(a), 0, cos(a)], r = q.cast(q.head, [0, y, 0], d) + q.fur.head * 0.6 + 0.008; return [d[0] * r, y, d[2] * r, abs(v - 0.5) < 0.17 ? hex(c, '#ffffff', 0.6) : shade(c, 0.55)]; }, { th: 0.014 }); // สายรัดรอบหัว
    },
    star(b, q, c) { const w = wide(q), f = STAR(w * (q.who === 'croc' ? 1.08 : 1.2)); b.as('gloss'); pane(b, q, a => f(a + PI / 2).slice(), (a, v) => hex(c, '#ffffff', 0.5 * gau(hypot(cos(a) * v + 0.3, sin(a) * v - 0.3), 0.22)), 0.022); rim(b, q, a => f(a + PI / 2), 0.012, shade(c, 0.8)); temple(b, q, w * (q.who === 'croc' ? 0.86 : 0.62), 0.0105, shade(c, 0.8)); },
  };

  /* ---------- ชุด ---------- */
  const pale = c => { const h = C1.set(c).getHSL({}); return h.l > 0.75; };
  const BODY = {
    apron: { lift: 0.012, body(b, q, c) {
      const t = pale(c) ? '#e23b30' : WHITE, trim = (a, e) => abs(a) > e - 0.07; wrap(b, q, { top: a => 0.79 - 0.12 * sm(0.2, 0.62, abs(a)), bot: 0.5, from: -0.62, to: 0.62, g: 0.028, col: (a, y, v) => trim(a, 0.62) || v < 0.08 ? t : c, nu: 36, nv: 18 }); // แผ่นอก
      wrap(b, q, { top: 0.53, bot: a => 0.2 + 0.07 * sm(0.9, 1.6, abs(a)), from: -1.62, to: 1.62, g: 0.03, hang: 0.35, flare: 0.03, col: (a, y, v) => trim(a, 1.62) || v > 0.9 ? t : c, nu: 84 }); wrap(b, q, { top: 0.545, bot: 0.497, g: 0.036, col: t, nv: 5, hem: 0.003, fold: 0 });
      for (const s of [-1, 1]) strap(b, q, [[s * 0.42, 0.55, 0.9], [s * 0.52, 1.0, 0.45], [s * 0.4, 1.15, 0]], 0.05, 0.026, t); sew(b, q, bow(t, 1.15), PI, 0.53, 0.058); wrap(b, q, { top: 0.42, bot: 0.29, from: -0.4, to: 0.4, g: 0.05, hang: 0.35, col: (a, y, v) => v < 0.18 ? t : hex(c, t, 0.12), nu: 22, nv: 10 }); sew(b, q, outline(HEART(0.036), 0.012, t), 0, 0.352, 0.062, 0, 0.35);
    } },
    tee: { lift: 0.018, sleeve: 0.17, body(b, q, c) { wrap(b, q, { top: 0.93, bot: 0.27, g: 0.026, hang: 0.25, nv: 44, col: (a, y, v) => v > 0.93 || (sin(y * 52 + 0.7) > 0 && y < 0.86) ? c : WHITE }); wrap(b, q, { top: 0.63, bot: 0.53, from: 0.5, to: 0.82, g: 0.036, col: (a, y, v) => v < 0.2 ? c : WHITE, nu: 14, nv: 8 }); }, arm(b, q, c) { sleeve(b, q, 0.17, (a, y) => sin((y + 0.8) * 52 + 0.7) > 0 ? c : WHITE, { cuff: [c, 0.028] }); } },
    hawaii: { lift: 0.022, sleeve: 0.18, body(b, q, c) {
      wrap(b, q, { top: 0.93, bot: 0.25, g: 0.03, hang: 0.45, flare: 0.026, col: (a, y) => hex(c, '#0c4a56', 0.16 * (0.5 + 0.5 * sin(a * 7 + y * 20))) }); wrap(b, q, { top: 0.84, bot: 0.26, from: -0.09, to: 0.09, g: 0.042, hang: 0.45, flare: 0.026, col: hex(c, '#ffffff', 0.18), nu: 8 }); for (const y of [0.56, 0.45, 0.34]) sew(b, q, button(WHITE), 0, y, 0.056, 0, 0.45);
      for (const s of [-1, 1]) wrap(b, q, { top: a => 0.88 - 0.05 * abs(a), bot: a => 0.68 + 0.42 * abs(abs(a) - 0.28), from: s > 0 ? 0.06 : -0.62, to: s > 0 ? 0.62 : -0.06, g: 0.052, col: hex(c, '#ffffff', 0.3), nu: 16, nv: 9 });
      for (const [a, y, k] of [[0.5, 0.42, 0], [-0.5, 0.57, 1], [-0.62, 0.34, 0], [0.92, 0.6, 1], [1.5, 0.42, 1], [-1.4, 0.46, 0], [2.15, 0.6, 0], [2.1, 0.36, 1], [-2.2, 0.62, 1], [-2.1, 0.4, 0], [2.85, 0.44, 0], [-2.85, 0.55, 1], [3.1, 0.7, 0]]) { for (const r of [0.6, 2.7]) sew(b, q, leaf('#ffd76a', 0.075, 0.36), a, y, 0.036, r + a, 0.45); sew(b, q, flower(k ? '#fff1cf' : '#ff7f66', 0.062, k ? '#ff9a3a' : GOLD), a, y, 0.036, a * 2, 0.45); }
    }, arm(b, q, c) { sleeve(b, q, 0.18, c, { cuff: [hex(c, '#ffffff', 0.3), 0.03], puff: 0.022 }); } },
    overalls: { lift: 0.012, cuff: 0.1, body(b, q, c) {
      const d = shade(c, 0.74), st = '#ffcf7a'; wrap(b, q, { top: a => 0.5 + 0.03 * cos(a), bot: 0.172, g: 0.03, hang: 0.08, col: (a, y, v) => v < 0.07 ? d : abs(abs(a) - PI / 2) < 0.035 ? d : c }); wrap(b, q, { top: 0.77, bot: 0.49, from: -0.58, to: 0.58, g: 0.03, col: (a, y, v) => v < 0.07 || abs(a) > 0.52 ? d : c, nu: 34, nv: 18 }); wrap(b, q, { top: 0.68, bot: 0.555, from: -0.3, to: 0.3, g: 0.044, col: (a, y, v) => v < 0.16 ? d : (v > 0.24 && v < 0.32) || abs(abs(a) - 0.25) < 0.02 ? st : shade(c, 1.12), nu: 30, nv: 14 });
      for (const s of [-1, 1]) { strap(b, q, [[s * 0.42, 0.5, 0.92], [s * 0.58, 0.95, 0.4], [s * 0.5, 0.95, -0.35], [s * 0.2, 0.2, -1], [-s * 0.16, -0.14, -1]], 0.06, 0.032, d, { nv: 44 }); const g = New().as('gloss'); g.ball(GOLD, 0, 0, 0.008, 0.03, 0.03, 0.014); g.ball(shade(GOLD, 0.7), 0, 0, 0.02, 0.012, 0.012, 0.005); sew(b, q, g, s * 0.46, 0.745, 0.05); wrap(b, q, { top: a => 0.44 - 0.1 * abs(abs(a) - 0.85), bot: a => 0.415 - 0.1 * abs(abs(a) - 0.85), from: s > 0 ? 0.62 : -1.2, to: s > 0 ? 1.2 : -0.62, g: 0.036, hang: 0.08, col: st, nu: 14, nv: 3, hem: 0, fold: 0 }); }
    }, leg(b, q, c) { trouser(b, q, 0.1, c, hex(c, '#ffffff', 0.45)); } },
    pakama: { lift: 0, body(b, q, c) {
      const plaid = (a, y) => { const i = (a * 2.86479 + 40) % 1, j = (y * 7.4 + 9) % 1, p = i < 0.45, r = j < 0.45; return i > 0.68 && i < 0.75 || j > 0.68 && j < 0.75 ? hex(c, '#3a1420', 0.55) : p && r ? shade(c, 0.7) : p || r ? hex(c, '#fff0dc', 0.32) : '#fff0dc'; }; wrap(b, q, { top: a => 0.53 + 0.02 * cos(a), bot: a => 0.19 + 0.02 * sin(a * 2), g: 0.03, hang: 0.4, flare: 0.022, col: plaid, nu: 150, nv: 44 });
      wrap(b, q, { top: 0.545, bot: 0.485, g: 0.046, col: (a, y) => plaid(a * 1.3 + 0.2, y + 0.04), nu: 120, nv: 7, fold: 0.008 }); wrap(b, q, { top: 0.52, bot: a => 0.2 + 0.1 * sat(-a * 1.4), from: -0.28, to: 0.42, g: 0.056, hang: 0.45, flare: 0.028, col: (a, y) => plaid(a + 0.12, y), nu: 40, nv: 30 });
      const k = New().as('cloth'); k.ball(hex(c, '#fff0dc', 0.15), 0, 0, 0.02, 0.05, 0.042, 0.036); for (const [s, l] of [[-1, 0.15], [1, 0.19]]) k.skin(8, 14, (u, v) => { const w = (u - 0.5) * (0.04 + 0.05 * v); return [s * (0.02 + 0.045 * v) + w, -l * v, 0.03 + 0.012 * sin(v * 6 + s), v > 0.9 ? WHITE : plaid((s * 0.03 + w) * 3 + 2, -l * v + 1)]; }, { th: 0.012 }); sew(b, q, k, 0.12, 0.505, 0.058);
    } },
    jacket: { lift: 0.02, sleeve: 0.27, body(b, q, c) {
      const t = pale(c) ? '#e23b30' : WHITE; wrap(b, q, { top: 0.93, bot: 0.24, g: 0.028, hang: 0.35, flare: 0.012, col: (a, y, v) => v > 0.95 ? t : c }); wrap(b, q, { top: 0.88, bot: 0.245, from: -0.42, to: 0.34, g: 0.042, hang: 0.35, flare: 0.012, col: (a, y) => a > 0.3 || a < -0.38 ? t : hex(c, '#fff', 0.3), nu: 30 }); for (const a of [-0.24, 0.17]) for (const y of [0.64, 0.53, 0.42, 0.31]) sew(b, q, button(t, 0.023), a, y, 0.056, 0, 0.35);
      wrap(b, q, { top: 0.655, bot: 0.56, from: 0.5, to: 0.84, g: 0.04, col: (a, y, v) => v < 0.18 ? t : c, nu: 14, nv: 8 }); for (const [a, k] of [[0.62, '#ffcf3d'], [0.7, '#4fae4a']]) { const p = onBody(q, a, 0.66, 0.05); b.as('paint').cyl(k, p[0], p[1] + 0.02, p[2], 0.0095, 0.0095, 0.085, [0.1, 0, 0], 10); } for (const s of [-1, 1]) wrap(b, q, { top: 0.31, bot: 0.24, from: s * 2.42 - 0.012, to: s * 2.42 + 0.012, g: 0.046, hang: 0.35, flare: 0.012, col: shade(c, 0.6), nu: 3, nv: 6, hem: 0 });
    }, arm(b, q, c) { const t = pale(c) ? '#e23b30' : WHITE; sleeve(b, q, 0.27, c, { cuff: [t, 0.05], puff: 0.014 }); } },
    tutu: { lift: 0.012, body(b, q, c) {
      const L = hex(c, '#ffffff', 0.55); wrap(b, q, { top: a => 0.79 + 0.035 * cos(a * 2) - 0.03 * gau(a, 0.2), bot: 0.42, g: 0.026, col: (a, y, v) => v < 0.08 ? L : hex(c, L, 0.35 * (0.5 + 0.5 * cos(a * 14))), nu: 96 }); for (const s of [-1, 1]) strap(b, q, [[s * 0.46, 0.6, 0.86], [s * 0.56, 1.0, 0.3], [s * 0.5, 0.95, -0.4], [s * 0.4, 0.5, -0.9]], 0.042, 0.024, L);
      for (let k = 0; k < 4; k++) b.as('cloth').skin(168, 9, (u, v) => { const a = u * TAU - PI, y0 = 0.475 - k * 0.024, w = sin(a * (12 + k) + k * 1.3) * v, r = girth(q, a, y0) + 0.022 + v * (0.185 - k * 0.014) * (1 - 0.55 * abs(sin(a)) ** 8), y = y0 - v * (0.035 + k * 0.034) - 0.03 * v * v + w * 0.021; return [sin(a) * r, y, cos(a) * r, hex(k % 2 ? L : c, '#ffffff', 0.15 + 0.5 * v * v + 0.12 * w)]; }, { th: 0.007 });
      wrap(b, q, { top: 0.515, bot: 0.455, g: 0.042, col: hex(c, '#a02458', 0.22), nv: 6, fold: 0 }); sew(b, q, bow(hex(c, '#a02458', 0.22), 1.05, 0.8), PI, 0.49, 0.055); sew(b, q, flower(WHITE, 0.052), 0.32, 0.49, 0.056); sew(b, q, flower(L, 0.04), 0.5, 0.48, 0.054);
    } },
    tux: { lift: 0.02, sleeve: 0.27, body(b, q, c) {
      const open = y => 0.1 + 0.42 * sm(0.36, 0.86, y), S = hex(c, '#ffffff', 0.14); wrap(b, q, { top: 0.92, bot: 0.24, from: -0.75, to: 0.75, g: 0.024, hang: 0.2, col: (a, y) => abs(a) < 0.05 || abs(sin(a * 14)) > 0.96 ? '#ece5da' : WHITE, nu: 50 });
      b.as('cloth').skin(84, 28, (u, v) => { const y = lerp(0.925, 0.215, v), e = open(y), a = lerp(e, TAU - e, u), tail = 0.1 * sm(0.75, 1, v) * gau(abs(a - PI), 0.75), hem = 0.006 * (gau((v - 1) / 0.03, 1) + gau(u / 0.012, 1) + gau((1 - u) / 0.012, 1)), y2 = y + 0.05 * sm(0.8, 1, v) * sm(1.1, 0.3, min(a, TAU - a)) - tail * 0.5; return [...onBody(q, a, max(0.15, y2), 0.04 + hem + tail * 0.35, 0.4), abs(a - PI) < 0.02 && v > 0.6 ? shade(c, 0.6) : c]; }, { th: 0.015 });
      for (const s of [-1, 1]) b.as('paint').skin(8, 22, (u, v) => { const y = lerp(0.9, 0.4, v), e = open(y), w = (0.07 + 0.2 * sm(0, 0.5, v) * sm(1, 0.55, v)) * (v > 0.42 && v < 0.5 ? 0.82 : 1); return [...onBody(q, s * (e - 0.015 + u * w), y, 0.058, 0.4), S]; }, { th: 0.012 }); for (const y of [0.62, 0.53]) sew(b, q, button('#2b2630', 0.017), 0, y, 0.036, 0, 0.2); sew(b, q, button(GOLD, 0.02), 0.13, 0.385, 0.06, 0, 0.4); sew(b, q, flower('#e23b30', 0.046, '#b01f28', 6), -0.62, 0.68, 0.072); sew(b, q, leaf('#4f9a3c', 0.055), -0.6, 0.67, 0.066, PI * 0.8);
      wrap(b, q, { top: a => 0.69 + 0.03 * abs(sin((a - 0.62) * 17)), bot: 0.62, from: 0.5, to: 0.78, g: 0.054, hang: 0.4, col: '#ffffff', nu: 16, nv: 5 });
    }, arm(b, q, c) { sleeve(b, q, 0.27, c, { cuff: [WHITE, 0.03], puff: 0.012 }); } },
  };

  /* ---------- ของติดหลัง  over = หนาของชุดที่อยู่ข้างใต้ ---------- */
  function harness(b, q, c, over, w = 0.062) { for (const s of [-1, 1]) strap(b, q, [[s * 0.36, 0.3, -1], [s * 0.52, 0.9, -0.5], [s * 0.6, 1.0, 0.3], [s * 0.64, 0.42, 0.9], [s * 0.86, -0.05, 0.66], [s * 1, -0.35, 0.05], [s * 0.7, -0.35, -0.8]], w, 0.026 + over, c, { nv: 54 }); }
  // แผ่นที่ฐานแนบแผ่นหลัง: (u, v) เป็นระนาบ มุมกับความสูง d = นูนออกจากหลังเท่าไร
  const BACK = {
    pack(b, q, c, tc, over) {
      const d = shade(c, 0.72), U = q.bird ? 0.05 : 0, box = (y0, h, w, dep, g0, col, n = 4, g = g0 + (q.bird ? 0.008 : 0)) => b.as('cloth').skin(48, 30, (u, v) => { const t = v * PI, a = u * TAU, px = sin(t) * cos(a), py = sin(t) * sin(a), pz = cos(t), e = 2 / n, X = Math.sign(px) * abs(px) ** e, Y = Math.sign(py) * abs(py) ** e, Zz = Math.sign(pz) * abs(pz) ** e, x = X * w, y = y0 + Y * h, A = PI - Math.asin(max(-0.95, min(0.95, x / 0.42))), r = girth(q, A, max(0.16, y)), back = -cos(A) * r + g; return [x, y, -(back + (Zz * 0.5 + 0.5) * dep), typeof col === 'function' ? col(X, Y, Zz) : col]; }, { c: [0, y0, -0.45 - over] });
      harness(b, q, d, over); box(0.63 + U, 0.21, 0.235, 0.21, 0.02 + over, (x, y, z) => abs(z - 0.1) < 0.09 ? d : c); box(0.545 + U, 0.1, 0.16, 0.075, 0.215 + over, (x, y, z) => y > 0.72 ? d : hex(c, '#ffffff', 0.14)); box(0.775 + U, 0.085, 0.242, 0.235, 0.012 + over, d, 3); // ตัวเป้ กระเป๋าหน้า ฝาปิด
      const r = girth(q, PI, 0.7 + U); b.as('cloth').box(hex(c, '#ffffff', 0.6), 0, 0.7 + U, -(r + 0.25 + over), 0.045, 0.13, 0.022, 0.01); b.as('gloss').box(GOLD, 0, 0.655 + U, -(r + 0.262 + over), 0.062, 0.04, 0.02, 0.008); b.as('cloth').rope([[-0.06, 0.85 + U, -(r + 0.07 + over)], [0, 0.905 + U, -(r + 0.07 + over)], [0.06, 0.85 + U, -(r + 0.07 + over)]], () => 0.014, d, 14, 8); const m = -(girth(q, PI, 0.53 + U) + 0.3 + over); stick(b, outline(HEART(0.05), 0.016, WHITE), [0, 0.52 + U, m], [0, 0, -1]);
      b.as('leaf').rope([[0.27, 0.42 + U, -(r + 0.12 + over)], [0.275, 0.7 + U, -(r + 0.12 + over)]], () => 0.042, (v) => abs(v - 0.5) > 0.42 ? shade('#8fcf5a', 0.8) : '#8fcf5a', 10, 14); // กระบอกน้ำ
    },
    cape(b, q, c, tc, over) {
      const T0 = q.tail && q.tail(true), HEM = q.who === 'croc' ? 0.4 : 0.14, tail = T0 && q.who !== 'croc' ? new T.CatmullRomCurve3(T0.pts.map(p => new T.Vector3(...p))).getPoints(14) : []; // หางดันผ้าออกเป็นเนินนุ่ม  จระเข้หางใหญ่ ชายผ้าจึงจบเหนือโคนหาง
      const f = (u, v, g) => { const w = lerp(1.32, 1.02, sm(0, 0.35, v)), a = PI + (u * 2 - 1) * w, y = lerp(0.9, HEM, v), base = girth(q, a, max(0.2, y), 1) + 0.03 + over + 0.1 * v ** 1.3; let r = base; for (const p of tail) { const R = hypot(p.x, p.z) + T0.r + 0.06, d = atan2(sin(a - atan2(p.x, p.z)), cos(a - atan2(p.x, p.z))); r = max(r, base + max(0, R - base) * gau(max(0, abs(d) - 0.2), 0.42) * gau(max(0, y - p.y - T0.r), 0.16)); } r += 0.02 * v * sin((a - PI) * 13) + g; return [sin(a) * r, y - 0.02 * v * cos((a - PI) * 13), cos(a) * r]; };
      b.as('cloth').skin(84, 40, (u, v) => [...f(u, v, 0.008), v > 0.93 ? GOLD : u < 0.025 || u > 0.975 ? shade(c, 0.8) : hex(c, '#3a0a1c', 0.22 * (0.5 - 0.5 * sin((u * 2 - 1) * 13)) * v)], { th: 0.008 }); b.skin(84, 40, (u, v) => [...f(u, v, -0.006), v > 0.95 ? GOLD : hex(c, '#2a1030', 0.45)], { th: 0.006 });
      wrap(b, q, { top: 0.915, bot: 0.835, from: PI - 1.4, to: PI + 1.4, g: 0.05 + over, col: hex(c, '#ffffff', 0.12), nu: 50, nv: 7 }); for (const s of [-1, 1]) { strap(b, q, [[s * 0.75, 0.75, -0.5], [s * 0.72, 0.9, 0.12], [s * 0.5, 0.72, 0.62]], 0.055, 0.026 + over, shade(c, 0.85), { nv: 18 }); const d = [s * 0.5, 0.72, 0.62], l = hypot(...d), n = d.map(v => v / l), r = q.cast(q.torso, CORE, n) + 0.05 + over; stick(b, outline(STAR(0.05), 0.016, GOLD), n.map((v, i) => CORE[i] + v * r), [s * 0.5, 0.3, 0.9]); }
    },
    shell(b, q, c, tc, over) {
      const Y = q.bird ? 0.725 : 0.685, W = 0.31, H = 0.245, up = 0.022 + (q.bird ? 0.036 : 0), sk = (x, y) => { const X = x * W, A = PI - Math.asin(max(-0.95, min(0.95, X / 0.42))), yy = Y + y * H; return [X, yy, -cos(A) * girth(q, A, max(0.18, yy)) + up + over]; }, CELL = [[0, 0.02], [0, 0.62], [0, -0.58], [0.52, 0.32], [-0.52, 0.32], [0.52, -0.28], [-0.52, -0.28]]; harness(b, q, '#8a5a30', over, 0.05);
      b.as('juicy').skin(84, 36, (u, v) => { const a = u * TAU, r = sin(v * PI / 2), x = cos(a) * r, y = sin(a) * r, D = CELL.map(p => hypot(x - p[0], (y - p[1]) * 0.95)).sort((m, n) => m - n), seam = sm(0.075, 0.015, D[1] - D[0]) * sm(0.99, 0.9, r), p = sk(x, y); return [p[0], p[1], -(p[2] + 0.225 * cos(v * PI / 2) ** 0.75 - seam * 0.014 + 0.012 * sm(0.3, 0, D[0])), hex(hex(c, '#f4ffc0', 0.28 * sm(0.28, 0.02, D[0])), '#20361c', seam * 0.62)]; }, { c: [0, Y, -0.35 - over] });
      b.as('cloth'); pts(b, t => { const a = t * TAU, p = sk(cos(a) * 1.02, sin(a) * 1.02); return [p[0], p[1], -(p[2] + 0.034)]; }, 44, 0.036, '#f4e3ac', true, 10);
    },
    angel(b, q, c, tc, over) {
      const z0 = -(girth(q, PI - 0.35, 0.68) * cos(0.35) + 0.012 + over); b.as('cloth'); for (const s of [-1, 1]) { const F = (x, y, z, ang, l, w, col) => b.skin(8, 12, (u, v) => { const k = (u * 2 - 1) * w * sin(PI * min(1, 0.12 + v * 0.8)) ** 0.7 * (v > 0.86 ? sqrt(max(0, 1 - ((v - 0.86) / 0.14) ** 2)) : 1), L = v * l, ca = cos(ang), sa = sin(ang); return [s * (x + ca * L - sa * k), y + sa * L + ca * k, z - 0.05 * sin(v * 1.6) + abs(k) * 0.18 - 0.09 * (x + ca * L), abs(u - 0.5) < 0.07 ? shade(col, 0.86) : col]; }, { th: 0.012 });
        for (let i = 0; i < 8; i++) { const k = i / 7; F(0.13 + 0.05 * k, 0.72 - 0.045 * k, z0 - 0.004 * i, 0.98 - k * 1.95, 0.5 - 0.23 * k, 0.058, i % 2 ? shade(c, 0.95) : c); } for (let i = 0; i < 6; i++) { const k = i / 5; F(0.12 + 0.04 * k, 0.73 - 0.05 * k, z0 - 0.045 - 0.003 * i, 0.9 - k * 1.7, 0.32 - 0.13 * k, 0.052, hex(c, '#ffe9c4', 0.35)); } for (let i = 0; i < 4; i++) F(0.1, 0.735 - 0.03 * i, z0 - 0.072, 0.8 - i * 0.45, 0.17, 0.05, c); b.ball(c, s * 0.12, 0.715, z0 - 0.055, 0.07, 0.085, 0.05); }
    },
    fly(b, q, c, tc, over) {
      const z0 = -(max(...[0.42, 0.5, 0.58, 0.66, 0.74].map(y => girth(q, PI, y))) + 0.03 + over), ink = '#3a2230', W = (s, ox, oy, ang, L, wd, sp) => b.as('paint').skin(30, 24, (u, v) => { const x = v, e = u * 2 - 1, hw = wd * (sin(PI * min(1, x * 0.72 + 0.03)) ** 0.85) * (x > 0.9 ? sqrt(max(0, 1 - ((x - 0.9) / 0.1) ** 2)) : 1) * (1 + 0.05 * sin(x * 17)), y = e * hw, l = x * L, ca = cos(ang), sa = sin(ang), rim = max(sm(0.76, 0.86, abs(e)), sm(0.84, 0.9, x)), vein = max(...[-0.45, 0, 0.45].map(k => gau(e - k * sm(0, 0.4, x), 0.045))) * sm(0.08, 0.2, x); let col = hex(hex(c, '#ffe88a', sm(0.75, 0.15, x) * 0.7), ink, vein * 0.55); if (hypot((x - sp) * L, y - wd * 0.15) < wd * 0.27) col = hypot((x - sp) * L, y - wd * 0.15) < wd * 0.13 ? '#5ab6e8' : '#fff2c4'; col = hex(col, ink, rim); if (rim > 0.9 && (sin(e * 14) > 0.75 || x < 0.84 && sin(x * 40) > 0.8)) col = '#fff6e0'; return [s * (ox + ca * l - sa * y), oy + sa * l + ca * y, z0 - 0.02 - 0.1 * sin(x * 1.4) * 0.6, col]; }, { th: 0.014 });
      for (const s of [-1, 1]) { W(s, 0.04, 0.66, 0.62, 0.62, 0.2, 0.62); W(s, 0.04, 0.6, -0.5, 0.45, 0.17, 0.6); } b.as('cloth').blob(18, 18, 0.05, 0.2, 0.05, (x, y) => [1, sin(y * 14) > 0 ? ink : hex(c, ink, 0.35)], { p: [0, 0.6, z0 - 0.03] });
    },
  };

  // เครื่องมือตัดเย็บ ให้ js/boutique.js ใช้เพิ่มชิ้นใหม่
  CP.CUT = { HAT, FACE, BODY, BACK, HATS, EARS, New, pts, girth, onBody, headTop, stick, sew, wrap, sleeve, trouser, strap, button, bow, flower, leaf, outline, STAR, HEART, perch, crownOf, cap, cover, edge, short, ribbon, pom, lens, oval, wide, rim, pane, temple, pale, harness, sat, sm, gau, lerp, hex, shade };

  /* ---------- ประกอบ ---------- */
  const FIT = CP.WEAR_FIT = { lens, perch, shell, girth }, MEMO = new Map(); // ใช้ในเทสต์ความพอดี
  CP.dress = (who, code, tc) => {
    const v = CP.wearParse(code), key = who + v.join() + tc, old = MEMO.get(key); if (old) { MEMO.delete(key); MEMO.set(key, old); return old; }
    const q = CP.shape(who), it = CP.WEAR.map((c, i) => c.items[v[i]]), col = it.map((x, i) => v[4 + i] ? CP.TINTS[v[4 + i]][0] : x.c), B = BODY[it[2].id], out = { own: v[0] === 0, sway: it[3].id, lift: B ? B.lift : 0, sleeve: B && B.sleeve || 0, cuff: B && B.cuff || 0 }, mk = (f, ...a) => { const b = New(); f(b, q, ...a); return b; };
    if (HAT[it[0].id]) out.hat = mk(HAT[it[0].id], col[0], tc); if (FACE[it[1].id]) out.face = mk(FACE[it[1].id], col[1], tc);
    if (B) { out.body = mk(B.body, col[2], tc); out.bare = !!B.bare; if (B.arm) out.arm = mk(B.arm, col[2], tc); if (B.leg) out.leg = mk(B.leg, col[2], tc); }
    if (BACK[it[3].id]) { out.back = mk(BACK[it[3].id], col[3], tc, B ? 0.024 : 0); out.lift += 0.016; } MEMO.set(key, out); if (MEMO.size > 40) MEMO.delete(MEMO.keys().next().value); return out;
  };
  // ภาพไอคอนในตู้เสื้อผ้า คีย์ wear:ช่อง:ลำดับ:สี (หมวกประจำตัวใช้ wear:0:0:ตัวละคร)
  CP.wearB = key => { const [, c, i, t = 0] = key.split(':').map(Number), a = [1, 0, 0, 0, 0, 0, 0, 0]; if (!c && !i) return CP.ownHat(t, '#e23b30'); a[c] = i; a[4 + c] = t; const o = CP.dress('cat', CP.wearCode(a), '#e23b30'), b = New(); if (o.arm) for (const s of [-1, 1]) { const g = New().merge(o.arm); if (s < 0) { for (let k = 0; k < g.p.length; k += 3) { g.p[k] *= -1; g.n[k] *= -1; } for (let k = 0; k < g.i.length; k += 3) { const m = g.i[k + 1]; g.i[k + 1] = g.i[k + 2]; g.i[k + 2] = m; } } g.turn(0, 0, s * 0.45); b.merge(g, s * 0.33, 0.8, 0); } if (o.leg) for (const s of [-1, 1]) b.merge(o.leg, s * 0.215, 0.245, 0); return b.merge(o.hat || o.face || o.body || o.back); };
}
