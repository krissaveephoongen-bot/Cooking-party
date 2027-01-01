// คิวจับคู่: ใช้บัญชีหลักที่หน้าเกมผูกไว้ ไม่สร้างเซสชันหรือบัญชีซ้ำ
globalThis.CP = globalThis.CP || {};
CP.QKIND = { s4: { seats: 8, team: 2, name: '4v4' }, s2: { seats: 4, team: 2, name: '2v2' } };
CP.qSeat = (seat, kind) => seat >> (CP.QKIND[kind] && CP.QKIND[kind].seats === 8 ? 2 : 1);
CP.Queue = {
  acc: null, // js/main.js ตั้งเป็นบัญชีเดิม: CP.Queue.acc = acc
  start({ kind, sim, party }, cb) {
    const acc = () => { if (!this.acc) throw new Error('net'); return this.acc; }, body = { kind, sim, ...(party ? { party } : {}) };
    let stopped = false, ready = false, timer = 0, pending = null;
    const wait = () => 1000 * (0.85 + Math.random() * 0.3);
    async function poll() {
      if (stopped) return;
      pending = acc().queue(body, true);
      try {
        const r = await pending; if (stopped) return; cb(r);
        if (r.state === 'ready' || r.state === 'cool') { ready = stopped = true; return; }
      } catch (e) { if (!stopped) cb({ state: 'net' }); }
      finally { pending = null; }
      if (!stopped) timer = setTimeout(poll, wait());
    }
    poll();
    return {
      stop(abandon) {
        if (stopped) return Promise.resolve(); stopped = true; clearTimeout(timer);
        // รอคำขอล่าสุดก่อนยกเลิก ไม่งั้นคำตอบเก่าอาจใส่เรากลับเข้าคิวจังหวะสุดท้าย
        return (pending || Promise.resolve()).catch(() => {}).then(() => !ready && acc().unqueue({ abandon: abandon === true }).catch(() => {}));
      },
    };
  },
  report(body) { return this.acc.pals('report', body, true); }, // ใช้ wrapper เพื่อนเดิม รหัสบัตรไม่ใช่ uuid ของบัญชี
  leave(abandon) { return this.acc.unqueue({ abandon: abandon === true }); },
};
