// โมเดล 3D ทั้งหมดปั้นจากรูปทรงพื้นฐาน แล้วรวมเป็น mesh เดียวต่อชิ้นเพื่อให้วาดเร็ว
globalThis.CP = globalThis.CP || {};
{
  const T = THREE, col = new T.Color();

  // วัสดุ: [roughness, metalness, ลาย] ลาย 0=เรียบ 1=ไม้ 4=พื้นไม้กระดาน 6=หิน 7=น้ำแข็ง 8=ทราย/หิมะ 9=ใบไม้ 10=กระเบื้อง 11=ของเหลว 12=ผิวฉ่ำ 13=เนื้อ 14=อบ/ทอด 15=แป้ง/ข้าว/เส้น 16=ขนมปัง ลาย 10 ขึ้นไปมีผลเฉพาะวัสดุอาหาร (ไม้ +0/+1/+2 = เสี้ยนตามแกน x/z/y)
  const MAT = {
    plain: [0.62, 0, 0], paint: [0.42, 0, 0], cloth: [0.95, 0, 17], leaf: [0.55, 0, 9], gloss: [0.07, 0, 11], china: [0.16, 0, 10],
    iron: [0.42, 0.75, 0], steel: [0.28, 0.9, 0], brushed: [0.36, 0.45, 0], enamel: [0.32, 0.25, 0], glow: [0.5, 0, 28],
    wood: [0.66, 0, 1], deck: [0.7, 0, 4], stone: [0.3, 0, 6], ice: [0.16, 0, 7], sand: [0.95, 0, 8],
    wet: [0.2, 0, 12], juicy: [0.43, 0, 13], baked: [0.43, 0, 14], grain: [0.92, 0, 15], pasta: [0.9, 0, 15], bread: [0.9, 0, 16], char: [0.95, 0, 0],
    plaster: [0.88, 0, 21], marble: [0.16, 0, 22], grit: [0.82, 0, 20], slab: [0.8, 0, 19], lawn: [0.95, 0, 23], soil: [0.98, 0, 29], bark: [0.95, 0, 24], pebble: [0.85, 0, 25], tiles: [0.8, 0, 26], bricks: [0.88, 0, 27], lamp: [0.5, 0, 28], sky: [0.12, 0, 30], mirror: [0.05, 0.92, 0], // ลาย 19 ขึ้นไปใช้เฉพาะฉากร้าน (js/real.js)
    // juicy = เนื้อ/กุ้งสุก, baked = ของทอด, grain = ข้าว/แป้ง, pasta = เส้น, bread = ขนมปัง/ขอบพิซซ่า
  };
  const LITE = CP.LITE = matchMedia('(pointer: coarse)').matches; // มือถือ/แท็บเล็ต
  // เงาซอกและความต่างของสีต่อจุด ใช้กับชิ้นส่วนอาหารก่อนรวมเป็นโมเดลเดียว คืนสี r,g,b เรียงตามจุด
  // toast = 0-1 ไล่สีเกรียมทองที่ขอบบนและส่วนนูนสุดของชิ้น ให้ดูเพิ่งออกจากเตา
  // ao = มืดลงเท่าไรที่ก้นชิ้น, core = มืดเพิ่มเมื่ออยู่ต่ำใกล้กลางจาน, jitter = สีแกว่ง +-เท่าไร
  const hash3 = (x, y, z) => { const v = Math.sin(Math.round(x * 500) * 12.9898 + Math.round(y * 500) * 78.233 + Math.round(z * 500) * 37.719) * 43758.5453; return v - Math.floor(v); };
  function applyProceduralVertexShading(geometry, baseColor, { ao = 0.14, core = 0.04, jitter = 0.04, toast = 0 } = {}) {
    const P = geometry.attributes.position, N = geometry.attributes.normal, out = new Float32Array(P.count * 3); geometry.computeBoundingBox(); const { min, max } = geometry.boundingBox, h = Math.max(1e-4, max.y - min.y), flat = Math.min(1, h / 0.05); // แผ่นบางไม่ต้องไล่เงา
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), t = (y - min.y) / h, up = 1 - t * t * (3 - 2 * t), low = Math.max(0, 1 - y / 0.16) * Math.max(0, 1 - Math.hypot(x, z) / 0.28);
      const k = 1 - Math.min(0.18, ao * flat * (up * 0.75 + Math.max(0, -N.getY(i)) * 0.25) + core * low), a = 1 + (hash3(x, y, z) - 0.5) * 2 * jitter, w = (hash3(z, x, y) - 0.5) * jitter; // w = อุ่น/เย็นเล็กน้อย
      col.set(typeof baseColor === 'function' ? baseColor(x, y, z, i) : baseColor); const s = 1 - k; out[i * 3] = Math.min(1, col.r * (1 - s * 0.8) * (a + w)); out[i * 3 + 1] = Math.min(1, col.g * k * a); out[i * 3 + 2] = Math.min(1, col.b * (1 - s * 1.15) * (a - w)); // เงาออกโทนอุ่น
      if (toast) { const g = Math.max(0, (t - 0.45) / 0.55), q = toast * g * g * (3 - 2 * g) * (0.35 + 0.65 * Math.max(0, N.getY(i))) * (0.72 + 0.28 * Math.sin(x * 41 + z * 29) * Math.cos(z * 37 - x * 17)); out[i * 3] *= 1 - 0.3 * q; out[i * 3 + 1] *= 1 - 0.54 * q; out[i * 3 + 2] *= 1 - 0.8 * q; }
    }
    return out;
  }
  // เงาซอกระหว่างชิ้น: ทำแผนที่ความสูงของทั้งจาน แล้วจุดที่มีของสูงกว่าล้อมรอบจะมืดลง
  function crevice(b) {
    const n = 56, w = 0.9, H = new Float32Array(n * n), { p, c } = b, at = v => Math.max(0, Math.min(n - 1, ((v / w + 0.5) * n) | 0));
    for (let i = 0; i < p.length; i += 3) { const k = at(p[i + 2]) * n + at(p[i]); if (p[i + 1] > H[k]) H[k] = p[i + 1]; }
    for (let i = 0; i < p.length; i += 3) {
      let o = 0; for (let k = 0; k < 16; k++) { const a = k * 2.4, r = 0.022 + (k % 4) * 0.018, h = H[at(p[i + 2] + Math.sin(a) * r) * n + at(p[i] + Math.cos(a) * r)] - p[i + 1]; o += Math.max(0, Math.min(1, (h - 0.012) / (r * 1.6))); }
      o = o / 16 * 0.42; c[i] *= 1 - o * 0.8; c[i + 1] *= 1 - o; c[i + 2] *= 1 - o * 1.1;
    }
    return b;
  }
  CP.applyProceduralVertexShading = applyProceduralVertexShading;
  // ความเกรียมของเมนูอบ/ย่าง/นึ่ง [แรงแค่ไหน, ลายวัสดุที่โดน] ของนึ่งให้แค่อุ่นบาง ๆ
  const TOAST = { pizza: [0.75, 16], shrimppizza: [0.75, 16], eggtart: [0.8, 16], mooping: [0.6, 13], grillfish: [0.7, 14], grillsquid: [0.55, 13], baopork: [0.14, 15], hakao: [0.12, 15] };
  let brown = null, food = false, far = false; // far = ของในลัง เห็นเล็ก ไม่ต้องใช้ลูกกลมละเอียด
  // food: true = กำลังปั้นอาหาร
  let low = false; // true = ปั้นแบบหยาบ ใช้เป็นตัวแทนตอนวาดเงาและภาพสะท้อน
  class Builder {
    constructor() { this.i = []; this.p = []; this.n = []; this.c = []; this.m = []; this.mat = MAT.plain; this.dir = 0; this.k = 0; }
    as(name, dir = 0) { this.mat = MAT[name]; this.dir = dir; return this; } // ใช้กับทุกชิ้นที่ปั้นต่อจากนี้
    // color เป็น '#hex' หรือฟังก์ชัน (x,y,z) => '#hex' สำหรับลาย
    add(geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = 1 } = {}) {
      if (low && (geo === BALL || geo === FINE)) geo = LOBALL; const g = geo.clone(), at = this.p.length / 3; if (g.index) for (const v of g.index.array) this.i.push(at + v); else for (let k = 0; k < g.attributes.position.count; k++) this.i.push(at + k);
      const sc = typeof s === 'number' ? [s, s, s] : s;
      g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(...sc)));
      const P = g.attributes.position, N = g.attributes.normal, [ro, me, ki] = this.mat, seed = (this.k++ * 0.618) % 1, C = food ? applyProceduralVertexShading(g, color, ki === 10 ? { ao: 0.07, core: 0, jitter: 0.008 } : ki === 11 ? { ao: 0.1, core: 0, jitter: 0.015 } : { toast: brown && brown[1] === ki ? brown[0] : 0 }) : null;
      for (let i = 0; i < P.count; i++) {
        this.m.push(ro, me, ki && ki < 6 ? ki + this.dir : ki, seed); this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i));
        if (C) { this.c.push(C[i * 3], C[i * 3 + 1], C[i * 3 + 2]); continue; }
        col.set(typeof color === 'function' ? color(P.getX(i), P.getY(i), P.getZ(i), i) : color);
        this.c.push(col.r, col.g, col.b);
      }
      return this;
    }
    ball(color, x, y, z, rx, ry = rx, rz = rx, r) { return this.add(Math.max(rx, ry, rz) < 0.1 ? (food && !far && Math.max(rx, ry, rz) > 0.03 ? MIDI : TINY) : food && !far && Math.max(rx, ry, rz) >= 0.15 ? FINE : BALL, color, { p: [x, y, z], s: [rx, ry, rz], r }); }
    box(color, x, y, z, w, h, d, rad = 0.05, r) {
      const keep = this.dir; if (this.mat === MAT.wood) this.dir = w >= d && w >= h ? 0 : d >= h ? 1 : 2; // เสี้ยนไม้วิ่งตามด้านยาว
      this.add(rbox(w, h, d, rad), color, { p: [x, y, z], r }); this.dir = keep; return this;
    }
    cyl(color, x, y, z, r1, r2, h, r, seg = 18) { return this.add(new T.CylinderGeometry(r1, r2, h, low ? Math.min(8, seg) : food && seg > 14 ? 48 : seg), color, { p: [x, y, z], r }); }
    merge(b, x = 0, y = 0, z = 0, s = 1) {
      const at = this.p.length / 3; for (const v of b.i) this.i.push(at + v);
      for (let i = 0; i < b.p.length; i += 3) this.p.push(b.p[i] * s + x, b.p[i + 1] * s + y, b.p[i + 2] * s + z);
      for (const v of b.n) this.n.push(v); for (const v of b.c) this.c.push(v); for (const v of b.m) this.m.push(v); if (b.glass) this.clear().merge(b.glass, x, y, z, s); return this;
    }
    clear() { return this.glass = this.glass || new Builder().as('gloss'); } // ส่วนที่เป็นแก้วใส
    turn(rx, ry, rz) { // หมุนทั้งก้อน
      const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)), v = new T.Vector3();
      for (const a of [this.p, this.n]) for (let i = 0; i < a.length; i += 3) { v.set(a[i], a[i + 1], a[i + 2]).applyMatrix4(m); a[i] = v.x; a[i + 1] = v.y; a[i + 2] = v.z; }
      return this;
    }
    // ตัดสามเหลี่ยมที่คว่ำหน้าลงทิ้ง กล้องอยู่เหนือพื้นเสมอจึงไม่มีทางเห็น
    cull() {
      const { p, i } = this, out = [];
      for (let k = 0; k < i.length; k += 3) {
        const a = i[k] * 3, b = i[k + 1] * 3, c = i[k + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        if (p[a + 1] < 1.2 && ny < -0.35 * Math.hypot(nx, ny, nz)) continue; out.push(i[k], i[k + 1], i[k + 2]);
      }
      this.i = out; return this;
    }
    geo() {
      const g = new T.BufferGeometry(); g.setIndex(this.i);
      g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
      g.setAttribute('aMat', new T.Float32BufferAttribute(this.m, 4)); if (this.glass) g.userData.glass = this.glass.geo(); // ชิ้นใส วาดแยกด้วย CP.glass
      return g;
    }
  }
  const BALL = new T.SphereGeometry(1, 16, 12), TINY = new T.SphereGeometry(1, 8, 6), MIDI = new T.SphereGeometry(1, 14, 10), FINE = new T.SphereGeometry(1, 28, 20), LOBALL = new T.SphereGeometry(1, 8, 6);
  function rbox(w, h, d, r) {
    if (low) return new T.BoxGeometry(w, h, d);
    const q = Math.min(r, w / 2, h / 2, d / 2); if (!food && q <= 0.06 && (q <= 0.012 || Math.max(w, h, d) < 0.95)) return bevel(w, h, d, r); // แผ่นพื้นกับหน้าเคาน์เตอร์ใช้แบบละเอียด รอยต่อจึงนุ่มเท่าเดิม
    const n = 3, g = new T.BoxGeometry(1, 1, 1, n, n, n), P = g.attributes.position, N = g.attributes.normal;
    r = Math.min(r, w / 2, h / 2, d / 2);
    const v = new T.Vector3(), half = 0.5 / n, b = [w / 2 - r, h / 2 - r, d / 2 - r];
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); const s = [Math.sign(v.x), Math.sign(v.y), Math.sign(v.z)];
      v.set(v.x - s[0] * half, v.y - s[1] * half, v.z - s[2] * half).normalize();
      P.setXYZ(i, b[0] * s[0] + v.x * r, b[1] * s[1] + v.y * r, b[2] * s[2] + v.z * r); N.setXYZ(i, v.x, v.y, v.z);
    }
    return g;
  }
  // กล่องลบมุมแบบเบา 44 สามเหลี่ยมแทน 108: หน้าเรียบ 6 ขอบเฉียง 12 มุม 8 ทิศผิวไล่ต่อกันจึงดูมนเหมือนเดิม ขอบต่างจากแบบละเอียดไม่ถึงหนึ่งพิกเซล
  const BEV = (() => { // จุดที่ = มุม (0-7) x 3 + แกนของหน้าที่จุดนั้นอยู่
    const S = [...Array(8)].map((_, c) => [c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1]), ix = [], P = (c, a) => S[c].map((s, k) => s * (k === a ? 1.3 : 1)), out = (...q) => { // หันสามเหลี่ยมออกนอกเสมอ
      const [a, b, c] = q.map(v => P(v / 3 | 0, v % 3)), u = b.map((v, i) => v - a[i]), v = c.map((w, i) => w - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; ix.push(...n[0] * a[0] + n[1] * a[1] + n[2] * a[2] + n[0] * b[0] + n[1] * b[1] + n[2] * b[2] > 0 ? q : [q[0], q[2], q[1]]);
    };
    for (let a = 0; a < 3; a++) { const b = 1 << (a + 1) % 3, c = 1 << (a + 2) % 3; for (const s of [0, 1 << a]) { const v = [s, s | b, s | b | c, s | c].map(k => k * 3 + a); out(v[0], v[1], v[2]); out(v[0], v[2], v[3]); } } // หน้า
    for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3; for (const i of [0, 1 << a]) for (const j of [0, 1 << b]) { const p = i | j, q = p | 1 << c; out(p * 3 + a, q * 3 + a, q * 3 + b); out(p * 3 + a, q * 3 + b, p * 3 + b); } } // ขอบ
    for (let c = 0; c < 8; c++) out(c * 3, c * 3 + 1, c * 3 + 2); return { S, ix };
  })();
  function bevel(w, h, d, r) {
    r = Math.min(r, w / 2, h / 2, d / 2); const b = [w / 2 - r, h / 2 - r, d / 2 - r], P = [], N = [], g = new T.BufferGeometry();
    for (const s of BEV.S) for (let a = 0; a < 3; a++) for (let k = 0; k < 3; k++) { P.push(s[k] * (b[k] + (k === a ? r : 0))); N.push(k === a ? s[k] : 0); }
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(BEV.ix); return g;
  }
  const VIVID = 'float lu=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)); diffuseColor.rgb=max(mix(vec3(lu),diffuseColor.rgb,1.22),0.);'; // ชดเชยสีที่ tone mapping ดึงให้ซีด
  const detail = CP.detail = { value: 1 }, sss = CP.sss = { value: new T.Color('#fff') };
  // ลายผิวอาหาร วาดในโค้ดเป็น CanvasTexture 256x256 ต่อขอบได้: R = คลื่นนุ่ม, G = เม็ดละเอียด, B = เส้นใย
  function foodTexture() {
    const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n), R = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
    const noise = (u, v, fx, fy, s) => { const x = u * fx, y = v * fy, i = Math.floor(x), j = Math.floor(y), e = q => q * q * (3 - 2 * q), a = e(x - i), b = e(y - j), h = (p, q) => R((p + fx) % fx, (q + fy) % fy, s); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, k = (y * n + x) * 4; im.data[k] = 255 * (noise(u, v, 4, 4, 1) * 0.65 + noise(u, v, 9, 9, 2) * 0.35); im.data[k + 1] = 255 * (noise(u, v, 24, 24, 3) * 0.6 + noise(u, v, 57, 57, 4) * 0.4); im.data[k + 2] = 255 * (noise(u, v, 3, 40, 5) * 0.6 + noise(u, v, 7, 90, 6) * 0.4); im.data[k + 3] = 255; }
    g.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
  }
  let foodTex = null;
  // eat = วัสดุอาหาร (MeshPhysicalMaterial มีชั้นเคลือบใส) ใช้ shader ชุดเดียวกับฉาก แต่ละจุดเลือกความฉ่ำจาก aMat
  // cook = [สุกแค่ไหน, ใกล้ไหม้แค่ไหน] ของที่อยู่บนเตามีวัสดุของตัวเอง นอกนั้นใช้ solid ร่วมกัน
  function makeSolid(cook = { value: new T.Vector2() }, tint = { value: new T.Color() }, eat = false, wear = false) {
  const solid = wear ? new T.MeshPhysicalMaterial({ vertexColors: true, sheen: 0.5, sheenRoughness: 0.8, sheenColor: '#ffffff' }) : eat ? new T.MeshPhysicalMaterial({ vertexColors: true, clearcoat: 1, clearcoatRoughness: 0.1 }) : new T.MeshStandardMaterial({ vertexColors: true });
  if (eat) { solid.defines = { ...solid.defines, FOOD: '' }; foodTex = foodTex || foodTexture(); }
  // พื้นผิวคำนวณสดใน shader: สี ความเงา และรอยนูนมาจากลายเดียวกัน (ไม่ใช้ไฟล์ภาพ จึงเปิดจาก file:// ได้)
  solid.onBeforeCompile = s => {
    s.uniforms.uDetail = detail; s.uniforms.uSss = sss; s.uniforms.uCook = cook; s.uniforms.uTint = tint; if (eat) s.uniforms.uFood = { value: foodTex };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMat; varying vec4 vMat; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat=aMat; vP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vMat; varying vec3 vP; uniform float uDetail; uniform vec3 uSss; uniform vec2 uCook; uniform vec3 uTint;
      float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      #ifdef FOOD
      uniform sampler2D uFood; float sheen=0.;
      // ชั้นเคลือบใสของแต่ละวัสดุ: x = ความหนา, y = ความด้าน
      vec2 coat(){ int k=int(vMat.z+.5); return k==10?vec2(.85,.12):k==11?vec2(1.,.04):k==12?vec2(.75,.14):k==13?vec2(.25,.24):k==14?vec2(.25,.34):k==9?vec2(.15,.4):vec2(0.,.5); }
      vec3 edible(int k){
        vec2 u=vP.xz+vP.y*vec2(.7,.4)+vMat.w*.37; vec3 a=texture2D(uFood,u*3.).rgb,b=texture2D(uFood,mat2(.8,.6,-.6,.8)*u*4.3+.3).rgb;
        if(k==10||k==17) return vec3(1.,0.,.02);
        if(k==11){ sheen=smoothstep(.56,.74,a.r)*(.7+.3*b.r); return vec3(.97+.06*a.r,a.r*.013+b.r*.005,0.); }
        if(k==12) return vec3(.94+.12*a.r,a.r*.004+b.g*.0006,(b.g-.5)*.1);
        if(k==13) return vec3(.93+.14*b.g,b.g*.0014+a.r*.002,(b.b-.5)*.1);
        if(k==14||k==16) return vec3(.86+.28*mix(a.r,b.g,.4),b.g*.0016+a.r*.004,(b.g-.5)*.1);
        if(k==15) return vec3(.97+.06*b.r,b.g*.0011+a.r*.002,(b.g-.5)*.06);
        return vec3(.96+.08*b.r,a.r*.002+b.g*.0008,(b.g-.5)*.12);
      }
      #endif
      // x = ความสว่าง, y = ความสูง (หน่วยโลก), z = บวกเพิ่ม roughness
      vec3 surface(){
        int k=int(vMat.z+.5); if(k==0||uDetail<.5) return vec3(1.,0.,0.);
        #ifdef FOOD
        if(k>8) return edible(k);
        #endif
        if(k>8) return vec3(1.,0.,0.);
        if(k<6){
          int d=k>3?k-4:k-1; vec3 q=d==0?vP.xyz:d==1?vP.zyx:vP.yxz; // q.x = ตามเสี้ยน
          float ac=q.z+q.y*.83, sd=vMat.w*37., gap=0.;
          if(k>3){float b=q.z*3.+.5,i=floor(b),e=abs(fract(b)-.5); sd=h2(vec2(i,floor(q.x+.5)))*37.; gap=smoothstep(.44,.49,e);}
          float g=vn(vec2(q.x*1.3+sd,ac*11.+sd)), f=vn(vec2(q.x*4.+sd,ac*46.)), fade=1.-smoothstep(.25,.9,fwidth(ac)*46.);
          f=mix(.5,f,fade); float l=.80+.26*g+.14*f+.1*(fract(sd)-.5);
          return vec3(l*(k>3?.86:1.)*(1.-.42*gap),(g*.004+f*.003)-gap*.012,(.5-g)*.22+gap*.2
          #ifdef FOOD
          +.12
          #endif
          );
        }
        vec2 u=vP.xz+vP.y*vec2(.7,.4);
        if(k==6){float a=vn(u*4.),b=smoothstep(.7,.86,vn(u*34.)); return vec3(.95+.08*a-.1*b,0.,(a-.5)*.16+b*.1);}
        if(k==7){float a=vn(u*1.7),b=vn(u*5.+9.),c=1.-smoothstep(0.,.035,abs(vn(u*1.3+4.)-.5)); return vec3(.93+.1*a+.12*c,b*.006-c*.006,smoothstep(.5,.85,a*.6+b*.4)*.5+c*.25);}
        float a=vn(u*3.),b=vn(u*22.); return vec3(.93+.07*a+.06*b,a*.03+b*.005,0.);
      }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 sf=surface(); float ch=0.; diffuseColor.rgb*=sf.x;\n        if(uCook.x+uCook.y>0.){ // สุกจากด้านล่างขึ้นบน แล้วเกรียมเป็นปื้นลามจนทั่ว\n          float n=vn(vP.xz*11.+vP.y*5.)*.65+vn(vP.xz*34.+vP.y*9.)*.35;\n          diffuseColor.rgb=mix(diffuseColor.rgb,uTint*(.8+.4*n),smoothstep(0.,.55,uCook.x*1.5-vP.y*2.2-n*.35)*.85);\n          ch=smoothstep(0.,.22,uCook.y*1.1-n*.95+.24*smoothstep(0.,.25,uCook.y))*step(.001,uCook.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.014,.011),ch*.93); }\n         if(vMat.z>3.5&&vMat.z<5.5) diffuseColor.rgb*=vec3(1.04,.9,.8);' + (eat ? VIVID.replace('1.22', '1.08') : VIVID))
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vMat.x+sf.z+ch*.6,.05,1.);')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        #ifdef FOOD
        reflectedLight.directSpecular+=directionalLights[0].color*sheen*max(0.,dot(normal,directionalLights[0].direction))*.055; // เงาวาวเป็นหย่อมบนผิวน้ำ
        #endif
        if(((vMat.z>6.5&&vMat.z<9.5)
        #ifdef FOOD
        ||vMat.z>11.5
        #endif
        )&&uDetail>.5){ // subsurface scattering แบบประมาณ: แสงซึมเลยขอบเงา และทะลุใบไม้จากด้านหลัง
          float nl=dot(normal,directionalLights[0].direction), wr=max(0.,(nl+.7)/1.7)-max(0.,nl);
          reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*(vMat.z>8.5&&vMat.z<9.5?vec3(.75,.8,.2)*max(0.,.35-nl)*.3:uSss*wr*.22);
        }
        #endif`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMat.y;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if(vMat.z>.5&&uDetail>.5
        #ifndef FOOD
        &&vMat.z<8.5
        #endif
        ){ vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx); float dt=dot(sx,r1)*faceDirection;
          vec3 gr=sign(dt)*(dFdx(sf.y)*r1+dFdy(sf.y)*r2); normal=normalize(max(abs(dt),1e-9)*normal-gr); }`);
    if (wear) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.sheenColor=vMat.z>16.5?sheenColor*mix(diffuseColor.rgb,vec3(1.),.3):vec3(0.);'); // เฉพาะเนื้อผ้า แว่นกับกระดุมไม่ฟู
    if (eat) s.fragmentShader = s.fragmentShader.replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\n#ifdef USE_CLEARCOAT\nif(vMat.z>10.5&&vMat.z<12.5) clearcoatNormal=normal;\n#endif').replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#if defined(RE_IndirectSpecular)\nif(vMat.z>10.5&&vMat.z<11.5){ radiance*=1.6;\n#ifdef USE_CLEARCOAT\nclearcoatRadiance*=1.6;\n#endif\n}\n#endif').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nvec2 cc=coat(); material.clearcoat=cc.x*(1.-ch)*uDetail*smoothstep(.02,.4,abs(dot(normal,normalize(vViewPosition)))); material.clearcoatRoughness=max(cc.y,.04);\n#endif');
  };
  return solid;
  }
  const solid = CP.solid = makeSolid(), edible = CP.edible = makeSolid(undefined, undefined, true), fabric = CP.fabric = makeSolid(undefined, undefined, false, true), skin = CP.skinOf = key => /^(wear|part):/.test(key) ? fabric : edible; // skinOf = วัสดุของโมเดลตามคีย์
  // แก้วใส: ตรงกลางใส ขอบเข้ม และแสงสะท้อนทึบกว่าเนื้อแก้ว
  const glass = CP.glass = new T.MeshPhysicalMaterial({ color: '#eaf8fc', roughness: 0.04, transparent: true, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.5 });
  glass.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float gf=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.2); diffuseColor.a=clamp(.1+.5*gf+dot(totalSpecular,vec3(.5)),0.,.92);\n#include <opaque_fragment>'); };
  const pane = g => { const m = new T.Mesh(g, glass); m.renderOrder = 1; m.receiveShadow = false; return m; };
  CP.split = function (g, k) { // แบ่งรูปร่างใหญ่เป็น k x k ผืนใช้จุดชุดเดียวกัน ผืนที่อยู่นอกจอจึงไม่ถูกวาด
    if (k < 2) return [g]; const P = g.attributes.position, I = g.index.array, L = {}; g.computeBoundingBox(); const { min, max } = g.boundingBox, cell = (v, a) => Math.min(k - 1, (v - min[a]) / (max[a] - min[a]) * k | 0);
    for (let i = 0; i < I.length; i += 3) { const q = cell(P.getX(I[i]), 'x') * k + cell(P.getZ(I[i]), 'z'); (L[q] = L[q] || []).push(I[i], I[i + 1], I[i + 2]); }
    return Object.values(L).map(ix => { const o = new T.BufferGeometry(), b = new T.Box3(), v = new T.Vector3(); for (const n in g.attributes) o.setAttribute(n, g.attributes[n]); o.setIndex(ix); for (const i of ix) b.expandByPoint(v.fromBufferAttribute(P, i)); o.boundingBox = b; o.boundingSphere = b.getBoundingSphere(new T.Sphere()); return o; });
  };
  const mesh = (b, shadow = true) => { const m = new T.Mesh(b.geo ? b.geo() : b, solid); m.castShadow = shadow; m.receiveShadow = true; if (m.geometry.userData.glass) m.add(pane(m.geometry.userData.glass)); return m; };

  const ghost = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); // วาดแต่เงา
  const tube = (pts, r, seg = 24) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), seg, r, 10);

  const wave = (v, f, w) => Math.abs(Math.sin(v * f)) < w;
  /* ---------- ตัวละครอยู่ใน js/animals.js เหลือไว้แค่ดาวเวียนหัว ---------- */
  CP.dizzyStars = () => { const b = new Builder(); for (let i = 0; i < 4; i++) star(b, Math.cos(i * 1.57) * 0.5, 0, Math.sin(i * 1.57) * 0.5, 0.12); const m = mesh(b, false); m.position.y = 1.85; m.visible = false; return m; };
  const starShape = (() => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 0.45 : 1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return new T.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }); })();
  function star(b, x, y, z, s) { b.add(starShape, '#ffd93b', { p: [x, y, z], s }); }

  /* ---------- อาหาร (ขนาดราว 0.5 หน่วย ฐานอยู่ที่ y=0) ---------- */
  const PI2 = Math.PI * 2, clamp1 = t => Math.max(0, Math.min(1, t)), smooth = (a, b, t) => { t = clamp1((t - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mixC = (a, b, t) => new T.Color(a).lerp(new T.Color(b), clamp1(t));
  const n3 = (x, y, z) => { // noise นุ่ม 0..1
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), e = q => q * q * (3 - 2 * q), a = e(x - i), b = e(y - j), c = e(z - k), h = (p, q, r) => { const v = Math.sin((i + p) * 127.1 + (j + q) * 311.7 + (k + r) * 74.7) * 43758.5453; return v - Math.floor(v); }, L = (p, q, t) => p + (q - p) * t;
    return L(L(L(h(0, 0, 0), h(1, 0, 0), a), L(h(0, 1, 0), h(1, 1, 0), a), b), L(L(h(0, 0, 1), h(1, 0, 1), a), L(h(0, 1, 1), h(1, 1, 1), a), b), c);
  };
  // ผิวโค้งจากสูตร f(u,v) => [x,y,z,สี] วาดลายละเอียดลงบนจุดโดยตรง
  // th = แผ่นบางสองหน้า, c = จุดข้างใน ใช้หันผิวออกด้านนอก, ของในลังและเงาใช้ตาข่ายหยาบลงเอง
  Builder.prototype.skin = function (nu, nv, f, { th = 0, c = null, p, r, s } = {}) {
    if (far && th && nu * nv > 400) { nu >>= 1; nv >>= 1; } // ใบผักในลังเห็นเล็กและซ้อนกันหลายชั้น ลดความถี่ตาข่ายลง
    const k = low ? 0.3 : far ? 0.5 : 1, U = Math.max(3, Math.round(nu * k)), V = Math.max(1, Math.round(nv * k)), P = [], C = [], I = [], W = U + 1;
    for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { const q = f(i / U, j / V); P.push(q[0], q[1], q[2]); C.push(q[3]); }
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * W + i; I.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal.array;
    const sum = {}, key = i => Math.round(P[i * 3] * 5e3) + ',' + Math.round(P[i * 3 + 1] * 5e3) + ',' + Math.round(P[i * 3 + 2] * 5e3); // เชื่อมตะเข็บให้เรียบ
    for (let i = 0; i < C.length; i++) { const q = sum[key(i)] = sum[key(i)] || [0, 0, 0]; for (let a = 0; a < 3; a++) q[a] += N[i * 3 + a]; }
    for (let i = 0; i < C.length; i++) { const q = sum[key(i)], l = Math.hypot(...q); if (l > 1e-3) for (let a = 0; a < 3; a++) N[i * 3 + a] = q[a] / l; }
    if (th) {
      const n = C.length, P2 = [], N2 = []; for (const d of [1, -1]) for (let i = 0; i < n * 3; i++) { P2.push(P[i] + N[i] * d * th / 2); N2.push(N[i] * d); }
      const m = I.length; for (let i = 0; i < m; i += 3) I.push(I[i] + n, I[i + 2] + n, I[i + 1] + n);
      g.setAttribute('position', new T.Float32BufferAttribute(P2, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N2, 3)); g.setIndex(I); C.push(...C);
    } else {
      const o = c || [0, 1, 2].map(a => { let q = 0; for (let i = a; i < P.length; i += 3) q += P[i]; return q / C.length; }); let d = 0; for (let i = 0; i < P.length; i++) d += N[i] * (P[i] - o[i % 3]);
      if (d < 0) { for (let i = 0; i < N.length; i++) N[i] *= -1; for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } g.setIndex(I); }
    }
    return this.add(g, (x, y, z, i) => C[i], { p, r, s });
  };
  // ลูกกลมที่บีบรูปได้: q(ทิศ x,y,z) => [คูณรัศมี, สี]
  Builder.prototype.blob = function (nu, nv, rx, ry, rz, q, o) { return this.skin(nu, nv, (u, v) => { const a = u * PI2, h = v * Math.PI, x = Math.sin(h) * Math.cos(a), y = Math.cos(h), z = Math.sin(h) * Math.sin(a), [k, c] = q(x, y, z); return [x * rx * k, y * ry * k, z * rz * k, c]; }, o); };
  // เส้นหรือหนวดที่เรียวได้: R(t) = รัศมี, C(t, มุม) = สี
  Builder.prototype.rope = function (pts, R, C, seg = 30, round = 10, o) {
    const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n = Math.max(4, Math.round(seg * (low ? 0.3 : far ? 0.5 : 1))), F = cv.computeFrenetFrames(n), P = cv.getPoints(n);
    return this.skin(round, seg, (u, v) => { const i = Math.min(n, Math.round(v * n)), a = u * PI2, r = R(v), N = F.normals[i], B = F.binormals[i], cs = Math.cos(a) * r, sn = Math.sin(a) * r; return [P[i].x + N.x * cs + B.x * sn, P[i].y + N.y * cs + B.y * sn, P[i].z + N.z * cs + B.z * sn, typeof C === 'function' ? C(v, u) : C]; }, { ...o, c: null });
  };
  // แผ่นหั่น/ก้อนแบน: O(มุม) = ขอบนอก, Y(r,มุม) = ความสูงผิวบน, C(r,มุม,ข้าง) = สี (ข้าง 0 = ผิวบน, 1 = ก้น)
  Builder.prototype.slab = function (nu, nv, h, O, Y, C, o) {
    const side = 0.2; return this.skin(nu, nv, (u, v) => { const a = u * PI2, R = O(a), k = (1 - v) / (1 - side); if (v >= side) { const r = clamp1(k); return [Math.cos(a) * R * r, h + Y(r, a) - 0.12 * h * smooth(0.9, 1, r), Math.sin(a) * R * r, C(r, a, 0)]; } const t = 1 - v / side, y = h * 0.88 * (1 - t); return [Math.cos(a) * R * (1 + 0.035 * Math.sin(t * Math.PI)), Math.max(0, y + Y(1, a) * (1 - t)), Math.sin(a) * R * (1 + 0.035 * Math.sin(t * Math.PI)), C(1, a, 0.02 + t * 0.98)]; }, { c: [0, h * 0.4, 0], ...o });
  };
  const seedling = new T.IcosahedronGeometry(1, 0);
  // ใบกะหล่ำ: ห่อตามผิวลูกกลม ขอบหยัก มีเส้นใบ
  const cabbage = (s, v, dark, light, seed) => { // เส้นกลางใบหนา เส้นแขนงโค้งขึ้น
    const mid = smooth(0.1 * (1.2 - v), 0.02, Math.abs(s)), q = v * 4.2 - Math.abs(s) * 1.5 + 9, sd = Math.abs((q % 1) - 0.5) , w = smooth(0.13, 0.02, sd) * smooth(1, 0.75, Math.abs(s));
    return mixC(mixC(dark, light, 0.25 + n3(s * 3 + seed, v * 4, 1) * 0.4 + smooth(0.8, 0.1, v) * 0.3), '#f0f8cc', Math.max(mid, w * 0.55) * 0.85);
  };
  function wrapLeaf(b, a0, w, top, R, flare, dark, light) {
    b.skin(34, 30, (u, v) => {
      const s = u * 2 - 1, e = Math.sqrt(1 - Math.min(1, Math.abs(s)) ** 2.6), t = v * (0.62 + 0.38 * e), a = a0 + s * w * (0.35 + 0.65 * smooth(0, 0.5, v)), h = -1.25 + t * (top + 1.25), rim = smooth(0.55, 1, Math.max(v, Math.abs(s))), r = R + flare * rim + rim * Math.sin(s * 8 + a0 * 7 + v * 3) * 0.011 * (flare > 0.02 ? 1 : 0.3);
      return [Math.cos(a) * Math.cos(h) * r, 0.2 + Math.sin(h) * r * 0.95, Math.sin(a) * Math.cos(h) * r, mixC(cabbage(s, v, dark, light, a0 * 9), light, rim * 0.35)];
    }, { th: 0.007 });
  }
  function shred(b, i, x, y, z, s) { // เศษกะหล่ำหั่น
    const k = i * 1.7; b.skin(9, 6, (u, v) => { const p = u * 2 - 1, q = v * 2 - 1; return [p * 0.09 * s * (1 + 0.15 * Math.sin(q * 3 + k)), (Math.sin(p * 3 + k) * 0.016 + Math.cos(q * 4 + k * 2) * 0.012) * s, q * 0.05 * s * (1 + 0.2 * Math.sin(p * 4 + k)), mixC(mixC(['#7cc243', '#a5d861', '#c6e88a'][i % 3], '#eff8cf', smooth(0.22, 0, Math.abs(q + p * 0.3)) * 0.8), '#5fa832', smooth(0.75, 1, Math.abs(q)) * 0.4)]; }, { th: 0.006, p: [x, y, z], r: [Math.sin(i * 2.1) * 0.5, i * 2.4, Math.cos(i * 1.3) * 0.5] });
  }
  function calyx(b, x, y, z, s, n = 5, up = 0.25) { // กลีบเลี้ยงปลายแหลมงอน
    for (let i = 0; i < n; i++) { const a = i * PI2 / n; b.skin(6, 9, (u, v) => { const q = (u * 2 - 1) * 0.24 * Math.sin(Math.PI * Math.pow(v, 0.6) * 0.98) , r = v; return [Math.cos(a) * r - Math.sin(a) * q, up * Math.sin(v * 2.6) - 0.25 * v * v + 0.25 * v ** 6 + Math.abs(q) * 0.25, Math.sin(a) * r + Math.cos(a) * q, mixC('#3f8f2a', '#79bd45', smooth(0.2, 0, Math.abs(q)) * 0.6 + v * 0.25)]; }, { th: 0.05, p: [x, y, z], s }); }
  }
  function tomSlice(b, x, y, z, R, r, seed) { // มะเขือเทศแว่น: เปลือก เนื้อ ช่องเมล็ด
    const n = 7, q = new Builder(); q.as('wet'); const gel = (k, a) => { const f = Math.abs((((a + seed) / PI2 * n) % 1 + 1) % 1 - 0.5) * 2; return smooth(0.3, 0.4, k) * smooth(0.84, 0.76, k) * smooth(0.86, 0.68, f); };
    q.slab(84, 26, 0.045, a => R * (1 + 0.02 * Math.sin(a * 5 + seed)), (k, a) => -0.007 * gel(k, a), (k, a, t) => t ? '#d8261b' : k > 0.94 ? '#e0301f' : mixC(mixC('#f4604a', '#f98d70', smooth(0.35, 0.05, k) + 0.3 * n3(Math.cos(a) * k * 9, 3, Math.sin(a) * k * 9)), '#c93a17', gel(k, a) * 0.85));
    for (let i = 0; i < n; i++) for (const [k, d] of [[0.5, -0.09], [0.5, 0.09], [0.66, 0]]) { const a = (i + 0.5) / n * PI2 - seed + d * 1.3; q.add(seedling, '#fbe3a0', { p: [Math.cos(a) * k * R, 0.043, Math.sin(a) * k * R], s: [0.0125, 0.005, 0.007], r: [0, -a, 0] }); }
    q.turn(...r); b.merge(q, x, y, z);
  }
  const fibre = (x, y, z) => mixC(mixC('#5c3319', '#9a6b3f', n3(Math.atan2(z, x) * 9, y * 3.5, 2) * 0.7 + n3(Math.atan2(z, x) * 26, y * 9, 5) * 0.45), '#3b1f0f', smooth(0.7, 0.95, n3(x * 9, y * 9, z * 9)));
  const lay = (x, y, z, i) => { const n = new T.Vector3(x, y, z), d = new T.Vector3(Math.sin(i * 1.9) * 0.5, 1, Math.cos(i * 2.7) * 0.5); d.addScaledVector(n, 0.22 - d.dot(n)).normalize(); const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d)); return [e.x, e.y, e.z]; };
  function hairs(b, n, R, cy, from = 0.93, to = -0.9) { b.as('grain'); if (far) n >>= 1; for (let i = 0; i < n; i++) { const a = i * 2.4, y = from + (to - from) * (i / n), r = Math.sqrt(1 - y * y), l = 0.05 + (i % 5) * 0.009; b.add(HAIR, ['#a8794a', '#7b4e2a', '#c0935f'][i % 3], { p: [Math.cos(a) * r * R, cy + y * R, Math.sin(a) * r * R], r: lay(Math.cos(a) * r, y, Math.sin(a) * r, i), s: [1, l / 0.07, 1] }); } }
  const HAIR = new T.CylinderGeometry(0.0012, 0.0034, 0.07, 4, 1, true);
  const suck = (b, x, y, z, s, r) => b.add(TINY, '#fbd5dc', { p: [x, y, z], s: [s, s * 0.5, s], r });
  const FOOD = {
    lettuce: {
      raw(b) { // หัวใน แล้วใบใหญ่คลุมข้ามยอดสลับทิศ ใบนอกบานออก
        b.as('leaf').blob(20, 14, 0.18, 0.18, 0.18, () => [1, '#b9de70'], { p: [0, 0.2, 0] });
        for (const [a, tilt, R, d, l] of [[0.6, 0.5, 0.186, '#8fce4c', '#c4e67f'], [2.9, 0.45, 0.192, '#82c443', '#b8df70'], [4.9, 0.62, 0.198, '#8aca48', '#c0e47a']]) b.skin(40, 34, (u, v) => { const k = u * 2 - 1, q = v * 2 - 1, L = Math.min(1, Math.hypot(k, q)) || 1, m = Math.max(Math.abs(k), Math.abs(q)) / L, x = k * m * 1.18, z = q * m * 1.25, n = Math.hypot(x, z), f = n ? Math.sin(n) / n : 1, X = x * f, Z = z * f, Y = Math.cos(n), c = Math.cos(tilt), e = Math.sin(tilt), Y2 = Y * c - Z * e, Z2 = Y * e + Z * c, rr = R + 0.006 * smooth(0.8, 1.2, n); return [(X * Math.cos(a) + Z2 * Math.sin(a)) * rr, 0.2 + Y2 * rr * 0.97, (Z2 * Math.cos(a) - X * Math.sin(a)) * rr, cabbage(k * 1.02, (1 - q) / 2, d, l, a * 5)]; }, { th: 0.006 });
        for (let i = 0; i < 6; i++) wrapLeaf(b, i * 1.047, 0.78, 0.5 + (i % 2) * 0.22, 0.206 + (i % 2) * 0.007, 0.05, '#4d9c2f', '#86c64a'); },
      chop(b) { b.as('leaf'); for (let i = 0; i < 30; i++) { const a = i * 2.4, r = 0.038 * Math.sqrt(i * 1.35); shred(b, i, Math.cos(a) * r, 0.03 + (30 - i) * 0.0045, Math.sin(a) * r, 0.75 + (i % 4) * 0.1); } },
    },
    tomato: {
      raw(b) { b.as('wet').blob(48, 30, 0.215, 0.185, 0.215, (x, y, z) => { const a = Math.atan2(z, x), q = Math.hypot(x, z); return [(1 + 0.022 * Math.cos(a * 5) * smooth(-0.4, 0.8, y) * q) * (1 - 0.16 * smooth(0.42, 0, q) * (y > 0 ? 1 : 0.4)), mixC('#e02a1c', '#f0702c', smooth(0.42, 0.1, q) * (y > 0 ? 0.8 : 0) + n3(x * 3, y * 3, z * 3) * 0.16)]; }, { p: [0, 0.182, 0] }); b.as('leaf'); calyx(b, 0, 0.342, 0, 0.13, 6, 0.3); b.rope([[0, 0.335, 0], [0.004, 0.37, 0], [0.018, 0.41, 0.006]], t => 0.011 + t * 0.004 + (t > 0.98 ? -0.008 : 0), '#4c8a2c', 8, 8); },
      chop(b) { tomSlice(b, -0.115, 0.0, 0.05, 0.145, [0, 0, 0], 0.2); tomSlice(b, 0.115, 0.012, 0.075, 0.15, [0.05, 0, 0.1], 1.1); tomSlice(b, 0.015, 0.052, -0.085, 0.148, [0.16, 0, -0.05], 2.3); },
    },
    meat: {
      raw(b) { // สันนอกหมู: ขอบมัน เนื้อแดงมีลายมันแทรก
        const O = a => 0.235 * (1 + 0.2 * Math.cos(a * 2 + 0.3) + 0.07 * Math.cos(a * 3 - 1) - 0.05 * Math.sin(a)), fat = (k, a) => smooth(0.8 - 0.09 * Math.sin(a + 3.9), 0.86 - 0.08 * Math.sin(a + 3.9), k);
        b.as('wet').slab(72, 30, 0.1, O, (k, a) => 0.012 * (n3(Math.cos(a) * k * 3, 1, Math.sin(a) * k * 3) - 0.5) + 0.006 * fat(k, a), (k, a, t) => { const x = Math.cos(a) * k, z = Math.sin(a) * k; if (t) return mixC(mixC('#fbe4da', '#e58a84', smooth(0.4, 0.62, n3(a * 2.6, t * 1.4, 3))), '#c9545a', smooth(0.55, 0.8, n3(a * 5, t * 3, 8)) * 0.6); const v = Math.abs(n3(x * 3.2 + 5, 2, z * 4.2) - 0.5), seam = smooth(0.055, 0.02, Math.abs(z - 0.32 * Math.sin(x * 2.6 + 0.5) + 0.28)); return mixC(mixC('#cf4650', '#e67a78', n3(x * 7, 4, z * 7)), '#fbe3da', Math.max(fat(k, a), smooth(0.035, 0.008, v) * 0.75, seam * 0.85)); }, { r: [0, 0.2, 0] });
      },
      chop(b) { // หมูสับปั้นก้อน
        const rough = (x, y, z) => n3(x * 19, y * 19, z * 19); b.as('wet').slab(64, 26, 0.13, a => 0.195 * (1 + 0.03 * n3(Math.cos(a) * 5, 1, Math.sin(a) * 5)), (k, a) => 0.011 * rough(Math.cos(a) * k * 0.6, 0, Math.sin(a) * k * 0.6), (k, a, t) => { const x = Math.cos(a) * k * 0.2, z = Math.sin(a) * k * 0.2, q = n3(x * 34, t * 6, z * 34); return mixC(mixC('#cf5158', '#ec908b', n3(x * 14, t * 3 + 2, z * 14)), q > 0.55 ? '#fbdcd3' : '#b5383f', Math.abs(q - 0.55) * 1.5); });
        for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.047 * Math.sqrt(i * 1.05); b.ball(i % 2 ? '#fadbd2' : '#c93b43', Math.cos(a) * r, 0.136, Math.sin(a) * r, 0.026 + (i % 3) * 0.003, 0.009, 0.024 + (i % 2) * 0.004); }
      },
    },
    chicken: {
      raw(b) { // น่องไก่ดิบ หนังชมพูมีรูขน ปลายกระดูกขาว
        b.as('wet').blob(48, 34, 0.235, 0.14, 0.15, (x, y, z) => { const t = smooth(-0.1, 0.95, x), k = 1 - 0.6 * t; return [k + 0.03 * n3(x * 5, y * 5, z * 5) + (x > 0 ? 0.6 * t * x : 0), mixC(mixC('#f3bda6', '#fbdcc8', n3(x * 4 + 3, y * 4, z * 4)), '#d98a78', smooth(0.62, 0.82, n3(x * 16, y * 16, z * 16)) * 0.55)]; }, { p: [-0.05, 0.14, 0], r: [0, 0.4, 0] });
        drumBone(b, 0, 0.14, 0, 0.4, '#f7efe2');
      },
    },
    shrimp: {
      raw(b) { shrimp(b, '#7f9fb1', '#c3d5dc', 0, 0.005, 0, 1.12, '#e9a79b', '#f58a72'); },
    },
    rice: {
      raw(b) { // กระสอบป่านเปิดปาก ผูกเชือกแดง
        const H = [[0, 0.1], [0.02, 0.17], [0.12, 0.192], [0.22, 0.178], [0.3, 0.125], [0.325, 0.11], [0.35, 0.122], [0.39, 0.152], [0.4, 0.15], [0.392, 0.138], [0.36, 0.115]], at = v => { const q = v * (H.length - 1), i = Math.min(H.length - 2, q | 0), t = q - i; return [H[i][0] + (H[i + 1][0] - H[i][0]) * t, H[i][1] + (H[i + 1][1] - H[i][1]) * t]; };
        b.as('grain').skin(64, 40, (u, v) => { const a = u * PI2, [y, r] = at(v), sq = 1 / Math.pow(Math.abs(Math.cos(a)) ** 3.2 + Math.abs(Math.sin(a)) ** 3.2, 1 / 3.2), k = smooth(0.3, 0.2, y), fold = Math.sin(a * 13) * 0.007 * smooth(0.17, 0.31, y) + Math.sin(a * 4 + y * 14) * 0.005, R = r * (1 + (sq - 1) * k * 0.8) + fold; return [Math.cos(a) * R, y + Math.sin(a * 5) * 0.008 * smooth(0.36, 0.39, y), Math.sin(a) * R * 0.86, mixC(mixC('#d8bd8d', '#efdcb6', n3(a * 9, y * 60, 1) * 0.6 + n3(Math.cos(a) * 4, y * 9, Math.sin(a) * 4) * 0.5), '#a98755', smooth(0.45, 0.9, Math.abs(Math.sin(a * 13)) * smooth(0.2, 0.31, y)) * 0.35)]; }, { c: [0, 0.18, 0] });
        b.blob(20, 12, 0.128, 0.05, 0.108, () => [1, '#fdfaf0'], { p: [0, 0.378, 0] }); for (let i = 0; i < (far ? 22 : 64); i++) { const a = i * 2.4, r = 0.0148 * Math.sqrt(i * (far ? 2.9 : 1)); b.add(TINY, i % 4 ? '#fffdf6' : '#efe7d2', { p: [Math.cos(a) * r, 0.43 - r * r * 3.0, Math.sin(a) * r * 0.86], s: [0.016, 0.0062, 0.0066], r: [0, i * 1.9, Math.sin(i) * 0.4] }); }
        b.as('cloth'); for (const y of [0.318, 0.33]) b.add(new T.TorusGeometry(0.115, 0.008, 6, 32), '#b8322c', { p: [0, y, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.86, 1] });
        const K = [0.075, 0.325, 0.09]; for (const k of [-1, 1]) { b.rope([K, [K[0] + k * 0.045, 0.355, K[2] + 0.02], [K[0] + k * 0.075, 0.33, K[2] + 0.02], [K[0] + k * 0.045, 0.305, K[2] + 0.022], K], () => 0.0068, '#c93a32', 18, 6); b.rope([K, [K[0] + k * 0.02, 0.29, K[2] + 0.035], [K[0] + k * 0.036, 0.235, K[2] + 0.052]], () => 0.0062, '#b8322c', 10, 6); } b.ball('#a52a26', ...K, 0.015);
        b.as('grain').skin(8, 6, (u, v) => { const x = (u - 0.5) * 0.15, y = 0.095 + v * 0.115; return [x - 0.03, y, 0.162 + 0.012 * Math.sin((y - 0.05) * 9) - x * x * 0.6, '#f7ecd2']; }, { c: [0, 0.15, 0] }); if (!far) for (let i = 0; i < 18; i++) { const e = i < 5 ? [(i / 4 - 0.5) * 0.13, 0.103] : i < 10 ? [((i - 5) / 4 - 0.5) * 0.13, 0.202] : i < 14 ? [-0.066, 0.118 + (i - 10) * 0.022] : [0.066, 0.118 + (i - 14) * 0.022]; b.box('#a98755', e[0] - 0.03, e[1], 0.174, i < 10 ? 0.013 : 0.004, i < 10 ? 0.004 : 0.012, 0.005, 0.001); }
      },
      chop(b) { // ข้าวสวยร้อนพูนชาม
        const pts = [[0, 0], [0.085, 0], [0.09, 0.022], [0.14, 0.05], [0.195, 0.105], [0.218, 0.165], [0.209, 0.168], [0.19, 0.12], [0.13, 0.07], [0, 0.06]]; b.as('china').add(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), far ? 20 : 52), '#f8f5ee', { p: [0, 0, 0] });
        for (const [y, r] of [[0.15, 0.2145], [0.135, 0.2085], [0.036, 0.119]]) b.add(new T.TorusGeometry(r, 0.0036, 5, far ? 18 : 52), '#2f5fb8', { p: [0, y, 0], r: [Math.PI / 2, 0, 0] });
        b.as('grain').blob(28, 16, 0.188, 0.106, 0.188, (x, y, z) => [1 + 0.03 * n3(x * 4, y * 4, z * 4), '#f6f0e2'], { p: [0, 0.148, 0] });
        const n = far ? 70 : 400; for (let i = 0; i < n; i++) { const q = Math.pow((i + 0.5) / n, 0.42) * 0.985, a = i * 2.39996, x = Math.cos(a) * q, z = Math.sin(a) * q, y = Math.sqrt(1 - q * q); b.add(TINY, ['#fffefa', '#fffaf0', '#f4ecdb'][i % 3], { p: [x * 0.2, 0.15 + y * 0.118, z * 0.2], s: [0.0205, 0.0082, 0.0086], r: [Math.sin(i * 1.7) * 0.5, i * 1.9, Math.sin(i * 2.3) * 0.5] }); }
      },
    },
    coconut: {
      raw(b) { b.as('grain').blob(56, 36, 0.21, 0.205, 0.21, (x, y, z) => { let d = 0; for (let i = 0; i < 3; i++) d = Math.max(d, smooth(0.15, 0.08, Math.hypot(x - Math.cos(i * 2.1 + 0.6) * 0.23, z - Math.sin(i * 2.1 + 0.6) * 0.23)) * (y > 0 ? 1 : 0)); return [1 + 0.03 * n3(Math.atan2(z, x) * 14, y * 3, 1) - d * 0.09, mixC(fibre(x, y, z), '#22110a', d)]; }, { p: [0, 0.2, 0] }); hairs(b, 170, 0.212, 0.2); },
      chop(b) { for (const [x, z, r, ry] of [[-0.135, 0.0, 0.3, 0.5], [0.13, 0.035, -0.22, 0]]) { const h = new Builder(), R = 0.165; h.as('grain').skin(48, 14, (u, v) => { const a = u * PI2, e = v * 1.571, q = Math.cos(e), y = -Math.sin(e); return [Math.cos(a) * q * R, y * R, Math.sin(a) * q * R, fibre(Math.cos(a) * q, y, Math.sin(a) * q)]; }, { c: [0, 0, 0] });
        const prof = [[1, 0], [0.955, 0.006], [0.94, 0.002], [0.8, 0], [0.76, -0.012], [0.7, -0.1], [0.55, -0.28], [0.3, -0.4], [0, -0.44]]; h.as('wet').skin(48, 24, (u, v) => { const a = u * PI2, q = v * 8, i = Math.min(7, q | 0), t = q - i, k = prof[i][0] + (prof[i + 1][0] - prof[i][0]) * t + (v > 0.3 && v < 0.6 ? 0.012 * Math.sin(a * 5 + x * 9) : 0), y = prof[i][1] + (prof[i + 1][1] - prof[i][1]) * t; return [Math.cos(a) * k * R, y * R, Math.sin(a) * k * R, k > 0.945 ? '#5b3319' : k > 0.915 ? '#b08b62' : mixC('#ffffff', '#dfe9ea', smooth(0.75, 0.1, k) * 0.9)]; }, { c: [0, -1, 0] }); hairs(h, 60, R + 0.002, 0, -0.05, -0.9); h.turn(0.55, ry, r); b.merge(h, x, 0.155, z); } },
    },
    mango: {
      raw(b) { b.as('wet').blob(48, 30, 0.255, 0.155, 0.165, (x, y, z) => [1 + 0.09 * x * y - 0.07 * smooth(0.1, -0.9, x) * (1 - y) + 0.05 * smooth(0.6, 1, x) * y, mixC(mixC(mixC('#fdb52a', '#ee6a24', smooth(0, 0.95, y * 0.75 + x * 0.35 + n3(x * 2, y * 2, z * 2) * 0.35)), '#a8b93a', smooth(0.35, 0.95, -x * 0.9 - y * 0.35)), '#ffe08a', smooth(0.74, 0.9, n3(x * 26, y * 26, z * 26)) * 0.3)], { p: [0, 0.158, 0], r: [0, 0.35, 0.14] }); b.as('wood').rope([[0.215, 0.235, -0.075], [0.235, 0.275, -0.08], [0.262, 0.3, -0.09]], t => 0.011 - t * 0.002, '#6a4a22', 8, 8); leafy(b, 0.245, 0.278, -0.08, 0.15, [0.1, 0.35, -0.5]); },
      chop(b) { b.as('gloss').slab(48, 10, 0.012, a => 0.215 * (1 + 0.16 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 5)), () => 0, () => '#f79e12'); b.as('wet'); const at = [[-0.13, 0, 0.05], [-0.02, 0, 0.12], [0.1, 0, 0.08], [0.16, 0, -0.03], [0.04, 0, 0], [-0.07, 0, -0.06], [0.07, 0, -0.12], [-0.05, 0.1, 0.05], [0.055, 0.1, 0.03], [0.01, 0.1, -0.07], [0, 0.198, 0.01]]; at.forEach(([x, y, z], i) => b.box((px, py, pz) => mixC('#ffb21c', '#ffd152', n3(px * 14 + i, py * 14, pz * 14) * 1.1), x, 0.062 + y, z, 0.103, 0.1, 0.103, 0.017, [0.05 * Math.sin(i * 3), i * 1.3, 0.05 * Math.cos(i * 2)])); },
    },
    dough: {
      raw(b) { b.as('grain').blob(48, 28, 0.24, 0.15, 0.225, (x, y, z) => { const n = n3(x * 1.7 + 3, y * 1.7, z * 1.7), cr = smooth(0.05, 0, Math.abs(z * 0.8 + Math.sin(x * 2.6) * 0.3 - 0.25)) * smooth(-0.8, 0.1, y) * smooth(0.9, 0.2, Math.abs(x)); return [(0.93 + 0.13 * n - 0.06 * cr) * (y < -0.6 ? 0.93 : 1), mixC(mixC('#efdcb4', '#e0c595', cr * 0.8 + smooth(0, -0.9, y) * 0.5), '#fffdf7', smooth(0.56, 0.8, n3(x * 4 + 7, y * 4, z * 4) + y * 0.1) * 0.8)]; }, { p: [0, 0.132, 0] }); },
      chop(b) { const dn = [[0, 0], ...[0, 1, 2, 3, 4, 5].map(i => [Math.cos(i * 1.047 + 0.3) * 0.56, Math.sin(i * 1.047 + 0.3) * 0.56])]; const D = (k, a) => dn.reduce((m, [x, z]) => Math.max(m, smooth(0.19, 0.03, Math.hypot(Math.cos(a) * k - x, Math.sin(a) * k - z))), 0); b.as('grain').slab(72, 32, 0.05, a => 0.265 * (1 + 0.035 * Math.sin(a * 2 + 1) + 0.022 * Math.sin(a * 5)), (k, a) => 0.02 * smooth(1, 0.8, k) - 0.02 * D(k, a), (k, a, t) => mixC(mixC('#f0dcb2', '#d9bd8a', D(k, a) * 0.75 + t * 0.4), '#fffdf7', t ? 0 : smooth(0.5, 0.75, n3(Math.cos(a) * k * 5, 3, Math.sin(a) * k * 5)) * 0.85)); }, // แผ่นแป้งนวดแล้ว มีรอยนิ้ว
    },
    cheese: { raw(b) { // ลิ่มชีส รูบุ๋มจริงทั้งบนและข้าง
      const A = 0.52, H = 0.24, L = 0.46, z0 = -0.24, hole = (p, q, list) => list.reduce((m, [x, y, r]) => { const d = Math.hypot(p - x, q - y) / r; return d < 1 ? Math.max(m, Math.sqrt(1 - d * d) * r * 0.8) : m; }, 0), pit = (d, k) => mixC('#ffd042', '#d98f14', Math.min(1, d * 26) * k), I = { c: [0, H / 2, 0.08] }; b.as('wet');
      b.skin(40, 40, (u, v) => { const a = (u - 0.5) * 2 * A, r = v * L, x = Math.sin(a) * r, z = z0 + Math.cos(a) * r, d = hole(x, z, [[-0.075, 0.1, 0.05], [0.09, 0.14, 0.036], [0.015, -0.02, 0.034], [0.03, 0.17, 0.02]]); return [x, H - d, z, pit(d, 0.8)]; }, I);
      for (const s of [-1, 1]) b.skin(40, 24, (u, v) => { const r = u * L, y = v * H, d = hole(r, y, s > 0 ? [[0.3, 0.14, 0.046], [0.17, 0.08, 0.034], [0.4, 0.06, 0.026], [0.2, 0.18, 0.018]] : [[0.32, 0.09, 0.05], [0.18, 0.15, 0.034]]), a = s * A; return [Math.sin(a) * r - s * Math.cos(a) * d, y, z0 + Math.cos(a) * r + Math.sin(A) * d, pit(d, 0.85)]; }, I);
      b.skin(40, 24, (u, v) => { const a = (u - 0.5) * 2 * A, y = v * H, d = hole(a * L, y, [[-0.12, 0.13, 0.05], [0.04, 0.07, 0.034], [0.13, 0.16, 0.042], [-0.02, 0.18, 0.022], [-0.19, 0.05, 0.022]]), r = L - d; return [Math.sin(a) * r, y, z0 + Math.cos(a) * r, pit(d, 0.85)]; }, I); } },
    octopus: {
      raw(b) {
        const skin = (x, y, z) => mixC(mixC('#d4617f', '#ee9fb0', n3(x * 3, y * 3, z * 3) * 0.6), '#b8446a', smooth(0.62, 0.8, n3(x * 13 + 4, y * 13, z * 13)) * 0.7);
        b.as('wet').blob(40, 28, 0.158, 0.18, 0.155, (x, y, z) => [1 - 0.24 * smooth(0, -0.85, y) + 0.03 * y, skin(x, y, z)], { p: [0, 0.285, -0.02], r: [-0.14, 0, 0] });
        for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39, cu = i % 2 ? 1 : -1, C = Math.cos(a), S = Math.sin(a), P = (r, y, o) => [C * r - S * o * cu, y, S * r + C * o * cu], pts = [P(0.05, 0.17, 0), P(0.12, 0.1, 0), P(0.19, 0.036, 0.0), P(0.255, 0.034, 0.02), P(0.292, 0.07, 0.05), P(0.27, 0.105, 0.075), P(0.238, 0.088, 0.075)]; b.rope(pts, t => 0.056 * (1 - t) ** 0.85 + 0.011 * (t > 0.99 ? 0.3 : 1), (t, u) => mixC(skin(C + t, t * 2, S), '#f7c3cc', t * 0.45), 34, 12);
          if (!far && !low) { const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))); for (let k = 0; k < 8; k++) { const t = 0.42 + k * 0.068, p = cv.getPoint(t), r = 0.056 * (1 - t) ** 0.85 + 0.011; for (const o of [-1, 1]) suck(b, p.x - S * r * 0.85 * o + C * r * 0.35, p.y + r * 0.1, p.z + C * r * 0.85 * o + S * r * 0.35, r * 0.36, [0, -a, o * 0.9]); } } }
        for (const k of [-1, 1]) { b.as('gloss').ball('#f8dfe2', k * 0.062, 0.262, 0.112, 0.033, 0.035, 0.024, [0, k * 0.35, 0]); b.ball('#17110f', k * 0.066, 0.262, 0.125, 0.0255, 0.028, 0.02, [0, k * 0.35, 0]); b.as('plain').ball('#ffffff', k * 0.066 + 0.009, 0.274, 0.144, 0.0075); }
      },
      chop(b) { for (const [x, z, s, k] of [[-0.12, 0.05, 1, 0], [0.105, 0.085, 1, 1], [0.01, -0.115, 1.08, 2]]) { const q = new Builder(); q.as('wet').slab(48, 24, 0.115, a => 0.098 * (1 + 0.02 * Math.sin(a * 4 + k)), () => 0, (r, a, t) => t || r > 0.93 ? mixC('#b8476c', '#e58ea4', n3(Math.cos(a) * 4 + k, t * 3, Math.sin(a) * 4)) : r > 0.84 ? '#ee9db0' : mixC('#fff3ef', '#f9d3d6', smooth(0.45, 0.8, n3(Math.cos(a) * r * 5 + k * 3, 1, Math.sin(a) * r * 5)) * 0.8 + smooth(0.7, 0.84, r) * 0.6));
        for (let i = 0; i < 5; i++) q.ball('#eeaabb', Math.cos(i * 1.257 + k) * 0.045, 0.114, Math.sin(i * 1.257 + k) * 0.045, 0.013, 0.004, 0.011); for (let i = 0; i < 10; i++) for (const y of [0.034, 0.078]) { const a = i * 0.628 + (y > 0.05 ? 0.31 : 0) + k; q.add(TINY, '#f6c0ca', { p: [Math.cos(a) * 0.1, y, Math.sin(a) * 0.1], s: [0.008, 0.017, 0.017], r: [0, -a, 0] }); q.add(TINY, '#a83a5e', { p: [Math.cos(a) * 0.106, y, Math.sin(a) * 0.106], s: [0.004, 0.008, 0.008], r: [0, -a, 0] }); } b.merge(q, x, 0, z, s); } },
    },
    nori: { raw(b) { b.as('leaf'); for (let i = far ? 2 : 0; i < 5; i++) b.skin(44, 36, (u, v) => { const x = u - 0.5, z = v - 0.5, e = 0.012 * n3(u * 14 + i, v * 14, 2), n = n3(x * 17 + i * 5, 1, z * 17) * 0.55 + n3(x * 38, i, z * 38) * 0.45; return [x * 0.44 + (Math.abs(x) > 0.49 ? e : 0), 0.016 * n3(u * 3 + i * 3, 0, v * 3) + 0.018 * Math.abs(x * 2) ** 3 * Math.sin(v * 5 + i) + (n - 0.5) * 0.004, z * 0.34 + (Math.abs(z) > 0.49 ? e : 0), mixC('#182a1c', '#587246', smooth(0.35, 0.85, n) + 0.35 * smooth(0.46, 0.5, Math.max(Math.abs(x), Math.abs(z))))]; }, { th: 0.005, p: [(i - 2) * 0.012, 0.014 + i * 0.023, (2 - i) * 0.016], r: [0, (i - 2) * 0.17, 0] }); } },
    papaya: {
      raw(b) { // มะละกอดิบ ผ่าปลายให้เห็นเมล็ด
        const papR = v => 0.168 * Math.sqrt(Math.max(0.0004, 1 - (1 - v / 0.68) ** 2)) * (0.8 + 0.2 * smooth(0, 0.6, v)), star = a => 0.42 + 0.14 * Math.cos(a * 5), q = new Builder(); q.as('leaf').skin(44, 34, (u, v) => { const a = u * PI2, x = -0.29 + v * 0.47, r = papR(v); return [x, 0.165 + Math.sin(a) * r, Math.cos(a) * r, mixC(mixC('#4f9430', '#7fb93e', n3(Math.cos(a) * 3, x * 5, Math.sin(a) * 3)), '#c9cf52', smooth(0.55, 0.85, n3(Math.cos(a) * 2 + 4, x * 4, Math.sin(a) * 2)) * 0.55 + smooth(0.14, 0, v) * 0.4)]; });
        const Rr = papR(1); q.as('wet').skin(50, 22, (u, v) => { const a = u * PI2, k = 1 - v, st = smooth(star(a), star(a) - 0.1, k); return [0.18 + 0.006 * smooth(1, 0.9, k) - 0.035 * st, 0.165 + Math.sin(a) * k * Rr, Math.cos(a) * k * Rr, k > 0.95 ? '#5f9c36' : mixC(mixC('#eef5cf', '#c5dd8e', smooth(0.7, 0.97, k)), '#d9cf94', st * 0.9)]; }, { c: [-1, 0.165, 0] });
        for (let i = 0; i < 15; i++) { const a = i * 1.257 + (i > 9 ? 0.2 : 0), k = [0.13, 0.27, 0.4][(i / 5) | 0]; q.ball('#fbf8e6', 0.158, 0.165 + Math.sin(a) * k * Rr, Math.cos(a) * k * Rr, 0.012, 0.013, 0.01); } q.as('wood').cyl('#6b5a2c', -0.3, 0.165, 0, 0.018, 0.026, 0.045, [0, 0, 1.57], 12); q.turn(0, -0.32, 0); b.merge(q, 0, 0, 0);
      },
      chop(b) { b.as('wet'); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.026 * Math.sqrt(i); b.box(['#cfe58c', '#a9d45c', '#f3bf62', '#dcebaa'][i % 4], Math.cos(a) * r, 0.03 + (46 - i) * 0.0034, Math.sin(a) * r, 0.22 + (i % 5) * 0.018, 0.0125, 0.0145, 0.003, [Math.sin(i) * 0.2, a * 1.7, Math.cos(i * 1.3) * 0.26]); } },
    },
  };
  function leafy(b, x, y, z, l, r) { b.as('leaf').skin(10, 14, (u, v) => { const s = u * 2 - 1, w = 0.26 * Math.sin(Math.PI * v ** 0.8) * s; return [v * l, l * (0.12 * Math.sin(v * 3) + Math.abs(w) * 0.35), w * l, mixC(mixC('#2f7d2a', '#5fae3d', v), '#b9dc7c', Math.max(smooth(0.14, 0, Math.abs(s)), smooth(0.1, 0, Math.abs(((v * 6 - Math.abs(s) * 1.3 + 9) % 1) - 0.5)) * 0.4))]; }, { th: 0.004, p: [x, y, z], r }); }
  function crust(b) { b.cyl('#efbd72', 0, 0.03, 0, 0.27, 0.25, 0.05, [0, 0, 0], 28); b.add(new T.TorusGeometry(0.25, 0.038, 8, 28), '#d08a3c', { p: [0, 0.055, 0], r: [Math.PI / 2, 0, 0] }); }
  function tako(b, c, light) { for (const [x, z, s] of [[-0.11, 0.05, 1], [0.1, 0.08, 0.9], [0.01, -0.1, 1.05]]) { b.cyl(c, x, 0.055 * s, z, 0.09 * s, 0.1 * s, 0.1 * s, [0, 0, 0], 16); b.cyl(light, x, 0.108 * s, z, 0.07 * s, 0.07 * s, 0.012, [0, 0, 0], 16); for (let k = 0; k < 3; k++) b.ball(c, x + Math.cos(k * 2.1) * 0.035, 0.116 * s, z + Math.sin(k * 2.1) * 0.035, 0.016, 0.01, 0.016); } }
  // กุ้ง: ลำตัวปล้องซ้อนกัน หัวมีหนวด ขา และหางพัด (seam = สีรอยต่อปล้อง)
  function shrimp(b, c, light, x, y, z, s = 1, seam = null, fan = '#f2603a') {
    const q = new Builder(); q.mat = b.mat; q.dir = b.dir; const R = 0.15, A = t => -0.62 + t * 3.75, N = 6;
    q.skin(16, 44, (u, v) => { const a = A(v), p = u * PI2, f = v * N, k = f - Math.floor(f), r = (0.08 - 0.05 * v) * Math.min(1, 0.12 + smooth(0, 0.16, v) * 0.95, Math.sqrt((1 - v) * 20) + 0.25) * (v < 0.17 ? 1.02 : 0.93 + 0.15 * (1 - k) ** 1.5), d = R + Math.cos(p) * r, y0 = Math.sin(p) * r * 1.08, e = smooth(0.13, 0.02, Math.min(k, 1 - k)); return [Math.cos(a) * d, 0.078 - 0.02 * v + y0, Math.sin(a) * d, mixC(mixC(seam ? c : Math.floor(f) % 2 ? light : c, light, seam ? smooth(-0.2, 0.9, Math.sin(p)) * 0.55 + smooth(0.4, -1, Math.cos(p)) * 0.4 : 0.12), seam || light, seam ? e * 0.7 + smooth(0.14, 0, v) * 0.4 : e * 0.5)]; });
    for (const k of [-1, 0, 1]) { const a = A(1); q.skin(6, 7, (u, v) => { const w = (u * 2 - 1) * 0.044 * Math.sin(Math.PI * (0.15 + v * 0.7)); return [w, 0.012 * Math.sin(v * 3) + Math.abs(w) * 0.2, -v * 0.125, mixC(seam ? light : fan, fan, v * 1.6)]; }, { th: 0.007, p: [Math.cos(a) * R, 0.06, Math.sin(a) * R], r: [0.3, Math.PI - a + k * 0.55, 0] }); }
    if (!far && !low) { for (let i = 0; i < 6; i++) { const a = A(0.16 + i * 0.09); q.rope([[Math.cos(a) * 0.105, 0.05, Math.sin(a) * 0.105], [Math.cos(a) * 0.078, 0.03, Math.sin(a) * 0.078], [Math.cos(a + 0.12) * 0.066, 0.006, Math.sin(a + 0.12) * 0.066]], t => 0.0065 - t * 0.004, seam || light, 5, 5); } for (const k of [-1, 1]) q.rope([[0.115, 0.095, -0.125], [0.06, 0.13 + k * 0.012, -0.19], [-0.02, 0.1 + k * 0.03, -0.2 - k * 0.015]], () => 0.0026, fan, 10, 4); }
    q.as('gloss'); for (const k of [-1, 1]) q.ball('#120d0c', 0.13 + k * 0.03, 0.118, -0.062 + k * 0.012, 0.0155); b.merge(q, x, y, z, s);
  }
  function drumBone(b, x, y, z, a, c, s = 1) { const C = Math.cos(a), S = Math.sin(a), at = d => [x + C * d * s, z - S * d * s]; b.as('gloss'); const [px, pz] = at(0.21), [qx, qz] = at(0.285); b.rope([[px, y, pz], [(px + qx) / 2, y, (pz + qz) / 2], [qx, y, qz]], () => 0.03 * s, c, 6, 12); for (const k of [-1, 1]) b.ball(c, qx + S * k * 0.024 * s, y, qz + C * k * 0.024 * s, 0.036 * s, 0.034 * s, 0.034 * s); }
  function drumFried(b, x, y, z, a, s, k) { const c = new Builder().as('baked'); c.blob(40, 28, 0.2 * s, 0.115 * s, 0.125 * s, (u, v, w) => { const t = smooth(-0.1, 0.95, u); return [1 - 0.58 * t + 0.09 * n3(u * 6 + k, v * 6, w * 6) + 0.05 * n3(u * 15 + k, v * 15, w * 15) + (u > 0 ? 0.58 * t * u : 0), mixC(mixC('#b8691c', '#e6a33e', n3(u * 4 + k, v * 4, w * 4)), '#f7cf82', smooth(0.6, 0.85, n3(u * 13, v * 13 + k, w * 13)) * 0.8)]; }, { p: [0, 0, 0] }); drumBone(c, 0, 0, 0, 0, '#f3e6cc', s * 0.86); c.turn(0, a, 0); b.merge(c, x, y, z, 1); }
  const V2 = q => q.map(v => new T.Vector2(...v));
  function plateB(b) { // จานกระเบื้อง: ก้นมีขา ขอบบานโค้ง คาดเส้นน้ำเงินบาง ๆ
    b.as('china').add(new T.LatheGeometry(V2([[0.17, 0], [0.19, 0.012], [0.25, 0.022], [0.318, 0.05], [0.334, 0.064], [0.333, 0.071], [0.322, 0.071], [0.27, 0.054], [0.232, 0.046], [0.222, 0.04], [0.205, 0.035], [0, 0.035]]), low ? 10 : 56), (x, y, z) => { const q = Math.hypot(x, z); return y > 0.03 && q < 0.224 ? '#f1f2f1' : q < 0.24 ? '#dfe3e6' : '#fcfcfa'; }, {});
    for (const [q, t] of [[0.322, 0.0035], [0.301, 0.0022]]) b.add(new T.TorusGeometry(q, t, 5, low ? 10 : 56), '#6d8fc4', { p: [0, q > 0.31 ? 0.0715 : 0.0655, 0], r: [Math.PI / 2, 0, 0] });
  }
  const burn = b => { for (let i = 0; i < b.c.length; i += 3) { const v = (b.c[i] + b.c[i + 1] + b.c[i + 2]) / 3; b.c[i] = 0.018 + v * 0.03; b.c[i + 1] = b.c[i + 2] = 0.014 + v * 0.02; } for (let i = 0; i < b.m.length; i += 4) { b.m[i] = 0.95; b.m[i + 1] = b.m[i + 2] = 0; } return b; };
  FOOD.egg = { raw(b) { b.as('plain'); for (const [x, z, a, k] of [[-0.1, -0.03, 0.22, 0], [0.1, 0.06, -0.38, 1]]) b.blob(36, 26, 0.118, 0.15, 0.118, (px, py, pz) => [1 - 0.1 * py * smooth(-0.3, 1, py) * (1 - py * 0.6), mixC('#efc09a', '#f7d3b4', 0.5 + 0.5 * py)], { p: [x, 0.143, z], r: [0.12, 0, a] }); },
    chop(b) { // ไข่ดาว ขอบกรอบเหลืองทอง
      const O = a => 0.235 * (1 + 0.045 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 5 + 2) + 0.022 * Math.sin(a * 9)); b.as('wet').slab(90, 30, 0.026, O, (k, a) => 0.02 * smooth(0.62, 0.3, k) + 0.012 * smooth(0.75, 0.93, k) * (0.6 + 0.4 * Math.sin(a * 9)) + 0.006 * n3(Math.cos(a) * k * 6, 1, Math.sin(a) * k * 6), (k, a, t) => mixC('#fffdf7', '#c47a26', t ? 0.85 : smooth(0.88, 1, k + 0.09 * (n3(Math.cos(a) * 5, 3, Math.sin(a) * 5) - 0.5)) * 0.85)); b.as('gloss').blob(32, 18, 0.092, 0.06, 0.092, (x, y, z) => [1, mixC('#f58a0c', '#ffbe2e', smooth(-0.1, 0.8, y))], { p: [0.005, 0.045, 0] }); } };
  FOOD.noodle = {
    raw(b) { b.as('grain'); for (let i = 0; i < 4; i++) { const r = [0, (i - 1.5) * 0.1, 0], p = [(i - 1.5) * 0.014, 0.018 + i * 0.03, (1.5 - i) * 0.012]; b.box(['#e6cd92', '#ecd69f', '#f1deac', '#f4e3b6'][i], ...p, 0.44, 0.024, 0.33, 0.006, r); } b.skin(36, 28, (u, v) => [(u - 0.5) * 0.43 + 0.02, 0.1215, (v - 0.5) * 0.32 - 0.018, mixC('#f4e3b6', '#fffdf6', smooth(0.52, 0.72, n3(u * 7, 1, v * 6) * 0.7 + n3(u * 22, 2, v * 18) * 0.3 + 0.1 * smooth(0.45, 0.1, Math.hypot(u - 0.5, v - 0.5))))], { c: [0, 0, 0], r: [0, 0.15, 0] }); }, // แผ่นแป้งซ้อน โรยแป้งนวล
    chop(b) { b.as('pasta'); [[-0.11, -0.07], [0.115, -0.045], [0.005, 0.12]].forEach(([x, z], j) => { for (let k = 0; k < 6; k++) { const pts = []; for (let i = 0; i <= 30; i++) { const a = i / 30 * PI2 * 2.6 + k * 1.6 + j, r = 0.088 - k * 0.009 + 0.022 * Math.sin(i * 0.55 + k * 2); pts.push([x + Math.cos(a) * r + Math.sin(k * 2.1) * 0.01, 0.02 + k * 0.0155 + 0.012 * Math.sin(i * 0.8 + k), z + Math.sin(a) * r]); } b.rope(pts, () => 0.0095, ['#efd596', '#f7e4b0', '#e9cb86', '#f3dca2'][k % 4], 76, 6); } }); }, // เส้นขดเป็นก้อน
  };
  FOOD.fish = { raw(b) { fish(b, '#5f86a3', '#eef4f5', 0.75); } };
  FOOD.milk = { raw(b) { // กล่องนมหน้าจั่ว คลื่นฟ้าพิมพ์รอบกล่อง
    b.box('#fbfcfd', 0, 0.16, 0, 0.24, 0.32, 0.24, 0.008); const w = 0.12, wv = a => 0.02 * Math.sin(a * PI2 * 4) + 0.008 * Math.sin(a * PI2 * 8 + 1); b.skin(96, 1, (u, v) => { const q = u * 4, i = Math.min(3, q | 0), t = (q - i) * 2 - 1, W = w + 0.0015, [x, z] = [[t, 1], [1, -t], [-t, -1], [-1, t]][i]; return [x * W, v ? 0.205 + wv(u) : 0.065 + wv(u + 0.12) * 0.7, z * W, '#2f86d0']; }, { c: [0, 0.13, 0] });
    const S = new T.Shape(); S.moveTo(0, 0.05); S.bezierCurveTo(0.012, 0.022, 0.03, 0.006, 0.03, -0.012); S.absarc(0, -0.012, 0.03, 0, Math.PI, true); S.bezierCurveTo(-0.03, 0.006, -0.012, 0.022, 0, 0.05); const g = new T.ExtrudeGeometry(S, { depth: 0.003, bevelEnabled: false, curveSegments: far ? 4 : 14 }); b.add(g, '#ffffff', { p: [0, 0.125, w + 0.0005] }); b.add(g, '#ffffff', { p: [w + 0.0005, 0.125, 0], r: [0, Math.PI / 2, 0] });
    for (const k of [-1, 1]) b.box('#f3f7fa', 0, 0.367, k * 0.061, 0.24, 0.157, 0.012, 0.003, [k * -0.92, 0, 0]); const tri = new T.Shape(); tri.moveTo(-0.11, 0); tri.lineTo(0.11, 0); tri.lineTo(0, 0.088); tri.closePath(); for (const k of [-1, 1]) b.add(new T.ExtrudeGeometry(tri, { depth: 0.006, bevelEnabled: false }), '#dfe7ed', { p: [k * 0.1 - (k > 0 ? 0 : 0.006), 0.318, 0], r: [0, Math.PI / 2, 0] }); b.box('#fbfcfd', 0, 0.442, 0, 0.24, 0.062, 0.016, 0.003); b.box('#d3dde5', 0, 0.42, 0, 0.241, 0.004, 0.018, 0.001); } };
  FOOD.berry = { raw(b) { for (const [x, z, a] of [[-0.115, -0.05, 0.12], [0.115, -0.03, -0.14], [0, 0.125, 0.05]]) { const q = new Builder().as('wet'); straw(q, 0, 0, 0, 1.12); q.turn(-a, a * 5, -a); b.merge(q, x, 0.012, z); } } };
  function straw(b, x, y, z, s = 1) { // สตรอว์เบอร์รี เมล็ดฝังในรอยบุ๋ม
    const M = b.mat, n = far ? 18 : 44, sd = Array.from({ length: n }, (_, i) => { const h = 0.8 - 1.62 * (i + 0.5) / n, a = i * 2.4, r = Math.sqrt(1 - h * h); return [Math.cos(a) * r, h, Math.sin(a) * r]; }), K = v => (0.62 + 0.38 * smooth(-1, 0.45, v)) * (1 + 0.05 * v);
    b.blob(36, 26, 0.1 * s, 0.118 * s, 0.1 * s, (px, py, pz) => { let d = 0; if (!far) for (const q of sd) { const e = px * q[0] + py * q[1] + pz * q[2]; if (e > d) d = e; } const pit = far ? 0 : smooth(0.985, 0.998, d); return [(py < 0 ? 1 - (1 - K(py)) * Math.sqrt(1 - py * py + 0.05) : K(py)) - pit * 0.035, mixC(mixC('#dd1f2c', '#f2503c', n3(px * 3, py * 3, pz * 3) * 0.5), py > 0.7 ? '#fbb79a' : '#a90f1f', py > 0.7 ? smooth(0.78, 1, py) * 0.8 : pit * 0.6)]; }, { p: [x, y + 0.112 * s, z] });
    for (const [px, py, pz] of sd) { const k = py < 0 ? 1 - (1 - K(py)) * Math.sqrt(1 - py * py + 0.05) : K(py); b.add(seedling, '#fbd46a', { p: [x + px * 0.1 * s * k * 0.985, y + (0.112 + py * 0.118 * k * 0.985) * s, z + pz * 0.1 * s * k * 0.985], s: [0.0028 * s, 0.0068 * s, 0.0046 * s], r: [0, -Math.atan2(pz, px), 0] }); }
    b.as('leaf').ball('#4f9a34', x, y + 0.232 * s, z, 0.034 * s, 0.012 * s, 0.034 * s); calyx(b, x, y + 0.231 * s, z, 0.088 * s, 7, 0.22); b.rope([[x, y + 0.23 * s, z], [x + 0.004 * s, y + 0.256 * s, z], [x + 0.016 * s, y + 0.276 * s, z]], () => 0.0075 * s, '#5f9c36', 6, 6); b.mat = M;
  }
  // ปลา: ปั้นตั้งข้างแล้วเอน lean น้อย = ตั้ง, ไม่ระบุ = นอนราบบนจาน พร้อมรอยบั้ง
  function fish(b, c, belly, lean) {
    const q = new Builder(); q.mat = b.mat; q.dir = b.dir; const dark = mixC(c, '#1d2a35', 0.45), H = t => 0.108 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.8) * (1 - 0.12 * t) + 0.022 * smooth(0.6, 1, t), X = t => 0.27 - t * 0.5;
    q.skin(36, 52, (u, v) => { const a = u * PI2, h = v < 0.001 ? 0.006 : Math.max(0.006, H(v)), sy = Math.sin(a), sz = Math.cos(a), x = X(v), y = sy * h * (sy > 0 ? 1 : 0.92), sc = v > 0.27 && v < 0.93 ? smooth(0.62, 0.95, Math.abs(Math.sin(v * 62 + Math.floor(a * 7) * 1.571)) * Math.abs(Math.sin(a * 11))) : 0, gill = smooth(0.012, 0, Math.abs(v - 0.25 - 0.035 * (1 - sy * sy))) * (Math.abs(sy) < 0.8 ? 1 : 0); return [x, y, sz * h * 0.56 - (gill * 0.006 * Math.sign(sz)), mixC(mixC(mixC(belly, c, smooth(-0.35, 0.3, sy)), dark, smooth(0.45, 0.95, sy) * 0.75 + gill * 0.7), '#ffffff', sc * 0.3)]; }, { c: [0, 0, 0] });
    const fin = (nu, nv, f) => q.as('plain').skin(nu, nv, (u, v) => { const p = f(u, v); return [p[0], p[1], p[2], mixC(mixC(c, belly, 0.25), dark, 0.25 + 0.5 * smooth(0.3, 0.9, Math.abs(Math.sin(u * 24))) * v)]; }, { th: 0.007 }).mat = b.mat;
    fin(20, 8, (u, v) => { const k = (u * 2 - 1); return [-0.215 - v * (0.075 + 0.075 * Math.abs(k)), k * (0.026 + v * 0.1), 0]; }); fin(16, 5, (u, v) => [0.09 - u * 0.19 - v * 0.03, H(0.36 + u * 0.38) - 0.006 + v * 0.052 * Math.sin(Math.PI * (0.25 + u * 0.7)), 0]); fin(10, 4, (u, v) => [-0.07 - u * 0.08 - v * 0.025, -H(0.68 + u * 0.16) * 0.9 + 0.006 - v * 0.04, 0]);
    for (const k of [-1, 1]) { fin(10, 6, (u, v) => [0.095 - v * 0.09, -0.028 + (u - 0.5) * (0.02 + 0.06 * v) - v * 0.02, k * (0.053 + v * 0.026)]); q.as('wet').ball('#f4ecd2', 0.19, 0.024, k * 0.0365, 0.0225, 0.0225, 0.0125, [0, k * 0.35, 0]); q.as('gloss').ball('#0f0d0d', 0.192, 0.024, k * 0.043, 0.014, 0.014, 0.0095, [0, k * 0.35, 0]); q.as('plain').ball('#ffffff', 0.197, 0.031, k * 0.0515, 0.0042); q.as('wet').box('#7a5a58', 0.252, -0.017, k * 0.013, 0.04, 0.004, 0.012, 0.001, [0, k * 0.55, 0.3]); q.mat = b.mat; }
    if (lean === undefined) { for (const k of [-1, 0, 1]) q.box('#7a4a30', k * 0.066 - 0.03, 0.012, 0.055 - Math.abs(k) * 0.004, 0.011, 0.085, 0.014, 0.004, [0, 0, 0.35]); q.turn(-1.45, 0, 0); b.merge(q, -0.01, 0.066, 0, 1.08); } else { q.turn(-lean, 0.1, 0); b.merge(q, 0.02, 0.1, 0, 1.08); }
  }
  function noodles(b, C, y = 0, s = 1) { b.as('pasta'); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.021 * Math.sqrt(i) * s; b.add(new T.TorusGeometry((0.118 - (i % 4) * 0.013) * s, 0.0105 * s, low ? 4 : 7, low ? 14 : 36), C[i % 3], { p: [Math.cos(a) * r, y + (0.035 + (26 - i) * 0.005) * s, Math.sin(a) * r], r: [Math.PI / 2 + Math.sin(i) * 0.36, Math.cos(i * 1.7) * 0.36, 0] }); } }
  function friedEgg(b, x, y, z, s = 1) { b.as('wet'); for (let i = 0; i < 7; i++) b.ball('#fffdf6', x + Math.cos(i * 0.9) * 0.08 * s, y, z + Math.sin(i * 0.9) * 0.075 * s, 0.075 * s, 0.02 * s, 0.07 * s); b.ball('#ffb21f', x, y + 0.03 * s, z, 0.062 * s, 0.042 * s, 0.062 * s); }
  function boiledEgg(b, x, y, z, a) { at(b, 'wet', x, y, z, [0.35, a, 0], q => { q.ball('#fffdf6', 0, 0, 0, 0.085, 0.05, 0.065); q.ball('#ffa51f', 0, 0.034, 0, 0.045, 0.024, 0.04); }); }
  function bao(b, x, y, z, s) { b.as('grain').ball('#fffaf0', x, y + 0.1 * s, z, 0.19 * s, 0.125 * s, 0.19 * s); for (let i = 0; i < 9; i++) { const a = i * 0.698; b.ball(i % 2 ? '#ffffff' : '#efe4cf', x + Math.cos(a) * 0.075 * s, y + 0.195 * s, z + Math.sin(a) * 0.075 * s, 0.06 * s, 0.024 * s, 0.026 * s, [0, -a, -0.35]); } b.ball('#8a4a22', x, y + 0.215 * s, z, 0.04 * s, 0.022 * s, 0.04 * s); }
  function shake(b, layers, straw2, top) { // แก้วทรงสูง ไล่สีจากล่างขึ้นบน ปากแก้วใส ครีมหมุนกับหลอด
    const H = 0.33, n = layers.reduce((a, l) => a + l[1], 0), r = y => 0.15 + (y - 0.05) * 0.13, c1 = new T.Color(), c2 = new T.Color(), stop = []; let k = 0; for (const [c, w] of layers) { stop.push([(k + w / 2) / n, c]); k += w; }
    const tone = y => { const t = Math.max(0, Math.min(1, (y - 0.05) / H)); let i = 0; while (i < stop.length - 2 && t > stop[i + 1][0]) i++; const a = stop[i], d = stop[i + 1], q = Math.max(0, Math.min(1, (t - a[0]) / (d[0] - a[0]))); return '#' + c1.set(a[1]).lerp(c2.set(d[1]), q * q * (3 - 2 * q)).getHexString(); };
    b.as('china').cyl('#dff0f5', 0, 0.022, 0, 0.152, 0.15, 0.044, [0, 0, 0], 22); b.add(new T.LatheGeometry(Array.from({ length: 13 }, (_, i) => new T.Vector2(r(0.05 + H * i / 12), 0.05 + H * i / 12)), 48), (x, y) => tone(y), {}); const y = 0.05 + H; b.cyl(tone(y), 0, y - 0.004, 0, r(y), r(y), 0.01, [0, 0, 0], 22);
    b.clear().add(new T.LatheGeometry(V2([[r(0.03) + 0.008, 0.02], [r(y) + 0.012, y], [r(y) + 0.018, y + 0.055], [r(y) + 0.01, y + 0.055], [r(y) + 0.002, y]]), 48), '#ffffff', {}); b.as('china').add(new T.TorusGeometry(r(y) + 0.014, 0.006, 8, 48), '#f7fdff', { p: [0, y + 0.055, 0], r: [Math.PI / 2, 0, 0] });
    swirl2(b, 0, y + 0.035, 0, 0.13); b.as('paint').cyl(straw2, 0.09, y + 0.19, -0.05, 0.018, 0.018, 0.4, [0, 0, -0.22], 14); b.as('wet'); top(b, y + 0.13);
  }
  const FOODMAT = { egg: 'wet', noodle: 'pasta', fish: 'wet', milk: 'paint', berry: 'wet', lettuce: 'leaf', tomato: 'wet', meat: 'juicy', shrimp: 'wet', rice: 'grain', coconut: 'grain', mango: 'wet', dough: 'grain', cheese: 'wet', octopus: 'wet', nori: 'leaf', papaya: 'leaf', chicken: 'wet' };

  /* ---------- อาหารสำเร็จ ---------- */
  // ชามกลม: วงนอก + ขอบ + ผิวน้ำ
  function bowlB(b, c, soup, trim = '#ffffff', wet = 'gloss') {
    b.as('china').add(new T.LatheGeometry([[0.13, 0], [0.15, 0.03], [0.25, 0.08], [0.325, 0.18], [0.345, 0.245], [0.32, 0.25], [0.29, 0.17]].map(q => new T.Vector2(...q)), 56), c, {});
    b.add(new T.TorusGeometry(0.333, 0.016, 10, 56), trim, { p: [0, 0.247, 0], r: [Math.PI / 2, 0, 0] });
    if (soup) b.as(wet).add(new T.LatheGeometry([[0.311, 0.212], [0.304, 0.206], [0.294, 0.202], [0.27, 0.2], [0.13, 0.2], [0, 0.2]].map(q => new T.Vector2(...q)), 56), soup, {}); // ขอบน้ำโค้งขึ้นแตะชาม รับแสงเป็นเส้นวาว
  }
  const at = (b, mat, x, y, z, r, f, s = 1) => { const c = new Builder().as(mat); f(c); c.turn(...r); b.merge(c, x, y, z, s); };
  const leaf = (b, c, x, y, z, a, l = 0.09, up = 0.25) => { b.as('leaf').ball(c, x, y, z, l, l * 0.14, l * 0.48, [0, a, up]); b.ball('#cfe8a0', x, y + l * 0.13, z, l * 0.8, l * 0.05, l * 0.04, [0, a, up]); };
  const chili = (b, x, y, z, a) => { b.as('wet').cyl('#e3261c', x, y, z, 0.026, 0.026, 0.016, [0.25, a, 0.2], 12); b.cyl('#ffd9a0', x, y + 0.004, z, 0.013, 0.013, 0.016, [0.25, a, 0.2], 8); };
  const prawn = (b, x, y, z, a, s = 0.95, tilt = 0.45, c = '#ff7d3e', l = '#ffd9bd') => at(b, 'juicy', x, y, z, [tilt, a, 0], q => shrimp(q, c, l, 0, 0, 0), s);
  const wedge = (b, x, y, z, a, s = 1) => at(b, 'wet', x, y, z, [0.5, a, 0], q => { q.add(new T.SphereGeometry(0.1, 14, 10, 0, 1.5), '#e8352a', {}); q.ball('#ff8d73', 0.03, 0, 0.03, 0.058, 0.08, 0.058); }, s);
  const slab = (b, c, x, y, z, a, w = 0.17, t = 0.05) => { b.as('juicy').box(c, x, y, z, w, t, w * 0.62, 0.022, [0.12, a, 0.1]); b.box('#f0cfa4', x + Math.sin(a) * w * 0.26, y + 0.006, z + Math.cos(a) * w * 0.26, w * 0.96, t, w * 0.13, 0.014, [0.12, a, 0.1]); };
  const cuke = (b, x, y, z, a) => { b.as('wet').cyl('#3f8f3a', x, y, z, 0.075, 0.075, 0.02, [0.5, a, 0], 18); b.cyl('#dcefb0', x, y + 0.002, z, 0.064, 0.064, 0.024, [0.5, a, 0], 18); };
  const lime = (b, x, y, z, a) => at(b, 'wet', x, y, z, [0.2, a, 0], q => { q.add(new T.SphereGeometry(0.08, 14, 8, 0, Math.PI), '#4fa62f', {}); q.cyl('#d9f08e', 0, 0, -0.002, 0.073, 0.073, 0.01, [Math.PI / 2, 0, 0], 16); });
  const cup = (b, x, z, c) => { b.as('china').cyl('#ffffff', x, 0.085, z, 0.085, 0.06, 0.08, [0, 0, 0], 20); b.as('gloss').cyl(c, x, 0.122, z, 0.07, 0.07, 0.012, [0, 0, 0], 20); };
  const grains = (b, cs, x, y, z, rx, ry, rz, n) => { b.as('grain').add(new T.SphereGeometry(1, 22, 12), cs[0], { p: [x, y, z], s: [rx * 0.96, ry * 0.95, rz * 0.96] }); for (let i = 0; i < n; i++) { const a = i * 2.4, u = (i + 0.5) / n, r = Math.sqrt(1 - (1 - u) ** 2); b.ball(cs[i % cs.length], x + Math.cos(a) * r * rx, y + (1 - u) * ry, z + Math.sin(a) * r * rz, 0.034, 0.018, 0.017, [i, i * 2, 0]); } };
  const cream = (b, y, r) => { b.as('gloss'); for (const [k, a, l] of [[1, 0.3, 2.6], [0.66, 2.4, 3], [0.34, 4.6, 3.4]]) b.add(new T.TorusGeometry(r * k, 0.013, 6, 28, l), '#fff8ea', { p: [0, y, 0], r: [Math.PI / 2, 0, a], s: [1, 1, 0.4] }); };
  const skewer = (b, x, z, a, f) => at(b, 'juicy', x, 0.1, z, [0, a, 0], q => { q.as('wood').cyl('#dcb679', 0, 0, 0.05, 0.011, 0.011, 0.72, [Math.PI / 2, 0, 0], 6); f(q); });
  function sushi(b) {
    for (const [x, z] of [[-0.14, -0.06], [0.14, -0.06], [0, 0.14]]) {
      b.as('grain').box('#fffdf4', x, 0.12, z, 0.2, 0.12, 0.13, 0.05);
      { b.as('juicy'); for (let k = 0; k < 5; k++) b.ball(k % 2 ? '#ffd2b0' : '#ff8a4c', x - 0.08 + k * 0.04, 0.195, z, 0.03, 0.028, 0.066 - k * 0.005); for (const k of [-1, 1]) b.ball('#f2603a', x + 0.12, 0.195, z + k * 0.025, 0.035, 0.012, 0.018, [0, -k * 0.4, 0]); }
      b.as('leaf').box('#1f4a36', x, 0.145, z, 0.055, 0.175, 0.14, 0.012);
    }
  }
  // ซอสข้นไหลย้อย: ฝาครอบด้านบนกับหยดรอบขอบ
  const drip = (b, c, x, y, z, r, h, n = 7, k = 0) => { b.as('gloss').ball(c, x, y, z, r, h, r); for (let i = 0; i < n; i++) { const a = i * 6.283 / n + k, l = 0.6 + ((i * 7 + k * 3) % 4) * 0.22; b.ball(c, x + Math.cos(a) * r * 0.86, y - h * 0.35 * l, z + Math.sin(a) * r * 0.86, r * 0.24, h * 0.75 * l, r * 0.24); } };
  const swirl2 = (b, x, y, z, s) => { b.as('grain'); for (const [k, h] of [[1, 0], [0.72, 0.6], [0.42, 1.1]]) for (let i = 0; i < 7; i++) { const a = i * 0.898 + h; b.ball('#fffaf2', x + Math.cos(a) * s * k * 0.62, y + h * s * 0.62, z + Math.sin(a) * s * k * 0.62, s * 0.45 * (0.5 + k / 2), s * 0.36, s * 0.45 * (0.5 + k / 2)); } b.ball('#fffaf2', x, y + s * 1.05, z, s * 0.24, s * 0.34, s * 0.24); };
  const DISH = {
    takoyaki(b) { plateB(b); // ทาโกะยากิ 5 ลูก ซอสไหลย้อย มายองเนสขีดซิกแซก
      for (const [x, z, k] of [[-0.13, -0.09, 0], [0.13, -0.09, 1], [0, 0.02, 2], [-0.13, 0.13, 3], [0.13, 0.13, 4]]) {
        b.as('baked').ball('#c07a35', x, 0.14, z, 0.108); b.ball('#dfa055', x, 0.125, z, 0.1085, 0.05, 0.1085); drip(b, '#3d1a0d', x, 0.2, z, 0.09, 0.055, 7, k);
        b.as('wet'); for (let i = 0; i < 5; i++) b.box('#fff3d6', x + (i - 2) * 0.031, 0.256 - Math.abs(i - 2) * 0.0085, z, 0.012, 0.01, 0.12 - Math.abs(i - 2) * 0.018, 0.004, [0, i % 2 ? 0.42 : -0.42, (2 - i) * 0.22]);
        b.as('leaf'); for (let i = 0; i < 5; i++) b.ball('#4c8f3a', x + Math.cos(i * 2.4 + k) * 0.045, 0.258, z + Math.sin(i * 2.4 + k) * 0.045, 0.011, 0.004, 0.007, [0, i, 0]);
      }
    },
    sushi(b) { b.as('wood').box('#c98a4a', 0, 0.045, 0.02, 0.62, 0.035, 0.46, 0.012); for (const k of [-1, 1]) b.box('#a56a32', k * 0.2, 0.015, 0.02, 0.05, 0.035, 0.42, 0.01); sushi(b); b.as('leaf'); leaf(b, '#4ea53c', 0.23, 0.08, 0.14, 0.6, 0.075); b.as('wet').ball('#a6cf5a', -0.24, 0.085, 0.16, 0.038, 0.03, 0.038); for (let i = 0; i < 3; i++) b.ball('#ffb3b8', -0.23 + i * 0.03, 0.08 + i * 0.012, 0.07, 0.04, 0.012, 0.032, [0.3, i, 0]); },
    teppan(b) { b.as('wood').cyl('#8a5a30', 0, 0.025, 0, 0.35, 0.33, 0.05, [0, 0, 0], 28); b.as('iron').cyl('#2a2e38', 0, 0.075, 0, 0.3, 0.27, 0.05, [0, 0, 0], 28); b.add(new T.TorusGeometry(0.29, 0.022, 8, 30), '#454c5a', { p: [0, 0.1, 0], r: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 6; i++) slab(b, i % 2 ? '#a4562a' : '#8d431f', -0.12 + (i % 2) * 0.09, 0.135 + (i >> 1) * 0.022, -0.1 + (i >> 1) * 0.1, 0.4 + i * 0.3, 0.15, 0.05); for (let i = 0; i < 3; i++) prawn(b, 0.13, 0.12, -0.13 + i * 0.13, 0.5 + i * 0.4, 0.55, 0.35); for (let i = 0; i < 3; i++) wedge(b, -0.05 + i * 0.09, 0.15, 0.2 - i * 0.015, i * 1.4, 0.75); b.as('baked'); for (let i = 0; i < 12; i++) b.ball('#f3d9a0', Math.cos(i * 2.4) * 0.05 * Math.sqrt(i), 0.2 - i * 0.004, Math.sin(i * 2.4) * 0.05 * Math.sqrt(i), 0.017, 0.012, 0.017); leaf(b, '#3f9a35', 0, 0.24, 0, 0.7, 0.07); },
    pizza(b) { b.as('wood').cyl('#c98a4a', 0, 0.02, 0, 0.36, 0.36, 0.04, [0, 0, 0], 30); at(b, 'bread', 0, 0.04, 0, [0, 0, 0], q => { crust(q); q.as('wet').cyl('#ffd04a', 0, 0.062, 0, 0.225, 0.225, 0.025, [0, 0, 0], 28); for (let i = 0; i < 7; i++) q.ball('#ffe486', Math.cos(i * 0.9) * 0.15, 0.075, Math.sin(i * 0.9) * 0.15, 0.05, 0.012, 0.04); }, 1.18); b.as('wet'); for (let i = 0; i < 6; i++) { const a = i * 1.257, r = i === 5 ? 0 : 0.165, x = Math.cos(a) * r, z = Math.sin(a) * r; b.cyl('#9e2417', x, 0.135, z, 0.066, 0.066, 0.02, [0, 0, 0], 18); b.cyl('#c8432e', x, 0.138, z, 0.057, 0.057, 0.02, [0, 0, 0], 16); for (let k = 0; k < 5; k++) b.ball('#e8836a', x + Math.cos(k * 2.4 + i) * 0.03, 0.148, z + Math.sin(k * 2.4 + i) * 0.03, 0.01, 0.003, 0.01); } for (let i = 0; i < 4; i++) leaf(b, '#3f9a35', Math.cos(i * 1.6 + 0.6) * 0.1, 0.16, Math.sin(i * 1.6 + 0.6) * 0.1, i * 1.9, 0.065, 0.15); },
    somtam(b) { plateB(b); b.as('leaf'); for (let i = 0; i < 3; i++) leaf(b, '#7cc04e', -0.2 + i * 0.03, 0.08 + i * 0.02, 0.15 - i * 0.12, 2.6 + i * 0.4, 0.14, 0.3); b.as('leaf'); for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 0.031 * Math.sqrt(i); b.box(['#d6e88c', '#b9d868', '#f3c777', '#e6efb0'][i % 4], Math.cos(a) * r, 0.075 + (40 - i) * 0.0036, Math.sin(a) * r, 0.2, 0.016, 0.02, 0.005, [Math.sin(i) * 0.3, a * 1.7, Math.cos(i * 1.3) * 0.35]); } for (let i = 0; i < 4; i++) wedge(b, Math.cos(i * 1.57 + 0.4) * 0.17, 0.13, Math.sin(i * 1.57 + 0.4) * 0.17, i * 1.8, 0.75); prawn(b, 0.02, 0.215, 0.02, 0.6, 0.6, 0.2); prawn(b, -0.12, 0.15, 0.13, 2.6, 0.5, 0.5); prawn(b, 0.15, 0.15, -0.09, 4.6, 0.5, 0.5); for (let i = 0; i < 4; i++) chili(b, Math.cos(i * 1.6) * 0.12, 0.2, Math.sin(i * 1.6) * 0.12, i); b.as('baked'); for (let i = 0; i < 9; i++) b.ball('#d79a52', Math.cos(i * 2.4 + 1) * 0.06 * Math.sqrt(i), 0.215 - i * 0.008, Math.sin(i * 2.4 + 1) * 0.06 * Math.sqrt(i), 0.022, 0.016, 0.016); lime(b, 0.24, 0.085, 0.12, -0.8); },
    tomyum(b) { bowlB(b, '#f7f2e6', '#e8682a', '#c9412c'); for (let i = 0; i < 3; i++) prawn(b, Math.cos(i * 2.1 + 0.5) * 0.14, 0.19, Math.sin(i * 2.1 + 0.5) * 0.14, i * 2.1, 0.62, 0.3); for (let i = 0; i < 3; i++) wedge(b, Math.cos(i * 2.1 + 1.6) * 0.19, 0.2, Math.sin(i * 2.1 + 1.6) * 0.19, -i * 2.1, 0.85); b.as('grain'); for (const [x, z] of [[0.02, 0.21], [-0.2, -0.1], [0.05, -0.03]]) { b.ball('#f3e4cb', x, 0.22, z, 0.055, 0.035, 0.055); b.cyl('#fbf5e8', x + 0.03, 0.205, z + 0.02, 0.02, 0.024, 0.05, [0.6, 0, 0.5], 8); } leaf(b, '#3f9a35', 0.1, 0.27, 0.07, 0.6); leaf(b, '#2f8230', -0.06, 0.27, -0.08, 2.4); for (const [x, z] of [[0.2, 0.12], [-0.1, 0.14], [0, -0.22]]) chili(b, x, 0.215, z, x * 9); b.as('gloss'); for (let i = 0; i < 9; i++) b.ball('#ffb14a', Math.cos(i * 2.4) * 0.27 * Math.sqrt((i + 1) / 10), 0.202, Math.sin(i * 2.4) * 0.27 * Math.sqrt((i + 1) / 10), 0.018, 0.004, 0.018); },
    clearsoup(b) { bowlB(b, '#e9f0f7', '#e9d894', '#4a78b8'); b.as('juicy'); for (let i = 0; i < 5; i++) { const a = i * 1.257; b.ball(i % 2 ? '#c9a07c' : '#b98a66', Math.cos(a) * 0.15, 0.205, Math.sin(a) * 0.15, 0.072, 0.066, 0.072); } for (let i = 0; i < 6; i++) leaf(b, ['#4ea53c', '#7cc04e', '#3a8a34'][i % 3], Math.cos(i * 1.05 + 0.5) * 0.2, 0.215 + (i % 2) * 0.02, Math.sin(i * 1.05 + 0.5) * 0.2, i * 1.3, 0.1); b.as('wet'); for (let i = 0; i < 4; i++) b.cyl('#ff8a2a', Math.cos(i * 1.6 + 1) * 0.07, 0.225, Math.sin(i * 1.6 + 1) * 0.07, 0.045, 0.045, 0.018, [0.4, i, 0.2], 12); for (let i = 0; i < 10; i++) b.cyl('#8fd05a', Math.cos(i * 2.4) * 0.24 * Math.sqrt(i / 10), 0.206, Math.sin(i * 2.4) * 0.24 * Math.sqrt(i / 10), 0.014, 0.014, 0.012, [0, 0, 0], 8); },
    friedrice(b) { plateB(b); grains(b, ['#f0c76c', '#f7dc97', '#e8b451'], 0, 0.05, 0, 0.21, 0.17, 0.21, 46); b.as('wet'); for (let i = 0; i < 16; i++) { const a = i * 2.4, u = (i + 1) / 18, r = Math.sqrt(1 - (1 - u) ** 2) * 0.215; b.box(['#4ea53c', '#ff8a2a', '#ffe07a', '#e8443a'][i % 4], Math.cos(a) * r, 0.06 + (1 - u) * 0.17, Math.sin(a) * r, 0.034, 0.026, 0.034, 0.008, [i, i, 0]); } prawn(b, 0, 0.215, 0, 0.4, 0.56, 0.15); prawn(b, -0.08, 0.13, 0.16, 2.2, 0.5, 0.7); prawn(b, 0.12, 0.13, 0.14, 4.4, 0.5, 0.7); for (let i = 0; i < 3; i++) cuke(b, -0.23 + i * 0.05, 0.085, 0.1 + i * 0.05, 0.6); lime(b, 0.23, 0.08, 0.05, -0.8); leaf(b, '#3f9a35', 0, 0.3, -0.03, 0.8, 0.07); },
    kale(b) { plateB(b); b.as('gloss').cyl('#6b3514', 0, 0.056, 0, 0.21, 0.22, 0.012, [0, 0, 0], 28); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.055 * Math.sqrt(i * 1.3); leaf(b, ['#2f7d2f', '#46963a', '#256a2b'][i % 3], Math.cos(a) * r, 0.085 + (14 - i) * 0.009, Math.sin(a) * r, i * 1.7, 0.125, (i % 3 - 1) * 0.35); } b.as('wet'); for (let i = 0; i < 6; i++) b.cyl('#a8d774', Math.cos(i * 1.1) * 0.17, 0.09, Math.sin(i * 1.1) * 0.17, 0.02, 0.02, 0.13, [1.3, i, 0], 8); for (let i = 0; i < 6; i++) slab(b, i % 2 ? '#a4562a' : '#8d431f', Math.cos(i * 2.4) * 0.05 * Math.sqrt(i * 2), 0.17 + (6 - i) * 0.006, Math.sin(i * 2.4) * 0.05 * Math.sqrt(i * 2), i * 1.9, 0.12, 0.045); for (let i = 0; i < 4; i++) chili(b, Math.cos(i * 1.7) * 0.13, 0.19, Math.sin(i * 1.7) * 0.13, i); b.as('baked'); for (let i = 0; i < 8; i++) b.ball('#f3d9a0', Math.cos(i * 2.4 + 1) * 0.15 * Math.sqrt(i / 8), 0.21 - i * 0.006, Math.sin(i * 2.4 + 1) * 0.15 * Math.sqrt(i / 8), 0.02, 0.015, 0.02); },
    redcurry(b) { bowlB(b, '#25406e', '#d9512a', '#e9c25a'); for (let i = 0; i < 3; i++) prawn(b, Math.cos(i * 2.1) * 0.13, 0.19, Math.sin(i * 2.1) * 0.13, i * 2.1 + 1, 0.62, 0.3); for (let i = 0; i < 3; i++) wedge(b, Math.cos(i * 2.1 + 1.05) * 0.18, 0.195, Math.sin(i * 2.1 + 1.05) * 0.18, i * 2, 0.8); cream(b, 0.203, 0.25); for (const [x, z, a] of [[0, 0, 0.4], [0.07, -0.03, 1.9], [-0.05, 0.05, 3.4]]) leaf(b, '#3a8f3a', x, 0.27, z, a, 0.08, 0.35); for (let i = 0; i < 4; i++) chili(b, Math.cos(i * 1.6 + 0.7) * 0.23, 0.212, Math.sin(i * 1.6 + 0.7) * 0.23, i); },
    greencurry(b) { bowlB(b, '#f4ead2', '#93b34c', '#7a5230'); for (let i = 0; i < 5; i++) slab(b, i % 2 ? '#c99a76' : '#b98562', Math.cos(i * 1.257) * 0.13, 0.215, Math.sin(i * 1.257) * 0.13, i * 1.4, 0.13, 0.05); b.as('wet'); for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.5; b.ball('#5f9f3a', Math.cos(a) * 0.22, 0.205, Math.sin(a) * 0.22, 0.044); b.ball('#d8ecae', Math.cos(a) * 0.22, 0.236, Math.sin(a) * 0.22, 0.026, 0.013, 0.026); } cream(b, 0.203, 0.245); for (const [x, z, a] of [[0, 0, 0.2], [0.06, 0.04, 1.8], [-0.06, 0.02, 3.6]]) leaf(b, '#2f7d32', x, 0.275, z, a, 0.085, 0.35); for (let i = 0; i < 3; i++) chili(b, Math.cos(i * 2.1 + 0.2) * 0.07, 0.25, Math.sin(i * 2.1 + 0.2) * 0.07, i); },
    friedeggs(b) { plateB(b); for (const [x, z, y, q, k] of [[-0.075, 0.035, 0.05, 1, 0], [0.095, -0.05, 0.068, 0.9, 5]]) { const E = a => 0.155 * q * (1 + 0.1 * Math.sin(a * 3 + k) + 0.05 * Math.sin(a * 7 + k)); b.as('gloss').slab(64, 16, 0.016, E, (r, a) => 0.012 * (1 - r * r) + (r > 0.85 ? 0.008 * Math.sin(a * 26) : 0), (r, a, t) => t ? '#c07a2c' : mixC('#fffaf0', '#c98434', smooth(0.8, 1, r + 0.06 * Math.sin(a * 9 + k))), { p: [x, y, z] }); b.ball('#ffa51a', x + 0.01, y + 0.026, z, 0.058 * q, 0.036 * q, 0.056 * q); } wedge(b, -0.2, 0.085, 0.16, 0.6, 0.55); leaf(b, '#3f9a35', 0.2, 0.09, 0.12, 0.8, 0.07); },
    friedchicken(b) { plateB(b); b.as('cloth').box('#f6e6c4', 0, 0.062, 0, 0.42, 0.012, 0.34, 0.005, [0, 0.3, 0]); drumFried(b, -0.05, 0.14, -0.09, 0.25, 0.85, 1); drumFried(b, -0.05, 0.14, 0.09, -0.3, 0.85, 4); drumFried(b, -0.03, 0.255, 0, 0.05, 0.85, 9); cup(b, 0.21, 0.17, '#c23a1d'); leaf(b, '#3f9a35', -0.24, 0.09, 0.05, 2.6, 0.08); },
    porkfry(b) { plateB(b); b.as('cloth').box('#f6e6c4', 0, 0.062, 0, 0.42, 0.012, 0.34, 0.005, [0, 0.3, 0]); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.052 * Math.sqrt(i * 1.4); b.as('baked').box(['#c8792a', '#dd9437', '#b5651f'][i % 3], Math.cos(a) * r - 0.03, 0.1 + (9 - i) * 0.014, Math.sin(a) * r, 0.17, 0.065, 0.085, 0.03, [0.2 * (i % 3 - 1), i * 1.3, 0.15]); } for (let i = 0; i < 22; i++) b.ball(i % 3 ? '#f4d48a' : '#e0a94a', Math.cos(i * 2.4) * 0.038 * Math.sqrt(i) - 0.03, 0.235 - i * 0.0055, Math.sin(i * 2.4) * 0.038 * Math.sqrt(i), 0.022, 0.014, 0.02, [i, i, 0]); for (let i = 0; i < 3; i++) cuke(b, 0.1 + i * 0.05, 0.085, 0.2 - i * 0.05, -0.6); cup(b, 0.21, -0.12, '#c23a1d'); leaf(b, '#3f9a35', -0.03, 0.26, 0, 0.8, 0.07); },
    tempura(b) { plateB(b); b.as('cloth').box('#f7efdc', 0, 0.062, 0, 0.44, 0.012, 0.36, 0.005, [0, -0.2, 0]); for (let i = 0; i < 4; i++) at(b, 'baked', -0.02 + (i % 2) * 0.03, [0.115, 0.115, 0.115, 0.2][i], [-0.12, 0, 0.11, -0.03][i], [0.05, [1.45, 1.6, 1.75, 0.95][i], 0], q => { for (let k = 0; k < 6; k++) q.ball(k % 2 ? '#f3c566' : '#e6ac45', Math.sin(k * 0.5) * 0.018, 0.0 + Math.cos(k) * 0.01, 0.16 - k * 0.062, 0.056 - k * 0.003, 0.052 - k * 0.003, 0.05); for (let k = 0; k < 10; k++) q.ball('#ffe3a0', Math.cos(k * 2.4) * 0.05, Math.sin(k * 2.4) * 0.048, 0.15 - k * 0.032, 0.017); q.as('wet'); for (const k of [-1, 1]) q.ball('#ef5a35', k * 0.03, 0, -0.23, 0.028, 0.012, 0.06, [0, -k * 0.5, 0]); }, 0.98); for (const [x, z, a] of [[0.2, -0.05, 0.5], [0.17, -0.15, 1.4]]) { leaf(b, '#8fae46', x, 0.13, z, a, 0.12, 0.5); b.as('baked'); for (let k = 0; k < 5; k++) b.ball('#f0c566', x + Math.cos(k * 2.4) * 0.06, 0.14, z + Math.sin(k * 2.4) * 0.05, 0.025); } cup(b, 0.02, 0.23, '#6b3a14'); lime(b, -0.2, 0.085, 0.14, 0.6); },
    mooping(b) { plateB(b); b.as('leaf').box('#3f8f3f', 0, 0.062, 0, 0.5, 0.014, 0.4, 0.006, [0, 0.12, 0]); b.box('#7cbf5c', 0, 0.066, 0, 0.5, 0.014, 0.018, 0.005, [0, 0.12, 0]); for (let i = 0; i < 3; i++) skewer(b, -0.11 + i * 0.1, 0.02, 0.08 * (i - 1), q => { for (let k = 0; k < 4; k++) { q.as('juicy').box(k % 2 ? '#7a3614' : '#93481c', 0, 0.02, -0.21 + k * 0.105, 0.095, 0.06, 0.1, 0.026, [0, (k % 2) * 0.2 - 0.1, 0.05]); q.as('char'); for (const u of [-1, 1]) q.box('#2a1008', u * 0.022, 0.049, -0.21 + k * 0.105, 0.012, 0.008, 0.085, 0.003, [0, 0.5, 0]); } }); cup(b, 0.23, -0.06, '#8a3315'); grains(b, ['#fffdf4', '#efe8d2'], 0.21, 0.06, 0.13, 0.085, 0.09, 0.08, 16); },
    bbqshrimp(b) { plateB(b); b.as('leaf').box('#3f8f3f', 0, 0.062, 0, 0.5, 0.014, 0.4, 0.006, [0, -0.15, 0]); for (let i = 0; i < 2; i++) skewer(b, -0.11 + i * 0.19, 0, 0.1 * (0.5 - i), q => { for (let k = 0; k < 5; k++) { const z = -0.23 + k * 0.105; if (k % 2) { q.as('wet').ball('#e23b2c', 0, 0.025, z, 0.062, 0.058, 0.05); q.as('char').box('#4a150c', 0, 0.082, z, 0.05, 0.006, 0.012, 0.002, [0, 0.6, 0]); } else at(q, 'juicy', 0, 0, z, [0, 1.2, 0], e => shrimp(e, '#ff7a35', '#ffc79c', 0, 0, 0), 0.72); } }); lime(b, 0.24, 0.09, 0.05, 0.9); cup(b, 0.0, 0.235, '#5f9a2c'); leaf(b, '#4ea53c', -0.24, 0.1, 0.02, 1.2, 0.08); },
    mangorice(b) { plateB(b); grains(b, ['#fffef8', '#f6efdc'], -0.1, 0.05, 0, 0.15, 0.14, 0.17, 36); b.as('gloss').ball('#fffdf6', -0.1, 0.15, 0, 0.11, 0.05, 0.12); for (let i = 0; i < 4; i++) b.ball('#fffdf6', -0.1 + Math.cos(i * 1.7) * 0.115, 0.12 - (i % 2) * 0.02, Math.sin(i * 1.7) * 0.125, 0.026, 0.05, 0.026); b.as('baked'); for (let i = 0; i < 9; i++) b.ball('#e9b93e', -0.1 + Math.cos(i * 2.4) * 0.032 * Math.sqrt(i), 0.202 - i * 0.003, Math.sin(i * 2.4) * 0.032 * Math.sqrt(i), 0.013); b.as('wet'); for (let i = 0; i < 6; i++) b.ball(i % 2 ? '#ffb31a' : '#ffc93f', 0.13 + Math.sin(i * 0.63) * 0.03, 0.1 + Math.sin(i * 0.63) * 0.02, -0.17 + i * 0.066, 0.115 - Math.abs(i - 2.5) * 0.011, 0.05, 0.03, [0.55, 0.12, 0]); leaf(b, '#4ea53c', -0.2, 0.1, 0.17, 0.5, 0.08); leaf(b, '#6fbf4a', -0.13, 0.1, 0.21, -0.5, 0.07); },
    pudding(b) { b.as('china').cyl('#ffd3e4', 0, 0.03, 0, 0.29, 0.2, 0.05, [0, 0, 0], 30); b.add(new T.TorusGeometry(0.283, 0.016, 10, 56), '#ff8fb8', { p: [0, 0.053, 0], r: [Math.PI / 2, 0, 0] }); b.as('gloss').cyl('#a4500f', 0, 0.058, 0, 0.225, 0.225, 0.012, [0, 0, 0], 30); b.as('wet').add(new T.LatheGeometry([[0.2, 0.055], [0.198, 0.075], [0.158, 0.245], [0.14, 0.262], [0.001, 0.262]].map(q => new T.Vector2(...q)), 48), '#f6d98c', {}); b.as('gloss').cyl('#8f3f0c', 0, 0.262, 0, 0.143, 0.156, 0.024, [0, 0, 0], 30); for (let i = 0; i < 9; i++) { const a = i * 0.698, l = 0.035 + ((i * 5) % 4) * 0.018; b.ball('#9c480f', Math.cos(a) * 0.158, 0.25 - l * 0.7, Math.sin(a) * 0.158, 0.024, l, 0.02, [0, -a, 0]); } swirl2(b, 0, 0.292, 0, 0.082); b.as('gloss').ball('#d3162f', 0, 0.392, 0, 0.04); b.as('leaf').cyl('#5b7a2a', 0.015, 0.45, 0, 0.005, 0.005, 0.07, [0, 0, -0.3], 5); leaf(b, '#4ea53c', 0.09, 0.32, 0.03, 0.2, 0.06, 0.4); },
  };
  Object.assign(DISH, {
    baopork(b) { basket(b); for (const [x, z] of [[-0.13, -0.08], [0.13, -0.08], [0, 0.13]]) bao(b, x, 0.12, z, 0.7); },
    hakao(b) { basket(b); for (const [x, z] of [[-0.13, -0.09], [0.13, -0.09], [0, 0.12]]) { b.as('grain').ball('#e9a583', x, 0.175, z + 0.012, 0.098, 0.045, 0.062); b.ball('#fbeee4', x, 0.18, z - 0.016, 0.118, 0.066, 0.064); for (let k = -4; k < 5; k++) b.ball(k % 2 ? '#fffaf4' : '#f1ddd0', x + k * 0.025, 0.232 - k * k * 0.0036, z + 0.006 - Math.abs(k) * 0.003, 0.016, 0.03, 0.05, [0.35, 0, -k * 0.13]); } },
    steamegg(b) { bowlB(b, '#8fc7c0', '#ffd873', '#3f8f86'); prawn(b, -0.06, 0.2, -0.04, 0.5, 0.62, 0.25); prawn(b, 0.1, 0.2, 0.07, 3.4, 0.58, 0.25); b.as('wet'); for (let i = 0; i < 12; i++) b.cyl('#8fd05a', Math.cos(i * 2.4) * 0.24 * Math.sqrt((i + 1) / 12), 0.21, Math.sin(i * 2.4) * 0.24 * Math.sqrt((i + 1) / 12), 0.016, 0.016, 0.014, [0, 0, 0], 8); for (let i = 0; i < 3; i++) b.cyl('#ff8a2a', Math.cos(i * 2.1 + 1) * 0.18, 0.212, Math.sin(i * 2.1 + 1) * 0.18, 0.035, 0.035, 0.016, [0, 0, 0], 12); leaf(b, '#3f9a35', 0.02, 0.27, 0.02, 0.8, 0.06); },
    steamfish(b) { plateB(b); b.as('gloss').cyl('#8a5a24', 0, 0.056, 0, 0.25, 0.25, 0.012, [0, 0, 0], 28); for (let i = 0; i < 5; i++) leaf(b, i % 2 ? '#7cc04e' : '#4ea53c', Math.cos(i * 1.257) * 0.2, 0.085, Math.sin(i * 1.257) * 0.19, i * 1.4, 0.12); at(b, 'juicy', 0, 0.07, 0, [0, 0.25, 0], q => fish(q, '#8d9da0', '#e6e7de'), 1.02); for (let i = 0; i < 3; i++) wedge(b, -0.12 + i * 0.13, 0.12, 0.2 - (i % 2) * 0.03, i * 1.7, 0.75); b.as('leaf'); for (let i = 0; i < 9; i++) b.box(i % 3 ? '#8fce4e' : '#f0e2a0', -0.12 + i * 0.032, 0.24, Math.sin(i * 2) * 0.03, 0.1, 0.012, 0.014, 0.004, [0, i * 1.3, 0.1]); chili(b, 0.03, 0.255, 0.03, 1); chili(b, -0.09, 0.25, -0.03, 2.2); lime(b, 0.24, 0.09, -0.12, 0.6); },
    shrimppizza(b) { b.as('wood').cyl('#c98a4a', 0, 0.02, 0, 0.36, 0.36, 0.04, [0, 0, 0], 30); at(b, 'bread', 0, 0.04, 0, [0, 0, 0], q => { crust(q); q.as('wet').cyl('#ffd04a', 0, 0.062, 0, 0.225, 0.225, 0.025, [0, 0, 0], 28); for (let i = 0; i < 8; i++) q.ball(i % 2 ? '#ffe486' : '#f7ab35', Math.cos(i * 0.8) * 0.15, 0.075, Math.sin(i * 0.8) * 0.15, 0.05, 0.012, 0.04); }, 1.18); for (let i = 0; i < 5; i++) prawn(b, Math.cos(i * 1.257) * 0.15, 0.12, Math.sin(i * 1.257) * 0.15, -i * 1.257 + 1, 0.52, 0.2); for (let i = 0; i < 4; i++) leaf(b, '#3f9a35', Math.cos(i * 1.6 + 0.4) * 0.07, 0.17, Math.sin(i * 1.6 + 0.4) * 0.07, i * 1.9, 0.06, 0.15); },
    eggtart(b) { plateB(b); for (const [x, z] of [[-0.13, -0.08], [0.13, -0.08], [0, 0.13]]) { b.as('bread').cyl('#d99243', x, 0.11, z, 0.125, 0.095, 0.1, [0, 0, 0], 20); b.add(new T.TorusGeometry(0.115, 0.02, 6, 20), '#efb866', { p: [x, 0.16, z], r: [Math.PI / 2, 0, 0] }); b.as('wet').cyl('#ffc72e', x, 0.158, z, 0.105, 0.105, 0.02, [0, 0, 0], 20); for (let k = 0; k < 7; k++) b.ball(['#7a3410', '#a85a1c', '#d08a2a'][k % 3], x + Math.cos(k * 2.4 + x * 9) * 0.03 * Math.sqrt(k), 0.167, z + Math.sin(k * 2.4 + x * 9) * 0.03 * Math.sqrt(k), 0.026 - (k % 3) * 0.004, 0.005, 0.02, [0, k, 0]); } },
    berrycake(b) { plateB(b); b.as('bread').cyl('#f0c070', 0, 0.1, 0, 0.23, 0.23, 0.09, [0, 0, 0], 28); b.as('wet').cyl('#ef3d5c', 0, 0.16, 0, 0.235, 0.235, 0.035, [0, 0, 0], 28); b.as('bread').cyl('#f0c070', 0, 0.215, 0, 0.23, 0.23, 0.08, [0, 0, 0], 28); b.as('grain').cyl('#fffaf2', 0, 0.275, 0, 0.242, 0.242, 0.05, [0, 0, 0], 28); for (let i = 0; i < 8; i++) b.ball('#fffaf2', Math.cos(i * 0.785) * 0.185, 0.31, Math.sin(i * 0.785) * 0.185, 0.05, 0.045, 0.05); b.as('wet'); for (const [x, z] of [[0, -0.06], [-0.07, 0.05], [0.07, 0.05]]) straw(b, x, 0.29, z, 0.72); },
    mangoshake(b) { shake(b, [['#f5a50f', 2], ['#fbbf38', 2]], '#2f9a45', (b, y) => { b.box('#ffb52a', -0.05, y - 0.02, 0.07, 0.085, 0.075, 0.085, 0.015, [0.2, 0.6, 0]); b.box('#ffc94a', 0.05, y - 0.04, 0.09, 0.07, 0.06, 0.07, 0.015, [0, 0.2, 0.3]); }); },
    berryshake(b) { shake(b, [['#ec4668', 2], ['#f77f97', 2]], '#3049d8', (b, y) => straw(b, -0.04, y - 0.05, 0.06, 0.8)); },
    cocoshake(b) { shake(b, [['#f3eee3', 2], ['#fffdf8', 2]], '#2fa7a0', (b, y) => { for (let i = 0; i < 6; i++) b.box(i % 2 ? '#fffdf6' : '#e9dcc0', Math.cos(i * 1.05) * 0.09, y - 0.045, Math.sin(i * 1.05) * 0.09, 0.09, 0.012, 0.03, 0.004, [i, i, 0.3]); b.as('wood').ball('#7b4a28', -0.05, y, 0.06, 0.055, 0.045, 0.055); }); },
    twinshake(b) { shake(b, [['#f7a514', 3], ['#fbb23a', 1], ['#ee3f63', 1], ['#f0527a', 3]], '#7f45cc', (b, y) => { straw(b, -0.06, y - 0.06, 0.05, 0.7); b.box('#ffb52a', 0.06, y - 0.03, 0.08, 0.08, 0.07, 0.08, 0.015, [0.2, 0.6, 0]); }); },
    ramen(b) { bowlB(b, '#c8372d', '#d9964a', '#fff2dc'); b.as('wet'); noodles(b, ['#f3dfa8', '#fbeecb', '#e8cc8c'], 0.17, 0.95); for (let i = 0; i < 3; i++) slab(b, i % 2 ? '#b9744a' : '#a4562a', -0.16 + i * 0.03, 0.235 + i * 0.012, -0.08 + i * 0.09, 0.5 + i * 0.2, 0.17, 0.045); boiledEgg(b, 0.13, 0.26, 0.09, 0.4); boiledEgg(b, 0.17, 0.25, -0.05, 1.3); b.as('wet'); for (let i = 0; i < 9; i++) b.cyl('#8fd05a', Math.cos(i * 2.4) * 0.05 * Math.sqrt(i), 0.3 - i * 0.004, Math.sin(i * 2.4) * 0.05 * Math.sqrt(i), 0.018, 0.018, 0.014, [0.2, 0, 0.2], 8); },
    padthai(b) { plateB(b); b.as('wet'); noodles(b, ['#e08a3c', '#f0a552', '#c9702a'], 0.04, 1.4); b.as('baked'); for (let i = 0; i < 6; i++) b.ball('#ffc93a', Math.cos(i * 1.05) * 0.15, 0.17, Math.sin(i * 1.05) * 0.15, 0.05, 0.022, 0.035, [0, i, 0]); prawn(b, -0.06, 0.22, -0.03, 0.6, 0.62, 0.2); prawn(b, 0.11, 0.18, 0.08, 2.6, 0.55, 0.3); prawn(b, -0.1, 0.17, 0.13, 4.4, 0.55, 0.3); b.as('baked'); for (let i = 0; i < 9; i++) b.ball('#d79a52', 0.2 + Math.cos(i * 2.4) * 0.018 * Math.sqrt(i), 0.09 - i * 0.002, -0.14 + Math.sin(i * 2.4) * 0.018 * Math.sqrt(i), 0.018); lime(b, 0.25, 0.085, 0.06, -0.8); leaf(b, '#4ea53c', 0.02, 0.29, -0.02, 0.8, 0.07); },
    spaghetti(b) { plateB(b); b.as('wet'); noodles(b, ['#f3dfa8', '#fbeecb', '#e8cc8c'], 0.04, 1.4); b.as('wet').ball('#d8321f', 0, 0.19, 0, 0.17, 0.045, 0.16); for (let i = 0; i < 6; i++) b.ball('#e8452b', Math.cos(i * 1.05) * 0.14, 0.17, Math.sin(i * 1.05) * 0.13, 0.055, 0.025, 0.05); b.as('juicy'); for (const [x, z] of [[-0.08, -0.03], [0.09, -0.04], [0.01, 0.09]]) b.ball('#7a3f1f', x, 0.245, z, 0.065); leaf(b, '#3f9a35', 0, 0.31, 0, 0.7, 0.07); leaf(b, '#3f9a35', 0.04, 0.305, 0.04, 2.4, 0.06); },
    bibimbap(b) { bowlB(b, '#3b3a42', '#fffdf4', '#5a5964'); grains(b, ['#fffdf4', '#f3ecd8'], 0, 0.17, 0, 0.27, 0.06, 0.27, 40); for (let i = 0; i < 4; i++) slab(b, i % 2 ? '#a4562a' : '#8d431f', -0.17 + (i % 2) * 0.05, 0.25 + i * 0.006, -0.08 + i * 0.055, 0.4 + i, 0.13, 0.04); b.as('wet'); for (let i = 0; i < 10; i++) b.box(i % 2 ? '#ff8a2a' : '#ffb04a', 0.17 + (i % 3 - 1) * 0.025, 0.25 + (i % 4) * 0.008, -0.1 + i * 0.02, 0.12, 0.016, 0.018, 0.004, [0, i * 0.5, 0]); for (let i = 0; i < 12; i++) leaf(b, ['#2f7d2f', '#46963a', '#256a2b'][i % 3], -0.15 + (i % 4) * 0.028, 0.245 + (i % 3) * 0.008, 0.12 + (i >> 2) * 0.03, i * 1.3, 0.055, 0.2); b.as('juicy'); for (let i = 0; i < 12; i++) b.box(['#6b3216', '#8a4822', '#54240f'][i % 3], 0.1 + (i % 4) * 0.028, 0.245 + (i % 3) * 0.01, 0.12 + (i >> 2) * 0.03, 0.075, 0.02, 0.03, 0.009, [0.2, i * 1.1, 0.1]); friedEgg(b, 0.01, 0.275, 0.05, 1.05); b.as('wet').ball('#d8321f', 0.02, 0.27, -0.15, 0.055, 0.035, 0.05); b.as('baked'); for (let i = 0; i < 8; i++) b.ball('#fff3cf', Math.cos(i * 2.4) * 0.07 * Math.sqrt(i), 0.3, Math.sin(i * 2.4) * 0.07 * Math.sqrt(i), 0.012, 0.007, 0.009); },
    okonomiyaki(b) { plateB(b); b.as('baked').cyl('#d99a48', 0, 0.1, 0, 0.27, 0.26, 0.09, [0, 0, 0], 28); b.as('leaf'); for (let i = 0; i < 12; i++) b.ball(i % 2 ? '#8fd24f' : '#5fae33', Math.cos(i * 0.524) * 0.255, 0.11, Math.sin(i * 0.524) * 0.255, 0.05, 0.03, 0.04); b.as('juicy').cyl('#5a2712', 0, 0.152, 0, 0.225, 0.235, 0.02, [0, 0, 0], 28); b.as('plain'); for (let i = -2; i < 3; i++) for (const q of [0.6, -0.97]) b.box('#fff3cf', Math.cos(q) * i * 0.075, 0.166, -Math.sin(q) * i * 0.075, 0.016, 0.012, 0.4 - Math.abs(i) * 0.08, 0.004, [0, q, 0]); friedEgg(b, 0, 0.185, 0, 0.95); },
    omeletrice(b) { plateB(b); grains(b, ['#fffdf4', '#f3ecd8'], 0, 0.05, 0, 0.23, 0.15, 0.22, 40); b.as('baked').ball('#f2b63a', 0, 0.185, 0, 0.2, 0.075, 0.18); for (let i = 0; i < 10; i++) b.ball(i % 2 ? '#e39a26' : '#ffd367', Math.cos(i * 0.628) * 0.17, 0.175, Math.sin(i * 0.628) * 0.155, 0.055, 0.03, 0.045); b.as('gloss'); for (let i = 0; i < 5; i++) b.ball('#d8321f', -0.1 + i * 0.05, 0.262 - Math.abs(i - 2) * 0.009, (i % 2) * 0.05 - 0.025, 0.036, 0.012, 0.022); for (let i = 0; i < 3; i++) cuke(b, -0.23 + i * 0.05, 0.085, 0.13 + i * 0.05, 0.6); leaf(b, '#3f9a35', 0.02, 0.28, -0.05, 0.8, 0.06); },
    grillsquid(b) { plateB(b); b.as('leaf').box('#3f8f3f', 0, 0.062, 0, 0.5, 0.014, 0.4, 0.006, [0, 0.12, 0]); for (let i = 0; i < 3; i++) skewer(b, -0.12 + i * 0.12, 0, 0.08 * (i - 1), q => { for (let k = 0; k < 4; k++) { const z = -0.2 + k * 0.1; q.as('juicy').cyl(k % 2 ? '#e58a70' : '#d8755c', 0, 0.02, z, 0.05, 0.056, 0.085, [Math.PI / 2, 0, 0], 14); q.as('char').box('#4a1a10', 0, 0.072, z, 0.06, 0.008, 0.012, 0.003, [0, 0.4, 0]); } q.as('juicy'); for (const k of [-1, 0, 1]) q.ball('#c2405e', k * 0.028, 0.015, -0.29, 0.018, 0.016, 0.055, [0, -k * 0.4, 0]); }); cup(b, 0.25, -0.1, '#5f9a2c'); lime(b, 0.24, 0.09, 0.1, 0.9); },
    homok(b) { plateB(b); // กระทงใบตองสี่มุม ห่อหมกแน่น ราดหัวกะทิ
      b.as('leaf'); for (let i = 0; i < 4; i++) { const a = i * 1.571, c = Math.cos(a), q = Math.sin(a); b.box(i % 2 ? '#4f8f3c' : '#457f35', c * 0.235, 0.135, q * 0.235, 0.014, 0.17, 0.46, 0.004, [q * 0.22, -a, -c * 0.22]).box('#79ad50', c * 0.256, 0.213, q * 0.256, 0.02, 0.012, 0.47, 0.004, [0, -a, 0]); for (let k = -3; k < 4; k++) b.box('#6aa048', c * 0.246 - q * k * 0.06, 0.135, q * 0.246 + c * k * 0.06, 0.006, 0.15, 0.004, 0.001, [q * 0.22, -a, -c * 0.22]); b.box('#5a9a42', (c - q) * 0.235, 0.14, (q + c) * 0.235, 0.05, 0.16, 0.05, 0.012, [0, 0.785, 0]).box('#e0c48a', (c - q) * 0.258, 0.17, (q + c) * 0.258, 0.012, 0.012, 0.07, 0.003, [0, -a - 0.785 + 1.571, 0]); }
      b.as('juicy').box('#d9762c', 0, 0.12, 0, 0.45, 0.12, 0.45, 0.05).ball('#d9762c', 0, 0.155, 0, 0.21, 0.075, 0.21); for (let i = 0; i < 16; i++) b.ball(['#e88a3a', '#cf6a24', '#f0a056'][i % 3], Math.cos(i * 2.4) * 0.043 * Math.sqrt(i), 0.195 - i * 0.0012, Math.sin(i * 2.4) * 0.043 * Math.sqrt(i), 0.05, 0.028, 0.045, [i, i, 0]); b.as('gloss').ball('#fffaf0', 0, 0.225, 0, 0.125, 0.022, 0.115); for (let i = 0; i < 5; i++) b.ball('#fffaf0', Math.cos(i * 1.257) * 0.115, 0.215, Math.sin(i * 1.257) * 0.105, 0.035, 0.014, 0.03); b.as('leaf'); for (let i = 0; i < 9; i++) b.box('#2f6f30', Math.cos(i * 2.4) * 0.06, 0.247, Math.sin(i * 2.4) * 0.05, 0.09, 0.005, 0.009, 0.002, [0, i * 1.3, 0]); for (let i = 0; i < 4; i++) chili(b, Math.cos(i * 1.6 + 0.3) * 0.07, 0.25, Math.sin(i * 1.6 + 0.3) * 0.06, i); },
    khaosoi(b) { bowlB(b, '#f2e4c8', '#dc8a2c', '#7a4a2a'); b.as('wet'); noodles(b, ['#f0c25a', '#f7d47c', '#e0aa42'], 0.16, 0.95); for (let i = 0; i < 4; i++) slab(b, i % 2 ? '#b9744a' : '#a4562a', -0.15 + i * 0.045, 0.235 + i * 0.008, 0.12 - i * 0.02, 0.5 + i * 0.5, 0.13, 0.05);
      b.as('baked'); for (let i = 0; i < 26; i++) b.box(['#e8a83c', '#f3c260', '#d18e2a'][i % 3], Math.cos(i * 2.4) * 0.024 * Math.sqrt(i) + 0.03, 0.3 + (26 - i) * 0.0035, Math.sin(i * 2.4) * 0.024 * Math.sqrt(i) - 0.05, 0.15, 0.013, 0.015, 0.004, [Math.sin(i * 1.7) * 0.6, i * 1.9, Math.cos(i * 2.3) * 0.5]); cream(b, 0.207, 0.25); lime(b, 0.19, 0.25, 0.12, 0.8); b.as('wet'); for (let i = 0; i < 6; i++) b.ball(i % 2 ? '#b45a8a' : '#e6c8dc', -0.17 + (i % 3) * 0.035, 0.24 + (i > 2 ? 0.02 : 0), -0.12 + (i % 2) * 0.04, 0.03, 0.016, 0.024); leaf(b, '#3f9a35', 0.04, 0.42, -0.04, 0.9, 0.07); },
    crepe(b) { plateB(b); for (const [x, z, a, y] of [[-0.09, -0.03, 0.5, 0.085], [0.09, 0.03, 0.35, 0.115]]) at(b, 'baked', x, y, z, [0, a, 0], q => { for (let k = 0; k < 4; k++) q.add(new T.CylinderGeometry(0.25 - k * 0.012, 0.25 - k * 0.012, 0.014, 26, 1, false, 0, 1.6), (px, py, pz) => mixC('#f0c878', '#c98a3c', smooth(0.42, 0.75, n3(px * 13 + k, k, pz * 13))), { p: [-0.12, k * 0.019, -0.12] }); });
      b.as('gloss'); for (let i = 0; i < 9; i++) b.ball('#d92b48', -0.17 + i * 0.045, 0.192, Math.sin(i * 1.9) * 0.08, 0.036, 0.009, 0.018, [0, i, 0]); swirl2(b, 0.03, 0.19, 0.02, 0.1); b.as('wet'); straw(b, -0.13, 0.185, 0.08, 0.72); straw(b, 0.15, 0.185, -0.05, 0.62); straw(b, 0.03, 0.3, 0.02, 0.6); leaf(b, '#4ea53c', 0.09, 0.3, 0.06, 0.6, 0.055); b.as('plain'); for (let i = 0; i < 20; i++) b.ball('#ffffff', Math.cos(i * 2.4) * 0.055 * Math.sqrt(i), 0.075 + (i < 9 ? 0.12 : 0), Math.sin(i * 2.4) * 0.055 * Math.sqrt(i), 0.007); },
    donburi(b) { bowlB(b, '#2c3e5c', '#fffdf4', '#c9a24a'); grains(b, ['#fffdf4', '#f3ecd8'], 0, 0.17, 0, 0.27, 0.07, 0.27, 150); b.as('wet'); for (let i = 0; i < 7; i++) { const a = -1.9 + i * 0.52; at(b, 'juicy', Math.cos(a) * 0.12, 0.262, Math.sin(a) * 0.12, [0.32 * Math.sin(a), -a, -0.32 * Math.cos(a)], q => { q.box(i % 2 ? '#ff8a5c' : '#f4735a', 0, 0, 0, 0.19, 0.022, 0.095, 0.009); for (let k = -2; k < 3; k++) q.box('#ffd2bf', k * 0.036, 0.0125, 0, 0.007, 0.002, 0.082, 0.001, [0, 0.35, 0]); }); }
      b.as('leaf'); for (let i = 0; i < 14; i++) b.box('#1f3f30', -0.02 + Math.cos(i * 2.4) * 0.015 * Math.sqrt(i), 0.29 + (i % 4) * 0.006, 0.02 + Math.sin(i * 2.4) * 0.015 * Math.sqrt(i), 0.1, 0.005, 0.012, 0.002, [0.2, i * 1.3, 0.2]); b.as('wet').ball('#a6cf5a', -0.18, 0.262, 0.1, 0.038, 0.03, 0.038); b.as('gloss'); for (let i = 0; i < 12; i++) b.ball('#ff6a1f', 0.13 + Math.cos(i * 2.4) * 0.014 * Math.sqrt(i), 0.275 + (12 - i) * 0.0025, 0.15 + Math.sin(i * 2.4) * 0.014 * Math.sqrt(i), 0.015); leaf(b, '#4ea53c', -0.13, 0.27, 0.16, 1.2, 0.07); },
    drunken(b) { plateB(b); b.as('wet').ball('#8f5522', 0, 0.075, 0, 0.23, 0.075, 0.22); // เส้นใหญ่แบนพับซ้อนกันเป็นกอง
      for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.033 * Math.sqrt(i), y = 0.165 - r * r * 1.9 + (i % 3) * 0.008, P = []; for (let k = 0; k < 6; k++) { const t = k / 5 - 0.5; P.push(new T.Vector3(t * 0.2, 0.03 * Math.sin(k * 1.9 + i), 0.035 * Math.sin(k * 1.2 + i * 2))); } b.add(new T.TubeGeometry(new T.CatmullRomCurve3(P), 14, 0.022, 7), ['#c98a4a', '#b8742f', '#dba262', '#a5622a', '#cf9450'][i % 5], { p: [Math.cos(a) * r, y, Math.sin(a) * r], r: [0, i * 1.9, 0], s: [1, 0.55, 1] }); }
      for (let i = 0; i < 6; i++) at(b, 'juicy', Math.cos(i * 1.05) * (0.09 + (i % 2) * 0.07), 0.195 - (i % 2) * 0.035, Math.sin(i * 1.05) * (0.09 + (i % 2) * 0.07), [0.4, i, 0.3], q => q.add(new T.TorusGeometry(0.045, 0.021, 10, 24), i % 2 ? '#f3c9c0' : '#e8a99c', { r: [Math.PI / 2, 0, 0] })); for (let i = 0; i < 8; i++) leaf(b, ['#2f7d2f', '#46963a', '#256a2b'][i % 3], Math.cos(i * 2.4 + 1) * 0.06 * Math.sqrt(i), 0.2 - i * 0.007, Math.sin(i * 2.4 + 1) * 0.06 * Math.sqrt(i), i * 1.7, 0.085, 0.3); for (let i = 0; i < 6; i++) chili(b, Math.cos(i * 1.1) * 0.13, 0.2, Math.sin(i * 1.1) * 0.12, i * 1.3); b.as('leaf'); for (let i = 0; i < 6; i++) b.ball('#5f8f3a', 0.03 + i * 0.013, 0.225, -0.05 + i * 0.022, 0.014); },
    meatball(b) { plateB(b); // ลูกชิ้นทอดพริก: ลูกชิ้นกรอบเก้าลูกกองกลางจาน ซอสพริกเงา พริกแดงหั่นกับใบผักชี
      b.as('baked'); for (let i = 0; i < (low ? 5 : 9); i++) { const a = i * 0.698, d = i ? 0.1 : 0; const x = Math.cos(a) * d, z = Math.sin(a) * d * 0.8, y = 0.06 + (i % 2 ? 0.01 : 0.035); b.ball(i % 3 ? '#b4562b' : '#96421f', x, y, z, 0.055, 0.048, 0.055, [i, i * 2, 0]); if (i % 2) b.ball('#d38a46', x - 0.012, y + 0.03, z, 0.022, 0.012, 0.022); }
      b.as('gloss'); for (let i = 0; i < 5; i++) b.ball('#c4211a', -0.08 + i * 0.04, 0.1 - Math.abs(i - 2) * 0.004, 0.02 - (i % 2) * 0.05, 0.034, 0.01, 0.016, [0, i, 0]);
      for (let i = 0; i < 3; i++) b.ball('#e23a1e', 0.15 - i * 0.14, 0.085, -0.1 + i * 0.1, 0.034, 0.008, 0.034, [0, 0, 0]); // พริกแดงวงกลม
      leaf(b, '#3f9a35', -0.12, 0.11, 0.03, 0.8, 0.07, 0.4); leaf(b, '#4aa83c', 0.06, 0.12, -0.06, 2.4, 0.06, 0.4); },
    cheeserice(b) { // ข้าวอบชีสหม้อดิน: หม้อดินเผามีหูสองข้าง ครีมชีสกรอบเหลืองมีจุดไหม้ ต้นหอมซอย ควันร้อน
      b.as('china').add(new T.LatheGeometry([[0.001, 0.02], [0.25, 0.02], [0.28, 0.07], [0.33, 0.22], [0.36, 0.235], [0.35, 0.25], [0.31, 0.24], [0.285, 0.14]].map(q => new T.Vector2(...q)), low ? 18 : 44), (x, y, z) => y > 0.225 ? '#7d4128' : mixC('#a75a36', '#8a4527', clamp1(0.5 + Math.sin(x * 9 + z * 7) * 0.25)), {});
      for (const k of [-1, 1]) b.box('#96502f', k * 0.39, 0.2, 0, 0.1, 0.032, 0.15, 0.014);
      b.as('baked').add(new T.CylinderGeometry(0.3, 0.29, 0.055, 40), (x, y, z) => mixC('#ffd25a', '#c2701a', clamp1(0.35 + Math.abs(Math.sin(x * 11 + z * 9)) * 0.7)), { p: [0, 0.22, 0] });
      if (!low) for (let i = 0; i < 6; i++) b.ball(i % 2 ? '#ffe68f' : '#eda23a', Math.cos(i * 1.05) * 0.16, 0.255, Math.sin(i * 1.05) * 0.13, 0.062, 0.02, 0.05);
      for (let i = 0; i < 6; i++) b.as('wet').cyl('#5fbf46', -0.14 + i * 0.055, 0.27, 0.06 - (i % 3) * 0.06, 0.016, 0.016, 0.006, [0, i, 0], 10); },
    macaroni(b) { b.as('china').add(new T.LatheGeometry([[0.001, 0.02], [0.25, 0.02], [0.28, 0.05], [0.31, 0.2], [0.335, 0.215], [0.325, 0.228], [0.29, 0.215], [0.27, 0.12]].map(q => new T.Vector2(...q)), 48), '#d8583a', { s: [1, 1, 0.8] }); for (const k of [-1, 1]) b.box('#d8583a', k * 0.35, 0.19, 0, 0.1, 0.035, 0.17, 0.016); b.as('baked').add(new T.CylinderGeometry(0.29, 0.28, 0.05, 40), (x, y, z) => mixC('#ffcf52', '#d98a24', n3(x * 9, 2, z * 9)), { p: [0, 0.18, 0], s: [1, 1, 0.8] });
      for (let i = 0; i < 24; i++) { const a = i * 2.4, r = 0.05 * Math.sqrt(i); b.add(new T.TorusGeometry(0.034, 0.018, 8, 14, 3.3), ['#ffd768', '#f6bf45', '#ffe594'][i % 3], { p: [Math.cos(a) * r, 0.214 + (i % 3) * 0.006, Math.sin(a) * r * 0.78], r: [1.2 + Math.sin(i) * 0.4, Math.cos(i) * 0.4, i * 1.7] }); } b.as('gloss'); for (let i = 0; i < 9; i++) b.ball(i % 2 ? '#ffd257' : '#f8b93a', Math.cos(i * 2.4 + 1) * 0.08 * Math.sqrt(i), 0.222, Math.sin(i * 2.4 + 1) * 0.064 * Math.sqrt(i), 0.05, 0.016, 0.036); b.as('char'); for (let i = 0; i < 11; i++) b.ball('#8f4a16', Math.cos(i * 2.4 + 2) * 0.075 * Math.sqrt(i), 0.236, Math.sin(i * 2.4 + 2) * 0.06 * Math.sqrt(i), 0.017, 0.004, 0.013); b.as('leaf'); for (let i = 0; i < 9; i++) b.ball('#3f8f35', Math.cos(i * 2.4) * 0.045 * Math.sqrt(i), 0.246, Math.sin(i * 2.4) * 0.04 * Math.sqrt(i), 0.011, 0.004, 0.008); },
    seastew(b) { bowlB(b, '#2f6f86', '#e0622c', '#f4efe4'); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; at(b, 'juicy', Math.cos(a) * 0.13, 0.215, Math.sin(a) * 0.13, [0.15, a, 0.1], q => { q.box('#fdf3ea', 0, 0, 0, 0.15, 0.065, 0.1, 0.024); q.box('#c9a08c', 0, 0.033, 0, 0.14, 0.006, 0.09, 0.002); }); } for (let i = 0; i < 4; i++) { const a = i * 1.571 + 1.3; at(b, 'juicy', Math.cos(a) * 0.17, 0.225, Math.sin(a) * 0.17, [0.5, i, 0.3], q => q.add(new T.TorusGeometry(0.042, 0.022, 10, 24), '#e89aa8', { r: [1.571, 0, 0] })); } for (let i = 0; i < 3; i++) wedge(b, Math.cos(i * 2.1 + 1.5) * 0.09, 0.215, Math.sin(i * 2.1 + 1.5) * 0.09, i * 2, 0.8);
      at(b, 'bread', 0.2, 0.27, -0.13, [0.35, 0.6, -0.5], q => { q.box('#d99a4a', 0, 0, 0, 0.2, 0.045, 0.12, 0.02); q.box('#f6dca2', 0, 0.02, 0, 0.17, 0.012, 0.095, 0.005); }); b.as('gloss'); for (let i = 0; i < 9; i++) b.ball('#f2a03a', Math.cos(i * 2.4) * 0.08 * Math.sqrt(i), 0.203, Math.sin(i * 2.4) * 0.08 * Math.sqrt(i), 0.018, 0.003, 0.018); leaf(b, '#3f9a35', 0, 0.27, 0.02, 0.8, 0.07); leaf(b, '#2f8230', -0.05, 0.262, 0.05, 2.6, 0.06); },
    grillfish(b) { plateB(b); b.as('leaf').box('#3f8f3f', 0, 0.062, 0, 0.54, 0.014, 0.34, 0.006, [0, 0.1, 0]); at(b, 'baked', 0.02, 0.07, 0, [0, 0.1, 0], q => { fish(q, '#c98a4a', '#e8b878'); q.as('char'); for (const k of [-1, 0, 1]) q.box('#3a1a0c', k * 0.08 - 0.02, 0.163 - Math.abs(k) * 0.008, 0.02, 0.018, 0.012, 0.13, 0.004, [0, 0.5, 0]); q.as('plain'); for (let i = 0; i < 16; i++) q.ball('#ffffff', Math.cos(i * 2.4) * 0.05 * Math.sqrt(i) * 1.1, 0.158 - i * 0.003, Math.sin(i * 2.4) * 0.022 * Math.sqrt(i), 0.012); }, 1.1); cup(b, 0.2, 0.2, '#c23a1d'); lime(b, -0.22, 0.09, 0.17, 0.5); leaf(b, '#4ea53c', -0.18, 0.09, -0.16, 0.6, 0.08); },
  });
  function basket(b) { // เข่งไม้ไผ่: ผนังสองชั้น ขอบมัดหวาย พื้นซี่ไม้มองเห็นช่อง
    b.as('wood').cyl('#7d532a', 0, 0.07, 0, 0.29, 0.29, 0.1, [0, 0, 0], 28); for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.064, l = 2 * Math.sqrt(0.282 ** 2 - x * x); b.box(i % 2 ? '#e8c48c' : '#dcb47a', x, 0.128, 0, 0.05, 0.016, l, 0.006); }
    b.add(new T.LatheGeometry([[0.3, 0], [0.322, 0.004], [0.322, 0.165], [0.312, 0.178], [0.296, 0.172], [0.292, 0.11]].map(q => new T.Vector2(...q)), 56), '#d8a866', {}); for (const y of [0.022, 0.15]) b.add(new T.TorusGeometry(0.32, 0.013, 8, 56), '#b98546', { p: [0, y, 0], r: [Math.PI / 2, 0, 0], s: [1, 1, 1.5] });
    for (const a of [0.9, 2.3, 4.1]) for (const k of [-1, 1]) b.box('#8a5a2a', Math.cos(a + k * 0.045) * 0.334, 0.09, Math.sin(a + k * 0.045) * 0.334, 0.012, 0.1, 0.012, 0.004);
  }
  // ภาชนะเปล่า ทรงเดียวกับที่ใช้ในจานเสร็จ
  const WARE = {
    plate: plateB, basket, bowl: b => bowlB(b, '#f4f0e6', '#e0d6c4', '#4a78b8', 'china'),
    glass(b) { // แก้วใสก้นหนา
      const n = low ? 10 : 48; b.as('china').add(new T.LatheGeometry(V2([[0, 0], [0.15, 0], [0.157, 0.01], [0.158, 0.03], [0.14, 0.04], [0, 0.036]]), n), '#d3ebf2', {});
      b.clear().add(new T.LatheGeometry(V2([[0.158, 0.03], [0.172, 0.14], [0.205, 0.43], [0.2, 0.438], [0.194, 0.43], [0.162, 0.14], [0.146, 0.045]]), n), '#ffffff', {}); b.as('china').add(new T.TorusGeometry(0.2, 0.0065, 6, n), '#f2fbff', { p: [0, 0.434, 0], r: [Math.PI / 2, 0, 0] });
    },
    board(b) { // ถาดไม้แผ่นเดียว ขอบยก มีร่องวงใน
      const n = low ? 10 : 56; b.as('wood').add(new T.LatheGeometry(V2([[0, 0], [0.31, 0], [0.335, 0.012], [0.343, 0.03], [0.34, 0.05], [0.328, 0.056], [0.316, 0.05], [0.31, 0.04], [0, 0.04]]), n), (x, y, z) => Math.hypot(x, z) > 0.312 ? '#a8713a' : ['#c98f50', '#d6a062', '#bf8546', '#cf9756'][Math.floor((z + 0.4) / 0.17) & 3], {});
      for (const k of [-1, 0, 1]) b.box('#94602c', 0, 0.0405, -0.06 + k * 0.17, 0.52, 0.003, 0.006, 0.001);
    },
  };
  const wareStack = { plate: [5, 0.055], bowl: [3, 0.09], glass: [1, 0], basket: [3, 0.12], board: [4, 0.045] };
  function shelfB(b, W, x, z) { // กองภาชนะบนชั้น แยกมุมละแบบ
    const n = W.length, S = n === 1 ? 1.12 : n === 2 ? 0.72 : 0.62, P = n === 1 ? [[0, 0]] : n === 2 ? [[-0.22, 0.14], [0.24, -0.14]] : [[-0.23, 0.22], [0.23, 0.22], [-0.23, -0.22], [0.23, -0.22], [0, 0]];
    W.forEach((k, i) => { const [c, dy] = wareStack[k], [px, pz] = P[i]; const at = k === 'glass' ? (n === 1 ? [[-0.2, -0.14], [0.2, -0.14], [0, 0.2]] : [[-0.1, 0], [0.12, -0.05]]) : [[0, 0]]; for (const [gx, gz] of at) for (let j = 0; j < c; j++) { const p = new Builder(); WARE[k](p); b.merge(p, x + px + gx, 0.73 + j * dy * S, z + pz + gz, k === 'glass' ? Math.min(S, 0.75) : S); } });
  }
  // ชิ้นเล็กที่กระเด้งอยู่ในหม้อ/กระทะ/ตะแกรง
  const BIT = {
    lettuce: b => { b.ball('#69b83d', 0, 0, 0, 0.12, 0.018, 0.06, [0, 0, 0.15]); b.ball('#b7e07e', 0, 0.012, 0, 0.1, 0.008, 0.01, [0, 0, 0.15]); }, tomato: b => { b.add(new T.SphereGeometry(0.095, 12, 8, 0, 1.6), '#e8352a', {}); b.ball('#ff8d73', 0.028, 0, 0.028, 0.05, 0.07, 0.05); },
    meat: b => { b.box('#e2686a', 0, 0, 0, 0.16, 0.06, 0.1, 0.025); b.box('#f9d7cf', 0, 0.004, 0.052, 0.15, 0.056, 0.02, 0.008); }, shrimp: b => shrimp(b, '#9db7c4', '#7d99a8', 0, -0.05, 0, 0.72),
    rice: b => { for (let i = 0; i < 12; i++) b.ball(i % 3 ? '#fffdf5' : '#efe6cd', Math.cos(i * 2.4) * 0.022 * Math.sqrt(i), 0.02 - i * 0.002, Math.sin(i * 2.4) * 0.022 * Math.sqrt(i), 0.036, 0.02, 0.02, [i, i * 2, 0]); },
    coconut: b => { b.ball('#fffdf6', 0, 0, 0, 0.075, 0.05, 0.065); b.ball('#ffffff', 0.05, 0.01, 0.03, 0.045, 0.035, 0.04); }, mango: b => { b.box('#ffb81f', 0, 0, 0, 0.1, 0.1, 0.1, 0.022); },
    dough: b => { b.ball('#f6e6c4', 0, 0, 0, 0.1, 0.05, 0.09); b.ball('#fff6df', -0.02, 0.025, 0.01, 0.06, 0.03, 0.055); }, cheese: b => { b.box('#ffc93a', 0, 0, 0, 0.13, 0.055, 0.1, 0.014); b.ball('#e08f12', 0.03, 0.027, 0.01, 0.02, 0.006, 0.02); },
    octopus: b => { b.cyl('#f0a3b5', 0, 0, 0, 0.065, 0.075, 0.08, [0, 0, 0], 14); b.cyl('#fff0ee', 0, 0.042, 0, 0.05, 0.05, 0.01, [0, 0, 0], 14); }, nori: b => { b.box('#1f4a36', 0, 0, 0, 0.17, 0.016, 0.12, 0.005); b.box('#2f6a4a', 0, 0.006, 0, 0.13, 0.012, 0.02, 0.003); },
    papaya: b => { for (let i = 0; i < 7; i++) b.box(['#c3dc6a', '#9cc648', '#f0b95e'][i % 3], 0, i * 0.006, (i % 3 - 1) * 0.02, 0.17, 0.014, 0.018, 0.004, [0, i * 0.9, 0.1]); },
  };
  Object.assign(BIT, {
    chicken: b => { b.ball('#f3bda6', -0.02, 0, 0, 0.1, 0.055, 0.065); b.cyl('#f7efe2', 0.1, 0, 0, 0.016, 0.018, 0.08, [0, 0, Math.PI / 2], 10); b.ball('#f7efe2', 0.14, 0, 0, 0.022, 0.022, 0.028); },
    egg: b => { b.ball('#fffdf6', 0, 0, 0, 0.09, 0.03, 0.08); b.ball('#ffb21f', 0, 0.022, 0, 0.045, 0.03, 0.045); }, noodle: b => { for (let i = 0; i < 3; i++) b.add(new T.TorusGeometry(0.075 - i * 0.018, 0.014, 5, 14), ['#f6dd94', '#ffedb8', '#eccb74'][i], { p: [0, i * 0.014, 0], r: [Math.PI / 2 + i * 0.2, 0, 0] }); },
    fish: b => { b.box('#a9c3d0', 0, 0, 0, 0.17, 0.05, 0.1, 0.022); b.box('#fdf3ea', 0, 0.012, 0.01, 0.15, 0.05, 0.075, 0.018); }, milk: b => { b.ball('#ffffff', 0, 0, 0, 0.075, 0.05, 0.07); b.ball('#ffffff', 0.05, 0.01, 0.03, 0.04); }, berry: b => straw(b, 0, -0.07, 0, 0.75),
  });
  function foodB(key) { food = true; brown = key.startsWith('plate:') && TOAST[key.slice(6)] || null; try { const b = foodRaw(key); return key.startsWith('bit:') ? b : crevice(b); } finally { food = false; brown = null; } }
  function foodRaw(key) {
    const b = new Builder(), [kind, a, state] = key.split(':');
    if (kind === 'ing') { b.as(state === 'burnt' ? 'char' : FOODMAT[a]); FOOD[a][state === 'burnt' ? (FOOD[a].chop ? 'chop' : 'raw') : state](b); return state === 'burnt' ? burn(b) : b; }
    if (kind === 'bit') { BIT[a](b.as(FOODMAT[a])); return b; }
    if (kind === 'ware') { WARE[a](b); return b; }
    if (a && DISH[a]) DISH[a](b); else plateB(b); return b; // คีย์จานที่ไม่รู้จัก (เช่น ข้อความสถานะมาช้ากว่าจาน) วาดเป็นจานเปล่า ไม่ให้ทั้งเฟรมพัง
  }
  const cache = {};
  CP.itemKey = it => it.kind === 'sea' ? 'sea:' + it.sea : it.kind === 'plate' ? (it.dish ? 'plate:' + it.dish : 'ware:' + (it.ware || 'plate')) : `ing:${it.ing}:${it.burnt ? 'burnt' : it.chopped ? 'chop' : 'raw'}`;
  CP.foodGeo = key => cache[key] = cache[key] || (key.startsWith('gag:') ? CP.gagB(key) : key.startsWith('wear:') ? CP.wearB(key) : key.startsWith('part:') ? CP.partB(key) : key.startsWith('sea:') ? CP.seaB(key) : foodB(key)).geo();
  CP.makeFood = key => { const m = mesh(CP.foodGeo(key)); m.material = skin(key); if (key.startsWith('sea:')) CP.seaLabels(key.slice(4)).forEach(l => m.add(l)); return m; };
  CP.makeSolid = makeSolid;
  CP.makePin = () => { const b = new Builder().as('wood', 1), q = [[0, -0.37], [0.022, -0.366], [0.034, -0.34], [0.034, -0.31], [0.024, -0.28], [0.022, -0.245], [0.03, -0.232], [0.062, -0.222], [0.07, -0.2]]; b.add(new T.LatheGeometry(V2([...q, ...q.map(([x, y]) => [x, -y]).reverse()]), 36), (x, y) => Math.abs(y) > 0.226 ? '#b9783c' : '#dba566', {}); b.turn(Math.PI / 2, 0, 0); return mesh(b); }; // ไม้นวดแป้ง กลึงแท่งเดียว
  // ฝาหม้อหุงข้าว จุดหมุนอยู่ที่บานพับด้านหลัง
  CP.makeRicerLid = () => {
    const b = new Builder(), N = low ? 12 : 52, Z = 0.35, L = (c, q) => b.add(new T.LatheGeometry(V2(q), N), c, { p: [0, 0, Z] });
    b.as('china'); L('#fbf4e6', [[0.352, 0.004], [0.36, 0.02], [0.352, 0.05], [0.31, 0.1], [0.22, 0.142], [0.1, 0.16], [0, 0.163]]); b.as('steel'); L('#c3c9ce', [[0.34, 0.006], [0.356, 0], [0.363, 0.012], [0.358, 0.024]]); L('#b4bac0', [[0, 0.012], [0.3, 0.012], [0.345, 0.004]]);
    b.as('enamel').box('#3a3d42', 0, 0.172, Z + 0.06, 0.1, 0.028, 0.24, 0.012); b.box('#d8432f', 0, 0.06, Z + 0.345, 0.12, 0.045, 0.04, 0.012, [0.3, 0, 0]); b.cyl('#3a3d42', 0.12, 0.15, Z - 0.13, 0.036, 0.042, 0.035, [0, 0, 0], 20); b.as('glow').cyl('#17181a', 0.12, 0.169, Z - 0.13, 0.016, 0.016, 0.003, [0, 0, 0], 12);
    const m = mesh(b); m.position.set(0, 1.074, -Z); return m;
  };
  CP.makeStation = (type, method) => { const b = new Builder(), s = { type, method, x: 0, z: 0, side: 0 }; stationB(b, s, THEME.island); const m = mesh(b); if (type === 'seas') m.add(CP.seaRack({ ...s, seas: ['fishsauce', 'oyster', 'sugar', 'curry'] })); return m; };
  CP.seaRack = s => { // เครื่องปรุงที่ครัวนี้ใช้ เรียงบนชั้น ของเตี้ยอยู่หน้า
    const g = new T.Group(); g.userData.rack = true; const tall = k => !/^(sugar|salt|chiliflakes|curry|fivespice|chilipaste|shrimppaste|lime|msg|pepper)$/.test(k), L = [...s.seas].sort((a, b) => tall(b) - tall(a)), n = L.length, back = n < 3 ? n : Math.ceil(n / 2), k = n === 1 ? 1.15 : n === 2 ? 0.95 : n <= 4 ? 0.88 : 0.66;
    L.forEach((id, i) => { const up = i < back, c = up ? back : n - back, j = up ? i : i - back, m = CP.makeFood('sea:' + id); m.position.set(s.x + (j - (c - 1) / 2) * (0.84 / Math.max(2, c)), n < 3 ? 0.752 : up ? 0.835 : 0.752, s.z + (n < 3 ? 0.12 : up ? -0.21 : 0.19)); m.scale.setScalar(k); g.add(m); }); return g;
  };

  /* ---------- สถานี ---------- */
  const THEME = CP.THEME = {
    island: { a: '#f3c98b', b: '#ebba75', side: '#a8743c', base: '#2fa7a0', top: '#fff3dc', sea: ['#0fa3b8', '#3fd0cf'], sky: '#8fe0ee', sun: '#fff1d6', amb: ['#dff6ff', '#e7c08a'] },
    market: { a: '#b9774a', b: '#a96a40', side: '#6d4025', base: '#d9553f', top: '#ffe9c4', sea: ['#2f7d5f', '#5fae7f'], sky: '#ffc98f', sun: '#ffdcab', amb: ['#ffe9d2', '#9d6a4c'] },
    yacht: { a: '#bd8049', b: '#aa6e3b', side: '#7a4d28', base: '#a4672f', top: '#f3dcb4', sea: ['#0a86a8', '#37d3d2'], sky: '#a5e6ef', sun: '#fff4e0', amb: ['#cfeaff', '#c79a6c'] },
    ice: { a: '#e3f4ff', b: '#cde9fb', side: '#8cc3e6', base: '#4a73b8', top: '#ffffff', sea: ['#1f5f9e', '#4b9bd0'], sky: '#b9e2f7', sun: '#ffffff', amb: ['#eaf6ff', '#a5c6e4'] },
    sunset: { a: '#e9b184', b: '#dc9f70', side: '#8f5638', base: '#b8434f', top: '#ffeede', sea: ['#2f5468', '#c98f7c'], sky: '#ffb79a', sun: '#ffcf9e', amb: ['#ffe0d2', '#b5706a'] },
    street: { a: '#8a5f58', b: '#7b534f', side: '#4b3036', base: '#6a45b0', top: '#ffe6c8', sea: ['#1d3560', '#3a6d94'], sky: '#4a4f92', sun: '#ffdcb4', amb: ['#cfd2ff', '#8b5c74'] },
    snow: { a: '#f1ecff', b: '#dcd6f7', side: '#9c93d0', base: '#c03a48', top: '#fffaf2', sea: ['#30508f', '#58a9b8'], sky: '#a7b4e6', sun: '#fff0f4', amb: ['#efeaff', '#a9a4d4'] },
    festival: { a: '#d18a4c', b: '#bd7742', side: '#7d4426', base: '#e2602a', top: '#fff0cc', sea: ['#1e2850', '#7a5a8c'], sky: '#ffb477', sun: '#ffb066', amb: ['#ffd2a8', '#5a4a72'] }, // ครัวใหญ่ 4x4
  };
  // ตู้ไม้มีขา บานพับคู่หรือลิ้นชัก มือจับเหล็ก
  function cabB(b, c, x, z, front = 'doors') {
    const dark = '#' + new T.Color(c).multiplyScalar(0.72).getHexString(); b.as('paint').box(c, x, 0.335, z, 0.93, 0.53, 0.93, 0.03); if (low) return;
    for (const [i, k] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(dark, x + i * 0.4, 0.05, z + k * 0.4, 0.11, 0.12, 0.11, 0.02);
    if (front === 'plank') { for (const k of [-1, 1]) b.box(dark, x + k * 0.425, 0.33, z + 0.47, 0.09, 0.54, 0.04, 0.012); for (const y of [0.11, 0.56]) b.box(dark, x, y, z + 0.47, 0.78, 0.07, 0.035, 0.012); for (const y of [0.26, 0.41]) b.box(dark, x, y, z + 0.4655, 0.76, 0.008, 0.01, 0.002); return; }
    const pull = (px, py, up) => { b.as('steel').box('#c3cad0', px, py, z + 0.525, up ? 0.022 : 0.17, up ? 0.15 : 0.022, 0.02, 0.009); for (const k of [-1, 1]) b.box('#9aa2aa', px + (up ? 0 : k * 0.065), py + (up ? k * 0.055 : 0), z + 0.505, 0.016, 0.016, 0.035, 0.004); b.as('paint'); };
    if (front === 'drawer') { b.box(dark, x, 0.4, z + 0.462, 0.76, 0.3, 0.02, 0.008); b.box(c, x, 0.4, z + 0.475, 0.73, 0.27, 0.035, 0.018); pull(x, 0.43, false); return; }
    for (const k of [-1, 1]) { b.box(dark, x + k * 0.212, 0.34, z + 0.462, 0.4, 0.44, 0.02, 0.008); b.box(c, x + k * 0.212, 0.34, z + 0.475, 0.385, 0.425, 0.03, 0.014); b.box(dark, x + k * 0.212, 0.34, z + 0.488, 0.27, 0.31, 0.01, 0.004); b.box(c, x + k * 0.212, 0.34, z + 0.49, 0.25, 0.29, 0.016, 0.007); pull(x + k * 0.06, 0.37, true); }
  }
  // เคาน์เตอร์: top = 'wood' แผ่นไม้ต่อ หรือหินตามธีมของครัว
  function counterB(b, th, x, z, top) {
    cabB(b, th.base, x, z);
    if (top === 'wood') { const C = ['#b98049', '#c68e55', '#ad7540', '#c18850']; if (low) { b.as('wood').box(C[0], x, 0.662, z, 1, 0.125, 1, 0.03); return; } b.as('wood'); for (let i = 0; i < 4; i++) b.box(C[(i + ((x * 3 + z * 5) & 3)) % 4], x, 0.662, z - 0.375 + i * 0.25, 1.0, 0.125, 0.252, 0.014); }
    else b.as('stone').box(th.top, x, 0.66, z, 1.0, 0.13, 1.0, 0.035);
  }
  const grate = (b, x, y, z, r0, r1, n = 6) => { b.as('iron'); for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n + 0.52, m = (r0 + r1) / 2; b.box('#2b2d31', x + Math.cos(a) * m, y, z + Math.sin(a) * m, r1 - r0, 0.035, 0.034, 0.009, [0, -a, 0]); } b.add(new T.TorusGeometry(r1, 0.014, 6, 36), '#2b2d31', { p: [x, y - 0.008, z], r: [Math.PI / 2, 0, 0] }); };
  // ตัวเตาเหล็ก: แผงหน้าปัดเรืองแสง ปุ่มหมุนสองข้าง แถบสีบอกวิธีทำ
  function stoveB(b, x, z, m, body = '#55585e', mat = 'enamel') {
    b.as(mat).box(body, x, 0.35, z, 0.97, 0.56, 0.97, 0.035); b.box(mat === 'brushed' ? '#d3d8dc' : '#3d4045', x, 0.665, z, 0.99, 0.1, 0.99, 0.03); if (low) return;
    b.as('iron'); for (const [i, k] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.cyl('#1f2124', x + i * 0.39, 0.035, z + k * 0.39, 0.055, 0.045, 0.09, [0, 0, 0], 14);
    b.as('enamel').box('#8a8d92', x, 0.31, z + 0.482, 0.74, 0.25, 0.02, 0.01); b.box('#1d1f23', x, 0.31, z + 0.489, 0.71, 0.22, 0.022, 0.01);
    b.as('glow').box('#5a1408', x, 0.325, z + 0.499, 0.2, 0.1, 0.014, 0.005); for (const k of [-1.5, -0.5, 0.5, 1.5]) { b.box('#ff6a2c', x + k * 0.04, 0.35, z + 0.507, 0.022, 0.009, 0.004, 0.001); b.box('#ff6a2c', x + k * 0.04, 0.3, z + 0.507, 0.022, 0.009, 0.004, 0.001); for (const q of [-1, 1]) b.box('#ff8a3c', x + k * 0.04 + q * 0.011, 0.325, z + 0.507, 0.006, 0.05, 0.004, 0.001); b.box('#ff6a2c', x + k * 0.04, 0.325, z + 0.507, 0.018, 0.007, 0.004, 0.001); }
    for (const k of [-1, 1]) { b.as('glow').add(new T.TorusGeometry(0.072, 0.009, 6, 28), '#ff5a24', { p: [x + k * 0.235, 0.31, z + 0.502] }); b.as('iron').cyl('#4b4e54', x + k * 0.235, 0.31, z + 0.52, 0.05, 0.056, 0.05, [Math.PI / 2, 0, 0], 24); b.as('paint').box('#f2efe8', x + k * 0.235, 0.333, z + 0.547, 0.01, 0.034, 0.005, 0.001); }
    b.as('steel'); for (const k of [-1, 0, 1]) { b.cyl('#8f949a', x + k * 0.19, 0.525, z + 0.492, 0.045, 0.045, 0.02, [Math.PI / 2, 0, 0], 22); b.cyl('#c9ced3', x + k * 0.19, 0.525, z + 0.515, 0.03, 0.036, 0.045, [Math.PI / 2, 0, 0], 22); }
    b.as('paint').box(CP.METHODS[m].color, x, 0.135, z + 0.487, 0.74, 0.045, 0.02, 0.008);
  }
  const BRICK = ['#a9523a', '#b9614a', '#96452f', '#c06f50', '#8c4030'];
  function stationB(b, s, th) {
    const { x, z } = s, N = low ? 10 : 52, ring = (c, r, t, y, k = 8) => b.add(new T.TorusGeometry(r, t, low ? 4 : k, N), c, { p: [x, y, z], r: [Math.PI / 2, 0, 0] }), lathe = (c, q) => b.add(new T.LatheGeometry(V2(q), N), c, { p: [x, 0, z] });
    if (s.type === 'counter') counterB(b, th, x, z, 'wood');
    if (s.type === 'board') { // เขียงไม้ต่อ มีดเชฟ และรอยแป้ง
      counterB(b, th, x, z, 'wood'); b.as('wood'); if (low) { b.box('#d9a262', x, 0.755, z, 0.78, 0.07, 0.62, 0.02); return; }
      for (let i = 0; i < 4; i++) b.box(['#d9a262', '#e2ae70', '#d19856', '#deaa6a'][i], x, 0.757, z - 0.232 + i * 0.155, 0.8, 0.07, 0.157, 0.012);
      b.as('grain'); for (let i = 0; i < 16; i++) { const a = i * 2.4, q = 0.035 * Math.sqrt(i * 1.6); b.ball('#fdf8ec', x - 0.2 + Math.cos(a) * q * 1.5, 0.792, z + 0.1 + Math.sin(a) * q, 0.03 - (i % 4) * 0.005, 0.0025, 0.022 - (i % 3) * 0.004, [0, a, 0]); }
      const S = new T.Shape(); S.moveTo(0, 0); S.lineTo(-0.27, 0); S.quadraticCurveTo(-0.33, 0.005, -0.36, 0.022); S.quadraticCurveTo(-0.24, 0.085, 0, 0.09); S.closePath(); const g = new T.ExtrudeGeometry(S, { depth: 0.008, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
      b.as('steel').add(g, '#dce1e5', { p: [x + 0.13, 0.795, z - 0.2], r: [0, 0.22, 0] }); b.as('enamel').box('#26282c', x + 0.235, 0.808, z - 0.262, 0.22, 0.034, 0.05, 0.015, [0, 0.22, 0]); b.as('steel'); for (const k of [-1, 0, 1]) b.cyl('#c9d0d6', x + 0.235 + k * 0.06, 0.826, z - 0.262 - k * 0.0135, 0.008, 0.008, 0.004, [0, 0, 0], 8);
    }
    if (s.type === 'pan') { // เตาแก๊สฝังเคาน์เตอร์ กับกระทะเหล็กหล่อ ด้ามชี้เฉียงออก
      counterB(b, th, x, z); b.as('enamel').cyl('#33363b', x, 0.735, z, 0.35, 0.37, 0.03, [0, 0, 0], N); b.as('glow'); if (!low) for (let i = 0; i < 18; i++) b.ball(i % 2 ? '#ff7a2a' : '#ffb347', x + Math.cos(i * 0.349) * 0.25, 0.77, z + Math.sin(i * 0.349) * 0.25, 0.018, 0.026, 0.018); if (!low) grate(b, x, 0.782, z, 0.2, 0.385);
      b.as('iron'); lathe('#34363a', [[0, 0.8], [0.27, 0.8], [0.3, 0.812], [0.345, 0.9], [0.336, 0.908], [0.322, 0.9], [0.282, 0.824], [0.262, 0.816], [0, 0.815]]); if (low) return;
      const a = 0.6, H = (d, y, w, h, l) => b.box('#34363a', x + Math.cos(a) * d, y, z + Math.sin(a) * d, l, h, w, 0.014, [0, -a, 0.1]); H(0.4, 0.88, 0.085, 0.032, 0.14); H(0.52, 0.892, 0.058, 0.034, 0.24); b.add(new T.TorusGeometry(0.03, 0.013, 8, 18), '#34363a', { p: [x + Math.cos(a) * 0.65, 0.905, z + Math.sin(a) * 0.65], r: [Math.PI / 2, 0, 0] }); b.add(new T.TorusGeometry(0.045, 0.013, 6, 16, Math.PI), '#34363a', { p: [x - Math.cos(a) * 0.335, 0.885, z - Math.sin(a) * 0.335], r: [Math.PI / 2, 0, Math.PI / 2 + a] });
    }
    if (s.type === 'ricer') { // หม้อหุงข้าวไฟฟ้า ตัวขาวครีม ขอบเหล็ก ปุ่มหุงด้านหน้า (ฝาแยกชิ้น CP.makeRicerLid)
      counterB(b, th, x, z); b.as('enamel'); lathe('#3a3d42', [[0, 0.725], [0.3, 0.725], [0.315, 0.735], [0.315, 0.755], [0, 0.755]]); b.as('china');
      lathe((px, y) => y < 0.8 ? '#d8432f' : '#fbf4e6', [[0.3, 0.75], [0.335, 0.765], [0.362, 0.795], [0.364, 0.803], [0.374, 0.86], [0.374, 0.98], [0.36, 1.045], [0.345, 1.062]]);
      b.as('steel'); lathe('#c3c9ce', [[0.352, 1.055], [0.35, 1.072], [0.33, 1.076], [0.305, 1.07]]); b.as('iron'); lathe('#565a60', [[0.306, 1.072], [0.302, 0.93], [0.27, 0.88], [0.2, 0.87], [0, 0.87]]); if (low) return;
      for (const k of [-1, 1]) { b.as('enamel').box('#3a3d42', x + k * 0.395, 0.985, z, 0.07, 0.045, 0.2, 0.018); b.box('#3a3d42', x + k * 0.425, 0.955, z, 0.03, 0.07, 0.15, 0.012); }
      b.as('steel').box('#dfe4e8', x, 0.885, z + 0.372, 0.21, 0.17, 0.03, 0.014, [0.02, 0, 0]); b.as('enamel').box('#2f3338', x, 0.935, z + 0.386, 0.15, 0.04, 0.012, 0.005); b.as('glow').box('#ff9a2e', x - 0.038, 0.935, z + 0.394, 0.03, 0.016, 0.005, 0.002); b.box('#6fd36a', x + 0.038, 0.935, z + 0.394, 0.03, 0.016, 0.005, 0.002);
      b.as('enamel').box('#d8432f', x, 0.862, z + 0.394, 0.085, 0.045, 0.03, 0.012); b.as('paint').box('#ffffff', x, 0.862, z + 0.411, 0.04, 0.008, 0.003, 0.001);
      b.as('enamel').box('#3a3d42', x, 1.055, z - 0.36, 0.15, 0.06, 0.05, 0.014); return;
    }
    if (s.type === 'cook') {
      const m = s.method;
      if (m === 'dessert') {
        cabB(b, '#f3a0b8', x, z, 'drawer'); b.as('china').box('#fbf4ee', x, 0.665, z, 1, 0.12, 1, 0.045); b.as('grain'); if (!low) for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.3; b.box(i % 3 ? '#ffffff' : '#f3f1ee', x + Math.cos(a) * (0.36 + (i % 2) * 0.05), 0.77, z + Math.sin(a) * (0.36 + (i % 2) * 0.05), 0.092, 0.092, 0.092, 0.012, [0, i * 1.3, 0]); }
        b.as('china'); lathe((px, y) => y > 1.0 || Math.hypot(px, 0) < 0 ? '#f7b3c4' : '#f09cb2', [[0.13, 0.73], [0.16, 0.745], [0.27, 0.8], [0.345, 0.9], [0.375, 1.015], [0.368, 1.028], [0.352, 1.022], [0.325, 0.92], [0.25, 0.83], [0, 0.8]]); return;
      }
      if (m === 'set') { // โต๊ะไม้ปูเสื่อไผ่ มีถ้วยเครื่องปรุง
        cabB(b, '#4f9355', x, z, 'plank'); b.as('wood').box('#cf9d5e', x, 0.665, z, 1, 0.12, 1, 0.03); b.box('#b5803f', x, 0.755, z, 0.82, 0.07, 0.72, 0.02); if (low) return;
        for (let i = 0; i < 20; i++) b.cyl(['#c9c274', '#b3b461', '#d6cf88', '#a9ad58'][i % 4], x - 0.304 + i * 0.032, 0.797, z, 0.0155, 0.0155, 0.62, [Math.PI / 2, 0, 0], 8); b.as('cloth'); for (const k of [-0.22, -0.07, 0.08, 0.23]) b.box('#f1ecd8', x, 0.813, z + k, 0.64, 0.004, 0.01, 0.001);
        for (const [k, c] of [[-1, '#3a1d0c'], [1, '#d23a26']]) { b.as('china').add(new T.LatheGeometry(V2([[0, 0], [0.045, 0], [0.066, 0.03], [0.082, 0.085], [0.074, 0.087], [0.06, 0.05], [0, 0.045]]), 28), '#fbfaf6', { p: [x + k * 0.405, 0.725, z - 0.4] }); b.as('gloss').cyl(c, x + k * 0.405, 0.79, z - 0.4, 0.068, 0.066, 0.006, [0, 0, 0], 24); }
        return;
      }
      if (m === 'blend') { // เครื่องปั่น ฐานแดง โถแก้วใสมีขีดบอกปริมาณ
        cabB(b, '#8d5fc9', x, z, 'drawer'); b.as('stone').box('#f4f1f4', x, 0.665, z, 1, 0.12, 1, 0.04); b.as('enamel'); lathe('#dc4a41', [[0, 0.725], [0.3, 0.725], [0.31, 0.75], [0.285, 0.8], [0.235, 0.87], [0.225, 0.905], [0, 0.905]]);
        b.as('steel'); ring('#ccd3d8', 0.226, 0.016, 0.915); if (low) { b.as('china').cyl('#dff2fa', x, 1.13, z, 0.27, 0.23, 0.4, [0, 0, 0], 10); return; }
        b.as('enamel').cyl('#f4f0ea', x, 0.79, z + 0.29, 0.052, 0.058, 0.04, [Math.PI / 2 - 0.5, 0, 0], 24); b.box('#dc4a41', x, 0.802, z + 0.312, 0.012, 0.012, 0.05, 0.003, [-0.5, 0, 0]); for (const k of [-1, 1]) b.cyl('#f4f0ea', x + k * 0.12, 0.785, z + 0.268, 0.024, 0.026, 0.03, [Math.PI / 2 - 0.5, 0, k * -0.35], 16);
        b.as('steel'); for (let i = 0; i < 4; i++) b.box('#dfe5ea', x + Math.cos(i * 1.57) * 0.05, 0.945, z + Math.sin(i * 1.57) * 0.05, 0.1, 0.008, 0.024, 0.003, [0, -i * 1.57, 0.35]);
        const g = b.clear(); g.add(new T.LatheGeometry(V2([[0.2, 0.92], [0.235, 0.93], [0.262, 1.1], [0.285, 1.33], [0.278, 1.338], [0.27, 1.33], [0.25, 1.1], [0.222, 0.945]]), 52), '#ffffff', { p: [x, 0, z] });
        g.add(tube([[0.265, 1.27, 0], [0.37, 1.28, 0], [0.41, 1.22, 0], [0.395, 1.06, 0], [0.34, 1.0, 0], [0.245, 1.02, 0]], 0.024, 30), '#ffffff', { p: [x, 0, z] }); b.as('china'); ring('#f2fbff', 0.28, 0.006, 1.335, 6); for (let i = 0; i < 5; i++) b.box('#ffffff', x - 0.05, 1.0 + i * 0.06, z + 0.255 + i * 0.006, i % 2 ? 0.05 : 0.08, 0.006, 0.004, 0.001); return;
      }
      if (m === 'bake') { // เตาอบอิฐก่อ โดมครึ่งวง ช่องฟืนด้านล่าง ปากหันเข้ากล้อง
        b.as('stone').box('#c4b39a', x, 0.33, z, 0.93, 0.66, 0.93, 0.02); if (low) { b.box('#dccbb0', x, 0.7, z, 1, 0.09, 1, 0.03); b.add(new T.SphereGeometry(1, 10, 6, 0, 6.2832, 0, 1.571), BRICK[0], { p: [x, 0.74, z - 0.14], s: [0.48, 0.52, 0.36] }); return; }
        b.as('sand'); let n = 0; const bk = (px, py, pz, w, h, d, q) => b.box(BRICK[(n++ * 7 + (n >> 2)) % 5], px, py, pz, w, h, d, 0.018, q);
        for (let j = 0; j < 4; j++) { const y = 0.09 + j * 0.155; for (let i = 0; i < 5; i++) { const o = (i - 2) * 0.245 + (j % 2 ? 0.1225 : 0), w = Math.abs(o) > 0.43 ? 0.12 : 0.232, c = Math.abs(o) > 0.43 ? Math.sign(o) * 0.425 : o; if (Math.abs(o) > 0.55) continue; if (j === 3 || Math.abs(c) > 0.3) bk(x + c, y, z + 0.465, w, 0.142, 0.07); for (const k of [-1, 1]) bk(x + k * 0.465, y, z + c, 0.07, 0.142, w); } }
        b.as('char').box('#160d0b', x, 0.25, z + 0.44, 0.56, 0.42, 0.07, 0.01); b.as('glow'); for (let i = 0; i < 9; i++) b.ball(['#ff6a1e', '#ffb43a', '#d8340e'][i % 3], x - 0.2 + i * 0.05, 0.1 + (i % 3) * 0.035, z + 0.47, 0.045, 0.05 + (i % 2) * 0.03, 0.02); b.as('wood'); for (const k of [-1, 1]) b.cyl('#5a3820', x + k * 0.07, 0.085, z + 0.5, 0.035, 0.035, 0.36, [0, 0, 1.57 + k * 0.18], 12);
        b.as('sand'); for (let i = 0; i < 7; i++) { const a = Math.PI * (i + 0.5) / 7; bk(x + Math.cos(a) * 0.27, 0.24 + Math.sin(a) * 0.23, z + 0.485, 0.09, 0.11, 0.075, [0, 0, a]); }
        b.as('stone'); for (const [i, c] of [[-1, '#d9c8ae'], [0, '#cfbda2'], [1, '#ddcdb4']]) b.box(c, x + i * 0.338, 0.705, z, 0.334, 0.085, 1.02, 0.022);
        b.as('char').add(new T.SphereGeometry(1, 28, 14, 0, 6.2832, 0, 1.571), '#8d7a68', { p: [x, 0.74, z - 0.14], s: [0.42, 0.47, 0.31] }); b.ball('#120b0a', x, 0.76, z + 0.0, 0.33, 0.33, 0.2); b.as('glow').ball('#ff7a26', x - 0.15, 0.79, z + 0.13, 0.06, 0.07, 0.05); b.ball('#ffc04a', x - 0.13, 0.785, z + 0.155, 0.032, 0.05, 0.03);
        b.as('sand'); const O = new T.Object3D(), c = new T.Vector3(x, 0.74, z - 0.14); O.rotation.order = 'XYZ';
        [[0.14, 13], [0.46, 12], [0.78, 9], [1.1, 6], [1.42, 3]].forEach(([t, k], j) => { for (let i = 0; i < k; i++) { const f = (i + (j % 2) * 0.5) / k * 6.2832; if (Math.sin(f) > 0.35 && t < 1.2) continue; const d = new T.Vector3(Math.cos(f) * Math.cos(t) * 0.45, Math.sin(t) * 0.5, Math.sin(f) * Math.cos(t) * 0.34); O.position.copy(c).add(d); O.lookAt(O.position.clone().add(new T.Vector3(d.x / 0.2, d.y / 0.25, d.z / 0.116))); bk(O.position.x, O.position.y, O.position.z, Math.min(0.25, 6.0 * Math.cos(t) * 0.41 / k), 0.155, 0.075, [O.rotation.x, O.rotation.y, O.rotation.z]); } });
        for (let i = 0; i < 9; i++) { const a = Math.PI * (i + 0.5) / 9; bk(x + Math.cos(a) * 0.41, 0.76 + Math.sin(a) * 0.43, z + 0.08, 0.145, 0.142, 0.2, [0, 0, a]); }
        b.as('iron').cyl('#3a3d42', x + 0.2, 1.3, z - 0.28, 0.065, 0.07, 0.4, [0, 0, 0], 28); b.cyl('#2c2e33', x + 0.2, 1.5, z - 0.28, 0.088, 0.088, 0.05, [0, 0, 0], 28); b.cyl('#0f0f11', x + 0.2, 1.528, z - 0.28, 0.06, 0.06, 0.004, [0, 0, 0], 24); b.as('paint').box(CP.METHODS.bake.color, x, 0.665, z + 0.505, 0.5, 0.03, 0.015, 0.005); return;
      }
      if (m === 'fry') stoveB(b, x, z, m, '#bfc4c9', 'brushed'); else stoveB(b, x, z, m);
      if (m !== 'grill' && m !== 'fry') { b.as('glow'); ring('#ff6a2b', 0.25, 0.03, 0.725); if (!low) { ring('#ffb04a', 0.2, 0.014, 0.735); grate(b, x, 0.738, z, 0.24, 0.44, 8); } }
      if (m === 'steam') { // ซึ้งไม้ไผ่ซ้อนสามชั้น คาดหวาย มีหมุดไม้ไผ่
        b.as('brushed'); lathe('#b4bbc1', [[0.34, 0.74], [0.4, 0.755], [0.43, 0.79], [0.43, 0.8], [0.3, 0.8]]); b.as('wood');
        for (const [y, h] of [[0.8, 0.225], [1.03, 0.225]]) { lathe('#d3a565', [[0.37, y], [0.405, y], [0.408, y + h - 0.01], [0.4, y + h], [0.374, y + h], [0.37, y + 0.09], [0, y + 0.09]]); if (low) continue; for (const q of [0.022, h - 0.024]) b.add(new T.CylinderGeometry(0.417, 0.417, 0.036, 52, 1, true), '#c08f4e', { p: [x, y + q, z] }); for (const a of [1.2, 1.95, 3.6, 5.3]) for (const k of [-1, 1]) b.box('#7d532a', x + Math.cos(a + k * 0.035) * 0.416, y + h / 2, z + Math.sin(a + k * 0.035) * 0.416, 0.014, 0.17, 0.014, 0.004, [0, -a, 0]); }
        if (!low) for (let i = -6; i < 7; i++) b.box(i % 2 ? '#c59a5c' : '#b98a4b', x + i * 0.054, 1.126, z, 0.042, 0.012, 2 * Math.sqrt(0.136 - (i * 0.054) ** 2), 0.004);
      }
      if (m === 'boil') { // หม้อสเตนเลส หูสีฟ้า
        b.as('brushed'); lathe('#c3c9ce', [[0.3, 0.755], [0.335, 0.765], [0.35, 0.79], [0.352, 1.05], [0.366, 1.062], [0.364, 1.074], [0.35, 1.074], [0.338, 1.06], [0.335, 0.9], [0, 0.9]]); if (!low) for (const k of [-1, 1]) { b.as('enamel').add(tube([[k * 0.35, 1.0, -0.1], [k * 0.45, 1.01, -0.085], [k * 0.475, 1.015, 0], [k * 0.45, 1.01, 0.085], [k * 0.35, 1.0, 0.1]], 0.024, 20), '#3f78b5', { p: [x, 0, z] }); b.as('steel'); for (const q of [-1, 1]) b.cyl('#d9dee2', x + k * 0.352, 1.0, z + q * 0.1, 0.018, 0.018, 0.012, [0, 0, 1.57], 12); }
        b.as('gloss').cyl(CP.METHODS.boil.base, x, 0.98, z, 0.336, 0.336, 0.02, [0, 0, 0], N);
      }
      if (m === 'stir') { // กระทะเหล็กก้นลึก ด้ามไม้หมุดเหล็ก
        b.as('iron'); lathe('#3b3e43', [[0, 0.755], [0.15, 0.762], [0.29, 0.815], [0.4, 0.91], [0.462, 1.01], [0.456, 1.02], [0.444, 1.014], [0.38, 0.92], [0.27, 0.835], [0.14, 0.79], [0, 0.785]]); if (low) return; const d = x < 8 ? 1 : -1;
        b.box('#4a4d53', x + d * 0.37, 1.035, z - 0.37, 0.16, 0.024, 0.06, 0.01, [0, d * 0.785, d * 0.3]); b.as('wood').add(new T.CylinderGeometry(0.036, 0.027, 0.34, 18), '#8a4f2c', { p: [x + d * 0.52, 1.125, z - 0.52], r: [0, d * 0.785, d * -1.2] }); b.as('iron').add(new T.TorusGeometry(0.05, 0.013, 8, 18, Math.PI), '#4a4d53', { p: [x - d * 0.32, 1.0, z + 0.32], r: [Math.PI / 2, 0, d * 0.785] });
      }
      if (m === 'curry') { // หม้อดินเผา ท้องป่อง หูปั้น
        b.as('bread'); lathe((px, y) => y > 1.02 ? '#cf7f50' : y > 0.96 ? '#a9542f' : '#bd6840', [[0.2, 0.755], [0.3, 0.775], [0.385, 0.85], [0.41, 0.92], [0.395, 0.985], [0.362, 1.02], [0.378, 1.045], [0.392, 1.062], [0.386, 1.074], [0.36, 1.072], [0.342, 1.05], [0.335, 0.98], [0, 0.95]]); if (!low) { for (const y of [0.955, 0.972]) ring('#93472a', y > 0.96 ? 0.402 : 0.407, 0.006, y, 6); for (const k of [-1, 1]) b.add(tube([[k * 0.37, 1.02, -0.09], [k * 0.455, 1.015, -0.065], [k * 0.478, 1.0, 0], [k * 0.455, 1.015, 0.065], [k * 0.37, 1.02, 0.09]], 0.033, 20), '#b05c36', { p: [x, 0, z] }); }
        b.as('gloss').cyl(CP.METHODS.curry.base, x, 0.985, z, 0.338, 0.338, 0.02, [0, 0, 0], N);
      }
      if (m === 'fry') { // อ่างน้ำมันสเตนเลส ขอบพับ
        b.as('brushed').box('#b9bfc5', x, 0.85, z, 0.86, 0.32, 0.86, 0.04); for (const k of [-1, 1]) { b.box('#cfd4d9', x + k * 0.42, 1.045, z, 0.13, 0.04, 0.97, 0.014); b.box('#cfd4d9', x, 1.045, z + k * 0.42, 0.73, 0.04, 0.13, 0.014); } b.as('iron').box('#5a4420', x, 1.03, z, 0.73, 0.02, 0.73, 0.005); b.as('gloss').box(CP.METHODS.fry.base, x, 1.045, z, 0.72, 0.03, 0.72, 0.005);
        if (!low) { b.as('steel').cyl('#8f959b', x + 0.33, 0.78, z + 0.45, 0.022, 0.022, 0.09, [1.57, 0, 0], 14); b.as('paint').box('#c23a2a', x + 0.33, 0.78, z + 0.5, 0.09, 0.02, 0.018, 0.006); }
      }
      if (m === 'grill') { // เตาถ่าน ตะแกรงลวดถี่ ถ่านแดงคุ
        b.as('iron').box('#2f3237', x, 0.83, z, 0.95, 0.24, 0.92, 0.035); for (const k of [-1, 1]) { b.box('#3d4046', x + k * 0.455, 0.965, z, 0.045, 0.06, 0.94, 0.012); b.box('#3d4046', x, 0.965, z + k * 0.44, 0.94, 0.06, 0.045, 0.012); }
        b.as('char').box('#120d0c', x, 0.94, z, 0.86, 0.03, 0.84, 0.01); if (low) return; for (let i = 0; i < 42; i++) { const hot = i % 5 < 2; b.as(hot ? 'glow' : 'char').add(new T.IcosahedronGeometry(1, 0), hot ? ['#ff5a1e', '#ff8a30', '#e23c10'][i % 3] : ['#231a18', '#3a2622', '#4a3a36'][i % 3], { p: [x + ((i * 0.618) % 1 - 0.5) * 0.78, 0.955 + (i % 3) * 0.008, z + ((i * 0.381) % 1 - 0.5) * 0.76], r: [i, i * 2, i * 3], s: [0.062, 0.042, 0.055] }); }
        b.as('steel'); for (let i = 0; i < 17; i++) b.cyl('#9aa1a8', x - 0.4 + i * 0.05, 1.02, z, 0.0085, 0.0085, 0.88, [Math.PI / 2, 0, 0], 6); for (const k of [-1, 0, 1]) b.cyl('#b4bbc2', x, 1.008, z + k * 0.41, 0.012, 0.012, 0.88, [0, 0, Math.PI / 2], 8); for (const k of [-1, 1]) b.cyl('#b4bbc2', x + k * 0.43, 1.018, z, 0.012, 0.012, 0.84, [Math.PI / 2, 0, 0], 8);
        for (let i = 0; i < 5; i++) b.as('char').box('#0e0e10', x - 0.28 + i * 0.14, 0.82, z + 0.462, 0.09, 0.025, 0.01, 0.004);
      }
    }
    if (s.type === 'plates') { counterB(b, th, x, z); shelfB(b, s.wares || ['plate'], x, z); }
    if (s.type === 'seas') { // ชั้นเครื่องปรุง: ถาดไม้สองขั้น ขวดวางเพิ่มทีหลังเพราะฉลากใช้วัสดุติดภาพ
      counterB(b, th, x, z); b.as('wood').box('#b97a43', x, 0.735, z, 0.92, 0.035, 0.88, 0.014).box('#c98a50', x, 0.79, z - 0.21, 0.88, 0.09, 0.4, 0.016); for (const k of [-1, 1]) b.box('#a86a36', x + k * 0.45, 0.8, z, 0.03, 0.12, 0.88, 0.012); b.box('#a86a36', x, 0.8, z + 0.43, 0.92, 0.09, 0.03, 0.012).box('#a86a36', x, 0.86, z - 0.43, 0.92, 0.2, 0.03, 0.012);
    }
    if (s.type === 'trash') { // ถังพลาสติกลอน หูหิ้ว มีเศษขยะ
      b.as('paint'); lathe('#4f5c70', [[0, 0.01], [0.29, 0.01], [0.31, 0.03], [0.375, 0.64], [0.41, 0.65], [0.418, 0.67], [0.418, 0.72], [0.4, 0.735], [0.372, 0.73], [0.36, 0.6], [0, 0.58]]); if (low) return;
      for (let i = 0; i < 14; i++) { const a = i * 0.4488; b.box('#43506a', x + Math.cos(a) * 0.347, 0.35, z + Math.sin(a) * 0.347, 0.026, 0.46, 0.075, 0.012, [0, -a, -0.105]); } for (const k of [-1, 1]) b.add(tube([[k * 0.4, 0.69, -0.1], [k * 0.485, 0.67, -0.08], [k * 0.5, 0.65, 0], [k * 0.485, 0.67, 0.08], [k * 0.4, 0.69, 0.1]], 0.02, 16), '#3d485a', { p: [x, 0, z] });
      b.as('cloth').ball('#232830', x, 0.6, z, 0.355, 0.05, 0.355); for (let i = 0; i < 15; i++) { const a = i * 2.4, q = 0.075 * Math.sqrt(i); b.as(i % 3 === 1 ? 'leaf' : 'cloth').add(new T.IcosahedronGeometry(1, 0), ['#d9d3c4', '#6f8a48', '#a3937a', '#3f444d', '#c4beb0', '#b0703f'][i % 6], { p: [x + Math.cos(a) * q, 0.655 + (i % 3) * 0.018, z + Math.sin(a) * q], r: [i, i * 2, 0], s: [0.075, 0.04, 0.055] }); }
    }
    if (s.type === 'crate') {
      b.as('wood').box('#8d5a2f', x, 0.3, z, 0.86, 0.56, 0.86, 0.03);
      for (const y of [0.14, 0.36, 0.58]) for (const k of [-1, 1]) { b.box('#d79a58', x, y, z + k * 0.45, 0.98, 0.17, 0.07, 0.025); b.box('#d79a58', x + k * 0.45, y, z, 0.07, 0.17, 0.98, 0.025); }
      for (const [i, k] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box('#b87a3e', x + i * 0.46, 0.36, z + k * 0.46, 0.12, 0.72, 0.12, 0.03);
      const n = ['rice', 'lettuce', 'coconut', 'mango', 'dough', 'papaya', 'nori', 'cheese'].includes(s.ing) ? [[-0.2, -0.18], [0.2, -0.16], [0, 0.2]] : [[-0.22, -0.2], [0.2, -0.2], [0.21, 0.2], [-0.2, 0.2], [0, 0.0]];
      far = true; const f = foodB(`ing:${s.ing}:raw`); far = false; n.forEach(([i, k], j) => { b.merge(f, x + i, 0.55 + (j === n.length - 1 ? 0.13 : 0), z + k, 0.95); });
    }
    if (s.type === 'deliver') { // แผงเสิร์ฟ: กันสาดชายหยัก กระดิ่งทองเหลือง ที่เสียบบิล
      const c = CP.TEAMS[Math.max(0, s.side)], d = s.side > 0 ? 1 : -1; cabB(b, c.color, x, z, 'drawer'); b.as('paint').box(c.color, x, 0.67, z, 1.02, 0.12, 1.02, 0.035); b.as('china').box('#fbfaf6', x, 0.728, z, 0.78, 0.03, 0.78, 0.012);
      b.as('enamel'); for (const k of [-1, 1]) b.cyl('#f3efe6', x + d * 0.42, 1.24, z + k * 0.46, 0.026, 0.026, 1.12, [0, 0, 0], 16);
      b.as('cloth'); for (let i = 0; i < 6; i++) { const q = z - 0.5 + i * 0.2, w = i % 2 ? '#fbf8f2' : c.color; b.box(w, x + d * 0.22, 1.82, q, 0.74, 0.03, 0.2, 0.01, [0, 0, d * 0.35]); if (low) continue; b.box(w, x - d * 0.13, 1.655, q, 0.02, 0.09, 0.2, 0.006); b.add(new T.CylinderGeometry(0.1, 0.1, 0.02, 20, 1, false, 0, Math.PI), w, { p: [x - d * 0.13, 1.615, q], r: [Math.PI / 2, Math.PI / 2, 0], s: [1, 1, 0.75] }); }
      if (low) return; b.as('iron').cyl('#5a4326', x + d * 0.3, 0.75, z + 0.34, 0.1, 0.11, 0.025, [0, 0, 0], 28); b.as('steel').add(new T.LatheGeometry(V2([[0.098, 0], [0.094, 0.02], [0.07, 0.062], [0.03, 0.082], [0, 0.085]]), 32), '#e8b54a', { p: [x + d * 0.3, 0.765, z + 0.34] }); b.cyl('#c98f2c', x + d * 0.3, 0.86, z + 0.34, 0.012, 0.012, 0.03, [0, 0, 0], 10); b.ball('#e8b54a', x + d * 0.3, 0.88, z + 0.34, 0.022);
      b.as('iron').box('#3a3d42', x + d * 0.31, 0.83, z - 0.33, 0.03, 0.18, 0.15, 0.01); b.as('cloth').box('#fffdf6', x + d * 0.29, 0.845, z - 0.33, 0.008, 0.2, 0.125, 0.002, [0, 0, d * 0.12]); b.as('paint'); for (let i = 0; i < 4; i++) b.box('#8a8680', x + d * 0.284, 0.79 + i * 0.03, z - 0.33, 0.004, 0.006, i % 2 ? 0.06 : 0.085, 0.001, [0, 0, d * 0.12]);
    }
  }

  /* ---------- ฉาก ---------- */
  // ช่องลูกบาศก์ที่มีของสูงอยู่ (หลังคา เสา ต้นไม้) ให้กล้องหลบ
  CP.cell = (x, y, z) => (Math.round(x * 2.5) + 200) * 1e6 + (Math.round(y * 2.5) + 200) * 1e3 + Math.round(z * 2.5) + 200;
  function tall(geo) {
    const P = geo.attributes.position, I = geo.index, n = I ? I.count : P.count, out = new Set(), at = i => { const k = I ? I.getX(i) : i; return [P.getX(k), P.getY(k), P.getZ(k)]; }, len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    for (let i = 0; i < n; i += 3) {
      const a = at(i), b = at(i + 1), c = at(i + 2); if (Math.max(a[1], b[1], c[1]) < 1.5 || Math.min(a[1], b[1], c[1]) > 7 || Math.max(a[0], b[0], c[0]) < -8 || Math.min(a[0], b[0], c[0]) > 24 || Math.min(a[2], b[2], c[2]) > 20 || Math.max(a[2], b[2], c[2]) < -8) continue;
      const m = Math.min(24, Math.ceil(Math.max(len(a, b), len(b, c), len(c, a)) / 0.3)); for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) { const p = [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * u / m + (c[k] - a[k]) * v / m); if (p[1] > 1.5) out.add(CP.cell(...p)); }
    }
    return out;
  }
  CP.makeMap = function (map) {
    const th = THEME[map.id], g = new T.Group(), w = new CP.World({ map, players: [] });
    const floor = b => map.grid.forEach((row, z) => [...row].forEach((c, x) => {
      if (c === '~') return;
      if (map.look === 'ice') b.as('ice').box((x + z) % 2 ? th.a : th.b, x, -0.3, z, 1.02, 0.6, 1.02, 0.03);
      else if (map.id === 'yacht') { b.as('wood'); for (let i = 0; i < 3; i++) b.box([th.a, th.b, '#c98f56', '#b37640'][(x * 3 + i * 3 + ((z + x) >> 2)) % 4], x - 0.333 + i * 0.333, -0.07, z, 0.325, 0.14, 1.0, 0.008); }
      else if (map.look === 'market' || map.look === 'festival') { b.as('wood'); for (let i = 0; i < 3; i++) b.box((i + x + z) % 2 ? th.a : th.b, x, -0.09, z - 0.333 + i * 0.333, 1.0, 0.18, 0.32, 0.03); if ((x + z) % 2 === 0) b.cyl(th.side, x, -0.8, z, 0.09, 0.09, 1.4, [0, 0, 0], 8); }
      else { b.as('deck', (x + z) % 2).box((x + z) % 2 ? th.a : th.b, x, -0.15, z, 1.01, 0.3, 1.01, 0.03); b.as('wood').box(th.side, x, -0.6, z, 1.12, 0.7, 1.12, 0.12); }
    }));
    const props = b => { w.st.forEach(s => {
      const n = b.p.length; stationB(b, s, th);
      for (let i = n; i < b.p.length; i += 3) { const k = 0.52 + 0.48 * Math.min(1, Math.max(0, b.p[i + 1]) / 0.5); for (let j = 0; j < 3; j++) b.c[i + j] *= k; } // เงาซอกโคนเคาน์เตอร์
    });
    if (map.rail) railB(b, map); b.as('plain'); decor(b, map.look); if (map.id === 'yacht') CP.boatHull(b); };
    const b = new Builder(); floor(b); props(b); const whole = mesh(map.id === 'yacht' ? CP.boatShell(b.cull()) : b.cull(), false), full = new T.Group(); full.add(...whole.children, ...CP.split(whole.geometry, 3).map(q => { const o = new T.Mesh(q, whole.material); o.receiveShadow = true; return o; })); full.userData.glass = !!whole.geometry.userData.glass; if (b.glass && !full.userData.glass) full.add(pane(b.glass.geo())); g.add(full);
    // ตัวแทนแบบหยาบ: วาดเงาและภาพสะท้อนแทนฉากจริง
    low = true; const lp = new Builder(), lf = new Builder(); props(lp); floor(lf); low = false;
    const cast = new T.Mesh(lp.geo(), ghost), base = new T.Mesh(lf.geo(), ghost); cast.castShadow = true; base.visible = false; // ตัวแทนวาดเฉพาะรอบเงากับภาพสะท้อน รอบสีไม่ต้องส่งสามเหลี่ยมไปเปล่า ๆ
    cast.onBeforeShadow = () => cast.geometry.setDrawRange(0, Infinity); cast.onBeforeRender = () => cast.geometry.setDrawRange(0, cast.material === ghost ? 0 : Infinity); g.add(cast, base); g.userData.block = tall(cast.geometry);
    const view = CP.scenery(map.look, map.id); if (view) g.add(view);
    // ฉากก้อนที่อยู่เลยระนาบตัวละครในหน้าห้องรอ (z 17.4) ออกมา เช่น โคมยักษ์ชั้นนอกของตลาดพลุยักษ์ ภูเขาน้ำแข็งไกล
    // กล้องห้องรออยู่ด้านหลังตัวละคร ฉากพวกนี้จึงลอยบังหน้าจอ  ซ่อนเฉพาะตอน lobby แล้วคืนตอนเล่นเกม
    g.userData.front = []; if (view) { const M4 = new T.Matrix4(), far = o => { if (o.userData.front) return 1e9; if (!o.isInstancedMesh) return new T.Box3().setFromObject(o).min.z; let m = Infinity; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M4); const z = M4.elements[14] - 0.6; if (z < m) m = z; } return m; }; view.traverse(o => { if (o.isMesh && !o.parent.isMesh && far(o) > 16.6) g.userData.front.push(o); }); }
    g.traverse(o => { if (o.isMesh && o.material === solid) o.userData.real = true; });
    g.userData.swap = on => { full.visible = !on; for (const r of g.children) if (r.userData.rack) r.visible = !on; base.visible = on; cast.material = base.material = on ? solid : ghost; };
    const sea = water(map, th); sea.userData.free = sea.material.uniforms.m.value; if (map.id === 'yacht') { sea.add(CP.boatSea()); g.add(CP.boatName()); } g.add(sea); g.add(CP.floorAO(map, w.st)); const racks = w.st.filter(s => s.type === 'seas').map(CP.seaRack); for (const r of racks) { r.traverse(o => { o.castShadow = false; }); g.add(r); }
    // เวทีหน้าเกาะสำหรับหน้าเลือกตัวละคร
    const s = new Builder().as(map.look === 'ice' ? 'ice' : 'wood'); for (let i = -6; i <= 6; i++) s.box(i % 2 ? th.a : th.b, 8 + i * 0.95, -0.12, 17, 0.93, 0.24, 3.2, 0.05); s.box(th.side, 8, -0.5, 17, 12.6, 0.6, 2.8, 0.15);
    g.userData.stage = mesh(s); g.userData.stage.userData.real = true; g.add(g.userData.stage);
    return g;
  };
  // รั้วกันตกของด่านช่วงหัดเล่น: เสาที่มุม ราวสองชั้น เฉพาะขอบพื้นที่เดินได้กับน้ำ
  function railB(b, map) {
    const G = map.grid, sea = (x, z) => !G[z] || !G[z][x] || G[z][x] === '~', ice = map.look === 'ice', ship = map.id === 'yacht', posts = new Set(), Y = 0.62;
    const wood = ice ? '#f4f8fb' : ship ? '#e9edf0' : '#b9804a', mark = ice ? '#e2483b' : ship ? '#2c4f86' : '#f4e6c8', mat = ice ? 'paint' : ship ? 'steel' : 'wood';
    G.forEach((row, z) => [...row].forEach((c, x) => {
      if (c !== '.') return;
      for (const [a, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (!sea(x + a, z + d)) continue; const px = x + a * 0.46, pz = z + d * 0.46, L = a ? [0.055, 1] : [1, 0.055];
        b.as(mat); for (const [y, h] of [[Y, 0.075], [Y * 0.52, 0.055]]) b.box(wood, px, y, pz, L[0], h, L[1], 0.018);
        for (const k of [-1, 1]) { const qx = a ? px : x + k * 0.5, qz = a ? z + k * 0.5 : pz, id = qx.toFixed(2) + ',' + qz.toFixed(2); if (posts.has(id)) continue; posts.add(id); b.as(mat).box(wood, qx, Y / 2 + 0.03, qz, 0.1, Y + 0.12, 0.1, 0.02); b.as('paint').box(mark, qx, Y + 0.02, qz, 0.112, 0.09, 0.112, 0.02); if (ice) b.as('ice').ball('#ffffff', qx, Y + 0.12, qz, 0.075, 0.05, 0.075); }
      }
    }));
  }
  function stilt(b, x, z, c, v) { // เรือนไม้ริมน้ำบนเสา: ฝาไม้ตีซ้อนเกล็ด หลังคากระเบื้อง ระเบียงกับบันไดท่าน้ำ
    const W = ['#8a6547', '#9a7452', '#7d5a40', '#93704f'][v], K = '#4f3626', fz = z + 1.2; b.as('wood');
    if (low) { b.box(W, x, 0.75, z, 3.8, 2.6, 2.4, 0.05); for (const k of [-1, 1]) b.box(c, x, 2.62, z + k * 0.86, 4.6, 0.1, 2.2, 0.03, [k * 0.7, 0, 0]); return; }
    for (const i of [-1.7, -0.6, 0.6, 1.7]) for (const k of [-1.05, 1.05, 1.85]) b.cyl(K, x + i, -1.2, z + k, 0.085, 0.1, 1.6, undefined, 10); b.box('#7b5a41', x, -0.5, z + 0.35, 4.3, 0.12, 3.4, 0.02); for (let i = 0; i < 16; i++) b.box(['#8d6b4d', '#7f5f44', '#977455'][i % 3], x - 2.03 + i * 0.27, -0.42, z + 0.35, 0.25, 0.06, 3.4, 0.01);
    b.box(K, x, 0.8, z, 3.66, 2.4, 2.26, 0.02); for (let i = 0; i < 12; i++) { const y = -0.28 + i * 0.21; b.box(i % 3 ? W : '#80604a', x, y, fz, 3.8, 0.2, 0.05, 0.01, [0.1, 0, 0]); for (const k of [-1, 1]) b.box(i % 3 ? W : '#80604a', x + k * 1.88, y, z, 0.05, 0.2, 2.4, 0.01, [0, 0, k * -0.1]); } for (const k of [-1, 1]) b.box(K, x + k * 1.88, 0.8, fz, 0.13, 2.5, 0.13, 0.02);
    b.box(K, x, 0.52, fz + 0.03, 1.1, 1.92, 0.06, 0.02); for (const k of [-1, 1]) b.box(['#5f7f78', '#8a4f3c', '#5d6b86', '#7c7048'][v], x + k * 0.24, 0.5, fz + 0.07, 0.46, 1.76, 0.05, 0.02);
    for (const k of [-1, 1]) { const q = x + k * 1.2; b.as('glow').box('#c98a3e', q, 0.95, fz + 0.03, 0.66, 0.78, 0.03, 0.01); b.as('wood').box(K, q, 0.95, fz + 0.06, 0.05, 0.8, 0.05, 0.01).box(K, q, 0.95, fz + 0.06, 0.68, 0.05, 0.05, 0.01); for (const e of [-1, 1]) b.box(K, q + e * 0.37, 0.95, fz + 0.06, 0.08, 0.92, 0.08, 0.01).box(K, q, 0.95 + e * 0.43, fz + 0.06, 0.82, 0.08, 0.1, 0.01); b.box('#6b4a33', q, 0.42, fz + 0.16, 0.8, 0.16, 0.22, 0.02); b.as('leaf'); for (let i = 0; i < 9; i++) b.ball(['#4f7a38', '#6b8f45'][i % 2], q - 0.32 + i * 0.08, 0.54 + (i % 3) * 0.03, fz + 0.18, 0.06, 0.07, 0.06); b.as('cloth'); for (let i = 0; i < 5; i++) b.ball(['#c8485a', '#e3b04a', '#e9dfd0'][(i + v) % 3], q - 0.28 + i * 0.14, 0.62, fz + 0.22, 0.032); }
    for (const k of [-1, 1]) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(k > 0 ? [-2.35, 0, 1.95, 2.35, 0, 1.95, 2.35, 1.5, 0, -2.35, 0, 1.95, 2.35, 1.5, 0, -2.35, 1.5, 0] : [2.35, 0, -1.95, -2.35, 0, -1.95, -2.35, 1.5, 0, 2.35, 0, -1.95, -2.35, 1.5, 0, 2.35, 1.5, 0], 3)); g.computeVertexNormals(); b.as('tiles').add(g, c, { p: [x, 1.9, z] }); const f = new T.BufferGeometry(); f.setAttribute('position', new T.Float32BufferAttribute(k > 0 ? [1.88, 0, 1.2, 1.88, 0, -1.2, 1.88, 0.95, 0] : [-1.88, 0, -1.2, -1.88, 0, 1.2, -1.88, 0.95, 0], 3)); f.computeVertexNormals(); b.as('wood').add(f, W, { p: [x, 2.05, z] }); b.box(K, x + k * 2.36, 2.62, z + 0.98, 0.09, 0.14, 2.5, 0.02, [0.655, 0, 0]).box(K, x + k * 2.36, 2.62, z - 0.98, 0.09, 0.14, 2.5, 0.02, [-0.655, 0, 0]).box(K, x, 1.92, z + k * 1.95, 4.75, 0.1, 0.07, 0.02); }
    b.cyl('#5a4334', x, 3.42, z, 0.1, 0.1, 4.8, [0, 0, Math.PI / 2], 12); for (let i = 0; i < 9; i++) b.box(K, x - 2.1 + i * 0.525, -0.02, z + 2, 0.06, 0.74, 0.06, 0.01); b.box('#6b4a33', x, 0.36, z + 2, 4.3, 0.07, 0.1, 0.02); for (let i = 0; i < 4; i++) b.box('#7f5f44', x + 1.4, -0.62 - i * 0.16, z + 2.2 + i * 0.16, 0.8, 0.05, 0.2, 0.01);
    b.as('grit').cyl('#8c4f38', x - 1.6, -0.1, z + 1.7, 0.2, 0.15, 0.5, undefined, 18).cyl('#7d4531', x - 1.2, -0.2, z + 1.72, 0.14, 0.1, 0.34, undefined, 16);
  }
  function decor(b, id) {
    if (id === 'market') {
      b.as('wood'); for (const [x, z, r, c, load, shade] of [[8, 12, 0.1, '#b8402e', ['mango', 'banana', 'coconut'], null], [8, -2.6, 0.1, '#2f7a80', ['tomato', 'greens', 'lime'], ['#d8543c', '#f3e6cc']], [-3, 3, 1.4, '#c98f2e', ['lime', 'dragon', 'banana'], ['#3f8f8a', '#f3e6cc']], [20, 6, 1.7, '#38589c', ['mango', 'coconut', 'greens'], ['#e2a83a', '#f6ead2']]]) CP.sampan(b, Builder, x, -0.85, z, r, c, load, shade, low);
      for (const [x, z, c, w] of [[-3, -5.2, '#9c5240', 0], [2.4, -5.8, '#5a7d70', 1], [13.6, -5.8, '#a9803f', 2], [19, -5.2, '#6d6486', 3], [-9, -7.4, '#a9803f', 1], [25, -7.4, '#9c5240', 2], [-15.4, -9.6, '#5a7d70', 3], [31.4, -9.6, '#6d6486', 0]]) stilt(b, x, z, c, w);
      b.as('cloth'); for (let i = 0; i < 13; i++) { const x = -0.6 + i * 1.43, y = 3 - Math.sin(i / 12 * Math.PI) * 0.6; b.ball(['#ff4d3a', '#ffb52e', '#ff7fa0'][i % 3], x, y, -1.3, 0.2, 0.25, 0.2); b.cyl('#ffd86b', x, y - 0.27, -1.3, 0.06, 0.06, 0.06); b.cyl('#ffd86b', x, y + 0.25, -1.3, 0.06, 0.06, 0.05); }
      b.as('wood'); for (const x of [-1, 17]) b.cyl('#5b3318', x, 1, -1.3, 0.09, 0.11, 4.2);
    }
    if (id === 'ice') {
      b.as('sand');
      b.ball('#ffffff', 8, 0.1, -2.6, 0.8); b.ball('#ffffff', 8, 1.15, -2.6, 0.55); b.ball('#f5fbff', 8, -0.7, -2.6, 1.8, 0.5, 1.2); b.add(new T.ConeGeometry(0.09, 0.45, 10), '#ff8a2a', { p: [8, 1.15, -1.9], r: [1.57, 0, 0] }); for (const k of [-1, 1]) b.ball('#22262e', 8 + k * 0.2, 1.3, -2.1, 0.06); b.add(new T.TorusGeometry(0.5, 0.12, 8, 20), '#ea3b2e', { p: [8, 0.75, -2.6], r: [1.57, 0, 0] });
    }
  }
  function water(map, th) {
    // แผนที่ระยะห่างจากฝั่ง ใช้วาดฟองคลื่น
    const ship = map.id === 'yacht', w = 120, h = ship ? 135 : 90, X = 30, Z = ship ? 45 : 22.5, cz = ship ? -5 : 5, data = new Uint8Array(w * h * 4), land = [];
    map.grid.forEach((r, z) => [...r].forEach((c, x) => c !== '~' && land.push([x, z])));
    if (ship) for (let z = -0.5; z > -21.2; z -= 0.35) for (const k of [-1, 1]) land.push([8 + k * Math.max(0, CP.boatBeam(z) * 0.98 - 0.5), z]); // ขอบลำเรือถึงหัวเรือ
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = 8 + (i / (w - 1) - 0.5) * X, z = cz + (j / (h - 1) - 0.5) * Z; let d = 9;
      for (const [a, c] of land) d = Math.min(d, Math.hypot(Math.max(0, Math.abs(x - a) - 0.5), Math.max(0, Math.abs(z - c) - 0.5)));
      data[(j * w + i) * 4] = Math.min(255, d / 3 * 255); if (ship && Math.abs(x - 8) < CP.boatBeam(z) * 0.99) data[(j * w + i) * 4 + 1] = 255; data[(j * w + i) * 4 + 3] = 255; // G = ใต้ท้องเรือ คลื่นต้องราบ
    }
    const tex = new T.DataTexture(data, w, h); tex.minFilter = tex.magFilter = T.LinearFilter; tex.needsUpdate = true;
    if (ship) { const m = CP.boatWater(tex, th, X, Z, cz); m.position.set(8, -1, 5); m.userData.water = true; return m; }
    const mat = new T.ShaderMaterial({
      uniforms: { t: { value: 0 }, m: { value: tex }, a: { value: new T.Color(th.sea[0]) }, b: { value: new T.Color(th.sea[1]) }, s: { value: new T.Color(CP.SKIES[map.id] ? CP.SKIES[map.id].hor : th.sky) }, sun: { value: new T.Color(th.sun) }, rt: { value: null }, tm: { value: new T.Matrix4() }, on: { value: 0 }, hdr: CP.hdr, sk: { value: null }, at: { value: CP.SKIES[map.id] ? CP.SKIES[map.id].at : new T.Vector3(0, 1, 0) } },
      vertexShader: 'varying vec3 w;varying vec4 q;uniform mat4 tm;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;q=tm*p;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 w;varying vec4 q;uniform float t,on,hdr;uniform sampler2D m,rt;uniform samplerCube sk;uniform vec3 a,b,s,sun,at;
        float hn(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
        vec3 nd(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),du=6.*f*(1.-f);float A=hn(i),B=hn(i+vec2(1,0)),C=hn(i+vec2(0,1)),D=hn(i+vec2(1,1));return vec3(A+(B-A)*u.x+(C-A)*u.y+(A-B-C+D)*u.x*u.y,du*(vec2(B-A,C-A)+(A-B-C+D)*u.yx));}
        void main(){vec2 u=(w.xz-vec2(8.,${cz.toFixed(1)}))/vec2(${X.toFixed(1)},${Z.toFixed(1)})+.5;
        float d=(u.x<0.||u.y<0.||u.x>1.||u.y>1.)?3.:texture2D(m,u).r*3.; vec3 e=cameraPosition-w; float R=length(e); e/=R;
        // คลื่นห้าชั้น วิ่งคนละทิศ ไกลแล้วชั้นละเอียดจางไป ผิวน้ำจึงไม่เป็นเม็ดซ่า
        vec2 g=vec2(0.);float hh=0.,f=.55,A=.5;mat2 r=mat2(.8,.6,-.6,.8);vec2 p=w.xz;for(int i=0;i<${CP.LITE ? 4 : 5};i++){float fd=exp(-R*f*.022);vec3 n=nd(p*f+vec2(t*(.16+.1*float(i)),-t*.12)*(mod(float(i),2.)*2.-1.));hh+=n.x*A;g+=n.yz*A*fd*.5;p=r*p+3.7;f*=1.85;A*=.62;}
        float calm=smoothstep(.0,1.2,d)*.6+.4; vec2 sd0=normalize(at.xz); vec3 N=normalize(vec3(-g.x*.34*calm,1.,-g.y*.34*calm));
        float dv=max(0.,dot(N,e)),fr=.03+.97*pow(1.-dv,5.),dp=smoothstep(.1,3.,d+(hh-.6)*.7);
        vec3 c=mix(b,a,dp)*mix(1.05,.72,dp); vec2 cp=w.xz*1.7+N.xz*2.; float ca=0.; for(int i=0;i<3;i++){float q=float(i)*2.1;cp+=vec2(sin(cp.y*1.3+t*.8+q),cos(cp.x*1.2-t*.7+q))*.6;ca+=abs(sin(cp.x+q)*sin(cp.y-q));} c+=sun*pow(max(0.,1.-ca*.62),4.)*.3*smoothstep(2.4,.1,d); // แสงลอดน้ำตื้น
        c*=.62+.62*smoothstep(.32,1.,hh)+.3*dot(N.xz,sd0); c+=b*pow(max(0.,hh-.6),1.5)*.9; vec3 rd=reflect(-e,N); rd.y=abs(rd.y); vec3 rf=textureCube(sk,rd).rgb; if(on>.5) rf=texture2D(rt,q.xy/q.w+N.xz*vec2(.12,.2)*min(1.,9./R+.25)).rgb; c=mix(c,min(rf,vec3(.9)),clamp(fr+.05,0.,1.));
        vec3 sd=normalize(at); c+=sun*(pow(max(0.,dot(reflect(-e,normalize(vec3(N.x*2.4+(nd(w.xz*6.+t*.6).x-.5)*.22,1.,N.z*2.4+(nd(w.zx*6.3-t*.5).x-.5)*.22))),sd)),260.)*.5);
        // ฟองซัดขอบ แตกเป็นลายไม่เป็นเส้นเรียบ
        float fo=nd(w.xz*3.1+g*.4+t*.1).x*.6+nd(w.xz*8.3-t*.2).x*.4, l1=.09+.05*sin(t*1.1+w.x*.7+w.z*.5), k=smoothstep(l1+.12,l1-.06,d+(fo-.5)*.34)*smoothstep(.42,.66,fo+.1)+smoothstep(.13,.0,abs(d-.62-.24*sin(t*.55+w.x*.35)+(fo-.5)*.4))*smoothstep(.5,.78,fo)*.6; c=mix(c,mix(vec3(.95),s*1.1,.5),clamp(k,0.,.7)); c*=mix(.55,1.,smoothstep(0.,.1,d));
        c=mix(c,s,smoothstep(38.,92.,length(w.xz-vec2(8.,8.))));gl_FragColor=vec4(c*hdr,1.);
        #include <colorspace_fragment>
        }`,
    });
    const m = new T.Mesh(new T.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), mat); m.position.set(8, -1, 5); m.userData.water = true; return m;
  }
  // แสงแวดล้อม: จำลองท้องฟ้า พื้น และกล่องไฟนุ่ม แล้วแปลงเป็น environment map (คนละชุดต่อ renderer)
  CP.makeEnv = function (renderer, th) {
    const s = new T.Scene(), geo = new T.SphereGeometry(20, 32, 24), P = geo.attributes.position, c = new Float32Array(P.count * 3);
    const top = new T.Color(th.sky).lerp(new T.Color('#fff'), 0.25), hor = new T.Color('#fff').lerp(new T.Color(th.sun), 0.6), low = new T.Color(th.amb[1]).multiplyScalar(0.12); top.multiplyScalar(0.34); hor.multiplyScalar(0.42);
    for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 20; if (y > 0) col.copy(hor).lerp(top, Math.min(1, y * 1.8)); else col.copy(hor).lerp(low, Math.min(1, -y * 5)); c.set([col.r, col.g, col.b], i * 3); }
    geo.setAttribute('color', new T.BufferAttribute(c, 3)); s.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    for (const [x, y, z, w, h, k] of [[-3, 11, 9, 6, 4, 9], [9, 9, -4, 4, 6, 4], [-11, 6, -3, 3, 6, 3]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(th.sun).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
    const pm = new T.PMREMGenerator(renderer), rt = pm.fromScene(s, 0.02); pm.dispose(); s.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); return rt;
  };
  Object.assign(CP, { Builder, solidMesh: mesh });
}
