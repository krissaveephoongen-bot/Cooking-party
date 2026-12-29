// ด่านเรือยอชต์: ตัวเรือ เคบิน ราวกันตก และเกาะไกล ๆ (จังหวะคลื่นอยู่ที่ CP.tilt ใน js/sim.js ค่าปรับอยู่ที่ wave ใน js/data.js)
globalThis.CP = globalThis.CP || {};
{
  const T = THREE, PI = Math.PI;
  // เส้นขอบเรือครึ่งซ้ายมองจากบน: ท้ายเรือ → กลางลำ → หัวเรือแหลม แล้วสะท้อนไปอีกข้าง
  const BOW = -22, STERN = [[1.5, 10.55], [1.3, 10.4], [0.45, 9.55], [-0.4, 8.65], [-0.55, 8.4], [-0.62, 7]];
  const SIDE = new T.CatmullRomCurve3([[-0.62, 5], [-0.6, 2.5], [-0.55, 0], [-0.4, -3], [0.05, -7], [1.1, -11], [2.9, -15], [5, -18.6], [6.9, -21], [8, BOW]].map(([x, z]) => new T.Vector3(x, 0, z))).getSpacedPoints(44).map(p => [p.x, p.z]);
  const HALF = [...STERN, ...SIDE], EDGE = [...HALF, ...HALF.slice(0, -1).reverse().map(([x, z]) => [16 - x, z])], N = EDGE.length;
  // ระยะจากกลางลำถึงขอบเรือที่ตำแหน่ง z (น้ำใช้วาดฟองรอบลำเรือด้วย)
  const beam = CP.boatBeam = z => { if (z < BOW || z > 10.55) return 0; for (let i = 1; i < HALF.length; i++) { const [x0, z0] = HALF[i - 1], [x1, z1] = HALF[i]; if (z <= z0 && z >= z1) return 8 - x0 - (x1 - x0) * (z0 - z) / Math.max(1e-6, z0 - z1); } return 0; };
  const sheer = z => z < -1 ? 1.5 * ((-1 - z) / 21) ** 1.5 : 0; // กราบเรือเชิดขึ้นไปทางหัวเรือ

  // วงรอบลำเรือที่ระดับหนึ่ง: y = ความสูง, s = หุบด้านข้าง, k = หุบหัวเรือ, up = ส่วนที่เชิดตามกราบ, v = หัวเรือบานออกเหนือน้ำ
  const ring = (y, s = 1, k = 1, up = 1, v = 0) => EDGE.map(([x, z]) => [8 + (x - 8) * (s - v * Math.max(0, -z / 22)), y + sheer(z) * up, z < 0 ? z * k : z > 3 ? 3 + (z - 3) * s : z]);
  function strip(A, B, keep = () => true) { // ผืนผิวโค้งเรียบระหว่างสองวง
    const I = [], g = new T.BufferGeometry(); for (let i = 0; i < N; i++) { const j = (i + 1) % N; if (keep(EDGE[i][1], EDGE[j][1])) I.push(i, j, N + i, j, N + j, N + i); }
    g.setAttribute('position', new T.Float32BufferAttribute([...A, ...B].flat(), 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  function rail(b, pts, h = 0.72, y0 = () => 0) { // ราวสเตนเลสสองเส้น
    b.as('steel');
    for (let i = 0; i < pts.length; i++) {
      const [x, z] = pts[i], y = y0(z); b.cyl('#dfe6ec', x, y + h / 2 - 0.05, z, 0.035, 0.045, h, [0, 0, 0], 8); b.ball('#f4f8fb', x, y + h, z, 0.055); if (!i) continue;
      const [u, v] = pts[i - 1], w = y0(v), l = Math.hypot(x - u, y - w, z - v); for (const q of [h, h * 0.5]) { const g = new T.CylinderGeometry(0.03, 0.03, l, 8); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(x - u, y - w, z - v).normalize())); b.add(g, '#e8eef3', { p: [(x + u) / 2, (y + w) / 2 + q, (z + v) / 2] }); }
    }
  }
  const buoy = (b, x, y, z, r) => { b.as('paint'); for (let i = 0; i < 8; i++) b.add(new T.TorusGeometry(0.26, 0.085, 8, 6, PI / 4), i % 2 ? '#ffffff' : '#f0532d', { p: [x, y, z], r: [r[0], r[1], i * PI / 4] }); };
  const barrel = (b, x, z) => { b.as('wood').add(new T.LatheGeometry([[0, 0], [0.3, 0], [0.39, 0.42], [0.3, 0.86], [0, 0.86]].map(v => new T.Vector2(...v)), 18), '#9a6233', { p: [x, 0, z] }); b.as('iron'); for (const y of [0.18, 0.68]) b.add(new T.TorusGeometry(0.35, 0.025, 6, 22), '#6f7883', { p: [x, y, z], r: [PI / 2, 0, 0] }); };

  // เปลือกเรือตั้งแต่ท้ายถึงหัว ปั้นหลังตัดผิวคว่ำทิ้ง เพราะหัวเรือที่บานออกเป็นผิวคว่ำแต่กล้องเห็น
  CP.boatShell = function (b) {
    const L = [ring(0.02), ring(-0.12, 1.02, 1.002), ring(-0.5, 1.02, 0.99, 0.9, 0.02), ring(-0.85, 1.01, 0.975, 0.85, 0.05), ring(-2.2, 0.965, 0.92, 0.3, 0.22), ring(-6, 0.83, 0.8, 0, 0.4)];
    b.as('gloss'); ['#ffffff', '#ffffff', '#1f3563', '#fbfcfd', '#c4412f'].forEach((c, i) => b.add(strip(L[i], L[i + 1]), c));
    const front = (p, q) => p < -1 && q < -1, inn = ring(0.02, 0.975, 0.985), low = ring(-0.05, 0.985, 0.94, 0, 0.145); // กราบเรือด้านใน
    b.as('wood').add(strip(inn, L[0], front), '#b97b45'); b.as('gloss').add(strip(low, inn, front), '#f7f4ee');
    b.as('china'); for (let i = 0; i < 6; i++) for (const k of [-1, 1]) { const z = -4.5 - i * 2.1, w = beam(z), a = Math.atan2(beam(z - 0.5) - beam(z + 0.5), 1); b.ball('#17233f', 8 + k * w * 1.012, sheer(z) - 0.27, z, 0.07, 0.13, 0.5, [0, k * a, 0]); } // ช่องหน้าต่างข้างลำ
    b.as('iron'); for (const k of [-1, 1]) { const z = -18.6, x = 8 + k * (beam(z) + 0.12); b.box('#5d6670', x, 0.55, z, 0.1, 0.9, 0.12, 0.03, [0, 0, k * -0.12]); b.box('#5d6670', x, 0.15, z, 0.1, 0.13, 0.75, 0.04); } // สมอ
    return b;
  };
  CP.boatName = function () { // ป้ายชื่อท้ายเรือ
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1024; c.height = 128; g.fillStyle = '#1f3563'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#ffffff'; g.font = '600 84px "Mitr", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Cooking Party', 512, 68);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(5.2, 0.65), new T.MeshBasicMaterial({ map: t })); m.position.set(8, -0.47, 10.76); return m;
  };
  CP.boatHull = function (b) {
    const sh = new T.Shape(ring(0, 1, 0.945, 0, 0.15).map(([x, , z]) => new T.Vector2(x, -z))); b.as('paint').add(new T.ShapeGeometry(sh), '#f3ece0', { p: [0, -0.06, 0], r: [-PI / 2, 0, 0] });
    b.as('wood'); for (let i = 0; i < 35; i++) { const x = 0.26 + i * 0.455; let far = -0.5; while (far > BOW && beam((far - 0.25) / 0.94) * (0.96 + 0.12 * far / 22) - 0.4 > Math.abs(x - 8)) far -= 0.25; if (far > -1) continue; b.box(['#b97b45', '#a86c39', '#c48950'][i % 3], x, -0.045, (far - 0.5) / 2, 0.43, 0.05, -0.5 - far, 0.01); }
    // กล่องสอบ: หน้า zf (หันเข้าครัว) หลัง zb (หันไปหัวเรือ) rf, rb = ขอบบนเอนเข้าเท่าไร
    const cab = (y0, y1, w0, w1, zf, zb, c, m = 'gloss', rf = 0, rb = 0, t = 0.72) => {
      const v = [[-w0, y0, zf], [w0, y0, zf], [w0 * t, y0, zb], [-w0 * t, y0, zb], [-w1, y1, zf - rf], [w1, y1, zf - rf], [w1 * t, y1, zb + rb], [-w1 * t, y1, zb + rb]].map(([x, y, z]) => [x + 8, y, z]);
      const P = []; for (const [i, j, k, l] of [[0, 1, 5, 4], [1, 2, 6, 5], [3, 0, 4, 7], [2, 3, 7, 6], [4, 5, 6, 7]]) P.push(...v[i], ...v[j], ...v[k], ...v[i], ...v[k], ...v[l]);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); b.as(m).add(g, c);
    };
    const sofa = (x, y, z, w, back = -1) => { b.as('gloss').box('#ffffff', x, y + 0.14, z, w, 0.28, 0.85, 0.06); b.as('cloth').box('#f4efe4', x, y + 0.34, z, w - 0.06, 0.16, 0.8, 0.07); b.box('#2f57b8', x, y + 0.56, z + back * 0.36, w - 0.06, 0.46, 0.2, 0.08); };
    // ชั้นหนึ่ง: ห้องโถง
    cab(-0.02, 0.45, 5.2, 5.2, -1.45, -13, '#ffffff'); cab(0.45, 1.6, 5.08, 4.85, -1.55, -12.9, '#17233f', 'china', 0.12, 0.9); cab(1.6, 1.85, 5.5, 5.5, -1.05, -12.3, '#ffffff'); cab(1.66, 1.74, 5.53, 5.53, -1.02, -12.33, '#1f3563');
    b.as('gloss'); for (let i = -3; i < 4; i++) b.box('#ffffff', 8 + i * 1.55, 1.02, -1.55, i % 3 ? 0.07 : 0.2, 1.2, 0.1, 0.02); for (let i = 0; i < 6; i++) for (const k of [-1, 1]) { const z = -3 - i * 1.75, w = 5.02 * (1 - 0.28 * (-1.5 - z) / 11.4); b.box('#ffffff', 8 + k * w, 1.02, z, 0.1, 1.2, 0.16, 0.02, [0, 0, k * 0.17]); }
    // ชั้นสอง: ลานนั่งเล่นด้านครัว ห้องคนขับด้านหัวเรือ
    cab(1.85, 2.2, 3.9, 3.9, -4.6, -11.4, '#ffffff'); cab(2.2, 3.15, 3.8, 3.5, -4.7, -11.3, '#17233f', 'china', 0.1, 1.5); cab(3.15, 3.38, 4.15, 4.15, -3.9, -10.2, '#ffffff'); cab(3.21, 3.29, 4.18, 4.18, -3.87, -10.23, '#1f3563');
    b.as('gloss'); for (let i = -2; i < 3; i++) b.box('#ffffff', 8 + i * 1.75, 2.68, -4.7, 0.12, 1, 0.1, 0.02);
    sofa(5.4, 1.85, -3.4, 2.6); sofa(10.6, 1.85, -3.4, 2.6); b.as('wood').cyl('#b87a3e', 8, 2.2, -2.9, 0.55, 0.55, 0.07); b.as('steel').cyl('#dfe6ec', 8, 2.02, -2.9, 0.06, 0.09, 0.36);
    rail(b, [[2.75, -4.6], [2.65, -3], [2.7, -1.3], [4.4, -1.25], [6.2, -1.25], [8, -1.25], [9.8, -1.25], [11.6, -1.25], [13.3, -1.3], [13.35, -3], [13.25, -4.6]], 0.5, () => 1.85);
    // ชั้นบนสุด: ที่นั่งรับลม ซุ้มเรดาร์ เสาธง
    sofa(8, 3.38, -8.2, 3.6); b.as('gloss').box('#ffffff', 8, 3.7, -9.4, 2.2, 0.6, 0.5, 0.1); b.as('china').box('#17233f', 8, 4.12, -9.6, 2.4, 0.4, 0.05, 0.02, [0.45, 0, 0]);
    b.as('gloss'); for (const k of [-1, 1]) b.box('#ffffff', 8 + k * 2.85, 4.25, -5.6, 0.2, 1.9, 0.75, 0.07, [0.28, 0, k * 0.1]); b.box('#ffffff', 8, 5.18, -6, 6.1, 0.16, 2.5, 0.07); b.box('#1f3563', 8, 5.18, -4.74, 6.12, 0.06, 0.03, 0.01);
    b.as('paint').ball('#ffffff', 6.4, 5.5, -6.2, 0.38, 0.36, 0.38); b.ball('#ffffff', 9.6, 5.5, -6.2, 0.38, 0.36, 0.38); b.as('steel').cyl('#e8eef3', 8, 5.95, -6.2, 0.05, 0.07, 1.5, [0, 0, 0], 8); b.as('gloss').box('#ffffff', 8, 5.85, -6.1, 1.5, 0.12, 0.16, 0.05, [0, 0.5, 0]); b.ball('#ff3b2e', 8, 6.75, -6.2, 0.1);
    b.as('cloth'); for (let i = 0; i < 5; i++) b.box(['#e23b2e', '#ffffff', '#2f57b8', '#ffffff', '#e23b2e'][i], 8.5, 6.62 - i * 0.1, -6.2, 0.95, 0.1, 0.03, 0.005);
    // ดาดฟ้าหัวเรือ: สระน้ำ เตียงอาบแดด ร่ม กว้านสมอ
    b.as('gloss').box('#ffffff', 8, 0.14, -15.1, 3.3, 0.36, 2.3, 0.12); b.as('wet').box('#35cfe0', 8, 0.3, -15.1, 2.8, 0.08, 1.8, 0.03); b.as('paint'); for (let i = 0; i < 8; i++) b.add(new T.TorusGeometry(0.3, 0.1, 8, 6, PI / 4), i % 2 ? '#ffffff' : '#ff7fa0', { p: [8.6, 0.38, -15], r: [PI / 2, 0, i * PI / 4] });
    for (const k of [-1, 1]) { const x = 8 + k * 2.55; b.as('wood').box('#b87a3e', x, 0.14, -14.6, 0.75, 0.12, 1.9, 0.03); b.as('cloth').box('#ffffff', x, 0.25, -14.75, 0.68, 0.12, 1.5, 0.05); b.box('#2f57b8', x, 0.45, -13.85, 0.68, 0.12, 0.75, 0.05, [0.75, 0, 0]); }
    b.as('steel').cyl('#dfe6ec', 8, 0.9, -17, 0.04, 0.05, 1.9, [0, 0, 0], 8); b.as('cloth'); for (let i = 0; i < 8; i++) b.add(new T.ConeGeometry(1.25, 0.5, 3, 1, true, i * PI / 4, PI / 4), i % 2 ? '#ffffff' : '#e23b2e', { p: [8, 1.95, -17] });
    b.as('iron').cyl('#6f7883', 8, 0.14, -19, 0.2, 0.26, 0.34); b.cyl('#8b949e', 8, 0.35, -19, 0.28, 0.28, 0.08); b.box('#6f7883', 8, 0.05, -20.1, 0.1, 0.08, 1.8, 0.02);
    // เครื่องยนต์ท้ายเรือสองข้าง เตี้ยกว่าดาดฟ้า เว้นกลางไว้ให้ตกน้ำ
    for (const x of [2.55, 3.55, 12.45, 13.45]) { b.as('gloss').box('#22304f', x, -0.42, 11.25, 0.62, 0.62, 0.85, 0.2); b.box('#ffffff', x, -0.36, 11.25, 0.64, 0.1, 0.87, 0.04); b.as('iron').box('#39414c', x, -1.1, 11.2, 0.22, 1, 0.42, 0.06); }
    // ม้านั่งข้างเตาแถวหน้า ปิดช่องที่ของขว้างแล้วตกน้ำ
    for (const k of [-1, 1]) { b.as('gloss').box('#ffffff', 8 + k * 7.95, 0.2, 1.05, 0.78, 0.5, 2.9, 0.08); b.box('#ffffff', 8 + k * 7.1, 0.2, 0, 0.9, 0.5, 0.95, 0.08); b.as('cloth').box('#2f57b8', 8 + k * 7.95, 0.5, 1.05, 0.7, 0.14, 2.8, 0.06); }
    // ราวเว้นช่องที่แถว 3 กับ 7 และช่วงท้ายเรือ ตกน้ำได้ตรงนั้น
    const L = [[[-0.5, -0.6], [-0.55, 1], [-0.58, 2.45]], [[-0.62, 3.6], [-0.66, 4.5], [-0.66, 5.5], [-0.62, 6.4]], [[-0.6, 7.6], [-0.55, 8.4], [0.4, 9.45]]], bow = []; for (let z = -1.2; z > BOW + 0.6; z -= 1.7) bow.push([8 - beam(z) * 0.985, z]); bow.push([8, BOW * 0.99]);
    for (const p of L) { rail(b, p); rail(b, p.map(([x, z]) => [16 - x, z])); } rail(b, bow, 0.55, sheer); rail(b, bow.map(([x, z]) => [16 - x, z]), 0.55, sheer);
    b.as('paint'); for (const x of [-0.4, 16.4]) for (const z of [3, 7]) for (let i = 0; i < 6; i++) b.box(i % 2 ? '#ffffff' : '#e23b2e', x, 0.012, z - 0.42 + i * 0.165, 0.16, 0.025, 0.165, 0.004);
    for (let i = 0; i < 26; i++) b.box(i % 2 ? '#ffffff' : '#e23b2e', 1.76 + i * 0.5, 0.012, 10.41, 0.5, 0.025, 0.14, 0.004);
    for (const k of [-1, 1]) { barrel(b, 8 + k * 6.05, -1.25); buoy(b, 8 + k * 8.75, 0.42, 5, [0, PI / 2, 0]); b.as('wood').box('#b87a3e', 8 + k * 5.25, 0.24, -0.95, 0.6, 0.5, 0.5, 0.04); b.as('leaf').ball('#7cc04e', 8 + k * 5.35, 0.58, -0.95, 0.2, 0.17, 0.2); b.as('wet').ball('#f0862a', 8 + k * 5.08, 0.55, -0.9, 0.09, 0.08, 0.2, [0.3, 0.5, 0]); }
    // ธงราวจากยอดเสาลงหัวเรือและลงมุมครัวสองข้าง
    b.as('cloth'); for (const [x1, y1, z1] of [[2.7, 2.5, -1.3], [13.3, 2.5, -1.3], [8, 2.2, BOW + 0.3]]) { const n = z1 < -5 ? 22 : 12; for (let i = 1; i < n; i++) { const q = i / n; b.add(new T.ConeGeometry(0.17, 0.32, 3), ['#e23b2e', '#ffffff', '#2f57b8', '#ffc93a'][i % 4], { p: [8 + (x1 - 8) * q, 6.6 + (y1 - 6.6) * q - Math.sin(q * PI) * 0.4, -6.2 + (z1 + 6.2) * q], r: [PI, z1 < -5 ? PI / 2 : 0, 0], s: [1, 1, 0.2] }); } }
  };
  // ทะเลคลื่นลม: ผืนน้ำยกตัวจริงใน vertex shader แล้ว fragment shader คิดผิวเอียงจากคลื่นชุดเดียวกันแต่ละเอียดกว่า
  // amp = ความแรง, m.R = ระยะจากลำเรือ, m.G = ใต้ท้องเรือ ท้องฟ้าใช้ฟังก์ชันเดียวกับเงาสะท้อนในน้ำ
  const NOISE = `float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y);}
    float fbm(vec2 p){float r=0.,a=.5;for(int i=0;i<5;i++){r+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return r;}`;
  const SKY = `uniform vec3 s,sun;uniform float gloom;const vec3 L=vec3(-.349,.778,.523);
    vec3 air(vec3 d){return mix(s,mix(vec3(.16,.44,.78),vec3(.20,.33,.46),gloom),pow(max(d.y,0.),.55));} // ฟ้าไม่มีเมฆ
    vec3 sky(vec3 d,float t){float y=max(d.y,0.);vec3 c=air(d);
      vec2 u=d.xz/(y+.16)*1.1+vec2(t*.012,0.);float f=fbm(u+fbm(u*1.7)*.5),k=smoothstep(mix(.52,.36,gloom),mix(.80,.66,gloom),f)*smoothstep(.02,.22,y);
      vec3 cl=mix(vec3(1.),mix(vec3(.74,.82,.90),vec3(.42,.50,.58),gloom),smoothstep(.45,.95,f)); c=mix(c,cl,k*.9);
      float g=max(0.,dot(d,L));return c+sun*(pow(g,900.)*3.+pow(g,24.)*.18)*(1.-gloom*.6);}`;
  CP.boatWater = function (tex, th, X, Z, cz) {
    const n = 250, g = new T.PlaneGeometry(2, 2, n, n).rotateX(-PI / 2), P = g.attributes.position, far = v => Math.sign(v) * (Math.abs(v) * 0.35 + Math.abs(v) ** 2.2 * 0.65) * 95; // ตาข่ายถี่ใกล้เรือ ห่างที่ขอบฟ้า
    for (let i = 0; i < P.count; i++) P.setXYZ(i, far(P.getX(i)), 0, far(P.getZ(i)));
    const isl = CP.islands(), [ix, iz, is] = isl.box, F = v => v.toFixed(1);
    // คลื่น 18 ชั้น เขียนเรียงออกมาพร้อมค่าคงที่ การ์ดจอจะได้ไม่ต้องคิดทิศและขนาดซ้ำทุกพิกเซล
    let octaves = ''; for (let i = 0, f = 0.27, a = 0.46, v = 0.95; i < 18; i++, f *= 1.31, a *= 0.73, v *= 1.145) {
      const g = 0.28 + Math.sin(i * 2.39 + 0.6) * Math.min(1.25, 0.35 + i * 0.16), n = k => k.toFixed(6);
      octaves += `${i === 9 ? 'if(N<=9)return r;' : ''}${i > 8 ? `if(${n(f)}*fw>=2.4)return r;` : ''}d=vec2(${n(Math.cos(g))},${n(Math.sin(g))});x=dot(d,p)*${n(f)}+t*${n(v)}+${n(i * 1.7)};e=${n(a)}*exp(1.6*(sin(x)-1.));q=e*1.6*cos(x);r+=vec3(e,q*${n(f)}*d*(1.-smoothstep(.7,2.4,${n(f)}*fw)));p-=d*q*.55;\n`;
    }
    const wave = `uniform float t,amp;uniform sampler2D m,il;
      float land(vec2 p){vec2 u=(p-vec2(${F(ix)},${F(iz)}))/${F(is)}+.5;return (u.x<0.||u.y<0.||u.x>1.||u.y>1.)?-6.:texture2D(il,u).r;} // ความสูงพื้นเกาะ ติดลบ = ใต้น้ำ
      // คลื่นยอดแหลมซ้อนกันหลายชั้น ลูกเล็กถูกลูกใหญ่ลากไปตามลม คืน (ความสูง, ความชัน x, ความชัน z) fw = ขนาดพิกเซลบนผิวน้ำ ใช้ตัดลูกที่เล็กเกินเห็น
      vec3 sea(vec2 p,int N,float fw){vec3 r=vec3(-.66,0.,0.);float x,e,q;vec2 d;p+=vec2(sin(p.y*.09+t*.12),cos(p.x*.08-t*.10))*2.;${octaves}
        return r;}
      vec2 hull(vec2 p){vec2 u=(p-vec2(8.,${cz.toFixed(1)}))/vec2(${X.toFixed(1)},${Z.toFixed(1)})+.5;return (u.x<0.||u.y<0.||u.x>1.||u.y>1.)?vec2(3.,0.):texture2D(m,u).rg*vec2(3.,1.);}
      float power(vec2 p,vec2 h){return amp*mix(.34,1.,smoothstep(.2,2.9,h.x))*(1.-h.y)*(1.-smoothstep(50.,94.,length(p-vec2(8.,-4.))))*mix(.08,1.,smoothstep(-.2,-4.5,land(p)));}`;
    const U = { t: { value: 0 }, amp: { value: 1.2 }, gloom: { value: 0 }, m: { value: tex }, il: { value: isl.map }, a: { value: new T.Color(th.sea[0]) }, b: { value: new T.Color(th.sea[1]) }, s: { value: new T.Color(th.sky) }, sun: { value: new T.Color(th.sun) }, rt: { value: null }, tm: { value: new T.Matrix4() }, on: { value: 0 } };
    const mat = new T.ShaderMaterial({
      uniforms: U,
      vertexShader: `varying vec3 w;varying vec2 q;${wave}
        void main(){q=position.xz+vec2(8.,5.);vec4 p=modelMatrix*vec4(position+vec3(0.,sea(q,9,0.).x*power(q,hull(q)),0.),1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `varying vec3 w;varying vec2 q;uniform vec3 a,b;${wave}${NOISE}${SKY}
        void main(){vec2 h=hull(q);float k=power(q,h),d=h.x,R=length(q-vec2(8.,-4.)),storm=gloom,fw=length(fwidth(q))*.7;vec3 e=sea(q,18,fw);
        vec3 N=normalize(vec3(-e.y*k,1.,-e.z*k)),V=normalize(cameraPosition-w); if(dot(N,V)<.02)N=normalize(N+V*.35);
        float nv=max(0.,dot(N,V)),cr=smoothstep(-.35,.75,e.x),fr=.02+.98*pow(1.-nv,5.); // cr = ใกล้ยอดคลื่นแค่ไหน
        vec3 deep=mix(a*.42,vec3(.012,.085,.14),storm*.75),shal=mix(b,b*vec3(.55,.78,.80),storm);
        vec3 body=mix(deep,a*mix(1.,.62,storm),cr*cr); body=mix(shal,body,smoothstep(0.,2.4,d)); float H=land(q);if(H>-4.8)H+=(fbm(q*1.3)-.5)*.35;float sh=smoothstep(-4.2,-.2,H); body=mix(body,b*1.05,sh*.85); body=mix(body,vec3(.80,.72,.50),smoothstep(-.75,.0,H)*.65); body*=.60+.55*max(0.,dot(N,L)); // เนื้อน้ำ
        float thru=pow(max(0.,dot(V,-normalize(vec3(L.x,-.25,L.z)))),2.)*.6+.35; body+=shal*thru*pow(cr,2.5)*(1.-nv*.6)*.75; // แสงลอดสันคลื่นบาง ๆ
        vec3 r=reflect(-V,N); r.y=abs(r.y)+.02; float cl=smoothstep(.03,.06,fr); r=normalize(r); vec3 c=mix(body,min(cl>0.?mix(air(r),sky(r,t),cl):air(r),vec3(1.6)),fr*.92); // มองก้มลงแทบไม่เห็นเงาเมฆในน้ำ ไม่ต้องคิดเมฆ
        float g=max(0.,dot(normalize(L+V),N)); c+=sun*((g>.99?pow(g,700.)*1.5*smoothstep(.35,.7,fbm(q*7.+t*.6)):0.)+pow(g,60.)*.16)*(1.-storm*.55);
        // ฟอง: ยอดคลื่นแตก คราบฟองลากตามลม และน้ำแตกข้างลำเรือ
        if(cr>.25||d<2.6||H>-2.8){ // นอกนี้ไม่มีฟองแน่นอน
        vec2 fp=q*vec2(.9,1.5)+vec2(-t*.35,t*.10)-e.yz*.6; float tx=fbm(fp*1.6),web=1.-smoothstep(.0,.13,abs(fbm(fp*1.1+7.)-.5)),fine=fbm(fp*6.);
        float top=smoothstep(mix(.92,.60,storm),mix(1.10,.92,storm),cr+(tx-.5)*.35),foam=top*smoothstep(.30,.62,fine+top*.25);
        foam+=web*smoothstep(.35,.60,fine)*mix(.10,.62,storm)*smoothstep(.25,.8,cr);
        float wd=mix(.22,.85,storm),ed=d+(tx-.5)*.5; foam+=(1.-smoothstep(wd*.4,wd,ed))*(.45+.55*smoothstep(.3,.55,fine))+web*(1.-smoothstep(.4,1.5+storm,d))*.55;
        if(H>-2.8){float br=smoothstep(.45,.95,sin(H*3.2+t*1.1+tx*3.)); foam+=(smoothstep(-2.6,-.5,H)*br*(.25+.75*web)+smoothstep(-.42,-.06,H+.12*sin(t*1.1)))*smoothstep(.25,.6,fine+.12);} // คลื่นม้วนเข้าหาด
        c=mix(c,vec3(.93,.97,1.)*mix(1.,.86,storm)*(.80+.25*max(0.,dot(N,L))),clamp(foam,0.,.97)*(1.-smoothstep(55.,92.,R)));}
        c=mix(c,s*mix(1.,.86,storm),smoothstep(50.,95.,R)); gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }`,
    });
    const o = new T.Mesh(g, mat); o.frustumCulled = false; o.renderOrder = 1; // วาดน้ำหลังเรือและเกาะ แล้วค่อยวาดฟ้า ส่วนที่ถูกบังจึงไม่ต้องคิดสี
    const dome = new T.Mesh(new T.SphereGeometry(10, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*mat3(modelMatrix)*position,1.);gl_Position=p.xyww;}', fragmentShader: `varying vec3 d;uniform float t;${NOISE}${SKY}void main(){gl_FragColor=vec4(sky(normalize(d),t)*mix(1.,.86,gloom),1.);
      #include <colorspace_fragment>
      }` })); dome.frustumCulled = false; dome.renderOrder = 3; o.add(dome); return o;
  };
  // ของที่อยู่กับทะเล ไม่เอียงไปกับเรือ
  CP.boatSea = function () { const g = new T.Group(); g.add(CP.islands().group); g.position.set(-8, 0, -5); return g; };
  // เรือเอียง: ตัวเรืออยู่กับที่ ทะเลกับกล้องหมุนรอบแทน ตำแหน่งในเกมและป้ายบนจอจึงใช้ค่าเดิมได้ คืนมุมที่กล้องต้องหมุน
  CP.boatRock = function (sea, w, t, on) {
    const l = on && w ? CP.tilt(w) : null, W = CP.MAPS.find(m => m.wave).wave, a = on ? (l ? l.dir * l.k * W.deg * PI / 180 : 0) + Math.sin(t * 0.8) * 0.012 : 0;
    sea.rotation.z = a; sea.position.y = -1 - Math.tan(Math.abs(a)) * 8.4;
    const storm = l ? (l.k > 0 ? 1 : l.warn >= 1 ? 0.75 : l.warn * 0.75) : 0, u = sea.material.uniforms.amp, want = (calm.matches ? 0.8 : 1.35) + storm * (calm.matches ? 0.5 : 1.75), G = sea.material.uniforms.gloom; u.value += (want - u.value) * 0.03; G.value += (storm - G.value) * 0.03; // ทะเลเริ่มแรงตั้งแต่ช่วงเตือน
    return a * (1 - (calm.matches ? 0.7 : W.cam));
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
}
