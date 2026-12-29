// โมเดล 3D ทั้งหมดปั้นจากรูปทรงพื้นฐาน แล้วรวมเป็น mesh เดียวต่อชิ้นเพื่อให้วาดเร็ว
globalThis.CP = globalThis.CP || {};
{
  const T = THREE, col = new T.Color();

  // วัสดุ: [roughness, metalness, ลาย] ลาย 0=เรียบ 1=ไม้ 4=พื้นไม้กระดาน 6=หิน 7=น้ำแข็ง 8=ทราย/หิมะ 9=ใบไม้ 10=กระเบื้อง 11=ของเหลว 12=ผิวฉ่ำ 13=เนื้อ 14=อบ/ทอด 15=แป้ง/ข้าว/เส้น 16=ขนมปัง ลาย 10 ขึ้นไปมีผลเฉพาะวัสดุอาหาร (ไม้ +0/+1/+2 = เสี้ยนตามแกน x/z/y)
  const MAT = {
    plain: [0.62, 0, 0], paint: [0.42, 0, 0], cloth: [0.95, 0, 17], leaf: [0.55, 0, 9], gloss: [0.07, 0, 11], china: [0.16, 0, 10],
    iron: [0.42, 0.75, 0], steel: [0.28, 0.9, 0], brushed: [0.36, 0.45, 0], enamel: [0.32, 0.25, 0], glow: [0.5, 0, 0],
    wood: [0.66, 0, 1], deck: [0.7, 0, 4], stone: [0.3, 0, 6], ice: [0.16, 0, 7], sand: [0.95, 0, 8],
    wet: [0.2, 0, 12], juicy: [0.43, 0, 13], baked: [0.43, 0, 14], grain: [0.92, 0, 15], pasta: [0.9, 0, 15], bread: [0.9, 0, 16], char: [0.95, 0, 0], // juicy = เนื้อ/กุ้งสุก, baked = ของทอด, grain = ข้าว/แป้ง, pasta = เส้น, bread = ขนมปัง/ขอบพิซซ่า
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
      col.set(typeof baseColor === 'function' ? baseColor(x, y, z) : baseColor); const s = 1 - k; out[i * 3] = Math.min(1, col.r * (1 - s * 0.8) * (a + w)); out[i * 3 + 1] = Math.min(1, col.g * k * a); out[i * 3 + 2] = Math.min(1, col.b * (1 - s * 1.15) * (a - w)); // เงาออกโทนอุ่น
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
        col.set(typeof color === 'function' ? color(P.getX(i), P.getY(i), P.getZ(i)) : color);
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
        return vec3(.9+.2*b.b,b.b*.0022+b.g*.0008,(b.g-.5)*.12);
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
  const mesh = (b, shadow = true) => { const m = new T.Mesh(b.geo ? b.geo() : b, solid); m.castShadow = shadow; m.receiveShadow = true; if (m.geometry.userData.glass) m.add(pane(m.geometry.userData.glass)); return m; };

  /* ---------- ผิวตุ๊กตา: เรียบ ขอบรับแสงนวลแบบกำมะหยี่ วาดชั้นเดียว ---------- */
  const PLUMP = 0.034, SKIN = new T.SphereGeometry(1, LITE ? 56 : 88, LITE ? 40 : 64), PAW = new T.SphereGeometry(1, 20, 14);
  // ผิวกำมะหยี่ละเอียดมาก (ใช้จาง ๆ ไม่ให้เห็นเป็นเส้นขน) วาดในโค้ดเป็น CanvasTexture 256x256 ต่อขอบได้: เส้นขนเล็ก ๆ ทับกันหลายชั้น เอียงไปทางเดียวกันแบบขนลู่
  function furTexture() {
    const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); let q = 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#707070'; g.fillRect(0, 0, n, n); g.lineCap = 'round';
    for (let i = 0; i < 5200; i++) { const x = rnd() * n, y = rnd() * n, a = 1.57 + (rnd() - 0.5) * 1.5, l = 4 + rnd() * 7, v = Math.round(40 + rnd() * 205); g.strokeStyle = `rgba(${v},${v},${v},.55)`; g.lineWidth = 0.8 + rnd() * 0.9; for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { if (x + ox < -12 || x + ox > n + 12 || y + oy < -12 || y + oy > n + 12) continue; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); } }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
  }
  // ขนกำมะหยี่: sheen ให้ขอบนวลเหมือนแสงติดปลายขน สีนวลคิดจากสีขนตรงนั้นผสมครีม จึงอ่อนกว่าตัวเล็กน้อยทุกตัวเอง
  const plush = CP.plush = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, sheen: 0.75, sheenRoughness: 0.65, sheenColor: '#fff0d8', envMapIntensity: 0.35 }); let furTex = null;
  plush.onBeforeCompile = s => {
    s.uniforms.uFur = { value: furTex = furTex || furTexture() }; s.uniforms.uDetail = detail;
    s.vertexShader = 'varying vec3 vFur; varying vec3 vFurN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFur=position; vFurN=normal;');
    s.fragmentShader = `varying vec3 vFur; varying vec3 vFurN; uniform sampler2D uFur; uniform float uDetail;
      float fur(float k){ vec3 w=pow(abs(normalize(vFurN)),vec3(4.)); w/=w.x+w.y+w.z; vec3 p=vFur*k; return texture2D(uFur,p.zy).r*w.x+texture2D(uFur,p.xz).r*w.y+texture2D(uFur,p.xy).r*w.z; }
      ` + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + VIVID + `
        float fz=0.; if(uDetail>.5) fz=(fur(2.6)*.65+fur(1.1)*.35-.46)*(1.-smoothstep(.006,.03,length(fwidth(vFur)))); diffuseColor.rgb*=1.22*(1.+fz*.1);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if(uDetail>.5){ vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx); float dt=dot(sx,r1)*faceDirection;
          normal=normalize(max(abs(dt),1e-9)*normal-sign(dt)*(dFdx(fz)*r1+dFdy(fz)*r2)*.0011); }`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.sheenColor=sheenColor*mix(diffuseColor.rgb,vec3(1.),.35)*(1.+fz*.25);')
      .replace('#include <opaque_fragment>', `vec3 pn=normalize(vNormal); float rim=pow(1.-abs(dot(pn,normalize(vViewPosition))),2.)*(1.+fz*.25);
      outgoingLight+=diffuseColor.rgb*.05+(diffuseColor.rgb*.45+.07)*rim*max(0.,.6+.4*pn.y);
      #include <opaque_fragment>`);
  };
  const ghost = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); // วาดแต่เงา
  // พองผิวออกให้อวบ calm = จุดที่ต้องแนบเดิม (หน้า ใต้เสื้อผ้า): [x, y, z, รัศมี]
  function plushie(b, calm = [], warp) {
    for (let i = 0; i < b.p.length; i += 3) {
      const x0 = b.p[i], y0 = b.p[i + 1], z0 = b.p[i + 2];
      let k = 1; for (const [x, y, z, r] of calm) k = Math.min(k, Math.max(0.1, Math.min(1, (Math.hypot(b.p[i] - x, b.p[i + 1] - y, b.p[i + 2] - z) - r) / 0.14)));
      k = k * k * (3 - 2 * k) * PLUMP; if (warp) k += warp(x0, y0, z0); for (let a = 0; a < 3; a++) b.p[i + a] += b.n[i + a] * k;
    }
    const m = new T.Mesh(b.geo(), plush); m.castShadow = m.receiveShadow = true; return m;
  }
  // แขนขาตุ๊กตายัดนุ่น: เรียวที่โคน ป่องที่ปลาย งอนิดๆ แสงที่โคนกลืนไปกับตัว จึงไม่เห็นเป็นลูกบอลต่อกัน
  const LIMB = (top, tip, len, bend, nrm) => {
    const g = new T.LatheGeometry(Array.from({ length: 23 }, (_, i) => { const k = i / 22, y = -len + k * (len + 0.07), r = tip + (top - tip) * T.MathUtils.smoothstep(k, 0.2, 0.75), e = Math.min(1, k / 0.32), c = Math.min(1, (1 - k) / 0.2); return new T.Vector2(Math.max(0.0005, r * Math.sqrt(1 - (1 - e) ** 2) * Math.sqrt(1 - (1 - c) ** 2)), y); }), 22), p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3();
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), w = T.MathUtils.smoothstep(y, -len * 0.55, 0.02) * 0.85; p.setZ(i, p.getZ(i) + bend * (y / len) ** 2); v.set(n.getX(i), n.getY(i), n.getZ(i)).lerp(nrm, w).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    return g;
  };
  // เฉลี่ยสีรอบจุด ขอบลายบนตัวจึงนุ่ม ไม่เป็นฟันเลื่อย
  const mixed = new T.Color(), near = new T.Color(), JIT = [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0.6, 0.6, 0.5], [-0.6, 0.6, 0.5], [0.6, -0.6, -0.5], [-0.6, -0.6, -0.5]];
  const blur = (f, d = 0.018) => (x, y, z) => { mixed.setRGB(0, 0, 0); for (const j of JIT) mixed.add(near.set(f(x + j[0] * d, y + j[1] * d, z + j[2] * d))); return mixed.multiplyScalar(1 / JIT.length); };

  /* ---------- ตัวละคร ---------- */
  const tube = (pts, r, seg = 24) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), seg, r, 10);
  const wave = (v, f, w) => Math.abs(Math.sin(v * f)) < w;
  const LOOK = {
    cat: {
      main: '#f7952f', belly: '#fff0d8', inner: '#ff9d9d', limb: '#f7952f', paw: '#fff0d8',
      head: (x, y, z) => (z > 0.1 && (x / 0.31) ** 2 + ((y + 0.2) / 0.19) ** 2 < 1) ? '#fff0d8' : (y > 0.2 && Math.abs(x) < 0.26 && wave(x, 17, 0.45)) || (Math.abs(x) > 0.36 && wave(y, 17, 0.4)) ? '#d2691b' : '#f7952f',
      parts(h, b) { ears(h, '#f7952f', 0.29, 0.4, 0.17, 0.34, 0.42); b.add(tube([[0, 0.3, -0.3], [0.05, 0.3, -0.62], [0.12, 0.6, -0.72], [0.05, 0.86, -0.6]], 0.075), (x, y) => wave(y, 13, 0.4) ? '#d2691b' : '#f7952f'); },
      // หัวเกลี้ยง มีแค่จมูกกับหนวด ส่วนตา คิ้ว ปาก อยู่บนแผ่น Mat_CatFace (js/faces.js)
      face(f) {
        f.ball('#f0808a', 0, -0.05, 0.452, 0.05, 0.034, 0.026); inner(f, '#ffa3a3', 0.29, 0.4, 0.1, 0.2, 0.42);
        for (const s of [-1, 1]) for (const k of [-1, 0, 1]) f.add(tube([[s * 0.36, -0.1 + k * 0.045, 0.29], [s * 0.5, -0.1 + k * 0.075, 0.3], [s * 0.62, -0.12 + k * 0.11, 0.25]], 0.006, 8), '#ffffff');
      },

    },
    shiba: {
      main: '#e0904a', belly: '#fff3e0', limb: '#e0904a', paw: '#fff3e0',
      head: (x, y, z) => (z > 0.1 && y < -0.04) || (Math.abs(x) > 0.3 && y < 0) ? '#fff3e0' : '#e0904a',
      parts(h, b) { ears(h, '#e0904a', 0.3, 0.4, 0.15, 0.26, 0.4); h.ball('#fff3e0', 0, -0.13, 0.4, 0.2, 0.15, 0.17); b.add(new T.TorusGeometry(0.15, 0.09, 10, 20, 5), (x, y) => y > 0.6 ? '#fff3e0' : '#e0904a', { p: [0, 0.52, -0.42], r: [0, Math.PI / 2, 0] }); },
      face(f) { f.ball('#2b211e', 0, -0.05, 0.555, 0.06, 0.042, 0.035); inner(f, '#ffc9b0', 0.3, 0.4, 0.08, 0.15, 0.4); },
    },
    panda: {
      main: '#fdfaf5', belly: '#fdfaf5', limb: '#2d2b33', paw: '#2d2b33',
      head: () => '#fdfaf5', // ปื้นรอบตาอยู่บนแผ่นหน้า
      body: (x, y) => y > 0.62 ? '#2d2b33' : '#fdfaf5',
      parts(h, b) { for (const s of [-1, 1]) h.ball('#2d2b33', s * 0.37, 0.36, -0.02, 0.15, 0.15, 0.09); b.ball('#fdfaf5', 0, 0.36, -0.4, 0.1); },
      face(f) { f.ball('#2d2b33', 0, -0.05, 0.452, 0.056, 0.036, 0.028); },
    },
    rabbit: {
      main: '#fbe9ea', belly: '#ffffff', limb: '#fbe9ea', paw: '#ffffff', head: () => '#fbe9ea',
      parts(h, b) { for (const s of [-1, 1]) h.ball('#fbe9ea', s * 0.27, 0.66, -0.04, 0.1, 0.34, 0.075, [0, 0, -s * 0.22]); b.ball('#ffffff', 0, 0.38, -0.42, 0.14); },
      face(f) { f.ball('#f0788c', 0, -0.05, 0.452, 0.045, 0.03, 0.026); for (const s of [-1, 1]) f.ball('#ffaab8', s * 0.27, 0.66, 0.05, 0.055, 0.26, 0.04, [0, 0, -s * 0.22]); },
    },
    duck: {
      main: '#ffd02e', belly: '#ffe27a', limb: '#ffd02e', paw: '#ff8a1f', head: () => '#ffd02e',
      parts(h, b) { h.ball('#ffd02e', 0, 0.48, 0.02, 0.05, 0.13, 0.05, [0.3, 0, 0.3]); h.ball('#ffd02e', 0, 0.48, -0.03, 0.05, 0.14, 0.05, [-0.4, 0, -0.3]); b.ball('#ffd02e', 0, 0.46, -0.42, 0.16, 0.1, 0.2, [0.7, 0, 0]); },
      face(f) { f.ball('#ff8a1f', 0, -0.06, 0.5, 0.21, 0.06, 0.2, [-0.12, 0, 0]); f.ball('#e56e0c', 0, -0.13, 0.46, 0.17, 0.045, 0.16, [0.15, 0, 0]); },
    },
    croc: {
      main: '#54b24a', belly: '#e9efa9', limb: '#54b24a', paw: '#469a3e',
      calm: [[0.2, 0.36, 0.2, 0.17], [-0.2, 0.36, 0.2, 0.17]],
      head: (x, y, z) => y < -0.16 ? '#e9efa9' : '#54b24a',
      parts(h, b) {
        h.ball((x, y) => y < -0.14 ? '#e9efa9' : '#54b24a', 0, -0.1, 0.48, 0.27, 0.16, 0.33);
        for (const s of [-1, 1]) h.ball('#54b24a', s * 0.2, 0.36, 0.16, 0.14, 0.14, 0.13);
        b.add(tube([[0, 0.35, -0.25], [0, 0.22, -0.6], [0.1, 0.18, -0.95]], 0.1), '#54b24a'); b.ball('#54b24a', 0.12, 0.18, -0.98, 0.08);
      },
      face(f) { for (const s of [-1, 1]) { f.ball('#2c6b2a', s * 0.09, 0.04, 0.63, 0.026); } for (let i = 0; i < 3; i++) f.add(new T.ConeGeometry(0.08, 0.15, 8), '#f2c84b', { p: [0, 0.43 - i * 0.14, -0.28 - i * 0.09], r: [-0.7 - i * 0.4, 0, 0] }); },
    },
    capy: {
      main: '#b07a45', belly: '#c99a64', limb: '#8f5f33', paw: '#6f4827',
      head: (x, y, z) => '#b07a45',
      parts(h, b) { h.ball((x, y, z) => z > 0.56 ? '#7d5230' : '#a26d3b', 0, -0.09, 0.4, 0.27, 0.23, 0.26); for (const s of [-1, 1]) h.ball('#8f5f33', s * 0.34, 0.33, -0.05, 0.09, 0.1, 0.06); },
      face(f) { for (const s of [-1, 1]) f.ball('#3a2416', s * 0.09, 0.0, 0.625, 0.035, 0.025, 0.02); },
      hat: 'orange',
    },
    elephant: {
      main: '#8fa9cf', belly: '#a9bfe0', limb: '#8fa9cf', paw: '#7b94ba', head: () => '#8fa9cf',
      parts(h, b) { for (const s of [-1, 1]) h.ball('#8fa9cf', s * 0.6, 0.06, -0.06, 0.3, 0.34, 0.07, [0, -s * 0.35, 0]); h.add(tube([[0, -0.02, 0.4], [0, -0.14, 0.62], [0, -0.34, 0.68], [0.03, -0.44, 0.82]], 0.105), '#8fa9cf'); b.add(tube([[0, 0.4, -0.3], [0, 0.35, -0.5], [0.03, 0.2, -0.55]], 0.03), '#7b94ba'); },
      face(f) { for (const s of [-1, 1]) { f.ball('#f3b4c4', s * 0.6, 0.06, 0.045, 0.2, 0.24, 0.035, [0, -s * 0.35, 0]); f.ball('#ffffff', s * 0.2, -0.24, 0.45, 0.045, 0.045, 0.13, [-0.4, 0, 0]); } },
    },
  };
  const cone = (r, h) => new T.LatheGeometry(Array.from({ length: 15 }, (_, i) => new T.Vector2(r * (1 - i / 14) ** 0.62, (i / 14 - 0.5) * h)), 24); // หูทรงกรวยปลายมน
  function ears(b, c, x, y, r, h, tilt) { for (const s of [-1, 1]) b.add(cone(r, h * 0.92), c, { p: [s * x, y, 0], r: [0, 0, -s * tilt], s: [1, 1, 0.6] }); }
  function inner(b, c, x, y, r, h, tilt) { for (const s of [-1, 1]) b.add(cone(r, h), c, { p: [s * x, y, 0.1], r: [-0.12, 0, -s * tilt], s: [1, 1, 0.5] }); }

  // หมวกประจำตัว: ส้มของคาปิบารา นอกนั้นหมวกเชฟ
  CP.ownHat = (idx, color) => {
    const L = LOOK[CP.ANIMALS[idx].id], tc = { color }, hat = new Builder().as(L.hat ? 'baked' : 'cloth');
    if (L.hat === 'orange') { hat.ball('#ff9320', 0, 0.55, 0, 0.17, 0.145, 0.17); hat.cyl('#3f7a2c', 0, 0.7, 0, 0.015, 0.02, 0.05); hat.ball('#54a03a', 0.07, 0.71, 0, 0.08, 0.015, 0.045, [0, 0, 0.3]); hat.add(new T.TorusGeometry(0.17, 0.035, 8, 24), tc.color, { p: [0, 0.45, 0], r: [Math.PI / 2, 0, 0] }); }
    else {
      const y = 0.44, z = -0.02; hat.cyl(tc.color, 0, y, z, 0.19, 0.18, 0.12, [0, 0, 0], 24); hat.cyl('#ffffff', 0, y + 0.1, z, 0.21, 0.19, 0.1, [0, 0, 0], 24);
      for (let i = 0; i < 5; i++) hat.ball('#ffffff', Math.cos(i * 1.257) * 0.13, y + 0.23, z + Math.sin(i * 1.257) * 0.13, 0.13, 0.12, 0.13); hat.ball('#ffffff', 0, y + 0.29, z, 0.15);
    }
    return hat;
  };
  const bump = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));
  const JOWL = (x, y, z) => Math.hypot(x, y, z) > 0.53 ? 0 : 0.05 * bump(y, -0.2, 0.17) * T.MathUtils.smoothstep(Math.abs(x), 0.26, 0.44); // แก้มย้อย
  const PEAR = (x, y, z) => z < -0.36 ? 0 : 0.055 * bump(y, 0.33, 0.16) * (z > 0 ? 1 : 0.6) - 0.03 * bump(y, 0.74, 0.1); // พุงย้อย ไหล่ลู่
  const worn = b => { const m = mesh(b); m.material = fabric; return m; }; // เสื้อผ้า ผ้าพันคอ หมวก
  CP.makeAnimal = function (idx, team, wear) {
    const who = CP.ANIMALS[idx].id, D = CP.dress(who, wear, CP.TEAMS[team].color), L = LOOK[who], tc = CP.TEAMS[team], root = new T.Group(), body = new T.Group(), head = new T.Group();
    const bb = new Builder(), hb = new Builder(), fb = new Builder().as('baked'), tb = new Builder();
    bb.add(SKIN, blur(L.body || ((x, y, z) => z > 0 && (x / 0.28) ** 2 + ((y - 0.44) / 0.31) ** 2 < 1 ? L.belly : L.main)), { p: [0, 0.5, 0], s: [0.42, 0.42, 0.385] });
    hb.add(SKIN, blur(L.head), { s: [0.5, 0.44, 0.45] }); L.parts(hb, bb); L.face(fb); if (D.face) fb.merge(D.face);
    // ผ้าพันคอสีทีม + หมวกเชฟ
    tb.as('cloth');
    tb.add(new T.TorusGeometry(0.29, 0.075, 10, 28), tc.color, { p: [0, 0.83, 0.02], r: [Math.PI / 2 + 0.1, 0, 0], s: [1.08, 1, 1] });
    tb.add(new T.ConeGeometry(0.17, 0.3, 3), tc.color, { p: [0, 0.7, 0.41], r: [Math.PI - 0.15, 0, 0], s: [1.2, 1, 0.35] });
    if (D.body) tb.merge(D.body);
    const hat = D.own ? CP.ownHat(idx, tc.color) : D.hat || new Builder();
    const hatM = hat.p.length ? worn(hat) : new T.Group(); hatM.rotation.z = D.own && !L.hat ? -0.1 : 0;
    const face = CP.makeFace(who);
    head.add(plushie(hb, [[0, -0.03, 0.4, 0.4], [0, -0.1, 0.6, 0.3], ...(L.calm || [])], JOWL), mesh(fb, false), face, hatM); head.position.y = 1.16;
    body.add(plushie(bb, D.body ? [[0, 0.5, 0, 0.46]] : [], D.body ? null : PEAR), worn(tb), head); const back = D.back && worn(D.back); if (back) body.add(back); // ใต้เสื้อผ้าไม่พอง
    const limb = (s, foot, cuff) => {
      const b = new Builder(), len = foot ? 0.2 : 0.34, nrm = foot ? new T.Vector3(s * 0.55, 0.1, 0.5) : new T.Vector3(s * 0.8, 0.45, 0.25);
      b.add(foot ? LIMB(0.165, 0.13, len, 0, nrm) : LIMB(0.105, 0.128, len, 0.05, nrm), blur((x, y) => y < (foot ? -0.1 : -0.21) ? L.paw : L.limb, 0.012)); if (foot) b.add(PAW, L.paw, { p: [0, -0.145, 0.065], s: [0.142, 0.092, 0.19] });
      const g = plushie(b, cuff ? [[0, -0.04, 0, 0.17]] : []); if (cuff) g.add(worn(cuff)); return g;
    };
    const arms = [], legs = [];
    for (const s of [-1, 1]) {
      const a = new T.Group(); a.add(limb(s, false, D.arm)); a.position.set(s * 0.335, 0.72, 0.03); a.rotation.set(-0.12, 0, s * 0.42); body.add(a); arms.push(a);
      const l = new T.Group(); l.add(limb(s, true, D.leg)); l.position.set(s * 0.19, 0.24, 0); l.rotation.y = s * 0.28; root.add(l); legs.push(l);
    }
    const stars = new Builder(); for (let i = 0; i < 4; i++) star(stars, Math.cos(i * 1.57) * 0.5, 0, Math.sin(i * 1.57) * 0.5, 0.12);
    const st = mesh(stars, false); st.position.y = 1.75; st.visible = false;
    const inner = new T.Group(); inner.add(body, ...legs); root.add(inner, st);
    root.userData = { inner, body, head, face, arms, legs, stars: st, back, sway: D.sway }; return root;
  };
  const starShape = (() => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 0.45 : 1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return new T.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }); })();
  function star(b, x, y, z, s) { b.add(starShape, '#ffd93b', { p: [x, y, z], s }); }

  /* ---------- อาหาร (ขนาดราว 0.5 หน่วย ฐานอยู่ที่ y=0) ---------- */
  const FOOD = {
    lettuce: {
      raw(b) { b.ball('#9bd34e', 0, 0.2, 0, 0.2); for (let i = 0; i < 9; i++) { const a = i * 2.4, k = i % 3; b.ball(['#5fae33', '#77c440', '#8fd24f'][k], Math.cos(a) * 0.15, 0.14 + k * 0.07, Math.sin(a) * 0.15, 0.14, 0.13, 0.06, [0.2, -a + 1.57, 0]); } },
      chop(b) { for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.055 * Math.sqrt(i * 2); b.ball(['#5fae33', '#8fd24f', '#b5e26c'][i % 3], Math.cos(a) * r, 0.05 + (11 - i) * 0.011, Math.sin(a) * r, 0.1, 0.03, 0.065, [i, a, i * 0.7]); } },
    },
    tomato: {
      raw(b) { b.ball('#e8352a', 0, 0.18, 0, 0.21, 0.18, 0.21); for (let i = 0; i < 5; i++) b.ball('#3f8f2e', Math.cos(i * 1.257) * 0.06, 0.36, Math.sin(i * 1.257) * 0.06, 0.075, 0.014, 0.028, [0, -i * 1.257, -0.2]); b.cyl('#3f8f2e', 0, 0.39, 0, 0.013, 0.018, 0.07); },
      chop(b) { for (let i = 0; i < 3; i++) { const p = [[-0.11, 0.03, 0.05], [0.1, 0.05, 0.07], [0, 0.08, -0.08]][i]; b.cyl('#e8352a', ...p, 0.145, 0.145, 0.045, [0.1 * i, 0, 0.12 * (i - 1)], 22); b.cyl('#ff8a73', p[0], p[1] + 0.004, p[2], 0.115, 0.115, 0.045, [0.1 * i, 0, 0.12 * (i - 1)], 20); for (let k = 0; k < 4; k++) b.ball('#ffd98a', p[0] + Math.cos(k * 1.57) * 0.065, p[1] + 0.027, p[2] + Math.sin(k * 1.57) * 0.065, 0.02, 0.01, 0.03, [0, -k * 1.57, 0]); } },
    },
    meat: {
      raw(b) { b.ball('#f9d7cf', 0, 0.09, 0, 0.27, 0.085, 0.2); b.ball('#d8434a', 0.02, 0.105, 0.01, 0.22, 0.085, 0.155); b.ball('#ffffff', -0.08, 0.155, 0, 0.065, 0.045, 0.065); b.ball('#f3b8b3', 0.1, 0.18, 0.03, 0.08, 0.012, 0.02, [0, 0.5, -0.15]); },
      chop(b) { b.cyl('#e2686a', 0, 0.06, 0, 0.19, 0.2, 0.1, [0, 0, 0], 24); for (let i = 0; i < 12; i++) b.ball(i % 2 ? '#f2a09c' : '#cc4a50', Math.cos(i * 2.4) * 0.045 * Math.sqrt(i * 1.2), 0.11, Math.sin(i * 2.4) * 0.045 * Math.sqrt(i * 1.2), 0.032, 0.016, 0.032); },
    },
    shrimp: {
      raw(b) { shrimp(b, '#9db7c4', '#7d99a8', 0, 0.02, 0); },
    },
    rice: {
      raw(b) { b.box('#e8d3a4', 0, 0.17, 0, 0.36, 0.34, 0.28, 0.1); b.cyl('#c8473b', 0, 0.35, 0, 0.09, 0.07, 0.05); b.ball('#e8d3a4', 0, 0.41, 0, 0.11, 0.05, 0.08); b.ball('#fffdf5', 0, 0.18, 0.12, 0.1, 0.1, 0.04); },
    },
    coconut: {
      raw(b) { b.ball('#7b4a28', 0, 0.2, 0, 0.21); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 1 - i / 13, r = Math.sqrt(Math.max(0, 1 - y * y)); b.ball(i % 2 ? '#99683d' : '#5e3519', Math.cos(a) * r * 0.2, 0.2 + y * 0.2, Math.sin(a) * r * 0.2, 0.05, 0.012, 0.012, [a, -a, 0.6]); } for (let i = 0; i < 3; i++) b.ball('#2c170c', Math.cos(i * 2.1) * 0.05, 0.4, Math.sin(i * 2.1) * 0.05, 0.026, 0.014, 0.026); },
      chop(b) { for (const [x, z, r] of [[-0.11, 0.02, 0.2], [0.14, -0.03, -0.35]]) { const h = new Builder().as('wood'); h.add(new T.SphereGeometry(0.16, 18, 9, 0, 6.2832, 1.57, 1.57), '#6e4223', {}); h.as('wet').add(new T.TorusGeometry(0.138, 0.026, 8, 24), '#ffffff', { r: [Math.PI / 2, 0, 0] }); h.add(new T.SphereGeometry(0.128, 16, 6, 0, 6.2832, 0, 1.57), '#fdfbf4', { s: [1, -0.55, 1] }); h.cyl('#eef6f4', 0, -0.035, 0, 0.115, 0.115, 0.01, [0, 0, 0], 20); h.turn(0.35, 0, r); b.merge(h, x, 0.17, z); } },
    },
    mango: {
      raw(b) { b.ball('#ffb21f', 0, 0.16, 0, 0.25, 0.155, 0.17, [0, 0.4, 0.12]); b.ball('#ff8a2e', 0.09, 0.2, -0.02, 0.15, 0.115, 0.13, [0, 0.4, 0.1]); b.cyl('#6a4a22', 0.21, 0.23, -0.09, 0.012, 0.016, 0.07, [0, 0, -0.7]); b.ball('#4fa03c', 0.25, 0.27, -0.06, 0.09, 0.012, 0.04, [0.2, 0.6, 0.3]); },
      chop(b) { for (let i = 0; i < 9; i++) b.box(i % 2 ? '#ffc331' : '#ffad1a', ((i % 3) - 1) * 0.115, 0.055 + (i % 4 === 0 ? 0.075 : 0), (Math.floor(i / 3) - 1) * 0.11, 0.1, 0.1, 0.1, 0.025, [0, i, 0]); },
    },
    dough: {
      raw(b) { b.ball('#efd9a8', 0, 0.12, 0, 0.23, 0.13, 0.22); b.ball('#f2dfb3', -0.05, 0.168, 0.03, 0.16, 0.085, 0.14); },
      chop(b) { b.as('grain').ball('#eed6a2', 0, 0.045, 0, 0.27, 0.045, 0.25); b.ball('#f3dfb2', 0, 0.06, 0, 0.2, 0.042, 0.185); for (let i = 0; i < 6; i++) b.ball('#dfc48c', Math.cos(i * 1.05) * 0.13, 0.088, Math.sin(i * 1.05) * 0.12, 0.034, 0.012, 0.028); }, // แผ่นแป้งนวดแล้ว มีรอยนิ้ว
    },
    cheese: { raw(b) { const w = new T.CylinderGeometry(0.34, 0.34, 0.2, 10, 1, false, -0.55, 1.1); b.add(w, '#ffc93a', { p: [0, 0.11, -0.2] }); b.box('#ffb21f', 0, 0.11, -0.03, 0.03, 0.18, 0.3, 0.01); for (const [x, y, z, r] of [[0.02, 0.21, 0.02, 0.05], [-0.07, 0.21, 0.08, 0.03], [-0.05, 0.12, 0.13, 0.045], [0.08, 0.09, 0.12, 0.035]]) b.ball('#e08f12', x, y, z, r, r * 0.6, r * 0.6); } },
    octopus: {
      raw(b) { b.ball('#d9688a', 0, 0.24, 0, 0.16, 0.17, 0.16); for (let i = 0; i < 8; i++) { const a = i * 0.785; for (let k = 0; k < 3; k++) b.ball(k % 2 ? '#e58aa0' : '#d9688a', Math.cos(a) * (0.12 + k * 0.07), 0.08 - k * 0.02 + (k === 2 ? 0.03 : 0), Math.sin(a) * (0.12 + k * 0.07), 0.06 - k * 0.012); } for (const k of [-1, 1]) b.ball('#1d1719', k * 0.06, 0.26, 0.145, 0.022); },
      chop(b) { tako(b, '#f0a3b5', '#fff0ee'); },
    },
    nori: { raw(b) { for (let i = 0; i < 3; i++) b.box(['#16382a', '#1f4a36', '#285a42'][i], (i - 1) * 0.02, 0.025 + i * 0.03, (1 - i) * 0.02, 0.42, 0.022, 0.32, 0.008, [0, (i - 1) * 0.22, 0]); } },
    papaya: {
      raw(b) { b.ball('#6fa83a', 0, 0.16, 0, 0.29, 0.15, 0.16); b.ball('#a7c94a', 0.12, 0.18, 0.03, 0.15, 0.115, 0.125); b.cyl('#6b4a26', -0.3, 0.17, 0, 0.02, 0.03, 0.06, [0, 0, 1.57]); },
      chop(b) { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.036 * Math.sqrt(i); b.box(['#c3dc6a', '#9cc648', '#f0b95e'][i % 3], Math.cos(a) * r, 0.05 + (26 - i) * 0.005, Math.sin(a) * r, 0.24, 0.018, 0.022, 0.006, [Math.sin(i) * 0.25, a * 1.7, Math.cos(i * 1.3) * 0.3]); } },
    },
  };
  function crust(b) { b.cyl('#efbd72', 0, 0.03, 0, 0.27, 0.25, 0.05, [0, 0, 0], 28); b.add(new T.TorusGeometry(0.25, 0.038, 8, 28), '#d08a3c', { p: [0, 0.055, 0], r: [Math.PI / 2, 0, 0] }); }
  function tako(b, c, light) { for (const [x, z, s] of [[-0.11, 0.05, 1], [0.1, 0.08, 0.9], [0.01, -0.1, 1.05]]) { b.cyl(c, x, 0.055 * s, z, 0.09 * s, 0.1 * s, 0.1 * s, [0, 0, 0], 16); b.cyl(light, x, 0.108 * s, z, 0.07 * s, 0.07 * s, 0.012, [0, 0, 0], 16); for (let k = 0; k < 3; k++) b.ball(c, x + Math.cos(k * 2.1) * 0.035, 0.116 * s, z + Math.sin(k * 2.1) * 0.035, 0.016, 0.01, 0.016); } }
  function shrimp(b, c, light, x, y, z, s = 1) {
    for (let i = 0; i < 7; i++) { const a = -0.5 + i * 0.52, r = 0.15 * s; b.ball(i % 2 ? light : c, x + Math.cos(a) * r, y + 0.08 * s, z + Math.sin(a) * r, (0.085 - i * 0.007) * s, (0.08 - i * 0.006) * s, (0.062) * s, [0, -a, 0]); }
    const a = 3.3; for (const k of [-1, 1]) b.ball('#f2603a', x + Math.cos(a) * 0.19 * s + k * 0.03 * s, y + 0.06 * s, z + Math.sin(a) * 0.19 * s - 0.04 * s, 0.03 * s, 0.015 * s, 0.075 * s, [0, k * 0.5, 0]);
    b.ball('#1d1719', x + 0.17 * s, y + 0.14 * s, z - 0.09 * s, 0.018 * s);
  }
  const V2 = q => q.map(v => new T.Vector2(...v));
  function plateB(b) { // จานกระเบื้อง: ก้นมีขา ขอบบานโค้ง คาดเส้นน้ำเงินบาง ๆ
    b.as('china').add(new T.LatheGeometry(V2([[0.17, 0], [0.19, 0.012], [0.25, 0.022], [0.318, 0.05], [0.334, 0.064], [0.333, 0.071], [0.322, 0.071], [0.27, 0.054], [0.232, 0.046], [0.222, 0.04], [0.205, 0.035], [0, 0.035]]), low ? 10 : 56), (x, y, z) => { const q = Math.hypot(x, z); return y > 0.03 && q < 0.224 ? '#f1f2f1' : q < 0.24 ? '#dfe3e6' : '#fcfcfa'; }, {});
    for (const [q, t] of [[0.322, 0.0035], [0.301, 0.0022]]) b.add(new T.TorusGeometry(q, t, 5, low ? 10 : 56), '#6d8fc4', { p: [0, q > 0.31 ? 0.0715 : 0.0655, 0], r: [Math.PI / 2, 0, 0] });
  }
  const burn = b => { for (let i = 0; i < b.c.length; i += 3) { const v = (b.c[i] + b.c[i + 1] + b.c[i + 2]) / 3; b.c[i] = 0.018 + v * 0.03; b.c[i + 1] = b.c[i + 2] = 0.014 + v * 0.02; } return b; };
  FOOD.egg = { raw(b) { for (const [x, z, a] of [[-0.09, 0.02, 0.3], [0.1, 0.05, -0.4]]) { b.ball('#f3d3ae', x, 0.14, z, 0.11, 0.145, 0.11, [0, 0, a]); b.ball('#fbe6cc', x - 0.02, 0.19, z + 0.04, 0.06, 0.065, 0.055); } } , chop(b) { friedEgg(b, 0, 0.045, 0, 1.55); b.as('baked'); for (let i = 0; i < 10; i++) b.ball('#c98a3a', Math.cos(i * 0.628) * 0.215, 0.035, Math.sin(i * 0.628) * 0.2, 0.03, 0.01, 0.022, [0, -i * 0.628, 0]); } };
  FOOD.noodle = {
    raw(b) { b.as('grain'); for (let i = 0; i < 3; i++) b.box(['#eccf86', '#f3dc9c', '#f8e7b6'][i], (i - 1) * 0.015, 0.03 + i * 0.045, (1 - i) * 0.012, 0.42, 0.04, 0.32, 0.016, [0, (i - 1) * 0.12, 0]); for (let i = 0; i < 9; i++) b.ball('#fffaf0', Math.cos(i * 2.4) * 0.045 * Math.sqrt(i), 0.142, Math.sin(i * 2.4) * 0.045 * Math.sqrt(i), 0.02, 0.004, 0.016); }, // แผ่นแป้งซ้อน
    chop(b) { b.as('wet'); for (const [x, z] of [[-0.1, -0.06], [0.1, -0.06], [0, 0.1]]) { const c = new Builder().as('wet'); noodles(c, ['#f3dfa8', '#fbeecb', '#e8cc8c'], 0, 0.62); b.merge(c, x, 0, z); } },
  };
  FOOD.fish = { raw(b) { fish(b, '#7fa6bd', '#cfe0e8'); } };
  FOOD.milk = { raw(b) { b.box('#ffffff', 0, 0.17, 0, 0.24, 0.34, 0.24, 0.02); b.box('#4a90e0', 0, 0.13, 0, 0.246, 0.13, 0.246, 0.02); for (const k of [-1, 1]) b.box('#eaf2fb', 0, 0.38, k * 0.055, 0.24, 0.15, 0.02, 0.006, [k * -0.72, 0, 0]); b.box('#ffffff', 0, 0.455, 0, 0.24, 0.06, 0.03, 0.006); } };
  FOOD.berry = { raw(b) { for (const [x, z] of [[-0.11, -0.05], [0.11, -0.05], [0, 0.12]]) straw(b, x, 0, z); } };
  function straw(b, x, y, z, s = 1) { b.ball('#e62f45', x, y + 0.11 * s, z, 0.095 * s, 0.11 * s, 0.095 * s); b.ball('#e62f45', x, y + 0.06 * s, z, 0.06 * s); for (let i = 0; i < 6; i++) b.ball('#ffe08a', x + Math.cos(i * 1.05) * 0.082 * s, y + (0.1 + (i % 2) * 0.05) * s, z + Math.sin(i * 1.05) * 0.082 * s, 0.011 * s); for (let i = 0; i < 5; i++) b.ball('#4f9c2a', x + Math.cos(i * 1.257) * 0.045 * s, y + 0.21 * s, z + Math.sin(i * 1.257) * 0.045 * s, 0.045 * s, 0.012 * s, 0.022 * s, [0, -i * 1.257, -0.2]); }
  function fish(b, c, belly) { b.ball(c, 0, 0.09, 0, 0.25, 0.075, 0.115); b.ball(belly, 0.02, 0.1, 0.045, 0.19, 0.055, 0.075); for (const k of [-1, 1]) b.ball(c, -0.29, 0.09, k * 0.06, 0.085, 0.02, 0.045, [0, k * 0.7, 0]); b.ball(c, 0, 0.14, -0.08, 0.09, 0.02, 0.05); b.ball('#ffffff', 0.17, 0.145, 0.05, 0.028); b.ball('#1d1719', 0.175, 0.163, 0.055, 0.016); for (const k of [-1, 0, 1]) b.box('#8a5a3a', k * 0.07 - 0.03, 0.155 - Math.abs(k) * 0.006, 0.03, 0.012, 0.012, 0.09, 0.004, [0, 0.4, 0]); }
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
  const FOODMAT = { egg: 'wet', noodle: 'pasta', fish: 'wet', milk: 'paint', berry: 'wet', lettuce: 'leaf', tomato: 'wet', meat: 'juicy', shrimp: 'wet', rice: 'grain', coconut: 'grain', mango: 'wet', dough: 'grain', cheese: 'wet', octopus: 'wet', nori: 'leaf', papaya: 'leaf' };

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
    egg: b => { b.ball('#fffdf6', 0, 0, 0, 0.09, 0.03, 0.08); b.ball('#ffb21f', 0, 0.022, 0, 0.045, 0.03, 0.045); }, noodle: b => { for (let i = 0; i < 3; i++) b.add(new T.TorusGeometry(0.075 - i * 0.018, 0.014, 5, 14), ['#f6dd94', '#ffedb8', '#eccb74'][i], { p: [0, i * 0.014, 0], r: [Math.PI / 2 + i * 0.2, 0, 0] }); },
    fish: b => { b.box('#a9c3d0', 0, 0, 0, 0.17, 0.05, 0.1, 0.022); b.box('#fdf3ea', 0, 0.012, 0.01, 0.15, 0.05, 0.075, 0.018); }, milk: b => { b.ball('#ffffff', 0, 0, 0, 0.075, 0.05, 0.07); b.ball('#ffffff', 0.05, 0.01, 0.03, 0.04); }, berry: b => straw(b, 0, -0.07, 0, 0.75),
  });
  function foodB(key) { food = true; brown = key.startsWith('plate:') && TOAST[key.slice(6)] || null; try { const b = foodRaw(key); return key.startsWith('bit:') ? b : crevice(b); } finally { food = false; brown = null; } }
  function foodRaw(key) {
    const b = new Builder(), [kind, a, state] = key.split(':');
    if (kind === 'ing') { b.as(state === 'burnt' ? 'char' : FOODMAT[a]); FOOD[a][state === 'burnt' ? (FOOD[a].chop ? 'chop' : 'raw') : state](b); return state === 'burnt' ? burn(b) : b; }
    if (kind === 'bit') { BIT[a](b.as(FOODMAT[a])); return b; }
    if (kind === 'ware') { WARE[a](b); return b; }
    if (a) DISH[a](b); else plateB(b); return b;
  }
  const cache = {};
  CP.itemKey = it => it.kind === 'plate' ? (it.dish ? 'plate:' + it.dish : 'ware:' + (it.ware || 'plate')) : `ing:${it.ing}:${it.burnt ? 'burnt' : it.chopped ? 'chop' : 'raw'}`;
  CP.foodGeo = key => cache[key] = cache[key] || (key.startsWith('wear:') ? CP.wearB(key) : key.startsWith('part:') ? CP.partB(key) : foodB(key)).geo();
  CP.makeFood = key => { const m = mesh(CP.foodGeo(key)); m.material = skin(key); return m; };
  CP.makeSolid = makeSolid;
  CP.makePin = () => { const b = new Builder().as('wood', 1), q = [[0, -0.37], [0.022, -0.366], [0.034, -0.34], [0.034, -0.31], [0.024, -0.28], [0.022, -0.245], [0.03, -0.232], [0.062, -0.222], [0.07, -0.2]]; b.add(new T.LatheGeometry(V2([...q, ...q.map(([x, y]) => [x, -y]).reverse()]), 36), (x, y) => Math.abs(y) > 0.226 ? '#b9783c' : '#dba566', {}); b.turn(Math.PI / 2, 0, 0); return mesh(b); }; // ไม้นวดแป้ง กลึงแท่งเดียว
  CP.makeStation = (type, method) => { const b = new Builder(); stationB(b, { type, method, x: 0, z: 0, side: 0 }, THEME.island); return mesh(b); };

  /* ---------- สถานี ---------- */
  const THEME = CP.THEME = {
    island: { a: '#f3c98b', b: '#ebba75', side: '#a8743c', base: '#2fa7a0', top: '#fff3dc', sea: ['#0fa3b8', '#3fd0cf'], sky: '#8fe0ee', sun: '#fff1d6', amb: ['#dff6ff', '#e7c08a'] },
    market: { a: '#b9774a', b: '#a96a40', side: '#6d4025', base: '#d9553f', top: '#ffe9c4', sea: ['#2f7d5f', '#5fae7f'], sky: '#ffc98f', sun: '#ffdcab', amb: ['#ffe9d2', '#9d6a4c'] },
    yacht: { a: '#bd8049', b: '#aa6e3b', side: '#7a4d28', base: '#a4672f', top: '#f3dcb4', sea: ['#0a86a8', '#37d3d2'], sky: '#a5e6ef', sun: '#fff4e0', amb: ['#cfeaff', '#c79a6c'] },
    ice: { a: '#e3f4ff', b: '#cde9fb', side: '#8cc3e6', base: '#4a73b8', top: '#ffffff', sea: ['#1f5f9e', '#4b9bd0'], sky: '#b9e2f7', sun: '#ffffff', amb: ['#eaf6ff', '#a5c6e4'] },
    sunset: { a: '#e9b184', b: '#dc9f70', side: '#8f5638', base: '#b8434f', top: '#ffeede', sea: ['#a8506e', '#f59a78'], sky: '#ffb79a', sun: '#ffcf9e', amb: ['#ffe0d2', '#b5706a'] },
    street: { a: '#8a5f58', b: '#7b534f', side: '#4b3036', base: '#6a45b0', top: '#ffe6c8', sea: ['#1d3560', '#3a6d94'], sky: '#4a4f92', sun: '#ffdcb4', amb: ['#cfd2ff', '#8b5c74'] },
    snow: { a: '#f1ecff', b: '#dcd6f7', side: '#9c93d0', base: '#c03a48', top: '#fffaf2', sea: ['#30508f', '#58a9b8'], sky: '#a7b4e6', sun: '#fff0f4', amb: ['#efeaff', '#a9a4d4'] },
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
      n.forEach(([i, k], j) => { far = true; const f = foodB(`ing:${s.ing}:raw`); far = false; b.merge(f, x + i, 0.55 + (j === n.length - 1 ? 0.13 : 0), z + k, 0.95); });
    }
    if (s.type === 'deliver') { // แผงเสิร์ฟ: กันสาดชายหยัก กระดิ่งทองเหลือง ที่เสียบบิล
      const c = CP.TEAMS[s.side], d = s.side ? 1 : -1; cabB(b, c.color, x, z, 'drawer'); b.as('paint').box(c.color, x, 0.67, z, 1.02, 0.12, 1.02, 0.035); b.as('china').box('#fbfaf6', x, 0.728, z, 0.78, 0.03, 0.78, 0.012);
      b.as('enamel'); for (const k of [-1, 1]) b.cyl('#f3efe6', x + d * 0.42, 1.24, z + k * 0.46, 0.026, 0.026, 1.12, [0, 0, 0], 16);
      b.as('cloth'); for (let i = 0; i < 6; i++) { const q = z - 0.5 + i * 0.2, w = i % 2 ? '#fbf8f2' : c.color; b.box(w, x + d * 0.22, 1.82, q, 0.74, 0.03, 0.2, 0.01, [0, 0, d * 0.35]); if (low) continue; b.box(w, x - d * 0.13, 1.655, q, 0.02, 0.09, 0.2, 0.006); b.add(new T.CylinderGeometry(0.1, 0.1, 0.02, 20, 1, false, 0, Math.PI), w, { p: [x - d * 0.13, 1.615, q], r: [Math.PI / 2, Math.PI / 2, 0], s: [1, 1, 0.75] }); }
      if (low) return; b.as('iron').cyl('#5a4326', x + d * 0.3, 0.75, z + 0.34, 0.1, 0.11, 0.025, [0, 0, 0], 28); b.as('steel').add(new T.LatheGeometry(V2([[0.098, 0], [0.094, 0.02], [0.07, 0.062], [0.03, 0.082], [0, 0.085]]), 32), '#e8b54a', { p: [x + d * 0.3, 0.765, z + 0.34] }); b.cyl('#c98f2c', x + d * 0.3, 0.86, z + 0.34, 0.012, 0.012, 0.03, [0, 0, 0], 10); b.ball('#e8b54a', x + d * 0.3, 0.88, z + 0.34, 0.022);
      b.as('iron').box('#3a3d42', x + d * 0.31, 0.83, z - 0.33, 0.03, 0.18, 0.15, 0.01); b.as('cloth').box('#fffdf6', x + d * 0.29, 0.845, z - 0.33, 0.008, 0.2, 0.125, 0.002, [0, 0, d * 0.12]); b.as('paint'); for (let i = 0; i < 4; i++) b.box('#8a8680', x + d * 0.284, 0.79 + i * 0.03, z - 0.33, 0.004, 0.006, i % 2 ? 0.06 : 0.085, 0.001, [0, 0, d * 0.12]);
    }
  }

  /* ---------- ฉาก ---------- */
  CP.makeMap = function (map) {
    const th = THEME[map.id], g = new T.Group(), w = new CP.World({ map, players: [] });
    const floor = b => map.grid.forEach((row, z) => [...row].forEach((c, x) => {
      if (c === '~') return;
      if (map.look === 'ice') b.as('ice').box((x + z) % 2 ? th.a : th.b, x, -0.3, z, 1.02, 0.6, 1.02, 0.03);
      else if (map.id === 'yacht') { b.as('wood'); for (let i = 0; i < 3; i++) b.box([th.a, th.b, '#c98f56', '#b37640'][(x * 3 + i * 3 + ((z + x) >> 2)) % 4], x - 0.333 + i * 0.333, -0.07, z, 0.325, 0.14, 1.0, 0.008); }
      else if (map.look === 'market') { b.as('wood'); for (let i = 0; i < 3; i++) b.box((i + x + z) % 2 ? th.a : th.b, x, -0.09, z - 0.333 + i * 0.333, 1.0, 0.18, 0.32, 0.03); if ((x + z) % 2 === 0) b.cyl(th.side, x, -0.8, z, 0.09, 0.09, 1.4, [0, 0, 0], 8); }
      else { b.as('deck', (x + z) % 2).box((x + z) % 2 ? th.a : th.b, x, -0.15, z, 1.01, 0.3, 1.01, 0.03); b.as('wood').box(th.side, x, -0.6, z, 1.12, 0.7, 1.12, 0.12); }
    }));
    const props = b => { w.st.forEach(s => {
      const n = b.p.length; stationB(b, s, th);
      for (let i = n; i < b.p.length; i += 3) { const k = 0.52 + 0.48 * Math.min(1, Math.max(0, b.p[i + 1]) / 0.5); for (let j = 0; j < 3; j++) b.c[i + j] *= k; } // เงาซอกโคนเคาน์เตอร์
    });
    b.as('plain'); decor(b, map.look); if (map.id === 'yacht') CP.boatHull(b); };
    const b = new Builder(); floor(b); props(b); const full = mesh(map.id === 'yacht' ? CP.boatShell(b.cull()) : b.cull(), false); if (b.glass && !full.children.length) full.add(pane(b.glass.geo())); g.add(full);
    // ตัวแทนแบบหยาบ: วาดเงาและภาพสะท้อนแทนฉากจริง
    low = true; const lp = new Builder(), lf = new Builder(); props(lp); floor(lf); low = false;
    const cast = new T.Mesh(lp.geo(), ghost), base = new T.Mesh(lf.geo(), ghost); cast.castShadow = true; base.visible = false; g.add(cast, base);
    g.userData.swap = on => { full.visible = !on; base.visible = on; cast.material = base.material = on ? solid : ghost; };
    const sea = water(map, th); sea.userData.free = sea.material.uniforms.m.value; if (map.id === 'yacht') { sea.add(CP.boatSea()); g.add(CP.boatName()); } g.add(sea); g.add(CP.floorAO(map, w.st));
    // เวทีหน้าเกาะสำหรับหน้าเลือกตัวละคร
    const s = new Builder().as(map.look === 'ice' ? 'ice' : 'wood'); for (let i = -6; i <= 6; i++) s.box(i % 2 ? th.a : th.b, 8 + i * 0.95, -0.12, 17, 0.93, 0.24, 3.2, 0.05); s.box(th.side, 8, -0.5, 17, 12.6, 0.6, 2.8, 0.15);
    g.userData.stage = mesh(s); g.add(g.userData.stage);
    return g;
  };
  function palm(b, x, z, h, lean) {
    b.as('sand').ball('#f3d9a0', x, -1.05, z, 1.7, 0.5, 1.4);
    b.as('wood', 2).add(tube([[x, -0.8, z], [x + lean * 0.3, h * 0.5, z], [x + lean, h, z]], 0.14), (a, y) => wave(y, 9, 0.3) ? '#7a5230' : '#9a6b40');
    b.as('leaf'); for (let i = 0; i < 8; i++) { const a = i * 0.785; b.ball(i % 2 ? '#3fa845' : '#2f8f3c', x + lean + Math.cos(a) * 0.75, h + 0.02, z + Math.sin(a) * 0.75, 0.85, 0.07, 0.24, [0, -a, -0.38]); }
    for (let i = 0; i < 3; i++) b.ball('#7a4a26', x + lean + Math.cos(i * 2.1) * 0.2, h - 0.15, z + Math.sin(i * 2.1) * 0.2, 0.15);
  }
  function boat(b, x, z, r, c, load) {
    const t = new Builder().as('wood'); t.add(BALL, (a, y) => y > -0.12 ? '#e9b872' : c, { s: [1.5, 0.42, 0.5] }); t.ball('#5b3318', 0, 0.24, 0, 1.2, 0.2, 0.38);
    t.as('baked'); for (let i = 0; i < 7; i++) t.ball(load[i % load.length], -0.75 + i * 0.25, 0.4 + (i % 2) * 0.06, (i % 3 - 1) * 0.14, 0.15);
    t.cyl('#8a5a30', 0.95, 0.9, 0, 0.03, 0.03, 1.5); t.add(new T.ConeGeometry(0.62, 0.34, 20), '#ecc97f', { p: [0.95, 1.65, 0] });
    const m = new T.Matrix4().makeRotationY(r), v = new T.Vector3(); for (const arr of [t.p, t.n]) for (let i = 0; i < arr.length; i += 3) { v.set(arr[i], arr[i + 1], arr[i + 2]).applyMatrix4(m); arr[i] = v.x; arr[i + 1] = v.y; arr[i + 2] = v.z; }
    b.merge(t, x, -0.85, z, 1.15);
  }
  function decor(b, id) {
    if (id === 'island') {
      palm(b, -2.4, -2, 3.6, -0.9); palm(b, 19, -2.4, 4.2, 0.9); palm(b, 4.5, -4.5, 3.4, 0.7); palm(b, 13.5, -5, 3.9, -0.6); palm(b, -4, 6, 3.2, -0.7); palm(b, 20.6, 7, 3.4, 0.8);
      for (const [x, z, s] of [[-14, -22, 6], [3, -27, 8], [26, -23, 7]]) { b.ball('#5fb878', x, -1, z, s, s * 0.7, s * 0.6); b.ball('#8bd08a', x + s * 0.6, -1, z + 1, s * 0.7, s * 0.4, s * 0.5); }
      b.as('sand'); for (let i = 0; i < 6; i++) b.ball('#9c8b7a', [-1.6, 18.3, -2, 7.5, 18.5, 1][i], -0.8, [10.6, 10.8, 2, -1.7, 3.5, -1.5][i], 0.5, 0.35, 0.42);
    }
    if (id === 'market') {
      b.as('wood'); boat(b, 8, 12, 0.1, '#c4452f', ['#f2952a', '#ffd23c']); boat(b, 8, -2.6, 0.1, '#2c7f86', ['#e8442f', '#8fce4a']); boat(b, -3, 3, 1.4, '#e0a02c', ['#8fce4a', '#ff7fa0']); boat(b, 20, 6, 1.7, '#3b5fb8', ['#ffd23c', '#e8442f']);
      for (const [x, z, c] of [[-3, -5, '#e8604a'], [2.4, -5.6, '#3fa396'], [13.6, -5.6, '#efb23a'], [19, -5, '#7a62c9'], [-9, -7, '#efb23a'], [25, -7, '#e8604a']]) {
        b.box('#8a5634', x, 0.6, z, 3.8, 2.6, 2.4, 0.08); b.box('#4d2c18', x, 0.6, z + 1.2, 1, 1.6, 0.06, 0.03); for (const k of [-1, 1]) b.box('#ffdf9a', x + k * 1.25, 0.9, z + 1.21, 0.7, 0.7, 0.05, 0.03);
        for (const k of [-1, 1]) b.box(c, x, 2.5, z + k * 0.85, 4.5, 0.16, 2.2, 0.05, [k * 0.72, 0, 0]); b.cyl('#5b3318', x - 1.6, -1, z + 1, 0.1, 0.1, 2); b.cyl('#5b3318', x + 1.6, -1, z + 1, 0.1, 0.1, 2);
      }
      for (let i = 0; i < 13; i++) { const x = -0.6 + i * 1.43, y = 3 - Math.sin(i / 12 * Math.PI) * 0.6; b.ball(['#ff4d3a', '#ffb52e', '#ff7fa0'][i % 3], x, y, -1.3, 0.2, 0.25, 0.2); b.cyl('#ffd86b', x, y - 0.27, -1.3, 0.06, 0.06, 0.06); b.cyl('#ffd86b', x, y + 0.25, -1.3, 0.06, 0.06, 0.05); }
      for (const x of [-1, 17]) b.cyl('#5b3318', x, 1, -1.3, 0.09, 0.11, 4.2);
      for (let i = 0; i < 12; i++) { const a = i * 2.4; b.cyl('#4faa52', 8 + Math.cos(a) * (10 + i * 0.3), -0.97, 5 + Math.sin(a) * (7 + i * 0.2), 0.5, 0.5, 0.04, [0, 0, 0], 18); if (i % 2) b.ball('#ff8fb4', 8 + Math.cos(a) * (10 + i * 0.3), -0.85, 5 + Math.sin(a) * (7 + i * 0.2), 0.2, 0.15, 0.2); }
    }
    if (id === 'ice') {
      b.as('sand');
      for (const [x, z, s] of [[-5, -5, 2.4], [4, -8, 3], [13, -7, 2.6], [21, -4, 2.8], [-5, 8, 1.6], [21.5, 9, 1.5], [-13, -14, 5], [28, -15, 6]]) { b.add(new T.IcosahedronGeometry(1, 1), (a, y) => y > s * 0.35 - 1 ? '#ffffff' : '#a8d8f2', { p: [x, -0.8, z], s: [s, s * 1.15, s * 0.9], r: [0, x, 0.1] }); }
      for (const [x, z] of [[-1, -1.6], [17, -1.6], [-1.6, 9.6], [17.6, 9.6]]) { b.ball('#f5fbff', x, -0.7, z, 1.5, 0.55, 1.3); for (let i = 0; i < 3; i++) { b.add(new T.ConeGeometry(0.85 - i * 0.2, 1, 14), '#2f7a63', { p: [x, 0.5 + i * 0.6, z] }); b.add(new T.ConeGeometry(0.62 - i * 0.18, 0.5, 14), '#ffffff', { p: [x, 0.82 + i * 0.6, z] }); } }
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
      uniforms: { t: { value: 0 }, m: { value: tex }, a: { value: new T.Color(th.sea[0]) }, b: { value: new T.Color(th.sea[1]) }, s: { value: new T.Color(th.sky) }, sun: { value: new T.Color(th.sun) }, rt: { value: null }, tm: { value: new T.Matrix4() }, on: { value: 0 } },
      vertexShader: 'varying vec3 w;varying vec4 q;uniform mat4 tm;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;q=tm*p;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 w;varying vec4 q;uniform float t,on;uniform sampler2D m,rt;uniform vec3 a,b,s,sun;
        float n(vec2 p){return sin(p.x*1.3+t*.7+sin(p.y*1.1+t*.4))*sin(p.y*1.7-t*.5+sin(p.x*.8));}
        void main(){vec2 u=(w.xz-vec2(8.,${cz.toFixed(1)}))/vec2(${X.toFixed(1)},${Z.toFixed(1)})+.5;
        float d=(u.x<0.||u.y<0.||u.x>1.||u.y>1.)?3.:texture2D(m,u).r*3.;
        float k=n(w.xz)*.5+.5; vec3 c=mix(b,a,smoothstep(0.,2.4,d+k*.5));
        vec2 cp=w.xz*1.5; float ca=0.; for(int i=0;i<2;i++){ float g=float(i)*2.1; cp+=vec2(sin(cp.y*1.3+t*.8+g),cos(cp.x*1.2-t*.7+g))*.7; ca+=abs(sin(cp.x+g)*sin(cp.y-g)); } // caustics ในน้ำตื้น
        c+=sun*pow(max(0.,1.-ca*.85),5.)*.38*smoothstep(2.2,.2,d);
        vec2 rn=vec2(n(w.xz*1.9+7.),n(w.zx*1.6-4.)); // ภาพสะท้อน เข้มขึ้นเมื่อมองเฉียง (fresnel)
        vec3 ve=normalize(cameraPosition-w); float fr=.10+.62*pow(1.-max(0.,ve.y),2.2);
        if(on>.5){ vec3 rf=min(texture2D(rt,q.xy/q.w+rn*vec2(.004,.010)).rgb,vec3(1.)); c=mix(c,rf,fr*(.8+.2*k)); }
        float wob=n(w.xz*2.3)*.12; float f=(1.-smoothstep(.13,.2,d+wob))*step(.03,d)+.55*(1.-smoothstep(0.,.07,abs(d+wob-.55-.2*sin(t*1.2)))); c*=mix(.62,1.,smoothstep(0.,.06,d));
        float g=smoothstep(.965,.985,n(w.xz*.9+3.)); c=mix(c,vec3(1.),clamp(f*.8+g*.45,0.,1.));
        c=mix(c,s,smoothstep(14.,48.,length(w.xz-vec2(8.,8.))));gl_FragColor=vec4(c,1.);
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
