# ปั้นและเรนเดอร์ภาพอาหารสมจริงสำหรับเมนู ตั๋ว และการ์ดภารกิจ ใช้แสงและเครื่องมือชุดเดียวกับ icons3d.py
#   python tools/food3d.py [out=art/ui/food] [spp=64] [size=320] ชื่อ ...   (ไม่ใส่ชื่อ = ทุกจาน)
# เพิ่มจานใหม่: เขียนฟังก์ชันชื่อเดียวกับ id ในสูตร ติด @dish แล้วเพิ่มชื่อใน CP.DISHPICS (js/icons.js)  ภาชนะต้องตรงกับ CP.wareOf
import sys, os
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import icons3d as K
from icons3d import *
K.OUT, K.SPP, K.SIZE = 'art/ui/food', 64, 320; DISH = {}
def dish(pitch=42, yaw=0):
    def d(f): DISH[f.__name__] = f; K.ICON['dish_' + f.__name__] = (f, pitch, yaw, 85); return f
    return d
N = lambda *p: noise.noise(Vector((p + (0, 0))[:3])); U = random.uniform
rgb = lambda h: Vector(lin(h)[:3]); mixv = lambda a, b, t: a.lerp(b, max(0, min(1, t))); sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, (x - a) / (b - a))))

def studio(base=K.scene): # แสงอาหาร: ไฟหลักซ้ายหน้านุ่มลง ไฟหลังไม่สะท้อนเป็นแผ่นขาว เหลือไฟดวงเล็กทำจุดวาว
    base(); s = bpy.context.scene
    for o, e in zip([o for o in s.objects if o.type == 'LIGHT'], (178, 40, 105, 34, 8)): o.data.energy = e; o.visible_glossy = e in (178, 40)
    for at, size, e in (((-1.6, 4.2, 4.4), .7, 26), ((2.2, 3.8, 4.8), .4, 11)): l = bpy.data.lights.new('l', 'AREA'); l.size, l.energy, l.color = size, e, (1, .97, .9); o = bpy.data.objects.new('l', l); s.collection.objects.link(o); o.location = at; o.rotation_euler = (-Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    next(n for n in s.world.node_tree.nodes if n.type == 'BACKGROUND').inputs[1].default_value = .55; s.view_settings.exposure = .16
K.scene = studio

# ---------- วัสดุ ----------
def ramp(cols, scale, rough, bump=.3, bs=20, **k): # ไล่หลายสีด้วยลายนอยส์
    m = mat(cols[0][1], rough, 0, bump, bs, c2=cols[-1][1], mix=scale, **k); r = next(n for n in m.node_tree.nodes if n.type == 'VALTORGB').color_ramp
    if len(r.elements) == 2:
        r.elements[0].position, r.elements[-1].position = cols[0][0], cols[-1][0]
        for p, c in cols[1:-1]: r.elements.new(p).color = lin(c)
    return m
def vcol(rough=.4, bump=.2, bs=30, **k): # สีมาจากจุดของโมเดล
    m = mat('#fefefe', rough, 0, bump, bs, **k); t = m.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED')
    if not b.inputs['Base Color'].links: a = t.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'col'; t.links.new(a.outputs['Color'], b.inputs['Base Color'])
    return m
def paint(o, C): q = o.data.attributes.new('col', 'FLOAT_COLOR', 'POINT'); q.data.foreach_set('color', [x for c in C for x in (*c, 1)]); return o

# ---------- รูปทรง ----------
def catmull(P, t):
    n = len(P) - 1; i = min(n - 1, int(t * n)); u = t * n - i; a, b, c, d = [Vector(P[max(0, min(n, i + k))]) for k in (-1, 0, 1, 2)]; return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3)
def sweep(P, rad_, col, m, up=(0, 0, 1), n=70, k=20, flat=1, **kw): # ลำตัวตามเส้นโค้ง  rad_(t, a), col(t, a)  a=0 ด้านบน
    v, f, C = [], [], []; up = Vector(up)
    for i in range(n + 1):
        t = i / n; p = catmull(P, t); T = (catmull(P, min(1, t + .01)) - catmull(P, max(0, t - .01))).normalized(); S = T.cross(up).normalized(); W = S.cross(T)
        for j in range(k): a = j / k * 2 * PI; r = rad_(t, a); v.append(p + W * math.cos(a) * r * flat + S * math.sin(a) * r); C.append(col(t, a))
    for i in range(n):
        for j in range(k): f.append((i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j))
    f += [tuple(range(k))[::-1], tuple(n * k + j for j in range(k))]; return paint(mesh(v, f, m, ang=70, **kw), C)
def blob(r, m, d=None, col=None, n=36, **kw): # ทรงกลมบิดผิว  d(x,y,z) = ระยะผิว, col(x,y,z) = สี
    v, f, C, k = [], [], [], n * 2; S = r if hasattr(r, '__len__') else (r,) * 3
    for i in range(n + 1):
        for j in range(k):
            a, b = i / n * PI, j / k * 2 * PI; p = Vector((math.sin(a) * math.cos(b), math.sin(a) * math.sin(b), math.cos(a))); q = d(*p) if d else 1; v.append(tuple(p[c] * S[c] * q for c in range(3))); C.append(col(*p) if col else (1, 1, 1))
    for i in range(n):
        for j in range(k): f.append((i * k + j, (i + 1) * k + j, (i + 1) * k + (j + 1) % k, i * k + (j + 1) % k))
    o = mesh(v, f, m, ang=180, **kw); return paint(o, C) if col else o
def grid(fn, nu, nv, m, col=None, thick=0, **kw): # ผิวแผ่น fn(u,v) u,v 0-1
    v = [fn(i / nu, j / nv) for i in range(nu + 1) for j in range(nv + 1)]; o = mesh(v, [(i * (nv + 1) + j, (i + 1) * (nv + 1) + j, (i + 1) * (nv + 1) + j + 1, i * (nv + 1) + j + 1) for i in range(nu) for j in range(nv)], m, ang=180, **kw)
    if thick: o.modifiers.new('t', 'SOLIDIFY').thickness = thick
    return paint(o, [col(i / nu, j / nv) for i in range(nu + 1) for j in range(nv + 1)]) if col else o
def many_(P, m, size, seg=7, col=None): # เม็ดเล็กจำนวนมากรวมเป็นโมเดลเดียว  P = [(จุด, หมุนองศา)]
    v, f = [], []; B = [(math.sin(i / seg * PI) * math.cos(j / 8 * 2 * PI), math.sin(i / seg * PI) * math.sin(j / 8 * 2 * PI), math.cos(i / seg * PI)) for i in range(seg + 1) for j in range(8)]
    for p, r in P:
        R = Euler([rad(a) for a in r]).to_matrix(); o = len(v); q = U(.8, 1.2); v += [Vector(p) + R @ Vector((b[0] * size[0] * q, b[1] * size[1] * q, b[2] * size[2] * q)) for b in B]; f += [(o + i * 8 + j, o + (i + 1) * 8 + j, o + (i + 1) * 8 + (j + 1) % 8, o + i * 8 + (j + 1) % 8) for i in range(seg) for j in range(8)]
    return mesh(v, f, m, ang=180)
spin = lambda: (U(0, 360), U(0, 360), U(0, 360))

# ---------- ภาชนะ ----------
white = lambda: mat('#ece6db', .14, 0, .015, 5, coat=.7, sss=.04)
def plate(r=1.5, at=(0, 0, 0), m=None, line='#2f5fb8'):
    o = [lathe([(r * .55, 0), (r * .57, .03), (r * .74, .06), (r * .97, .17), (r, .20), (r * .975, .215), (r * .74, .10), (r * .66, .08), (.0001, .075)], m or white(), at=at)]
    for q, w in ((.955, .012), (.90, .006)): o.append(torus(r * q, w, enamel(line), at=(at[0], at[1], at[2] + .219 - (.975 - q) * .49), scale=(1, 1, .5)))
def bowl(rim, r=1.35, h=.80, body=None):
    w = mat(body, .16, 0, .015, 5, coat=.8) if body else white()
    lathe([(r * .42, 0), (r * .44, .03), (r * .42, .10), (r * .60, .17), (r * .86, .42), (r * .985, h - .04), (r * .99, h), (r * .955, h), (r * .94, h - .06), (r * .82, .42), (r * .5, .2), (.0001, .17)], w, seg=128); torus(r * .985, .055, mat(rim, .16, 0, .02, 6, coat=1), at=(0, 0, h - .01), seg=128); torus(r * .80, .012, enamel(rim), at=(0, 0, .39))
def basket(r=1.4): # เข่งไม้ไผ่
    b, d = wood('#b57d3a', '#e6bd78', (1, 1, 5)), wood('#8a5626', '#b98544', (1, 1, 5)); lathe([(r * .97, 0), (r, .02), (r, .46), (r * .96, .48), (r * .92, .46), (r * .91, .12), (.0001, .10)], b, seg=128, bev=.01)
    for z in (.07, .40): torus(r * 1.005, .045, d, at=(0, 0, z), scale=(1, 1, 1.5), seg=128)
    for a in (215, 325, 90): [box(.035, .05, .42, mat('#5f3816', .7), at=(math.cos(rad(a + q)) * r * 1.035, math.sin(rad(a + q)) * r * 1.035, .235), rot=(0, 0, a + q), bev=.01) for q in (-2.2, 0, 2.2)]
    for i in range(-6, 7): y = i * r * .143; x = math.sqrt(max(.01, (r * .9) ** 2 - y * y)); box(.115, x * 2, .05, wood('#c48d47', '#edca8c', (4, .5, 1)), at=(y, 0, .14), bev=.015)
def board(w=2.7, d=1.75): b = wood('#b07a3e', '#dfb277', (.35, 3, 3)); box(w, d, .14, b, at=(0, 0, .16), bev=.04); [box(.16, d * .86, .16, b, at=(q * w * .33, 0, .05), bev=.03) for q in (-1, 1)]
def cup(at, liquid, flakes=None, r=.27):
    lathe([(r * .62, 0), (r * .66, .02), (r * .94, r * .82), (r, r * .86), (r * .95, r * .88), (r * .87, r * .8), (r * .6, .06), (.0001, .05)], white(), at=at); cyl(r * .885, .02, liquid, at=(at[0], at[1], at[2] + r * .72), bev=0)
    if flakes: many_([((at[0] + math.cos(a) * q, at[1] + math.sin(a) * q, at[2] + r * .72 + .014), spin()) for a, q in [(U(0, 6.28), r * .8 * math.sqrt(random.random())) for _ in range(16)]], mat(flakes, .3, coat=.6), (.018, .012, .006))

# ---------- ผักและเครื่องเคียง ----------
def basil(at, rot, s=1, c=('#1f5a14', '#58a532')):
    def fn(u, v): w = math.sin(min(1, u * 1.02) ** .75 * PI) ** .85 * .30; q = v * 2 - 1; return ((u - .5) * 1.0, q * w, .13 * math.sin(u * PI) + .16 * q * q * w * 2 - .10 * u * u - .035 * math.exp(-q * q * 90) + .018 * math.sin(u * 40 - abs(q) * 5) * min(1, abs(q) * 3))
    a, b, h = rgb(c[0]), rgb(c[1]), rgb('#a9d46a'); return grp([grid(fn, 36, 18, vcol(.28, .25, 22, coat=.55, sss=.08), lambda u, v: mixv(mixv(a, b, .5 + .5 * math.sin(u * 40 - abs(v * 2 - 1) * 5)), h, .75 * math.exp(-((v * 2 - 1) * 11) ** 2)), .012)], at=at, rot=rot, scale=s * .5)
def leafbed(w=1.7, d=1.25, at=(0, 0, .13), rot=0): # ใบตอง
    def fn(u, v): x, y = (u - .5) * w, (v - .5) * d; return (x, y, .012 * math.sin(x * 34 + y * 2) + .035 * N(x * 1.3, y * 1.3) + .05 * (abs(u - .5) * 2) ** 4 - .03 * math.exp(-(y * 22) ** 2))
    a, b = rgb('#1c5c1a'), rgb('#4c9a2f'); grp([grid(fn, 90, 40, vcol(.32, .15, 30, coat=.45), lambda u, v: mixv(mixv(a, b, .5 + .4 * math.sin(u * w * 34) + .5 * N(u * 4, v * 4)), rgb('#b9d777'), math.exp(-((v - .5) * d * 26) ** 2)), .015)], at=at, rot=(0, 0, rot))
def lime(at, rot=(0, 0, 0), r=.30): # มะนาวผ่าซีก หน้าตัดหันขึ้น
    L = [lathe([(.0001, -r * .92), (r * .5, -r * .8), (r * .86, -r * .45), (r, 0), (r * .97, .012)], mat('#3f8f1e', .32, 0, .5, 40, coat=.5)), cyl(r * .97, .02, mat('#e6efc0', .5), at=(0, 0, .004), bev=0)]; m = ramp([(.35, '#8dbb2c'), (.7, '#cfe57a')], 14, .12, .3, 30, coat=1, sss=.3)
    for i in range(9): a = i * 40; L.append(cut([[(math.cos(rad(a + q)) * p, math.sin(rad(a + q)) * p) for q, p in ((20, r * .10), (5, r * .84), (12, r * .88), (20, r * .89), (28, r * .88), (35, r * .84))]], .04, m, .015, at=(0, 0, .015), rot=(-90, 0, 0)))
    return grp(L, at=at, rot=rot)
def chili(at, rot, s=1): return grp([torus(.09, .03, mat('#c5170b', .12, coat=1), scale=(1, .8, .8), seg=24), cyl(.07, .012, mat('#e86a3a', .3, coat=.6), bev=0), many_([((math.cos(a) * .04, math.sin(a) * .035, .012), spin()) for a in range(5)], mat('#f7e2a8', .4), (.016, .013, .006))], at=at, rot=rot, scale=s)
def drops(n, r, z, c='#f08a1c', big=.05): # หยดน้ำมันบนผิวซุป
    for _ in range(n): a, q = U(0, 6.28), r * math.sqrt(random.random()); s = U(.35, 1) * big; ball(s, mat(c, .04, coat=1, alpha=.75), at=(math.cos(a) * q, math.sin(a) * q, z), scale=(1, 1, .22))
def herbs(n, r, z, at=(0, 0)): # หอมซอยกับผักชี
    for _ in range(n): a, q = U(0, 6.28), r * math.sqrt(random.random()); torus(U(.035, .055), .013, mat(['#5da836', '#8cc653'][_ % 2], .3, coat=.5), at=(at[0] + math.cos(a) * q, at[1] + math.sin(a) * q, z + U(0, .02)), rot=(U(-25, 25), U(-25, 25), 0), seg=16, scale=(1, 1, 1.5))
def rice(P, m=None): return many_([(p, spin()) for p in P], m or mat('#f6f0e2', .42, 0, .05, 40, coat=.25, sss=.35), (.020, .020, .052))

# ---------- กุ้ง ----------
def prawn(at=(0, 0, 0), rot=(0, 0, 0), s=1, head=True, curl=1, char=0): # กุ้งสุกเป็นปล้อง มีหัว หนวด ขา หาง
    a0, a1 = -35, 205 * curl; P = [(math.cos(rad(a0 + (a1 - a0) * i / 9)) * .52, math.sin(rad(a0 + (a1 - a0) * i / 9)) * .52, 0) for i in range(10)]; w, o, d = rgb('#ffcfac'), rgb('#ee5a1c'), rgb('#c2330d')
    def rr(t, a): g = (t * 6.6) % 1; return (.20 * (1 - .62 * t ** 1.5) * (.93 + .10 * math.sin(g * PI) ** .5)) * (.75 + .25 * sm(0, .06, t)) * (1 - .55 * sm(.955, 1, t))
    def cc(t, a): g = (t * 6.6) % 1; k = sm(.30, .75, g) * (1 - sm(.9, 1, g) * .8); top = .5 - .5 * math.cos(a + PI / 2 * 0 + PI) ; e = .5 + .5 * math.sin(a); c = mixv(w, o, k * (.62 + .55 * e) + .10 * N(t * 20, a * 2)); c = mixv(c, d, .55 * sm(.86, 1, g) * e); return mixv(c, rgb('#2c0c04'), char * sm(.0, .45, N(t * 9, math.cos(a) * 1.5, math.sin(a) * 1.5) + .25 * math.cos(a))) if char else c
    m = vcol(.16, .12, 26, coat=.9, sss=.22); L = [sweep(P, rr, cc, m, n=130, k=28)]; T = catmull(P, 1); D = (catmull(P, 1) - catmull(P, .96)).normalized(); an = math.degrees(math.atan2(D.y, D.x)); tl = ramp([(.3, '#d8400f'), (.7, '#ff8a4a')], 5, .2, .2, 20, coat=.8)
    for q in (-34, -11, 12, 35): L.append(grp([grid(lambda u, v: (u * .36, (v - .5) * .15 * math.sin(max(.08, u) ** .7 * 2.7), .02 * math.cos((v - .5) * 3) + abs(q) * .0006), 12, 6, tl, thick=.012)], at=T, rot=(q * .3, 0, an + q)))
    for i in range(5): p = catmull(P, .26 + i * .125); c = Vector((p.x, p.y, 0)).normalized() * -1; L.append(tube([p + c * .12, p + c * .22 + Vector((0, 0, -.02)), p + c * .30 + Vector((.02, .02, -.04))], .014, tl, taper=[1.2, 1, .4]))
    if head:
        h = catmull(P, 0); hd = lambda x, y, z: 1 - .35 * sm(.0, 1, -y) ; L.append(grp([blob((.20, .36, .19), vcol(.16, .15, 20, coat=1, sss=.1), lambda x, y, z: (1 - .45 * sm(-.1, 1, -y)) * (1 + .03 * N(x * 6, y * 6, z * 6)), lambda x, y, z: mixv(rgb('#d8401a'), rgb('#ff9a62'), .5 + .8 * N(x * 3, y * 3, z * 3) - .3 * z), at=(0, -.24, 0)), cut([[(0, 0), (-.03, -.36), (.03, -.36)]], .03, tl, .008, at=(0, -.42, .08), rot=(-90, 0, 180))] + [ball(.042, mat('#0c0a0a', .05, coat=1), at=(q * .135, -.42, .09)) for q in (-1, 1)] + [tube([(q * .06, -.52, .05), (q * .20, -.70, .16), (q * .42, -.66, .12), (q * .52, -.40, .06)], .010, tl, taper=[1.4, 1, .7, .3]) for q in (-1, 1)], at=h, rot=(0, 0, a0 - 0 + 2)))
    return grp(L, at=at, rot=rot, scale=s)

