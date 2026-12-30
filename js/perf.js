// ตัววัดความลื่นบนเครื่องจริง: เฟรมเรต จังหวะกระตุก งานวาด และเวลาโหลด  แตะที่ป้ายเพื่อคัดลอกตัวเลข
globalThis.CP = globalThis.CP || {};
CP.frames = function (L) { // L = ช่วงเวลาระหว่างเฟรม (ms) → สรุป
  if (!L.length) return null; const s = [...L].sort((a, b) => a - b), at = k => s[Math.min(s.length - 1, s.length * k | 0)], sum = L.reduce((a, b) => a + b, 0);
  return { fps: 1000 * L.length / sum, mid: at(0.5), p95: at(0.95), max: s[s.length - 1], jank: L.filter(v => v > 50).length, sec: sum / 1000 };
};
CP.Perf = function (view, where) {
  let el = null, on = false, prev = 0, L = [], all = [], tick = 0, load = 0, text = ''; const info = view.r.info, born = performance.now();
  const net = () => { let n = 0, b = 0; for (const e of performance.getEntriesByType('resource')) if (e.transferSize) { n++; b += e.transferSize; } return `${n} ไฟล์ ${(b / 1048576).toFixed(1)}MB`; };
  function frame(t) {
    if (!on) return; requestAnimationFrame(frame); const d = t - prev; prev = t; const c = info.render; if (d > 0 && d < 1500) { L.push(d); all.push([d, c.calls, c.triangles]); }
    const calls = c.calls, tris = c.triangles; info.reset(); if (t - tick < 500) return; tick = t; if (L.length > 300) L = L.slice(-300); if (all.length > 36000) all = all.slice(-36000);
    const s = CP.frames(L); if (!s) return; const q = view.q || 0, m = performance.memory;
    text = [`${s.fps.toFixed(0)} fps  กลาง ${s.mid.toFixed(1)}  95% ${s.p95.toFixed(1)} ms`, `กระตุก ${s.jank} ใน ${s.sec.toFixed(0)} วิ  นานสุด ${s.max.toFixed(0)} ms`, `วาด ${calls}  สามเหลี่ยม ${(tris / 1000).toFixed(0)}k`, `ภาพระดับ ${q + 1}/${CP.GFX.length}  ${view.r.domElement.width}x${view.r.domElement.height}`, `เปิดเกม ${(load / 1000).toFixed(1)} วิ  โหลด ${net()}`, `${where()}${m ? `  ${(m.usedJSHeapSize / 1048576).toFixed(0)}MB` : ''}`].join('\n'); el.textContent = text;
  }
  load = born; // เวลาตั้งแต่เปิดหน้าจนโค้ดพร้อม ปรับเป็นเวลาที่เข้าเกมได้จริงใน ready()
  const P = {
    ready() { load = performance.now(); },
    show() { if (on) return; if (!el) { el = document.createElement('button'); el.id = 'perf'; el.setAttribute('aria-label', 'ตัววัดความลื่น แตะเพื่อคัดลอก'); el.onclick = () => { const s = CP.frames(all.map(a => a[0])); navigator.clipboard?.writeText(`${text}\nรวม ${s ? `${s.fps.toFixed(0)} fps กระตุก ${s.jank} ใน ${s.sec.toFixed(0)} วิ` : ''}\n${navigator.userAgent}`).catch(() => {}); el.style.opacity = 0.5; setTimeout(() => { el.style.opacity = 1; }, 250); }; document.body.append(el); } el.hidden = false; on = true; L = []; all = []; info.autoReset = false; prev = performance.now(); requestAnimationFrame(frame); },
    hide() { on = false; if (el) el.hidden = true; info.autoReset = true; }, toggle() { if (on) P.hide(); else P.show(); }, get on() { return on; }, get text() { return text; },
  };
  return P;
};
