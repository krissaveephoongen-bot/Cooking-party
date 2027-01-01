// ถ่ายภาพปกด่านใหญ่ (4x4) จากฉากเกมจริง: node tools/ui-art-squad.js festival
const {chromium}=require('playwright'),fs=require('fs'),root=require('path').resolve(__dirname,'..');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const id of process.argv.slice(2)){const p=await b.newPage({viewport:{width:380,height:228},deviceScaleFactor:2});p.on('pageerror',x=>console.log('ERR',x.message));await p.route(/fonts\.g/,r=>r.abort());
await p.goto('file://'+root+'/index.html');await p.waitForFunction(()=>window.CP&&CP.debug&&CP.debug.at==='home'&&!document.getElementById('load'),null,{timeout:120000});
const d=await p.evaluate(({id})=>{const v=CP.debug.view;window.requestAnimationFrame=()=>0;v.adapt=()=>{};
const A=[0,2,5,3,8,12,9,14];const m=CP.MAPS.find(m=>m.id===id);v.setMap(m);
const w=new CP.World({map:m,level:1,players:A.map((a,i)=>({animal:a,team:i>>2,ctrl:'bot'}))});
for(let i=0;i<600;i++)w.step(1/120,w.players.map(p=>CP.botInput(w,p,1/120)));w.events=[];
v.setActors(A.map((a,i)=>({animal:a,team:i>>2,wear:CP.PLAIN})));v.u=.01;v.snap=true;for(let i=0;i<4;i++)v.game(w,.03,{});
v.post.render(v.r,v.scene,v.cam);return v.r.domElement.toDataURL('image/jpeg',.86);},{id});
fs.writeFileSync(root+`/art/ui/map-${id}.jpg`,Buffer.from(d.split(',')[1],'base64'));await p.close();console.log(id,d.length*.75|0)}await b.close()})()
