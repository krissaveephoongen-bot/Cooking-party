// โมเดล 3D ทั้งหมดปั้นจากรูปทรงพื้นฐาน แล้วรวมเป็น mesh เดียวต่อชิ้นเพื่อให้วาดเร็ว
globalThis.CP = globalThis.CP || {};
{
  const T = THREE, col = new T.Color();

  // วัสดุ: [roughness, metalness, ลาย] ลาย 0=เรียบ 1=ไม้ 4=พื้นไม้กระดาน 6=หิน 7=น้ำแข็ง 8=ทราย/หิมะ (ไม้ +0/+1/+2 = เสี้ยนตามแกน x/z/y)
  const MAT = {
    plain: [0.62, 0, 0], paint: [0.42, 0, 0], cloth: [0.95, 0, 0], leaf: [0.55, 0, 0], gloss: [0.08, 0, 0], china: [0.16, 0, 0],
    iron: [0.42, 0.75, 0], steel: [0.28, 0.9, 0], enamel: [0.32, 0.25, 0], glow: [0.5, 0, 0],
    wood: [0.66, 0, 1], deck: [0.7, 0, 4], stone: [0.3, 0, 6], ice: [0.16, 0, 7], sand: [0.95, 0, 8],
    wet: [0.2, 0, 0], juicy: [0.32, 0, 0], baked: [0.45, 0, 0], grain: [0.7, 0, 0], char: [0.95, 0, 0],
  };
  class Builder {
    constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.mat = MAT.plain; this.dir = 0; this.k = 0; }
    as(name, dir = 0) { this.mat = MAT[name]; this.dir = dir; return this; } // ใช้กับทุกชิ้นที่ปั้นต่อจากนี้
    // color เป็น '#hex' หรือฟังก์ชัน (x,y,z) => '#hex' สำหรับลาย
    add(geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = 1 } = {}) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      const sc = typeof s === 'number' ? [s, s, s] : s;
      g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(...sc)));
      const P = g.attributes.position, N = g.attributes.normal, [ro, me, ki] = this.mat, seed = (this.k++ * 0.618) % 1;
      for (let i = 0; i < P.count; i++) {
        this.m.push(ro, me, ki && ki < 6 ? ki + this.dir : ki, seed); this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i));
        col.set(typeof color === 'function' ? color(P.getX(i), P.getY(i), P.getZ(i)) : color);
        this.c.push(col.r, col.g, col.b);
      }
      return this;
    }
    ball(color, x, y, z, rx, ry = rx, rz = rx, r) { return this.add(Math.max(rx, ry, rz) < 0.1 ? TINY : BALL, color, { p: [x, y, z], s: [rx, ry, rz], r }); }
    box(color, x, y, z, w, h, d, rad = 0.05, r) {
      const keep = this.dir; if (this.mat === MAT.wood) this.dir = w >= d && w >= h ? 0 : d >= h ? 1 : 2; // เสี้ยนไม้วิ่งตามด้านยาว
      this.add(rbox(w, h, d, rad), color, { p: [x, y, z], r }); this.dir = keep; return this;
    }
    cyl(color, x, y, z, r1, r2, h, r, seg = 18) { return this.add(new T.CylinderGeometry(r1, r2, h, seg), color, { p: [x, y, z], r }); }
    merge(b, x = 0, y = 0, z = 0, s = 1) {
      for (let i = 0; i < b.p.length; i += 3) this.p.push(b.p[i] * s + x, b.p[i + 1] * s + y, b.p[i + 2] * s + z);
      for (const v of b.n) this.n.push(v); for (const v of b.c) this.c.push(v); for (const v of b.m) this.m.push(v); return this;
    }
    geo() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
      g.setAttribute('aMat', new T.Float32BufferAttribute(this.m, 4));
      return g;
    }
  }
  const BALL = new T.SphereGeometry(1, 16, 12), TINY = new T.SphereGeometry(1, 8, 6), BALLHI = new T.SphereGeometry(1, 36, 26);
  function rbox(w, h, d, r) {
    const n = 5, g = new T.BoxGeometry(1, 1, 1, n, n, n).toNonIndexed(), P = g.attributes.position, N = g.attributes.normal;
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
  const detail = CP.detail = { value: 1 };
  // cook = [สุกแค่ไหน, ใกล้ไหม้แค่ไหน] ของที่อยู่บนเตามีวัสดุของตัวเอง นอกนั้นใช้ solid ร่วมกัน
  // เงาตามซอก (AO) ใช้เฉพาะตัวฉาก: ภาพความทึบรอบจุด คำนวณครั้งเดียวตอนสร้างสนาม
  const AOBOX = [-2, -2, 20, 14], NOAO = { map: { value: null }, k: { value: 0 } };
  function makeSolid(cook = { value: new T.Vector2() }, tint = { value: new T.Color() }, ao = NOAO) {
  const solid = new T.MeshStandardMaterial({ vertexColors: true });
  // พื้นผิวคำนวณสดใน shader: สี ความเงา และรอยนูนมาจากลายเดียวกัน (ไม่ใช้ไฟล์ภาพ จึงเปิดจาก file:// ได้)
  solid.onBeforeCompile = s => {
    s.uniforms.uDetail = detail; s.uniforms.uCook = cook; s.uniforms.uTint = tint; s.uniforms.uAo = ao.map; s.uniforms.uAoK = ao.k;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMat; varying vec4 vMat; varying vec3 vP; varying vec3 vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat=aMat; vP=position; vN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vMat; varying vec3 vP; uniform float uDetail; uniform vec2 uCook; uniform vec3 uTint; uniform sampler2D uAo; uniform float uAoK; varying vec3 vN;
      float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      // x = ความสว่าง, y = ความสูง (หน่วยโลก), z = บวกเพิ่ม roughness
      vec3 surface(){
        int k=int(vMat.z+.5); if(k==0||uDetail<.5) return vec3(1.,0.,0.);
        if(k<6){
          int d=k>3?k-4:k-1; vec3 q=d==0?vP.xyz:d==1?vP.zyx:vP.yxz; // q.x = ตามเสี้ยน
          float ac=q.z+q.y*.83, sd=vMat.w*37., gap=0.;
          if(k>3){float b=q.z*3.+.5,i=floor(b),e=abs(fract(b)-.5); sd=h2(vec2(i,floor(q.x+.5)))*37.; gap=smoothstep(.44,.49,e);}
          float g=vn(vec2(q.x*1.3+sd,ac*11.+sd)), f=vn(vec2(q.x*4.+sd,ac*46.)), fade=1.-smoothstep(.25,.9,fwidth(ac)*46.);
          f=mix(.5,f,fade); float l=.80+.26*g+.14*f+.1*(fract(sd)-.5);
          return vec3(l*(k>3?.86:1.)*(1.-.42*gap),(g*.004+f*.003)-gap*.012,(.5-g)*.22+gap*.2);
        }
        vec2 u=vP.xz+vP.y*vec2(.7,.4);
        if(k==6){float a=vn(u*4.),b=smoothstep(.7,.86,vn(u*34.)); return vec3(.95+.08*a-.1*b,0.,(a-.5)*.16+b*.1);}
        if(k==7){float a=vn(u*1.7),b=vn(u*5.+9.),c=1.-smoothstep(0.,.035,abs(vn(u*1.3+4.)-.5)); return vec3(.93+.1*a+.12*c,b*.006-c*.006,smoothstep(.5,.85,a*.6+b*.4)*.5+c*.25);}
        float a=vn(u*3.),b=vn(u*22.); return vec3(.93+.07*a+.06*b,a*.03+b*.005,0.);
      }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 sf=surface(); float ch=0.; diffuseColor.rgb*=sf.x;\n        if(uCook.x+uCook.y>0.){ // สุกจากด้านล่างขึ้นบน แล้วเกรียมเป็นปื้นลามจนทั่ว\n          float n=vn(vP.xz*11.+vP.y*5.)*.65+vn(vP.xz*34.+vP.y*9.)*.35;\n          diffuseColor.rgb=mix(diffuseColor.rgb,uTint*(.8+.4*n),smoothstep(0.,.55,uCook.x*1.5-vP.y*2.2-n*.35)*.85);\n          ch=smoothstep(0.,.22,uCook.y*1.1-n*.95+.24*smoothstep(0.,.25,uCook.y))*step(.001,uCook.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.014,.011),ch*.93); }\n        if(uAoK>0.){\n          vec2 au=(vP.xz-vec2(-2.,-2.))/vec2(20.,14.); float up=vN.y*vN.y;\n          if(all(greaterThan(au,vec2(0.)))&&all(lessThan(au,vec2(1.)))){\n            float o=texture2D(uAo,au).r, low=1.-smoothstep(.02,.3,abs(vP.y));\n            float side=(1.-up)*step(0.,vP.y)*(.85*exp(-max(vP.y,0.)*4.)+.5*smoothstep(.46,.6,vP.y)*(1.-smoothstep(.6,.64,vP.y))); // โคนตู้และใต้ขอบเคาน์เตอร์\n            float fl=up*low*smoothstep(.0,.5,o)*.9;\n            diffuseColor.rgb*=mix(vec3(1.),vec3(.34,.27,.3),clamp((fl+side*smoothstep(.05,.3,o))*uAoK,0.,1.)); } } if(vMat.z>3.5&&vMat.z<5.5) diffuseColor.rgb*=vec3(1.04,.9,.8);' + VIVID + '')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vMat.x+sf.z+ch*.6,.05,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMat.y;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if(vMat.z>.5&&uDetail>.5){ vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx); float dt=dot(sx,r1)*faceDirection;
          vec3 gr=sign(dt)*(dFdx(sf.y)*r1+dFdy(sf.y)*r2); normal=normalize(max(abs(dt),1e-9)*normal-gr); }`);
  };
  return solid;
  }
  const solid = CP.solid = makeSolid();
  const mesh = (b, shadow = true) => { const m = new T.Mesh(b.geo ? b.geo() : b, solid); m.castShadow = shadow; m.receiveShadow = true; return m; };

  /* ---------- ขนปุย: วาดผิวซ้อนกันหลายชั้น แต่ละชั้นเหลือแค่ปลายขน ---------- */
  const SHELLS = matchMedia('(pointer: coarse)').matches ? 7 : 12;
  const fur = new T.MeshLambertMaterial({ vertexColors: true }); // ขนไม่สะท้อนแสง ใช้วัสดุเบาได้ เพราะวาดซ้อนหลายชั้น
  fur.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aShell; attribute float aLen; varying float vS; varying vec3 vQ;')
      .replace('#include <begin_vertex>', 'vS=aShell; vQ=position; vec3 transformed=position+normal*aShell*.062*aLen; transformed.y-=aShell*aShell*.026*aLen;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vS; varying vec3 vQ;
      float fh(vec3 p){p=fract(p*vec3(.1031,.1130,.1370));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 q=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*vQ*40.; vec3 cell=floor(q); float hh=fh(cell+50.); vec3 off=vec3(fh(cell+11.),fh(cell+23.),fh(cell+37.))*.36-.18;
      if(vS>0.){ if(length(fract(q)-.5+off)>.8*(1.-vS*.72)||hh<vS*.8) discard; }
      diffuseColor.rgb*=mix(.74,1.12,vS)*(.93+.14*hh)*1.62;`);
  };
  // calm = จุดที่ขนต้องสั้น (รอบตา จมูก) จะได้ไม่บังหน้า: [x, y, z, รัศมี]
  function furry(b, calm = []) {
    const L = new Float32Array(b.p.length / 3).fill(1);
    for (let i = 0; i < L.length; i++) for (const [x, y, z, r] of calm) { const d = Math.hypot(b.p[i * 3] - x, b.p[i * 3 + 1] - y, b.p[i * 3 + 2] - z); L[i] = Math.min(L[i], Math.max(0.12, Math.min(1, (d - r) / 0.12))); }
    const g = b.geo(), m = new T.InstancedMesh(g, fur, SHELLS), I = new T.Matrix4(), a = new Float32Array(SHELLS);
    for (let i = 0; i < SHELLS; i++) { m.setMatrixAt(i, I); a[i] = i / (SHELLS - 1); }
    g.setAttribute('aLen', new T.Float32BufferAttribute(L, 1)); g.setAttribute('aShell', new T.InstancedBufferAttribute(a, 1));
    m.frustumCulled = false; m.receiveShadow = true;
    const sh = new T.Mesh(g, ghost); sh.castShadow = true; // เงาวาดแค่ชั้นเดียว
    const grp = new T.Group(); grp.add(m, sh); return grp;
  }
  const ghost = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });

  /* ---------- ตัวละคร ---------- */
  const tube = (pts, r, seg = 24) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), seg, r, 10);
  const wave = (v, f, w) => Math.abs(Math.sin(v * f)) < w;
  const LOOK = {
    cat: {
      main: '#f7952f', belly: '#fff0d8', inner: '#ff9d9d', limb: '#f7952f', paw: '#fff0d8',
      head: (x, y, z) => (y < -0.02 && z > 0.2 && Math.abs(x) < 0.3) ? '#fff0d8' : (y > 0.2 && Math.abs(x) < 0.26 && wave(x, 17, 0.45)) || (Math.abs(x) > 0.36 && wave(y, 17, 0.4)) ? '#d2691b' : '#f7952f',
      parts(h, b) { ears(h, '#f7952f', 0.29, 0.4, 0.17, 0.34, 0.42); b.add(tube([[0, 0.3, -0.3], [0.05, 0.3, -0.62], [0.12, 0.6, -0.72], [0.05, 0.86, -0.6]], 0.075), (x, y) => wave(y, 13, 0.4) ? '#d2691b' : '#f7952f'); },
      face(f) { muzzle(f, '#fff0d8', '#e8737a'); inner(f, '#ffa3a3', 0.29, 0.4, 0.1, 0.2, 0.42); whiskers(f); },
    },
    shiba: {
      main: '#e0904a', belly: '#fff3e0', limb: '#e0904a', paw: '#fff3e0',
      head: (x, y, z) => (z > 0.1 && (y < -0.04 || (Math.abs(Math.abs(x) - 0.17) < 0.06 && y > 0.14 && y < 0.24))) || (Math.abs(x) > 0.3 && y < 0) ? '#fff3e0' : '#e0904a',
      parts(h, b) { ears(h, '#e0904a', 0.3, 0.4, 0.15, 0.26, 0.4); h.ball('#fff3e0', 0, -0.13, 0.4, 0.2, 0.15, 0.17); b.add(new T.TorusGeometry(0.15, 0.09, 10, 20, 5), (x, y) => y > 0.6 ? '#fff3e0' : '#e0904a', { p: [0, 0.52, -0.42], r: [0, Math.PI / 2, 0] }); },
      face(f) { f.ball('#2b211e', 0, -0.05, 0.575, 0.06, 0.045, 0.04); smile(f, 0.565, -0.13); inner(f, '#ffc9b0', 0.3, 0.4, 0.08, 0.15, 0.4); },
    },
    panda: {
      main: '#fdfaf5', belly: '#fdfaf5', limb: '#2d2b33', paw: '#2d2b33',
      head: (x, y, z) => { const a = Math.abs(x) - 0.2, d = y - 0.03; return z > 0 && (a * a) / 0.0115 + ((d + a * 0.5) ** 2) / 0.021 < 1 ? '#2d2b33' : '#fdfaf5'; },
      body: (x, y) => y > 0.62 ? '#2d2b33' : '#fdfaf5',
      parts(h, b) { for (const s of [-1, 1]) h.ball('#2d2b33', s * 0.37, 0.36, -0.02, 0.15, 0.15, 0.09); b.ball('#fdfaf5', 0, 0.36, -0.4, 0.1); },
      face(f) { muzzle(f, '#ffffff', '#2d2b33'); },
    },
    rabbit: {
      main: '#fbe9ea', belly: '#ffffff', limb: '#fbe9ea', paw: '#ffffff', head: () => '#fbe9ea',
      parts(h, b) { for (const s of [-1, 1]) h.ball('#fbe9ea', s * 0.27, 0.66, -0.04, 0.1, 0.34, 0.075, [0, 0, -s * 0.22]); b.ball('#ffffff', 0, 0.38, -0.42, 0.14); },
      face(f) { muzzle(f, '#ffffff', '#f0788c'); for (const s of [-1, 1]) f.ball('#ffaab8', s * 0.27, 0.66, 0.05, 0.055, 0.26, 0.04, [0, 0, -s * 0.22]); f.box('#ffffff', 0, -0.23, 0.47, 0.09, 0.09, 0.03, 0.015); },
    },
    duck: {
      main: '#ffd02e', belly: '#ffe27a', limb: '#ffd02e', paw: '#ff8a1f', head: () => '#ffd02e',
      parts(h, b) { h.ball('#ffd02e', 0, 0.48, 0.02, 0.05, 0.13, 0.05, [0.3, 0, 0.3]); h.ball('#ffd02e', 0, 0.48, -0.03, 0.05, 0.14, 0.05, [-0.4, 0, -0.3]); b.ball('#ffd02e', 0, 0.46, -0.42, 0.16, 0.1, 0.2, [0.7, 0, 0]); },
      face(f) { f.ball('#ff8a1f', 0, -0.06, 0.5, 0.21, 0.06, 0.2, [-0.12, 0, 0]); f.ball('#e56e0c', 0, -0.13, 0.46, 0.17, 0.045, 0.16, [0.15, 0, 0]); },
    },
    croc: {
      main: '#54b24a', belly: '#e9efa9', limb: '#54b24a', paw: '#469a3e',
      head: (x, y, z) => y < -0.16 ? '#e9efa9' : '#54b24a',
      parts(h, b) {
        h.ball((x, y) => y < -0.14 ? '#e9efa9' : '#54b24a', 0, -0.1, 0.48, 0.27, 0.16, 0.33);
        for (const s of [-1, 1]) h.ball('#54b24a', s * 0.2, 0.36, 0.16, 0.14, 0.14, 0.13);
        b.add(tube([[0, 0.35, -0.25], [0, 0.22, -0.6], [0.1, 0.18, -0.95]], 0.1), '#54b24a'); b.ball('#54b24a', 0.12, 0.18, -0.98, 0.08);
      },
      face(f) { for (const s of [-1, 1]) { f.ball('#2c6b2a', s * 0.09, 0.05, 0.71, 0.028); for (const z of [0.5, 0.62, 0.72]) f.add(new T.ConeGeometry(0.03, 0.08, 8), '#ffffff', { p: [s * (0.4 - z * 0.3) * 1.3, -0.17, z], r: [Math.PI, 0, 0] }); } for (let i = 0; i < 3; i++) f.add(new T.ConeGeometry(0.08, 0.15, 8), '#f2c84b', { p: [0, 0.43 - i * 0.14, -0.28 - i * 0.09], r: [-0.7 - i * 0.4, 0, 0] }); },
      eye: [0.2, 0.39, 0.29, 0.08], white: true,
    },
    capy: {
      main: '#b07a45', belly: '#c99a64', limb: '#8f5f33', paw: '#6f4827',
      head: (x, y, z) => '#b07a45',
      parts(h, b) { h.ball((x, y, z) => z > 0.56 ? '#7d5230' : '#a26d3b', 0, -0.09, 0.4, 0.27, 0.23, 0.26); for (const s of [-1, 1]) h.ball('#8f5f33', s * 0.34, 0.33, -0.05, 0.09, 0.1, 0.06); },
      face(f) { for (const s of [-1, 1]) f.ball('#3a2416', s * 0.09, 0.0, 0.645, 0.035, 0.025, 0.02); smile(f, 0.66, -0.13); },
      eye: [0.27, 0.12, 0.4, 0.062], hat: 'orange',
    },
    elephant: {
      main: '#8fa9cf', belly: '#a9bfe0', limb: '#8fa9cf', paw: '#7b94ba', head: () => '#8fa9cf',
      parts(h, b) { for (const s of [-1, 1]) h.ball('#8fa9cf', s * 0.6, 0.06, -0.06, 0.3, 0.34, 0.07, [0, -s * 0.35, 0]); h.add(tube([[0, -0.02, 0.4], [0, -0.14, 0.62], [0, -0.34, 0.68], [0.03, -0.44, 0.82]], 0.105), '#8fa9cf'); b.add(tube([[0, 0.4, -0.3], [0, 0.35, -0.5], [0.03, 0.2, -0.55]], 0.03), '#7b94ba'); },
      face(f) { for (const s of [-1, 1]) { f.ball('#f3b4c4', s * 0.6, 0.06, 0.045, 0.2, 0.24, 0.035, [0, -s * 0.35, 0]); f.ball('#ffffff', s * 0.2, -0.24, 0.45, 0.045, 0.045, 0.13, [-0.4, 0, 0]); } },
    },
  };
  function ears(b, c, x, y, r, h, tilt) { for (const s of [-1, 1]) b.add(new T.ConeGeometry(r, h, 20, 4), c, { p: [s * x, y, 0], r: [0, 0, -s * tilt], s: [1, 1, 0.55] }); }
  function inner(b, c, x, y, r, h, tilt) { for (const s of [-1, 1]) b.add(new T.ConeGeometry(r, h, 16), c, { p: [s * x, y - 0.01, 0.075], r: [-0.12, 0, -s * tilt], s: [1, 1, 0.4] }); }
  function smile(b, z, y) { for (const s of [-1, 1]) b.add(new T.TorusGeometry(0.045, 0.012, 6, 12, Math.PI), '#3a2622', { p: [s * 0.045, y, z], r: [0, 0, Math.PI] }); }
  function muzzle(b, c, nose) { for (const s of [-1, 1]) b.ball(c, s * 0.075, -0.13, 0.46, 0.1, 0.08, 0.075); b.ball(nose, 0, -0.065, 0.525, 0.045, 0.032, 0.03); }
  function whiskers(b) { for (const s of [-1, 1]) for (const k of [-1, 0, 1]) b.cyl('#ffffff', s * 0.3, -0.13 + k * 0.045, 0.46, 0.007, 0.007, 0.24, [0.25 * s, 0, Math.PI / 2 + k * s * 0.18], 5); }

  CP.makeAnimal = function (idx, team) {
    const L = LOOK[CP.ANIMALS[idx].id], tc = CP.TEAMS[team], root = new T.Group(), body = new T.Group(), head = new T.Group();
    const bb = new Builder(), hb = new Builder(), fb = new Builder().as('baked'), eb = new Builder().as('gloss'), tb = new Builder(), kb = new Builder();
    bb.add(BALLHI, L.body || ((x, y, z) => z > 0.16 && Math.abs(x) < 0.27 && y < 0.72 ? L.belly : L.main), { p: [0, 0.5, 0], s: [0.4, 0.42, 0.36] });
    hb.add(BALLHI, L.head, { s: [0.5, 0.44, 0.45] }); L.parts(hb, bb); L.face(fb);
    const [ex, ey, ez, er] = L.eye || [0.2, 0.04, 0.425, 0.08];
    for (const s of [-1, 1]) {
      if (L.white) eb.ball('#ffffff', s * ex, ey - 0.01, ez - 0.03, er * 1.25);
      const z = L.white ? ez + er * 0.62 : ez, k = L.white ? 0.75 : 1;
      eb.ball('#1d1719', s * ex, ey, z, er * k, er * 1.15 * k, er * 0.6); eb.ball('#ffffff', s * ex + er * 0.3 * k, ey + er * 0.45 * k, z + er * 0.5, er * 0.34 * k);
      if (!L.white) fb.ball('#ff9c94', s * (ex + 0.12), ey - 0.13, ez - 0.045, 0.06, 0.035, 0.03, [0, s * 0.6, 0]);
    }
    for (const s of [-1, 1]) kb.box('#3a2622', s * ex, ey, ez + 0.05, 0.15, 0.03, 0.03, 0.014, [0, 0, s * 0.35]);
    // ผ้าพันคอสีทีม + หมวกเชฟ
    tb.as('cloth');
    tb.add(new T.TorusGeometry(0.29, 0.075, 10, 28), tc.color, { p: [0, 0.83, 0.02], r: [Math.PI / 2 + 0.1, 0, 0], s: [1.08, 1, 1] });
    tb.add(new T.ConeGeometry(0.17, 0.3, 3), tc.color, { p: [0, 0.7, 0.41], r: [Math.PI - 0.15, 0, 0], s: [1.2, 1, 0.35] });
    const hat = new Builder().as(L.hat ? 'baked' : 'cloth');
    if (L.hat === 'orange') { hat.ball('#ff9320', 0, 0.55, 0, 0.17, 0.145, 0.17); hat.cyl('#3f7a2c', 0, 0.7, 0, 0.015, 0.02, 0.05); hat.ball('#54a03a', 0.07, 0.71, 0, 0.08, 0.015, 0.045, [0, 0, 0.3]); hat.add(new T.TorusGeometry(0.17, 0.035, 8, 24), tc.color, { p: [0, 0.45, 0], r: [Math.PI / 2, 0, 0] }); }
    else {
      const y = 0.44, z = -0.02; hat.cyl(tc.color, 0, y, z, 0.19, 0.18, 0.12, [0, 0, 0], 24); hat.cyl('#ffffff', 0, y + 0.1, z, 0.21, 0.19, 0.1, [0, 0, 0], 24);
      for (let i = 0; i < 5; i++) hat.ball('#ffffff', Math.cos(i * 1.257) * 0.13, y + 0.23, z + Math.sin(i * 1.257) * 0.13, 0.13, 0.12, 0.13); hat.ball('#ffffff', 0, y + 0.29, z, 0.15);
    }
    const hatM = mesh(hat); hatM.rotation.z = L.hat ? 0 : -0.1;
    const eyes = mesh(eb, false), ko = mesh(kb, false); ko.visible = false;
    head.add(furry(hb, [[ex, ey, ez, er * 1.1], [-ex, ey, ez, er * 1.1], [0, -0.1, 0.5, 0.12]]), mesh(fb, false), eyes, ko, hatM); head.position.y = 1.16;
    body.add(furry(bb), mesh(tb), head);
    const limb = (len, r, foot) => { const b = new Builder(); b.add(new T.CapsuleGeometry(r, len, 5, 14), (x, y) => y < -len - r * 0.3 ? L.paw : L.limb, { p: [0, -len / 2 - 0.02, 0] }); if (foot) b.ball(L.paw, 0, -len - 0.04, 0.05, r * 1.05, r * 0.62, r * 1.45); return furry(b); };
    const arms = [], legs = [];
    for (const s of [-1, 1]) {
      const a = new T.Group(); a.add(limb(0.2, 0.105)); a.position.set(s * 0.36, 0.72, 0.03); body.add(a); arms.push(a);
      const l = new T.Group(); l.add(limb(0.1, 0.12, true)); l.position.set(s * 0.18, 0.24, 0); root.add(l); legs.push(l);
    }
    const stars = new Builder(); for (let i = 0; i < 4; i++) star(stars, Math.cos(i * 1.57) * 0.5, 0, Math.sin(i * 1.57) * 0.5, 0.12);
    const st = mesh(stars, false); st.position.y = 1.75; st.visible = false;
    const inner = new T.Group(); inner.add(body, ...legs); root.add(inner, st);
    root.userData = { inner, body, head, eyes, ko, arms, legs, stars: st }; return root;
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
      cook(b) { b.add(new T.SphereGeometry(1, 24, 12), '#7a3f1f', { p: [0, 0.065, 0], s: [0.215, 0.07, 0.215] }); for (const k of [-1, 0, 1]) b.box('#44200e', k * 0.09, 0.122 - Math.abs(k) * 0.012, 0, 0.028, 0.02, 0.27 - Math.abs(k) * 0.06, 0.01); },
    },
    shrimp: {
      raw(b) { shrimp(b, '#9db7c4', '#7d99a8', 0, 0.02, 0); }, cook(b) { shrimp(b, '#ff8a4c', '#ffd2b0', 0, 0.02, 0); },
    },
    rice: {
      raw(b) { b.box('#e8d3a4', 0, 0.17, 0, 0.36, 0.34, 0.28, 0.1); b.cyl('#c8473b', 0, 0.35, 0, 0.09, 0.07, 0.05); b.ball('#e8d3a4', 0, 0.41, 0, 0.11, 0.05, 0.08); b.ball('#fffdf5', 0, 0.18, 0.12, 0.1, 0.1, 0.04); },
      cook(b) { b.add(new T.SphereGeometry(1, 22, 12), '#fffdf4', { p: [0, 0.05, 0], s: [0.22, 0.17, 0.22] }); for (let i = 0; i < 26; i++) { const a = i * 2.4, u = i / 26; const r = Math.sqrt(1 - (1 - u) ** 2); b.ball(i % 3 ? '#ffffff' : '#efe8d2', Math.cos(a) * r * 0.215, 0.05 + (1 - u) * 0.17, Math.sin(a) * r * 0.215, 0.034, 0.02, 0.018, [i, i * 2, 0]); } },
    },
    bun: { raw(b) { bunBottom(b, 0); bunTop(b, 0.1); } },
  };
  function shrimp(b, c, light, x, y, z, s = 1) {
    for (let i = 0; i < 7; i++) { const a = -0.5 + i * 0.52, r = 0.15 * s; b.ball(i % 2 ? light : c, x + Math.cos(a) * r, y + 0.08 * s, z + Math.sin(a) * r, (0.085 - i * 0.007) * s, (0.08 - i * 0.006) * s, (0.062) * s, [0, -a, 0]); }
    const a = 3.3; for (const k of [-1, 1]) b.ball('#f2603a', x + Math.cos(a) * 0.19 * s + k * 0.03 * s, y + 0.06 * s, z + Math.sin(a) * 0.19 * s - 0.04 * s, 0.03 * s, 0.015 * s, 0.075 * s, [0, k * 0.5, 0]);
    b.ball('#1d1719', x + 0.17 * s, y + 0.14 * s, z - 0.09 * s, 0.018 * s);
  }
  function bunBottom(b, y) { b.cyl('#f2c177', 0, y + 0.045, 0, 0.225, 0.205, 0.09, [0, 0, 0], 24); b.cyl('#fff0cf', 0, y + 0.092, 0, 0.215, 0.22, 0.012, [0, 0, 0], 24); }
  function bunTop(b, y) { b.add(new T.SphereGeometry(1, 24, 12, 0, 6.2832, 0, 1.6), '#dd8f3c', { p: [0, y, 0], s: [0.23, 0.18, 0.23] }); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.05 * Math.sqrt(i); b.ball('#fff3d4', Math.cos(a) * r, y + 0.18 * Math.sqrt(1 - (r / 0.23) ** 2), Math.sin(a) * r, 0.018, 0.01, 0.011, [0, a, 0]); } }
  function plateB(b) { b.as('china'); b.cyl('#ffffff', 0, 0.025, 0, 0.33, 0.21, 0.05, [0, 0, 0], 30); b.add(new T.TorusGeometry(0.315, 0.02, 8, 32), '#dfe7f5', { p: [0, 0.05, 0], r: [Math.PI / 2, 0, 0] }); b.cyl('#eaf0fa', 0, 0.045, 0, 0.23, 0.23, 0.02, [0, 0, 0], 28); }
  const burn = b => { for (let i = 0; i < b.c.length; i += 3) { const v = (b.c[i] + b.c[i + 1] + b.c[i + 2]) / 3; b.c[i] = 0.018 + v * 0.03; b.c[i + 1] = b.c[i + 2] = 0.014 + v * 0.02; } return b; };
  const FOODMAT = { lettuce: 'leaf', tomato: 'wet', meat: 'juicy', shrimp: 'wet', rice: 'grain', bun: 'baked' };
  const finished = ing => CP.INGS[ing].cook ? 'cook' : CP.INGS[ing].chop ? 'chop' : 'raw';

  function foodB(key) {
    const b = new Builder(), [kind, a, state] = key.split(':');
    if (kind === 'ing') { b.as(state === 'burnt' ? 'char' : FOODMAT[a]); FOOD[a][state === 'burnt' ? finished(a) : state](b); return state === 'burnt' ? burn(b) : b; }
    plateB(b);
    const on = a ? a.split(',') : [], part = (i, x, y, z, s) => { const c = new Builder().as(FOODMAT[i]); FOOD[i][finished(i)](c); b.merge(c, x, y, z, s); };
    b.as('baked');
    if (on.includes('bun')) {
      bunBottom(b, 0.05); let y = 0.14;
      if (on.includes('meat')) { part('meat', 0, y, 0, 1.05); y += 0.13; } if (on.includes('lettuce')) { part('lettuce', 0, y - 0.03, 0, 1.05); y += 0.09; } bunTop(b, on.length === 1 ? y : y + 0.01);
    } else {
      const rice = on.includes('rice'), rest = on.filter(i => i !== 'rice'); if (rice) part('rice', rest.length ? -0.07 : 0, 0.04, rest.length ? -0.05 : 0, 1.08);
      if (rice) rest.forEach(i => { const c = new Builder().as(FOODMAT[i]), d = new Builder(); FOOD[i][finished(i)](c); for (let k = 0; k < c.p.length; k += 3) { const x = c.p[k], y = c.p[k + 1]; d.p.push(x * 0.82 + y * 0.57, y * 0.82 - x * 0.57, c.p[k + 2]); const n = c.n[k], m = c.n[k + 1]; d.n.push(n * 0.82 + m * 0.57, m * 0.82 - n * 0.57, c.n[k + 2]); } d.c = c.c; d.m = c.m; b.merge(d, 0.1, 0.13, 0.07, 0.82); });
      else if (rest.length === 1) part(rest[0], 0, 0.05, 0, 1);
      else { const order = ['lettuce', 'tomato', 'shrimp'].filter(i => rest.includes(i)); order.forEach((i, k) => part(i, i === 'lettuce' ? 0 : i === 'tomato' ? -0.07 : 0.07, 0.05 + k * 0.07, i === 'shrimp' ? 0.03 : 0, i === 'lettuce' ? 1.3 : 0.95)); }
    }
    return b;
  }
  const cache = {};
  CP.itemKey = it => it.kind === 'plate' ? 'plate:' + [...it.on].sort().join(',') : `ing:${it.ing}:${it.burnt ? 'burnt' : it.cooked ? 'cook' : it.chopped ? 'chop' : 'raw'}`;
  CP.foodGeo = key => cache[key] = cache[key] || foodB(key).geo();
  CP.makeFood = key => mesh(CP.foodGeo(key));
  const TINT = { meat: '#8a4a22', shrimp: '#ff8a4c' }; // สีตอนสุก (ข้าวไม่เปลี่ยนสีระหว่างหุง)
  CP.setCook = (m, ing, cook, burn) => { // เรียกทุกเฟรมที่ของอยู่บนเตา
    let u = m.userData.cook; if (!u) { u = m.userData.cook = new T.Vector2(); m.material = makeSolid({ value: u }, { value: new T.Color(TINT[ing] || '#000') }); }
    u.set(TINT[ing] ? cook : 0, burn);
  };
  CP.dropFood = m => { if (m.userData.cook) m.material.dispose(); };

  /* ---------- ไอน้ำและควัน: จุดนุ่มโปร่งแสง วาดครั้งเดียวทั้งฉาก ---------- */
  CP.makeSteam = function (max) {
    const g = new T.BufferGeometry(), at = (n, k) => { const a = new T.BufferAttribute(new Float32Array(max * k), k); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); }; at('position', 3); at('look', 4); at('tone', 1);
    const m = new T.Points(g, new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { px: { value: 1 } },
      vertexShader: 'attribute vec4 look; attribute float tone; uniform float px; varying vec4 k; varying float g; void main(){k=look;g=tone;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=look.x*px/-p.z;}',
      fragmentShader: `varying vec4 k; varying float g;
        float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){vec2 u=gl_PointCoord-.5; float c=cos(k.z),s=sin(k.z); vec2 r=mat2(c,s,-s,c)*u;
          float a=smoothstep(.5,.05,length(u)+(n(r*5.+k.w)-.5)*.3)*k.y*(.55+.6*n(r*9.+k.w*2.)); if(a<.004) discard;
          gl_FragColor=vec4(vec3(g)*(.92+.16*(.5-u.y)),a);}`,
    })); m.frustumCulled = false; m.renderOrder = 5; g.setDrawRange(0, 0); return m;
  };

  /* ---------- สถานี ---------- */
  const THEME = CP.THEME = {
    island: { a: '#f3c98b', b: '#ebba75', side: '#a8743c', base: '#2fa7a0', top: '#fff3dc', sea: ['#0fa3b8', '#3fd0cf'], sky: '#8fe0ee', sun: '#fff1d6', amb: ['#dff6ff', '#e7c08a'] },
    market: { a: '#b9774a', b: '#a96a40', side: '#6d4025', base: '#d9553f', top: '#ffe9c4', sea: ['#2f7d5f', '#5fae7f'], sky: '#ffc98f', sun: '#ffdcab', amb: ['#ffe9d2', '#9d6a4c'] },
    ice: { a: '#e3f4ff', b: '#cde9fb', side: '#8cc3e6', base: '#4a73b8', top: '#ffffff', sea: ['#1f5f9e', '#4b9bd0'], sky: '#b9e2f7', sun: '#ffffff', amb: ['#eaf6ff', '#a5c6e4'] },
  };
  function counterB(b, th, x, z) { b.as('paint').box(th.base, x, 0.3, z, 0.96, 0.62, 0.96, 0.07); b.as('stone').box(th.top, x, 0.66, z, 1.0, 0.13, 1.0, 0.05); }
  function stationB(b, s, th) {
    const { x, z } = s;
    if (s.type === 'counter') counterB(b, th, x, z);
    if (s.type === 'board') { counterB(b, th, x, z); b.as('wood').box('#d99a55', x, 0.755, z, 0.78, 0.07, 0.62, 0.03); b.box('#c07f3c', x, 0.757, z, 0.68, 0.075, 0.03, 0.01); b.as('steel').box('#dfe6ec', x + 0.33, 0.8, z - 0.33, 0.24, 0.02, 0.1, 0.01, [0, 0.3, 0]); b.as('paint').box('#3a3134', x + 0.14, 0.81, z - 0.28, 0.17, 0.045, 0.05, 0.02, [0, 0.3, 0]); }
    if (s.type === 'stove') {
      b.as('enamel').box('#4b5260', x, 0.32, z, 0.98, 0.66, 0.98, 0.07); b.box('#2c313b', x, 0.67, z, 0.98, 0.09, 0.98, 0.04);
      b.as('china').box('#1c1f26', x, 0.34, z + 0.48, 0.6, 0.32, 0.04, 0.03); b.as('paint'); for (const k of [-1, 0, 1]) b.cyl('#ff8a3c', x + k * 0.22, 0.58, z + 0.49, 0.045, 0.045, 0.05, [Math.PI / 2, 0, 0], 12);
      b.add(new T.TorusGeometry(0.27, 0.05, 8, 24), '#ff6a2b', { p: [x, 0.71, z], r: [Math.PI / 2, 0, 0] });
      b.as('iron').cyl('#20242c', x, 0.77, z, 0.38, 0.29, 0.1, [0, 0, 0], 26); b.cyl('#3b414d', x, 0.824, z, 0.33, 0.33, 0.012, [0, 0, 0], 26);
      const d = x < 8 ? 1 : -1; b.as('wood').box('#8a4b2a', x + d * 0.05, 0.8, z - 0.47, 0.09, 0.05, 0.3, 0.02);
    }
    if (s.type === 'plates') { counterB(b, th, x, z); for (let i = 0; i < 5; i++) { const p = new Builder(); plateB(p); b.merge(p, x, 0.73 + i * 0.055, z, 1.12); } }
    if (s.type === 'trash') { b.as('enamel').cyl('#5d6b7c', x, 0.36, z, 0.4, 0.33, 0.72, [0, 0, 0], 24); b.cyl('#1b2027', x, 0.73, z, 0.34, 0.34, 0.02, [0, 0, 0], 24); b.add(new T.TorusGeometry(0.39, 0.05, 8, 28), '#8b9aab', { p: [x, 0.73, z], r: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 10; i++) b.box('#4c5968', x + Math.cos(i * 0.628) * 0.37, 0.36, z + Math.sin(i * 0.628) * 0.37, 0.04, 0.5, 0.04, 0.015, [0, -i * 0.628, 0]); }
    if (s.type === 'crate') {
      b.as('wood').box('#8d5a2f', x, 0.3, z, 0.86, 0.56, 0.86, 0.03);
      for (const y of [0.14, 0.36, 0.58]) for (const k of [-1, 1]) { b.box('#d79a58', x, y, z + k * 0.45, 0.98, 0.17, 0.07, 0.025); b.box('#d79a58', x + k * 0.45, y, z, 0.07, 0.17, 0.98, 0.025); }
      for (const [i, k] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box('#b87a3e', x + i * 0.46, 0.36, z + k * 0.46, 0.12, 0.72, 0.12, 0.03);
      const n = s.ing === 'rice' || s.ing === 'bun' || s.ing === 'lettuce' ? [[-0.2, -0.18], [0.2, -0.16], [0, 0.2]] : [[-0.22, -0.2], [0.2, -0.2], [0.21, 0.2], [-0.2, 0.2], [0, 0.0]];
      n.forEach(([i, k], j) => { const f = foodB(`ing:${s.ing}:raw`); b.merge(f, x + i, 0.55 + (j === n.length - 1 ? 0.13 : 0), z + k, 0.95); });
    }
    if (s.type === 'deliver') {
      const c = CP.TEAMS[s.side], d = s.side ? 1 : -1;
      b.as('paint').box(c.dark, x, 0.3, z, 0.98, 0.62, 0.98, 0.07); b.box(c.color, x, 0.67, z, 1.04, 0.14, 1.04, 0.05); b.as('china').box('#ffffff', x, 0.735, z, 0.74, 0.03, 0.74, 0.02);
      b.as('paint'); for (const k of [-1, 1]) b.cyl('#fff6e6', x + d * 0.42, 1.2, z + k * 0.46, 0.035, 0.035, 1.2);
      b.as('cloth'); for (let i = 0; i < 6; i++) b.box(i % 2 ? '#ffffff' : c.color, x + d * 0.22, 1.82, z - 0.5 + i * 0.2, 0.72, 0.07, 0.2, 0.03, [0, 0, d * 0.35]);
      b.as('steel').add(new T.SphereGeometry(0.1, 16, 8, 0, 6.2832, 0, 1.57), '#ffcf3d', { p: [x + d * 0.3, 0.74, z + 0.34] }); b.ball('#8a5b12', x + d * 0.3, 0.85, z + 0.34, 0.02);
    }
  }

  /* ---------- ฉาก ---------- */
  function bakeAO(st) { // แต่ละจุดบนพื้น: มีของตั้งทึบรอบตัวกี่ส่วน (มุมห้องจึงเข้มกว่ากำแพงตรง)
    const [X, Z, W, H] = AOBOX, w = W * 8, h = H * 8, d = new Uint8Array(w * h * 4), full = new Set(st.map(s => s.x + ',' + s.z)), ring = [];
    for (let r = 1; r <= 5; r++) for (let a = 0; a < 16; a++) ring.push([Math.cos((a + r * 0.5) * 0.3927) * r * 0.25, Math.sin((a + r * 0.5) * 0.3927) * r * 0.25, 1.15 - r * 0.17]);
    const sum = ring.reduce((n, q) => n + q[2], 0);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = X + (i + 0.5) / 8, z = Z + (j + 0.5) / 8; let o = 0; for (const [a, b, k] of ring) if (full.has(Math.round(x + a) + ',' + Math.round(z + b))) o += k;
      d[(j * w + i) * 4] = o / sum * 255; d[(j * w + i) * 4 + 3] = 255;
    }
    const t = new T.DataTexture(d, w, h); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
  }
  // เงาสัมผัสใต้ตัวละครและของที่ตกพื้น: วงมืดขอบนุ่ม วาดรวมครั้งเดียว
  CP.makeBlobs = function (max) {
    const n = 32, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const r = Math.hypot(i % n - 15.5, (i / n | 0) - 15.5) / 15.5, a = Math.max(0, 1 - r); d.set([38, 22, 26, a * a * (3 - 2 * a) * 190], i * 4); }
    const t = new T.DataTexture(d, n, n); t.magFilter = t.minFilter = T.LinearFilter; t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true;
    const m = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }), max); m.frustumCulled = false; m.count = 0; m.renderOrder = -1; return m;
  };
  CP.makeMap = function (map) {
    const th = THEME[map.id], b = new Builder(), g = new T.Group(), w = new CP.World({ map: CP.MAPS.indexOf(map), players: [] });
    map.grid.forEach((row, z) => [...row].forEach((c, x) => {
      if (c === '~') return;
      if (map.id === 'ice') b.as('ice').box((x + z) % 2 ? th.a : th.b, x, -0.3, z, 1.02, 0.6, 1.02, 0.03);
      else if (map.id === 'market') { b.as('wood'); for (let i = 0; i < 3; i++) b.box((i + x + z) % 2 ? th.a : th.b, x, -0.09, z - 0.333 + i * 0.333, 1.0, 0.18, 0.32, 0.03); if ((x + z) % 2 === 0) b.cyl(th.side, x, -0.8, z, 0.09, 0.09, 1.4, [0, 0, 0], 8); }
      else { b.as('deck', (x + z) % 2).box((x + z) % 2 ? th.a : th.b, x, -0.15, z, 1.01, 0.3, 1.01, 0.03); b.as('wood').box(th.side, x, -0.6, z, 1.12, 0.7, 1.12, 0.12); }
    }));
    w.st.forEach(s => stationB(b, s, th));
    b.as('plain'); decor(b, map.id);
    const body = mesh(b), ao = bakeAO(w.st); body.material = makeSolid(undefined, undefined, { map: { value: ao }, k: { value: 1 } }); g.add(body);
    const sea = water(map, th); g.add(sea);
    g.userData.free = () => { ao.dispose(); body.material.dispose(); sea.material.uniforms.m.value.dispose(); sea.material.dispose(); };
    // เวทีหน้าเกาะสำหรับหน้าเลือกตัวละคร
    const s = new Builder().as(map.id === 'ice' ? 'ice' : 'wood'); for (let i = -6; i <= 6; i++) s.box(i % 2 ? th.a : th.b, 8 + i * 0.95, -0.12, 17, 0.93, 0.24, 3.2, 0.05); s.box(th.side, 8, -0.5, 17, 12.6, 0.6, 2.8, 0.15);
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
    const w = 120, h = 90, X = 30, Z = 22.5, data = new Uint8Array(w * h * 4), land = [];
    map.grid.forEach((r, z) => [...r].forEach((c, x) => c !== '~' && land.push([x, z])));
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = 8 + (i / (w - 1) - 0.5) * X, z = 5 + (j / (h - 1) - 0.5) * Z; let d = 9;
      for (const [a, c] of land) d = Math.min(d, Math.hypot(Math.max(0, Math.abs(x - a) - 0.5), Math.max(0, Math.abs(z - c) - 0.5)));
      data[(j * w + i) * 4] = Math.min(255, d / 3 * 255); data[(j * w + i) * 4 + 3] = 255;
    }
    const tex = new T.DataTexture(data, w, h); tex.minFilter = tex.magFilter = T.LinearFilter; tex.needsUpdate = true;
    const mat = new T.ShaderMaterial({
      uniforms: { t: { value: 0 }, m: { value: tex }, a: { value: new T.Color(th.sea[0]) }, b: { value: new T.Color(th.sea[1]) }, s: { value: new T.Color(th.sky) } },
      vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 w;uniform float t;uniform sampler2D m;uniform vec3 a,b,s;
        float n(vec2 p){return sin(p.x*1.3+t*.7+sin(p.y*1.1+t*.4))*sin(p.y*1.7-t*.5+sin(p.x*.8));}
        void main(){vec2 u=(w.xz-vec2(8.,5.))/vec2(${X.toFixed(1)},${Z.toFixed(1)})+.5;
        float d=(u.x<0.||u.y<0.||u.x>1.||u.y>1.)?3.:texture2D(m,u).r*3.;
        float k=n(w.xz)*.5+.5; vec3 c=mix(b,a,smoothstep(0.,2.4,d+k*.5));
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
