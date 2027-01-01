// นิตยสารแฟชั่น อีเวนต์ และกล่องจดหมาย  ข้อมูลกับกติกาอยู่ที่ js/bag.js ไฟล์นี้วาดหน้าจออย่างเดียว
CP.Club = function (c) { // c = { bag, icon, S, toast, go, wear(k, i): ลองใส่, medals(), done(): จบบทไปแล้วกี่บท, saved(), me() }
  const $ = id => document.getElementById(id), B = c.bag, stud = '<i class="stud"></i>', plus = n => `<em class="pay">+${n}${stud}</em>`, TH = ms => new Date(ms).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' });
  const now = () => (CP.clock ? CP.clock() : Date.now()), has = (k, i) => B.has(k, i, c.medals()), list = CP.wearList(), key = x => 'w:' + CP.wearKey(x.k, x.i), isNew = x => !B.free(x.it) && has(x.k, x.i) && !B.got[key(x)], pic = (x, t = 0) => c.icon(`wear:${x.k}:${x.i}:${t}`), find = s => list.find(x => CP.wearKey(x.k, x.i) === s);
  const pages = list.slice().sort((a, b) => a.k - b.k || CP.wearRank(a.it) - CP.wearRank(b.it)); let tab = 0;
  const C = {
    has,
    letters: () => B.mail(c.done()), unread: () => C.letters().filter(m => !m.got).length, fresh: () => list.filter(isNew).length,
    gain(keys, say = true) { let n = 0; for (const k of keys) n += B.take(k); if (n) { c.saved(); c.S.play('coin'); if (say) c.toast(`ได้ ${n} กระดุม`); C.tally(); } return n; },
    tally() { for (const e of document.querySelectorAll('[data-studs]')) e.textContent = B.studs; },
    // แถบอีเวนต์บนหน้าแรก
    pill() { const L = CP.eventsAt(now()), e = L[0], b = $('evbtn'); b.hidden = !e; if (!e) return; const v = B.ev[e.id] || {}, n = e.goals.filter(g => (v[g[0]] || 0) >= g[1]).length; b.innerHTML = `${CP.ico('gift')}<span>${e.name}</span><b>${n}/${e.goals.length}</b>`; },

    /* ---------- นิตยสารแฟชั่น ---------- */
    fash() {
      C.tally(); const own = list.filter(x => has(x.k, x.i)).length, L = pages.filter(x => x.k === tab), news = list.filter(isNew); $('fcount').textContent = `มีแล้ว ${own}/${list.length}`;
      $('ftabs').innerHTML = CP.WEAR.map((w, k) => `<button data-k="${k}" aria-pressed="${k === tab}">${w.name}${news.some(n => n.k === k) ? '<i class="dot"></i>' : ''}</button>`).join('') + (news.length > 2 ? `<button id="fall" class="sun">รับทั้งหมด ${news.length}</button>` : '');
      $('fgrid').innerHTML = L.map(y => { const o = has(y.k, y.i), q = CP.wearRank(y.it); return `<button data-j="${pages.indexOf(y)}" class="r${q}${o ? '' : ' shade'}" aria-label="${y.it.name} ระดับ ${CP.RANKS[q]}${o ? '' : ' ยังไม่มี'}">${pic(y)}<span>${y.it.name}</span><b class="rk">${CP.RANKS[q]}</b>${isNew(y) ? '<em class="new1">ใหม่</em>' : ''}</button>`; }).join('');
    },
    pages, key, isNew, wear: x => c.wear(x.k, x.i),
    cut(x) { if (!B.cut(x.k, x.i)) return false; c.saved(); c.S.play('unlock'); const n = B.take(key(x)); c.toast(`ได้${x.it.name}แล้ว รับ ${n} กระดุม`); return true; },
    // เนื้อหาหน้าของชุดหนึ่งชิ้น: มีหรือยัง ได้มายังไง และปุ่มที่กดได้
    card(x) {
      const open = has(x.k, x.i), lack = x.it.cost - B.studs, how = open ? 'มีแล้ว ย้อมได้ 10 สีในห้องแต่งตัว' : x.it.cost ? (lack > 0 ? `ขาดอีก ${lack} กระดุม หาได้จากหนังสือกับจดหมาย` : 'กระดุมพอแล้ว ตัดได้เลย') : x.it.by ? 'ได้จากอีเวนต์ครัวฉลองปีใหม่ กลับมาทุกปี' : `เก็บเหรียญรางวัลในโหมดท้าคะแนนให้ครบ ${x.it.need} เหรียญ ตอนนี้มี ${c.medals()}`;
      return { open, how, r: CP.wearRank(x.it), btn: open ? '<button id="ftry" class="cta">ลองใส่</button>' : x.it.cost ? `<button id="fcut" class="cta" ${lack > 0 ? 'disabled' : ''}>ตัดชุดนี้ ${x.it.cost}${stud}</button>` : x.it.by ? '<button data-go="event">ดูอีเวนต์</button>' : '' };
    },
    /* ---------- อีเวนต์ ---------- */
    event() {
      C.tally(); const t = now(), L = CP.eventsAt(t); $('evlist').innerHTML = L.map(e => {
        const v = B.ev[e.id] || {}, d = Math.ceil((e.end - t) / 864e5), x = e.prize && find(e.prize); return `<article class="card ${x ? 'big' : ''}"><header>${x ? pic(x) : CP.ico(e.pic, 'evp')}<div><h3>${e.name}</h3><p>${e.note}</p></div><span class="tag">${d > 1 ? `เหลือ ${d} วัน` : 'วันสุดท้าย'}</span></header>
        <ol>${e.goals.map(([k, n, name, pay], i) => { const a = Math.min(n, v[k] || 0), ok = a >= n, got = B.got[`e:${e.id}:${i}`]; return `<li class="${ok ? 'ok' : ''}"><div><b>${name}</b><i class="qbar"><i style="width:${a / n * 100}%"></i></i></div><small>${a}/${n}</small>${ok ? (got ? `<span class="tick">${CP.ico('star')}รับแล้ว</span>` : '<button data-go="mail" class="sun">รับที่จดหมาย</button>') : `${plus(pay)}${i === 2 && x ? pic(x) : ''}`}</li>`; }).join('')}</ol></article>`;
      }).join('') || '<p class="none">ยังไม่มีอีเวนต์</p>';
      const AW = B.awards(), n = AW.filter(a => a.got).length;
      $('evlist').innerHTML += `<article class="card awcard"><header>${CP.ico('star', 'evp')}<div><h3>ความสำเร็จ</h3><p>สะสมข้ามทุกโหมด ได้ ${n}/${AW.length} แล้ว</p></div><span class="tag">${Math.round(n / AW.length * 100)}%</span></header><ol class="awlist">${AW.map(a => `<li class="${a.got ? 'ok' : ''}">${CP.ico(a.pic)}<div><b>${a.t}</b><i class="qbar"><i style="width:${a.a / a.n * 100}%"></i></i></div><small>${a.got ? `${CP.ico('star')}ได้แล้ว` : `${a.a}/${a.n}`}</small></li>`).join('')}</ol></article>`; $('evend').textContent = L.length ? `อีเวนต์แรกจบวันที่ ${TH(Math.min(...L.map(e => e.end)) - 1)}` : '';
    },
    /* ---------- จดหมาย ---------- */
    mail() {
      C.tally(); const L = C.letters(), n = L.filter(m => !m.got); $('mlist').innerHTML = L.map(m => { const w = m.by && CP.CAST[m.by], x = m.prize && find(m.prize); return `<li class="card${m.got ? ' got' : ''}">${w ? c.icon(`animal:${CP.ANIMALS.findIndex(a => a.id === w.animal)}:0:${CP.castWear(m.by)}`) : x ? pic(x) : CP.ico('gift', 'evp')}<div><h3>${m.title}</h3><p>${m.text}</p>${w ? `<small>${w.name}</small>` : ''}</div>${m.got ? '<span class="tick">รับแล้ว</span>' : `<button data-m="${m.key}" class="sun">รับ ${m.pay}${stud}</button>`}</li>`; }).join('');
      $('mall').disabled = !n.length; $('mall').textContent = n.length ? `รับทั้งหมด ${n.length} ฉบับ` : 'รับครบแล้ว'; $('mnote').textContent = 'กระดุมใช้ตัดชุดในนิตยสาร';
    },
  };
  $('fash').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.k) { tab = +d.k; $('fgrid').scrollTop = 0; C.fash(); $('ftabs').children[tab].focus(); }
    else if (d.j) c.page(+d.j);
    else if (b.id === 'fall') { C.gain(list.filter(isNew).map(key)); C.fash(); }
  });
  const read = keys => { const hat = keys.some(k => { const m = C.letters().find(m => m.key === k); return m && m.prize; }); if (C.gain(keys, !hat) && hat) c.toast('ได้หมวกเค้กปีใหม่แล้ว'); C.mail(); ($('mlist').querySelector('button') || $('mall')).focus({ preventScroll: true }); };
  $('mlist').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) read([b.dataset.m]); }); $('mall').onclick = () => read(C.letters().filter(m => !m.got).map(m => m.key));
  return C;
};
