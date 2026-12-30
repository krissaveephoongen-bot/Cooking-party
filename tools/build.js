// สร้างชุดไฟล์สำหรับเว็บจริงไว้ใน dist/ (Vercel เรียกเองตอนขึ้นเว็บ)  เปิด index.html ตรง ๆ ตอนพัฒนายังใช้ได้โดยไม่ต้องรันไฟล์นี้
// รวมโค้ดเป็นไฟล์เดียว ย่อ และติดรหัสของเนื้อไฟล์ เครื่องผู้เล่นจึงจำไฟล์ที่ไม่เปลี่ยนไว้ได้ถาวร
const fs = require('fs'), path = require('path'), crypto = require('crypto'), esbuild = require('esbuild');
const R = path.join(__dirname, '..'), OUT = path.join(R, process.argv[2] || 'dist'), rd = f => fs.readFileSync(path.join(R, f), 'utf8');
const sha = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 10), wr = (f, s) => { fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); fs.writeFileSync(path.join(OUT, f), s); };
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const FILES = {}; // ที่อยู่ไฟล์ -> รหัส
for (const d of ['art', 'snd', 'vendor']) { fs.cpSync(path.join(R, d), path.join(OUT, d), { recursive: true }); (function walk(p) { for (const e of fs.readdirSync(path.join(R, p), { withFileTypes: true })) { const f = p + '/' + e.name; if (e.isDirectory()) walk(f); else FILES[f] = sha(fs.readFileSync(path.join(R, f))); } })(d); }
const stamp = s => s.replace(/(\.\.\/)?((?:art|snd|vendor)\/[\w\/.-]+\.\w+)(?!\?)/g, (m, up, f) => FILES[f] ? `${up || ''}${f}?v=${FILES[f]}` : m);
let html = rd('index.html'); const LIST = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]), app = LIST.filter(f => f.startsWith('js/')), CSS = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(m => m[1]);
if (app.length < 40 || LIST.length !== app.length + 1) throw new Error('รายการสคริปต์ผิดปกติ ' + LIST.length);
// ส่งเฉพาะไฟล์ที่โค้ดเรียกผ่าน CP.url
const used = Object.fromEntries(Object.entries(FILES).filter(([f]) => /^(snd\/.*\.mp3|vendor\/peerjs.*js|art\/ui\/(icons|map-|how\/|haz\/|rank\/|food\/).*)$/.test(f)));
const js = esbuild.transformSync(`globalThis.FILES=${JSON.stringify(used)};\n` + app.map(f => `/* ${f} */\n${rd(f)}`).join('\n;\n'), { minify: true, target: 'es2020', charset: 'utf8' }).code;
const css = esbuild.transformSync(stamp(CSS.map(rd).join('\n')), { loader: 'css', minify: true, charset: 'utf8' }).code, three = rd('vendor/three.min.js');
const F = { three: `b/three.${sha(three)}.js`, app: `b/app.${sha(js)}.js`, css: `b/app.${sha(css)}.css` }; wr(F.three, three); wr(F.app, js); wr(F.css, css);
// โหลดทีละตัวตามลำดับ ตัวไหนพลาดลองใหม่ 3 ครั้งก่อนยอมแพ้
const loader = `<script>(function(L,i){function go(k){if(i>=L.length)return;var s=document.createElement('script');s.dataset.again=1;s.src=L[i]+(k?'?r='+k+Date.now():'');s.onload=function(){i++;go(0)};s.onerror=function(){s.remove();if(k<3)setTimeout(go,700*(k+1),k+1);else BOOT.fail(L[i])};document.body.appendChild(s)}go(0)})(${JSON.stringify([F.three, F.app])},0)</script>`;
let first = true; html = html.replace(/<script src="[^"]+"><\/script>\s*/g, () => first ? (first = false, loader + '\n') : ''); first = true;
html = html.replace(/<link rel="stylesheet" href="[^"]+">\s*/g, () => first ? (first = false, `<link rel="stylesheet" href="${F.css}" onerror="if(!this.r){this.r=1;this.href+='?r='+Date.now()}">\n<link rel="preload" href="${F.three}" as="script">\n<link rel="preload" href="${F.app}" as="script">\n`) : '');
wr('index.html', stamp(html)); fs.copyFileSync(path.join(R, 'manifest.webmanifest'), path.join(OUT, 'manifest.webmanifest'));
const gz = s => require('zlib').gzipSync(s).length / 1024 | 0; console.log(`app ${gz(js)}KB css ${gz(css)}KB three ${gz(three)}KB (gzip) จาก ${app.length} สคริปต์`);
