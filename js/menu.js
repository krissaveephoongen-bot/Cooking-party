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
P.egg = () => cel(ring(14, (a, i) => { const k = [1, 1.1, 0.94][i % 3]; return [Math.cos(a) * 62 * k, Math.sin(a) * 42 * k]; }), '#fffdf6', '#d9d3c4', { dx: -4, dy: -6 }) + at(4, -4, 1, 0, cel(oval(26, 21), '#ffb52a', '#e8851a', { dx: -4, dy: -4, w: 5, extra: fill(oval(7, 4, -9, -9), '#ffe49a') }));
P.halfEgg = () => cel(oval(42, 34), '#fffdf6', '#d9d3c4', { dx: -4, dy: -5 }) + fill(oval(23, 18, 2, 0), '#ff9f1f') + fill(oval(12, 8, -2, -3), '#ffc85a');
P.octo = () => cel(oval(40, 34, 0, 8), '#d9506f', '#9c2c48', { dy: -6 }) + cel(oval(40, 27, 0, -6), '#ffe3da', '#f0b9b0', { dx: 0, dy: -4, w: 5 }) + [[-15, -10], [14, -12], [0, 4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#d9506f"/><circle cx="${x}" cy="${y}" r="3" fill="#ffe3da"/>`).join('');
P.sheet = () => cel(rr(-46, -70, 92, 130, 8), '#2f6a4c', '#163a29', { dx: -8, extra: line('M-28 -46L-10 -52M6 -20L26 -26M-26 14L-6 8', '#4f9070', 5) });
P.ball = () => cel(oval(34, 31), '#9a5329', '#5e2c12', { extra: fill(oval(9, 5, -12, -13), '#d08a56') });
// กองเส้น: rx, ry = ขนาดฐาน, up = ความสูงที่พูนขึ้น
P.noodles = (rx, ry, up, C) => cel(oval(rx + 14, ry + 10), C[2], C[2], { w: 7 }) + Array.from({ length: 30 }, (_, i) => { const a = i * 2.4, r = Math.sqrt(1 - i / 30), x = Math.cos(a) * r * rx * 0.72, y = -i / 30 * up + Math.sin(a) * r * ry * 0.7, w = 44 - i * 0.4, d = `M${f(x - w)} ${f(y + 10)}Q${f(x - w * 0.6)} ${f(y - 22)} ${f(x)} ${f(y - 14)}T${f(x + w)} ${f(y + 8)}`; return line(d, INK, 15) + line(d, C[i % 2], 9); }).join('');
P.fish = () => cel('M-92 -4Q-60 -44 0 -42Q62 -40 92 0Q62 36 0 36Q-58 36 -92 4L-134 36Q-122 0 -134 -36Z', '#f3c79a', '#c98a55', { extra: fill('M-70 14Q0 34 76 8Q40 34 0 34Q-46 34 -70 14Z', '#fff1dc') + line('M-46 -30L-30 -4M-14 -36L2 -8M18 -36L34 -8', '#a86a3a', 7) + line('M52 -26Q42 -2 54 20', '#c98a55', 6) }) + `<circle cx="66" cy="-10" r="8" fill="#fff" stroke="${INK}" stroke-width="5"/><circle cx="67" cy="-10" r="3" fill="${INK}"/>`;
P.onion = () => [[-20, 2, 20], [0, -8, -30], [18, 4, 60], [4, 10, 10]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">${line('M-14 0H14', INK, 13)}${line('M-14 0H14', '#8fd63f', 7)}</g>`).join('');
P.bao = (hole) => cel('M-72 22Q-76 -34 -20 -48Q0 -58 20 -48Q76 -34 72 22Q66 42 0 42Q-66 42 -72 22Z', '#fffaf0', '#ddd0b4', { extra: line('M-4 -44Q-40 -30 -46 -4M-2 -44Q-18 -24 -16 2M4 -44Q20 -24 18 2M6 -44Q42 -30 48 -4', '#cfc0a2', 6) }) + (hole ? cel(oval(20, 10, 0, -44), '#9a5329', '#5e2c12', { w: 5, dy: -3 }) : '');
P.berry = () => cel('M0 48Q-46 14 -42 -14Q-38 -36 0 -32Q38 -36 42 -14Q46 14 0 48Z', '#f03a50', '#b81f38', { extra: [[-20, -10], [4, -12], [24, -6], [-10, 8], [14, 10], [0, 26]].map(([x, y]) => fill(oval(3, 4.5, x, y), '#ffe08a')).join('') }) + `<path d="M0 -44L-10 -34L-34 -40L-20 -24L0 -20L20 -24L34 -40L10 -34Z" fill="#4fa032" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
P.mango = () => cel(rr(-26, -24, 52, 48, 10), '#ffc02e', '#e8901a');
P.jug = () => cel('M-30 -50H30V-20L44 6V70H-44V6L-30 -20Z', '#ffffff', '#cfdcec', { extra: fill(rr(-60, 22, 120, 26, 0), '#4a90e0') });
const basket = (y, body) => shadow(440, 196) + at(256, y, 1, 0, cel(oval(204, 70), '#e8bd78', '#b07a38', { dx: 0, dy: 10 }) + fill(oval(176, 54, 0, 2), '#fbe6bd')) + body + at(256, y, 1, 0, cel('M-204 0Q-180 66 0 70Q180 66 204 0V62Q180 130 0 134Q-180 130 -204 62Z', '#e8bd78', '#b07a38', { extra: line('M-204 34Q-180 98 0 102Q180 98 204 34', '#a8712f', 9) + [-140, -70, 0, 70, 140].map(x => line(`M${x} ${66 - Math.abs(x) * 0.1}v66`, '#c99548', 5)).join('') }));
const steamy = y => [150, 256, 362].map((x, k) => line(`M${x} ${y - k % 2 * 14}q-16 -20 0 -36t0 -34`, '#dfe6f4', 11, 0.9)).join('');
// แก้วปั่น: layers = [[สี, เงา, ความสูง]...] จากล่างขึ้นบน
const glass = (layers, straw, top) => { let y = 448, o = shadow(462, 96); const w = y => 74 + (448 - y) * 0.13, body = []; for (const [c, d, h] of layers) { const a = w(y), b = w(y - h); body.push(`<path d="M${f(256 - a)} ${y}L${f(256 - b)} ${y - h}Q256 ${y - h + 22} ${f(256 + b)} ${y - h}L${f(256 + a)} ${y}Q256 ${y + 22} ${f(256 - a)} ${y}Z" fill="${c}"/><path d="M${f(256 + a * 0.55)} ${y}L${f(256 + b * 0.55)} ${y - h + 8}L${f(256 + b)} ${y - h}L${f(256 + a)} ${y}L${f(256 + a * 0.55)} ${y + 8}Z" fill="${d}"/>`); y -= h; }
  const t = w(y); return o + line(`M300 ${y + 10}L346 ${y - 128}`, INK, 26) + line(`M300 ${y + 10}L346 ${y - 128}`, straw, 14) + at(256, y - 6, 1, 0, cel('M-108 8Q-118 -30 -76 -38Q-66 -78 -20 -72Q14 -98 46 -68Q88 -70 86 -34Q118 -24 108 8Q0 30 -108 8Z', '#fffdf6', '#ddd6e4')) + top(y) + body.join('') + `<path d="M182 448L${f(256 - t)} ${y}Q256 ${y + 26} ${f(256 + t)} ${y}L330 448Q256 470 182 448Z" fill="none" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>` + line(`M${f(256 - t + 24)} ${y + 34}L204 420`, '#ffffff', 11, 0.75); };
const S = { fish: 'fish', bao: 'bao', berry: 'berry', mango: 'mango', milk: 'jug', egg: 'egg', octopus: 'octo', nori: 'sheet', lettuce: 'leaf', tomato: 'slice', meat: 'beef', shrimp: 'shrimp', rice: 'onigiri', bun: 'bun' };
const put = (k, x, y, s = 1, r = 0, ...a) => at(x, y, s, r, P[k](...a));
const food = (i, x, y, s = 1, r = 0) => put(S[i], x, y, s, r);

/* ---------- ภาชนะ ---------- */
const shadow = (y = 432, rx = 190) => `<ellipse cx="256" cy="${y}" rx="${rx}" ry="20" fill="${INK}" opacity=".16"/>`;
const plate = (y = 344) => shadow(y + 66, 200) + at(256, y, 1, 0, cel(oval(218, 86, 0, 10), '#dfe6f4', '#a9b6d2') + cel(oval(218, 82), '#ffffff', '#dfe6f4', { dx: 0, dy: -8 }) + fill(oval(158, 54, 0, 2), '#e6ecf8') + line('M-196 -6Q-190 -44 -120 -62', '#ffffff', 8));
const bowlBack = (y = 268) => shadow(446, 130) + at(256, y, 1, 0, cel(oval(186, 52), '#c9d6f2', '#92a4d0', { dx: 0, dy: 12 }));
const bowlFront = (y = 268, c = ['#3d6fd8', '#274fa8']) => at(256, y, 1, 0, cel('M-186 0Q-182 52 0 54Q182 52 186 0Q182 118 84 160H-84Q-182 118 -186 0Z', c[0], c[1], { dx: -12, dy: -6, extra: line('M-176 52Q-90 100 0 100Q90 100 176 52', '#ffffff', 12) + [-110, -40, 30, 100].map(x => fill(oval(9, 9, x, 128 - Math.abs(x) * 0.12), '#ffffff')).join('') }) + cel(rr(-78, 158, 156, 20, 9), c[0], c[1]));
const skillet = (y = 330) => shadow(y + 78, 190) + at(256, y, 1, 0, cel('M150 -34L236 -92Q256 -100 262 -84Q266 -70 252 -62L176 -6Z', '#b06a34', '#7c4420') + cel(oval(200, 88, 0, 14), '#3a3f4a', '#1f232c') + cel(oval(200, 84), '#565d6b', '#3a3f4a', { dx: 0, dy: -8 }) + fill(oval(168, 64, 0, 2), '#2a2e38') + line('M-150 -16Q-130 -46 -70 -56', '#7d8696', 7));
const board = (y = 356) => shadow(y + 58, 200) + at(256, y, 1, 0, cel('M-170 -56H170Q186 -56 192 -40L216 32Q222 54 200 54H-200Q-222 54 -216 32L-192 -40Q-186 -56 -170 -56Z', '#d99a55', '#a9682f', { dy: -14, extra: line('M-180 -26H60M100 -26H176M-196 4H-60M-20 4H190', '#c07f3f', 5) }));

const JADE0 = ['#2aa58a', '#177060'];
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
    const L = ['meat', 'cheese', 'shrimp', 'tomato', 'lettuce'].filter(i => on.includes(i)); let y = 372 + (L.length - 2) * 12, o = board(y + 34) + put('bunBase', 256, y, 1.12), out = [];
    y -= 26; for (const i of L) {
      if (i === 'meat') { out.push(put('patty', 256, y - 10, 1.16)); y -= 38; }
      if (i === 'shrimp') { out.push([-104, 0, 104].map((x, k) => put('shrimp', 256 + x, y - 20, 0.84, k * 14 - 14)).join('')); y -= 48; }
      if (i === 'cheese') { out.push(at(256, y - 2, 1.16, 0, cel('M-136 -10H136L104 6L78 34L44 6H-20L-56 40L-92 6Z', '#ffd24a', '#f0a92c', { dy: -5, w: 6 }))); y -= 14; }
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
  pizza(on) {
    const top = on.filter(i => i !== 'dough' && i !== 'cheese');
    const crust = ring(26, (a, i) => { const k = i % 2 ? 0.995 : 1.005; return [Math.cos(a) * 196 * k, Math.sin(a) * 124 * k]; });
    const cheese = ring(20, (a, i) => { const k = i % 2 ? 0.975 : 1.025; return [Math.cos(a) * 160 * k, Math.sin(a) * 94 * k]; });
    return board(366) + at(256, 280, 1, 0, cel(crust, '#eda24a', '#b9682a', { dy: -14 }) + cel(cheese, '#ffd95a', '#f0a92c', { w: 5, extra: [[-96, -20], [10, -64], [96, 26], [-20, 40], [40, -6]].map(([x, y]) => fill(oval(22, 9, x, y), '#fff0a8')).join('') })
      + [[-96, -30], [0, -56], [96, -30], [-104, 30], [-4, 4], [100, 32], [-8, 62]].map(([x, y], k) => at(x, y, 1, 0, top[0] === 'tomato' ? `<g transform="scale(.82 .62)">${P.slice()}</g>` : food(top[k % top.length], 0, 0, 0.72, k * 20 - 40))).join('') + line('M-186 -34L186 34M-70 -114L70 114M104 -104L-104 104', '#8a4a1c', 5, 0.75));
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
  padthai() { return plate() + put('noodles', 256, 318, 1, 0, 140, 56, 74, ['#f0a04a', '#d97e30', '#a9551c']) + [[150, 316, 20], [236, 352, -12], [352, 300, 30], [214, 254, -24]].map(([x, y, r]) => at(x, y, 1, r, cel(rr(-30, -12, 60, 24, 11), '#ffd24a', '#e8a01f', { w: 5, dy: -4 }))).join('') + [[186, 282, -8], [320, 336, 6], [272, 226, 4]].map(([x, y, r]) => put('shrimp', x, y, 1, r)).join(''); },
  spaghetti() { return plate() + put('noodles', 256, 322, 1, 0, 148, 58, 62, ['#ffe08c', '#f2c65a', '#c9923a']) + at(256, 258, 1, 0, cel(ring(16, (a, i) => { const k = i % 2 ? 0.88 : 1.12; return [Math.cos(a) * 104 * k, Math.sin(a) * 50 * k]; }), '#ee4530', '#b8281a')) + put('slice', 180, 268, 0.72, -10) + put('slice', 334, 268, 0.72, 12) + put('ball', 216, 236, 1.05) + put('ball', 296, 236, 1.05) + put('ball', 256, 208, 1.1) + put('slice', 256, 286, 0.72); },
  ramen() { return bowlBack() + at(256, 270, 1, 0, fill(oval(170, 44), '#d98f3f')) + put('sheet', 344, 206, 1.05, 14) + put('noodles', 256, 270, 1, 0, 124, 34, 44, ['#ffe39a', '#f0c764', '#c9923a']) + put('beef', 158, 246, 1.12, -10) + put('beef', 212, 218, 1.12, -4) + put('halfEgg', 300, 234, 1.12, 6) + bowlFront(268, ['#e0452f', '#9c2418']); },
  tomyum() { return bowlBack() + at(256, 270, 1, 0, fill(oval(170, 46), '#f2682a') + [[-120, 0], [-60, 22], [60, 24], [128, 2], [0, -20]].map(([x, y]) => fill(oval(12, 5, x, y), '#ffb163')).join('')) + put('slice', 146, 244, 0.96, -10) + put('slice', 262, 214, 0.96, 8) + put('octo', 202, 232, 1.06, -6) + put('octo', 366, 246, 1.02, 8) + put('shrimp', 316, 226, 1.12, 4) + put('shrimp', 256, 264, 1.02, -8) + bowlFront(268, JADE0); },
  friedrice() { const bits = Array.from({ length: 60 }, (_, i) => { const a = i * 2.4, r = Math.sqrt(i / 60) * 0.88, x = Math.cos(a) * r * 142, y = -58 + Math.sin(a) * r * 62; return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${i % 5 ? 9 : 15}" ry="${i % 5 ? 4.5 : 9}" transform="rotate(${(i * 67) % 180} ${f(x)} ${f(y)})" fill="${i % 5 ? (i % 2 ? '#fff0bf' : '#dca544') : '#ffc21f'}"/>`; }).join('');
    return plate() + at(256, 350, 1, 0, cel('M-150 0Q-140 -138 0 -142Q140 -138 150 0Q90 30 0 30Q-90 30 -150 0Z', '#f6cf74', '#c98f35', { extra: bits })) + [[176, 336, -8], [336, 336, 8], [256, 230, 0]].map(([x, y, r]) => put('shrimp', x, y, 1.02, r)).join(''); },
  omelet() { return plate() + put('rice', 256, 340, 1, 0, 150, 130) + at(256, 256, 1, 0, cel(ring(18, (a, i) => { const k = i % 2 ? 0.94 : 1.07; return [Math.cos(a) * 142 * k, Math.sin(a) * 66 * k]; }), '#ffc93a', '#e0912a', { extra: [[-70, -16, 26], [10, -34, 20], [64, 4, 24], [-14, 22, 28], [-88, 22, 14], [96, -20, 12]].map(([x, y, r]) => fill(oval(r, r * 0.45, x, y), '#e39a26', 0.75)).join('') + line('M-96 -26Q-50 -52 6 -50', '#fff0a8', 9) })); },
  okonomi() {
    return board(376) + at(256, 292, 1, 0, cel(ring(24, (a, i) => { const k = i % 2 ? 0.97 : 1.05; return [Math.cos(a) * 196 * k, 18 + Math.sin(a) * 112 * k]; }), '#8fd63f', '#5fae2f') + cel(oval(182, 104, 0, 4), '#eda24a', '#b9682a') + cel(oval(160, 86, 0, -6), '#7a3517', '#4d1d0a', { w: 5, extra: line('M-150 -30L-110 40L-70 -80L-30 76L10 -90L50 76L90 -76L120 44L150 -40', '#fff3cf', 8) })) + put('egg', 256, 276, 1.35);
  },
  bibimbap() { return bowlBack() + put('rice', 256, 284, 1, 0, 164, 96) + put('leaf', 338, 238, 1.05, 18) + put('leaf', 372, 262, 0.85, 30) + put('leaf', 292, 214, 0.9, 0) + put('beef', 142, 256, 1, -14) + put('beef', 180, 226, 1.05, -8) + put('beef', 222, 208, 0.95, 0) + put('egg', 256, 252, 1.2) + bowlFront(268, ['#5a5966', '#33323c']); },
  baobeef() { return basket(312, put('bao', 256, 262, 1.18, 0, true) + put('bao', 156, 306, 1.18, 0, true) + put('bao', 356, 306, 1.18, 0, true)) + steamy(178); },
  hakao() { const one = (x, y, r) => at(x, y, 1.1, r, cel('M-74 24Q-78 -14 -52 -28L-40 -42L-26 -34L-14 -50L0 -38L14 -50L26 -34L40 -42L52 -28Q78 -14 74 24Q40 42 0 42Q-40 42 -74 24Z', '#fff4ea', '#e0c8b8', { extra: fill(oval(44, 18, 0, 12), '#ff9a6a', 0.75) + line('M-26 6Q-18 18 -20 26M0 2Q8 14 4 28M26 6Q32 16 26 26', '#f2703f', 6) + line('M-40 -34L-34 -14M-14 -42L-12 -18M14 -42L12 -18M40 -34L34 -14', '#d9c3b0', 5) })); return basket(312, one(256, 258, 0) + one(158, 304, -4) + one(354, 304, 4) + put('shrimp', 256, 320, 0.8, 0)) + steamy(178); },
  steamfish() { return plate() + put('leaf', 116, 320, 1.1, -20) + put('leaf', 396, 320, 1.1, 20) + put('leaf', 190, 272, 1.05, -8) + put('leaf', 322, 272, 1.05, 8) + put('fish', 270, 304, 1.36, -4) + put('onion', 268, 278, 1.3) + [[158, 364, -8], [258, 380, 0], [356, 364, 8]].map(([x, y, r]) => put('slice', x, y, 0.74, r)).join('') + steamy(196); },
  fishrice() { return bowlBack() + put('rice', 256, 280, 1, 0, 160, 120) + put('fish', 268, 204, 1.18, -5) + put('onion', 264, 180, 1.15) + bowlFront(268, ['#4a90e0', '#2a62ac']); },
  cheesebread() { return board(372) + at(256, 292, 1, 0, cel(oval(200, 112, 0, 10), '#eda24a', '#b9682a', { dy: -14 }) + cel('M-168 -10Q-150 -92 0 -94Q150 -92 168 -10Q176 40 150 44Q132 44 130 20Q104 40 92 62Q74 80 62 50Q30 58 8 60Q-20 100 -44 56Q-84 52 -100 34Q-124 66 -146 40Q-176 30 -168 -10Z', '#ffd95a', '#f0a92c', { extra: [[-90, -36, 20], [-10, -60, 26], [80, -34, 22], [-40, 8, 24], [44, 10, 20], [120, -4, 12]].map(([x, y, r]) => fill(oval(r, r * 0.5, x, y), '#d98a24', 0.75)).join('') + line('M-130 -30Q-100 -70 -40 -78', '#fff0a8', 10) })); },
  eggtart() { const one = (x, y, s) => at(x, y, s, 0, cel('M-84 -10L-60 52Q0 70 60 52L84 -10Z', '#e39a45', '#ad6424', { extra: [-50, -25, 0, 25, 50].map(k => line(`M${k * 1.3} 0L${k} 60`, '#b8702c', 5)).join('') }) + cel(oval(88, 34, 0, -12), '#f3bf6c', '#c98a3a', { dx: 0, dy: -4 }) + cel(oval(66, 22, 0, -13), '#ffcf3a', '#f0a51e', { dx: 0, dy: -4, w: 5, extra: fill(oval(16, 5, -18, -16), '#a85a1c') + fill(oval(12, 4, 22, -8), '#a85a1c') + fill(oval(8, 3, 10, -22), '#a85a1c') })); return plate() + one(256, 236, 1.06) + one(158, 316, 1.12) + one(354, 316, 1.12); },
  berrycake() { return plate(360) + at(256, 300, 1, 0, cel('M-150 -60V56Q-140 92 0 94Q140 92 150 56V-60Z', '#f6cf86', '#cf9a4c') + fill('M-147 -4Q-130 26 0 28Q130 26 147 -4V20Q130 52 0 54Q-130 52 -147 20Z', '#ef3d5c') + cel('M-154 -62Q-150 -110 0 -112Q150 -110 154 -62V-26Q140 0 122 -18Q104 -34 90 -8Q70 18 46 -4Q26 -22 4 4Q-20 20 -40 -4Q-62 -24 -84 -4Q-104 14 -122 -14Q-150 0 -154 -30Z', '#fffdf6', '#ddd6e4')) + [[-104, 0], [-56, 22], [0, 30], [56, 22], [104, 0]].map(([x, y]) => at(256 + x, 206 + y, 1, 0, cel(oval(27, 21), '#fffdf6', '#ddd6e4', { w: 6 }))).join('') + put('berry', 200, 182, 1.05, -10) + put('berry', 312, 182, 1.05, 10) + put('berry', 256, 168, 1.25); },
  mangoshake() { return glass([['#ffb71f', '#e8901a', 130], ['#ffdb80', '#f0bb4e', 60], ['#fff6dc', '#ead9ae', 40]], '#5fc04a', y => put('mango', 206, y - 74, 0.95, -14) + put('mango', 262, y - 98, 0.95, 12)); },
  berryshake() { return glass([['#f04a66', '#c42a48', 130], ['#ffa3b5', '#ec7c94', 60], ['#ffe9ed', '#eccbd3', 40]], '#4a90e0', y => put('berry', 226, y - 96, 1.2, -10)); },
  twinshake() { return glass([['#ffb71f', '#e8901a', 100], ['#fff6dc', '#ead9ae', 34], ['#f04a66', '#c42a48', 96]], '#a06ae0', y => put('mango', 196, y - 76, 0.92, -14) + put('berry', 254, y - 98, 1.12, 6)); },
  heap(on) { // จานเดี่ยว
    const i = on[0]; if (i === 'bun') return board(372) + put('bun', 162, 304, 1.6, -4) + put('bun', 352, 304, 1.6, 4) + put('bun', 256, 336, 1.8, 0);
    if (i === 'lettuce') return plate() + put('bed', 256, 316, 1.05) + put('leaf', 160, 282, 1.5, -20) + put('leaf', 352, 282, 1.5, 20) + put('leaf', 256, 236, 1.6, 0) + put('leaf', 256, 304, 1.5, 4);
    if (i === 'tomato') return plate() + [[126, 330], [192, 296], [256, 284], [322, 296], [386, 330], [256, 346]].map(([x, y], k) => put('slice', x, y, 1.15, k * 20)).join('');
    return plate() + scatter([[i, -96, 14, -10], [i, 96, 14, 10], [i, 0, -44], [i, 0, 50]], 256, 296, 1.3);
  },
};

