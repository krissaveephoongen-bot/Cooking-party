// ภาพของการแกล้ง: ของที่ลอยมา เปลือกกล้วยบนพื้น เป็ดกับแป้งบนหัว และท่าลื่นกับท่าเต้น (กติกาอยู่ที่ js/prank.js)
{
  const T = THREE, B = () => new CP.Builder(), V = new T.Vector3();
  const MAKE = {
    peel() {
      const b = B().as('gloss');
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4, c = Math.cos(a), s = Math.sin(a); for (let k = 0; k < 7; k++) { const d = 0.04 + k * 0.05, y = 0.17 - k * k * 0.0042, w = 0.1 - Math.abs(k - 2) * 0.012; b.ball('#ffc81a', c * d, y, s * d, 0.062, 0.026, w, [0, -a, -k * 0.09]); b.ball('#fff3c4', c * d, y + 0.014, s * d, 0.05, 0.02, w * 0.5, [0, -a, -k * 0.09]); } }
      return b.ball('#ffc81a', 0, 0.2, 0, 0.075, 0.09, 0.075).cyl('#8a5a22', 0, 0.31, 0, 0.026, 0.036, 0.09);
    },
    flour() { return B().as('plain').ball('#fffdf6', 0, 0.2, 0, 0.21, 0.2, 0.19).ball('#fffdf6', 0.02, 0.4, 0, 0.1, 0.06, 0.09).cyl('#d8403a', 0, 0.355, 0, 0.075, 0.085, 0.045).ball('#ffffff', 0.17, 0.05, 0.08, 0.1, 0.05, 0.09).ball('#ffffff', -0.16, 0.05, 0.1, 0.08, 0.045, 0.08).box('#e9b04a', 0, 0.2, 0.185, 0.17, 0.13, 0.03, 0.02); },
    duck() { const b = B().as('gloss').ball('#ffd21f', 0, 0.14, 0, 0.17, 0.13, 0.2).ball('#ffd21f', 0, 0.32, 0.09, 0.115).ball('#ffd21f', 0, 0.2, -0.18, 0.06, 0.05, 0.07, [0.7, 0, 0]).ball('#ff7f1f', 0, 0.3, 0.21, 0.06, 0.024, 0.06); for (const s of [-1, 1]) b.ball('#1c1210', s * 0.055, 0.355, 0.175, 0.02).ball('#ffc400', s * 0.15, 0.15, -0.01, 0.045, 0.075, 0.12); return b; },
    dance() { const b = B().as('gloss').box('#e2403a', 0, 0.2, 0, 0.56, 0.32, 0.18, 0.05).box('#ffcb2e', 0, 0.3, 0.095, 0.2, 0.06, 0.02, 0.01).box('#2b1a1e', 0, 0.43, 0, 0.36, 0.035, 0.05, 0.015); for (const s of [-1, 1]) b.cyl('#2b1a1e', s * 0.16, 0.18, 0.09, 0.095, 0.095, 0.03, [Math.PI / 2, 0, 0]).cyl('#fffaf0', s * 0.16, 0.18, 0.105, 0.05, 0.05, 0.03, [Math.PI / 2, 0, 0]).box('#2b1a1e', s * 0.165, 0.39, 0, 0.035, 0.1, 0.05, 0.015); return b; },
    dust() { const b = B().as('plain'); for (const [x, y, z, r] of [[0.27, -0.06, 0.33, 0.12], [-0.29, -0.02, 0.32, 0.1], [0.06, 0.27, 0.35, 0.13], [-0.15, 0.24, 0.35, 0.09], [0.02, -0.22, 0.38, 0.08], [0.02, 0.06, -0.4, 0.15], [-0.27, -0.06, -0.31, 0.1], [0.28, 0.1, -0.29, 0.11], [0.43, 0.02, 0.02, 0.1], [-0.43, 0.06, 0.02, 0.11]]) b.ball('#fffdf6', x, y, z, r, r * 0.8, 0.055, [0, Math.atan2(x, z), 0]); return b; }, // แป้งเลอะหน้า
  };
  CP.gagB = key => MAKE[key.slice(4)]();
  const clear = CP.View.prototype.clearWorld;
  Object.assign(CP.View.prototype, {
    clearWorld() { for (const m of (this.gagM || new Map()).values()) this.scene.remove(m); this.gagM = new Map(); (this.actors || []).forEach(a => a && this.wearGag(a, '')); return clear.apply(this, arguments); },
    wearGag(a, id) {
      if ((a.gagId || '') === id) return; if (a.gagO) { a.gagO.parent && a.gagO.parent.remove(a.gagO); a.gagO = null; } a.gagId = id; if (!id) return;
      a.gagO = CP.makeFood('gag:' + id); a.gagO.receiveShadow = false; a.m.userData.head.add(a.gagO); if (id === 'duck') a.gagO.scale.setScalar(1.15);
    },
    gags(w, dt) {
      const M = this.gagM || (this.gagM = new Map()), seen = new Set(), t = this.t;
      const put = (key, id, x, y, z, ry, s = 1) => { let m = M.get(key); if (!m) { m = CP.makeFood('gag:' + id); m.userData.age = 0; this.scene.add(m); M.set(key, m); } m.userData.age += dt; m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s * Math.min(1, 0.3 + m.userData.age * 4)); seen.add(key); };
      w.players.forEach((p, i) => {
        const a = this.actors[i]; if (!a) return; const u = a.m.userData, k = p.gag && CP.PRANKS[p.gag.k], id = k ? k.id : ''; this.wearGag(a, id === 'duck' ? 'duck' : id === 'flour' ? 'dust' : ''); if (!k) return; const q = Math.min(1, Math.max(0, 1 - p.gag.t / k.time));
        if (id === 'duck') { a.gagO.position.set(0, 0.6, 0); a.gagO.rotation.set(0, Math.sin(t * 1.7) * 0.5, Math.sin(p.walk * 5.2) * 0.22 + Math.sin(t * 5) * 0.05); }
        else if (id === 'peel') { const e = Math.sin(Math.min(1, q * 1.15) * Math.PI); u.inner.rotation.x = -e * 1.05; u.inner.rotation.z = Math.sin(t * 21) * 0.13 * e; u.inner.position.y += e * 0.22; u.legs.forEach((l, j) => { l.rotation.x = -1.1 * e + Math.sin(t * 24 + j * 3) * 0.5 * e; }); if (!p.hold) u.arms.forEach((m, j) => { m.rotation.x = -1.7 + Math.sin(t * 25 + j * 2) * 0.9; m.rotation.z = (j ? 1 : -1) * 1.1; }); }
        else if (id === 'dance') { const e = Math.min(1, q * 8, (1 - q) * 8); a.m.rotation.y = a.ry + q * Math.PI * 4; u.inner.position.y += Math.abs(Math.sin(t * 9)) * 0.2 * e; u.inner.rotation.z = Math.sin(t * 9) * 0.24 * e; if (!p.hold) u.arms.forEach((m, j) => { m.rotation.x = -2.5 + Math.sin(t * 9 + j * Math.PI) * 0.7; m.rotation.z = (j ? 1 : -1) * 0.5; }); if ((a.noteT = (a.noteT || 0) - dt) <= 0) { a.noteT = 0.32; this.float(p.x + Math.sin(t * 5) * 0.5, 1.7, p.z, '♪', ['#ffe14a', '#ff8ac2', '#8fe0ff'][Math.floor(t * 3) % 3], 26); } }
        else if (id === 'flour' && Math.random() < dt * 7) this.fx.add({ x: p.x + (Math.random() - 0.5) * 0.6, y: p.y + 1.2, z: p.z + 0.25, vx: (Math.random() - 0.5) * 0.4, vy: 0.2, g: 0.7, s: 0.09, grow: 1.8, c: '#fffdf6', a: 0.55, life: 0.8, shape: 'puff' });
      });
      w.tossed.forEach(o => { // ลอยโค้งมาช้า ๆ เห็นชัดว่ามาหาใคร
        const q = Math.min(1, Math.max(0, 1 - o.t / CP.PRANK.fly)), id = CP.PRANKS[o.k].id, x = o.by.x + (o.x - o.by.x) * q, z = o.by.z + (o.z - o.by.z) * q;
        put(`t${o.by.i}`, id, x, 0.9 + Math.sin(q * Math.PI) * 2.3 + (id === 'peel' ? -0.88 * q : 0.35 * q), z, t * 6, 1.25); const s = 0.55 + (1 - q) * 0.75;
        this.fx.put(o.x, 0.04, o.z, s, CP.TEAMS[o.by.team].color, 0.55 + Math.sin(t * 16) * 0.2, 0, 'floor');
      });
      w.peels.forEach(b => put(`p${b.x},${b.z},${b.by.i}`, 'peel', b.x, 0.02, b.z, b.x * 2 + b.z, 1.5));
      for (const [k, m] of M) if (!seen.has(k)) { this.scene.remove(m); M.delete(k); }
    },
  });
}
