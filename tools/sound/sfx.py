# เสียงเอฟเฟกต์: ปุ่มและหน้าจอ งานครัว การเล่น เสียงร้องของตัวละคร ฝีเท้า ลูปเตา และจิงเกิล
from dsp import *
import dsp
from nature import bubble, bell
N = lambda s: 440 * 2 ** ((s - 69) / 12)
# วัตถุดิบเสียง
wood = lambda f, d=.16, k=1.: modal(d, [(f, .035 * k, 1), (f * 2.42, .018 * k, .55), (f * 4.1, .009 * k, .3), (f * 6.7, .005, .18)], .0006)
def tap(d, c, w, k, g=1.): return noise(d, lambda t, f: g * np.exp(-t / k) * bell(f, c, w), 256)
metal = lambda f, d, k=1., g=1.: modal(d, [(f * r, k * q * R(.85, 1.15), g * a) for r, q, a in [(1, .5, 1), (1.503, .38, .5), (2.74, .3, .6), (4.07, .2, .35), (5.4, .14, .3), (7.9, .08, .2)]], .0005)
glass = lambda f, d=.5, k=1.: modal(d, [(f, .16 * k, 1), (f * 2.32, .09 * k, .5), (f * 4.25, .05 * k, .3), (f * 6.63, .03, .15)], .0006)
mar = lambda n, d=.5, g=1.: modal(d, [(N(n), .15, g), (N(n) * 3.93, .035, .32 * g), (N(n) * 9.2, .012, .14 * g)], .001) + np.pad(tap(.03, 2500, 1, .004, .25 * g), (0, int(d * SR) - int(.03 * SR)))
cel = lambda n, d=1.1, g=1.: modal(d, [(N(n), .34, g), (N(n) * 2, .22, .2 * g), (N(n) * 4.02, .1, .22 * g), (N(n) * 6.8, .04, .1 * g)], .001)
pop = lambda a, b, d=.07: sweep(d, [(0, a), (d * .5, b), (d, b * 1.02)]) * adsr(d, .002, d * .6, 6 / d * .3)
whoosh = lambda d, a, b, g=1., w=.8: noise(d, lambda t, f: g * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.6 * bell(f, a * (b / a) ** np.clip(t / d, 0, 1), w), 512)
sizz = lambda d, k, c=5200, g=1., n=300: noise(d, lambda t, f: g * np.minimum(1, t / .02) * np.exp(-t / k) * (.8 * bell(f, c, .9) + .25 * bell(f, 1700, 1.2)), 512) * (.75 + .25 * lp(white(d), 30) * 12) + np.pad(grains(d, n * d, lambda: modal(.01, [(R(2500, 8000), .0016, 1)], .0002) * R(.1, 1) ** 2, pan=False, dens=lambda a: np.exp(-a / k)), 0)[:int(d * SR)] * 1.6 * g
blub = lambda d, n, a=170, b=620: grains(d, n, lambda: bubble(a, b, .03), pan=False)
arp = lambda ns, dt, f=cel, g=1., **k: mix(*[(f(n, **k), i * dt, g * (.8 + .2 * i / max(1, len(ns) - 1))) for i, n in enumerate(ns)])
wet = lambda x, d=.35, w=.12, b=6000: trim(room(x, d, w, b))
cloth = lambda d=.12, c=1400, g=1.: noise(d, lambda t, f: g * np.sin(np.pi * np.clip(t / d, 0, 1)) * bell(f, c, 1.1), 256)
S = {}  # ชื่อ -> (กลุ่ม, LUFS, [ตัวสร้างของแต่ละแบบ])
def add(group, name, lufs, make, n=1): S[name] = (group, lufs, [make] * n)
# ---------- ปุ่มและหน้าจอ ----------
add('ui', 'ui', -22, lambda: mix((pop(520, 860), 0, 1), (tap(.02, 3500, .8, .003), 0, .5), (mar(79, .14), .004, .35)), 3)
add('ui', 'ui_go', -19, lambda: wet(mix((mar(72), 0, 1), (mar(79), .06, 1), (cel(84, .7), .12, .6), (tap(.03, 900, 1, .008), 0, .8))))
add('ui', 'ui_back', -22, lambda: mix((pop(760, 430, .08), 0, 1), (mar(67, .16), .01, .4), (cloth(.1, 1100), 0, .4)))
add('ui', 'ui_open', -22, lambda: wet(mix((whoosh(.2, 500, 2600), 0, .8), (pop(420, 940, .09), .08, 1), (cel(84, .4), .12, .25))))
add('ui', 'ui_close', -23, lambda: mix((whoosh(.16, 2400, 500), 0, .9), (pop(700, 340, .08), .05, 1)))
add('ui', 'ui_on', -21, lambda: mix((wood(700, .08), 0, 1), (mar(81, .2), .045, .8)))
add('ui', 'ui_pick', -21, lambda: mix((cloth(.1, 2200), 0, .7), (mar(74, .2), .02, .7), (mar(81, .25), .08, .8)))
add('ui', 'page', -22, lambda: mix((whoosh(.22, 1500, 4200, 1, 1.1), 0, 1), (tap(.06, 2600, 1.4, .02), .17, .9), (tap(.04, 900, 1, .01), .2, .6)), 3)
add('ui', 'toast', -21, lambda: wet(mix((cel(79, .6), 0, .9), (cel(84, .7), .09, 1))))
add('ui', 'deny', -20, lambda: mix((sweep(.13, [(0, 210), (.13, 165)], 'tri') * adsr(.13, .004, .05), 0, 1), (sweep(.17, [(0, 175), (.17, 128)], 'tri') * adsr(.17, .004, .07), .12, 1), (wood(180, .1), 0, .5)))
add('ui', 'coin', -20, lambda: wet(mix((glass(1980, .3, .6), 0, .8), (glass(2640, .6), .07, 1))), 2)
add('ui', 'star', -18, lambda: wet(mix((arp([84, 88, 91, 96], .055), 0, 1), (whoosh(.4, 2500, 8500, .4), 0, .5), (grains(.8, 40, lambda: glass(R(3000, 6500), .15, .4) * R(.1, 1), pan=False, dens=lambda a: np.exp(-a / .3)), .12, .22)), .9, .25))
add('ui', 'hammer', -17, lambda: wet(mix(*[(mix((wood(330 * R(.95, 1.05), .12), 0, 1), (metal(1500, .15, .15), 0, .3), (tap(.04, 700, 1.3, .01), 0, .8)), t, g) for t, g in [(0, .8), (.15, .9), (.3, 1)]]), .5, .15))
add('ui', 'swap', -20, lambda: wet(mix((whoosh(.24, 600, 3000), 0, .7), (pop(360, 760, .1), .13, 1), (mar(76, .3), .18, .5))))
add('ui', 'join', -18, lambda: wet(mix((mar(67), 0, 1), (mar(74), .09, 1), (mar(79), .18, 1))))
add('ui', 'leave', -20, lambda: wet(mix((mar(74), 0, 1), (mar(67), .11, 1))))
add('ui', 'beep', -17, lambda: wet(mix((mar(72, .5), 0, 1), (wood(900, .1), 0, .7), (cel(84, .4), 0, .3))))
add('ui', 'tick', -20, lambda: mix((wood(1250, .07), 0, 1), (tap(.02, 5000, .7, .003), 0, .5)))
add('ui', 'talk', -25, lambda: voice(.075, [(0, (f := R(280, 380))), (.075, f * R(.86, 1.2))], [([(0, R(500, 900)), (.075, R(500, 900))], 130, 1), ([(0, R(1300, 2300))], 220, .5), ([(0, 3000)], 350, .15)], .03, 1.) * adsr(.075, .008, .03), 6)
# ---------- จิงเกิล ----------
def brassy(n, d, g=1.): f = N(n); return voice(d, [(0, f * .97), (.05, f), (d, f)], [([(0, 700), (.06, 1500), (d, 1100)], 700, 1), ([(0, 2600)], 700, .3)], .02, .9) * adsr(d, .02, .08) * g
def chordal(ns, d, g=1.): return sum(brassy(n, d) for n in ns) * g / len(ns) ** .7
def drum(k): return {'k': lambda: sweep(.22, [(0, 150), (.05, 62), (.22, 45)]) * adsr(.22, .002, .1, 9), 's': lambda: mix((tap(.18, 2600, 1.4, .05), 0, 1), (wood(230, .12), 0, 1)), 'c': lambda: noise(1.6, lambda t, f: np.exp(-t / .5) * bell(f, 7500, 1.1), 512), 't': lambda: sweep(.2, [(0, 210), (.2, 120)]) * adsr(.2, .002, .1, 8)}[k]()
add('jingle', 'go', -14, lambda: wet(mix((chordal([72, 76, 79], .42), 0, 1), (mar(84, .5), 0, .7), (cel(96, .8), .02, .4), (drum('k'), 0, .9), (drum('c'), 0, .5), (whoosh(.3, 700, 4000), 0, .4)), .8, .2))
add('jingle', 'served', -15, lambda: wet(mix((arp([72, 76, 79, 84], .07, mar), 0, 1), (cel(88, .9), .22, .7), (glass(2093, .5), .26, .35), (drum('k'), 0, .4)), .7, .2))
add('jingle', 'gold', -14, lambda: wet(mix((arp([72, 76, 79, 84, 88, 91], .06, mar), 0, 1), (chordal([76, 79, 84], .5), .34, .7), (cel(96, 1.1), .36, .7), (arp([91, 96, 100, 103], .05), .42, .4)), .9, .25))
add('jingle', 'rush', -14, lambda: wet(mix(*[(metal(1050, .3, .35), i * .11, .7) for i in range(4)], (chordal([67, 71, 74], .16), .46, .9), (chordal([67, 71, 74], .16), .64, .9), (chordal([72, 76, 79, 84], .5), .82, 1.), (drum('k'), .46, .8), (drum('k'), .64, .8), (drum('c'), .82, .7), (drum('s'), .82, .7)), .8, .2))
add('jingle', 'over', -14, lambda: wet(mix(*[(metal(880, 1.0, .8), i * .24, .8) for i in range(3)], (chordal([67, 72, 76], .5), .72, .8), (drum('c'), .72, .5)), 1., .25))
add('jingle', 'win', -14, lambda: wet(mix((chordal([67, 71, 74], .14), 0, .9), (chordal([67, 71, 74], .14), .17, .9), (chordal([67, 71, 74], .14), .34, .9), (chordal([72, 76, 79], .42), .51, 1), (chordal([70, 74, 77], .3), .96, .9), (chordal([72, 76, 79, 84], 1.1), 1.3, 1.1), (arp([84, 88, 91, 96, 100, 103], .06), 1.34, .6), *[(drum('t'), t, .7) for t in (0, .17, .34)], (drum('k'), .51, 1), (drum('s'), .96, .8), (drum('k'), 1.3, 1), (drum('c'), 1.3, .9)), 1.3, .28))
add('jingle', 'lose', -16, lambda: wet(mix(*[(voice(d, [(0, N(n)), (d * .6, N(n)), (d, N(n) * .94)], [([(0, 500), (d * .4, 1000), (d, 450)], 400, 1), ([(0, 1900)], 500, .25)], .03, 1) * adsr(d, .03, .1), t, 1) for n, d, t in [(67, .28, 0), (66, .28, .32), (65, .28, .64), (64, .9, .96)]], *[(mar(n - 12, .5), t, .6) for n, t in [(67, 0), (66, .32), (65, .64), (60, .96)]]), 1., .22))
add('jingle', 'draw', -16, lambda: wet(mix((mar(72), 0, 1), (mar(76), .14, 1), (mar(72), .28, 1), (chordal([67, 72, 76], .6), .46, .8)), .9, .22))
add('jingle', 'unlock', -15, lambda: wet(mix((metal(620, .12, .1), 0, .7), (wood(420, .12), .1, 1), (whoosh(.5, 400, 5000), .12, .6), (arp([67, 72, 76, 79, 84], .08), .3, 1), (chordal([72, 76, 79], .8), .7, .7), (drum('c'), .7, .4)), 1.2, .28))
add('jingle', 'built', -15, lambda: wet(mix((drum('k'), 0, .9), (whoosh(.35, 500, 5000), 0, .5), (arp([72, 79, 76, 84], .08, mar), .05, 1), (chordal([72, 76, 79], .5), .37, .7), (cel(96, 1.), .4, .6)), .9, .24))
add('jingle', 'rankup', -13, lambda: wet(mix(*[(drum('t'), i * .07, .3 + i * .08) for i in range(8)], (chordal([65, 69, 72], .3), .56, .9), (chordal([67, 71, 74], .3), .9, .95), (chordal([72, 76, 79, 84], 1.5), 1.24, 1.1), (arp([84, 86, 88, 91, 93, 96, 98, 100, 103], .06), 1.3, .5), (drum('c'), 1.24, 1), (drum('k'), 1.24, 1), (drum('k'), .56, .7), (drum('s'), .9, .7)), 1.6, .3))
add('jingle', 'page_got', -16, lambda: wet(mix((whoosh(.25, 1500, 4200), 0, .8), (arp([79, 83, 86, 91], .08), .18, 1)), 1.1, .28))
# ---------- งานครัว ----------
crunch = lambda k, c: mix(*[(tap(.014, c * R(.7, 1.4), .8, .003), R(0, .035), R(.3, 1)) for _ in range(k)])
add('game', 'chop', -17, lambda: mix((wood(R(330, 380), .13), .012, 1), (metal(R(2600, 3200), .12, .08), .01, .22), (crunch(6, 3200), 0, .8), (tap(.03, 500, 1, .008), .012, .8)), 5)
add('game', 'chopped', -18, lambda: wet(mix((whoosh(.14, 1200, 3600), 0, .5), (mar(76, .3), .06, .9), (mar(83, .4), .13, 1), (wood(420, .1), .02, .5))))
add('game', 'knead', -18, lambda: mix((lp(tap(.16, 260, 1., .04), 900), 0, 1), (sweep(.13, [(0, 130), (.13, 72)]) * adsr(.13, .008, .06), 0, .9), (cloth(.12, 900), .03, .35), (bubble(260, 420), .05, .4)), 4)
add('game', 'pick', -20, lambda: mix((pop(R(330, 370), R(640, 720), .08), 0, 1), (cloth(.08, 2000), 0, .6)), 3)
add('game', 'place', -20, lambda: mix((wood(R(230, 270), .12), 0, 1), (tap(.04, 600, 1.2, .01), 0, .7), (cloth(.06, 1500), 0, .3)), 3)
add('game', 'plate', -19, lambda: wet(mix((glass(R(1250, 1350), .45), 0, .8), (glass(R(1850, 2000), .4), .035, .6), (wood(300, .1), .005, .6))), 2)
add('game', 'add', -19, lambda: mix((bubble(300, 480, .03), .03, 1), (bubble(500, 800, .02), .09, .7), (sizz(.3, .09), .02, .5), (tap(.04, 700, 1.2, .012), 0, .8)), 3)
add('game', 'trash', -19, lambda: mix((metal(310, .4, .35), .05, .5), (tap(.12, 420, 1.2, .03), .05, 1), (whoosh(.12, 1500, 500), 0, .5), (metal(520, .25, .2), .2, .35)))
add('game', 'sizzle', -18, lambda: sizz(1.1, .38), 2)
add('game', 'season', -18, lambda: wet(mix((metal(2093, .8, .7), 0, .8), (metal(2093, .8, .7), .15, .8)), .6, .15))
add('game', 'taste_wet', -19, lambda: mix((blub(.6, 22, 300, 900), 0, 1.4), (whoosh(.5, 900, 1500), 0, .4), (sizz(.4, .16), .1, .3)), 2)
add('game', 'taste_dry', -20, lambda: mix(*[(tap(.05, 6200, .8, .014), i * .1, R(.7, 1)) for i in range(5)], *[(tap(.02, 2600, 1, .005), i * .1, .4) for i in range(5)]), 2)
add('game', 'cooked', -16, lambda: wet(mix((metal(1568, 1.1, 1.1), 0, .8), (metal(2093, 1.2, 1.1), .13, .9), (noise(.7, lambda t, f: np.exp(-t / .2) * bell(f, 5500, 1) * .3), 0, .3)), .8, .18))
add('game', 'burnt', -16, lambda: mix((sizz(.9, .3, 3200), 0, 1), (sweep(.6, [(0, 320), (.6, 95)], 'tri', .05, 9) * adsr(.6, .02, .2), .04, .7), (tap(.2, 220, 1.1, .06), 0, 1)))
add('game', 'alarm', -20, lambda: mix(*[(metal(1760, .16, .12), i * .1, 1) for i in range(3)]))
add('game', 'order', -20, lambda: wet(mix((tap(.03, 4200, .8, .004), 0, .5), (tap(.03, 4200, .8, .004), .05, .5), (cel(81, .5), .08, .9), (cel(88, .7), .17, 1)), .6, .16), 2)
add('game', 'expire', -18, lambda: mix((mar(65, .35), 0, 1), (mar(61, .5), .15, 1), (sweep(.35, [(0, 300), (.35, 170)], 'tri') * adsr(.35, .02, .15), .12, .4)))
# เริ่มทำและลงมือเร่ง แยกตามวิธีทำอาหาร
add('game', 'start_boil', -17, lambda: mix((blub(1.1, 60, 220, 900), 0, 1.6), (whoosh(.3, 400, 1200), 0, .5), (metal(480, .3, .2), 0, .3)))
add('game', 'stir_boil', -21, lambda: mix((blub(.26, 10, 260, 800), 0, 1.4), (whoosh(.2, 500, 900), 0, .5), (metal(R(700, 900), .1, .06), .04, .15)), 4)
add('game', 'start_curry', -17, lambda: mix((blub(1.1, 34, 110, 380), 0, 1.8), (sizz(.6, .2, 3800), 0, .4), (tap(.1, 260, 1, .03), 0, .8)))
add('game', 'stir_curry', -20, lambda: mix((blub(.3, 6, 120, 330), 0, 1.7), (whoosh(.24, 260, 520), 0, .8), (wood(R(280, 340), .08), .05, .3)), 4)
scrape = lambda: mix((noise(.13, lambda t, f: np.sin(np.pi * t / .13) * (.6 * bell(f, R(3000, 3600), .25) + .4 * bell(f, 5400, .6)), 256), 0, .8), (metal(R(850, 1100), .22, .16), .09, .5))
add('game', 'start_stir', -16, lambda: mix((sizz(1.2, .42), 0, 1), (scrape(), .1, .5), (whoosh(.5, 300, 1500), 0, .5)))
add('game', 'stir_stir', -19, lambda: mix((scrape(), 0, 1), (sizz(.26, .1), .03, .5)), 4)
add('game', 'start_fry', -16, lambda: mix((sizz(1.4, .55, 6000, 1, 700), 0, 1), (blub(.8, 50, 500, 1500), 0, .8)))
add('game', 'stir_fry', -20, lambda: mix((sizz(.28, .11, 6200, 1, 700), 0, 1), (metal(R(1500, 1800), .12, .08), .02, .25)), 4)
add('game', 'start_grill', -17, lambda: mix((whoosh(.5, 220, 900, 1.4), 0, 1), (sizz(1., .34, 4200, .8, 500), .1, .9), (metal(600, .25, .15), .06, .3)))
add('game', 'stir_grill', -20, lambda: mix((metal(R(900, 1100), .12, .07), 0, .35), (sizz(.32, .13, 4000, 1, 500), .03, .9), (tap(.05, 480, 1, .014), .04, .8)), 4)
add('game', 'start_dessert', -18, lambda: wet(mix((arp([84, 88, 91], .07), 0, 1), (glass(1700, .3), 0, .4)), .7, .2))
whisk = lambda: mix(*[(mix((metal(R(2300, 2900), .07, .04), 0, .5), (tap(.04, 2400, 1, .01), 0, .7)), i * .065, R(.6, 1)) for i in range(3)], (whoosh(.2, 700, 1100), 0, .5))
add('game', 'stir_dessert', -21, whisk, 4)
add('game', 'start_set', -19, lambda: mix((glass(1500, .3), 0, .6), (wood(260, .1), .01, .8), (arp([79, 83, 86], .07, mar), .06, .7)))
add('game', 'stir_set', -22, lambda: mix((glass(R(1700, 2300), .2, .5), 0, .6), (cloth(.07, 2600), 0, .5), (wood(R(500, 620), .06), .05, .5)), 4)
add('game', 'start_steam', -18, lambda: mix((noise(1.2, lambda t, f: np.minimum(1, t / .05) * np.exp(-t / .4) * (bell(f, 7000, .9) + .3 * bell(f, 2500, .6))), 0, 1), (metal(420, .3, .2), 0, .4), (blub(.8, 24), .1, .7)))
add('game', 'stir_steam', -22, lambda: noise(.26, lambda t, f: np.sin(np.pi * t / .26) * bell(f, R(5200, 7200), .8), 512), 4)
add('game', 'start_bake', -17, lambda: mix((tap(.2, 190, .9, .05), 0, 1.2), (metal(260, .5, .4), .01, .4), (whoosh(.8, 160, 420, 1.5), .15, 1)))
add('game', 'stir_bake', -21, lambda: whoosh(.3, 190, R(420, 560), 1, .9), 4)
def motor(d, a, b): t = T(d); p = np.cumsum(curve(t, [(0, a), (d * .5, b), (d, a * .7)])) / SR; return (lp(np.sign(np.sin(TAU * p)) * .5 + .5 * np.sin(TAU * p * 6.02) + .25 * np.sin(TAU * p * 11.1), 5200) + noise(d, lambda t, f: .5 * bell(f, 2400, 1.1))) * adsr(d, .04, .1)
add('game', 'start_blend', -19, lambda: mix((motor(.9, 90, 230), 0, 1), (blub(.7, 40, 300, 900), .1, .8)))
add('game', 'stir_blend', -22, lambda: mix((motor(.26, 200, R(240, 280)), 0, 1), (blub(.2, 9, 400, 1100), 0, .5)), 3)
# ---------- การเล่น ----------
add('game', 'dash', -18, lambda: mix((whoosh(.24, 500, 2400, 1.2), 0, 1), (sweep(.12, [(0, 180), (.12, 380)]) * adsr(.12, .01, .06), 0, .35)), 3)
add('game', 'throw', -19, lambda: mix((whoosh(.24, 700, 2800), 0, 1), (sweep(.2, [(0, 330), (.2, 820)]) * adsr(.2, .01, .1), 0, .45)), 2)
add('game', 'catch', -18, lambda: mix((tap(.06, 800, 1.1, .012), 0, 1), (pop(560, 940, .09), .015, .8), (cloth(.06, 2200), 0, .4)))
add('game', 'lift', -18, lambda: mix((sweep(.3, [(0, 200), (.3, 520)], 'tri', .03, 14) * adsr(.3, .02, .1), 0, .7), (cloth(.2, 1200), 0, .5)))
add('game', 'land', -20, lambda: mix((tap(.12, 180, 1, .03), 0, 1.2), (cloth(.1, 900), 0, .5), (sweep(.09, [(0, 160), (.09, 80)]) * adsr(.09, .002, .05), 0, .8)), 2)
squash = lambda: sweep(.18, [(0, 190), (.05, 420), (.1, 260), (.18, 330)]) * adsr(.18, .004, .08, 8)
add('game', 'bonk', -14, lambda: wet(mix((wood(R(300, 350), .2, 1.7), 0, 1), (tap(.06, 900, 1.4, .012), 0, 1.2), (sweep(.14, [(0, 170), (.14, 70)]) * adsr(.14, .002, .08), 0, 1), (squash(), .03, .4)), .3, .1), 3)
add('game', 'ko', -13, lambda: wet(mix((tap(.1, 500, 1.6, .02), 0, 1.5), (sweep(.3, [(0, 180), (.3, 42)]) * adsr(.3, .002, .15), 0, 1.4), (wood(280, .2, 2), 0, .9), *[(glass(f, .3, .7), .2 + i * .1, .28) for i, f in enumerate([2400, 2900, 2200, 2700, 2000])], (sweep(.5, [(0, 900), (.5, 300)], vib=.06, vr=13) * adsr(.5, .02, .2), .16, .3)), .5, .16))
def splashy(b): return wet(mix((noise(1.3, lambda t, f: np.minimum(1, t / .008) * (np.exp(-t / (.12 * b)) * bell(f, 600, 1.6) + .5 * np.exp(-t / (.32 * b)) * bell(f, 3600, 1.2)) * (1 + b)), 0, 1), (sweep(.2, [(0, 260), (.2, 90)]) * adsr(.2, .003, .1), 0, .9 * b), (grains(1.3, 90 * b, lambda: bubble(400, 1700), pan=False, dens=lambda a: np.exp(-a / .45)), .1, .9)), .4, .1)
add('game', 'splash', -20, lambda: splashy(.5), 2)
add('game', 'splash_big', -14, lambda: splashy(1.3))
add('game', 'respawn', -18, lambda: wet(mix((whoosh(.5, 400, 3200), 0, .7), (arp([67, 72, 76, 79], .07, mar), .08, .9), (pop(300, 700, .1), .36, .8)), .6, .18))
add('game', 'poof', -21, lambda: mix((tap(.22, 420, 1.2, .06), 0, 1), (cloth(.2, 1600), 0, .5)))
add('game', 'snatch', -17, lambda: mix((whoosh(.3, 500, 2600, 1.2), 0, 1), *[(tap(.06, 700, 1.2, .015), .06 + i * .09, .8) for i in range(4)]))
add('game', 'shoo', -18, lambda: mix((tap(.05, 1500, 1.2, .01), 0, 1), (tap(.05, 1500, 1.2, .01), .14, 1), (arp([76, 83], .09, mar), .2, .8)))
add('game', 'hz_warn', -17, lambda: wet(mix(*[(mar(n, .4), t, 1) for n, t in [(76, 0), (81, .13), (76, .32), (81, .45)]], (metal(1180, .4, .4), 0, .3), (metal(1180, .4, .4), .32, .3)), .6, .16))
add('game', 'hz_holes', -14, lambda: wet(mix(*[(tap(.05, R(1800, 4200), .7, .006), t, g) for t, g in [(0, 1), (.05, .7), (.13, .9), (.17, .5), (.26, 1), (.3, .6)]], (sweep(.5, [(0, 1900), (.5, 520)]) * adsr(.5, .002, .3, 7), 0, .4), (glass(740, .7), .26, .5), (splashy(1.)[:, 0], .42, .9)), 1., .25))
add('game', 'hz_dark', -15, lambda: wet(mix((grains(.18, 26, lambda: tap(.01, 4000, 1.2, .002), pan=False), 0, 1.4), (metal(180, .3, .2), .16, .8), (tap(.05, 1500, 1.5, .008), .17, 1.4), (sweep(1.1, [(0, 230), (1.1, 34)], 'saw') * adsr(1.1, .01, .3) , .18, .5)), .9, .2))
add('game', 'boom', -13, lambda: wet(mix((tap(.06, 900, 1.2, .004), 0, 1.2), (sweep(1.4, [(0, 160), (.15, 70), (1.4, 30)], 'saw') * adsr(1.4, .004, .5, 3), 0, .8), (grains(1.2, 70, lambda: modal(.01, [(R(1500, 6000), .002, 1)], .0004) * R(.1, 1) ** 2, dens=lambda a: np.exp(-a / .3)), .05, .7), (tap(.5, 3000, 1.4, .003), .02, .5)), 1., .3))
add('game', 'bump', -16, lambda: mix((whoosh(.35, 300, 1800, 1.4), 0, .9), (tap(.3, 220, 1.3, .01), .02, 1), (tap(.25, 900, 1.4, .01), .06, .6)))
add('game', 'lights', -18, lambda: mix((tap(.03, 2200, 1.2, .005), 0, 1), (sweep(.45, [(0, 60), (.35, 220), (.45, 230)], 'saw') * adsr(.45, .1, .2), .02, .3), (arp([72, 79], .08), .14, .6)))
# ---------- เสียงร้องของตัวละคร: _y ดีใจ _o โดนชน ----------
F = lambda d, a, b, c=2900: [([(0, a[0]), (d * .4, a[1]), (d, a[2])], 170, 1), ([(0, b[0]), (d * .4, b[1]), (d, b[2])], 240, .7), ([(0, c)], 380, .25)]
def cry(d, f0, a, b, breath=.05, rough=0, rr=28, tilt=.95, at=.015, c=2900): return voice(d, f0, F(d, a, b, c), breath, tilt, rough, rr) * adsr(d, at, d * .35)
VO = {
    'shiba': (lambda: mix(*[(cry(.12, [(0, 520), (.04, 760 * R(.95, 1.05)), (.12, 430)], (500, 1100, 600), (1500, 1900, 1400), .12), t, 1) for t in (0, .17)]), lambda: cry(.3, [(0, 980), (.08, 1150), (.3, 560)], (700, 900, 500), (1900, 2100, 1500), .06)),
    'cat': (lambda: cry(.42, [(0, 560), (.16, 780 * R(.96, 1.04)), (.42, 520)], (420, 1050, 500), (2300, 1600, 1000), .03), lambda: cry(.34, [(0, 900), (.1, 1080), (.34, 640)], (600, 1200, 700), (2400, 2100, 1500), .08, .3, 45)),
    'duck': (lambda: mix(*[(cry(.13, [(0, 300), (.13, 250)], (700, 1050, 800), (1700, 2100, 1800), .08, .55, 90, .5), t, g) for t, g in [(0, 1), (.17, .9), (.33, .75)]]), lambda: cry(.32, [(0, 380), (.32, 230)], (800, 1200, 700), (1900, 2300, 1700), .1, .6, 80, .5)),
    'panda': (lambda: mix(*[(cry(.15, [(0, 300), (.07, 420), (.15, 330)], (350, 800, 420), (1000, 1300, 900), .06), t, 1) for t in (0, .19)]), lambda: cry(.34, [(0, 400), (.09, 470), (.34, 210)], (600, 850, 400), (1200, 1400, 900), .08, .25, 32)),
    'rabbit': (lambda: mix(*[(cry(.075, [(0, 1050), (.04, 1420), (.075, 1200)], (900, 1300, 1000), (2600, 3000, 2600), .05), i * .1, 1) for i in range(3)]), lambda: cry(.22, [(0, 1500), (.06, 1750), (.22, 1000)], (900, 1500, 900), (2700, 3100, 2300), .08)),
    'elephant': (lambda: cry(.55, [(0, 300), (.12, 460), (.35, 520), (.55, 400)], (600, 1300, 900), (1500, 2400, 1700), .08, .35, 60, .45, .04), lambda: cry(.4, [(0, 480), (.4, 230)], (900, 1100, 600), (2000, 2200, 1300), .1, .5, 50, .5)),
    'croc': (lambda: mix(*[(cry(.11, [(0, 170), (.05, 250), (.11, 190)], (400, 750, 450), (1000, 1500, 1100), .1, .6, 40), t, 1) for t in (0, .14, .28)]), lambda: cry(.4, [(0, 230), (.4, 105)], (500, 700, 350), (1100, 1300, 900), .16, .8, 34)),
    'capy': (lambda: mix(*[(cry(.13, [(0, 900), (.13, 1500)], (900, 1100, 1300), (1900, 2100, 2500), .03, tilt=1.6), t, 1) for t in (0, .17)]), lambda: cry(.3, [(0, 420), (.1, 520), (.3, 300)], (400, 700, 420), (1100, 1300, 1000), .05)),
}
for a, (y, o) in VO.items(): add('game', 'vo_' + a, -19, (lambda y: lambda: wet(y(), .25, .07))(y), 2); add('game', 'ow_' + a, -17, (lambda o: lambda: wet(o(), .25, .07))(o), 1)
# ---------- ฝีเท้า ----------
thud = lambda f=130: sweep(.07, [(0, f), (.07, f * .55)]) * adsr(.07, .003, .04)
add('game', 'step_sand', -30, lambda: mix((noise(.12, lambda t, f: np.sin(np.pi * np.clip(t / .12, 0, 1)) ** 1.5 * bell(f, R(2200, 3200), 1), 256), 0, 1), (thud(), 0, .5)), 4)
add('game', 'step_wood', -30, lambda: mix((wood(R(170, 230), .1), 0, 1), (tap(.04, 700, 1.2, .01), 0, .5)), 4)
add('game', 'step_snow', -30, lambda: mix(*[(tap(.02, R(1500, 3400), .6, .005), R(0, .07), R(.4, 1)) for _ in range(9)], (thud(110), 0, .4)), 4)
add('game', 'step_stone', -31, lambda: mix((tap(.05, R(1100, 1600), 1., .009), 0, 1), (thud(150), 0, .5)), 4)
add('game', 'step_ice', -31, lambda: mix((glass(R(1500, 2100), .1, .3), 0, .4), (noise(.09, lambda t, f: np.exp(-t / .03) * bell(f, 5200, .8), 256), 0, .8), (thud(140), 0, .5)), 4)
# ---------- ลูปเตาที่กำลังทำงาน ----------
flat = lambda d, f: loop(np.stack([f(), f()], 1), d)
BEDS = {
    'cook_boil': (8, lambda d: grains(d, d * 60, lambda: bubble(200, 850, .025)) + grains(d, d * 14, lambda: bubble(110, 260, .05)) * 1.3 + flat(d, lambda: noise(d + 1, lambda t, f: .02 * bell(f, 500, 1.3) + .004 * bell(f, 6000, 1))), -27),
    'cook_fry': (8, lambda d: flat(d, lambda: noise(d + 1, lambda t, f: .02 * bell(f, 5600, .9) + .008 * bell(f, 1900, 1.2))) + grains(d, d * 420, lambda: modal(.01, [(R(2200, 8500), .0018, 1)], .0002) * R(.05, 1) ** 3) * .3, -27),
    'cook_fire': (9, lambda d: flat(d, lambda: noise(d + 1, lambda t, f: .03 * bell(f, 170, 1.1) * (1 + .4 * np.sin(TAU * t / d * 7)) + .003 * bell(f, 1500, 1.4))) + grains(d, d * 26, lambda: tap(.02, R(900, 4500), .9, R(.002, .006))) * .5, -28),
}