/* ---------- เมนู ---------- */
const L = 'lettuce', T = 'tomato', M = 'meat', H = 'shrimp', R = 'rice', B = 'bun';
const JADE = JADE0, PLUM = ['#b8478f', '#7e2a60'], AMBER = ['#ee9a2c', '#b36812'], NAVY = ['#3d6fd8', '#274fa8'];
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
  ['omeletrice', 'ข้าวไข่เจียว', [R, 'egg'], 'omelet'], ['cheeseburger', 'ชีสเบอร์เกอร์', [B, M, 'cheese'], 'burger'], ['okonomiyaki', 'โอโคโนมิยากิ', ['dough', 'egg', L], 'okonomi'], ['padthai', 'ผัดไทยกุ้งสด', ['noodle', H, 'egg'], 'padthai'], ['friedrice', 'ข้าวผัดกุ้ง', [R, 'egg', H], 'friedrice'],
  ['spaghetti', 'สปาเก็ตตี้ซอสเนื้อ', ['noodle', M, T], 'spaghetti'], ['tomyum', 'ต้มยำทะเล', [H, 'octopus', T], 'tomyum'], ['ramen', 'ราเม็งเนื้อ', ['noodle', M, 'egg', 'nori'], 'ramen'], ['seafoodpizza', 'พิซซ่าซีฟู้ด', ['dough', 'cheese', H, 'octopus'], 'pizza'], ['bibimbap', 'บิบิมบับ', [R, M, 'egg', L], 'bibimbap'],
  ['baobeef', 'ซาลาเปาไส้เนื้อ', ['bao', M], 'baobeef'], ['hakao', 'ฮะเก๋ากุ้ง', ['bao', H], 'hakao'], ['steamfish', 'ปลานึ่งผักสด', ['fish', T, L], 'steamfish'], ['fishrice', 'ข้าวหน้าปลานึ่ง', [R, 'fish'], 'fishrice'], ['cheesebread', 'ขนมปังอบชีส', ['dough', 'cheese'], 'cheesebread'],
  ['eggtart', 'ทาร์ตไข่', ['dough', 'egg'], 'eggtart'], ['berrycake', 'เค้กสตรอว์เบอร์รี', ['dough', 'berry', 'milk'], 'berrycake'], ['mangoshake', 'มะม่วงปั่นนมสด', ['mango', 'milk'], 'mangoshake'], ['berryshake', 'สตรอว์เบอร์รีปั่น', ['berry', 'milk'], 'berryshake'], ['twinshake', 'สมูทตี้สองสี', ['mango', 'berry', 'milk'], 'twinshake'],
];
// กรอบภาพสี่เหลี่ยมจัตุรัสพอดีของแต่ละรูปแบบ [x, y, ด้าน]
const FIT = { heap: [26, 75, 461], pan: [44, 76, 487], bowl: [58, 96, 396], salad: [26, 83, 461], wrap: [26, 60, 461], onigiri: [26, 42, 461], roll: [27, 87, 459], skewer: [26, 99, 461], stuffed: [26, 67, 461], toast: [27, 102, 459], burger: [27, 81, 459], breadBowl: [27, 72, 459], riceBurger: [27, 111, 459], ricePlate: [26, 83, 461], bento: [22, 49, 468], pizza: [27, 82, 459], takoyaki: [34, 104, 444], sushi: [22, 62, 478], teppan: [28, 44, 456], somtam: [26, 72, 461], padthai: [26, 72, 461], spaghetti: [26, 72, 461], friedrice: [26, 72, 461], omelet: [26, 72, 461], okonomi: [27, 72, 459], ramen: [58, 96, 396], tomyum: [58, 96, 396], bibimbap: [58, 96, 396], baobeef: [34, 74, 444], hakao: [34, 74, 444], steamfish: [26, 66, 461], fishrice: [58, 96, 396], cheesebread: [27, 82, 459], eggtart: [26, 72, 461], berrycake: [26, 70, 461], mangoshake: [48, 44, 432], berryshake: [48, 44, 432], twinshake: [48, 44, 432] };
const draw = ([id, name, on, form, c]) => { pre = id + '-'; uid = 0; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(FIT[form] || [0, 0, 512]).join(' ')} ${(FIT[form] || [0, 0, 512])[2]}" role="img" aria-label="${name}">${F[form](on, c)}</svg>`; };
const img = {};
CP.MENU = MENU; CP.menuSvg = draw;
CP.menuImg = id => img[id] = img[id] || 'data:image/svg+xml,' + encodeURIComponent(draw(MENU.find(m => m[0] === id)));
}