@dish(52)
def tomyum():
    random.seed(4); bowl('#c92a1c'); z = .66; lathe([(1.255, z), (.0001, z + .004)], ramp([(.32, '#a82a08'), (.48, '#dd5a14'), (.66, '#f59237')], 1.7, .16, .25, 5, coat=.7), seg=96)
    prawn((-.40, .22, z + .10), (12, -8, 100), .98); prawn((.50, -.26, z + .10), (-8, 12, -62), .98)
    mu = vcol(.32, .15, 24, coat=.5, sss=.3) # เห็ดฟางผ่าซีก
    for x, y, r, s in ((.36, .56, 20, 1), (-.34, -.62, -70, 1.05), (-.92, -.18, 60, .85), (.98, .22, 130, .8)): grp([blob((.24, .19, .20), mu, lambda x, y, z: 1 + .12 * z, lambda x, y, z: mixv(rgb('#fff3dc'), rgb('#a77a4c'), sm(.1, .9, z) * .85 + .1 * N(x * 5, y * 5, z * 5))), ball(.10, mat('#f7e6c8', .4, coat=.4, sss=.3), at=(0, -.12, -.10), scale=(1, 1, 1.5))], at=(x, y, z + .06), rot=(48, 0, r), scale=s)
    for x, y, r in ((-.05, .02, 25), (.02, -.86, 170), (-.80, .62, 80)): grp([blob((.26, .15, .17), mat('#d4230e', .1, 0, .1, 14, c2='#ef5a2c', mix=4, coat=1, sss=.2), lambda x, y, z: 1 - .3 * sm(0, 1, y))], at=(x, y, z + .05), rot=(20, 10, r))
    for x, y, r, s in ((.10, .44, 25, 1.15), (.18, -.40, 200, 1.1), (-.62, -.36, 300, 1.0), (.80, .52, 120, .9)): basil((x, y, z + .20), (U(-14, 14), U(-10, 10), r), s)
    for x, y in ((-.18, -.30), (.62, .30), (-.66, .76), (.30, .92), (.66, -.80), (-.98, .22)): chili((x, y, z + .06), (U(-20, 20), U(-20, 20), U(0, 180)), 1.0)
    for x, y, r in ((-.18, .80, 15), (.92, -.36, 100)): grp([cyl(.055, .42, mat('#dfe3a4', .4, 0, .2, 12, (1, 1, 9), '#9fbf55', 3, coat=.3), rot=(0, 90, 0))], at=(x, y, z + .05), rot=(0, 6, r))
    drops(34, 1.16, z + .006); herbs(12, 1.0, z + .04)

@dish(52)
def clearsoup():
    random.seed(6); bowl('#2b69b8'); z = .66; lathe([(1.255, z), (.0001, z + .003)], ramp([(.3, '#d9a43c'), (.5, '#efc96c'), (.7, '#f9e3a0')], 1.5, .12, .25, 5, coat=.8, sss=.1), seg=96); mt = vcol(.45, .9, 26, coat=.35, sss=.08)
    for x, y, r in ((-.52, .28, .30), (.12, .50, .31), (.62, .12, .29), (-.16, -.12, .32), (.34, -.50, .30), (-.62, -.44, .28)): blob(r, mt, lambda x, y, z, k=x * 9: 1 + .09 * N(x * 2.6 + k, y * 2.6, z * 2.6) + .045 * N(x * 9 + k, y * 9, z * 9), lambda x, y, z, k=x * 7: mixv(rgb('#8a5230'), rgb('#d3a27a'), .55 + .4 * N(x * 3 + k, y * 3, z * 3) + .22 * N(x * 9 + k, y * 9, z * 9)), at=(x, y, z + r * .35))
    def cab(at, rot, s): # ใบผักกาดนุ่ม
        def fn(u, v): q = v * 2 - 1; w = .12 + .30 * sm(.1, .75, u) * (1 - .35 * sm(.8, 1, u)); return ((u - .5) * 1.1, q * w, .10 * math.sin(u * 3) + .07 * math.sin(q * 9 + u * 9) * abs(q) * u + .04 * N(u * 5, q * 4, s))
        grp([grid(fn, 44, 30, vcol(.26, .3, 18, coat=.6, sss=.2), lambda u, v: mixv(mixv(rgb('#f1f3cf'), rgb('#4c9b2e'), sm(.12, .75, u + abs(v - .5) * .5) + .3 * N(u * 9, v * 9)), rgb('#e8f0bd'), math.exp(-((v - .5) * 16) ** 2) * .9), .02)], at=at, rot=rot, scale=s)
    cab((-.90, .02, z + .08), (0, -14, 110), .66); cab((.88, -.28, z + .08), (0, -12, -60), .70); cab((.60, .66, z + .10), (0, -12, 40), .70); cab((-.10, -.80, z + .08), (0, -14, 190), .68); cab((-.40, .78, z + .1), (0, -10, 140), .66); cab((.10, .16, z + .24), (0, -8, 60), .5)
    ca = mat('#ee7410', .22, 0, .1, 12, c2='#ffa03a', mix=5, coat=.7, sss=.15)
    for x, y in ((.22, .06), (-.40, -.62), (.86, .32), (-.14, .28)): cut([[(math.cos(rad(a)) * (.15 + .035 * math.cos(rad(a * 5))), math.sin(rad(a)) * (.15 + .035 * math.cos(rad(a * 5)))) for a in range(0, 360, 8)]], .06, ca, .015, at=(x, y, z + .16), rot=(-78, U(-20, 20), 0))
    drops(26, 1.16, z + .005, '#f5d57a', .055); herbs(20, 1.05, z + .03); many_([((math.cos(a) * q, math.sin(a) * q, z + .015), spin()) for a, q in [(U(0, 6.28), 1.1 * math.sqrt(random.random())) for _ in range(50)]], mat('#b8701c', .5, coat=.3), (.028, .02, .012))

def skewer(x, y0, y1, z, m=None): tube([(x, y0, z), (x, y1, z)], .032, wood('#c29a5e', '#ecd3a0', (4, .4, 4)), smooth=False)
@dish(50)
def mooping():
    random.seed(9); plate(1.6); leafbed(2.0, 1.75, (-.18, .06, .12)); g = vcol(.2, 1, 17, coat=.85, sss=.06); C = [rgb(c) for c in ('#1d0a05', '#6a2409', '#b25318', '#e39a45')]
    for k, x in enumerate((-.78, -.22, .34)):
        skewer(x, -1.75, .9, .33)
        for j in range(4):
            s = random.random() * 50
            def col(a, b, c, s=s): n = .5 + .75 * N(a * 1.7 + s, b * 1.7, c * 1.7) + .35 * N(a * 7 + s, b * 7, c * 7); stripe = math.exp(-(((b * 1.1 + a * .5) * 3.1 + s) % 1.7 - .85) ** 2 * 28) * (c > .1); q = max(0, min(2.99, n * 3)); i = int(q); return mixv(mixv(C[i], C[i + 1], q - i), C[0], .85 * stripe)
            blob((.265, .235, .155), g, lambda a, b, c, s=s: (abs(a) ** 3 + abs(b) ** 3 + abs(c) ** 3) ** -.333 * .92 * (1 + .13 * N(a * 2 + s, b * 2, c * 2) + .05 * N(a * 7 + s, b * 7, c * 7)), col, at=(x + U(-.02, .02), -.72 + j * .46, .35), rot=(U(-6, 6), U(-6, 6), U(-7, 7)))
    many_([((x + U(-.2, .2), U(-.9, .85), .53 + U(-.03, .01)), spin()) for x in (-.78, -.22, .34) for _ in range(11)], mat('#f4e3b4', .4, coat=.3), (.018, .028, .010)); P = []
    while len(P) < 420: a, b, c = U(-1, 1), U(-1, 1), U(0, 1); d = a * a + b * b + c * c; .55 < d < 1.05 and P.append((1.02 + a * .36, -.50 + b * .34, .15 + c * .32))
    ball(.325, mat('#f6efdf', .5, sss=.4), at=(1.02, -.50, .14), scale=(1.1, 1.0, .95)); rice(P); cup((1.0, .46, .12), mat('#6d1f0b', .1, 0, .1, 10, coat=1), '#d8401a', .32)

@dish(50)
def grillsquid():
    random.seed(12); plate(1.6); leafbed(2.0, 1.75, (-.18, .06, .12)); g = vcol(.2, .45, 24, coat=.85, sss=.18); W, O, D = rgb('#f9c79a'), rgb('#cf5a22'), rgb('#2c0c04')
    for x in (-.80, -.22, .36):
        skewer(x, -1.75, .95, .34)
        for j in range(4): # ตัวหมึกบั้งลาย ขอบเกรียม
            s = U(0, 50)
            def dd(a, b, c): cut_ = max(math.exp(-((((a + b) * 2.6) % 1 - .5) * 7) ** 2), math.exp(-((((a - b) * 2.6) % 1 - .5) * 7) ** 2)) if c > .15 else 0; return (abs(a) ** 4 + abs(b) ** 4 + abs(c) ** 3) ** -.28 * .92 * (1 - .10 * cut_ + .05 * N(a * 3 + s, b * 3, c * 3))
            def cc(a, b, c): cut_ = max(math.exp(-((((a + b) * 2.6) % 1 - .5) * 5) ** 2), math.exp(-((((a - b) * 2.6) % 1 - .5) * 5) ** 2)) if c > .15 else 0; k = .48 + .9 * N(a * 2 + s, b * 2, c * 2) + .45 * sm(.55, 1, max(abs(a), abs(b))); return mixv(mixv(W, O, k), D, .62 * cut_ * (.45 + N(a * 3 + s, b * 3)) + .8 * sm(.35, .7, N(a * 3.1 + s, b * 3.1, 7)))
            blob((.265, .22, .135), g, dd, cc, n=48, at=(x, -.74 + j * .45, .35), rot=(U(-5, 5), U(-5, 5), U(-6, 6)))
        for q in range(5): a = -40 + q * 20; tube([(x + q * .06 - .12, .92, .36), (x + (q - 2) * .13, 1.16, .44), (x + (q - 2) * .22, 1.30, .36 + .08 * (q % 2)), (x + (q - 2) * .20, 1.38, .50)], .055, ramp([(.35, '#8f2f16'), (.6, '#ec9066')], 5, .22, .3, 22, coat=.7, sss=.15), taper=[1.2, 1, .7, .25])
    lime((1.04, -.42, .32), (38, -18, 20), .34); cup((1.02, .50, .12), mat('#5d8f1d', .15, 0, .4, 16, c2='#93bd37', mix=8, coat=.8), '#c5170b', .32); herbs(10, .8, .54, (-.2, .1)); basil((1.10, -.98, .28), (0, -10, 60), .9)

@dish(48)
def tempura():
    random.seed(3); plate(1.6); grp([grid(lambda u, v: ((u - .5) * 2.0, (v - .5) * 1.7, .02 * N(u * 4, v * 4) + .10 * (abs(u - .5) * 2) ** 6), 30, 30, paper('#f7efdf'), thick=.01)], at=(.1, .05, .15), rot=(0, 0, 10)); g = ramp([(.26, '#c26a0e'), (.42, '#ec9f2a'), (.58, '#ffcf66'), (.75, '#fff0b8')], 5, .42, 1, 22, coat=.35, sss=.2); tl = ramp([(.3, '#d23c0c'), (.7, '#ff8548')], 5, .18, .2, 20, coat=.8)
    for k, (x, y, z, r, tilt) in enumerate(((.10, .62, .36, 12, 4), (.02, .18, .38, 2, 3), (.08, -.28, .36, -9, 3), (.16, .34, .74, 22, -4), (.10, -.06, .74, -4, -5))):
        s = k * 13; P = [(-.80, 0, 0), (-.3, .05, .05), (.3, .03, .06), (.86, -.05, 0)]; L = [sweep(P, lambda t, a: (.13 + .11 * math.sin(min(1, t * 1.15) * PI) ** .5 * (1 - .15 * t)) * (1 + .24 * N(t * 7 + s, math.cos(a) * 1.4, math.sin(a) * 1.4) + .13 * N(t * 21 + s, math.cos(a) * 4, math.sin(a) * 4)), lambda t, a: (1, 1, 1), g, n=90, k=36)]
        for q in range(46): t, a = U(.06, .97), U(-2.4, 2.4); p = catmull(P, t); R = .20; L.append(ball(U(.025, .062), g, at=(p.x, p.y + math.sin(a) * R, p.z + math.cos(a) * R), scale=(U(.7, 1.6), U(.7, 1.3), U(.6, 1))))
        for q in (-30, -10, 10, 30): L.append(grp([grid(lambda u, v: (-u * .46, (v - .5) * .19 * math.sin(max(.08, u) ** .6 * 2.8), .025 * math.cos((v - .5) * 3)), 12, 6, tl, thick=.016)], at=(-.74, 0, .01), rot=(q, 0, q)))
        grp(L, at=(x, y, z), rot=(0, tilt, r))
    cup((.42, -1.02, .12), mat('#3a1406', .06, 0, .05, 10, coat=1), None, .36); lime((-.72, -.92, .36), (32, 14, -20), .32); basil((1.05, .72, .42), (0, -34, 40), 1.4, ('#4d8f22', '#a4d154')); basil((1.18, .40, .34), (10, -24, 5), 1.3, ('#4d8f22', '#a4d154')); grp([blob((.17, .17, .13), mat('#f4ecd8', .5, 0, .8, 30, coat=.3, sss=.3), lambda x, y, z: 1 + .15 * N(x * 6, y * 6, z * 6))], at=(-.22, -1.14, .22))

@dish(50)
def grillfish():
    random.seed(8); plate(1.65); leafbed(2.5, 1.5, (0, .02, .13)); C = [rgb(c) for c in ('#2a1206', '#8a4c1a', '#c98d42', '#ecd09a')]
    prof = lambda t: .50 * math.sin(PI * min(1, .012 + t * .99) ** .70) ** .86 * (1 - .10 * t) * (.42 + .58 * sm(-.05, .24, t)) + .035; cuts = (.36, .50, .64)
    def rr(t, a): c = max(0, math.cos(a)); q = sum(math.exp(-((t - k - .05 * math.sin(a) * 1.4) * 60) ** 2) for k in cuts) * sm(.05, .5, c); return prof(t) * (1 - .13 * q + .012 * N(t * 30, a * 6) + .05 * sm(.255, .235, t + .05 * math.sin(a) ** 2) * sm(.02, .16, t))
    def col(t, a): c = math.cos(a); n = .54 + .50 * N(t * 5, a * 1.3) + .22 * N(t * 17, a * 5) - .16 * sm(.75, 1, abs(math.sin(a))); sc = .10 * math.sin(t * 150) * math.sin(a * 24 + (int(t * 48) % 2) * PI); q = max(0, min(2.99, (n + sc) * 3)); i = int(q); k = mixv(C[i], C[i + 1], q - i); k = mixv(k, rgb('#fff1d8'), .9 * sum(math.exp(-((t - z - .05 * math.sin(a) * 1.4) * 70) ** 2) for z in cuts) * sm(.05, .5, c)); return mixv(k, C[0], .75 * sum(math.exp(-((abs(t - z - .05 * math.sin(a) * 1.4) - .020) * 110) ** 2) for z in cuts) * sm(.05, .5, c) + .85 * math.exp(-((t - .215 - .05 * math.cos(a)) * 62) ** 2))
    F = [sweep([(-1.32, 0, .02), (-.6, .02, .02), (.2, .02, .02), (1.18, 0, 0)], rr, col, vcol(.3, .35, 34, coat=.6, sss=.08), n=180, k=64, flat=.62)]; fin = ramp([(.3, '#5a2c0e'), (.65, '#d59a4c')], 5, .4, .3, 20, coat=.4)
    F.append(grid(lambda u, v: (1.08 + u * (.62 - .26 * (1 - abs(v * 2 - 1)) * 1.0), (v * 2 - 1) * (.10 + .50 * u ** 1.1), .02 * math.sin(v * 50)), 16, 50, fin, thick=.02)); F.append(grid(lambda u, v: (-.45 + u * .95, .40 + .02 * u + v * .22 * math.sin(u * PI) ** .5, .02 * math.sin(u * 60)), 60, 8, fin, thick=.015)); F.append(grid(lambda u, v: (-.55 + u * .34 + v * .16, -.02 - v * .25, .30 - v * .05 + .015 * math.sin(u * 28)), 24, 10, fin, thick=.015)); F.append(grid(lambda u, v: (.15 + u * .42 + v * .12, -.40 - v * .17 * math.sin(u * PI) ** .4, .02 * math.sin(u * 40)), 30, 8, fin, thick=.015))
    top = lambda x, y: .02 + .62 * math.sqrt(max(0, (rr((x + 1.32) / 2.5, 0)) ** 2 - y * y)) # ผิวบนของตัวปลา
    F += [ball(.105, mat('#f3ead6', .15, coat=1), at=(-1.02, -.03, top(-1.02, -.03)), scale=(1, 1, .45)), ball(.066, mat('#15100c', .06, coat=1), at=(-1.02, -.035, top(-1.02, -.03) + .032), scale=(1, 1, .5)), tube([(x, y, top(x, y) + .004) for x, y in ((-1.285, -.02), (-1.23, -.07), (-1.16, -.115), (-1.10, -.13))], .017, mat('#2a1206', .5), taper=[.6, 1, 1, .4])]
    for q in range(3): F.append(tube([(-1.22, .0 + q * .03, .06), (-1.52, .02 + q * .05, .10), (-1.75, -.02 + q * .10, .12)], .035, mat('#dfe0a0', .5, 0, .2, 14, c2='#8fae4a', mix=4), taper=[1, 1, .8]))
    F.append(many_([((U(-1.15, 1.05), U(-.38, .38), 0), spin()) for _ in range(1)], fin, (.001,) * 3)); grp(F, at=(.02, .12, .46), rot=(-10, 0, -4)); S_ = []
    for _ in range(330): t, a = U(.10, .93), U(-1.15, 1.15); r = prof(t); S_.append(((-1.32 + t * 2.5) + .02, .12 + math.sin(a) * r * .98, .47 + math.cos(a) * r * .62 + .03 - math.sin(a) * r * .17))
    many_([(p, spin()) for p in S_ if N(p[0] * 2.4, p[1] * 2.4, 3) > -.12], mat('#ffffff', .25, coat=.5, sss=.3), (.022, .020, .017), 4)
    lime((-.98, -.80, .36), (34, 12, -10), .32); cup((1.0, -.86, .13), mat('#b51d0a', .1, 0, .2, 12, coat=1), '#f3d58a', .33); chili((.42, -.92, .24), (10, 0, 20), 1); chili((.20, -1.02, .24), (0, 10, 80), .9); basil((-.42, -.98, .24), (0, -8, 10), 1.1)

