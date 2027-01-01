// ภาพของอุปสรรคประจำด่าน (จังหวะและแรงอยู่ที่ CP.hazard ใน js/sim.js ค่าปรับอยู่ที่ hazard ใน js/data.js)
globalThis.CP = globalThis.CP || {};
{
  const T = globalThis.THREE, still = matchMedia('(prefers-reduced-motion: reduce)');
  const NOISE = `float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`;
  const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
  const VS = 'varying vec3 w; varying vec2 vUv; void main(){ vUv=uv; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }';
  const sheet = (uni, body) => new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: uni, vertexShader: VS, fragmentShader: `varying vec3 w; varying vec2 vUv; ${Object.keys(uni).map(k => 'uniform float ' + k + ';').join('')} ${NOISE} void main(){ ${body} ${END} }` });
  const floor = (mat, y, wide = 30, deep = 18) => { const m = new T.Mesh(new T.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2), mat); m.position.set(8, y, 6); m.renderOrder = 2; m.visible = false; return m; };
  const U = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));

  // เม็ดฝนหรือเกล็ดหิมะตามลม: เส้นสั้นๆ ขยับในเชเดอร์ ไม่กินซีพียู
  function streaks(n, c, len) {
    const p = new Float32Array(n * 6), e = new Float32Array(n * 2), g = new T.BufferGeometry();
    for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); for (const k of [0, 1]) { p.set([x, y, z], (i * 2 + k) * 3); e[i * 2 + k] = k; } }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('e', new T.BufferAttribute(e, 1));
    const m = new T.LineSegments(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U({ t: 0, k: 0, len }), v: { value: new T.Vector3(0, -1, 0) }, col: { value: new T.Color(c) } },
      vertexShader: 'attribute float e; uniform float t,len; uniform vec3 v; varying float a; void main(){ vec3 B=vec3(34.,11.,26.); vec3 p=mod(position*B+v*t*(.8+.4*fract(position.x*91.)),B)-vec3(9.,.0,8.); a=e; p-=normalize(v)*len*e; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
      fragmentShader: 'uniform vec3 col; uniform float k; varying float a; void main(){ gl_FragColor=vec4(col,k*(1.-a)*.85); }' }));
    m.frustumCulled = false; m.renderOrder = 4; m.visible = false; return m;
  }

  const MAKE = {
    // คลื่นซัดขึ้นหาด: แผ่นน้ำไล่ขึ้นแล้วไหลกลับ ทิ้งรอยเปียกไว้
    swash(g) {
      const u = U({ t: 0, front: 20, wet: 20, dry: 0 }), m = floor(sheet(u, `float e=n2(vec2(w.x*.7,t*.35))*1.1+n2(vec2(w.x*2.3,t*.8))*.35-.7, d=w.z-front-e, q=w.z-wet-e;
        float far=1.-smoothstep(12.4,14.5,w.z), side=smoothstep(-6.,-1.,w.x)*(1.-smoothstep(17.,22.,w.x));
        float lace=smoothstep(.52,.6,n2(w.xz*2.6+vec2(0.,t*1.4)))*(1.-smoothstep(.6,4.,d)), foam=max(smoothstep(0.,.08,d)*(1.-smoothstep(.22,.75,d)),lace*step(0.,d));
        float body=smoothstep(0.,1.6,d)*.62; vec3 c=mix(vec3(.36,.86,.86),vec3(.06,.5,.62),smoothstep(.5,6.,d)); c=mix(c,vec3(1.),clamp(foam,0.,1.));
        float a=max(body,foam*.95)*step(0.,d); float damp=smoothstep(0.,.5,q)*dry*.24; c=mix(vec3(.12,.07,.03),c,step(.01,a)); gl_FragColor=vec4(c,max(a,damp)*far*side);`), 0.055); g.add(m);
      return (h, dt, v) => {
        const a = h && h.k > 0 ? h.front : 20; u.front.value = a; if (a < u.wet.value) u.wet.value = a; u.dry.value = h && h.u > 0 ? 1 : Math.max(0, u.dry.value - dt * 0.16); if (!u.dry.value) u.wet.value = 20;
        m.visible = u.dry.value > 0 || a < 20;
        if (h && h.u > 0 && a < 12) for (let i = 0; i < 2; i++) if (Math.random() < dt * 40) v.fx.burst(2, { x: Math.random() * 17, y: 0.1, z: a + Math.random() * 0.6, s: 0.1, c: ['#ffffff', '#d5fbff'], a: 0.95, g: 8, life: 0.55, shape: 'puff' }, 1.2, 2.4);
        return h && h.u <= 0 ? h.warn * 0.06 : 0;
      };
    },
    // ฝนเทลงตลาดน้ำ: เม็ดฝน วงน้ำบนไม้ และพื้นเปียกเข้มขึ้น
    rain(g) {
      const r = streaks(CP.LITE ? 900 : 1900, '#dff2ff', 0.55), u = U({ t: 0, k: 0 }), m = floor(sheet(u, `vec2 p=w.xz*1.9; float s=0.; for(int i=0;i<2;i++){ p+=float(i)*7.3; vec2 c=floor(p),f=fract(p)-.5; float h=h2(c+float(i)*3.1),z=fract(t*1.3+h),d=length(f-(vec2(h2(c+9.),h2(c+4.))-.5)*.4); s+=smoothstep(.05,0.,abs(d-z*.42))*(1.-z); }
        float pud=smoothstep(.45,.75,n2(w.xz*.55+3.)); float in_=step(-.6,w.x)*step(w.x,16.6)*step(-.6,w.z)*step(w.z,10.6); vec3 c=mix(vec3(.05,.07,.12),vec3(.75,.9,1.),clamp(s+pud*.18,0.,1.)); gl_FragColor=vec4(c,k*in_*clamp(.24+pud*.14+s*.6,0.,1.));`), 0.05); g.add(r, m);
      r.material.uniforms.v.value.set(-2.5, -19, 0);
      return (h, dt) => { const k = u.k.value += ((h ? Math.max(h.warn * 0.25 * (h.k > 0 ? 0 : 1), h.k) : 0) - u.k.value) * Math.min(1, dt * 3); m.visible = r.visible = k > 0.01; r.material.uniforms.k.value = k * 0.8; return k * 0.45; };
    },
    // พายุหิมะ: เกล็ดหิมะปลิวขวางจอ ทัศนวิสัยแคบลง
    wind(g) {
      const r = streaks(CP.LITE ? 900 : 1900, '#ffffff', 0.75); g.add(r); let k = 0, near = 0, far = 0;
      return (h, dt, v) => { const F = v.scene.fog; if (!near) { near = F.near; far = F.far; } k += ((h ? Math.max(h.warn * 0.3, h.k) : 0) - k) * Math.min(1, dt * 3); r.visible = k > 0.01; r.material.uniforms.k.value = k; if (h) r.material.uniforms.v.value.set(h.dir * 17, -3, 2); F.near = near - k * (near - 8); F.far = far - k * (far - 53); return k * 0.3; };
    },
    // น้ำแข็งแตก: รอยร้าวลามก่อน แล้วยุบเป็นหลุมน้ำ มีก้อนน้ำแข็งลอย
    holes(g) {
      const cells = Array.from({ length: 6 }, (_, i) => {
        const u = U({ t: 0, grow: 0, open: 0, id: i * 3.7 }), m = new T.Mesh(new T.PlaneGeometry(1.9, 1.9).rotateX(-Math.PI / 2), sheet(u, `vec2 p=(vUv-.5)*1.9; float r=length(p),a=atan(p.y,p.x),j=n2(vec2(a*1.6+id,id))*.16+n2(vec2(a*4.+id,2.))*.08;
          float br=abs(sin(a*2.5+id+n2(p*4.+id)*1.6)), line=(1.-smoothstep(.0,.035/max(r,.12),br*.35))*step(r,grow*.86); float cir=(1.-smoothstep(.0,.03,abs(r-.32-j*.6)))*step(.45,grow)+(1.-smoothstep(.0,.025,abs(r-.56-j)))*step(.75,grow);
          float R=(.52+j)*open, hole=1.-smoothstep(R-.02,R,r), rim=hole*smoothstep(R-.15,R-.09,r)*step(p.y,.95); vec3 deep=mix(vec3(.01,.1,.2),vec3(.03,.3,.42),n2(p*3.+t*.5));
          vec3 c=mix(vec3(.1,.35,.55),deep,hole); c=mix(c,vec3(.62,.88,.97),rim); float al=max(clamp(line+cir,0.,1.)*.8,hole); gl_FragColor=vec4(c,al);`)); m.renderOrder = 2; m.visible = false; g.add(m);
        const b = new CP.Builder().as('ice'); for (let q = 0; q < 4; q++) { const a = q * 1.7 + i; b.box('#e8f9ff', Math.cos(a) * 0.23, 0, Math.sin(a) * 0.23, 0.2 - q * 0.02, 0.07, 0.16, 0.02, [0, a, 0]); }
        const ice = new T.Mesh(b.geo(), CP.solid); ice.visible = false; g.add(ice); return { u, m, ice, was: 0 };
      });
      return (h, dt, v, w) => {
        const L = h ? CP.holes(w).all : [];
        cells.forEach((c, i) => {
          const p = L[i]; c.m.visible = !!p; if (!p) { c.ice.visible = false; c.was = 0; return; } c.m.position.set(p[0], 0.045, p[1]); c.u.grow.value = Math.min(1, h.warn * 1.05); const o = c.u.open.value = Math.min(1, h.k * 1.6);
          c.ice.visible = o > 0.6; c.ice.position.set(p[0], 0.05 + Math.sin(v.t * 2 + i) * 0.02, p[1]); c.ice.rotation.set(Math.sin(v.t * 1.4 + i) * 0.12, v.t * 0.15 + i, Math.cos(v.t * 1.7 + i) * 0.12);
          if (o > 0.6 && !c.was) { c.was = 1; v.fx.burst(12, { x: p[0], y: 0.2, z: p[1], s: 0.12, c: ['#ffffff', '#9fe0f5'], a: 1, g: 9, life: 0.8, shape: 'puff' }, 2.2, 3.6); }
          else if (h.k <= 0 && Math.random() < dt * 5 * h.warn) v.fx.burst(1, { x: p[0] + Math.random() - 0.5, y: 0.1, z: p[1] + Math.random() - 0.5, s: 0.06, c: '#ffffff', a: 0.9, g: 6, life: 0.4 }, 0.6, 1.4);
        }); return 0;
      };
    },
    // นกนางนวล: บินวนเหนือของที่หมายตา โฉบลงมา แล้วคาบหนี
    gull(g) {
      const birds = [0, 1].map(() => {
        const b = new CP.Builder().as('cloth'), o = new T.Group(), wings = [];
        b.ball('#ffffff', 0, 0, 0, 0.2, 0.18, 0.36); b.ball('#ffffff', 0, 0.14, 0.34, 0.15, 0.15, 0.16); b.ball('#cfd6de', 0, 0.04, -0.38, 0.14, 0.04, 0.2); b.as('gloss').ball('#ff9a2e', 0, 0.1, 0.53, 0.045, 0.04, 0.12); for (const s of [-1, 1]) { b.ball('#1c1a22', s * 0.1, 0.19, 0.43, 0.028); b.ball('#ff9a2e', s * 0.08, -0.2, -0.02, 0.03, 0.08, 0.05); }
        o.add(new T.Mesh(b.geo(), CP.solid));
        for (const s of [-1, 1]) { const q = new CP.Builder().as('cloth'); q.ball('#b9c4d0', s * 0.32, 0, 0, 0.36, 0.035, 0.17); q.ball('#b9c4d0', s * 0.72, 0.01, -0.06, 0.28, 0.025, 0.11, [0, s * 0.35, 0]); q.ball('#33363f', s * 0.93, 0.01, -0.13, 0.12, 0.022, 0.06, [0, s * 0.5, 0]); const m = new T.Mesh(q.geo(), CP.solid); m.position.set(s * 0.12, 0.08, 0.02); wings.push(m); o.add(m); }
        o.traverse(m => { m.castShadow = true; }); const loot = CP.makeFood('ing:shrimp:raw'); loot.position.set(0, -0.36, 0.2); loot.scale.setScalar(0.9); loot.visible = false; o.add(loot); o.scale.setScalar(1.25); o.visible = false;
        const aim = new T.Mesh(new T.RingGeometry(0.46, 0.58, 36).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff4a35', transparent: true, depthTest: false, toneMapped: false })); aim.renderOrder = 6; aim.visible = false; g.add(o, aim); return { o, wings, loot, aim };
      }), V = new T.Vector3(), P = new T.Vector3();
      return (h, dt, v, w) => {
        const L = h && w.prey || []; birds.forEach((b, i) => {
          const q = L[i]; b.o.visible = !!q; b.aim.visible = !!q && !q.done && h.u < 0.5; if (!q) return; const s = q.x < 8 ? -1 : 1, a = v.t * 2.2 + i * 3, up = q.done ? Math.max(0, h.u - 0.5) : 0, top = V.set(q.x + Math.cos(a) * 2.3, 4.6 - h.warn * 1.2, q.z + Math.sin(a) * 1.7);
          const dive = h.u > 0 && h.u < 0.5 ? h.u / 0.5 : 0; if (dive) top.lerp(P.set(q.x, 1.25, q.z), dive * dive * (3 - 2 * dive)); else if (h.u >= 0.5) top.set(q.x + s * up * up * 3.4, 1.25 + up * 2.6, q.z - up * 2.4);
          b.o.position.lerp(top, b.live ? Math.min(1, dt * 14) : 1); b.live = 1; P.copy(top).sub(b.px || (b.px = top.clone())); if (P.lengthSq() > 1e-6) b.o.rotation.y = Math.atan2(P.x, P.z); b.px.copy(top); b.o.rotation.z = h.u > 0 ? 0 : -0.3; b.o.rotation.x = dive ? 0.5 : 0;
          const f = Math.sin(v.t * (h.u >= 0.5 ? 26 : 9) + i) * (dive ? 0.15 : 0.55); b.wings[0].rotation.z = -f; b.wings[1].rotation.z = f; b.loot.visible = q.done === 1; b.aim.position.set(q.x, 0.95, q.z); b.aim.scale.setScalar(1 + (1 - h.warn) * 0.8 + Math.sin(v.t * 9) * 0.06);
        }); if (!h) birds.forEach(b => { b.live = 0; b.px = null; }); return 0;
      };
    },
    // พลุยิง: ท่อพลุวางบนจุด วงแดงเตือนก่อน แล้วระเบิดเป็นดอกพลุ ใครอยู่ในวงโดนดีด
    fireworks(g) {
      const cells = Array.from({ length: 6 }, (_, i) => {
        const flat = new T.MeshBasicMaterial({ color: '#ff3b2f', transparent: true, depthTest: false, toneMapped: false });
        const ring = new T.Mesh(new T.RingGeometry(0.74, 0.88, 40).rotateX(-Math.PI / 2), flat); ring.renderOrder = 6; ring.visible = false;
        const disc = new T.Mesh(new T.CircleGeometry(0.74, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff6a3a', transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false })); disc.renderOrder = 5; disc.visible = false;
        const b = new CP.Builder().as('cloth'); b.cyl('#d8321a', 0, 0.17, 0, 0.1, 0.13, 0.34); b.cyl('#f6c230', 0, 0.4, 0, 0.08, 0.08, 0.12); b.as('gloss').cyl('#5a2a1a', 0, 0.48, 0, 0.05, 0.05, 0.05, undefined, 8);
        const tube = new T.Mesh(b.geo(), CP.solid); tube.traverse(m => { m.castShadow = true; }); tube.visible = false;
        g.add(ring, disc, tube); return { ring, flat, disc, tube, n: -1, was: 0 };
      });
      const COL = [['#ffd23a', '#ff6a2a'], ['#6fe3ff', '#3a8bff'], ['#ff7fb0', '#ff3a6a'], ['#9cff6a', '#3ad17a'], ['#ffffff', '#ffd23a']];
      return (h, dt, v, w) => {
        const L = h && w && CP.blast ? CP.blast(w).all : [];
        cells.forEach((c, i) => {
          const p = L[i]; c.ring.visible = c.disc.visible = !!p; c.tube.visible = !!p; if (!p) { c.was = 0; return; }
          const [x, z] = p, hot = h.k > 0; c.ring.position.set(x, 0.06, z); c.disc.position.set(x, 0.05, z); c.tube.position.set(x, 0, z);
          c.ring.scale.setScalar((1 - h.warn) * 0.9 + Math.sin(v.t * 10 + i) * 0.06); c.flat.opacity = hot ? Math.min(1, h.k * 3) : 0.35 + 0.65 * h.warn; c.disc.material.opacity = hot ? 0.5 * h.k : 0.1 + 0.14 * (1 - h.warn);
          c.tube.scale.y = 1 + Math.sin(v.t * 8 + i) * 0.04 * h.warn;
          if (hot && c.was !== h.n) {
            c.was = h.n; const [a, b] = COL[h.n % COL.length];
            v.fx.burst(40, { x, y: 1.7, z, s: 0.16, c: [a, b, '#ffffff'], a: 1, g: 5, life: 1.1, shape: 'puff' }, 4.5, 7);
            v.fx.burst(14, { x, y: 0.3, z, s: 0.2, c: ['#fff3c4', '#ffb347'], a: 0.9, g: 2, life: 0.6, shape: 'puff' }, 1.5, 2.5);
            if (v.shake !== undefined) v.shake = Math.min(1, (v.shake || 0) + 0.25);
          } else if (!hot) c.was = 0;
        });
        return h && h.k > 0 ? 0.12 : 0;
      };
    },
    // ไฟดับ: มืดทั้งตลาด เหลือแสงรอบตัวผู้เล่นและเตาที่ติดไฟ วาดบนจอก่อนป้ายต่างๆ
    dark() {
      const c = document.createElement('canvas'), g = c.getContext('2d'); let k = 0;
      return (h, dt, v, w) => {
        const flick = still.matches ? 0.25 : (Math.sin(v.t * 31) + Math.sin(v.t * 47) > 0.7 ? 0.55 : 0.08), to = !h ? 0 : h.k > 0 ? 1 : h.warn > 0.45 ? flick * h.warn : 0; k += (to - k) * Math.min(1, dt * (h && h.k > 0 ? 9 : 14)); if (k < 0.01 || !w) return 0;
        const q = 5, W = c.width = Math.ceil(v.w / q), H = c.height = Math.ceil(v.h / q); g.fillStyle = `rgba(7,8,30,${0.84 * k})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out';
        const lamp = (x, y, z, r, a) => { const [px, py] = v.project(x, y, z), [ex] = v.project(x + r, y, z), [ez] = v.project(x, y, z + r), R = Math.max(4, Math.hypot(ex - px, ez - px) / q), G = g.createRadialGradient(px / q, py / q, 0, px / q, py / q, R); G.addColorStop(0, `rgba(0,0,0,${a})`); G.addColorStop(0.45, `rgba(0,0,0,${a * 0.75})`); G.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = G; g.fillRect(px / q - R, py / q - R, R * 2, R * 2); };
        w.players.forEach(p => p.gone > 0 || lamp(p.x, 0.6, p.z, 2.5, 0.95)); w.st.forEach(s => { if (s.type === 'cook') lamp(s.x, 0.9, s.z, s.dish ? 2 + Math.sin(v.t * 11 + s.z) * 0.12 : 1, s.dish ? 0.95 : 0.6); else if (s.type === 'deliver') lamp(s.x, 0.8, s.z, 1.3, 0.75); });
        g.globalCompositeOperation = 'source-over'; v.g.imageSmoothingEnabled = true; v.g.drawImage(c, 0, 0, v.w, v.h);
        for (const s of w.st) if (s.type === 'cook' && s.dish) v.fx.put(s.x, 0.95, s.z, 1.5, '#ff9a3a', 0.35 * k); return 0;
      };
    },
  };
  // คืนตัวอัปเดตของด่านนั้น: update(world หรือ null, dt, view) → ฟ้าครึ้มแค่ไหน 0-1
  CP.makeHazard = map => {
    const g = new T.Group(), H = map.hazard, f = H && MAKE[H.type] ? MAKE[H.type](g) : null, mats = []; g.traverse(o => { if (o.material && o.material.uniforms && o.material.uniforms.t) mats.push(o.material.uniforms.t); });
    return { g, update(w, dt, v) { if (!f) return 0; const h = w ? CP.hazard(w) : null; for (const u of mats) u.value = v.t % 600; return f(h, dt, v, w); }, dispose() { g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== CP.solid) o.material.dispose(); }); } };
  };
}
