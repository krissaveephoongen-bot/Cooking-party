// ตารางเดินในร้าน: ขอบเขตที่เดินได้ ของที่ขวาง และทางเดินไปจุดที่แตะ (ไม่ใช้ three ทดสอบใน node ได้)
globalThis.CP = globalThis.CP || {};
CP.WalkGrid = class {
  constructor(x0 = -9.6, z0 = -6.4, x1 = 9.6, z1 = 11.6, s = 0.1) { this.x0 = x0; this.z0 = z0; this.s = s; this.w = Math.round((x1 - x0) / s); this.h = Math.round((z1 - z0) / s); this.ok = new Uint8Array(this.w * this.h); }
  at(x, z) { const i = Math.floor((x - this.x0) / this.s), j = Math.floor((z - this.z0) / this.s); return i < 0 || j < 0 || i >= this.w || j >= this.h ? -1 : j * this.w + i; }
  pos(k) { return [this.x0 + (k % this.w + 0.5) * this.s, this.z0 + ((k / this.w | 0) + 0.5) * this.s]; }
  // ช่องที่สามเหลี่ยมพาดผ่านในช่วงความสูงของตัวละคร  P = [x, y, z, ...] พิกัดโลก สามจุดต่อหนึ่งแผ่น
  cells(P, low = 0.32, high = 1.6, out = new Set()) {
    const { x0, z0, s } = this, x1 = x0 + this.w * s, z1 = z0 + this.h * s;
    for (let i = 0; i < P.length; i += 9) {
      const ax = P[i], ay = P[i + 1], az = P[i + 2], bx = P[i + 3], by = P[i + 4], bz = P[i + 5], cx = P[i + 6], cy = P[i + 7], cz = P[i + 8];
      if (Math.max(ay, by, cy) < low || Math.min(ay, by, cy) > high || Math.max(ax, bx, cx) < x0 || Math.min(ax, bx, cx) > x1 || Math.max(az, bz, cz) < z0 || Math.min(az, bz, cz) > z1) continue;
      const n = Math.max(1, Math.ceil(Math.max(Math.hypot(ax - bx, ay - by, az - bz), Math.hypot(bx - cx, by - cy, bz - cz), Math.hypot(cx - ax, cy - ay, cz - az)) / (s * 0.9)));
      for (let u = 0; u <= n; u++) for (let v = 0; u + v <= n; v++) { const a = u / n, b = v / n, c = 1 - a - b, y = ay * a + by * b + cy * c; if (y < low || y > high) continue; const k = this.at(ax * a + bx * b + cx * c, az * a + bz * b + cz * c); if (k >= 0) out.add(k); }
    }
    return out;
  }
  // areas = [[x0, z0, x1, z1]...] เขตที่ให้เดิน, solid = ช่องที่มีของ, r = รัศมีตัว, seed = จุดที่ต้องเดินถึงได้ ช่องที่ถูกล้อมไว้ถือว่าเดินไม่ได้
  build(areas, solid, r, seed) {
    const { w, h, s } = this, ok = this.ok, n = Math.ceil(r / s), D = []; ok.fill(0);
    for (const [a, b, c, d] of areas) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = this.x0 + (i + 0.5) * s, z = this.z0 + (j + 0.5) * s; if (x >= a && x <= c && z >= b && z <= d) ok[j * w + i] = 1; }
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (Math.hypot(i, j) * s <= r) D.push([i, j]);
    for (const k of solid) { const x = k % w, y = k / w | 0; for (const [i, j] of D) if (x + i >= 0 && x + i < w && y + j >= 0 && y + j < h) ok[(y + j) * w + x + i] = 0; }
    const seen = new Uint8Array(ok.length), first = this.near(...seed); let best = [];
    const flood = k0 => { const L = [k0]; seen[k0] = 1; for (let q = 0; q < L.length; q++) for (const k of this.around(L[q])) if (ok[k] && !seen[k]) { seen[k] = 1; L.push(k); } return L; };
    if (first >= 0) best = flood(first); if (best.length < 400) for (let k = 0; k < ok.length; k++) if (ok[k] && !seen[k]) { const L = flood(k); if (L.length > best.length) best = L; } // จุดตั้งต้นติดอยู่ในซอกแคบ ใช้ลานที่กว้างที่สุดแทน
    ok.fill(0); for (const k of best) ok[k] = 1; return this;
  }
  around(k) { const x = k % this.w, L = []; if (x) L.push(k - 1); if (x < this.w - 1) L.push(k + 1); if (k >= this.w) L.push(k - this.w); if (k + this.w < this.ok.length) L.push(k + this.w); return L; }
  free(x, z) { const k = this.at(x, z); return k >= 0 && !!this.ok[k]; }
  near(x, z) { const k = this.at(x, z); if (k >= 0 && this.ok[k]) return k; let b = -1, d = 1e9; for (let i = 0; i < this.ok.length; i++) if (this.ok[i]) { const [a, c] = this.pos(i), e = (a - x) ** 2 + (c - z) ** 2; if (e < d) { d = e; b = i; } } return b; }
  // เดินจาก x,z ไป dx,dz ติดของก็ไถลไปตามขอบ
  step(x, z, dx, dz) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (this.s * 0.8))); dx /= n; dz /= n;
    for (let i = 0; i < n; i++) { if (this.free(x + dx, z + dz)) { x += dx; z += dz; } else if (this.free(x + dx, z)) x += dx; else if (this.free(x, z + dz)) z += dz; else break; }
    return [x, z];
  }
  clear(x, z, X, Z) { const n = Math.ceil(Math.hypot(X - x, Z - z) / (this.s * 0.5)) || 1; for (let i = 0; i <= n; i++) if (!this.free(x + (X - x) * i / n, z + (Z - z) * i / n)) return false; return true; }
  path(x, z, X, Z) { // จุดเลี้ยวจนถึงที่หมาย (ช่องเดินได้ที่ใกล้จุดแตะที่สุด)
    const a = this.near(x, z), b = this.near(X, Z); if (a < 0) return []; const from = new Int32Array(this.ok.length).fill(-1), L = [b]; from[b] = b;
    for (let q = 0; q < L.length && from[a] < 0; q++) for (const k of this.around(L[q])) if (this.ok[k] && from[k] < 0) { from[k] = L[q]; L.push(k); }
    if (from[a] < 0) return []; const P = [a]; while (P[P.length - 1] !== b) P.push(from[P[P.length - 1]]);
    const out = []; let i = 0; while (i < P.length - 1) { let lo = i + 1, j = P.length - 1; const p = this.pos(P[i]); while (j > lo && !this.clear(...p, ...this.pos(P[j]))) j--; out.push(this.pos(P[j])); i = j; } return out;
  }
};