@dish(48)
def eggtart():
    random.seed(5); plate(1.6); sh = ramp([(.28, '#8f4a12'), (.45, '#cf8a34'), (.62, '#efbd6c'), (.8, '#f9dca0')], 4, .55, .5, 26, coat=.2, sss=.1)
    for k, (x, y) in enumerate(((-.68, .42), (.70, .46), (.02, -.52))):
        s = k * 17; ly = lambda a, r, z, s=s: r * (1 + .018 * math.sin(z * 95 + 3 * N(math.cos(a) * 1.5 + s, math.sin(a) * 1.5)) + .035 * N(math.cos(a) * 2.4 + s, math.sin(a) * 2.4, z * 2) + .012 * math.sin(a * 22))
        lathe([(.42, 0), (.45, .02)] + [(.45 + .22 * i / 24, .02 + .44 * i / 24) for i in range(1, 25)] + [(.685, .50), (.67, .535), (.63, .535), (.59, .49), (.57, .43)], sh, at=(x, y, .10), seg=160, wob=ly)
        cu = ramp([(.33, '#4a1a05'), (.385, '#a8530d'), (.45, '#f0a41c'), (.60, '#ffc93c'), (.8, '#ffdc68')], 3.1, .10, .10, 7, coat=1, sss=.35)
        def fn(u, v, s=s): a = u * 2 * PI; r = v * .60; return (x + math.cos(a) * r, y + math.sin(a) * r, .10 + .455 + .055 * (1 - v ** 2) + .012 * N(math.cos(a) * r * 5 + s, math.sin(a) * r * 5) - .03 * sm(.92, 1, v))
        grid(fn, 96, 30, cu)
    many_([((U(-1.1, 1.1), U(-1.0, .9), .15), spin()) for _ in range(40)], sh, (.03, .022, .010)); basil((1.10, -.52, .24), (0, -12, 40), .9); basil((1.02, -.74, .22), (0, -12, -10), .75)

@dish(50)
def hakao():
    random.seed(7); basket(); grp([cyl(1.12, .012, paper('#f4ead4'), at=(0, 0, .175), bev=0)]); sk = vcol(.18, .06, 20, coat=.8, sss=.55); w, p, o = rgb('#efe2d2'), rgb('#f3a27c'), rgb('#e8602c')
    for k, (x, y, r) in enumerate(((-.54, .44, 14), (.58, .42, -12), (.02, -.46, 4))):
        def d(a, b, c): th = math.atan2(c, b); top = sm(-.30, .25, b) * sm(-.35, .15, c); return 1 + .17 * top * (abs(math.sin(a * 12.5)) ** .6 - .5) * (1 - .3 * abs(a)) - .16 * sm(.2, 1, -b) * (1 - top) + .16 * top * sm(-.5, .5, b)
        def col(a, b, c): q = math.exp(-((a * 1.25) ** 2 + ((c - .30) * 1.5) ** 2) * 1.3) * sm(.30, -.30, b) * (.9 + .55 * N(a * 3 + k * 5, b * 3, c * 3)); return mixv(mixv(mixv(w, p, q * 1.25), o, .45 * sm(.3, 1.1, q)), rgb('#cbb096'), .6 * sm(-.30, .25, b) * sm(-.35, .15, c) * (1 - abs(math.sin(a * 12.5)) ** .6))
        o_ = [blob((.66, .42, .40), sk, d, col, n=80)]; grp(o_, at=(x, y, .50), rot=(6, 0, r))
    herbs(9, .9, .20); basil((-.92, -.62, .26), (0, -16, 130), 1.0); basil((.96, -.58, .26), (0, -16, 40), .9)

@dish(50)
def baopork():
    random.seed(2); basket(); grp([cyl(1.12, .012, paper('#f4ead4'), at=(0, 0, .175), bev=0)]); m = mat('#efe3cf', .62, 0, .12, 26, sss=.25, coat=.1)
    for k, (x, y) in enumerate(((-.58, .42), (.60, .42), (.02, -.50))):
        def fn(u, v, k=k): # จีบหมุนเข้าหาปาก
            a = u * 2 * PI; t = v; r = .56 * math.cos(t * 1.38) ** .62 if t < .97 else .56 * math.cos(1.34) ** .62 * (1 - (t - .97) * 12); z = .60 * math.sin(t * 1.50) ** .95 - .10 * sm(.965, 1, t); q = sm(.30, .85, t); f = 1 + .26 * q * (abs(math.sin(a * 6 + t * 2.4)) ** .6 - .7); r *= f * (1 + .02 * N(math.cos(a) + k, math.sin(a), t * 2)); return (x + math.cos(a) * r, y + math.sin(a) * r, .19 + z * (1 + .02 * q * math.sin(a * 16)))
        grid(fn, 200, 70, m); blob((.17, .17, .10), ramp([(.35, '#3c1205'), (.55, '#8c3a12'), (.72, '#cf7a34')], 9, .25, 1, 24, coat=.9), lambda a, b, c: 1 + .25 * N(a * 5 + k, b * 5, c * 5), at=(x, y, .755)); many_([((x + U(-.1, .1), y + U(-.1, .1), .85), spin()) for _ in range(5)], mat('#58a532', .3, coat=.5), (.035, .02, .012))

