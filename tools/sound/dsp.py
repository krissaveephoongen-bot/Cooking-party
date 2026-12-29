# เครื่องมือปั้นเสียงพื้นฐาน: ตัวกรอง เนื้อเสียงรบกวนที่คุมสเปกตรัมตามเวลา เสียงเคาะแบบโมดัล เสียงร้องแบบฟอร์แมนต์ ห้องก้อง และลูปไร้รอยต่อ
import numpy as np, subprocess, os
from scipy.signal import butter, sosfilt, fftconvolve, istft
SR = 44100; TAU = 2 * np.pi
rng = np.random.default_rng(7)
def seed(s): global rng; rng = np.random.default_rng(s)
def R(a=0., b=1.): return float(rng.uniform(a, b))
def T(d): return np.arange(int(d * SR)) / SR
def filt(x, kind, f, order=2): return sosfilt(butter(order, np.clip(np.asarray(f) / (SR / 2), 1e-4, .999), kind, output='sos'), x, axis=0)
hp = lambda x, f, o=2: filt(x, 'high', f, o)
lp = lambda x, f, o=2: filt(x, 'low', f, o)
bp = lambda x, a, b, o=2: filt(x, 'band', (a, b), o)
def white(d): return rng.standard_normal(int(d * SR))
def curve(t, pts): p = np.array(pts, float); return np.interp(t, p[:, 0], p[:, 1])
def adsr(d, a=.004, r=.05, k=0.):  # ขึ้นเร็ว ค้าง แล้วลง k = ความเร็วจางระหว่างค้าง
    t = T(d); return np.minimum(1, t / a) * np.exp(-k * t) * np.clip((d - t) / r, 0, 1) ** 1.5
def mix(*L):  # (เสียง, เวลา, ความดัง[, แพน])  มีแพนหรือเสียงสเตอริโอเมื่อไรได้ผลเป็นสเตอริโอ
    st = any(len(q) > 3 or q[0].ndim > 1 for q in L); n = max(int(q[1] * SR) + len(q[0]) for q in L); o = np.zeros((n, 2) if st else n)
    for q in L:
        x, i, g = q[0], int(q[1] * SR), q[2]
        if st and x.ndim == 1: p = (q[3] if len(q) > 3 else 0) * np.pi / 4 + np.pi / 4; x = np.stack([x * np.cos(p), x * np.sin(p)], 1) * 1.2
        o[i:i + len(x)] += x * g
    return o
NK = 2.6  # ให้ mag = 1 ทุกความถี่ได้ค่าเบี่ยงเบนมาตรฐาน 1
def noise(d, mag, nf=1024):  # เสียงรบกวนที่ปั้นสเปกตรัมตามเวลา: mag(t, f) -> แอมพลิจูด
    h = nf // 4; n = int(d * SR) // h + 6; f = np.fft.rfftfreq(nf, 1 / SR); t = np.arange(n) * h / SR; M = np.broadcast_to(mag(t[:, None], f[None, :]), (n, len(f)))
    Z = M * np.exp(1j * rng.uniform(0, TAU, M.shape)); _, x = istft(Z.T, SR, nperseg=nf, noverlap=nf - h); x = x[:int(d * SR)] / nf ** .5 * NK
    if d < 3: k = int(len(x) * .15); x[-k:] *= np.linspace(1, 0, k)  # เสียงสั้นต้องจางจนเงียบ ไม่ขาดห้วน
    return x
bell = lambda f, c, w: np.exp(-.5 * (np.log2(np.maximum(f, 20) / c) / w) ** 2)  # เนินบนสเปกตรัม w = กี่ออกเทฟ
def modal(d, modes, hit=.0015):  # วัตถุถูกเคาะ: [(ความถี่, เวลาจาง, ดัง), ...]
    t = T(d); x = sum(a * np.sin(TAU * f * t + R(0, .3)) * np.exp(-t / k) for f, k, a in modes); return x * np.minimum(1, t / hit) * np.clip((d - t) / .02, 0, 1)
def sweep(d, pts, shape='sin', vib=0, vr=6):
    t = T(d); f = curve(t, pts) * (1 + vib * np.sin(TAU * vr * t)); p = np.cumsum(f) / SR; return {'sin': np.sin(TAU * p), 'tri': 2 * np.abs(2 * (p % 1) - 1) - 1, 'saw': sum(np.sin(TAU * p * k) / k for k in range(1, 14)) * .6}[shape]
