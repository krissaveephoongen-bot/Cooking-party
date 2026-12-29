// แผนที่ย่อตอนเล่น (ปิดไว้ก่อน เปิดได้ในตั้งค่า): ผังครัวมองจากบน จุดคือผู้เล่น วงกะพริบคือเตาที่สุกแล้ว
globalThis.CP = globalThis.CP || {};
CP.Minimap = function (cv) {
  const g = cv.getContext('2d'), KIND = { counter: '#b98a5c', board: '#e9d3a8', plates: '#ffffff', deliver: '#ffcb2e', trash: '#6b5a58', pan: '#4a4a55', ricer: '#f4efe6', seas: '#c79a5a' }; let next = 0;
  return function draw(w, yaw, now) {
    if (now < next) return; next = now + 80; const k = Math.min(devicePixelRatio || 1, 2.5), W = Math.round(cv.clientWidth * k), H = Math.round(cv.clientHeight * k); if (!W) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const G = w.map.grid, c = Math.min(W / (G[0].length + 0.6), H / (G.length + 0.6)), ox = (W - c * G[0].length) / 2 + c / 2, oy = (H - c * G.length) / 2 + c / 2, X = x => ox + x * c, Y = z => oy + z * c, dot = (x, z, r, f) => { g.beginPath(); g.arc(X(x), Y(z), r * c, 0, 7); g.fillStyle = f; g.fill(); };
    g.clearRect(0, 0, W, H); g.fillStyle = '#8a6a50'; G.forEach((row, z) => [...row].forEach((ch, x) => { if (ch !== '~' && w.tile(x, z) !== '~') g.fillRect(X(x) - c / 2, Y(z) - c / 2, c + 0.5, c + 0.5); }));
    for (const s of w.st) { g.fillStyle = s.type === 'cook' ? CP.METHODS[s.method].color : s.type === 'crate' ? '#7fbf5a' : KIND[s.type] || '#b98a5c'; g.fillRect(X(s.x) - c * 0.42, Y(s.z) - c * 0.42, c * 0.84, c * 0.84); if (s.type === 'cook' && ['season', 'done'].includes(CP.phase(s))) { g.beginPath(); g.arc(X(s.x), Y(s.z), c * (0.75 + Math.sin(now / 160) * 0.15), 0, 7); g.lineWidth = c * 0.26; g.strokeStyle = s.burnP > 0.55 ? '#ff4a35' : '#ffffff'; g.stroke(); } }
    for (const p of w.players) {
      if (p.gone > 0) continue; const me = p.ctrl !== 'bot' && p.ctrl !== 'net'; if (me) { g.beginPath(); g.moveTo(X(p.x), Y(p.z)); g.arc(X(p.x), Y(p.z), c * 3, -Math.PI / 2 - yaw - 0.5, -Math.PI / 2 - yaw + 0.5); g.closePath(); g.fillStyle = '#ffffff59'; g.fill(); } // กรวย = ทางที่กล้องมอง
      dot(p.x, p.z, me ? 0.72 : 0.55, me ? '#ffffff' : '#2b1a1e'); dot(p.x, p.z, me ? 0.5 : 0.42, CP.TEAMS[p.team].color);
    }
  };
};
