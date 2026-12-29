// เอฟเฟกต์ภาพ: โทนสี เงาซอก ภาพสะท้อนน้ำ และสไปรต์นุ่ม (ควัน ไอน้ำ แสงเรือง) ทั้งหมดไม่ใช้ post-processing
globalThis.CP = globalThis.CP || {};
{
  const T = THREE, C = new T.Color(), MAX = 420;
  CP.hdr = CP.hdr || { value: 1 }; // น้ำกับฟ้าวาดสีดิบ ตอนผ่านขั้นแต่งภาพต้องยกความสว่างชดเชยโทนฟิล์ม

  // Color grade: เงาออกฟ้า แสงออกอุ่น ต่อท้าย tone mapping ในทุกวัสดุ จึงไม่มีรอบวาดเพิ่ม
  T.ShaderChunk.tonemapping_fragment += `
    #ifdef TONE_MAPPING
      { float gl=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722)); gl_FragColor.rgb*=mix(vec3(.86,.96,1.16),vec3(1.05,1.01,.94),smoothstep(.02,.5,gl)); }
    #endif`;

  // สไปรต์นุ่ม วาดรวมใน draw call เดียว: add=1 คือแสงบวก, add=0 คือควันทึบ
  const SHAPE = { soft: 0, star: 1, ring: 2, leaf: 3, shaft: 4, puff: 5, floor: 6 };
  class Soft {
    constructor(scene) {
      const g = this.g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      const at = (n, k) => { const a = new T.InstancedBufferAttribute(new Float32Array(MAX * k), k); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; };
      this.a = at('iA', 4); this.b = at('iB', 4); this.c = at('iC', 4); g.instanceCount = 0;
      this.m = new T.Mesh(g, new T.ShaderMaterial({
        transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
        vertexShader: `attribute vec4 iA,iB,iC; varying vec2 u; varying vec4 c; varying vec2 k;
          void main(){ u=position.xy; c=iB; k=iC.xy; bool fl=iC.y>5.5; vec4 v=viewMatrix*vec4(iA.xyz+(fl?vec3(position.x,0.,-position.y)*iA.w:vec3(0.)),1.); vec2 q=fl?vec2(0.):position.xy*iA.w*vec2(iC.w,1.); float s=sin(iC.z),o=cos(iC.z); v.xy+=vec2(q.x*o-q.y*s,q.x*s+q.y*o); gl_Position=projectionMatrix*v; }`,
        fragmentShader: `varying vec2 u; varying vec4 c; varying vec2 k;
          void main(){ float r=length(u),a; int s=int(k.y+.5);
            if(s==0||s==6) a=pow(max(0.,1.-r),1.7);
            else if(s==1){ vec2 q=abs(u); a=max(0.,1.-r)*clamp(.05/(q.x*q.y*9.+.035),0.,1.); }
            else if(s==2) a=smoothstep(1.,.86,r)*smoothstep(.55,.86,r);
            else if(s==3) a=smoothstep(1.,.8,length(vec2(u.x,u.y/(.62*(1.-u.x*.35)))));
            else if(s==4) a=pow(max(0.,1.-abs(u.y)),1.5)*smoothstep(1.,-.6,u.x)*smoothstep(-1.,-.75,u.x);
            else a=smoothstep(1.,.35,r)*(.8+.2*u.y);
            a*=c.a; if(a<.004) discard; gl_FragColor=vec4(c.rgb,1.);
            #include <colorspace_fragment>
            gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-k.x)); }`,
      }));
      this.m.frustumCulled = false; this.m.renderOrder = 5; scene.add(this.m); this.list = []; this.n = 0;
    }
    add(o) { if (this.list.length >= MAX - 60) this.list.shift(); this.list.push({ vx: 0, vy: 0, vz: 0, g: 0, drag: 0, grow: 1, a: 1, add: 0, shape: 'soft', rot: 0, vr: 0, str: 1, life: 1, t: 0, ...o }); }
    burst(n, o, v, up) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, k = 0.4 + Math.random() * 0.8; this.add({ ...o, c: Array.isArray(o.c) ? o.c[i % o.c.length] : o.c, vx: Math.cos(a) * v * k, vz: Math.sin(a) * v * k, vy: up * (0.5 + Math.random()), s: o.s * (0.6 + Math.random() * 0.8), life: o.life * (0.7 + Math.random() * 0.6), rot: o.shape === 'star' ? 0 : a }); } }
    // วาดเฟรมเดียว (แสงเรืองที่อยู่กับที่)
    put(x, y, z, s, c, a, add = 1, shape = 'soft', rot = 0, str = 1) {
      if (this.n >= MAX) return; const i = this.n++; C.set(c);
      this.a.setXYZW(i, x, y, z, s); this.b.setXYZW(i, C.r, C.g, C.b, a); this.c.setXYZW(i, add, SHAPE[shape], rot, str);
    }
    flush(dt) {
      this.list = this.list.filter(p => (p.t += dt) < p.life);
      for (const p of this.list) {
        const k = p.t / p.life, d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy = (p.vy - p.g * dt) * d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt;
        this.put(p.x, p.y, p.z, p.s * (1 + (p.grow - 1) * (1 - (1 - k) * (1 - k))), p.c, p.a * Math.min(1, k * 8) * (1 - k * k), p.add, p.shape, p.rot, p.str);
      }
      this.g.instanceCount = this.n; for (const a of [this.a, this.b, this.c]) a.needsUpdate = true; this.n = 0;
    }
  }

  // Planar reflection: สะท้อนเฉพาะฉากนิ่ง และวาดใหม่เมื่อกล้องขยับเท่านั้น
  class Mirror {
    constructor() { this.rt = new T.WebGLRenderTarget(512, 288, { type: T.HalfFloatType }); this.cam = new T.PerspectiveCamera(); this.mat = new T.Matrix4(); this.key = ''; }
    update(r, scene, cam, map, water, w, h) {
      const E = cam.matrixWorld.elements, key = [E[12], E[13], E[14], E[8], E[9], w, h, map.id, map.userData.stage.visible].map(v => typeof v === 'number' ? v.toFixed(2) : v).join();
      this.n = (this.n || 0) + 1; if (key === this.key || (this.key && this.n < 4 && map.id === this.mid)) return; this.key = key; this.n = 0; this.mid = map.id; // กล้องขยับ: วาดใหม่ทุก 4 เฟรม
      const k = Math.min(0.5, (CP.LITE ? 360 : 640) / Math.max(w, h)); this.rt.setSize(Math.max(2, w * k | 0), Math.max(2, h * k | 0));
      const c = this.cam, Y = -1, dir = new T.Vector3(); cam.getWorldDirection(dir);
      c.position.set(cam.position.x, 2 * Y - cam.position.y, cam.position.z); c.up.set(0, 1, 0).applyQuaternion(cam.quaternion); c.up.y *= -1;
      c.lookAt(c.position.x + dir.x, c.position.y - dir.y, c.position.z + dir.z); c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix);
      this.mat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
      // ตัดส่วนที่อยู่ใต้ผิวน้ำด้วยระนาบ near แบบเฉียง
      const pl = new T.Plane(new T.Vector3(0, 1, 0), -Y).applyMatrix4(c.matrixWorldInverse), cp = new T.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = c.projectionMatrix.elements;
      const q = new T.Vector4((Math.sign(cp.x) + P[8]) / P[0], (Math.sign(cp.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); cp.multiplyScalar(2 / cp.dot(q)); P[2] = cp.x; P[6] = cp.y; P[10] = cp.z + 1; P[14] = cp.w;
      const hid = scene.children.filter(o => o !== map && !o.isLight && o.visible); hid.forEach(o => { o.visible = false; }); water.visible = false; map.userData.swap(true);
      const au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); r.render(scene, c); r.setRenderTarget(null); r.shadowMap.autoUpdate = au;
      hid.forEach(o => { o.visible = true; }); water.visible = true; map.userData.swap(false);
    }
  }

  // Ambient occlusion บนพื้น: อบระยะห่างจากฐานเคาน์เตอร์ลงเท็กซ์เจอร์ครั้งเดียวตอนสร้างสนาม
  function floorAO(map, st) {
    const W = map.grid[0].length, H = map.grid.length, N = 12, w = W * N, h = H * N, d = new Uint8Array(w * h * 4);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = (i + 0.5) / N - 0.5, z = (j + 0.5) / N - 0.5; let o = 1;
      if (map.grid[Math.round(z)][Math.round(x)] === '~') { d[(j * w + i) * 4 + 3] = 0; continue; }
      for (const s of st) { const e = Math.hypot(Math.max(0, Math.abs(x - s.x) - 0.47), Math.max(0, Math.abs(z - s.z) - 0.47)); if (e < 0.75) o *= 1 - 0.5 * (1 - e / 0.75) ** 2.4; }
      d[(j * w + i) * 4 + 3] = (1 - o) * 255;
    }
    const tx = new T.DataTexture(d, w, h); tx.minFilter = tx.magFilter = T.LinearFilter; tx.needsUpdate = true;
    const m = new T.Mesh(new T.PlaneGeometry(W, H).rotateX(-Math.PI / 2), new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { m: { value: tx } }, vertexShader: 'varying vec2 v;void main(){v=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 v;uniform sampler2D m;void main(){gl_FragColor=vec4(.10,.05,.14,texture2D(m,v).a);}',
    }));
    m.position.set((W - 1) / 2, 0.012, (H - 1) / 2); m.renderOrder = 1; m.userData.free = tx; return m;
  }
  // ไอน้ำบนอาหารร้อน: ปล่อยหนึ่งสายที่ position [x, y, z] เรียกซ้ำตามจังหวะเอง (ภาชนะน้ำซุปกับเข่งไอหนากว่า)
  const STEAMY = ['tomyum', 'clearsoup', 'ramen', 'redcurry', 'greencurry', 'steamegg', 'baopork', 'hakao'], rr = n => (Math.random() - 0.5) * n;
  const steamy = dish => STEAMY.includes(dish) ? 2 : 1;
  function createSteamEffect(fx, [x, y, z], { a = 0.42, rich = 1 } = {}) { for (let i = 0; i < rich; i++) fx.add({ x: x + rr(0.25), y, z: z + rr(0.2), vx: rr(0.2), vz: rr(0.08), vy: 0.75 - i * 0.2, s: 0.13 + i * 0.04, grow: 2.6, c: i ? '#fff4e2' : '#ffffff', a: a * (i ? 0.6 : 1), life: 1.1 + i * 0.5, shape: 'puff', vr: 0.6 }); }
  Object.assign(CP, { createSteamEffect, steamy, Soft, Mirror, floorAO });
}
