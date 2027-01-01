// ความสมจริงของฉากร้าน: พื้นผิว PBR ที่สร้างบน GPU, เงานุ่มตามระยะ, ท้องฟ้า, หญ้ากับใบไม้เป็นใบจริง,
// พื้นขัดเงาที่สะท้อนของในร้าน และขั้นแต่งภาพท้ายสุด (เงาซอก แสงฟุ้ง เพิ่มความคม) ไม่มีไฟล์ภาพเพิ่ม
globalThis.CP = globalThis.CP || {};
{
  const T = THREE, C = new T.Color(), PI = Math.PI, SUN = CP.SUN = new T.Vector3(-0.52, 0.62, 0.62).normalize();
  const quad = new T.Mesh(new T.BufferGeometry(), null), flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); quad.frustumCulled = false;
  const pass = (u, f, o) => new T.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 v;\n' + f, depthTest: false, depthWrite: false, toneMapped: false, ...o });
  const draw = (r, m, rt) => { quad.material = m; r.setRenderTarget(rt); r.render(quad, flat); };

  /* ---------- พื้นผิว 12 แบบ ต่อกันได้ไม่มีรอย: ชุดสี (rgb + ความหยาบ) กับชุดผิว (normal + ความสูง) ---------- */
  const N = 512, LAYERS = 12; let tex = null;
  const MAKE = `uniform float L; uniform float both;
    float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    float n2(vec2 u,vec2 f){ vec2 p=u*f,i=floor(p),t=fract(p); t=t*t*t*(t*(t*6.-15.)+10.); return mix(mix(h1(mod(i,f)),h1(mod(i+vec2(1,0),f)),t.x),mix(h1(mod(i+vec2(0,1),f)),h1(mod(i+vec2(1,1),f)),t.x),t.y); }
    float fb(vec2 u,vec2 f){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n2(u+float(i)*.137,f); f*=2.; a*=.5; } return s; }
    vec3 vo(vec2 u,float f){ vec2 p=u*f,i=floor(p),t=fract(p); vec3 b=vec3(9.); for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 g=vec2(x,y),c=mod(i+g,f),o=vec2(h1(c),h1(c+71.)); float d=length(g+o-t); if(d<b.x) b=vec3(d,b.x,h1(c+13.)); else if(d<b.y) b.y=d; } return b; }
    void surf(vec2 u,out vec3 c,out float h,out float r){
      int k=int(L+.5); c=vec3(1.); h=.5; r=.5;
      if(k==0){ float w=fb(u,vec2(2,5)),g=n2(u+vec2(0.,w*.09),vec2(3,26)),f=n2(u,vec2(9,170)),p=smoothstep(.7,.92,n2(u+.3,vec2(18,230)))*smoothstep(.3,.6,g+.2); float k2=smoothstep(.2,.85,g); c=mix(vec3(.66,.56,.47),vec3(1.16,1.12,1.06),k2)*(.88+.2*f)*(1.-.32*p)*(.78+.42*w); h=.55+.18*g-.4*p+.12*f; r=.42+.12*f+.3*p-.08*g; }
      else if(k==1){ float a=fb(u,vec2(5)),b=fb(u+.4,vec2(26)),d=fb(u+.7,vec2(2)); c=vec3(.9+.16*d)*(.96+.08*a); c*=mix(vec3(1.),vec3(.97,.95,.92),d); h=a*.6+b*.4; r=.5+.06*(b-.5); }
      else if(k==2){ float a=fb(u,vec2(7)),b=n2(u,vec2(90)),d=smoothstep(.72,.8,n2(u+.2,vec2(38))); c=vec3(.72+.42*a)*(.9+.2*b)*(1.-.3*d); c*=mix(vec3(1.05,.98,.94),vec3(.95,1.,1.04),n2(u,vec2(4))); h=a*.5+b*.35-d*.5; r=.5+.05*b; }
      else if(k==3){ vec2 q=u+.09*vec2(fb(u,vec2(3)),fb(u+.5,vec2(3))); float a=abs(fb(q,vec2(3))*2.-.98),b=abs(fb(q+.31,vec2(7))*2.-.98),v=smoothstep(.09,0.,a)*.8+smoothstep(.05,0.,b)*.35,m=fb(u+.2,vec2(2)); c=mix(vec3(1.05,1.04,1.02),vec3(.62,.62,.66),clamp(v,0.,1.))*(.9+.18*m); h=.5; r=.5+.25*v+.12*n2(u,vec2(30)); }
      else if(k==4){ float a=fb(u,vec2(4)),b=n2(u,vec2(110)),d=n2(u+.4,vec2(150,60)); c=mix(vec3(.5,.55,.36),vec3(1.25,1.18,.9),b*.45+d*.3+a*.4); h=b*.6+d*.4; r=.5; }
      else if(k==5){ float a=fb(u,vec2(5)),b=fb(u+.3,vec2(40)); vec3 q=vo(u,22.); float s=step(.66,q.z)*smoothstep(.42,.3,q.x); c=mix(vec3(.62,.55,.5),vec3(1.2,1.15,1.1),a*.7+b*.4); c=mix(c,vec3(1.25,1.3,1.35)*(.6+.6*q.z),s*.75); h=a*.45+b*.3+s*(.42-q.x)*1.3; r=.5-.1*s; }
      else if(k==6){ vec3 q=vo(u,74.); float a=fb(u,vec2(3)); c=vec3(.55+.75*q.z*q.z)*(.8+.35*a); h=smoothstep(.7,.1,q.x)*(.5+.5*q.z); r=.5; }
      else if(k==7){ float a=fb(u,vec2(4)),b=fb(u+.6,vec2(28)),e=smoothstep(.62,.8,n2(u,vec2(48))); c=vec3(.8+.32*a)*(.93+.14*b)*(1.-.16*e); c*=mix(vec3(1.),vec3(1.03,.99,.93),n2(u,vec2(3))); h=a*.4+b*.5-e*.45; r=.5+.1*(b-.5); }
      else if(k==8){ vec2 p=u*32.; float o=mod(floor(p.x)+floor(p.y),2.); vec2 q=abs(fract(p)-.5); float a=o>.5?1.-q.x*1.9:1.-q.y*1.9, t=n2(u,vec2(120)); h=a*.8+t*.2; c=vec3(.72+.34*a)*(.9+.2*n2(u,vec2(6))); r=.5; }
      else if(k==9){ float w=fb(u,vec2(2,4)),g=n2(u+vec2(0.,w*.2),vec2(5,18)),f=fb(u,vec2(8,40)); float z=abs(g*2.-1.); c=mix(vec3(.42,.38,.35),vec3(1.2,1.1,1.),z*.8+f*.3); h=z*.75+f*.25; r=.5; }
      else if(k==10){ vec2 p=u*vec2(6.,7.); float w=floor(p.y); p.x+=.5*mod(w,2.); vec2 q=fract(p); float id=h1(vec2(mod(floor(p.x),6.),w)),e=smoothstep(.0,.07,q.x)*smoothstep(1.,.93,q.x),t=fb(u,vec2(24)); h=(1.-q.y)*.6*e+sin(q.x*3.14)*.28+t*.08; c=vec3(.7+.5*id)*(.86+.26*t)*mix(.45,1.,e*smoothstep(1.,.84,q.y)); r=.5+.1*t; }
      else { vec2 p=u*vec2(4.,4.); float w=floor(p.y); p.x+=.5*mod(w,2.); vec2 q=abs(fract(p)-.5); float g=smoothstep(.485,.46,max(q.x,q.y)),id=h1(vec2(mod(floor(p.x),4.),w)),t=fb(u,vec2(30)); h=g*.7+t*.3; c=vec3(.8+.26*id)*(.86+.28*t)*mix(.42,1.,g); r=.5+.08*t; }
    }
    void main(){ vec3 c,c2; float h,r,a,b,r2; surf(v,c,h,r); if(both<.5){ gl_FragColor=vec4(sqrt(clamp(c*.5,0.,1.)),r); return; }
      float e=1./${N}.; surf(v+vec2(e,0.),c2,a,r2); surf(v+vec2(0.,e),c2,b,r2); vec3 n=normalize(vec3((h-a)*7.,(h-b)*7.,1.)); gl_FragColor=vec4(n*.5+.5,h); }`;
  function textures(r) {
    if (tex) return tex; const u = { L: { value: 0 }, both: { value: 0 } }, m = pass(u, MAKE), rt = new T.WebGLRenderTarget(N, N, { depthBuffer: false }), keep = r.getRenderTarget(), out = [];
    for (let b = 0; b < 2; b++) { const data = new Uint8Array(N * N * 4 * LAYERS); u.both.value = b; for (let i = 0; i < LAYERS; i++) { u.L.value = i; draw(r, m, rt); r.readRenderTargetPixels(rt, 0, 0, N, N, data.subarray(i * N * N * 4, (i + 1) * N * N * 4)); }
      const t = new T.DataArrayTexture(data, N, N, LAYERS); t.format = T.RGBAFormat; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(sharp, r.capabilities.getMaxAnisotropy()); t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; out.push(t); }
    r.setRenderTarget(keep); rt.dispose(); m.dispose(); return tex = out;
  }

  /* ---------- เงานุ่มตามระยะ (PCSS): ชิดของคม ห่างของฟุ้ง ---------- */
  const SHADE = () => T.ShaderChunk.shadowmap_pars_fragment.replace('float getShadow(', 'float getShadowHard(') + `
    #define PB ${CP.LITE ? 4 : 8}
    #define PN ${CP.LITE ? 8 : 20}
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    float getShadow( sampler2D map, vec2 size, float bias, float radius, vec4 c ){
      vec3 s=c.xyz/c.w; s.z+=bias; if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.) return 1.;
      float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832, k=size.x/2048., b=0., n=0.; vec2 e=1./size;
      for(int i=0;i<PB;i++){ float f=sqrt((float(i)+.5)/float(PB)),t=float(i)*2.39996+a; float d=unpackRGBAToDepth(texture2D(map,s.xy+vec2(cos(t),sin(t))*f*11.*k*e)); if(d<s.z){ b+=d; n++; } }
      if(n<.5) return 1.; if(n>float(PB)-.5&&(s.z-b/n)*105.<4.) return 0.; float w=clamp((s.z-b/n)*105.,.8,11.)*k, o=0.;
      for(int i=0;i<PN;i++){ float f=sqrt((float(i)+.5)/float(PN)),t=float(i)*2.39996+a; o+=step(s.z,unpackRGBAToDepth(texture2D(map,s.xy+vec2(cos(t),sin(t))*f*w*e))); }
      return o/float(PN);
    }
    #endif`;
  const soft = s => { s.fragmentShader = s.fragmentShader.replace('#include <shadowmap_pars_fragment>', SHADE()); };

  /* ---------- วัสดุหลักของร้าน ---------- */
  const room = { value: 0 }, mir = { on: { value: 0 }, tex: { value: null }, mat: { value: new T.Matrix4() } }, clock = { value: 0 };
  const grain = { value: 1 }; let real = null, sharp = 16;
  // ความละเอียดของลายผิวตามระดับภาพ: ลายไม้กับกระเบื้องกินแรงการ์ดจอมากที่สุดในครัว
  function tune(r, q) {
    sharp = [16, 4, 2, 1, 1][q]; grain.value = [1, 1, 1, 0.7, 0][q]; const x = r.extensions.get('EXT_texture_filter_anisotropic'), gl = r.getContext(); if (!x || !tex) return;
    for (const t of tex) { t.anisotropy = Math.min(sharp, r.capabilities.getMaxAnisotropy()); const h = r.properties.get(t).__webglTexture; if (!h) continue; r.state.bindTexture(gl.TEXTURE_2D_ARRAY, h); gl.texParameterf(gl.TEXTURE_2D_ARRAY, x.TEXTURE_MAX_ANISOTROPY_EXT, t.anisotropy); }
    r.state.unbindTexture();
  }
  function material(r) {
    if (real) return real; const [ta, tn] = textures(r); real = new T.MeshStandardMaterial({ vertexColors: true });
    real.onBeforeCompile = s => {
      soft(s); Object.assign(s.uniforms, { uA: { value: ta }, uN: { value: tn }, uDetail: grain, uRoom: room, uMirOn: mir.on, uMir: mir.tex, uMirMat: mir.mat, uTime: clock });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMat; varying vec4 vMat; varying vec3 vP,vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat=aMat; vP=position; vN=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <color_pars_fragment>', `#include <color_pars_fragment>
        varying vec4 vMat; varying vec3 vP,vN; uniform highp sampler2DArray uA,uN; uniform float uDetail,uMirOn,uTime,uRoom; uniform sampler2D uMir; uniform mat4 uMirMat;
        float hh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
        vec3 fT,fB; vec2 fN; vec4 fA; int kind; float gapK;
        void surface(){
          kind=int(vMat.z+.5); fT=vec3(1,0,0); fB=vec3(0,0,1); fN=vec2(0.); fA=vec4(1.,1.,1.,.5); gapK=0.; if(uDetail<.5) return;
          vec3 a=abs(vN); int ax=a.y>a.x&&a.y>a.z?1:a.x>a.z?0:2; float L=-1.,S=.5,K=.5,off=0.;
          if(ax==0){ fT=vec3(0,0,1); fB=vec3(0,1,0); } else if(ax==2){ fB=vec3(0,1,0); }
          if(kind>0&&kind<6){ L=0.; S=.62; K=.35; int d=kind>3?kind-4:kind-1; vec3 g=d==0?vec3(1,0,0):d==1?vec3(0,0,1):vec3(0,1,0); if(abs(dot(g,fB))>.5){ vec3 t=fT; fT=fB; fB=t; } off=vMat.w*7.3; }
          else if(kind==17){ L=8.; S=3.2; K=.55; } else if(kind==19||kind==6){ L=7.; S=.6; K=.5; } else if(kind==20){ L=2.; S=1.1; K=.8; off=vMat.w*5.; } else if(kind==21){ L=1.; S=.42; K=.4; }
          else if(kind==7){ L=3.; S=.3; K=.12; off=1.7; } else if(kind==22){ L=3.; S=.36; K=0.; off=vMat.w*3.7; } else if(kind==8){ L=2.; S=.8; K=.35; } else if(kind==23){ L=4.; S=.4; K=.9; } else if(kind==29){ L=5.; S=.4; K=1.1; } else if(kind==24){ L=9.; S=.8; K=1.4; if(ax!=1){ vec3 t=fT; fT=fB; fB=t; } }
          else if(kind==25){ L=6.; S=.7; K=.7; } else if(kind==26){ L=10.; S=.42; K=1.5; } else if(kind==27){ L=11.; S=.62; K=.8; } else if(vMat.y>.3){ L=1.; S=.9; K=.05; }
          if(L<0.) return; vec3 X=dFdx(vP),Y=dFdy(vP); vec2 u=vec2(dot(vP,fT),dot(vP,fB)),dx=vec2(dot(X,fT),dot(X,fB)),dy=vec2(dot(Y,fT),dot(Y,fB)); vec2 gp=vec2(0.);
          if(kind==4||kind==5){ float b=u.y*4.4+.5,i=floor(b),f=fract(b),j=u.x*.42+hh(vec2(i,3.))*7.,ji=floor(j),jf=fract(j),w=fwidth(b)*.6+.012,wj=(fwidth(j)+.002); float e=min(f,1.-f),ej=min(jf,1.-jf); off=hh(vec2(i,ji))*17.; gapK=max(smoothstep(w+.012,w*.3,e),smoothstep(wj+.002,wj*.3,ej))*min(1.,.045/w); gp.y=(f<.5?-1.:1.)*smoothstep(.055,.0,e); fA.rgb*=.86+.26*hh(vec2(ji,i+9.)); }
          if(kind==26) u.y*=1.5;
          vec3 q=vec3(u*S+vec2(off,off*.618),L); vec4 t=textureGrad(uA,q,dx*S,dy*S); vec3 n=vec3(0.,0.,1.); if(uDetail>.9) n=textureGrad(uN,q,dx*S,dy*S).xyz*2.-1.;
          if(uDetail>.9&&(kind==23||kind==29||kind==21||kind==25)){ vec3 m=textureGrad(uA,vec3(u*S*.13+.37,kind==29?1.:L),dx*S*.13,dy*S*.13).rgb; t.rgb*=mix(vec3(1.),m*m*2.6,kind==21?.25:.7); }
          if(kind==0){ fA.a=.38+.3*t.g; fN=n.xy*K; return; } if(kind<4) t.rgb=mix(t.rgb,vec3(.8),.8*smoothstep(.35,.8,dot(vColor,vec3(.2126,.7152,.0722)))); if(kind==4||kind==5) t.rgb=mix(vec3(.72),t.rgb,.6); fA.rgb*=t.rgb*t.rgb*2.; fA.a=t.a; fN=n.xy*K+gp*.5; fA.rgb*=1.-.75*gapK;
        }
        float hit(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }`)
        .replace('#include <color_fragment>', '#include <color_fragment>\nsurface(); { float l=hit(diffuseColor.rgb); diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,kind==28?1.1:.93)*fA.rgb; }')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vMat.x*fA.a*2.+gapK*.4,.04,1.); if(kind==4||kind==5) roughnessFactor*=.62;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMat.y;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(uDetail>.5) normal=normalize(normal+mat3(viewMatrix)*(fT*fN.x+fB*fN.y));')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(kind==28) totalEmissiveRadiance+=diffuseColor.rgb*2.4; if(kind==30) totalEmissiveRadiance+=diffuseColor.rgb*.85;')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          #if NUM_DIR_LIGHTS > 0
          if(kind==9){ float nl=dot(normal,directionalLights[0].direction); reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*vec3(.8,.9,.25)*max(0.,.3-nl)*.22; }
          #endif
          if(uRoom>0.){ // ในห้องแสงฟ้าเข้าได้เฉพาะด้านหน้าที่เปิดโล่ง
            float in3=step(abs(vP.x),8.05)*step(-5.05,vP.z)*step(vP.y,4.5)*step(-.05,vP.y); float o=mix(.5,1.,smoothstep(-5.5,5.,vP.z))*mix(1.,.82,smoothstep(2.5,4.4,vP.y)); o=mix(1.,o,in3*uRoom); reflectedLight.indirectDiffuse*=o; reflectedLight.indirectSpecular*=mix(1.,o,.7); }`)
        .replace('#include <opaque_fragment>', `if(uMirOn>.5&&(kind==4||kind==5||kind==22)&&vN.y>.9&&abs(vP.y)<.08){ // พื้นขัดเงา สะท้อนของจริงในร้าน เบลอตามความหยาบ
            vec4 m=uMirMat*vec4(vP+vec3(fN.x,0.,fN.y)*.12,1.); vec3 R=textureLod(uMir,m.xy/m.w,kind==22?1.2:2.6+gapK*2.).rgb; float f=.045+.955*pow(1.-max(0.,dot(normal,normalize(vViewPosition))),5.); outgoingLight=mix(outgoingLight,R,min(.6,f*(kind==22?3.2:2.4))*(1.-gapK)); }
          #include <opaque_fragment>`);
    };
    return real;
  }

  /* ---------- ท้องฟ้า: อบครั้งเดียวเป็น cube map ต่อฉาก จึงไม่กินแรงตอนเล่น ---------- */
  // top/hor = สีบนฟ้ากับขอบฟ้า, lit/dark = เมฆด้านรับแสงกับด้านเงา, k = [ปริมาณเมฆ, ดาว, ขนาดดวงอาทิตย์/จันทร์, แสงเหนือ], at = ทิศดวงอาทิตย์
  const v3 = (...a) => new T.Vector3(...a), HAZE = '#c3d3df', SKIES = CP.SKIES = {
    shop: { top: [0.1, 0.27, 0.66], hor: [0.68, 0.79, 0.89], gnd: HAZE, lit: [1.32, 1.22, 1.08], dark: [0.5, 0.57, 0.7], sun: [1, 0.78, 0.5], k: [0, 0, 0, 0], at: SUN },
    island: { top: '#1f86d6', hor: '#b9ecf2', lit: '#ffffff', dark: '#a9c9dd', sun: '#fff0c4', k: [-0.07, 0, 0, 0], at: v3(-0.62, 0.5, -0.6) },
    market: { top: '#4f7fb0', hor: '#ffd3a0', lit: '#fff0d6', dark: '#d99a7c', sun: '#ffc877', k: [0.03, 0, 0.035, 0], at: v3(0.42, 0.2, -0.88) },
    festival: { top: '#2c3270', hor: '#ffb477', lit: '#fff0da', dark: '#6a4a7a', sun: '#ffc27a', k: [0.04, 0.55, 0.07, 0], at: v3(0.46, 0.16, -0.87) }, // ตลาดพลุยักษ์: ยามพลบค่ำ โคมแดง กระทงลอยน้ำ
    ice: { top: '#3f97d8', hor: '#dcf1fb', lit: '#ffffff', dark: '#b4d0e6', sun: '#ffffff', k: [-0.02, 0, 0, 0], at: v3(0.6, 0.45, -0.66) },
    sunset: { top: '#5a4a92', hor: '#ffb27e', lit: '#ffd9a6', dark: '#b85f78', sun: '#ffdf9a', k: [0.05, 0.12, 0.06, 0], at: v3(-0.3, 0.13, -0.94) },
    street: { top: '#0f1440', hor: '#5d5aa4', lit: '#8d8ac4', dark: '#2a2c62', sun: '#fff4d8', k: [-0.05, 1, 0.04, 0], at: v3(0.3, 0.24, -0.92) },
    snow: { top: '#2f3d8c', hor: '#c3c6f2', lit: '#f1ecff', dark: '#7f86c4', sun: '#fff0f8', k: [-0.06, 0.7, 0, 1], at: v3(-0.5, 0.4, -0.7) },
  };
  const paint = v => v && v.isVector3 ? v : Array.isArray(v) ? v3(...v) : (C.set(v), v3(C.r, C.g, C.b));
  let sky = null, dome = null;
  function domeOf(id) {
    if (!dome) {
      const U = Object.fromEntries(['top', 'hor', 'gnd', 'lit', 'dark', 'sun', 'at', 'k'].map(k => [k, { value: null }])); dome = new T.Scene();
      dome.add(new T.Mesh(new T.SphereGeometry(10, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: U, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; uniform vec3 top,hor,gnd,lit,dark,sun,at; uniform vec4 k;
        float h(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
        float n(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
        float fb(vec3 p){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*n(p); p=p*2.03+7.1; a*=.5; } return s; }
        float cl(vec3 q){ return smoothstep(.5,.78,fb(q*vec3(3.4,7.5,3.4)+vec3(3.,0.,8.))+k.x+.16*smoothstep(.02,.16,q.y)-.42*smoothstep(.3,.85,q.y)-.02); }
        void main(){ vec3 q=normalize(d),sd=normalize(at); float y=max(q.y,0.),s=max(0.,dot(q,sd));
          vec3 c=mix(hor,top,pow(y,.52));
          if(k.y>0.){ vec3 g=q*95.,i=floor(g); float r=h(i); vec3 o=fract(g)-.5-(vec3(h(i+3.),h(i+5.),h(i+9.))-.5)*.5; c+=vec3(.9,.93,1.)*k.y*step(.965,r)*smoothstep(.17,.02,length(o))*(.35+.65*h(i+17.))*smoothstep(.0,.16,q.y); }
          if(k.w>0.){ float a=atan(q.x,-q.z); for(int j=0;j<3;j++){ float f=float(j),b=.13+.1*f+.07*sin(a*2.3+f*2.)+.05*sin(a*5.1+f*4.), z=q.y-b, ray=.45+.55*n(vec3(a*26.+f*9.,f,1.)); c+=mix(vec3(.2,.95,.62),vec3(.62,.34,.95),smoothstep(0.,.26,z))*ray*smoothstep(-.012,.02,z)*exp(-max(z,0.)*9.)*.5*k.w*smoothstep(1.9,.5,abs(a+.2*f)); } }
          c+=sun*(pow(s,9.)*.16+pow(s,90.)*.32); float a=cl(q)*smoothstep(.0,.05,q.y); if(a>.001){ float b=cl(normalize(q+sd*.07)),t=clamp(.62+(a-b)*.75,0.,1.); c=mix(c,mix(dark,lit,t)+sun*pow(s,14.)*.18,a*.92); }
          if(k.z>0.){ float e=acos(min(1.,s)),b=smoothstep(k.z,k.z*.93,e)*(1.-.45*a); vec3 p=(q-sd)/k.z; c=mix(c,sun*(k.y>.5?.8+.2*smoothstep(.35,.62,fb(p*1.7+4.)):1.4),b); }
          c=mix(c,gnd,smoothstep(.03,-.04,q.y)); gl_FragColor=vec4(c,1.); }` })));
    }
    const o = SKIES[id], U = dome.children[0].material.uniforms; for (const k in U) U[k].value = k === 'k' ? new T.Vector4(...o.k) : paint(k === 'gnd' ? o.gnd || o.hor : o[k]); return dome;
  }
  function bake(r, id, size) { const rt = new T.WebGLCubeRenderTarget(size, { type: T.HalfFloatType }); new T.CubeCamera(0.1, 50, rt).update(r, domeOf(id)); return rt; }
  function skyOf(r) { return sky = sky || { rt: bake(r, 'shop', CP.LITE ? 768 : 1536) }; }
  // ฟ้าของด่าน สีตรงกับหมอกและน้ำไกลที่ไม่ผ่าน tone mapping จึงต่อกันไม่มีรอย
  function mapSky(r, id) { const rt = bake(r, id, CP.LITE ? 768 : 1280); rt.texture.colorSpace = T.SRGBColorSpace; return rt; }
  function envOf(r, id, ground) { const s = domeOf(id), U = s.children[0].material.uniforms, c = paint(ground); U.gnd.value = c; const p = new T.PMREMGenerator(r), e = p.fromScene(s, 0); p.dispose(); return e; }
  function env(r) { const s = domeOf('shop'); s.children[0].material.uniforms.gnd.value = v3(0.21, 0.2, 0.14); const p = new T.PMREMGenerator(r), e = p.fromScene(s, 0); p.dispose(); return e; } // แสงสะท้อนจากพื้นเป็นสีดินกับหญ้า ส่วนฉากหลังเป็นหมอกขอบฟ้า

  /* ---------- ใบไม้: การ์ดใบเล็ก ๆ รอบทรงกลม รับแสงเหมือนพุ่มเดียว ---------- */
  let leafMat = null, leafDepth = null;
  function leafArt() {
    const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); let s = 5; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 26; i++) { const a = i * 2.4 + r(), d = 20 + (i / 26) * 78, x = n / 2 + Math.cos(a) * d, y = n / 2 + Math.sin(a) * d, l = 27 + r() * 12, v = 150 + r() * 95 | 0; g.save(); g.translate(x, y); g.rotate(a + (r() - 0.5) * 1.4); const q = g.createLinearGradient(0, -l / 2, 0, l / 2); q.addColorStop(0, `rgb(${v},${v},${v})`); q.addColorStop(0.5, `rgb(${v * 0.8 | 0},${v * 0.8 | 0},${v * 0.8 | 0})`); q.addColorStop(1, `rgb(${Math.min(255, v * 1.08) | 0},${Math.min(255, v * 1.08) | 0},${v})`); g.fillStyle = q; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * 0.1, -l * 0.62, l, 0); g.quadraticCurveTo(-l * 0.1, l * 0.62, -l, 0); g.fill(); g.strokeStyle = 'rgba(255,255,230,.35)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l * 0.9, 0); g.stroke(); g.restore(); }
    const im = g.getImageData(0, 0, n, n), D = im.data; for (let i = 0; i < D.length; i += 4) if (!D[i + 3]) D[i] = D[i + 1] = D[i + 2] = 150; // สีรอบใบไม่ดำ ขอบจึงสะอาด
    const t = new T.DataTexture(new Uint8Array(D), n, n, T.RGBAFormat); t.colorSpace = T.SRGBColorSpace; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
  }
  function foliage(list, seed = 9) { // list = [x, y, z, rx, ry, rz, สี, จำนวน]
    if (!leafMat) {
      const map = leafArt(); leafMat = new T.MeshStandardMaterial({ map, alphaTest: 0.42, alphaToCoverage: true, side: T.DoubleSide, roughness: 0.62 }); leafDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map, alphaTest: 0.5, side: T.DoubleSide });
      leafMat.onBeforeCompile = s => {
        soft(s); s.uniforms.uTime = clock;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aN; varying float vIn; uniform float uTime;').replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal=normalMatrix*aN.xyz; vIn=aN.w;')
          .replace('#include <project_vertex>', 'vec4 mvPosition=instanceMatrix*vec4(transformed,1.); mvPosition.xz+=sin(uTime*vec2(1.3,1.7)+mvPosition.xz*1.1+transformed.xy*4.)*.018; mvPosition=modelViewMatrix*mvPosition; gl_Position=projectionMatrix*mvPosition;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vIn;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=vIn;').replace('#include <normal_fragment_maps>', 'normal=normalize(vNormal);')
          .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n{ float nl=dot(normal,directionalLights[0].direction); reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*vec3(.85,1.,.2)*(max(0.,.45-nl)*.16); }\n#endif');
      };
    }
    let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, n = list.reduce((a, q) => a + q[7], 0), g = new T.PlaneGeometry(1, 1), nm = new Float32Array(n * 4), m = new T.InstancedMesh(g, leafMat, n), M = new T.Matrix4(), P = new T.Vector3(), D = new T.Vector3(), Q = new T.Quaternion(), Z = new T.Vector3(0, 0, 1), W = new T.Quaternion(), sc = new T.Vector3(); let k = 0;
    for (const [x, y, z, a, b, c, col, num] of list) for (let i = 0; i < num; i++) {
      const h = 1 - 2 * (i + 0.5) / num, t = i * 2.39996 + r() * 0.6, q = Math.sqrt(1 - h * h), d = 0.62 + r() * 0.42; D.set(Math.cos(t) * q, h, Math.sin(t) * q); P.set(x + D.x * a * d, y + D.y * b * d, z + D.z * c * d);
      const v = D.clone().add(new T.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.5)).normalize(); Q.setFromUnitVectors(Z, v); W.setFromAxisAngle(Z, r() * 6.28); const size = Math.cbrt(a * b * c) * (0.75 + r() * 0.5) * Math.min(1.5, Math.sqrt(40 / num) + 0.3); M.compose(P, Q.multiply(W), sc.setScalar(size)); m.setMatrixAt(k, M);
      D.y += 0.25; D.normalize(); nm.set([D.x, D.y, D.z, (0.42 + 0.62 * Math.max(0, (d - 0.62) / 0.42)) * (0.95 + 0.4 * (h * 0.5 + 0.5))], k * 4); C.set(col).offsetHSL((r() - 0.5) * 0.035, (r() - 0.5) * 0.1 - 0.06, (r() - 0.5) * 0.07); m.setColorAt(k++, C);
    }
    g.setAttribute('aN', new T.InstancedBufferAttribute(nm, 4)); m.customDepthMaterial = leafDepth; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.leaf = true; return m;
  }

  /* ---------- สนามหญ้า: ใบหญ้าจริง ลมพัด เว้นที่ที่มีของวาง ---------- */
  const mask = { value: new T.Vector4() }; // ระเบียง, น้ำพุ, รูปปั้น, สกู๊ตเตอร์กับกระดาน
  const cuts = { value: Array.from({ length: 11 }, () => new T.Vector3()) }; // จุดที่หญ้าหลบของต่อเติม
  const edge = { value: -99 }; // หญ้าหยุดที่ z นี้ (ร้านที่มีแม่น้ำอยู่ข้างหลัง)
  function lawn() {
    const n = CP.LITE ? 45000 : 90000, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -0.75, 0.45, 0, 0.75, 0.45, 0, 0, 1, 0], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
    const a = new Float32Array(n * 4), b = new Float32Array(n * 4); let s = 21, k = 0; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    while (k < n) { const far = r() < 0.16, near = r() < 0.75, x = (r() - 0.5) * (near ? 40 : 62), z = far ? 18.5 + r() * 9 : near ? -9 + r() * 20 : -13 + r() * 24; if (Math.abs(x) < 8.55 && z > -5.5 && z < 4.45) continue; if (Math.abs(x) < 1.42 && z > 4) continue; if (z > 10.95 && z < 18.4) continue; a.set([x, z, r() * 6.283, 0.13 + r() * r() * 0.2], k * 4); C.set(['#5f7d35', '#6f8a3d', '#4e6f30', '#8b8f4c'][r() * 4 | 0]); b.set([C.r, C.g, C.b, r()], k * 4); k++; }
    g.setAttribute('iA', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('iB', new T.InstancedBufferAttribute(b, 4)); g.instanceCount = n;
    const m = new T.MeshStandardMaterial({ roughness: 0.72, side: T.DoubleSide }); m.onBeforeCompile = q => {
      soft(q); q.uniforms.uTime = clock; q.uniforms.uMask = mask; q.uniforms.uCut = cuts; q.uniforms.uEdge = edge;
      q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iA,iB; varying vec4 vG; uniform float uTime; uniform vec4 uMask; uniform vec3 uCut[11]; uniform float uEdge;').replace('#include <begin_vertex>', `float hy=position.y,H=iA.w; vec2 w=iA.xy; float ax=abs(w.x); if(w.y<uEdge) H=0.;
        if(uMask.x>.5&&ax>2.05&&ax<7.95&&w.y>4.4&&w.y<9.75) H=0.; if(uMask.y>.5&&length(w-vec2(0.,9.4))<1.75) H=0.; if(uMask.z>.5&&abs(w.x+10.8)<1.05&&abs(w.y-6.2)<1.05) H=0.; if(uMask.w>.5&&abs(w.x-2.5)<.65&&abs(w.y-9.3)<.5) H=0.; for(int i=0;i<11;i++) if(length(w-uCut[i].xy)<uCut[i].z) H=0.;
        float wv=sin(uTime*1.6+w.x*.55+w.y*.4)*.5+sin(uTime*2.9+w.x*1.7)*.2, bend=(.35+iB.w*.5)*hy*hy*H, c=cos(iA.z),d=sin(iA.z);
        vec3 transformed=vec3(w.x+c*position.x*.016+d*bend+wv*hy*hy*H*.32,-.1+hy*H,w.y+d*position.x*.016-c*bend); vG=vec4(iB.rgb,hy);`);
      q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vG;').replace('#include <color_fragment>', 'diffuseColor.rgb=vG.rgb*mix(.42,1.25,vG.a);').replace('#include <normal_fragment_maps>', 'normal=normalize(mat3(viewMatrix)*vec3(0.,1.,.25));')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\nreflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*vec3(.7,.9,.15)*vG.a*.06;\n#endif');
    };
    const o = new T.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; return o;
  }

  /* ---------- พื้นสะท้อน: วาดร้านจากกล้องใต้พื้น ---------- */
  class Floor {
    constructor() { this.rt = null; this.cam = new T.PerspectiveCamera(); }
    draw(r, scene, cam, hide) {
      const z = r.getDrawingBufferSize(new T.Vector2()), k = Math.min(0.5, 760 / Math.max(z.x, z.y)), w = Math.max(2, z.x * k | 0), h = Math.max(2, z.y * k | 0);
      if (!this.rt) this.rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); else if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
      const c = this.cam, d = cam.getWorldDirection(new T.Vector3()); c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse); c.position.set(cam.position.x, -cam.position.y, cam.position.z); c.up.set(0, 1, 0); c.lookAt(c.position.x + d.x, c.position.y - d.y, c.position.z + d.z); c.updateMatrixWorld();
      const was = hide.map(o => o.visible), au = r.shadowMap.autoUpdate; hide.forEach(o => { o.visible = false; }); r.shadowMap.autoUpdate = false; mir.on.value = 0; mir.tex.value = null; r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); r.setRenderTarget(null); r.shadowMap.autoUpdate = au; hide.forEach((o, i) => { o.visible = was[i]; });
      mir.mat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); mir.tex.value = this.rt.texture; mir.on.value = 1;
    }
  }

  /* ---------- ขั้นแต่งภาพ: HDR + MSAA → เงาซอก → แสงฟุ้ง → เพิ่มความคม → โทนฟิล์ม ---------- */
  class Post {
    size(w, h) {
      if (this.w === w && this.h === h) return; this.dispose(); this.w = w; this.h = h; const o = { type: T.HalfFloatType, depthBuffer: false };
      this.a = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: CP.LITE ? 2 : 4 }); this.a.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); const H = v => Math.max(2, v >> 1); this.ao = [0, 1].map(() => new T.WebGLRenderTarget(H(w), H(h), o)); this.b = []; for (let i = 0, x = H(w), y = H(h); i < 5; i++, x = H(x), y = H(y)) this.b.push(new T.WebGLRenderTarget(x, y, o));
    }
    dispose() { for (const t of [this.a, ...(this.ao || []), ...(this.b || [])]) if (t) { if (t.depthTexture) t.depthTexture.dispose(); t.dispose(); } }
    mats() {
      if (this.m) return this.m; const U = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }])), V2 = () => new T.Vector2();
      const TAP = CP.LITE ? 8 : 18; const POS = 'uniform sampler2D tD; uniform mat4 pi; vec3 at(vec2 u){ vec4 p=pi*vec4(vec3(u,texture2D(tD,u).x)*2.-1.,1.); return p.xyz/p.w; }\n';
      return this.m = {
        ao: pass(U({ tD: null, pi: null, px: V2(), foc: 1 }), POS + `uniform vec2 px; uniform float foc;
          void main(){ vec3 P=at(v); if(P.z<-90.){ gl_FragColor=vec4(1.,-P.z,0.,1.); return; }
            vec3 r=at(v+vec2(px.x,0.))-P,l=P-at(v-vec2(px.x,0.)),t=at(v+vec2(0.,px.y))-P,b=P-at(v-vec2(0.,px.y)); vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
            float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,o=0.,R=1.05,s=R*foc/-P.z; 
            for(int i=0;i<${TAP};i++){ float f=(float(i)+.5)/${TAP}.,k=float(i)*2.39996+a; vec3 q=at(v+vec2(cos(k),sin(k))*f*f*s*vec2(px.x/px.y,1.))-P; float d=length(q); o+=max(0.,dot(q,n)/(d+.0001)-.12-.002*-P.z)*smoothstep(R,R*.15,d); }
            gl_FragColor=vec4(clamp(1.-o/${TAP}.*3.1,0.,1.),-P.z,0.,1.); }`),
        blur: pass(U({ t: null, px: V2() }), `${CP.LITE ? '#define N 1\n#define G 1.6' : '#define N 2\n#define G 1.'}
uniform sampler2D t; uniform vec2 px; void main(){ vec2 c=texture2D(t,v).xy; float s=0.,w=0.; for(int y=-N;y<=N;y++)for(int x=-N;x<=N;x++){ vec2 q=texture2D(t,v+vec2(x,y)*px*G).xy; float k=exp(-abs(q.y-c.y)*9./(1.+c.y*.05)); s+=q.x*k; w+=k; } gl_FragColor=vec4(s/w,c.y,0.,1.); }`),
        down: pass(U({ t: null, px: V2(), first: 0 }), `uniform sampler2D t; uniform vec2 px; uniform float first; vec3 g(vec2 o){ vec3 c=min(texture2D(t,v+o*px).rgb,vec3(24.)); if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=max(0.,l-1.05)/(l+.4); } return c; } void main(){ vec3 c=g(vec2(0.))*4.+g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)); gl_FragColor=vec4(c/8.,1.); }`),
        up: pass(U({ t: null, px: V2() }), `uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int y=-1;y<2;y++)for(int x=-1;x<2;x++) c+=texture2D(t,v+vec2(x,y)*px).rgb*(x==0?2.:1.)*(y==0?2.:1.); gl_FragColor=vec4(c/16.*.8,1.); }`, { blending: T.AdditiveBlending, transparent: true }),
        out: pass(U({ t: null, ao: null, bl: null, px: V2() }), `uniform sampler2D t,ao,bl; uniform vec2 px; vec3 g(vec2 o){ vec3 c=texture2D(t,v+o*px).rgb; return c/(1.+max(c.r,max(c.g,c.b))); }
          void main(){ vec3 c=g(vec2(0.)),n=g(vec2(0,1)),s=g(vec2(0,-1)),e=g(vec2(1,0)),w=g(vec2(-1,0)),lo=min(c,min(min(n,s),min(e,w))),hi=max(c,max(max(n,s),max(e,w)));
            vec3 k=sqrt(clamp(min(lo,1.-hi)/max(hi,1e-4),0.,1.))*-.17; c=clamp((c+(n+s+e+w)*k)/(1.+4.*k),0.,.985); c/=1.-max(c.r,max(c.g,c.b)); // เพิ่มความคมเฉพาะที่รายละเอียดยังจาง ขอบเดิมไม่ขึ้นเส้นขาว
            float a=texture2D(ao,v).x; c*=mix(vec3(a),vec3(1.),clamp(c*.35,0.,.45)); c+=texture2D(bl,v).rgb*.22; vec2 q=v-.5; c*=1.-dot(q,q)*.3; gl_FragColor=vec4(c,1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.; }`, { toneMapped: true }),
      };
    }
    render(r, scene, cam, shade = true) { // shade = false ข้ามเงาซอกสำหรับเครื่องที่ไม่ไหว
      const bg = scene.background, lift = bg && bg.colorSpace === T.SRGBColorSpace; if (lift) scene.backgroundIntensity = 1.35; CP.hdr.value = 1.35; const z = r.getDrawingBufferSize(new T.Vector2()); this.size(z.x, z.y); const m = this.mats(), set = (k, o) => { for (const q in o) m[k].uniforms[q].value = o[q]; return m[k]; }, px = t => new T.Vector2(1 / t.width, 1 / t.height), ac = r.autoClear;
      r.setRenderTarget(this.a); r.render(scene, cam); r.autoClear = false;
      if (shade) { draw(r, set('ao', { tD: this.a.depthTexture, pi: cam.projectionMatrixInverse, px: px(this.a), foc: cam.projectionMatrix.elements[5] * 0.5 }), this.ao[0]); draw(r, set('blur', { t: this.ao[0].texture, px: px(this.ao[0]) }), this.ao[1]); } else if (!this.no) { this.no = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.no.needsUpdate = true; }
      let from = this.a; this.b.forEach((t, i) => { draw(r, set('down', { t: from.texture, px: px(from), first: i ? 0 : 1 }), t); from = t; }); for (let i = this.b.length - 1; i > 0; i--) draw(r, set('up', { t: this.b[i].texture, px: px(this.b[i]) }), this.b[i - 1]);
      draw(r, set('out', { t: this.a.texture, ao: shade ? this.ao[1].texture : this.no, bl: this.b[0].texture, px: px(this.a) }), null); r.autoClear = ac; CP.hdr.value = 1; scene.backgroundIntensity = 1;
    }
  }
  CP.Real = { room, material, tune, soft, envOf, skyOf, mapSky, env, foliage, lawn, Floor, Post, mir, mask, cuts, edge, clock };
}