@dish(44)
def sushi():
    random.seed(11); board(2.8, 1.85); W, O, D = rgb('#fff0e2'), rgb('#f2702e'), rgb('#cf3f12'); nori = ramp([(.35, '#07130b'), (.65, '#1d3a22')], 9, .42, .7, 40, coat=.35)
    for k, (x, y) in enumerate(((-.72, .40), (.66, .40), (-.04, -.36))):
        P = []
        while len(P) < 520: a, b, c = U(-1, 1), U(-1, 1), U(-1, 1); d = abs(a) ** 3 + abs(b) ** 3 + abs(c) ** 3; .62 < d < 1 and P.append((a * .50, b * .25, .24 + c * .22))
        L = [box(.88, .42, .38, mat('#f3ecdc', .5, sss=.3), at=(0, 0, .22), bev=.13), rice(P)]
        def fn(u, v): q = v * 2 - 1; w = .285 * (1 - .42 * sm(.62, 1, u)) * (.80 + .2 * sm(0, .10, u)); xx = -.60 + u * 1.12; g = (u * 6.5) % 1; return (xx, q * w, .50 + .055 * math.sin(u * PI) - .20 * abs(q) ** 2.6 + .018 * math.sin(g * PI) - .035 * math.exp(-(q * 9) ** 2) - .12 * sm(.0, .14, -u + .10))
        def col(u, v): q = abs(v * 2 - 1); g = (u * 6.5) % 1; e = sm(.15, .85, g) * (1 - sm(.93, 1, g)); k_ = e * (.35 + .8 * q) + .25 * sm(.55, 1, q); return mixv(mixv(W, O, k_ + .12 * N(u * 14, v * 5)), D, .35 * sm(.8, 1, q) * e)
        L.append(grid(fn, 110, 40, vcol(.15, .12, 30, coat=.95, sss=.25), col, .05)); tl = ramp([(.3, '#d23c0c'), (.7, '#ff8548')], 5, .18, .2, 20, coat=.8)
        for q in (-24, 0, 24): L.append(grp([grid(lambda u, v: (u * .32, (v - .5) * .17 * math.sin(max(.08, u) ** .6 * 2.8), .02 * math.cos((v - .5) * 3)), 12, 6, tl, thick=.016)], at=(.50, 0, .48), rot=(q * .5, 6, q)))
        L.append(grid(lambda u, v: (-.13 + v * .20, (lambda c: .325 * math.copysign(abs(c) ** .62, c))(math.cos(-.75 + u * (PI + 1.5))), .29 + (lambda c: .31 * math.copysign(abs(c) ** .72, c))(math.sin(-.75 + u * (PI + 1.5)))), 90, 6, nori, thick=.012)); grp(L, at=(x, y, .24), rot=(0, 0, 0 + (k - 1) * 2))
    pk = vcol(.2, .2, 20, coat=.7, sss=.4)
    for i in range(7): grp([grid(lambda u, v, i=i: ((u - .5) * .42, (v - .5) * .30, .05 * math.sin(u * 7 + i) + .04 * math.sin(v * 6)), 20, 14, pk, lambda u, v: mixv(rgb('#f9a9b0'), rgb('#ffe0dc'), u + .3 * N(u * 8, v * 3)), .012)], at=(-1.10 + (i % 3) * .10, -.52 + (i // 3) * .10, .29 + i * .035), rot=(U(-30, 30), U(-30, 30), i * 50))
    blob((.16, .16, .12), mat('#8db742', .55, 0, .7, 26, c2='#a9cf5c', mix=6, coat=.2), lambda a, b, c: 1 + .16 * N(a * 3, b * 3, c * 3) + .05 * math.sin(c * 16), at=(-.72, -.70, .33)); basil((1.05, -.52, .33), (0, -10, 30), 1.3); basil((.92, -.70, .30), (0, -8, -20), 1.0)

def pizzabase():
    cyl(1.28, .10, wood('#a8713c', '#d9a868', (2, .35, 2)), at=(0, 0, -.05), bev=.03); fb = lambda p, f, s=0: N(p[0] * f + s, p[1] * f, p[2] * f if len(p) > 2 else 0); cs = lambda a: (math.cos(a), math.sin(a))
    lathe([(1.02, 0), (1.12, .03), (1.17, .12), (1.13, .23), (1.03, .27), (.93, .22), (.88, .13), (.0001, .11)], ramp([(.30, '#6b2c0c'), (.40, '#b9651f'), (.52, '#dd9a45'), (.70, '#efc27c')], 3.2, .62, .9, 24, sss=.15), seg=220, wob=lambda a, r, z: r * (1 + .022 * fb(cs(a), 2.2) + .018 * fb((*cs(a), z), 6)), sub=1)
    lathe([(.93, .13), (.90, .165), (.80, .17), (.0001, .17)], mat('#a51f0c', .4, 0, .6, 20, c2='#c93a14', mix=6, coat=.3), wob=wavy(.05, 3, 5), seg=200); n = 150; v = []; f = []
    for i in range(n + 1):
        for j in range(n + 1): x, y = (i / n * 2 - 1) * .92, (j / n * 2 - 1) * .92; d = math.hypot(x, y); a = math.atan2(y, x); e = .84 * (1 + .07 * fb(cs(a), 2.6, 9) + .05 * fb(cs(a), 7, 2)); h = min(1, max(0, (e - d) / .07)); v.append((x, y, .10 + .105 * math.sqrt(h) + (.03 * fb((x, y), 4, 3) + .016 * fb((x, y), 11, 1)) * h))
    for i in range(n):
        for j in range(n): q = i * (n + 1) + j; Q = (q, q + n + 1, q + n + 2, q + 1); max(v[c][2] for c in Q) > .125 and f.append(Q)
    mesh(v, f, ramp([(.27, '#b4561a'), (.36, '#ee9e30'), (.50, '#ffcf62'), (.72, '#fff0bf')], 2.6, .28, .35, 9, coat=.4, sss=.35), ang=80); random.seed(3)

@dish(50)
def pizza():
    pizzabase()
    # มาร์เกริต้า: มะเขือเทศฝาน มอซซาเรลลาละลาย ใบโหระพา
    for k, (x, y) in enumerate(((-.50, .36), (.06, .55), (.54, .28), (-.08, .02), (-.58, -.20), (.44, -.24), (-.14, -.54), (.26, -.64))):
        L = [lathe([(.205, 0), (.215, .025), (.205, .05), (.0001, .05)], mat('#c81c0c', .1, 0, .1, 20, coat=1, sss=.15), seg=64), cyl(.19, .008, ramp([(.35, '#d8301a'), (.7, '#f4785a')], 9, .15, .3, 20, coat=.9, sss=.25), at=(0, 0, .052), bev=0)]
        for q in range(5): a = q * 72 + k * 20; L += [ball(.062, mat('#e8902e', .1, coat=1, sss=.3), at=(math.cos(rad(a)) * .115, math.sin(rad(a)) * .115, .052), rot=(0, 0, a), scale=(1.05, .62, .22))] + [ball(.012, mat('#f8e3a0', .3), at=(math.cos(rad(a + w)) * .118, math.sin(rad(a + w)) * .118, .066), scale=(1.5, 1, .5), rot=(0, 0, a)) for w in (-9, 0, 9)]
        grp(L, at=(x, y, .205), rot=(U(-7, 7), U(-7, 7), 0))
    for x, y, s in ((.28, .06, .16), (-.36, .10, .13), (.12, -.34, .15), (-.34, -.44, .11), (.34, .56, .12), (-.22, .66, .12)): blob((s * 1.3, s, s * .30), mat('#fff6e4', .22, 0, .1, 12, coat=.6, sss=.4), lambda a, b, c, s=s: 1 + .25 * N(a * 2 + s * 90, b * 2, 0), at=(x, y, .215), rot=(0, 0, U(0, 180)))
    for x, y, r, s in ((-.27, .30, 20, .9), (.30, .20, 130, .85), (-.36, -.32, 70, .95), (.14, -.20, 200, .8), (.66, .0, 95, .75), (-.66, .12, 300, .7)): basil((x, y, .30), (U(-12, 12), U(-10, 10), r), s)

# ---------- ชุดสอง: เส้น เครื่องดื่มปั่น ----------
def soup(cols, z=.66, scale=1.6, bump=.25, coat=.75): lathe([(1.255, z), (.0001, z + .004)], ramp(cols, scale, .14, bump, 5, coat=coat, sss=.08), seg=96)
def strands(R, h, z, m, n=60, r=.034, at=(0, 0), turn=(200, 420), flat=None): # เส้นพันกันเป็นกอง
    blob((R * .82, R * .82, h * .80), m, at=(*at, z - .02))
    for i in range(n):
        s, a0, sw, base = U(0, 99), U(0, 360), U(*turn) * random.choice((-1, 1)), R * math.sqrt(U(.02, .86)); ox, oy = U(-.12, .12) * R, U(-.12, .12) * R; k = 22; P = []
        for j in range(k + 1):
            t = j / k; a = rad(a0 + sw * t); q = max(.06 * R, min(R, base * (1 + .55 * N(t * 2.2 + s, s)))); H = h * (1 - (q / R) ** 2.2) * (.72 + .28 * i / n); P.append((at[0] + ox + math.cos(a) * q, at[1] + oy + math.sin(a) * q, z + r + H + .07 * N(t * 5, s * 3)))
        if flat: sweep(P, lambda t, a: r * flat * (1 if abs(math.sin(a)) > .5 else .8), lambda t, a: (1, 1, 1), m, n=60, k=10, flat=1 / flat / 1.6)
        else: tube(P, r, m)
def scatter(n, f, m, size, **k): return many_([(f(), spin()) for _ in range(n)], m, size, **k)
def dome(R, h, z, at=(0, 0), p=2.2): # จุดสุ่มบนกองทรงโดม
    def f(): a, q = U(0, 6.28), R * math.sqrt(random.random()); return (at[0] + math.cos(a) * q, at[1] + math.sin(a) * q, z + h * (1 - (q / R) ** p))
    return f
def meat(at, rot, size=(.34, .24, .10), fat=True, c=('#6b2c12', '#c9824c', '#f3d9bc')): # หมูหั่นชิ้น มีชั้นมัน ขอบเกรียม
    s = U(0, 99); A, B, F = [rgb(q) for q in c]
    def col(x, y, z): k = mixv(A, B, .5 + .8 * N(x * 2 + s, y * 2, z) + .3 * N(x * 9 + s, y * 9, z * 9)); k = mixv(k, F, .85 * sm(.0, .25, N(x * .6 + s, y * 3.6 + s, 2))) if fat else k; return mixv(k, A * .6, .75 * sm(.72, 1, max(abs(x), abs(y))))
    return blob(size, vcol(.24, .45, 22, coat=.7, sss=.1), lambda x, y, z: (abs(x) ** 4 + abs(y) ** 4 + abs(z) ** 4) ** -.25 * .95 * (1 + .09 * N(x * 2 + s, y * 2, z * 2)), col, at=at, rot=rot)
def egghalf(at, rot=(0, 0, 0), s=1): # ไข่ต้มยางมะตูมผ่าซีก
    w = rgb('#fbf3e6'); return grp([blob((.27, .21, .20), vcol(.2, .04, 20, coat=.6, sss=.3), lambda x, y, z: 1 if z < 0 else (min(1, .12 / max(z, .001)) if z > .12 else 1), lambda x, y, z: mixv(w, rgb('#e2b98a'), .7 * sm(.0, -.6, z))), blob((.145, .135, .06), ramp([(.35, '#f08a0c'), (.65, '#ffb52a')], 6, .1, .1, 9, coat=1, sss=.3), at=(0, 0, .015))], at=at, rot=rot, scale=s)
def curl(at, rot, m, w=.05, l=.6, r=.5): return grp([grid(lambda u, v: (math.sin(u * l / r) * r, (v - .5) * w, r - math.cos(u * l / r) * r), 16, 3, m, thick=.008)], at=at, rot=rot)
def ring(at, rot, R=.17, r=.055): # ปลาหมึกวง
    P = [(math.cos(i / 12 * 2 * PI) * R, math.sin(i / 12 * 2 * PI) * R * .9, 0) for i in range(13)]; return grp([sweep(P, lambda t, a: r * (1 + .12 * math.sin(t * 60) * .4), lambda t, a: mixv(rgb('#f6e3d6'), rgb('#c56a63'), sm(-.2, 1, -math.sin(a)) * (.65 + N(t * 9, a))), vcol(.18, .2, 24, coat=.9, sss=.3), n=60, k=14, flat=1.35)], at=at, rot=rot)
def sprout(at, rot): return grp([tube([(-.22, 0, 0), (0, .05, .03), (.2, 0, .02)], .026, mat('#f4eedd', .25, coat=.6, sss=.4), taper=[.6, 1, 1.1]), blob((.055, .035, .035), mat('#e3c65a', .3, coat=.5), at=(.24, -.01, .02))], at=at, rot=rot)
def berry(at, rot=(0, 0, 0), s=1): # สตรอว์เบอร์รี ปลายชี้ -z
    f = lambda x, y, z: 1 - .30 * sm(.1, 1, -z) + .02 * N(x * 4, y * 4, z * 4); L = [blob((.30, .30, .36), vcol(.14, .1, 14, coat=1, sss=.2), f, lambda x, y, z: mixv(rgb('#c40d14'), rgb('#ef3626'), .5 + .6 * N(x * 2, y * 2, z * 2) + .3 * sm(.5, 1, z)))]; P = []
    for i in range(70): z = 1 - 2 * (i + .5) / 70; a = i * 2.39996; q = math.sqrt(1 - z * z); w = f(q * math.cos(a), q * math.sin(a), z) * 1.005; z < .8 and P.append(((q * math.cos(a) * .30 * w, q * math.sin(a) * .30 * w, z * .36 * w), (math.degrees(math.acos(z)), 0, math.degrees(a) + 90)))
    many = many_(P, mat('#f2c44c', .3, coat=.6), (.011, .019, .008)); L.append(many)
    for i in range(8): L.append(grp([grid(lambda u, v: (u * .26, (v - .5) * .13 * math.sin(max(.1, 1 - u) ** .8 * 2.4), .05 * math.sin(u * 3.4) - .02 * u), 10, 6, mat('#3f8f22', .35, 0, .2, 20, c2='#7cc243', mix=6, coat=.4), thick=.012)], at=(0, 0, .335), rot=(U(-10, 10), U(-26, 4), i * 45 + U(-8, 8))))
    L.append(tube([(0, 0, .33), (.02, .01, .44)], .022, mat('#5da836', .4))); return grp(L, at=at, rot=rot, scale=s)
def cube(at, rot, s=.20, c=('#f39a12', '#ffcf3f')): return box(s, s, s, mat(c[0], .14, 0, .2, 12, c2=c[1], mix=6, coat=.9, sss=.3), at=at, rot=rot, bev=s * .16)
def cream(at, r=.62, h=.62, m=None): # วิปครีมบีบหัวดาว
    def fn(u, v): a = u * 2 * PI; tw = v * 5.2; layer = .88 + .13 * abs(math.sin(v * PI * 3.0)) ** .6; q = r * (1 - v) ** .62 * layer * (1 + .10 * abs(math.sin(a * 4.5 + tw)) ** .8); return (at[0] + math.cos(a) * q, at[1] + math.sin(a) * q, at[2] + h * v ** .92)
    grid(fn, 180, 70, m or mat('#fbf4e8', .45, 0, .03, 8, sss=.35, coat=.15))
def shake(cols, straw, seed): # cols = [(สูง 0-1, สี)]
    random.seed(seed); C = [(p, rgb(c)) for p, c in cols]; R = lambda z: .56 + .22 * z / 2.0
    def col(u, v):
        t = v + .045 * N(math.cos(u * 6.28) * 1.6, math.sin(u * 6.28) * 1.6, v * 3) + .02 * N(u * 40, v * 14)
        for (p, a), (q, b) in zip(C, C[1:]):
            if t <= q: return mixv(a, b, (t - p) / (q - p))
        return C[-1][1]
    grid(lambda u, v: (math.cos(u * 2 * PI) * (R(v * 1.72 + .12) - .035), math.sin(u * 2 * PI) * (R(v * 1.72 + .12) - .035), .12 + v * 1.72), 72, 60, vcol(.25, .12, 16, coat=.4, sss=.2), col); cyl(R(1.84) - .036, .01, mat(cols[-1][1], .3, coat=.4), at=(0, 0, 1.84), bev=0)
    g = mat('#dcebf2', .03, 0, 0, coat=1, alpha=.13); lathe([(.50, 0), (.55, .02), (.575, .12)] + [(R(z / 10), z / 10) for z in range(2, 20)] + [(.782, 2.0)], g, seg=96, bev=0); torus(.782, .022, mat('#eef6fa', .04, coat=1, alpha=.55), at=(0, 0, 2.0), seg=96); torus(.54, .03, mat('#eef6fa', .04, coat=1, alpha=.5), at=(0, 0, .03), seg=96); cyl(.55, .09, mat('#cfe2ea', .04, coat=1, alpha=.35), at=(0, 0, .05), bev=.02)
    P = []
    for _ in range(60): a, z = U(0, 6.28), U(.2, 1.85); q = R(z) + .002; P.append(((math.cos(a) * q, math.sin(a) * q, z), (90, 0, math.degrees(a) + 90)))
    many_(P, mat('#ffffff', .03, coat=1, alpha=.22), (.017, .024, .010)); w, k = rgb('#fbf6ec'), rgb(straw)
    sweep([(.12, .22, 1.2), (.30, .26, 2.3), (.50, .30, 3.35)], lambda t, a: .068, lambda t, a: k if (t * 9 + a / 2 / PI) % 1 < .5 else w, vcol(.35, .02, 9, coat=.4), n=150, k=26); cream((0, 0, 1.86), .70, .66)

@dish(20)
def mangoshake():
    shake([(0, '#ef9406'), (.45, '#ffb81c'), (.8, '#ffd24a'), (1, '#ffe48a')], '#2c9a4a', 1); cube((-.30, -.42, 2.12), (18, 24, 20), .30); cube((.10, -.50, 2.10), (-12, 30, 50), .27); cube((-.10, -.24, 2.42), (20, -16, 10), .24); basil((-.42, -.02, 2.50), (0, -40, 150), .95, ('#3f8f22', '#8ccf4a')); basil((-.30, .10, 2.58), (0, -50, 80), .8, ('#3f8f22', '#8ccf4a'))
@dish(20)
def berryshake():
    shake([(0, '#d8234a'), (.35, '#ee5f7c'), (.75, '#f893a4'), (1, '#fdc3c8')], '#2b69c8', 2); berry((-.24, -.24, 2.52), (152, 16, 0), 1.05); grp([berry((0, 0, 0), (0, 0, 0), .55)], at=(.34, -.42, 2.12), rot=(110, 0, 40)); basil((.10, .02, 2.56), (0, -30, 40), .8, ('#3f8f22', '#8ccf4a'))
@dish(20)
def twinshake():
    shake([(0, '#f39a0a'), (.40, '#ffbe2a'), (.50, '#fb8a5a'), (.58, '#ee4a72'), (1, '#f78fa6')], '#7a3cc0', 3); berry((-.28, -.22, 2.50), (152, 16, 0), .95); cube((.22, -.46, 2.12), (14, 26, 30), .30); cube((.02, -.56, 2.06), (-14, 20, 70), .24); basil((.08, .0, 2.54), (0, -30, 40), .8, ('#3f8f22', '#8ccf4a'))
@dish(20)
def cocoshake():
    shake([(0, '#e6d8c0'), (.5, '#f5ecdc'), (1, '#fffaf0')], '#1fa39a', 4); sh = mat('#4a2510', .75, 0, 1, 40, c2='#7a4a26', mix=9)
    for x, y, z, r in ((-.30, -.34, 2.30, (62, 0, 20)), (.16, -.50, 2.12, (72, 10, -30))): # มะพร้าวผ่า
        grp([lathe([(.0001, -.27), (.16, -.23), (.25, -.12), (.285, 0), (.27, .005), (.25, -.05), (.0001, -.19)], sh, wob=wavy(.03, 5, 1)), lathe([(.275, .004), (.215, .006), (.17, -.08), (.09, -.13), (.0001, -.15)], mat('#fdf8ee', .3, 0, .05, 12, coat=.4, sss=.4))], at=(x, y, z), rot=r, scale=1.05 if x < 0 else .8)
    m = mat('#fffaf0', .5, sss=.4); [curl((U(-.4, .4), U(-.45, .1), 2.26 + U(0, .16)), spin(), m, .045, .18, .10) for _ in range(12)]; basil((.06, .02, 2.56), (0, -34, 40), .8, ('#3f8f22', '#8ccf4a'))

@dish(50)
def ramen():
    random.seed(21); bowl('#f1e8d8', body='#c22a1c'); z = .64; soup([(.3, '#a85a14'), (.5, '#d08a34'), (.7, '#e8b566')], z); m = mat('#efcf84', .26, 0, .06, 12, c2='#f8e2a8', mix=3, coat=.6, sss=.25)
    strands(.86, .14, z - .04, m, 46, .030, (.02, -.06), (120, 300))
    for i in range(9): tube([(-.62 + i * .035, -.62 + i * .03, z + .14), (-.2 + i * .02, -.36 + i * .05, z + .27 + .02 * (i % 3)), (.36, -.22 + i * .05, z + .24), (.74 - i * .02, -.08 + i * .055, z + .10)], .030, m)
    for x, y, r in ((-.62, .32, 20), (-.36, .52, 0), (-.06, .66, -14)): meat((x, y, z + .22), (28, 6, r), (.36, .30, .065))
    egghalf((.60, .40, z + .20), (22, -8, 20), 1.15); egghalf((.88, .02, z + .16), (20, -18, -30), 1.1); no = ramp([(.35, '#07130b'), (.65, '#1d3a22')], 9, .42, .7, 40, coat=.35)
    for q in (0, 1): grp([grid(lambda u, v: ((u - .5) * .52, .04 * math.sin(u * 5), v * .74), 14, 18, no, thick=.014)], at=(.20 + q * .20, .92 - q * .05, z - .06), rot=(-14, 0, -12 - q * 8))
    for i in range(4): box(.42, .10, .045, mat('#b9793a', .3, 0, .4, 20, (6, 1, 1), '#dba868', 3, coat=.5), at=(-.88 + i * .06, -.20 - i * .10, z + .09 + i * .012), rot=(0, 6, 66 + i * 9), bev=.015)
    herbs(34, .30, z + .24, (-.05, .10)); herbs(12, 1.0, z + .03); drops(26, 1.16, z + .006, '#e07a14', .06)
@dish(50)
def khaosoi():
    random.seed(22); bowl('#7a4420', body='#efe2c8'); z = .64; soup([(.3, '#c25a0a'), (.5, '#ea8a1e'), (.7, '#f8b550')], z, 1.8); m = mat('#f0c05a', .26, 0, .06, 12, c2='#fbdc8c', mix=3, coat=.6, sss=.2)
    strands(.80, .16, z - .04, m, 40, .032, (0, .0), (120, 300)); cr = ramp([(.35, '#c9781a'), (.6, '#f6c04e')], 6, .4, .3, 24, coat=.4)
    for i in range(46): # เส้นกรอบ
        a, q = U(0, 6.28), .34 * math.sqrt(random.random()); c = (.05 + math.cos(a) * q, .22 + math.sin(a) * q, z + .26 + U(0, .26) * (1 - q)); d = U(0, 6.28); l = U(.22, .36); tube([(c[0] - math.cos(d) * l, c[1] - math.sin(d) * l, c[2] - U(0, .1)), (c[0] + U(-.05, .05), c[1] + U(-.05, .05), c[2] + .06), (c[0] + math.cos(d) * l, c[1] + math.sin(d) * l, c[2] - U(0, .12))], .024, cr)
    for x, y, r in ((-.72, .16, 60), (-.62, -.26, 20), (-.30, -.54, -20)): meat((x, y, z + .13), (16, 8, r), (.27, .20, .10))
    lime((.80, -.30, z + .16), (30, -22, 30), .27)
    for x, y in ((.24, -.66), (.42, -.58), (.36, -.78), (.12, -.80)): torus(.10, .020, mat('#b0386a', .2, 0, .1, 12, c2='#f0b3c6', mix=9, coat=.8, sss=.3), at=(x, y, z + .10 + U(0, .05)), rot=(U(-20, 20), U(-20, 20), 0))
    basil((-.02, .16, z + .60), (0, -12, 30), 1.0, ('#3f8f22', '#8ccf4a')); basil((.18, .30, z + .58), (0, -14, 100), .85, ('#3f8f22', '#8ccf4a')); drops(40, 1.16, z + .006, '#e0480a', .04); herbs(14, 1.0, z + .05)

@dish(46)
def padthai():
    random.seed(23); plate(1.6); m = mat('#c9651a', .24, 0, .1, 12, c2='#eea24a', mix=2.5, coat=.7, sss=.12); strands(1.05, .52, .14, m, 78, .038, (-.06, .10)); f = dome(.85, .52, .26, (-.06, .10))
    prawn((-.36, .20, .78), (14, -10, 60), .62); prawn((.36, .10, .76), (10, 14, -120), .62); prawn((-.02, -.46, .62), (30, 0, 175), .58)
    for _ in range(7): x, y, z = f(); blob((.14, .11, .05), ramp([(.35, '#f2a81e'), (.65, '#ffdc6a')], 6, .35, .3, 18, coat=.4, sss=.2), lambda a, b, c, k=_: 1 + .3 * N(a * 2 + k, b * 2, c), at=(x, y, z + .02), rot=(U(-20, 20), U(-20, 20), U(0, 180)))
    for _ in range(12): x, y, z = f(); sprout((x, y, z + .06), (U(-15, 15), U(-15, 15), U(0, 360)))
    for _ in range(9): x, y, z = f(); a = U(0, 180); tube([(x - math.cos(rad(a)) * .18, y - math.sin(rad(a)) * .18, z + .05), (x, y, z + .10), (x + math.cos(rad(a)) * .18, y + math.sin(rad(a)) * .18, z + .05)], .024, mat('#3f8a22', .3, 0, .1, 9, c2='#8ccf4a', mix=4, coat=.5))
    scatter(60, lambda: (lambda p: (p[0], p[1], p[2] + .05))(f()), mat('#d9a35a', .55, 0, .4, 30, c2='#f0cf94', mix=9), (.034, .026, .022)); scatter(36, lambda: (lambda p: (p[0], p[1], p[2] + .06))(f()), mat('#b8200c', .4, coat=.3), (.022, .014, .006))
    lime((1.10, -.52, .34), (34, -14, 20), .32); pe = mat('#d9a35a', .55, 0, .4, 30, c2='#f0cf94', mix=9); scatter(60, lambda: (-1.0 + U(-.2, .2), -.74 + U(-.14, .14), .14 + U(0, .08)), pe, (.045, .034, .03))
@dish(46)
def spaghetti():
    random.seed(24); plate(1.6); m = mat('#eebf5e', .28, 0, .05, 10, c2='#fbdf98', mix=2.5, coat=.5, sss=.25); strands(1.10, .46, .13, m, 84, .036, (0, .04)); q = ramp([(.3, '#5e1408'), (.5, '#a82a10'), (.68, '#d4502a')], 5, .3, 1, 20, coat=.7, sss=.08)
    blob((.70, .62, .26), q, lambda x, y, z: 1 + .22 * N(x * 2, y * 2, z * 2 + 5) + .12 * N(x * 6, y * 6, z * 6), n=70, at=(0, .06, .60)); f = dome(.60, .24, .62, (0, .06)); mt = ramp([(.35, '#3d1408'), (.65, '#8a3e1e')], 6, .4, 1, 26, coat=.5)
    for _ in range(46): x, y, z = f(); blob((U(.05, .10),) * 3, mt, lambda a, b, c, k=_: 1 + .35 * N(a * 3 + k, b * 3, c * 3), n=12, at=(x, y, z + .02))
    for x, y, r in ((-.42, -.32, 10), (.46, -.26, 70), (.08, .52, 130), (-.50, .34, 60)): grp([blob((.15, .15, .13), mat('#cf1f0e', .1, 0, .1, 14, c2='#f0522a', mix=4, coat=1, sss=.2))], at=(x, y, .70), rot=(0, 0, r))
    scatter(150, lambda: (lambda p: (p[0], p[1], p[2] + .07))(f()), mat('#fff6df', .5, sss=.3), (.030, .010, .008)); basil((-.05, .10, .99), (4, -14, 30), 1.25); basil((.16, .16, .97), (0, -14, 130), 1.05); basil((.02, -.06, .95), (0, -12, 265), .95); scatter(26, lambda: (U(-1.2, 1.2), U(-1.1, 1.1), .16), mat('#4c9b2e', .4), (.02, .013, .005))
@dish(46)
def drunken():
    random.seed(25); plate(1.6); m = mat('#8a4212', .22, 0, .12, 9, c2='#d18a3c', mix=2.2, coat=.8, sss=.1); strands(1.02, .44, .15, m, 40, .046, (0, .04), (90, 220), flat=2.3); f = dome(.80, .46, .27, (0, .04))
    for x, y, r in ((-.42, .32, 10), (.12, .44, 60), (.50, .10, 20), (-.10, -.04, 0), (-.52, -.18, 40), (.24, -.42, 80), (.62, .46, 0)): ring((x, y, .40 + .40 * (1 - (x * x + y * y)) + .12), (U(-30, 30), U(-30, 30), r))
    for x, y, r, s in ((-.20, .30, 30, 1.2), (.34, .28, 150, 1.1), (-.40, -.36, 260, 1.05), (.16, -.20, 330, 1.1), (.62, -.30, 60, .95), (-.72, .10, 190, .9)): basil((x, y, .62 + .3 * (1 - x * x - y * y)), (U(-16, 16), U(-16, 6), r), s)
    for _ in range(11): x, y, z = f(); chili((x, y, z + .13), (U(-30, 30), U(-30, 30), 0), .95)
    for k in range(3): # พริกไทยอ่อนเป็นพวง
        x, y = ((-.70, -.42), (.52, -.52), (.02, .72))[k]; a = rad(k * 50 + 20); tube([(x - math.cos(a) * .22, y - math.sin(a) * .22, .50), (x, y, .56), (x + math.cos(a) * .22, y + math.sin(a) * .22, .50)], .02, mat('#5d8f2d', .4)); many_([((x + math.cos(a) * (j / 7 - 1) * .2 + U(-.05, .05), y + math.sin(a) * (j / 7 - 1) * .2 + U(-.05, .05), .57 + U(0, .05)), spin()) for j in range(14)], mat('#6fa52c', .25, coat=.6), (.036, .036, .036))

@dish(48)
def macaroni():
    random.seed(26); e = mat('#c8401c', .16, 0, .02, 6, coat=1); lathe([(.95, 0), (1.02, .04), (1.20, .30), (1.30, .74), (1.34, .80), (1.30, .84), (1.22, .82), (1.16, .60), (.0001, .5)], e, seg=128)
    for q in (-1, 1): grp([sweep([(0, -.34, 0), (.24, -.26, .02), (.30, 0, .03), (.24, .26, .02), (0, .34, 0)], lambda t, a: .085, lambda t, a: (1, 1, 1), e, n=50, k=18, flat=.7)], at=(q * 1.28, 0, .70), rot=(0, 0, 0 if q > 0 else 180))
    ch = ramp([(.27, '#7a2f0a'), (.36, '#d07a18'), (.48, '#f8b82e'), (.70, '#ffe083')], 2.4, .26, .4, 9, coat=.5, sss=.3); grid(lambda u, v: (math.cos(u * 6.2832) * v * 1.20, math.sin(u * 6.2832) * v * 1.20, .72 + .09 * (1 - v ** 6) + .07 * N(math.cos(u * 6.2832) * v * 3.5, math.sin(u * 6.2832) * v * 3.5) + .03 * N(math.cos(u * 6.2832) * v * 10, math.sin(u * 6.2832) * v * 10)), 130, 60, ch)
    pm = ramp([(.30, '#c8741a'), (.45, '#f4b63c'), (.65, '#ffe39a')], 3, .28, .15, 14, coat=.5, sss=.25)
    for _ in range(84): # ข้องอ
        a, q = U(0, 6.28), 1.10 * math.sqrt(random.random()); L = [(math.cos(rad(w)) * .13, math.sin(rad(w)) * .13, 0) for w in range(0, 181, 30)]; g = [sweep(L, lambda t, a: .062, lambda t, a: (1, 1, 1), pm, n=22, k=14)]
        for w in (0, 180): g.append(cyl(.036, .006, mat('#7a3c0c', .6), at=(math.cos(rad(w)) * .13, -.004, 0), rot=(90, 0, 0), bev=0))
        grp(g, at=(math.cos(a) * q, math.sin(a) * q, .81 + U(-.02, .05)), rot=(U(-35, 35), U(-35, 35), U(0, 360)))
    for _ in range(9): a, q = U(0, 6.28), .9 * math.sqrt(random.random()); blob((U(.10, .2), U(.08, .15), .05), ramp([(.35, '#a8480c'), (.6, '#f0a62a')], 5, .25, .3, 14, coat=.7, sss=.2), lambda x, y, z, k=_: 1 + .3 * N(x * 2 + k, y * 2, 0), at=(math.cos(a) * q, math.sin(a) * q, .87))
    scatter(70, lambda: (lambda a, q: (math.cos(a) * q, math.sin(a) * q, .93))(U(0, 6.28), math.sqrt(random.random())), mat('#4c9b2e', .4, coat=.3), (.026, .016, .006)); basil((.06, .06, .98), (0, -10, 30), 1.1); basil((-.12, -.02, .97), (0, -10, 160), .95)

@dish(44)
def takoyaki():
    random.seed(27); plate(1.6); bt = ramp([(.30, '#8a3e0c'), (.45, '#d08a30'), (.62, '#f0c070'), (.78, '#fbe0a6')], 3.4, .45, .5, 20, coat=.25, sss=.15); sc = mat('#2c0c04', .06, 0, .06, 7, c2='#5a1e0a', mix=3, coat=1); my = mat('#fdf2d2', .22, coat=.6, sss=.3); fl = mat('#d9956a', .45, 0, .2, 12, c2='#f7d3ae', mix=5, coat=.2, sss=.4, alpha=.85); r = .50
    for k, (x, y, z) in enumerate(((-.64, .58, .56), (.62, .60, .56), (0, .04, .56), (-.68, -.56, .56), (.68, -.54, .56))):
        blob(r, bt, lambda a, b, c, k=k: 1 + .03 * N(a * 2 + k * 7, b * 2, c * 2), at=(x, y, z)); s = k * 11
        def fn(u, v, s=s): a = u * 6.2832; T = 1.10 + .30 * max(-.5, 1.9 * N(math.cos(a) * 1.7 + s, math.sin(a) * 1.7)); t = v * T; q = r * (1.035 + .035 * math.sin(v * PI) + .05 * sm(.8, .95, v) * (1 - sm(.97, 1, v)) - .06 * sm(.96, 1, v)); return (x + math.sin(t) * math.cos(a) * q, y + math.sin(t) * math.sin(a) * q, z + math.cos(t) * q)
        grid(fn, 110, 36, sc); P = []
        for j in range(9): a = -.62 + j * .155; b = .52 * (1 if j % 2 else -1) * math.sqrt(max(.1, 1 - (a / .8) ** 2)); q = r * 1.10; P.append((x + math.sin(a) * q * 1.05, y + math.sin(b) * q * math.cos(a), z + math.cos(a) * math.cos(b) * q))
        tube(P, .024, my); many_([((x + math.sin(t) * math.cos(a) * r * 1.09, y + math.sin(t) * math.sin(a) * r * 1.09, z + math.cos(t) * r * 1.09), spin()) for a, t in [(U(0, 6.28), U(0, .95)) for _ in range(22)]], mat('#4c9b2e', .5), (.022, .014, .006))
        for _ in range(5): a, t = U(0, 6.28), U(0, .6); curl((x + math.sin(t) * math.cos(a) * r * 1.1, y + math.sin(t) * math.sin(a) * r * 1.1, z + math.cos(t) * r * 1.12), (U(-50, 50), U(-70, 10), U(0, 360)), fl, .10, .22, .13)
    tube([(1.10, -1.06, .72), (.74, -.60, 1.0)], .018, wood('#c29a5e', '#ecd3a0', (4, .4, 4)), smooth=False)

# ---------- ชุดสาม: ข้าว แกง ----------
def riceheap(R, h, z, n, m=None, at=(0, 0), p=2.4, c='#fffaf0'): # กองข้าวเห็นเป็นเม็ด
    m = m or mat('#fffbf2', .42, 0, .05, 40, coat=.25, sss=.35, glow=.10); lathe([(R * .98 * (1 - i / 24) + 1e-5, h * (1 - (.98 * (1 - i / 24)) ** p) - .035) for i in range(25)], mat(c, .5, 0, .6, 26, sss=.35), at=(*at, z)); f = dome(R, h, z, at, p); P = []
    for _ in range(n): x, y, q = f(); P.append((x, y, q + U(-.02, .03)))
    return many_([(q, (U(-35, 35) + 90, 0, U(0, 360))) for q in P], m, (.027, .027, .066))
def friedegg(at, s=1, rot=(0, 0, 0), yolk='#ffa914', crisp=1): # ไข่ดาวขอบกรอบ
    k = U(0, 50); E = lambda a: .56 * (1 + .20 * N(math.cos(a) * 1.4 + k, math.sin(a) * 1.4) + .07 * N(math.cos(a) * 5 + k, math.sin(a) * 5)); w, b = rgb('#fdf7ec'), rgb('#b5661a')
    return grp([grid(lambda u, v: (math.cos(u * 6.2832) * v * E(u * 6.2832), math.sin(u * 6.2832) * v * E(u * 6.2832), .055 * (1 - v ** 5) + .05 * math.exp(-(v * 2.4) ** 2) + .03 * N(u * 0 + math.cos(u * 6.2832) * v * 4 + k, math.sin(u * 6.2832) * v * 4) + .035 * sm(.85, 1, v) * (1 + math.sin(u * 90))), 120, 36, vcol(.2, .1, 16, coat=.7, sss=.3), lambda u, v: mixv(w, b, crisp * .95 * sm(.86, 1, v + .12 * N(u * 14, k)))), blob((.20, .20, .135), mat(yolk, .06, 0, .02, 6, c2='#ffc02e', mix=2, coat=1, sss=.35), at=(0, 0, .085))], at=at, rot=rot, scale=s)
def cuke(at, rot, r=.27): # แตงกวาฝาน
    return grp([cyl(r, .05, mat('#3a7d22', .3, 0, .3, 20, c2='#5fa636', mix=9, coat=.5), bev=.012), cyl(r * .91, .054, vmat := mat('#dcecb2', .16, 0, .1, 16, c2='#eef6d2', mix=5, coat=.8, sss=.4), bev=.005)] + [ball(.022, mat('#f6f3cf', .2, coat=.8, sss=.3), at=(math.cos(a) * q * r, math.sin(a) * q * r, .028), scale=(1.9, 1, .5), rot=(0, 0, math.degrees(a))) for a, q in [(i * 6.2832 / 9, .44) for i in range(9)]], at=at, rot=rot)
def wedge(at, rot, s=1): # มะเขือเทศผ่าเสี้ยว
    m, i = mat('#cf1c0e', .1, 0, .06, 12, c2='#ee4426', mix=3, coat=1, sss=.2), ramp([(.35, '#e8462c'), (.65, '#ff8a68')], 7, .14, .2, 18, coat=1, sss=.3); v = []; f = []; n, k = 14, 12
    L = [grid(lambda u, v: (math.sin(v * PI) * math.sin((u - .5) * 1.25) * .32, -math.sin(v * PI) * math.cos((u - .5) * 1.25) * .32, math.cos(v * PI) * .27), 14, 20, m)]
    for q in (-1, 1): L.append(grid(lambda u, v, q=q: (math.sin(v * PI) * math.sin(q * .625) * .32 * u, -math.sin(v * PI) * math.cos(.625) * .32 * u + .0, math.cos(v * PI) * .27), 8, 20, i))
    for q in (-1, 1): L += [ball(.018, mat('#f6dc8c', .2, coat=.8), at=(q * .11 * k_, -.15 * k_ - .02, z), scale=(1, 1, 1.5)) for k_, z in ((.95, .06), (.8, -.06), (1.05, -.01))]
    return grp(L, at=at, rot=rot, scale=s)
def salmon(at, rot, s=1): # ปลาแซลมอนสไลซ์
    a, b = rgb('#f4652a'), rgb('#ffd2b4'); return grp([grid(lambda u, v: ((u - .5) * .86, (v - .5) * .44 * (1 - .25 * abs(u - .45)), .07 * math.sin(u * PI) - .05 * (abs(v - .5) * 2) ** 3), 60, 24, vcol(.12, .06, 20, coat=1, sss=.35), lambda u, v: mixv(mixv(a, rgb('#ff8648'), .5 + N(u * 5, v * 3)), b, .9 * (max(0, math.sin((u * 1.0 + .38 * abs(v - .5) * 2 + .05 * N(u * 6, v * 6)) * 44)) ** 5)), .06)], at=at, rot=rot, scale=s)
def tint(c, k): return mixv(rgb(c), Vector((1, 1, 1)), k)
def eggplant(at, r=.17): # มะเขือเปราะ
    def col(x, y, z): a = math.atan2(y, x); return mixv(mixv(rgb('#3d8a28'), rgb('#dcefa8'), sm(.15, .5, abs(math.sin(a * 5 + 2 * N(x * 2, y * 2, z * 2))) * .6 + .35 * N(x * 4, y * 4, z * 4) + .05)), rgb('#eef6cc'), sm(.0, -.8, z))
    return grp([blob((r, r, r * .85), vcol(.14, .05, 14, coat=1, sss=.2), None, col), blob((r * .42, r * .42, r * .2), mat('#2f6f1f', .4, coat=.4), lambda x, y, z: 1 + .35 * math.cos(math.atan2(y, x) * 5), at=(0, 0, r * .82)), tube([(0, 0, r * .8), (.01, .01, r * 1.25)], .018, mat('#5d8f2d', .4))], at=at, rot=(U(-30, 30), U(-30, 30), U(0, 360)))
def cococream(R, z, n=2): # กะทิวนบนแกง
    for i in range(n): a0 = U(0, 6.28); r0 = R * (.94 - i * .22); tube([(math.cos(a0 + j * .42) * (r0 - j * .035), math.sin(a0 + j * .42) * (r0 - j * .035), z - .012) for j in range(8)], .048, mat('#fbeacb', .2, coat=.7, sss=.3), taper=[.2, .9, 1.4, 1.1, 1.5, 1, .7, .1])

@dish(46)
def friedrice():
    random.seed(31); plate(1.6); m = mat('#edb550', .34, 0, .06, 30, c2='#fbdc94', mix=5, coat=.5, sss=.25); riceheap(1.02, .56, .14, 1500, m, (-.02, .10), c='#d9a040'); f = dome(.92, .56, .16, (-.02, .10))
    for _ in range(14): x, y, z = f(); blob((.12, .09, .05), ramp([(.35, '#f2a81e'), (.65, '#ffdc6a')], 6, .35, .3, 18, coat=.4, sss=.2), lambda a, b, c, k=_: 1 + .3 * N(a * 2 + k, b * 2, c), n=18, at=(x, y, z + .03), rot=(U(-25, 25), U(-25, 25), U(0, 180)))
    for _ in range(26): x, y, z = f(); box(.075, .075, .075, mat(['#ee7410', '#4f9a2b', '#8ccf4a'][_ % 3], .25, coat=.7, sss=.2), at=(x, y, z + .04), rot=spin(), bev=.014)
    prawn((-.38, .24, .80), (16, -14, 70), .66); prawn((.38, .20, .78), (12, 16, -110), .66); prawn((-.02, -.36, .68), (34, 0, 170), .62); herbs(22, .6, .70, (-.02, .10))
    for i in range(4): cuke((-1.02 + i * .16, -.66 - i * .13, .24 + i * .02), (18, -12, i * 20))
    lime((1.06, -.62, .34), (34, -14, 20), .32); basil((-.02, .30, .98), (0, -16, 40), 1.0, ('#3f8f22', '#8ccf4a')); wedge((1.18, .16, .32), (72, 0, 50), .85)
@dish(46)
def omeletrice():
    random.seed(32); plate(1.6); riceheap(1.0, .36, .14, 900, None, (0, .10)); O = [rgb(c) for c in ('#8a4208', '#dc8c1c', '#fcc23c', '#ffe08a')]
    def fn(u, v): a = u * 6.2832; q = v * (1.02 + .10 * N(math.cos(a) * 1.6, math.sin(a) * 1.6, 4) + .05 * N(math.cos(a) * 6, math.sin(a) * 6)); x, y = math.cos(a) * q, math.sin(a) * q; return (x, y + .10, .52 + .16 * (1 - v ** 3) - .20 * v ** 4 + .11 * N(x * 2.6, y * 2.6, 2) + .06 * N(x * 7, y * 7, 1) + .025 * N(x * 18, y * 18) + .05 * sm(.88, 1, v) * math.sin(u * 130))
    def col(u, v): a = u * 6.2832; x, y = math.cos(a) * v, math.sin(a) * v; q = max(0, min(2.99, (.70 + .55 * N(x * 2.6, y * 2.6, 2) + .38 * N(x * 8, y * 8, 1) - .55 * sm(.84, 1, v)) * 3)); i = int(q); return mixv(O[i], O[i + 1], q - i)
    grid(fn, 170, 64, vcol(.30, .5, 22, coat=.55, sss=.15), col, .03); sa = mat('#b51408', .06, 0, .08, 9, c2='#e23a18', mix=3, coat=1)
    tube([(-.62, .34, .72), (-.36, -.02, .76), (-.14, .42, .79), (.10, -.06, .79), (.34, .40, .77), (.56, .04, .70)], .055, sa, taper=[.7, 1.2, 1, 1.25, 1, .7])
    for i in range(4): cuke((-1.02 + i * .16, -.66 - i * .13, .24 + i * .02), (18, -12, i * 20))
    wedge((1.12, -.50, .32), (72, 0, 30), .95); wedge((.88, -.80, .30), (72, 0, -30), .9); basil((.02, .36, .92), (0, -16, 40), 1.05, ('#3f8f22', '#8ccf4a')); herbs(18, .5, .73, (0, .10))
@dish(50)
def bibimbap():
    random.seed(33); bowl('#2b2f3a', body='#363b48'); z = .50; riceheap(1.16, .16, z, 700); tz = lambda x, y: z + .19 * (1 - (x * x + y * y) / 2)
    for i in range(16): a = rad(150 + U(-24, 24)); q = U(.5, .95); meat((math.cos(a) * q, math.sin(a) * q, z + .24 + U(0, .10)), (U(-25, 25), U(-25, 25), U(0, 180)), (.17, .10, .03), False, ('#3d1206', '#a35424', '#ffffff'))
    ca, sp, sh, cu = mat('#ee7410', .2, 0, .1, 12, c2='#ffa23c', mix=4, coat=.8, sss=.2), mat('#1f5a14', .24, 0, .3, 16, c2='#3f8a22', mix=6, coat=.7), mat('#4a2712', .25, 0, .3, 14, c2='#8a5526', mix=5, coat=.7), mat('#e4f0bc', .2, 0, .1, 12, c2='#9ccb52', mix=5, coat=.7, sss=.3)
    for c, a0, n, r in ((ca, 90, 46, .022), (cu, 210, 40, .024), (sh, 330, 26, .034)):
        for i in range(n): a = rad(a0 + U(-24, 24)); q = U(.50, .92); x, y = math.cos(a) * q, math.sin(a) * q; d = a + U(-.45, .45); l = U(.18, .28); H = tz(x, y) + .06 + U(0, .15); tube([(x - math.cos(d) * l, y - math.sin(d) * l, H - .03), (x, y, H + .03), (x + math.cos(d) * l, y + math.sin(d) * l, H - .05)], r, c)
    for i in range(26): a = rad(270 + U(-24, 24)); q = U(.52, .95); x, y = math.cos(a) * q, math.sin(a) * q; basil((x, y, tz(x, y) + .10 + U(0, .10)), (U(-30, 30), U(-30, 30), U(0, 360)), .62, ('#174a10', '#3f8a22'))
    for i in range(12): a = rad(30 + U(-20, 22)); q = U(.52, .92); x, y = math.cos(a) * q, math.sin(a) * q; sprout((x, y, tz(x, y) + .13 + U(0, .1)), (U(-20, 20), U(-20, 20), U(0, 360)))
    friedegg((0, .0, z + .30), 1.0, crisp=.7); blob((.17, .15, .09), mat('#a81408', .08, 0, .2, 12, c2='#d8301a', mix=5, coat=1), lambda a, b, c: 1 + .15 * N(a * 3, b * 3), at=(.36, -.38, z + .40)); scatter(60, lambda: (U(-.7, .7), U(-.7, .7), z + .42), mat('#f4e3b4', .4, coat=.3), (.018, .028, .010))
@dish(50)
def donburi():
    random.seed(34); bowl('#e0a52a', body='#22428c'); z = .56; riceheap(1.17, .20, z, 1100)
    for i in range(5): a = -.75 + i * .30; salmon((.10 + math.sin(a) * .16 + i * .10 - .34, .34 - i * .06 + .06, z + .25 + i * .022), (24, 0, 78 - i * 13), 1.0)
    for i in range(3): grp([grid(lambda u, v: ((u - .5) * .66, (v - .5) * .40, .05 * math.sin(u * PI) - .04 * (abs(v - .5) * 2) ** 3), 30, 16, vcol(.12, .06, 20, coat=1, sss=.3), lambda u, v: mixv(rgb('#8e1420'), rgb('#d84a4c'), .5 + .5 * math.sin((u + .3 * v) * 26) * .5 + N(u * 5, v * 5) * .5), .07)], at=(-.66 + i * .13, -.34 - i * .11, z + .22 + i * .03), rot=(22, -8, 30 - i * 8))
    blob((.27, .27, .15), mat('#d84a08', .1, coat=1, sss=.4), at=(.62, -.38, z + .17))
    many_([((.62 + math.cos(a) * q, -.38 + math.sin(a) * q, z + .19 + .15 * math.sqrt(max(0, 1 - (q / .31) ** 2)) + U(-.01, .02)), spin()) for a, q in [(U(0, 6.28), .30 * math.sqrt(random.random())) for _ in range(120)]], mat('#f4600c', .05, coat=1, sss=.5), (.048, .048, .048))
    no = ramp([(.35, '#07130b'), (.65, '#1d3a22')], 9, .42, .7, 40, coat=.35); [curl((.02 + U(-.20, .20), -.02 + U(-.14, .14), z + .42 + U(0, .09)), (U(-30, 30), U(-30, 30), U(0, 360)), no, .035, .42, .5) for _ in range(28)]
    blob((.15, .15, .12), mat('#8db742', .55, 0, .7, 26, c2='#a9cf5c', mix=6, coat=.2), lambda a, b, c: 1 + .16 * N(a * 3, b * 3, c * 3), at=(-.08, -.74, z + .22)); basil((.80, .12, z + .22), (0, -14, 60), 1.15, ('#3f8f22', '#8ccf4a')); basil((.92, .34, z + .20), (0, -14, 100), 1.0, ('#3f8f22', '#8ccf4a')); scatter(40, lambda: (U(-.9, .9), U(-.8, .8), z + .27), mat('#f4e3b4', .4), (.016, .025, .010)); herbs(8, .3, z + .24, (.26, -.72))
    for i in range(3): cuke((-.90 + i * .05, .20 + i * .15, z + .16 + i * .04), (30, 26, i * 20), .20)
@dish(46)
def mangorice():
    random.seed(35); plate(1.6); leafbed(1.35, 1.15, (-.62, .14, .12), 6); riceheap(.68, .50, .14, 1100, mat('#fbf5e8', .28, 0, .05, 40, coat=.5, sss=.4), (-.58, .16)); cc = mat('#f2e6cf', .16, 0, .05, 6, coat=.7, sss=.3)
    grid(lambda u, v: (lambda a, w: (-.58 + math.cos(a) * w, .16 + math.sin(a) * w, .15 + .50 * (1 - (min(w, .66) / .68) ** 2.4) + .055))(u * 6.2832, v * (.40 + .30 * max(-.4, 2.0 * N(math.cos(u * 6.2832) * 1.9, math.sin(u * 6.2832) * 1.9, 3)))), 110, 26, cc, thick=.03); scatter(46, lambda: (-.58 + U(-.26, .26), .16 + U(-.26, .26), .74), mat('#f0b52c', .4, 0, .1, 20, c2='#ffd96a', mix=9, coat=.3), (.030, .046, .016))
    a, b = rgb('#f08c08'), rgb('#ffcb35')
    for i in range(7): # มะม่วงหั่นเรียงซ้อน
        def fn(u, v): w = math.sin(u * PI) ** .55 * .30; q = v * 2 - 1; return ((u - .5) * 1.22, q * w, .20 * (1 - q * q) ** .5 * math.sin(u * PI) ** .5)
        g = grp([grid(fn, 40, 24, vcol(.12, .10, 16, coat=.9, sss=.35), lambda u, v: mixv(b, a, .15 + .65 * abs(v * 2 - 1) ** 2 + .5 * N(u * 3, v * 3)), .03)], at=(.62 + .02 * i, .84 - i * .235, .22 + i * .012), rot=(28, 0, -8 + i * 2.4))
    cup((-.52, -.90, .12), cc, '#f0b52c', .30); basil((-1.10, -.52, .26), (0, -12, 60), 1.1, ('#3f8f22', '#8ccf4a')); basil((-1.02, -.74, .24), (0, -12, 10), .9, ('#3f8f22', '#8ccf4a'))
@dish(50)
def redcurry():
    random.seed(36); bowl('#e0a52a', body='#22428c'); z = .66; soup([(.32, '#a81c08'), (.48, '#d8401a'), (.66, '#f0743c')], z); cococream(1.16, z)
    prawn((-.42, .20, z + .10), (12, -8, 100), .92); prawn((.48, -.24, z + .10), (-8, 12, -62), .92); prawn((.36, .66, z + .08), (6, 6, 20), .60)
    for x, y, r in ((-.02, .02, 25), (-.72, -.52, 170), (.96, .40, 80), (-.92, .56, 40)): wedge((x, y, z + .14), (68, U(-14, 14), r), .95)
    for x, y in ((-.22, -.68), (.10, -.92), (-.98, .02), (.02, .88)): eggplant((x, y, z + .08), .14)
    for x, y, r, s in ((-.08, .44, 25, 1.2), (.14, .30, 160, 1.05), (.06, -.44, 200, 1.1), (.84, .02, 60, .95)): basil((x, y, z + .22), (U(-14, 14), U(-12, 6), r), s)
    for x, y in ((-.30, -.24), (.70, .52), (-.60, .84), (.56, -.88), (.22, .10)): chili((x, y, z + .07), (U(-20, 20), U(-20, 20), 0), 1)
    drops(46, 1.16, z + .006, '#c42606', .045)
@dish(50)
def greencurry():
    random.seed(37); bowl('#7a4420', body='#efe2c8'); z = .66; soup([(.32, '#6b9a2c'), (.48, '#9cc24e'), (.66, '#cfe08c')], z); cococream(1.16, z, 3)
    for x, y, r in ((-.46, .30, 20), (.06, .46, 60), (.44, .06, 110), (-.10, -.12, 10), (-.56, -.26, 80), (.30, -.44, 30), (-.16, -.62, 140)): meat((x, y, z + .10), (U(-14, 14), U(-14, 14), r), (.27, .19, .09), True, ('#a8764a', '#dcb288', '#f6e2cc'))
    for x, y in ((-.92, .14), (.82, .42), (.80, -.42), (-.40, .78), (.50, .82), (-.82, -.56), (.08, -.92), (.16, .16)): eggplant((x, y, z + .09), .17)
    for x, y, r, s in ((-.18, .16, 25, 1.25), (.10, .02, 160, 1.15), (.62, .22, 200, 1.0), (-.70, .50, 100, .95), (-.32, -.42, 290, 1.0)): basil((x, y, z + .28), (U(-14, 14), U(-14, 4), r), s)
    for x, y in ((-.02, -.36), (.56, -.68), (-1.0, -.18), (.28, .66), (-.66, .06), (.98, .02)): chili((x, y, z + .10), (U(-20, 20), U(-20, 20), 0), 1)
    drops(46, 1.16, z + .006, '#5d8f14', .045)
@dish(50)
def steamegg():
    random.seed(38); bowl('#1f8f86', body='#cfeae4'); z = .64; m = mat('#f2bd45', .12, 0, .06, 5, c2='#ffdf86', mix=1.4, coat=.8, sss=.4); grid(lambda u, v: (math.cos(u * 6.2832) * v * 1.25, math.sin(u * 6.2832) * v * 1.25, z + .03 * (1 - v ** 8) + .012 * N(math.cos(u * 6.2832) * v * 3, math.sin(u * 6.2832) * v * 3)), 96, 40, m)
    grid(lambda u, v: (lambda a, w: (math.cos(a) * w, math.sin(a) * w, z + .034))(u * 6.2832, 1.235 - v * (.03 + .15 * max(0, .4 + 1.4 * N(math.cos(u * 6.2832) * 1.6, math.sin(u * 6.2832) * 1.6)))), 120, 6, mat('#8a4212', .05, coat=1, alpha=.55))
    prawn((-.30, .16, z + .14), (10, -8, 90), .84); prawn((.42, -.20, z + .14), (-6, 10, -70), .84); ca = mat('#ee7410', .22, 0, .1, 12, c2='#ffa03a', mix=5, coat=.7, sss=.15)
    for x, y in ((-.72, -.52), (.72, .60), (-.06, -.80)): cut([[(math.cos(rad(a)) * (.15 + .035 * math.cos(rad(a * 5))), math.sin(rad(a)) * (.15 + .035 * math.cos(rad(a * 5)))) for a in range(0, 360, 8)]], .06, ca, .015, at=(x, y, z + .07), rot=(-82, U(-12, 12), 0))
    grp([blob((.24, .22, .12), mat('#5a2f16', .28, 0, .4, 18, c2='#9a6234', mix=4, coat=.6), lambda x, y, z: 1 - .3 * sm(0, -1, z))], at=(.06, .74, z + .08)); [box(.24, .035, .02, mat('#f3dfc0', .5), at=(.06, .74, z + .20), rot=(0, 0, a), bev=.008) for a in (30, 90, 150)]
    herbs(44, .95, z + .06); basil((.02, .02, z + .28), (0, -14, 40), 1.05, ('#3f8f22', '#8ccf4a')); basil((.16, .12, z + .26), (0, -14, 110), .9, ('#3f8f22', '#8ccf4a')); drops(16, .9, z + .036, '#c9781a', .05)
@dish(50)
def seastew():
    random.seed(39); bowl('#f1e8d8', body='#1c7f8e'); z = .66; soup([(.32, '#b83208'), (.48, '#e2601e'), (.66, '#f79a4e')], z)
    def filet(at, rot): s = U(0, 50); return blob((.32, .22, .12), vcol(.24, .3, 14, coat=.6, sss=.35), lambda x, y, z: (abs(x) ** 4 + abs(y) ** 4 + abs(z) ** 4) ** -.25 * .95 * (1 + .03 * math.sin(x * 26 + 4 * y * y + s)), lambda x, y, z: mixv(mixv(rgb('#fff4e2'), rgb('#ecc9a2'), .5 + .5 * math.sin(x * 26 + 4 * y * y + s) * .8), rgb('#c98a7a'), .6 * sm(.75, 1, -y)), at=at, rot=rot)
    for x, y, r in ((-.40, .28, 20), (.36, .10, 110), (-.08, -.42, 60), (.52, -.52, 10)): filet((x, y, z + .14), (U(-12, 12), U(-12, 12), r))
    for x, y in ((.02, .56), (-.74, -.22), (.80, -.12), (-.50, -.74), (.10, -.02)): ring((x, y, z + .10), (U(-24, 24), U(-24, 24), U(0, 360)), .19, .06)
    for x, y, r in ((-.84, .46, 30), (.20, -.84, 100), (.60, .44, 200)): wedge((x, y, z + .14), (68, U(-14, 14), r), 1)
    sh = vcol(.2, .2, 30, coat=.7) # หอยแมลงภู่
    for x, y, r in ((-.20, .92, 10), (-1.0, .04, 80), (.92, -.52, -50)):
        for q, t in ((1, -14), (-1, 32)): grp([grid(lambda u, v: ((u - .42) * .60, (v - .5) * .30 * math.sin(max(.04, u) ** .6 * PI) ** .7, -.13 * math.sin(u * PI) ** .6 * (1 - (v * 2 - 1) ** 2)), 30, 20, sh, (lambda u, v: mixv(rgb('#141a2c'), rgb('#4a5678'), .5 + .5 * math.sin(u * 50) * .5)), .02)], at=(x, y + (.10 if t > 0 else 0), z + (.24 if t > 0 else .12)), rot=(t + (100 if t > 0 else 0), 0, r))
        blob((.19, .10, .07), mat('#ee8a1e', .12, 0, .2, 14, c2='#ffc05a', mix=4, coat=1, sss=.3), at=(x, y, z + .13), rot=(0, 0, r))
    br = ramp([(.30, '#9a5414'), (.45, '#e2a548'), (.65, '#fbe2a8')], 4, .6, .8, 24, sss=.1)
    for k in range(2): blob((.40, .26, .075), br, lambda x, y, z: (abs(x) ** 3 + abs(y) ** 3 + abs(z) ** 5) ** -.3 * .95 * (1 + .05 * N(x * 6, y * 6, z * 6)), at=(.78 + k * .10, .72 - k * .22, z + .26 + k * .08), rot=(28, -16, -34 + k * 10))
    basil((-.10, .16, z + .30), (0, -14, 30), 1.2); basil((.08, .28, z + .28), (0, -14, 120), 1.0); drops(40, 1.16, z + .006, '#e0480a', .045); herbs(22, 1.0, z + .05); scatter(40, lambda: (lambda a, q: (math.cos(a) * q, math.sin(a) * q, z + .012))(U(0, 6.28), 1.1 * math.sqrt(random.random())), mat('#1c120c', .5), (.016, .012, .010))
@dish(46)
def homok():
    random.seed(40); plate(1.6); lf = vcol(.30, .2, 30, coat=.5); A, B = rgb('#1c5c1a'), rgb('#56a334'); col = lambda u, v: mixv(mixv(A, B, .5 + .4 * math.sin(u * 60) + .5 * N(u * 4, v * 4)), rgb('#c2de80'), .5 * sm(.93, 1, v))
    for k in range(4): # กระทงใบตองสี่ด้าน มุมกลัดไม้
        grp([grid(lambda u, v: ((u - .5) * (1.60 + .34 * v), -.80 - .17 * v + .02 * math.sin(u * 9), .12 + v * .62 + .05 * (abs(u - .5) * 2) ** 6 * v), 80, 16, lf, col, .025)], rot=(0, 0, k * 90)); grp([cut([[(-.10, .10), (.10, .10), (.13, .80), (0, .92), (-.13, .80)]], .03, mat('#2f7a22', .3, 0, .3, 20, (14, 1, 1), '#5fa636', 3, coat=.5), .008, rot=(-14, 0, 0)), tube([(-.16, -.05, .58), (.16, -.05, .60)], .016, wood('#c29a5e', '#ecd3a0', (4, .4, 4)), smooth=False)], at=(.88, -.88, .04), rot=(0, 0, 45)) if 0 else None
    for sx in (-1, 1):
        for sy in (-1, 1): grp([blob((.05, .13, .36), mat('#2f7a22', .3, 0, .3, 20, (14, 1, 1), '#5fa636', 3, coat=.5), at=(0, 0, .46)), tube([(-.14, -.13, .56), (.14, -.13, .60)], .018, wood('#c29a5e', '#ecd3a0', (4, .4, 4)), smooth=False)], at=(sx * .90, sy * .90, 0), rot=(0, 0, {(-1, -1): -45, (1, -1): 45, (-1, 1): -135, (1, 1): 135}[(sx, sy)]))
    m = ramp([(.30, '#a83c08'), (.46, '#e07a1c'), (.62, '#f7a83e')], 3, .30, .6, 14, coat=.6, sss=.25); grid(lambda u, v: ((u - .5) * 1.74, (v - .5) * 1.74, .50 + .13 * (1 - (abs(u - .5) * 2) ** 5) * (1 - (abs(v - .5) * 2) ** 5) + .08 * N(u * 5, v * 5) + .035 * N(u * 15, v * 15)), 90, 90, m)
    for x, y, r in ((-.46, .42, 20), (.50, .34, 80), (-.44, -.46, 130), (.46, -.48, 40)): blob((.24, .16, .09), mat('#fbe6c4', .28, 0, .4, 16, c2='#fff6e6', mix=5, coat=.6, sss=.35), lambda x, y, z: 1 + .15 * N(x * 3, y * 3, z * 3) + .03 * math.sin(x * 24), at=(x, y, .66), rot=(U(-10, 10), U(-10, 10), r))
    grid(lambda u, v: (lambda a, w: (math.cos(a) * w, math.sin(a) * w, .655 + .055 * (1 - v ** 3) + .015 * N(math.cos(a) * w * 5, math.sin(a) * w * 5)))(u * 6.2832, v * (.50 + .20 * 1.6 * N(math.cos(u * 6.2832) * 1.8, math.sin(u * 6.2832) * 1.8, 7))), 110, 30, mat('#f2e6cf', .18, 0, .06, 7, coat=.7, sss=.3), thick=.02); kl = mat('#1f5a14', .3, 0, .1, 9, c2='#3f8a22', mix=4, coat=.5)
    for i in range(26): a, q = U(0, 6.28), .34 * math.sqrt(random.random()); d = U(0, 6.28); x, y = math.cos(a) * q, math.sin(a) * q; tube([(x - math.cos(d) * .13, y - math.sin(d) * .13, .74), (x, y, .78), (x + math.cos(d) * .13, y + math.sin(d) * .13, .74)], .012, kl)
    rd = mat('#d81c0c', .12, coat=1)
    for i in range(9): a, q = U(0, 6.28), .30 * math.sqrt(random.random()); d = U(0, 6.28); x, y = math.cos(a) * q, math.sin(a) * q; tube([(x - math.cos(d) * .15, y - math.sin(d) * .15, .76), (x, y, .81), (x + math.cos(d) * .15, y + math.sin(d) * .15, .77)], .022, rd, taper=[.5, 1.1, .5])
    basil((.02, .06, .84), (0, -16, 40), 1.0)
@dish(46)
def somtam():
    random.seed(41); plate(1.6); pa = mat('#dbe8b4', .2, 0, .06, 14, c2='#f4f7dc', mix=3, coat=.8, sss=.4); po = mat('#ee8a24', .2, 0, .06, 14, c2='#ffb95a', mix=3, coat=.8, sss=.3); f = dome(.92, .50, .18, (.02, .08))
    def cab(at, rot, s):
        def fn(u, v): q = v * 2 - 1; w = .12 + .30 * sm(.1, .75, u) * (1 - .35 * sm(.8, 1, u)); return ((u - .5) * 1.1, q * w, .10 * math.sin(u * 3) + .07 * math.sin(q * 9 + u * 9) * abs(q) * u + .16 * q * q * w)
        grp([grid(fn, 44, 30, vcol(.26, .3, 18, coat=.6, sss=.2), lambda u, v: mixv(mixv(rgb('#f1f3cf'), rgb('#5da836'), sm(.12, .75, u + abs(v - .5) * .5) + .3 * N(u * 9, v * 9)), rgb('#eef5cc'), math.exp(-((v - .5) * 16) ** 2) * .9), .02)], at=at, rot=rot, scale=s)
    cab((-1.06, .10, .26), (0, -14, 175), .95); cab((-1.0, -.38, .28), (0, -14, 205), .95); cab((-.82, .56, .26), (0, -14, 145), .9); blob((.86, .82, .42), pa, at=(.02, .08, .14))
    for i in range(250):
        x, y, z = f(); d = U(0, 6.28); l = U(.20, .36); h = U(0, .10); tube([(x - math.cos(d) * l, y - math.sin(d) * l, max(.16, z - .07 + h)), (x, y, z + .05 + h), (x + math.cos(d) * l, y + math.sin(d) * l, max(.16, z - .08 + h))], .022, po if i % 7 == 0 else pa)
    for x, y, r in ((-.50, -.34, 10), (.10, -.62, 60), (.62, -.24, 120), (-.30, .52, 200), (.52, .50, 300), (.0, .0, 30)): wedge((x, y, .30 + .46 * (1 - (x * x + y * y)) + .10), (68, U(-14, 14), r), .95)
    for i in range(9): x, y, z = f(); d = U(0, 6.28); tube([(x - math.cos(d) * .20, y - math.sin(d) * .20, z + .09), (x, y, z + .14), (x + math.cos(d) * .20, y + math.sin(d) * .20, z + .08)], .036, mat('#3f8a22', .28, 0, .3, 14, c2='#6db53a', mix=5, coat=.6))
    prawn((-.32, .26, .80), (16, -14, 70), .66); prawn((.40, .18, .78), (12, 16, -110), .66)
    for i in range(12): x, y, z = f(); chili((x, y, z + .14), (U(-30, 30), U(-30, 30), 0), .95)
    scatter(44, lambda: (lambda p: (p[0], p[1], p[2] + .13))(f()), mat('#c98a3c', .4, 0, .3, 20, c2='#e8bd76', mix=6, coat=.4), (.044, .034, .030)); lime((1.10, -.56, .34), (34, -14, 20), .32)

# ---------- ชุดสี่: ของทอด ย่าง ขนม ----------
def cabbage(at, rot, s=1, c=('#f1f3cf', '#4c9b2e')): # ใบผักกาดหยัก
    def fn(u, v): q = v * 2 - 1; w = .12 + .30 * sm(.1, .75, u) * (1 - .35 * sm(.8, 1, u)); return ((u - .5) * 1.1, q * w, .10 * math.sin(u * 3) + .06 * math.sin(q * 9 + u * 9) * abs(q) * u + .14 * q * q * w)
    grp([grid(fn, 44, 30, vcol(.26, .3, 18, coat=.6, sss=.2), lambda u, v: mixv(mixv(rgb(c[0]), rgb(c[1]), sm(.12, .75, u + abs(v - .5) * .5) + .3 * N(u * 9, v * 9)), rgb('#e8f0bd'), math.exp(-((v - .5) * 16) ** 2) * .9), .02)], at=at, rot=rot, scale=s)
def crackling(at, rot, s=1): # หมูกรอบ หนังพองทอง ชั้นมันสลับเนื้อ
    k = U(0, 99); S_, F, M = rgb('#d98a2e'), rgb('#f6dfc2'), rgb('#8a3f1c')
    def col(x, y, z): b = .5 + .5 * math.sin(z * 6.2 + .8 * N(x * 2 + k, y * 2)); c = mixv(M, F, sm(.35, .75, b)); c = mixv(c, mixv(S_, rgb('#f4bd5a'), .5 + N(x * 6 + k, y * 6)), sm(.55, .72, z)); return mixv(c, rgb('#5a240c'), .4 * sm(.7, 1, max(abs(x), abs(y))) * (z < .6))
    return blob((.21, .17, .20), vcol(.26, .5, 22, coat=.6, sss=.08), lambda x, y, z: (abs(x) ** 5 + abs(y) ** 5 + abs(z) ** 5) ** -.2 * .94 * (1 + .04 * N(x * 3 + k, y * 3, z * 3) + (.10 * abs(N(x * 9 + k, y * 9)) if z > .5 else 0)), col, n=40, at=at, rot=rot, scale=(s,) * 3)

@dish(46)
def kale():
    random.seed(51); plate(1.6); lathe([(1.12, .10), (1.08, .15), (.0001, .155)], mat('#5a2408', .06, 0, .1, 6, c2='#8a4212', mix=2, coat=1), wob=wavy(.10, 2, 3)); st = mat('#7db347', .22, 0, .1, 12, c2='#b9d97a', mix=4, coat=.7, sss=.2); A, B = rgb('#134a10'), rgb('#3f8f24')
    def leaf(at, rot, s):
        def fn(u, v): q = v * 2 - 1; w = math.sin(min(1, u * 1.03) ** .7 * PI) ** .7 * .36; return (u * 1.0, q * w * (1 + .05 * math.sin(u * 40)), .16 * math.sin(u * 2.6) + .07 * math.sin(u * 11 + q * 3) * abs(q) + .14 * q * q * w - .03 * math.exp(-q * q * 60))
        grp([grid(fn, 50, 26, vcol(.18, .3, 20, coat=.85, sss=.06), lambda u, v: mixv(mixv(A, B, .45 + .4 * math.sin(u * 34 - abs(v - .5) * 12) + .5 * N(u * 5, v * 5)), rgb('#a5cf6a'), .9 * math.exp(-((v - .5) * 20) ** 2)), .014), tube([(-.42, 0, -.06), (-.1, 0, -.01), (.3, 0, .06)], .052, st, taper=[1, .8, .35])], at=at, rot=rot, scale=s)
    for i in range(30): a = i * 137.5; q = .82 * math.sqrt((i + .5) / 30); x, y = math.cos(rad(a)) * q, math.sin(rad(a)) * q; leaf((x * .75, y * .75 + .05, .22 + .42 * (1 - q * q) + U(0, .05)), (U(-22, 22), U(-10, 16), a + U(-30, 30)), U(.62, .82))
    for x, y in ((-.50, .30), (-.04, .52), (.46, .28), (.10, .02), (-.36, -.18), (.52, -.24), (-.02, -.46), (-.76, .02), (.18, .32)): crackling((x, y, .50 + .34 * (1 - x * x - y * y)), (U(-28, 28), U(-28, 28), U(0, 360)), 1.0)
    f = dome(.82, .42, .52, (0, .04))
    for _ in range(9): x, y, z = f(); chili((x, y, z + .10), (U(-30, 30), U(-30, 30), 0), 1.05)
    gl = mat('#f0cf86', .25, 0, .1, 12, c2='#e0a040', mix=9, coat=.7, sss=.3)
    for _ in range(22): x, y, z = f(); blob((.06, .045, .03), gl, None, n=10, at=(x, y, z + .10), rot=spin())
@dish(48)
def teppan():
    random.seed(52); wd = wood('#7a4420', '#b97c42', (.35, 2, 2)); cyl(1.50, .16, wd, at=(0, 0, .06), bev=.05); ir = mat('#1b1c20', .36, .6, .5, 70); lathe([(1.0, .14), (1.12, .16), (1.30, .42), (1.34, .46), (1.30, .49), (1.24, .46), (1.12, .26), (.0001, .24)], ir, seg=128)
    lathe([(1.06, .25), (1.02, .275), (.0001, .28)], mat('#3a1406', .05, 0, .1, 7, c2='#6a2a0c', mix=2, coat=1), wob=wavy(.12, 2, 8))
    for i in range(6): # สเต๊กหั่น ขอบเกรียมในชมพู
        k = i * 9; E, P, R_ = rgb('#2c1006'), rgb('#8a4426'), rgb('#c2674e')
        def col(x, y, z, k=k): e = max(abs(z) ** 3, abs(y) ** 4 * .9); c = mixv(R_, P, sm(.02, .34, e) + .25 * N(x * 6 + k, y * 6, z * 6)); c = mixv(c, E, sm(.45, .85, e)); return mixv(c, E, .9 * sm(.8, 1, abs(z)) * (.7 + N(x * 4 + k, y * 4)))
        blob((.115, .44, .17), vcol(.2, .5, 20, coat=.85, sss=.12), lambda x, y, z, k=k: (abs(x) ** 5 + abs(y) ** 3 + abs(z) ** 4) ** -.24 * .94 * (1 + .04 * N(x * 3 + k, y * 3, z * 3)), col, n=44, at=(-.78 + i * .205, .30 - i * .03, .46), rot=(0, -34, 12))
    prawn((.62, .18, .44), (8, 8, -80), .72); prawn((.24, -.58, .44), (10, -4, 170), .72)
    for x, y, a in ((-.62, -.46, 20), (-.34, -.74, 80), (-.86, -.22, 140)): wedge((x, y, .42), (68, 0, a), 1.0)
    for i in range(16): a = U(0, 6.28); q = U(.2, .95); grp([cyl(.075, .022, mat('#e2a83e', .3, 0, .3, 20, c2='#f8dc9a', mix=6, coat=.6), bev=.006)], at=(-.25 + math.cos(a) * q * .8, .28 + math.sin(a) * q * .45, .64 if q < .7 else .34), rot=(U(-20, 20), U(-20, 20), 0))
    box(.24, .22, .10, mat('#ffe27a', .2, 0, .05, 8, coat=.7, sss=.4), at=(-.30, .24, .70), rot=(0, 6, 24), bev=.03); many_([((U(-.9, .8), U(-.8, .8), .30 + .36 * (abs(U(-1, 1)) < .5)), spin()) for _ in range(50)], mat('#14100c', .5), (.016, .014, .012)); tube([(-.9, .72, .56), (-.5, .82, .62), (-.05, .78, .58)], .018, mat('#5a7a2c', .4))
    many_([((-.9 + i * .034 + U(-.01, .01), .74 + .08 * math.sin(i * .12) + (.06 if i % 2 else -.06), .60), (0, 0, 60 if i % 2 else -60)) for i in range(26)], mat('#4a7a2a', .4, coat=.3), (.05, .012, .008)); basil((.06, .52, .66), (0, -12, 60), 1.0)
@dish(46)
def porkfry():
    random.seed(53); plate(1.6); grp([grid(lambda u, v: ((u - .5) * 2.0, (v - .5) * 1.8, .02 * N(u * 4, v * 4) + .10 * (abs(u - .5) * 2) ** 6), 30, 30, paper('#f7efdf'), thick=.01)], at=(-.08, .10, .15), rot=(0, 0, -8)); g = ramp([(.26, '#6b2c08'), (.42, '#b9661a'), (.60, '#e8a040'), (.78, '#f8cd7a')], 3.4, .32, .9, 18, coat=.55, sss=.1); H = []
    for i, (x, y, z) in enumerate([(-.62, .34, .34), (-.22, .56, .34), (.24, .52, .34), (.58, .20, .34), (-.68, -.12, .34), (-.26, .10, .36), (.20, .08, .36), (.48, -.26, .34), (-.36, -.40, .34), (.08, -.44, .34), (-.42, .28, .66), (.02, .34, .68), (.32, .10, .66), (-.20, -.10, .68), (.10, -.16, .66), (-.08, .14, .94)]): k = i * 7; blob((.29, .20, .17), g, lambda a, b, c, k=k: (abs(a) ** 3 + abs(b) ** 3 + abs(c) ** 3) ** -.31 * .95 * (1 + .16 * N(a * 1.8 + k, b * 1.8, c * 1.8) + .07 * N(a * 6 + k, b * 6, c * 6)), at=(x, y, z), rot=(U(-22, 22), U(-22, 22), U(0, 360)))
    f = dome(.82, .86, .24, (-.05, .10)); gl = ramp([(.35, '#b9681a'), (.6, '#f4c25a')], 9, .35, .5, 30, coat=.4)
    for _ in range(90): x, y, z = f(); blob((.055, .038, .026), gl, None, n=8, at=(x, y, z + .03), rot=spin())
    scatter(40, f, mat('#1c120c', .5), (.016, .013, .010)); cup((1.02, .64, .12), mat('#d02a10', .06, 0, .1, 10, c2='#ee5a20', mix=4, coat=1), '#f8dc9a', .32)
    for i in range(4): cuke((.62 + i * .16, -.86 + i * .15, .24 + i * .02), (18, 12, i * 20))
    basil((-.06, .20, 1.16), (0, -14, 40), 1.1, ('#3f8f22', '#8ccf4a')); basil((.10, .28, 1.12), (0, -14, 130), .9, ('#3f8f22', '#8ccf4a')); cabbage((-1.10, -.36, .24), (0, -12, 200), .8); cabbage((-.98, -.68, .24), (0, -12, 225), .75)
@dish(48)
def bbqshrimp():
    random.seed(54); plate(1.6); leafbed(2.1, 1.75, (-.12, .06, .12))
    for x in (-.58, .30):
        skewer(x, -1.75, 1.05, .42)
        for j in range(3): prawn((x + .10, -.70 + j * .66, .40), (6, 0, 60 if x < 0 else 50), .66, char=.75)
        for j in range(2): grp([blob((.15, .13, .13), mat('#cf1f0e', .1, 0, .1, 14, c2='#f0522a', mix=4, coat=1, sss=.2))], at=(x, -.36 + j * .66, .46))
    lime((1.12, -.34, .32), (38, -18, 20), .32); cup((1.06, .52, .12), mat('#5d8f1d', .15, 0, .4, 16, c2='#93bd37', mix=8, coat=.8), '#c5170b', .32); herbs(16, .9, .64, (-.1, .1)); basil((1.04, -.88, .26), (0, -10, 60), 1.0)
@dish(24)
def pudding():
    random.seed(55); pk = mat('#f2a3b4', .14, 0, .015, 5, coat=.8, sss=.05); plate(1.35, (0, 0, 0), pk, '#fff6ee'); cs_ = vcol(.16, .02, 8, coat=.9, sss=.5); T, B = rgb('#ffe08a'), rgb('#f3b23c'); W_ = lambda z: .92 - .24 * z / 1.05
    lathe([(1.02, .10), (1.00, .15), (.0001, .155)], mat('#6a2606', .04, 0, .02, 5, c2='#9a4310', mix=2, coat=1), wob=wavy(.06, 2, 3))
    grid(lambda u, v: (lambda a, q, z: (math.cos(a) * q, math.sin(a) * q, .12 + z))(u * 6.2832, W_(v * 1.05) * (1 + .02 * math.cos(u * 6.2832 * 16) * (1 - .3 * v)) * (1 - .06 * sm(.93, 1, v)), v * 1.05), 200, 40, cs_, lambda u, v: mixv(B, T, sm(0, .5, v)))
    car = mat('#5a1c04', .04, 0, .02, 6, c2='#a04a12', mix=1.6, coat=1, sss=.1); drip = [(.12, .60), (.95, .34), (1.7, .72), (2.5, .42), (3.4, .66), (4.1, .38), (4.75, .80), (5.45, .46), (5.95, .30)]
    def fn(u, v):
        a = u * 6.2832; D = .10 + max(0, max(d * math.exp(-(((a - c + PI) % 6.2832 - PI) / .15) ** 2) for c, d in drip)); L = .70
        t = v * (L + D)
        if t < L: q = W_(1.05) * .96 * t / L; return (math.cos(a) * q, math.sin(a) * q, 1.225 - .03 * (t / L) ** 6)
        d = t - L; q = W_(1.05 - d) + .012 + .030 * math.sin(min(1, d / max(.05, D)) * PI) ** .6 + (.035 * sm(.6, .93, d / D) * (1 - sm(.95, 1, d / D)) if D > .2 else 0) - .05 * sm(.96, 1, v); return (math.cos(a) * q, math.sin(a) * q, 1.195 - d)
    grid(fn, 300, 60, car); cream((0, 0, 1.20), .36, .36); rd = mat('#c40d14', .05, 0, .02, 6, c2='#e8262c', mix=2, coat=1, sss=.2); blob((.19, .19, .18), rd, lambda x, y, z: 1 - .12 * math.exp(-((x * x + y * y) * 9)) * (z > 0), at=(0, 0, 1.68)); tube([(0, 0, 1.82), (.05, .02, 2.02), (.16, .04, 2.18)], .018, mat('#5d8f2d', .4)); basil((.24, -.14, 1.40), (0, -26, -20), .72, ('#3f8f22', '#8ccf4a')); basil((.22, .06, 1.42), (0, -26, 40), .62, ('#3f8f22', '#8ccf4a'))
    cube((1.02, -.40, .26), (0, 0, 24), .20); cube((.80, -.72, .24), (0, 0, 60), .18); cube((-.92, -.62, .24), (0, 0, 10), .18)
@dish(46)
def steamfish():
    random.seed(56); plate(1.65); lathe([(1.18, .10), (1.14, .15), (.0001, .155)], mat('#8a4a16', .05, 0, .08, 6, c2='#c98a3c', mix=2, coat=1), wob=wavy(.08, 2, 3)); G = [rgb(c) for c in ('#77807e', '#c3c4b8', '#f0ebdc', '#fffaf0')]
    for x, y, a, s in ((-.98, -.50, 215, .85), (.84, -.60, 320, .85), (.92, .66, 40, .8), (-.70, .78, 140, .8)): cabbage((x, y, .24), (0, -10, a), s)
    prof = lambda t: (.50 * math.sin(PI * min(1, .012 + t * .99) ** .70) ** .86 * (1 - .10 * t) * (.42 + .58 * sm(-.05, .24, t)) + .035); cuts = (.38, .52, .66); ln = lambda t, a, k: t - k - .07 * math.sin(a)
    def rr(t, a): c = max(0, math.cos(a)); return prof(t) * (1 - .13 * sum(math.exp(-(ln(t, a, k) * 60) ** 2) for k in cuts) * sm(.05, .5, c) + .05 * sm(.255, .235, t + .05 * math.sin(a) ** 2) * sm(.02, .16, t))
    def col(t, a): c = math.cos(a); b = -math.sin(a); n = .74 - .60 * sm(.35, 1, -b) + .10 * math.sin(t * 150) * math.sin(a * 24 + (int(t * 48) % 2) * PI) + .22 * N(t * 6, a * 2); q = max(0, min(2.99, n * 3)); i = int(q); k = mixv(G[i], G[i + 1], q - i); k = mixv(k, rgb('#fff6ea'), .95 * sum(math.exp(-(ln(t, a, z) * 55) ** 2) for z in cuts) * sm(.05, .5, c)); return mixv(k, rgb('#4a5055'), .6 * math.exp(-((t - .215 - .05 * c) * 62) ** 2))
    F = [sweep([(-1.32, 0, .02), (-.6, .02, .02), (.2, .02, .02), (1.18, 0, 0)], rr, col, vcol(.2, .2, 34, coat=.8, sss=.15), n=180, k=64, flat=.62)]; fin = ramp([(.3, '#6f7f88'), (.65, '#cfd6d6')], 5, .3, .3, 20, coat=.6); top = lambda x, y: .02 + .62 * math.sqrt(max(0, (rr((x + 1.32) / 2.5, 0)) ** 2 - y * y))
    F += [grid(lambda u, v: (1.08 + u * (.62 - .26 * (1 - abs(v * 2 - 1))), (v * 2 - 1) * (.10 + .50 * u ** 1.1), .02 * math.sin(v * 50)), 16, 50, fin, thick=.02), grid(lambda u, v: (-.45 + u * .95, .40 + .02 * u + v * .22 * math.sin(u * PI) ** .5, .02 * math.sin(u * 60)), 60, 8, fin, thick=.015), grid(lambda u, v: (-.55 + u * .34 + v * .16, -.02 - v * .25, .30 - v * .05 + .015 * math.sin(u * 28)), 24, 10, fin, thick=.015), grid(lambda u, v: (.15 + u * .42 + v * .12, -.40 - v * .17 * math.sin(u * PI) ** .4, .02 * math.sin(u * 40)), 30, 8, fin, thick=.015)]
    F += [ball(.105, mat('#f6f2e6', .15, coat=1), at=(-1.02, -.03, top(-1.02, -.03)), scale=(1, 1, .45)), ball(.066, mat('#15100c', .06, coat=1), at=(-1.02, -.035, top(-1.02, -.03) + .032), scale=(1, 1, .5)), tube([(x, y, top(x, y) + .004) for x, y in ((-1.285, -.02), (-1.23, -.07), (-1.16, -.115), (-1.10, -.13))], .015, mat('#4a4040', .5), taper=[.6, 1, 1, .4])]; grp(F, at=(.02, .12, .46), rot=(-10, 0, -4))
    gn, gg, rd = mat('#f0d88e', .25, 0, .1, 12, c2='#fbeec0', mix=5, coat=.6, sss=.3), mat('#3f8a22', .28, 0, .1, 9, c2='#9bd45a', mix=3, coat=.6, sss=.15), mat('#d81c0c', .12, coat=1)
    for i in range(64): x, y = random.gauss(-.02, .26), random.gauss(.14, .10); d = U(-.9, .9) + (PI / 2 if i % 3 == 0 else 0); l = U(.16, .27); z = .78 + U(0, .15); tube([(x - math.cos(d) * l, y - math.sin(d) * l, z - .04), (x, y, z + .03), (x + math.cos(d) * l, y + math.sin(d) * l, z - .05)], .017 if i % 4 else .020, [gn, gg, gg, rd, gg][i % 5])
    for x, y, a in ((-.66, .16, 8), (.56, .10, -10)): grp([cyl(.20, .045, mat('#5da12a', .3, 0, .3, 30, coat=.5), bev=.012), cyl(.17, .05, ramp([(.35, '#b9da62'), (.7, '#e6f2a8')], 8, .12, .2, 20, coat=1, sss=.3), bev=.004)] + [box(.32, .012, .052, mat('#eef6cc', .3), rot=(0, 0, q * 36), bev=.003) for q in range(5)], at=(x, y, .80), rot=(-14, a, 0))
    for x, y, a in ((-.46, -.80, 20), (.02, -.94, 100), (.46, -.78, 60)): wedge((x, y, .30), (68, 0, a), 1.0)
    for x, y in ((-.22, -.58), (.24, -.60), (.92, -.24)): chili((x, y, .32), (10, 10, 0), 1)
@dish(50)
def shrimppizza():
    pizzabase(); random.seed(58)
    for i in range(6): a = i * 60 + 12; prawn((math.cos(rad(a)) * .54, math.sin(rad(a)) * .54, .30), (U(-6, 6), U(-6, 6), a + 60), .44, head=False, curl=.92, char=.25)
    prawn((0, 0, .32), (0, 0, 40), .42, head=False, curl=.92, char=.25)
    for x, y, r_ in ((.28, .06, 20), (-.22, .20, 70), (-.10, -.28, 130), (.30, -.60, 10), (-.60, .10, 90), (.10, .72, 50)): torus(.11, .024, mat('#2f7a22', .15, 0, .1, 12, c2='#6db53a', mix=5, coat=.9, sss=.2), at=(x, y, .24), rot=(U(-8, 8), U(-8, 8), r_), scale=(1, .85, 1))
    for x, y in ((.44, .30), (-.42, -.52), (.02, .30), (-.34, .56), (.62, -.24)): cyl(.10, .03, mat('#d8301a', .1, 0, .1, 12, c2='#f4785a', mix=6, coat=1), at=(x, y, .23), bev=.01)
    for x, y, r_, s in ((-.16, .06, 20, .85), (.24, -.26, 130, .8), (.16, .44, 70, .8), (-.52, -.18, 300, .75)): basil((x, y, .34), (U(-12, 12), U(-10, 10), r_), s)
    scatter(60, lambda: (U(-.75, .75), U(-.75, .75), .24), mat('#4c9b2e', .5), (.024, .015, .006)); scatter(34, lambda: (U(-.7, .7), U(-.7, .7), .25), mat('#b8200c', .4), (.02, .013, .006))
@dish(30)
def berrycake():
    random.seed(57); plate(1.55); R, z0 = 1.12, .13; L_ = [(0, '#d99a48'), (.04, '#f3cd80'), (.34, '#f8d894'), (.36, '#fff6ea'), (.44, '#fff6ea'), (.45, '#d8203a'), (.52, '#e8405a'), (.53, '#fff6ea'), (.61, '#fff6ea'), (.63, '#f8d894'), (.95, '#f3cd80'), (1, '#fff6ea')]
    def lay(z, n=0):
        t = z + n
        for (p, a), (q, b) in zip(L_, L_[1:]):
            if t <= q: return mixv(rgb(a), rgb(b), (t - p) / (q - p))
        return rgb('#fff6ea')
    a0, a1 = -58, 262; A = lambda u: rad(a0 + (a1 - a0) * u); sp = vcol(.6, 1, 30, sss=.2); spz = lambda z, a, q: q * (1 + .012 * N(math.cos(a) * 9, math.sin(a) * 9, z * 14) - .022 * (.36 < z < .61) + .014 * (.45 < z < .53))
    grid(lambda u, v: (math.cos(A(u)) * spz(v, A(u), R), math.sin(A(u)) * spz(v, A(u), R), z0 + v * 1.0), 220, 90, sp, lambda u, v: lay(v, .014 * N(u * 30, 1)))
    for a in (a0, a1): c, d = math.cos(rad(a)), math.sin(rad(a)); o = grid(lambda u, v: (c * u * R, d * u * R, z0 + v), 60, 90, sp, lambda u, v: mixv(lay(v, .014 * N(u * 9, a)), rgb('#e02a3c'), .9 * (1 if any(((u - h) / .10) ** 2 + ((v - .49) / .085) ** 2 < 1 for h in (.24, .52, .80)) else 0)))
    cm = mat('#fbf4e8', .42, 0, .04, 8, sss=.3, coat=.2); D = lambda a: .06 + .16 * max(0, .4 + 1.6 * N(math.cos(a) * 3, math.sin(a) * 3, 5))
    def fn(u, v): a = A(u); t = v * (R + D(a)); return (math.cos(a) * min(t, R + .035), math.sin(a) * min(t, R + .035), z0 + 1.09 - max(0, t - R) - .02 * sm(R - .08, R, t)) if t > 1e-6 else (0, 0, z0 + 1.09)
    grid(fn, 220, 50, cm); [grid(lambda u, v, a=a: (math.cos(rad(a)) * u * (R + .03), math.sin(rad(a)) * u * (R + .03), z0 + .98 + v * .11), 30, 4, cm) for a in (a0, a1)]
    for i in range(9): a = a0 + 14 + i * 36.5; cream((math.cos(rad(a)) * .88, math.sin(rad(a)) * .88, z0 + 1.08), .19, .24, cm)
    berry((-.20, .16, z0 + 1.38), (168, 10, 0), 1.0); berry((.30, .30, z0 + 1.36), (160, -14, 60), .9); berry((-.02, .56, z0 + 1.34), (150, 0, 180), .9); berry((-.50, .44, z0 + 1.32), (150, 12, 120), .8); berry((-.40, -.24, z0 + 1.30), (165, 12, 0), .75)
    basil((.06, .06, z0 + 1.36), (0, -24, 300), .8, ('#3f8f22', '#8ccf4a')); basil((-.62, .10, z0 + 1.26), (0, -24, 200), .8, ('#3f8f22', '#8ccf4a')); berry((1.12, -.86, .36), (80, 0, 30), .85); basil((.86, -1.08, .22), (0, -12, 200), .8, ('#3f8f22', '#8ccf4a')); scatter(30, lambda: (U(-.2, .8), U(-1.3, -.8), .15), mat('#f3cd80', .7), (.03, .022, .018))
@dish(46)
def okonomiyaki():
    random.seed(59); plate(1.6); ed = ramp([(.28, '#8a4a12'), (.42, '#d2932e'), (.60, '#f2cd74'), (.78, '#fbeab0')], 3, .5, .8, 20, coat=.25, sss=.15); lathe([(1.02, .12), (1.16, .18), (1.20, .30), (1.14, .42), (1.0, .47), (.0001, .48)], ed, seg=200, wob=lambda a, r, z: r * (1 + .03 * N(math.cos(a) * 2.4, math.sin(a) * 2.4, z * 2) + .02 * N(math.cos(a) * 9, math.sin(a) * 9, z * 7)))
    for i in range(46): a = U(0, 6.28); z = U(.18, .42); blob((.10, .05, .03), mat(['#a5cf6a', '#dcebaa', '#6db53a'][i % 3], .3, coat=.5, sss=.3), lambda x, y, z_, k=i: 1 + .3 * N(x * 2 + k, y * 2), n=10, at=(math.cos(a) * 1.15, math.sin(a) * 1.15, z), rot=(U(-40, 40), U(-40, 40), math.degrees(a) + 90))
    sc = mat('#2c0c04', .06, 0, .06, 7, c2='#5e200c', mix=2, coat=1); grid(lambda u, v: (lambda a, w, e: (math.cos(a) * w, math.sin(a) * w, .50 + .035 * (1 - v ** 8) - .10 * sm(.98, 1.12, w) - .03 * sm(.97, 1, v)))(u * 6.2832, v * (1.0 + .16 * 1.5 * N(math.cos(u * 6.2832) * 2.2, math.sin(u * 6.2832) * 2.2, 9)), 0), 160, 40, sc, thick=.02); my = mat('#fdf0c8', .22, coat=.6, sss=.3)
    for k in range(-5, 6):
        q = k * .17; l = math.sqrt(max(0, .92 ** 2 - q * q))
        for d in (0, 1): c, s_ = (math.cos(rad(38 + d * 78)), math.sin(rad(38 + d * 78))); tube([(c * t * l - s_ * (q + .012 * math.sin(t * 9 + k)), s_ * t * l + c * (q + .012 * math.sin(t * 9 + k)), .555 + d * .016) for t in (-1, -.5, 0, .5, 1)], .022, my)
    friedegg((-.02, .06, .57), 1.0, crisp=.9); fl = mat('#e0a47c', .45, 0, .2, 12, c2='#fbdcc0', mix=5, coat=.2, sss=.4, alpha=.85)
    for i in range(26): a = U(0, 6.28); q = U(.50, .92); curl((math.cos(a) * q, math.sin(a) * q, .59), (U(-60, 60), U(-60, 60), U(0, 360)), fl, .11, .26, .15)
    f = lambda: (lambda a, q: (math.cos(a) * q, math.sin(a) * q, .59))(U(0, 6.28), .95 * math.sqrt(random.random())); scatter(110, f, mat('#4c9b2e', .5), (.026, .016, .006)); herbs(16, .85, .60)
    for i in range(6): grp([grid(lambda u, v, i=i: ((u - .5) * .36, (v - .5) * .10, .04 * math.sin(u * 7 + i)), 16, 4, mat('#e8405a', .2, coat=.7, sss=.3), thick=.03)], at=(1.18 + U(-.08, .08), -.70 + U(-.08, .08), .22 + i * .03), rot=(U(-20, 20), U(-20, 20), i * 37))
@dish(46)
def crepe():
    random.seed(60); plate(1.6); C = [rgb(c) for c in ('#a8601c', '#e0a044', '#f8d68a', '#ffedbc')]; m = vcol(.42, .3, 18, coat=.3, sss=.25)
    def fold(at, rot, s, k): # เครปพับสี่ ซ้อนหลายชั้น ขอบพลิ้ว
        L = []
        for j in range(5):
            def fn(u, v, j=j): a = rad(-46 + 92 * u); q = v * (1.42 - j * .045 + .05 * math.sin(u * 13 + j * 2 + k) + .04 * N(u * 5 + j, k)); e = v ** 3; return (math.cos(a) * q, math.sin(a) * q, .03 + j * .060 * (.55 + .45 * v) + e * .07 * math.sin(u * 17 + j * 1.7 + k) + .05 * math.sin(v * PI) - .10 * (abs(u - .5) * 2) ** 8 * j / 4)
            def col(u, v, j=j): n = .60 + .62 * N(u * 4 * (v + .2) + j * 3 + k, v * 6) + .30 * N(u * 14 + j, v * 16 + k) - .40 * sm(.90, 1, v); q = max(0, min(2.99, n * 3)); i = int(q); return mixv(C[i], C[i + 1], q - i)
            L.append(grid(fn, 70, 40, m, col, .028))
        grp(L, at=at, rot=rot, scale=s)
    fold((-1.06, .46, .14), (0, 0, -8), 1.02, 1); fold((-.84, -.52, .20), (0, -3, 14), 1.04, 6); cream((-.02, .06, .46), .36, .40); cream((.42, -.34, .50), .22, .24)
    berry((-.30, .32, .68), (140, 20, 0), .85); berry((.26, .36, .64), (140, -20, 60), .85); berry((.02, -.34, .70), (130, 0, 20), .8); H = mat('#ee4a4a', .14, 0, .1, 14, c2='#ffbcae', mix=5, coat=.9, sss=.4)
    for x, y, z, a in ((-.62, -.10, .52, 30), (.72, .12, .44, 140), (-.34, -.60, .56, 80), (.66, -.62, .48, 200), (-.72, .52, .46, 10)): # สตรอว์เบอร์รีผ่าครึ่ง
        grp([cut([[(0, -.24), (.13, -.13), (.18, .04), (.13, .17), (0, .20), (-.13, .17), (-.18, .04), (-.13, -.13)]], .10, mat('#d4141c', .12, coat=1, sss=.2), .03, True), cut([[(0, -.19), (.10, -.10), (.14, .04), (.10, .13), (0, .15), (-.10, .13), (-.14, .04), (-.10, -.10)]], .03, H, .008, True, at=(0, -.045, 0))], at=(x, y, z), rot=(-74, 0, a))
    ch = mat('#2c0f05', .05, coat=1); [tube([(-.95 + i * .15, -1.02 + q * .0 + .11 * (1 if i % 2 else -1) + .10 * abs(i - 6.5) * .35, .145) for i in range(14)], .030, ch, taper=[.6 + .5 * (i % 3) for i in range(14)]) for q in (0,)]; basil((.16, .14, .84), (0, -24, 40), .95, ('#3f8f22', '#8ccf4a')); basil((-.02, .24, .84), (0, -24, 140), .8, ('#3f8f22', '#8ccf4a')); su = mat('#ffffff', .8)
    scatter(150, lambda: (lambda a, q: (math.cos(a) * q, math.sin(a) * q, .125 + max(0, q - 1.1) * .3))(U(0, 6.28), U(1.0, 1.32)), su, (.012, .012, .008)); [ball(.10, mat('#3a3f8a', .3, 0, .1, 14, c2='#5a62b4', mix=5, coat=.3), at=q) for q in ((.92, .52, .24), (1.08, .34, .24), (.98, -.70, .24))]

# ---------- ชุดห้า: จานแรกของเกม ----------
@dish(48)
def friedeggs():
    random.seed(71); plate(1.6); friedegg((-.34, .16, .16), 1.55, (3, -3, 20), crisp=1); friedegg((.52, -.30, .27), 1.35, (-4, 5, 200), crisp=1)
    scatter(46, lambda: (lambda a, q: (math.cos(a) * q, math.sin(a) * q, .40))(U(0, 6.28), .8 * math.sqrt(random.random())), mat('#1c120c', .5), (.014, .012, .010))
    herbs(16, .85, .42); basil((.70, .74, .30), (0, -14, 60), 1.0, ('#3f8f22', '#8ccf4a')); basil((.92, .56, .28), (0, -12, 10), .8, ('#3f8f22', '#8ccf4a'))
    wedge((-1.04, -.62, .30), (72, 0, 30), .95); wedge((-.72, -.92, .30), (72, 0, -20), .9)
def drumstick(at, rot, s, k): # น่องไก่ทอด แป้งเกล็ดกรอบ ปลายกระดูกโผล่
    g = ramp([(.24, '#7a3408'), (.40, '#c4701a'), (.58, '#e9a23c'), (.78, '#f9d488')], 3.2, .34, .9, 20, coat=.5, sss=.1)
    def d(x, y, z): return (1 - .62 * sm(-.15, .95, x)) * (1 + .13 * N(x * 3 + k, y * 3, z * 3) + .09 * abs(N(x * 8 + k, y * 8, z * 8)) + .05 * N(x * 17 + k, y * 17, z * 17)) if x > -.98 else 1
    b = blob((.78, .50, .46), g, lambda x, y, z: d(x, y, z) if x < .2 else d(x, y, z) + .62 * sm(-.15, .95, x) * abs(x), None, n=54)
    bone = mat('#f3e6cc', .35, 0, .1, 12, coat=.5, sss=.3)
    return grp([b, cyl(.085, .42, bone, at=(.86, 0, 0), rot=(0, 90, 0), bev=.02), ball(.115, bone, at=(1.07, .06, 0)), ball(.115, bone, at=(1.07, -.06, 0))], at=at, rot=rot, scale=s)
@dish(46)
def friedchicken():
    random.seed(72); plate(1.6); grp([grid(lambda u, v: ((u - .5) * 2.1, (v - .5) * 1.9, .02 * N(u * 4, v * 4) + .10 * (abs(u - .5) * 2) ** 6), 30, 30, paper('#f7efdf'), thick=.01)], at=(-.04, .08, .15), rot=(0, 0, 9))
    for i, (x, y, z, a, t) in enumerate(((-.46, .52, .52, 28, 6), (-.42, -.34, .54, -22, 4), (.10, .10, .98, 8, -8))): drumstick((x, y, z), (U(-20, 20), t, a), .98, i * 13)
    cup((1.02, -.72, .12), mat('#d02a10', .06, 0, .1, 10, c2='#ee5a20', mix=4, coat=1), '#f8dc9a', .32)
    cabbage((-1.10, .10, .22), (0, -12, 180), .8); cabbage((-1.02, -.84, .22), (0, -12, 215), .8); lime((.98, .86, .30), (0, 0, 30), .28); scatter(40, lambda: (U(-.9, .8), U(-.8, .9), .20), g_ := ramp([(.35, '#b9681a'), (.6, '#f4c25a')], 9, .35, .5, 30, coat=.4), (.03, .022, .016))

if __name__ == '__main__':
    A = sys.argv[1:]; names = []
    for a in A:
        if a.startswith('out='): K.OUT = a[4:]
        elif a.startswith('spp='): K.SPP = int(a[4:])
        elif a.startswith('size='): K.SIZE = int(a[5:])
        else: names.append(a)
    os.makedirs(K.OUT, exist_ok=True); sys.stdout.flush(); fd = os.dup(1); os.dup2(os.open(os.devnull, os.O_WRONLY), 1)
    for n in names or DISH:
        try: K.shoot('dish_' + n); os.replace(os.path.join(K.OUT, 'dish_' + n + '.webp'), os.path.join(K.OUT, n + '.webp')); os.write(fd, (n + '\n').encode())
        except Exception: import traceback; traceback.print_exc()
