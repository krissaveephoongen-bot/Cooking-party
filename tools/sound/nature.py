# เสียงธรรมชาติ: คลื่น แม่น้ำ ฝน ลม พายุหิมะ ฟ้าร้อง ฟ้าผ่า นก นางนวล จิ้งหรีด กบ และเสียงคนในตลาด
from dsp import *
import dsp
ST = lambda f: np.stack([f(), f()], 1)
def surf(d, n, big=1.):  # คลื่นซัดฝั่ง: ยกตัว แตก แล้วไหลกลับพร้อมฟองซ่า
    P = [(i * d / n + R(-.5, .5), R(.65, 1.) * big, R(-.5, .5)) for i in range(n)]
    def side(c):
        def mag(t, f):
            m = .012 * bell(f, 260, 1.6) + .004 * bell(f, 1800, 1.5)
            for at, g, p in P:
                for off in (-d, 0, d):
                    u = t - at - off + p * c * .25; up = np.clip(u / 2.2, 0, 1) ** 2 * (u < 2.2); br = np.where(u >= 2.2, np.exp(-(u - 2.2) / 1.0), 0); ws = np.where(u >= 2.2, np.clip((u - 2.2) / .5, 0, 1) * np.exp(-np.maximum(0, u - 2.2) / 2.1), 0); q = 1 - .3 * p * c
                    m = m + g * q * (.07 * up * bell(f, 190 + 260 * up, 1.0) + br * (.10 * bell(f, 420, 1.5) + .035 * bell(f, 2200, 1.4)) + ws * .024 * bell(f, 5200 - 2600 * np.clip((u - 2.2) / 5, 0, 1), 1.0))
            return m
        return noise(d + 1, mag, 2048)
    x = np.stack([side(-1), side(1)], 1); fz = grains(d, 1500, lambda: modal(.012, [(R(2500, 9000), .002, 1)], .0003) * R(.1, 1) ** 2, dens=lambda a: max([np.exp(-((a - p[0] - 2.8) % d) / 2.4) for p in P]))
    return loop(x, d, .8) + fz * .02
def bubble(a, b, k=.02): f = R(a, b); d = R(.6, 1.6) * k * 4; t = T(d); return np.sin(TAU * np.cumsum(f * (1 + t / d * R(.1, .5))) / SR) * np.exp(-t / (d / 4)) * np.minimum(1, t / .0012) * R(.2, 1) ** 1.5
def river(d): return loop(ST(lambda: noise(d + 1, lambda t, f: (.06 * bell(f, 380, 1.1) + .026 * bell(f, 1700, 1.3)) * (1 + .3 * np.sin(TAU * t / d * 3 + f / 900)))), d) + grains(d, d * 70, lambda: bubble(380, 1700)) * .075 + grains(d, d * 7, lambda: bubble(180, 420, .05)) * .16
def drop(): return modal(R(.006, .02), [(R(1800, 7500), R(.0012, .004), 1)], .0003) * R(.08, 1) ** 3
def rain(d, heavy):
    b = loop(ST(lambda: noise(d + 1, lambda t, f: (.05 + .07 * heavy) * bell(f, 5200, 1.3) + (.015 + .07 * heavy) * bell(f, 900, 1.6) + .04 * heavy * bell(f, 220, 1.) * (1 + .3 * np.sin(TAU * 2 * t / d)))), d)
    return b + grains(d, d * (420 + 900 * heavy), drop) * (.20 + .05 * heavy) + grains(d, d * (9 + 24 * heavy), lambda: bubble(500, 1500, .012)) * (.07 + .05 * heavy)
def wind(d, hard):  # ลม: ศูนย์กลางความถี่เดินไปมา มีเสียงหวีดเมื่อแรง
    def side():
        a, b, c = R(0, 6), R(0, 6), R(0, 6); g = lambda t: .55 + .3 * np.sin(TAU * t / d * 2 + a) + .15 * np.sin(TAU * t / d * 5 + b)
        return noise(d + 1, lambda t, f: g(t) ** (1.3 + hard) * ((.055 + .05 * hard) * bell(f, 260 * (1 + 1.1 * g(t)), .75) + (.006 + .024 * hard) * bell(f, 1100 + 900 * g(t), .9) + hard * .075 * bell(f, 780 * (1 + .5 * np.sin(TAU * t / d * 3 + c)), .07) + hard * .03 * bell(f, 1480 * (1 + .3 * np.sin(TAU * t / d * 4 + a)), .05) + hard * .012 * bell(f, 5500, .9)), 2048)
    return loop(ST(side), d, .8)
def thunder(d, near, s):  # ฟ้าร้อง: ต้นเสียงฉีก ตามด้วยเสียงกลิ้งหลายระลอก
    dsp.seed(s); rolls = [(0, 1.)] + [(R(.3, d * .55), R(.3, .85)) for _ in range(6)]
    e = lambda t: sum(g * np.where(t >= a, (1 - np.exp(-np.maximum(0, t - a) / (.02 if a == 0 and near else .16))) * np.exp(-np.maximum(0, t - a) / R(.7, 1.5)), 0) for a, g in rolls)
    E = {}
    def mag(t, f): v = E.setdefault(0, e(t)); return v * (.30 * bell(f, 75, 1.) + (.12 if near else .07) * bell(f, 260, 1.2) + (.05 * np.exp(-t / .8) if near else .004) * bell(f, 1300, 1.3))
    def side(): return noise(d, mag, 2048)
    x = drive(ST(side), 2.2 if near else 1.5); return fade(room(x, 2.6, .45, 1400 if near else 700), .002 if near else .12, .8)[:int((d + 1) * SR)]
