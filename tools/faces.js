// ส่งออกหน้าตัวละครเป็น PNG พื้นใส: node tools/faces.js [ขนาด] → art/faces/<ตัว>/<อารมณ์>.png
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const root = path.join(__dirname, '..'), size = +process.argv[2] || 512, b = await chromium.launch(), p = await b.newPage();
  await p.setContent('<body></body>'); await p.addScriptTag({ path: path.join(root, 'vendor/three.min.js') }); await p.addScriptTag({ path: path.join(root, 'js/data.js') }); await p.evaluate(() => { CP.LITE = false; }); await p.addScriptTag({ path: path.join(root, 'js/faces.js') });
  for (const id of await p.evaluate(() => CP.ANIMALS.map(a => a.id))) {
    const dir = path.join(root, 'art/faces', id); fs.mkdirSync(dir, { recursive: true });
    const all = await p.evaluate(([id, size]) => Object.keys(CP.FACES).map(n => [n, CP.drawFace(id, n, size).toDataURL().split(',')[1]]), [id, size]);
    for (const [n, d] of all) fs.writeFileSync(path.join(dir, n + '.png'), Buffer.from(d, 'base64'));
  }
  await b.close();
})();
