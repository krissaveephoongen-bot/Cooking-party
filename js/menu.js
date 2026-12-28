// ภาพเมนู 2D: วาดเป็น SVG ด้วยโค้ด ครบทุกชุดของวัตถุดิบพื้นฐาน 6 อย่าง (56 เมนู) + เมนูยอดฮิต เกมใช้เฉพาะเมนูที่อยู่ใน CP.RECIPES
globalThis.CP = globalThis.CP || {};
{
const INK = '#2b1a1f';
let pre = '', uid = 0;
const f = n => +n.toFixed(1);

/* ---------- เครื่องมือวาด ---------- */
const at = (x, y, s, r, body) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r || 0)}) scale(${f(s * 100) / 100})">${body}</g>`;
const smooth = pts => { // เส้นโค้งปิดผ่านทุกจุด
  const n = pts.length; let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], e = pts[(i + 2) % n]; d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`; }
  return d + 'Z';
};
const ring = (n, fn) => smooth(Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, [x, y] = fn(a, i); return [x, y]; }));
const oval = (rx, ry, x = 0, y = 0) => `M${f(x - rx)} ${y}a${f(rx)} ${f(ry)} 0 1 0 ${f(rx * 2)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-rx * 2)} 0Z`;
const rr = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${-(w - 2 * r)}q${-r} 0 ${-r} ${-r}v${-(h - 2 * r)}q0 ${-r} ${r} ${-r}Z`;
// รูปทรงลงเงาแบบการ์ตูน: สีเข้มเป็นฐาน แล้ววางสีสว่างเยื้องซ้ายบน
function cel(d, lit, dark, { dx = -7, dy = -9, w = 7, extra = '' } = {}) {
  const id = `${pre}${uid++}`;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" fill="${lit}" transform="translate(${dx} ${dy})"/>${extra}</g><path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
}
const line = (d, c, w, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const fill = (d, c, o = 1) => `<path d="${d}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`;

/* ---------- วัตถุดิบ (จุดกลาง 0,0 กว้างราว 100) ---------- */
const P = {
  leaf: () => cel(ring(22, (a, i) => { const k = i % 2 ? 0.9 : 1.08; return [Math.cos(a) * 58 * k, Math.sin(a) * 44 * k]; }), '#8fd63f', '#5fae2f', { extra: line('M-44 6Q0 -4 46 2M-18 2L-30 -20M4 -1L-6 -26M26 0L18 -22M-10 2L-20 24M14 0L6 24', '#d8f29a', 5) }),
  bed: (rx = 150, ry = 58) => cel(ring(30, (a, i) => { const k = i % 2 ? 0.92 : 1.07; return [Math.cos(a) * rx * k, Math.sin(a) * ry * k]; }), '#7cc93a', '#4f9c2a', { extra: [[-0.55, -0.1], [0.05, -0.3], [0.55, 0], [-0.1, 0.35], [-0.75, 0.3], [0.7, 0.45]].map(([x, y]) => line(`M${f(x * rx - 26)} ${f(y * ry + 6)}q26 -20 54 -2M${f(x * rx)} ${f(y * ry - 4)}l-4 14`, '#c4ec7c', 5)).join('') }),
  slice: () => cel(oval(50, 46), '#f0402f', '#c22a20', { extra: fill(oval(38, 34, -2, -2), '#ff8468') + [0, 1, 2, 3, 4].map(i => { const a = i * 1.257 - 1.57, x = Math.cos(a) * 21 - 2, y = Math.sin(a) * 19 - 2; return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="12" ry="8.5" transform="rotate(${f(a * 57.3)} ${f(x)} ${f(y)})" fill="#e0372a"/><circle cx="${f(x - 2)}" cy="${f(y - 2)}" r="2.8" fill="#ffe08a"/><circle cx="${f(x + 4)}" cy="${f(y + 3)}" r="2.8" fill="#ffe08a"/>`; }).join('') }),
  wedge: () => cel('M-50 -16Q0 -34 50 -16Q38 36 0 38Q-38 36 -50 -16Z', '#f0402f', '#c22a20', { extra: fill('M-38 -14Q0 -26 38 -14Q26 14 0 16Q-26 14 -38 -14Z', '#ff8468') + '<circle cx="-14" cy="-6" r="4" fill="#ffe08a"/><circle cx="2" cy="0" r="4" fill="#ffe08a"/><circle cx="17" cy="-7" r="4" fill="#ffe08a"/>' }),
  tomato: () => cel(ring(12, a => [Math.cos(a) * 52, Math.sin(a) * 45 + Math.cos(a * 2) * 2]), '#f0402f', '#c22a20', { extra: fill(oval(11, 7, -24, -19), '#ffb3a0') }) + `<path d="M0 -36l-24 -5l15 13l-11 15l20 -10l20 10l-11 -15l15 -13l-20 4l3 -15l-9 1Z" fill="#4fa032" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`,
  steak: () => cel(ring(14, a => [Math.cos(a) * 58 * (1 + 0.05 * Math.cos(3 * a)), Math.sin(a) * 42]), '#9a5329', '#6b3315', { extra: line('M-40 -30L-14 38M-12 -42L16 42M18 -42L44 28', '#43200f', 9) + fill(oval(11, 5, -30, -19), '#d08a56', 0.9) }),
  beef: () => cel('M-46 -8Q-44 -30 0 -30Q46 -30 48 -4Q48 26 4 28Q-46 28 -46 -8Z', '#8d4a24', '#5e2c12', { extra: fill('M-34 -6Q-32 -20 0 -20Q35 -20 36 -3Q35 16 3 18Q-34 17 -34 -6Z', '#e2726a') + line('M-20 -4Q-8 -12 2 -4M8 4Q18 -4 26 2', '#ffc2b4', 4.5) }),
  cube: () => cel(rr(-34, -30, 68, 60, 14), '#9a5329', '#6b3315', { extra: line('M-22 -34L-6 34M4 -34L20 34', '#43200f', 8) }),
  shrimp: () => {
    const B = Array.from({ length: 8 }, (_, i) => { const a = -2.5 + i * 0.56; return [Math.cos(a) * 32, Math.sin(a) * 30, 23 - i * 1.75, a]; }), [tx, ty] = B[7];
    const tail = [[-30, -20], [-36, 4]].map(([x, y], i) => `<path d="M${f(tx + 2)} ${f(ty)}Q${f(tx + x * 0.4 - 6)} ${f(ty + y - 8)} ${f(tx + x)} ${f(ty + y)}Q${f(tx + x * 0.6)} ${f(ty + y + 14)} ${f(tx + 2)} ${f(ty + 5)}Z" fill="${i ? '#e8452b' : '#ff6a3f'}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`).join('');
    return tail + B.map(([x, y, r]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 6)}" fill="${INK}"/>`).join('') + B.map(([x, y, r]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#ff8a4c"/>`).join('')
      + B.map(([x, y, r]) => `<circle cx="${f(x * 0.86)}" cy="${f(y * 0.86)}" r="${f(r * 0.62)}" fill="#ffc79c"/>`).join('')
      + B.slice(1).map(([, , r, a]) => line(`M${f(Math.cos(a - 0.28) * (32 - r * 0.45))} ${f(Math.sin(a - 0.28) * (30 - r * 0.45))}L${f(Math.cos(a - 0.28) * (32 + r * 0.8))} ${f(Math.sin(a - 0.28) * (30 + r * 0.8))}`, '#e2532c', 5)).join('');
  },
  rice: (rx = 110, ry = 86) => { // เนินข้าว ฐานอยู่ที่ y=0
    const top = Array.from({ length: 15 }, (_, i) => { const a = Math.PI + i / 14 * Math.PI, k = i % 2 ? 1.03 : 0.97; return [Math.cos(a) * rx * k, Math.sin(a) * ry * k]; });
    const g = []; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * 0.82, x = Math.cos(a) * r * rx, y = -ry * 0.42 + Math.sin(a) * r * ry * 0.5; g.push(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="8" ry="4" transform="rotate(${(i * 67) % 180} ${f(x)} ${f(y)})" fill="${i % 3 ? '#e6dcc4' : '#ffffff'}"/>`); }
    return cel(smooth([...top, [rx * 0.6, ry * 0.2], [0, ry * 0.27], [-rx * 0.6, ry * 0.2]]), '#fffdf4', '#ddd0b4', { extra: g.join('') });
  },
  onigiri: () => cel('M0 -56Q14 -56 24 -40L56 22Q66 46 40 48H-40Q-66 46 -56 22L-24 -40Q-14 -56 0 -56Z', '#fffdf4', '#ddd0b4', { extra: [[-20, 0], [14, -18], [28, 14], [-34, 26], [0, 12], [-6, -34]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="3.6" transform="rotate(${i * 50} ${x} ${y})" fill="#e6dcc4"/>`).join('') }),
  bunTop: (w = 130) => cel(`M${-w} 0Q${-w} ${f(-w * 0.86)} 0 ${f(-w * 0.86)}Q${w} ${f(-w * 0.86)} ${w} 0Q${w} 16 ${w - 18} 16H${18 - w}Q${-w} 16 ${-w} 0Z`, '#eda24a', '#c97628', { extra: fill(oval(w * 0.3, w * 0.1, -w * 0.42, -w * 0.56), '#ffd08a') + [[-0.1, -0.68], [0.28, -0.6], [-0.45, -0.3], [0.05, -0.42], [0.5, -0.32], [-0.68, -0.12], [0.24, -0.16], [-0.18, -0.12]].map(([x, y], i) => `<ellipse cx="${f(x * w)}" cy="${f(y * w)}" rx="7" ry="4.4" transform="rotate(${i * 40 % 90 - 40} ${f(x * w)} ${f(y * w)})" fill="#fff3d0"/>`).join('') }),
  bunBase: (w = 130) => cel(`M${-w} -14H${w}Q${w + 2} 30 ${w - 30} 32H${30 - w}Q${-w - 2} 30 ${-w} -14Z`, '#eda24a', '#c97628', { dy: -11, extra: fill(rr(-w, -16, w * 2, 11, 4), '#ffe9bd') }),
  bun: () => at(0, 14, 0.42, 0, P.bunBase(130)) + at(0, 8, 0.42, 0, P.bunTop(130)),
  toast: () => cel('M-104 58Q-122 58 -118 36L-104 -26Q-128 -62 -78 -66H78Q128 -62 104 -26L118 36Q122 58 104 58Z', '#d98d3e', '#a9632a', { extra: fill('M-92 44Q-104 44 -101 30L-88 -26Q-104 -50 -72 -52H72Q104 -50 88 -26L101 30Q104 44 92 44Z', '#ffe3ae') + [[-60, -20], [40, -34], [70, 22], [-30, 26], [8, -6]].map(([x, y]) => fill(oval(7, 4, x, y), '#efc583')).join('') }),
  ruffle: (w = 140) => cel(smooth([...Array.from({ length: 13 }, (_, i) => [-w + i * w / 6, i % 2 ? -13 : -5]), ...Array.from({ length: 13 }, (_, i) => [w - i * w / 6, i % 2 ? 24 : 6])]), '#8fd63f', '#5fae2f', { dy: -7 }),
  patty: (w = 128) => cel(rr(-w, -21, w * 2, 42, 20), '#8d4a24', '#5e2c12', { extra: [-0.7, -0.35, 0.05, 0.4, 0.75].map((x, i) => fill(oval(9, 5, x * w, i % 2 ? 4 : -6), '#b96e3c')).join('') }),
  tomSide: (w = 58) => cel(rr(-w, -11, w * 2, 22, 10), '#f0402f', '#c22a20', { dy: -5, extra: line(`M${-w + 16} -3H${w - 20}`, '#ff9c84', 5) }),
};
const S = { lettuce: 'leaf', tomato: 'slice', meat: 'beef', shrimp: 'shrimp', rice: 'onigiri', bun: 'bun' };
const put = (k, x, y, s = 1, r = 0, ...a) => at(x, y, s, r, P[k](...a));
const food = (i, x, y, s = 1, r = 0) => put(S[i], x, y, s, r);

/* ---------- ภาชนะ ---------- */
const shadow = (y = 432, rx = 190) => `<ellipse cx="256" cy="${y}" rx="${rx}" ry="20" fill="${INK}" opacity=".16"/>`;
const plate = (y = 344) => shadow(y + 66, 200) + at(256, y, 1, 0, cel(oval(218, 86, 0, 10), '#dfe6f4', '#a9b6d2') + cel(oval(218, 82), '#ffffff', '#dfe6f4', { dx: 0, dy: -8 }) + fill(oval(158, 54, 0, 2), '#e6ecf8') + line('M-196 -6Q-190 -44 -120 -62', '#ffffff', 8));
const bowlBack = (y = 268) => shadow(446, 130) + at(256, y, 1, 0, cel(oval(186, 52), '#c9d6f2', '#92a4d0', { dx: 0, dy: 12 }));
const bowlFront = (y = 268, c = ['#3d6fd8', '#274fa8']) => at(256, y, 1, 0, cel('M-186 0Q-182 52 0 54Q182 52 186 0Q182 118 84 160H-84Q-182 118 -186 0Z', c[0], c[1], { dx: -12, dy: -6, extra: line('M-176 52Q-90 100 0 100Q90 100 176 52', '#ffffff', 12) + [-110, -40, 30, 100].map(x => fill(oval(9, 9, x, 128 - Math.abs(x) * 0.12), '#ffffff')).join('') }) + cel(rr(-78, 158, 156, 20, 9), c[0], c[1]));
const skillet = (y = 330) => shadow(y + 78, 190) + at(256, y, 1, 0, cel('M150 -34L236 -92Q256 -100 262 -84Q266 -70 252 -62L176 -6Z', '#b06a34', '#7c4420') + cel(oval(200, 88, 0, 14), '#3a3f4a', '#1f232c') + cel(oval(200, 84), '#565d6b', '#3a3f4a', { dx: 0, dy: -8 }) + fill(oval(168, 64, 0, 2), '#2a2e38') + line('M-150 -16Q-130 -46 -70 -56', '#7d8696', 7));
const board = (y = 356) => shadow(y + 58, 200) + at(256, y, 1, 0, cel('M-170 -56H170Q186 -56 192 -40L216 32Q222 54 200 54H-200Q-222 54 -216 32L-192 -40Q-186 -56 -170 -56Z', '#d99a55', '#a9682f', { dy: -14, extra: line('M-180 -26H60M100 -26H176M-196 4H-60M-20 4H190', '#c07f3f', 5) }));

/* ---------- รูปแบบการจัดจาน ---------- */
const SPOT = { 1: [[0, 0]], 2: [[-62, 4], [62, 4]], 3: [[-86, 8], [84, 8], [0, 26]], 4: [[-104, 2], [-34, 22], [38, 22], [106, 2]] };
const scatter = (list, cx, cy, s) => list.map(([i, x, y, r = 0, k = 1]) => food(i, cx + x, cy + y, s * k, r)).join('');
const F = {
  salad(on) { // จานสลัด: ผักรองล่าง ของอื่นเรียงด้านบน
    const top = on.filter(i => i !== 'lettuce'); let o = plate() + put('bed', 256, 318, 1.12, 0) + put('leaf', 164, 272, 1.15, -28) + put('leaf', 350, 272, 1.15, 24) + put('leaf', 256, 246, 1.25, 0);
    const spots = { 1: [[-88, 28, -8], [0, -10, 0], [88, 28, 8], [0, 58, 0]], 2: [[-92, 6, -10], [-6, -26, 10], [88, 6, 0], [-44, 54, 8], [46, 54, -8]], 3: [[-100, 6, -10], [0, -30, 0], [100, 6, 6], [-60, 58, 0], [4, 38, -6], [66, 58, 8]] }[top.length];
    return o + spots.map(([x, y, r], k) => food(top[k % top.length], 256 + x, 276 + y, 0.88, r)).join('');
  },
  bowl(on, c) { // ข้าวหน้า...
    const top = on.filter(i => i !== 'rice'), n = top.length; let o = bowlBack() + put('rice', 256, 280, 1, 0, 160, n ? 128 : 150);
    if (n === 1) o += scatter(top[0] === 'lettuce' ? [['lettuce', -60, 0], ['lettuce', 60, 0], ['lettuce', 0, 20]] : [[top[0], -78, 14, -14], [top[0], 78, 14, 14], [top[0], 0, -16, 0, 1.12]], 256, 206, 1);
    if (n === 2) o += scatter([[top[0], -88, 18, -12], [top[0], -30, -26, -4], [top[1], 88, 18, 10], [top[1], 34, 26, 4]], 256, 200, 1);
    if (n === 3) o += scatter([[top[0], -96, 20, -16], [top[0], -42, -28, 0], [top[2], 96, 20, 12], [top[2], 46, -26, 0], [top[1], 0, 26, 0, 1.08]], 256, 200, 0.95);
    return o + bowlFront(268, c);
  },
  burger(on) { // ซ้อนชั้นจากล่างขึ้นบน
    const L = ['meat', 'shrimp', 'tomato', 'lettuce'].filter(i => on.includes(i)); let y = 372 + (L.length - 2) * 12, o = board(y + 34) + put('bunBase', 256, y, 1.12), out = [];
    y -= 26; for (const i of L) {
      if (i === 'meat') { out.push(put('patty', 256, y - 10, 1.16)); y -= 38; }
      if (i === 'shrimp') { out.push([-104, 0, 104].map((x, k) => put('shrimp', 256 + x, y - 20, 0.84, k * 14 - 14)).join('')); y -= 48; }
      if (i === 'tomato') { out.push(put('tomSide', 180, y - 4, 1.16) + put('tomSide', 330, y - 4, 1.16)); y -= 22; }
      if (i === 'lettuce') { out.push(put('ruffle', 256, y - 4, 1.16)); y -= 20; }
    }
    o += fill(rr(256 - 134, y, 268, 372 + (L.length - 2) * 12 - y, 10), '#6b3a1e'); // พื้นหลังไส้ กันมองทะลุ
    return o + out.join('') + put('bunTop', 256, y - 2, 1.12);
  },
  toast(on) { // ขนมปังหน้าเปิด
    const top = on.filter(i => i !== 'bun'), n = top.length; const o = board(366) + put('toast', 256, 318, 1.5);
    const s = n === 1 ? [[top[0], -92, 4, -8], [top[0], 92, 4, 8], [top[0], 0, -26], [top[0], 0, 44]] : n === 2 ? [[top[0], -96, -18, -8], [top[0], 6, -30], [top[1], 98, -14, 8], [top[1], -46, 38], [top[0], 60, 42, 6]] : [[top[0], -98, -14, -8], [top[1], 0, -34], [top[2], 98, -14, 8], [top[1], -92, 48], [top[2], 0, 38], [top[0], 92, 48]];
    return o + scatter(s, 256, 304, 1);
  },
  roll(on) { // ขนมปังยาวผ่ากลาง
    const top = on.filter(i => i !== 'bun'), has = i => top.includes(i), hot = top.filter(i => i !== 'lettuce'); let o = board(372) + at(256, 268, 1, 0, cel(rr(-196, -58, 392, 130, 60), '#eda24a', '#c97628') + fill(rr(-174, -40, 348, 90, 42), '#ffe3ae'));
    if (has('lettuce')) o += [-134, -46, 46, 134].map((x, k) => put('leaf', 256 + x, 258, 1, k * 8 - 12)).join('');
    const n = 4; if (hot.length) o += Array.from({ length: n }, (_, k) => food(hot[k % hot.length], 256 + (k - 1.5) * 88, 250 - (k % 2) * 8, 0.96, k * 6 - 9)).join('');
    return o + at(256, 330, 1, 0, cel('M-204 -26Q-160 -4 0 -4Q160 -4 204 -26Q216 58 150 62H-150Q-216 58 -204 -26Z', '#eda24a', '#c97628', { extra: line('M-160 18Q-60 30 40 28', '#ffd08a', 10) }));
  },
  skewer(on) { // ไม้ย่าง
    const row = (y, off) => { const seq = Array.from({ length: 4 }, (_, k) => on[(k + off) % on.length]); return line(`M44 ${y + 14}L472 ${y - 14}`, INK, 17) + line(`M44 ${y + 14}L472 ${y - 14}`, '#e8c07a', 7) + seq.map((i, k) => put(i === 'meat' ? 'cube' : i === 'tomato' ? 'tomato' : S[i], 130 + k * 86, y + 9 - k * 5.6, i === 'tomato' ? 0.78 : 0.92, i === 'shrimp' ? -6 : -4)).join(''); };
    return plate(338) + row(286, 0) + row(372, 1);
  },
  wrap(on) { // ใบผักห่อไส้
    const top = on.filter(i => i !== 'lettuce'), cup = (x, y, i, s) => at(x, y, s, 0, put('leaf', 0, -16, 1.75, 0) + food(i, -34, -20, 0.95, -10) + food(top[(top.indexOf(i) + top.length - 1) % top.length], 34, -20, 0.95, 10) + cel('M-104 -8Q-84 12 -62 0Q-40 18 -18 4Q2 20 24 4Q46 18 66 0Q86 12 104 -8Q88 62 0 64Q-88 62 -104 -8Z', '#9be04a', '#5fae2f', { extra: line('M0 16V58M-44 18L-26 50M44 18L26 50', '#d8f29a', 5) }));
    return plate() + cup(256, 232, top[0], 0.92) + cup(152, 318, top[1 % top.length], 0.92) + cup(360, 318, top[0], 0.92);
  },
  onigiri(on) { // ข้าวปั้น ห่อผัก วางหน้าอื่นด้านบน
    const top = on.filter(i => i !== 'rice' && i !== 'lettuce'); const one = (x, y, s, i) => at(x, y, s, 0, P.onigiri() + (on.includes('lettuce') ? cel('M-60 26Q-52 12 -38 20Q-24 8 -10 18Q2 6 16 18Q30 8 42 20Q54 12 60 26Q66 50 40 52H-40Q-66 50 -60 26Z', '#8fd63f', '#5fae2f', { w: 5, dy: -5 }) : '') + (i ? food(i, 0, -42, 0.66, 0) : ''));
    return plate() + one(256, 214, 1.4, top[0]) + one(150, 314, 1.4, top[1 % (top.length || 1)]) + one(362, 314, 1.4, top[0]);
  },
  ricePlate(on) { // ข้าวราด: ข้าวข้างหนึ่ง กับอีกข้างหนึ่ง
    const top = on.filter(i => i !== 'rice'), n = top.length, spots = n === 2 ? [[60, -30], [142, 6], [50, 44], [126, 76]] : [[46, -44], [130, -34], [168, 22], [44, 26], [106, 52], [28, 84]];
    return plate() + put('rice', 160, 334, 1, 0, 110, 124) + spots.map(([x, y], k) => food(top[k % n], 248 + x, 292 + y, 0.94, k * 9 - 18)).join('');
  },
  riceBurger(on) { // ใช้แผ่นข้าวแทนขนมปัง
    const slab = y => at(256, y, 1, 0, cel(rr(-142, -28, 284, 56, 24), '#fffdf4', '#ddd0b4', { extra: Array.from({ length: 18 }, (_, i) => `<ellipse cx="${f(-126 + (i * 53) % 256)}" cy="${-16 + (i * 17) % 34}" rx="8" ry="4" transform="rotate(${i * 40} ${f(-126 + (i * 53) % 256)} ${-16 + (i * 17) % 34})" fill="#e6dcc4"/>`).join('') }));
    return board(392) + slab(352) + put('patty', 256, 304, 1.16) + put('ruffle', 256, 272, 1.16) + slab(238);
  },
  stuffed() { // มะเขือเทศยัดข้าว
    const one = (x, y, s) => at(x, y, s, 0, put('rice', 0, -24, 0.5, 0, 88, 78) + cel('M-58 -26Q-40 -14 0 -14Q40 -14 58 -26Q66 46 26 50H-26Q-66 46 -58 -26Z', '#f0402f', '#c22a20', { extra: fill(oval(8, 14, -36, 8), '#ffb3a0') }));
    return plate() + one(256, 252, 1.5) + one(146, 326, 1.5) + one(366, 326, 1.5);
  },
  breadBowl(on) { // ขนมปังคว้านใส่ไส้
    const top = on.filter(i => i !== 'bun' && i !== 'rice'), n = top.length; let o = board(388) + at(256, 268, 1, 0, cel(oval(168, 50), '#ffe3ae', '#d9a868', { dx: 0, dy: 10 })) + put('rice', 256, 278, 1, 0, 140, 118);
    if (n === 1) o += scatter([[top[0], -66, 12, -12], [top[0], 66, 12, 12], [top[0], 0, -22]], 256, 214, 0.98);
    if (n === 2) o += scatter([[top[0], -74, 14, -12], [top[1], 74, 14, 12], [top[0], 34, -26], [top[1], -32, -26]], 256, 214, 0.94);
    return o + at(256, 268, 1, 0, cel('M-172 0Q-150 48 0 50Q150 48 172 0Q196 134 104 144H-104Q-196 134 -172 0Z', '#eda24a', '#c97628', { extra: line('M-120 74L-92 116M-40 84L-24 126M44 84L30 126M122 74L94 116', '#ffd08a', 9) }));
  },
  bento(on, c = ['#d8402f', '#94251b']) { // กล่องข้าว แบ่งช่องตามวัตถุดิบ
    const n = on.length, cells = n === 3 ? [[-198, -128, 210, 256], [22, -128, 176, 122], [22, 6, 176, 122]] : [[-198, -128, 192, 122], [6, -128, 192, 122], [-198, 6, 192, 122], [6, 6, 192, 122]];
    const list = [...on].sort((a, b) => (b === 'rice') - (a === 'rice'));
    return shadow(430, 210) + at(256, 268, 1, 0, cel(rr(-222, -152, 444, 318, 40), c[0], c[1]) + cells.map(([x, y, w, h], k) => { const i = list[k], cx = x + w / 2, cy = y + h / 2; return cel(rr(x, y, w, h, 24), '#4a2a2c', '#5e383a', { w: 5 }) + (i === 'rice' ? put('rice', cx, cy + Math.min(h * 0.3, 52), 1, 0, w * 0.42, Math.min(h * 0.68, 118)) : i === 'bun' ? put('bun', cx, cy + 22, w > 180 ? 1.34 : 1.24) : food(i, cx - w * 0.2, cy + 2, 0.84, -8) + food(i, cx + w * 0.2, cy + 2, 0.84, 8)); }).join(''));
  },
  pan(on) { // กระทะร้อน
    const top = on.filter(i => i !== 'rice'), n = top.length; let o = skillet();
    if (on.includes('rice')) return o + put('rice', 176, 348, 1, 0, 104, 112) + [[56, -26], [118, -34], [152, 14], [30, 34], [92, 44]].map(([x, y], k) => food(top[k % n], 256 + x, 306 + y, 0.96, k * 8 - 16)).join('');
    const s = n === 1 ? [[0, 0]] : n === 2 ? [[-86, -8, -8], [78, -36, 6], [92, 30, -4], [6, 34, 4]] : [[-104, 4, -10], [-34, -36, 0], [44, -36, 8], [110, 4, 4], [-44, 34, -4], [36, 36, 6]];
    return n === 1 ? o + put('steak', 256, 318, 2.3, -6) : o + s.map(([x, y, r], k) => (top[k % n] === 'meat' ? put('beef', 256 + x, 306 + y, 1.12, r) : food(top[k % n], 256 + x, 306 + y, 1.06, r))).join('');
  },
  pizza() {
    const crust = ring(26, (a, i) => { const k = i % 2 ? 0.995 : 1.005; return [Math.cos(a) * 196 * k, Math.sin(a) * 124 * k]; });
    const cheese = ring(20, (a, i) => { const k = i % 2 ? 0.975 : 1.025; return [Math.cos(a) * 160 * k, Math.sin(a) * 94 * k]; });
    return board(366) + at(256, 280, 1, 0, cel(crust, '#eda24a', '#b9682a', { dy: -14 }) + cel(cheese, '#ffd95a', '#f0a92c', { w: 5, extra: [[-96, -20], [10, -64], [96, 26], [-20, 40], [40, -6]].map(([x, y]) => fill(oval(22, 9, x, y), '#fff0a8')).join('') })
      + [[-96, -30], [0, -56], [96, -30], [-104, 30], [-4, 4], [100, 32], [-8, 62]].map(([x, y], k) => at(x, y, 1, 0, `<g transform="scale(.82 .62)">${P.slice()}</g>`)).join('') + line('M-186 -34L186 34M-70 -114L70 114M104 -104L-104 104', '#8a4a1c', 5, 0.75));
  },
  takoyaki() {
    const tent = cel('M-22 24Q-30 -20 -4 -38Q24 -54 38 -30Q44 -12 26 -10Q14 -12 16 -24Q2 -18 22 24Z', '#d9506f', '#9c2c48', { w: 6, extra: [[-10, 8], [-10, -10], [0, -26]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#ffd9cf"/>`).join('') });
    const ball = (x, y) => at(x + 34, y - 44, 0.9, 12, tent) + at(x, y, 1, 0, cel(oval(66, 60), '#eda24a', '#b9682a') + cel('M-58 -20Q-46 -58 0 -58Q46 -58 58 -20Q52 4 36 -4Q24 -10 18 10Q8 24 0 6Q-8 -8 -22 2Q-30 22 -42 6Q-58 0 -58 -20Z', '#7a3517', '#4d1d0a', { w: 5, extra: fill(oval(14, 6, -22, -42), '#c98154') }) + line('M-40 -30L-22 -46L-14 -20L6 -52L12 -18L34 -44L40 -18', '#fff3cf', 7));
    return shadow(440, 200) + [[136, 268], [256, 250], [376, 268]].map(p => ball(...p)).join('') + [[190, 330], [322, 330]].map(p => ball(...p)).join('') + at(256, 372, 1, 0, cel('M-216 -46Q-120 6 0 6Q120 6 216 -46L176 46Q170 62 150 62H-150Q-170 62 -176 46Z', '#f3d79c', '#c99a50', { extra: line('M-170 14Q-80 40 0 40Q80 40 170 14', '#e3bd74', 6) }));
  },
  sushi() {
    const one = (x, y, s) => at(x, y, s, 0, cel(rr(-84, -22, 168, 74, 32), '#fffdf4', '#ddd0b4', { extra: Array.from({ length: 11 }, (_, i) => `<ellipse cx="${-66 + (i * 47) % 134}" cy="${20 + (i * 13) % 26}" rx="8" ry="4" transform="rotate(${i * 40} ${-66 + (i * 47) % 134} ${20 + (i * 13) % 26})" fill="#e6dcc4"/>`).join('') })
      + cel('M82 -22L128 -46Q138 -30 118 -18Q140 -8 126 8L82 -4Z', '#ff6a3f', '#d8401f', { w: 6 }) + cel('M-94 -4Q-92 -52 -30 -54H40Q88 -50 96 -14Q92 4 60 -2Q0 -14 -60 2Q-90 12 -94 -4Z', '#ff9a5c', '#e2602f', { extra: line('M-58 -50Q-70 -24 -60 4M-20 -56Q-32 -26 -22 -4M20 -56Q8 -28 18 -6M58 -52Q48 -28 58 0', '#ffe0c4', 11) })
      + cel(rr(-20, -58, 40, 112, 6), '#2f6a4c', '#163a29', { dx: -10, dy: 0, w: 6 }));
    return board(380) + one(256, 212, 0.98) + one(154, 312, 1.02) + one(352, 312, 1.02);
  },
  teppan() {
    return shadow(436, 206) + at(256, 366, 1, 0, cel(rr(-222, -34, 444, 88, 34), '#d99a55', '#a9682f', { dy: -14 })) + at(256, 320, 1, 0, cel(oval(200, 96, 0, 12), '#3a3f4a', '#1f232c') + cel(oval(200, 92), '#565d6b', '#3a3f4a', { dx: 0, dy: -8 }) + fill(oval(174, 74, 0, 2), '#2a2e38'))
      + put('leaf', 176, 262, 1.1, -16) + put('leaf', 262, 250, 1.1, 6) + put('leaf', 340, 262, 1.1, 18) + [[136, 316, -10], [204, 334, -4], [160, 360, 4]].map(([x, y, r]) => put('beef', x, y, 1.05, r)).join('') + [[318, 304, 0], [384, 326, 10], [310, 358, -8]].map(([x, y, r]) => put('shrimp', x, y, 0.98, r)).join('')
      + [130, 256, 382].map((x, k) => line(`M${x} ${180 - k % 2 * 14}q-16 -20 0 -38t0 -36`, '#dfe6f4', 11, 0.9)).join('');
  },
  somtam() { // มะละกอสับเป็นเส้นพูนจาน
    const N = 58, st = Array.from({ length: N }, (_, i) => { const a = i * 2.4, r = Math.sqrt(1 - i / N), x = 256 + Math.cos(a) * r * 128, y = 320 - i * 2.1 + Math.sin(a) * r * 40, t = i * 1.9, L = 46, dx = Math.cos(t) * L, dy = Math.sin(t) * 17, d = `M${f(x - dx)} ${f(y - dy)}Q${f(x)} ${f(y - 20)} ${f(x + dx)} ${f(y + dy)}`; return line(d, INK, 16) + line(d, ['#eef5b8', '#cfe387', '#f9d08a'][i % 3], 9); }).join('');
    return plate() + fill(oval(150, 56, 256, 316), '#9fb552') + st + [[122, 326, -14], [392, 322, 12], [212, 362, 6]].map(([x, y, r]) => put('wedge', x, y, 0.8, r)).join('') + [[256, 206, -4], [310, 352, 4]].map(([x, y, r]) => put('shrimp', x, y, 0.84, r)).join('');
  },
  heap(on) { // จานเดี่ยว
    const i = on[0]; if (i === 'bun') return board(372) + put('bun', 162, 304, 1.6, -4) + put('bun', 352, 304, 1.6, 4) + put('bun', 256, 336, 1.8, 0);
    if (i === 'lettuce') return plate() + put('bed', 256, 316, 1.05) + put('leaf', 160, 282, 1.5, -20) + put('leaf', 352, 282, 1.5, 20) + put('leaf', 256, 236, 1.6, 0) + put('leaf', 256, 304, 1.5, 4);
    if (i === 'tomato') return plate() + [[126, 330], [192, 296], [256, 284], [322, 296], [386, 330], [256, 346]].map(([x, y], k) => put('slice', x, y, 1.15, k * 20)).join('');
    return plate() + scatter([[i, -96, 14, -10], [i, 96, 14, 10], [i, 0, -44], [i, 0, 50]], 256, 296, 1.3);
  },
};

/* ---------- เมนู ---------- */
const L = 'lettuce', T = 'tomato', M = 'meat', H = 'shrimp', R = 'rice', B = 'bun';
const JADE = ['#2aa58a', '#177060'], PLUM = ['#b8478f', '#7e2a60'], AMBER = ['#ee9a2c', '#b36812'], NAVY = ['#3d6fd8', '#274fa8'];
const MENU = [
  ['greens', 'ผักกาดสดจานเขียว', [L], 'heap'], ['tomatoplate', 'มะเขือเทศสไลซ์', [T], 'heap'], ['steak', 'เนื้อย่างกระทะร้อน', [M], 'pan'], ['grillshrimp', 'กุ้งย่าง', [H], 'heap'], ['rice', 'ข้าวสวยร้อนๆ', [R], 'bowl'], ['buns', 'ขนมปังงากลม', [B], 'heap'],

  ['salad', 'สลัดสวนหลังบ้าน', [L, T], 'salad'], ['beefwrap', 'เมี่ยงเนื้อย่าง', [L, M], 'wrap'], ['shrimpwrap', 'เมี่ยงกุ้งย่าง', [L, H], 'wrap'], ['greenonigiri', 'ข้าวปั้นห่อผัก', [L, R], 'onigiri'], ['greenroll', 'ขนมปังไส้ผัก', [L, B], 'roll'],
  ['beefskewer', 'เนื้อเสียบไม้มะเขือเทศ', [T, M], 'skewer'], ['shrimpskewer', 'กุ้งเสียบไม้มะเขือเทศ', [T, H], 'skewer'], ['stuffedtomato', 'มะเขือเทศยัดข้าว', [T, R], 'stuffed'], ['tomatotoast', 'ขนมปังหน้ามะเขือเทศ', [T, B], 'toast'],
  ['surfturf', 'กระทะร้อนบกทะเล', [M, H], 'pan'], ['steakrice', 'ข้าวหน้าเนื้อ', [R, M], 'bowl'], ['slider', 'เบอร์เกอร์เนื้อล้วน', [M, B], 'burger'], ['shrimprice', 'ข้าวหน้ากุ้ง', [R, H], 'bowl', JADE], ['shrimproll', 'ขนมปังไส้กุ้ง', [H, B], 'roll'], ['ricebread', 'ขนมปังถ้วยไส้ข้าว', [R, B], 'breadBowl'],

  ['beefsalad', 'สลัดเนื้อย่าง', [L, T, M], 'salad'], ['yum', 'ยำกุ้งแซ่บ', [H, T, L], 'salad'], ['gardenrice', 'ข้าวหน้าสวนผัก', [L, T, R], 'bowl', AMBER], ['veggieburger', 'เบอร์เกอร์สวนผัก', [L, T, B], 'burger'], ['twinwrap', 'เมี่ยงบกทะเล', [L, M, H], 'wrap'],
  ['riceburger', 'เบอร์เกอร์ข้าว', [L, M, R], 'riceBurger'], ['burger', 'เบอร์เกอร์อุ้งเท้า', [B, M, L], 'burger'], ['shrimponigiri', 'ข้าวปั้นหน้ากุ้ง', [L, H, R], 'onigiri'], ['shrimpburger', 'เบอร์เกอร์กุ้ง', [L, H, B], 'burger'], ['greenbreadbowl', 'ขนมปังถ้วยข้าวผัก', [L, R, B], 'breadBowl'],
  ['mixskewer', 'ไม้ย่างรวมมิตร', [T, M, H], 'skewer'], ['beeftomatorice', 'ข้าวราดเนื้อมะเขือเทศ', [T, M, R], 'ricePlate'], ['beeftoast', 'ขนมปังหน้าเนื้อ', [T, M, B], 'toast'], ['shrimptomatorice', 'ข้าวราดกุ้งมะเขือเทศ', [T, H, R], 'ricePlate'], ['shrimptoast', 'ขนมปังหน้ากุ้ง', [T, H, B], 'toast'], ['tomatobreadbowl', 'ขนมปังถ้วยข้าวมะเขือเทศ', [T, R, B], 'breadBowl'],
  ['twinrice', 'ข้าวหน้าบกทะเล', [M, H, R], 'bowl', PLUM], ['twinroll', 'ขนมปังไส้บกทะเล', [M, H, B], 'roll'], ['beefbento', 'กล่องข้าวเนื้อ', [M, R, B], 'bento'], ['shrimpbento', 'กล่องข้าวกุ้ง', [H, R, B], 'bento', NAVY],

  ['grandsalad', 'สลัดจานยักษ์', [L, T, M, H], 'salad'], ['beefplate', 'ข้าวราดเนื้อครบเครื่อง', [L, T, M, R], 'ricePlate'], ['bigburger', 'เบอร์เกอร์จัดเต็ม', [L, T, M, B], 'burger'], ['shrimpfullrice', 'ข้าวหน้ากุ้งสวนผัก', [L, T, H, R], 'bowl', JADE], ['shrimpfullroll', 'ขนมปังกุ้งครบเครื่อง', [L, T, H, B], 'roll'],
  ['gardenbreadbowl', 'ขนมปังถ้วยสวนผัก', [L, T, R, B], 'breadBowl'], ['twinfullrice', 'ข้าวหน้าบกทะเลผักสด', [L, M, H, R], 'bowl', AMBER], ['towerburger', 'เบอร์เกอร์หอคอย', [L, M, H, B], 'burger'], ['beefgreenbento', 'กล่องข้าวเนื้อผักสด', [L, M, R, B], 'bento', JADE], ['shrimpgreenbento', 'กล่องข้าวกุ้งผักสด', [L, H, R, B], 'bento', AMBER],
  ['panrice', 'ข้าวกระทะรวมมิตร', [T, M, H, R], 'pan'], ['partytoast', 'ขนมปังหน้าปาร์ตี้', [T, M, H, B], 'toast'], ['beefredbento', 'กล่องข้าวเนื้อมะเขือเทศ', [T, M, R, B], 'bento', PLUM], ['shrimpredbento', 'กล่องข้าวกุ้งมะเขือเทศ', [T, H, R, B], 'bento', NAVY], ['twinbreadbowl', 'ขนมปังถ้วยบกทะเล', [M, H, R, B], 'breadBowl'],

  ['pizza', 'พิซซ่ามาร์เกริต้า', ['dough', 'cheese', T], 'pizza'], ['takoyaki', 'ทาโกะยากิ', ['dough', 'octopus'], 'takoyaki'], ['sushi', 'ซูชิหน้ากุ้ง', [R, 'nori', H], 'sushi'], ['teppan', 'เทปันยากิบกทะเล', [M, H, L], 'teppan'], ['somtam', 'ส้มตำกุ้งสด', ['papaya', T, H], 'somtam'],
];
// กรอบภาพสี่เหลี่ยมจัตุรัสพอดีของแต่ละรูปแบบ [x, y, ด้าน]
const FIT = { heap: [26, 75, 461], pan: [44, 76, 487], bowl: [58, 96, 396], salad: [26, 83, 461], wrap: [26, 60, 461], onigiri: [26, 42, 461], roll: [27, 87, 459], skewer: [26, 99, 461], stuffed: [26, 67, 461], toast: [27, 102, 459], burger: [27, 81, 459], breadBowl: [27, 72, 459], riceBurger: [27, 111, 459], ricePlate: [26, 83, 461], bento: [22, 49, 468], pizza: [27, 82, 459], takoyaki: [34, 104, 444], sushi: [22, 62, 478], teppan: [28, 44, 456], somtam: [26, 72, 461] };
const draw = ([id, name, on, form, c]) => { pre = id + '-'; uid = 0; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(FIT[form] || [0, 0, 512]).join(' ')} ${(FIT[form] || [0, 0, 512])[2]}" role="img" aria-label="${name}">${F[form](on, c)}</svg>`; };
const img = {};
CP.MENU = MENU; CP.menuSvg = draw;
CP.menuImg = id => img[id] = img[id] || 'data:image/svg+xml,' + encodeURIComponent(draw(MENU.find(m => m[0] === id)));
}