def voice(d, f0, forms, breath=.05, tilt=1.1, rough=0, rr=28, top=9000):  # เสียงร้อง: f0 กับฟอร์แมนต์เปลี่ยนตามเวลา forms = [(pts, กว้าง Hz, ดัง)]
    t = T(d); f = curve(t, f0) * (1 + .006 * np.sin(TAU * 5.3 * t + 1)); ph = TAU * np.cumsum(f) / SR; F = [(curve(t, p), w, g) for p, w, g in forms]
    env = lambda q: sum(g / (1 + ((q - c) / w) ** 2) for c, w, g in F) + .02
    x = np.zeros(len(t))
    for k in range(1, int(top / f.min()) + 1):
        q = f * k; x += np.sin(ph * k) * env(q) * k ** -tilt * (q < top)
    if rough: x *= 1 - rough * (.5 + .5 * np.sin(TAU * rr * t + 2 * np.sin(TAU * 3 * t)))
    if breath: b = noise(d, lambda tt, ff: sum(g / (1 + ((ff - np.interp(tt, t, c)) / (w * 1.6)) ** 2) for c, w, g in F)); x = x + breath * b * x.std() / b.std()
    return x
def grains(d, n, make, tail=.3, pan=True, dens=None):  # โปรยเม็ดเสียงเล็ก ๆ แบบวนรอบ จึงลูปได้
    N = int(d * SR); o = np.zeros((N, 2) if pan else N)
    for _ in range(int(n)):
        at = R(0, d)
        if dens is not None and R() > dens(at): continue
        g = make(); i = (int(at * SR) + np.arange(len(g))) % N
        if pan: p = R(0, np.pi / 2); np.add.at(o, i, np.stack([g * np.cos(p), g * np.sin(p)], 1))
        else: np.add.at(o, i, g)
    return o
def room(x, d=.5, wet=.2, bright=5000, pre=.008):  # ห้องก้องสเตอริโอ
    t = T(d * 1.4); ir = lp(rng.standard_normal((len(t), 2)) * np.exp(-6.9 * t / d)[:, None], bright); ir /= np.sqrt((ir ** 2).sum(0)); y = x if x.ndim > 1 else np.stack([x, x], 1) * .8
    w = np.stack([fftconvolve(y[:, c], ir[:, c]) for c in (0, 1)], 1); o = np.zeros((len(w) + int(pre * SR), 2)); o[int(pre * SR):] += w * wet; o[:len(y)] += y; return o
def mono(x): return x.mean(1) if x.ndim > 1 else x
def drive(x, g=2.): return np.tanh(x / (np.abs(x).max() + 1e-9) * g) / np.tanh(g)
def fade(x, a=.002, r=.03):
    n = len(x); e = np.minimum(1, np.minimum(np.arange(n) / (a * SR + 1), (n - 1 - np.arange(n)) / (r * SR + 1))); return x * (e[:, None] if x.ndim > 1 else e)
def trim(x, db=-62):
    e = np.abs(x).max(1) if x.ndim > 1 else np.abs(x); L = np.where(e > e.max() * 10 ** (db / 20))[0]; return x[max(0, L[0] - 30):L[-1] + 1]
def loop(x, d, xf=.5):  # ตัดเป็นคาบ d วินาทีโดยเชื่อมหัวท้ายแบบพลังงานคงที่ (x ต้องยาวอย่างน้อย d + xf)
    n, k = int(d * SR), int(xf * SR); y = x[:n].copy(); w = np.linspace(0, np.pi / 2, k); w = w[:, None] if x.ndim > 1 else w; y[:k] = x[:k] * np.sin(w) + x[n:n + k] * np.cos(w); return y
def wrap(x, a=.1, b=.2): return np.concatenate([x[-int(a * SR):], x, x[:int(b * SR)]])  # ต่อหัวท้ายกันช่องว่างของ mp3
def loud(x):  # ความดังแบบ K-weighting ช่วงที่ดังสุด 400 มิลลิวินาที
    y = hp(x, 60); y = y + .58 * hp(y, 1700, 1); p = (y ** 2).sum(1) if y.ndim > 1 else 2 * y ** 2; k = min(len(p), int(.4 * SR)); c = np.concatenate([[0], np.cumsum(p)]); return -.691 + 10 * np.log10(max(1e-12, (c[k:] - c[:-k]).max() / int(.4 * SR)))
def level(x, lufs, peak=.89): x = x * 10 ** ((lufs - loud(x)) / 20); p = np.abs(x).max(); return x if p <= peak else np.tanh(x / peak * 1.0) * peak if p < peak * 1.8 else np.tanh(x / p * 1.8) * peak / np.tanh(1.8)
def save(path, x, q='5', ch=None):
    ch = ch or (2 if x.ndim > 1 else 1); os.makedirs(os.path.dirname(path), exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-c:a', 'libmp3lame', '-q:a', q, '-map_metadata', '-1', path], input=np.clip(x, -1, 1).astype('<f4').tobytes(), check=True)
def load(path, ch=1): return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-f', 'f32le', '-ac', str(ch), '-ar', str(SR), '-'], capture_output=True, check=True).stdout, '<f4').reshape(-1, ch).squeeze()