def bolt(s):  # ฟ้าผ่าใกล้: เสียงฉีกเป็นคลื่นช็อกถี่ ๆ แล้วระเบิดทุ้ม
    dsp.seed(s); n = int(1.1 * SR); x = np.zeros((n, 2)); k = 0.
    while k < .5:
        g = np.exp(-k / .16) * R(.3, 1); L = int(R(.0006, .004) * SR); w = np.linspace(1, -1, L) * g; p = R(.2, .8); i = int(k * SR); x[i:i + L, 0] += w * p; x[i:i + L, 1] += w * (1 - p); k += rng.exponential(.0016 + k * .012)
    x = hp(x, 180) + .5 * x; z = ST(lambda: noise(1.1, lambda t, f: np.exp(-t / .09) * (.12 * bell(f, 3000, 1.8) + .25 * bell(f, 400, 1.3))))
    return fade(mix((room(drive(x + z * 1.2, 3), 1.6, .35, 5000), 0, .9), (thunder(4.5, True, s + 90), .03, .8)), .0005, .9)
def chirp(kind):
    if kind == 0: L = [(sweep(.07, [(0, R(3800, 4300)), (.03, R(5000, 5600)), (.07, R(3300, 3900))]) * adsr(.07, .008, .03), i * .11, R(.6, 1)) for i in range(3 + int(R(0, 4)))]
    elif kind == 1: L = [(sweep(.34, [(0, 3100), (.12, 3500), (.34, 2500)], vib=.02, vr=26) * adsr(.34, .03, .12), 0, 1), (sweep(.24, [(0, 2600), (.24, 2950)]) * adsr(.24, .03, .1), .42, .8)]
    elif kind == 2: L = [(sweep(.045, [(0, 5600), (.045, 4200)]) * adsr(.045, .004, .02), i * .062, .5 + .5 * np.sin(i / 14 * np.pi)) for i in range(15)]
    else: L = [(sweep(.22, [(0, 1150), (.1, 1280), (.22, 1080)]) * adsr(.22, .05, .08), t, g) for t, g in [(0, .8), (.36, 1), (.62, .7)]]  # นกเขา
    return trim(room(mix(*L), 1.1, .3, 6000))
def gull(n, s): dsp.seed(s); L = [(voice(d := R(.26, .4), [(0, 820), (d * .25, R(1250, 1450)), (d, R(760, 880))], [([(0, 1500), (d, 1200)], 420, 1), ([(0, 2900), (d, 2500)], 500, .8), ([(0, 4300), (d, 3900)], 700, .3)], .05, .7, .25, 60) * adsr(d, .02, .1), i * R(.33, .42), 1 - i * .12) for i in range(n)]; return trim(room(mix(*L), 1.3, .28, 5000))
def birds(d): return ambient(d, [(lambda: chirp(int(R(0, 3)) if R() < .8 else 3), d * .75)], .004)
def ambient(d, L, hiss):  # วางเสียงสุ่มลงบนพื้นเสียงเบา ๆ แบบวนรอบ
    n = int(d * SR); o = loop(ST(lambda: noise(d + 1, lambda t, f: hiss * bell(f, 700, 2.4))), d)
    for f, c in L:
        for _ in range(int(c)):
            x = f(); x = np.stack([x, x], 1) if x.ndim < 2 else x; g, p = R(.15, 1) ** 1.4, R(0, 1); np.add.at(o, (int(R(0, d) * SR) + np.arange(len(x))) % n, x * [g * (1 - p) ** .5, g * p ** .5])
    return o
def night(d):  # จิ้งหรีดหลายตัว กบไกล ๆ
    o = ambient(d, [(lambda: mono(frog()) * .5, 6)], .005); t = T(d)
    for i in range(7):
        f, r, a, p = R(3900, 5200), round(R(1.4, 2.6) * d) / d, R(.01, .05), R(.1, .9); u = (t * r + R()) % 1; c = np.clip(np.sin(TAU * u * 3 / .5) , 0, 1) ** .7 * (u < .5); o += (np.sin(TAU * np.round(f * d) / d * t) * lp(c, 300) * a)[:, None] * [p, 1 - p]
    return o
def frog(): return room(mix(*[(voice(.13, [(0, 190), (.13, 240)], [([(0, 500), (.13, 900)], 160, 1), ([(0, 1700)], 300, .4)], .02, .8, .7, 75) * adsr(.13, .012, .05), i * .2, 1) for i in range(2)]), .9, .25, 3000)
def crowd(d):  # เสียงคุยจอแจ: หลายเสียงพูดพึมพำซ้อนกัน จับคำไม่ได้
    V = [(700, 1200), (400, 2100), (500, 950), (350, 800), (600, 1750)]
    def say():
        b = R(110, 260); L = []; t = 0
        for _ in range(int(R(3, 9))):
            q = R(.09, .2); a, c = V[int(R(0, 5))]; L.append((voice(q, [(0, b * R(.9, 1.2)), (q, b * R(.85, 1.1))], [([(0, a * R(.9, 1.1))], 110, 1), ([(0, c)], 180, .5), ([(0, 2700)], 260, .15)], .03, 1.2, top=4200) * adsr(q, .025, .05), t, R(.4, 1))); t += q * R(.8, 1.2)
        return lp(mix(*L), 2600)
    o = ambient(d, [(say, d * 7)], .006); return loop(room(np.concatenate([o, o[:int(1.5 * SR)]]), .8, .5, 2500), d, .6)
def firecrackers(d):  # พลุเล็กถี่ ๆ อยู่ไกล: ประกายแตกตัวยิบย่อย ซ้อนบนเสียงคุยเบา ๆ
    fizz = lambda: noise(d + 1, lambda t, f: .01 * bell(f, 900, 1.4) * (1 + .4 * np.sin(TAU * t / d * 2 + f / 700)))
    return grains(d, int(d * 2.6), lambda: modal(.02, [(R(1800, 7000), .0015, 1)], .0004) * R(.05, 1) ** 2, dens=lambda a: .6 + .4 * np.sin(TAU * a / 4), pan=True) + loop(ST(fizz), d) * .6
LOOPS = {  # ชื่อ: (ยาว, สร้าง, LUFS)
    'waves': (26, lambda d: surf(d, 4), -24), 'sea': (20, lambda d: surf(d, 5, 1.) * .5 + wind(d, .15) * .5 + river(d) * .25, -24), 'river': (16, river, -26), 'rain': (12, lambda d: rain(d, 0.), -24), 'storm': (14, lambda d: rain(d, 1.) + wind(d, .5) * .35, -20),
    'breeze': (18, lambda d: wind(d, 0.), -27), 'fireworks': (20, lambda d: firecrackers(d), -27), 'blizzard': (16, lambda d: wind(d, 1.), -20), 'birds': (24, birds, -28), 'night': (20, night, -28), 'crowd': (18, crowd, -28)}
def swash():  # คลื่นใหญ่ซัดเข้าครัว
    return fade(ST(lambda: noise(5.2, lambda t, f: np.clip(t / .9, 0, 1) ** 2 * (np.where(t < .9, 1, np.exp(-(t - .9) / 1.3)) * (.2 * bell(f, 260 + 200 * t, 1.4) + .05 * bell(f, 1500, 1.4)) + np.where(t > .8, np.exp(-(t - .8) / 1.6), 0) * .045 * bell(f, 5200 - 700 * t, 1.1)))), .02, .8) + np.pad(grains(4.4, 900, lambda: bubble(300, 1500), dens=lambda a: np.exp(-a / 1.6)) * .06, ((int(.8 * SR), 0), (0, 0)))
def creak(s): dsp.seed(s); d = R(.9, 1.5); t = T(d); f = curve(t, [(0, R(24, 34)), (d * .4, R(48, 70)), (d, R(20, 30))]); p = np.cumsum(f) / SR; k = np.diff(np.floor(p), prepend=0) * (.6 + .4 * rng.random(len(t))); return trim(room(sum(fftconvolve(k, modal(.05, [(q, .009, 1)]))[:len(t)] * g for q, g in [(R(420, 520), 1), (R(900, 1100), .8), (R(1700, 2100), .5), (2900, .25)]) * adsr(d, .15, .3), .5, .2, 4000))
def horn(): return trim(room(sum(voice(1.5, [(0, f * .97), (.12, f), (1.3, f), (1.5, f * .96)], [([(0, 380)], 260, 1), ([(0, 900)], 300, .5), ([(0, 1700)], 500, .2)], .02, .9) for f in (155.6, 196, 233.1)) * adsr(1.5, .07, .25), 1.8, .35, 2500))
SHOTS = {  # ชื่อ: (สร้าง, LUFS)
    **{f'thunder{i+1}': ((lambda s: lambda: thunder(6, True, s))(20 + i), -13) for i in range(2)}, **{f'far{i+1}': ((lambda s: lambda: thunder(6.5, False, s))(30 + i), -19) for i in range(3)}, **{f'bolt{i+1}': ((lambda s: lambda: bolt(s))(41 + i), -10) for i in range(2)},
    'gull1': (lambda: gull(3, 5), -21), 'gull2': (lambda: gull(5, 6), -21), 'gull3': (lambda: gull(1, 8), -21), 'bird1': (lambda: chirp(0), -25), 'bird2': (lambda: chirp(1), -25), 'bird3': (lambda: chirp(3), -25), 'frog': (frog, -25),
    'swash': (swash, -13), 'creak1': (lambda: creak(3), -23), 'creak2': (lambda: creak(9), -23), 'creak3': (lambda: creak(12), -23), 'horn': (horn, -17)}
