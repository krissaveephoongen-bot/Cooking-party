# ปั้นและเรนเดอร์ไอคอนสมจริงของเกมด้วย Blender Cycles เป็นภาพพื้นใส
#   python -m pip install bpy pillow      แล้ว      python tools/icons3d.py [out=art/ui/ico] [spp=160] ชื่อ ...   (ไม่ใส่ชื่อ = ทุกชิ้น)
# หน่วยราว 2 ต่อชิ้น  แกน X ขวา Z ขึ้น กล้องมองจาก -Y  กล้องจัดกรอบให้เอง
import sys, os, math, random, warnings
import bpy
warnings.filterwarnings('ignore')
from mathutils import Vector, Matrix, Euler, noise
PI = math.pi; rad = math.radians
OUT, SPP, SIZE = 'art/ui/ico', 160, 256
MATS = {}

def lin(h):
    h = h.lstrip('#'); return tuple(((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))) + (1,)

def mat(color, rough=.4, metal=0, bump=0, scale=30, stretch=(1, 1, 1), c2=None, mix=6, coat=0, trans=0, sss=0, glow=0, sheen=0, ior=1.5, wood=False, alpha=1):
    key = str((color, rough, metal, bump, scale, stretch, c2, mix, coat, trans, sss, glow, sheen, wood, alpha))
    if key in MATS: return MATS[key]
    m = bpy.data.materials.new('m'); m.use_nodes = True; N, K = m.node_tree.nodes, m.node_tree.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    def put(k, v): b.inputs[k].default_value = v
    put('Base Color', lin(color)); put('Roughness', rough); put('Metallic', metal); put('IOR', ior); put('Coat Weight', coat); put('Coat Roughness', .08); put('Transmission Weight', trans); put('Alpha', alpha)
    put('Subsurface Weight', sss); put('Subsurface Radius', (.12, .05, .03)); put('Sheen Weight', sheen); put('Sheen Roughness', .5)
    if glow: put('Emission Color', lin(color)); put('Emission Strength', glow)
    co = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; K.new(co.outputs['Object'], mp.inputs['Vector'])
    def nz(s, d=6):
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = s; n.inputs['Detail'].default_value = d; K.new(mp.outputs['Vector'], n.inputs['Vector']); return n.outputs['Fac']
    if c2:
        r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .35, .65; r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = lin(color), lin(c2)
        if wood:
            w = N.new('ShaderNodeTexWave'); w.bands_direction = 'Z'; w.inputs['Scale'].default_value = mix; w.inputs['Distortion'].default_value = 3.5; w.inputs['Detail'].default_value = 4; K.new(mp.outputs['Vector'], w.inputs['Vector']); K.new(w.outputs['Fac'], r.inputs['Fac']); r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .1, .95
        else: K.new(nz(mix), r.inputs['Fac'])
        K.new(r.outputs['Color'], b.inputs['Base Color'])
        if glow: K.new(r.outputs['Color'], b.inputs['Emission Color'])
    if bump:
        u = N.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .02; K.new(nz(scale), u.inputs['Height']); K.new(u.outputs['Normal'], b.inputs['Normal'])
    MATS[key] = m; return m

# วัสดุที่ใช้ซ้ำ
steel = lambda r=.22, c='#d9dde2': mat(c, r, 1, .1, 9, (1, 9, 40))
iron = lambda c='#2b2e33', r=.42: mat(c, r, .75, .25, 90)
gold = lambda r=.2: mat('#ffb21c', r, .72, .03, 14, coat=.6)
porc = lambda c='#e9e3d8': mat(c, .22, 0, .02, 6, coat=.5, sss=.05)
wood = lambda a='#8a4f26', b='#c98a4d', s=(1, 1, 1): mat(a, .42, 0, .25, 24, s, b, 3, coat=.25, wood=True)
paper = lambda c='#fbf3e2': mat(c, .85, 0, .12, 60, sss=.05)
enamel = lambda c: mat(c, .22, 0, .02, 8, coat=1)
cloth = lambda c: mat(c, .9, 0, .5, 160, sheen=.5)
glass = lambda c='#ffffff', a=.24: mat('#8fb3c4', .03, 0, 0, coat=1, alpha=a * .55)

def link(me, m, at=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), bev=0, sub=0, flat=False, ang=40):
    o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o); o.location, o.rotation_euler, o.scale = at, [rad(a) for a in rot], scale if hasattr(scale, '__len__') else (scale,) * 3
    if m: me.materials.append(m)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width, b.segments, b.limit_method, b.angle_limit = bev, 4, 'ANGLE', rad(35)
    if sub: s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    if me.__class__.__name__ == 'Mesh' and not flat:
        for p in me.polygons: p.use_smooth = True
        if not sub:
            for e in me.edges: pass
            bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=rad(ang))
    return o

def mesh(v, f, m, **k): me = bpy.data.meshes.new('m'); me.from_pydata(v, [], f); me.validate(); me.update(); return link(me, m, **k)

def lathe(P, m, seg=96, wob=None, **k): # P = [(รัศมี, สูง)] เดินจากล่างนอกขึ้นไป; wob(a, r, z) → รัศมีใหม่
    v, f = [], []
    for r, z in P:
        for i in range(seg):
            a = i / seg * 2 * PI; q = wob(a, r, z) if wob else r; v.append((math.cos(a) * q, math.sin(a) * q, z))
    for j in range(len(P) - 1):
        for i in range(seg): f.append((j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i))
    if P[0][0] > 1e-4: f.append(tuple(range(seg))[::-1])
    if P[-1][0] > 1e-4: f.append(tuple((len(P) - 1) * seg + i for i in range(seg)))
    o = mesh(v, f, m, **k)
    return o

def box(x, y, z, m, at=(0, 0, 0), rot=(0, 0, 0), bev=.04, **k):
    x, y, z = x / 2, y / 2, z / 2; v = [(a, b, c) for a in (-x, x) for b in (-y, y) for c in (-z, z)]
    return mesh(v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, at=at, rot=rot, bev=bev, **k)
cyl = lambda r, h, m, r2=None, **k: lathe([(r, -h / 2), (r if r2 is None else r2, h / 2)], m, **{'bev': .03, **k})
def ball(r, m, at=(0, 0, 0), scale=1, **k):
    n = 24; return lathe([(max(1e-5, math.sin(i / n * PI)) * r, -math.cos(i / n * PI) * r) for i in range(n + 1)], m, seg=48, at=at, scale=scale, **k)
def torus(R, r, m, seg=96, **k):
    v, f, n = [], [], 20
    for i in range(seg):
        for j in range(n): a, b = i / seg * 2 * PI, j / n * 2 * PI; v.append(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b)))
    for i in range(seg):
        for j in range(n): f.append((i * n + j, (i + 1) % seg * n + j, (i + 1) % seg * n + (j + 1) % n, i * n + (j + 1) % n))
    return mesh(v, f, m, **k)
def tube(P, r, m, closed=False, smooth=True, taper=None, **k):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 6; c.resolution_u = 16; c.use_fill_caps = True
    s = c.splines.new('BEZIER' if smooth else 'POLY'); T = s.bezier_points if smooth else s.points; T.add(len(P) - 1); s.use_cyclic_u = closed
    for i, (q, p) in enumerate(zip(T, P)):
        if smooth: q.co = p; q.handle_left_type = q.handle_right_type = 'AUTO'
        else: q.co = (*p, 1)
        if taper: q.radius = taper[i]
    return link(c, m, **k)
def cut(shapes, depth, m, bev=.03, smooth=False, at=(0, 0, 0), rot=(0, 0, 0), **k): # รูปแบน (x,z) หนา depth ในแนว Y  shapes[1:] = รู
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = max(0, depth / 2 - bev); c.bevel_depth = bev; c.offset = -bev; c.bevel_resolution = 5; c.resolution_u = 20
    for P in shapes:
        s = c.splines.new('BEZIER' if smooth else 'POLY'); T = s.bezier_points if smooth else s.points; T.add(len(P) - 1); s.use_cyclic_u = True
        for q, p in zip(T, P):
            if smooth: q.co = (*p, 0); q.handle_left_type = q.handle_right_type = 'AUTO'
            else: q.co = (*p, 0, 1)
    return grp([link(c, m, rot=(90, 0, 0), **k)], at=at, rot=rot)
def text(s, size, m, depth=.05, at=(0, 0, 0), rot=(0, 0, 0)):
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = size; c.extrude = depth / 2; c.bevel_depth = .012; c.offset = .02; c.align_x = 'CENTER'; c.align_y = 'CENTER'; return grp([link(c, m, rot=(90, 0, 0))], at=at, rot=rot)
def grp(L, at=(0, 0, 0), rot=(0, 0, 0), scale=1):
    e = bpy.data.objects.new('g', None); bpy.context.scene.collection.objects.link(e)
    for o in L: o.parent = e
    e.location, e.rotation_euler, e.scale = at, [rad(a) for a in rot], (scale,) * 3; return e
def puff(outline, m, thick=.12, press=2.2, shrink=-.12, frames=24, vox=.045, **k): # ผ้าสองหน้าเย็บขอบแล้วเป่าลม ได้รอยย่นจริง
    from mathutils.geometry import tessellate_polygon
    n = len(outline); v = [(x, -thick / 2, z) for x, z in outline] + [(x, thick / 2, z) for x, z in outline]; T = tessellate_polygon([[Vector((x, z, 0)) for x, z in outline]])
    o = mesh(v, [t for t in T] + [tuple(i + n for i in t[::-1]) for t in T] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], m, flat=True)
    dg = bpy.context.evaluated_depsgraph_get; bpy.context.view_layer.objects.active = o; o.data.remesh_voxel_size = vox; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.voxel_remesh()
    c = o.modifiers.new('c', 'CLOTH'); s = c.settings; s.use_pressure = True; s.uniform_pressure_force = press; s.shrink_min = shrink; s.effector_weights.gravity = 0; s.quality = 6; s.mass = .25; s.tension_stiffness = s.compression_stiffness = 12; s.bending_stiffness = .25
    sc = bpy.context.scene
    for i in range(1, frames + 1): sc.frame_set(i)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg())); bpy.data.objects.remove(o); sc.frame_set(1); return link(me, None, sub=1, **k)

arc = lambda r, a, b, n=16, x=0, z=0: [(x + math.cos(rad(a + (b - a) * i / n)) * r, z + math.sin(rad(a + (b - a) * i / n)) * r) for i in range(n + 1)]
def rrect(w, h, r, x=0, z=0): return [p for cx, cz, a in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for p in arc(r, a, a + 90, 8, x + cx * (w / 2 - r), z + cz * (h / 2 - r))]
starP = lambda r, k=.5, n=5: [(math.sin(i * PI / n) * (r if i % 2 == 0 else r * k), math.cos(i * PI / n) * (r if i % 2 == 0 else r * k)) for i in range(2 * n)]
wavy = lambda amp, f, seed=0: (lambda a, r, z: r * (1 + amp * noise.noise(Vector((math.cos(a) * f, math.sin(a) * f, seed)))))

ICON = {}
def icon(pitch=12, yaw=0, lens=85):
    def d(f): ICON[f.__name__] = (f, pitch, yaw, lens); return f
    return d

@icon(4, 0)
def knife(): # มีดเชฟ: ใบกว้าง สันตรง ท้องโค้งขึ้นหาปลายแหลม โบลสเตอร์ ด้ามดำมีหมุดสามตัว
    n, top, bot, W, L = 60, [], [], .075, 1.95
    for i in range(n + 1):
        t = i / n; x = -L * t; top.append((x, .40 - .26 * t ** 2.6)); bot.append((x, -.46 + .60 * max(0, (t - .22) / .78) ** 2.3))
    v, f = [], []
    for i in range(n + 1):
        (x, a), (_, b) = top[i], bot[i]; b = min(b, a - .002); h = a - b; w = W * (1 - .75 * i / n); e = min(.075, h * .3)
        v += [(x, -w * .72, a), (x, -w, a - h * .06), (x, -w * .42, b + e), (x, 0, b), (x, w * .42, b + e), (x, w, a - h * .06), (x, w * .72, a)]
    for i in range(n):
        for j in range(7): f.append((i * 7 + j, i * 7 + (j + 1) % 7, (i + 1) * 7 + (j + 1) % 7, (i + 1) * 7 + j))
    f.append(tuple(range(6, -1, -1))); B = mesh(v, f, mat('#ccd2d9', .2, 1, .16, 7, (.6, 1, 60)), ang=12); B.data.materials.append(mat('#f4f7fa', .1, 1))
    for i in range(n):
        for j in (2, 3): B.data.polygons[i * 7 + j].material_index = 1
    bol = cut([[(-.03, .40), (.10, .36), (.20, .26), (.20, -.14), (.10, -.22), (.03, -.46), (-.03, -.46)]], .17, steel(.16), .045)
    H = [(.17, .20), (.45, .215), (.80, .20), (1.15, .205), (1.42, .19), (1.52, .10), (1.54, -.05), (1.50, -.17), (1.38, -.21), (1.20, -.15), (.90, -.095), (.55, -.115), (.32, -.12), (.17, -.10)]
    H = [(.17 + (x - .17) * .92, .05 + (z - .05) * 1.32) for x, z in H]
    blk = mat('#17171a', .34, 0, .12, 50, coat=.5)
    s1, s2 = cut([H], .16, blk, .07, True, at=(0, -.09, 0)), cut([H], .16, blk, .07, True, at=(0, .09, 0)); tang = cut([H], .05, steel(.2), .004, True)
    R = [cyl(.066, .40, steel(.12), at=(x, 0, .045), rot=(90, 0, 0), bev=.012) for x in (.42, .80, 1.16)]
    return grp([B, bol, s1, s2, tang] + R, rot=(0, 40, 0))

# ---------- ของบนปุ่มลงมือ ----------
def egg(at=(0, 0, 0), s=1):
    w = lathe([(.60, 0), (.64, .02), (.60, .05), (.44, .065), (.30, .10), (0.0001, .13)], mat('#fffdf7', .22, 0, .15, 9, coat=.6, sss=.3), wob=wavy(.22, 1.3, 3), sub=1); y = ball(.24, mat('#ffa514', .12, 0, coat=1, sss=.25), at=(.04, -.02, .10), scale=(1, 1, .62)); return grp([w, y], at=at, scale=s)
def pan_(r=1): return [lathe([(r * .80, 0), (r * .84, .02), (r, .24), (r * 1.02, .25), (r * 1.01, .27), (r * .97, .25), (r * .82, .05), (r * .78, .04), (.0001, .04)], mat('#26282c', .34, .5, .2, 80), bev=.008), lathe([(r * .79, -.02), (r * .82, 0), (r * .82, .02)], steel())]
@icon(48, 0)
def pan():
    P = pan_(); h = [tube([(.93, 0, .20), (1.08, 0, .27), (1.24, 0, .30)], .07, steel(.2)), tube([(1.18, 0, .28), (1.42, 0, .33), (1.72, 0, .34)], .13, mat('#1b1b1e', .38, 0, .1, 40, coat=.4), taper=[.8, 1.1, .95])] + [cyl(.03, .02, steel(), at=(.99 - .13, y, .2), rot=(0, 90, 0)) for y in (-.07, .07)]
    leaf = [ball(.05, mat('#3f8f2e', .5), at=(x, y, .07), scale=(1.4, .6, .3), rot=(0, 0, a)) for x, y, a in ((-.5, .4, 20), (.55, -.35, 70), (-.35, -.55, 130), (.45, .5, 10))]
    grp(P + h + leaf + [egg((-.02, 0, .05), .98)], rot=(0, 0, -42))
def mitt_(c): # ถุงมือกันร้อน
    O = [(-.52, -.95), (.50, -.95), (.52, -.35), (.60, .10), (.58, .62), (.40, .98), (.02, 1.08), (-.34, .95), (-.52, .60), (-.54, .28), (-.70, .46), (-.92, .52), (-1.04, .36), (-.96, .12), (-.76, -.14), (-.58, -.40)]
    P = []
    for i, p in enumerate(O): # ไล่โค้งเรียบ
        a, b, c_, d = O[i - 1], p, O[(i + 1) % len(O)], O[(i + 2) % len(O)]
        for k in range(6): t = k / 6; P.append(tuple(.5 * (2 * b[j] + (c_[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c_[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c_[j] + d[j]) * t ** 3) for j in (0, 1)))
    return puff(P, cloth(c), .2, 3.2, -.10)
@icon(6, 0)
def grab():
    m = mitt_('#ffb52e'); cuff = lathe([(.60, -.17), (.62, 0), (.60, .17), (.52, .17), (.52, -.17)], cloth('#f7efe0'), at=(0, 0, -.98), scale=(1, .62, 1), bev=.05); loop = tube([(.45, 0, -1.12), (.62, 0, -1.30), (.80, 0, -1.22), (.60, 0, -1.0)], .035, cloth('#f7efe0'))
    grp([m, cuff, loop], rot=(0, 10, 0))
def plate_(r=1, at=(0, 0, 0), c='#e9e3d8', rim='#3d63c9'):
    L = [lathe([(r * .52, 0), (r * .55, .03), (r * .72, .06), (r * .98, .17), (r, .19), (r * .98, .20), (r * .72, .10), (r * .66, .075), (.0001, .07)], porc(c))]
    if rim: L.append(torus(r * .93, .012 * r, enamel(rim), at=(0, 0, .183), scale=(1, 1, .5)))
    return grp(L, at=at)
arrow = lambda c, w=.2, d=.24, m=None, **k: cut([[(-w, .75), (w, .75), (w, .05), (w * 2.35, .05), (0, -.62), (-w * 2.35, .05), (-w, .05)]], d, m or enamel(c), .05, **k)
@icon(26, 0)
def put(): plate_(1.05); arrow('#ffb31a', .22, .26, at=(0, 0, 1.0))
bolt = [(.18, 1.1), (-.62, -.12), (-.08, -.12), (-.30, -1.1), (.62, .24), (.08, .24), (.42, 1.1)]
@icon(4, 16)
def dash(): cut([bolt], .34, mat('#ffbe1c', .16, .35, .03, 10, coat=1), .08, rot=(0, 6, 0))
def tomato_(at=(0, 0, 0), s=1, rot=(0, 0, 0)):
    b = lathe([(max(.0001, math.sin(t) * .86 * (1 - .06 * math.cos(t))), -math.cos(t) * .72 - (.16 * max(0, 1 - math.sin(t) * 2.2) if t > 1.6 else 0)) for t in [i / 30 * PI for i in range(31)]], mat('#d8230f', .14, 0, .05, 12, c2='#e63a18', mix=2, coat=1, sss=.1), wob=lambda a, r, z: r * (1 + .025 * math.cos(5 * a) * (1 if z > -.2 else .4)))
    g = mat('#3f7a26', .55, 0, .3, 30); L = [mesh([(0, -.05, .56), (0, .05, .56), (.25, .10, .63), (.25, -.10, .63), (.55, .05, .60), (.55, -.05, .60), (.72, 0, .48)], [(0, 3, 2, 1), (3, 5, 4, 2), (5, 6, 4)], g, rot=(0, 0, k * 72 + 8), sub=2) for k in range(5)]
    for o in L: q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .02
    return grp([b, tube([(0, 0, .54), (.02, 0, .72), (.10, 0, .86)], .05, g, taper=[1.3, .9, 1.1])] + L, at=at, rot=rot, scale=s)
@icon(12, 0)
def throw():
    tomato_((.35, 0, .35), .95, (18, 28, 0))
    for x, z, l, r in ((-.42, .02, .75, .05), (-.18, -.36, .95, .065), (.12, -.62, .7, .05)): tube([(x, .1, z), (x - l * .45, .1, z - l * .42), (x - l * .85, .1, z - l * .95)], r, mat('#ffd9a8', .5, 0, glow=.35), taper=[1, .7, .1])
# ---------- เมนูและหน้าจอ ----------
@icon(8, 0)
def view(): # มุมกล้อง: ดวงตากับลูกศรวนรอบ (รูปกล้องถ่ายรูปทำให้คนนึกว่าปุ่มถ่ายหน้าจอ)
    lens = lambda w, h, n=40: [(w * math.cos(t), h * math.copysign(abs(math.sin(t)) ** 1.35, math.sin(t))) for t in (i / n * 2 * PI for i in range(n))]
    cut([lens(1.0, .66)], .20, mat('#2b2230', .3, 0, coat=1), .06, at=(0, 0, 0)); cut([lens(.84, .52)], .16, mat('#fffdf8', .2, 0, coat=1), .05, at=(0, -.10, 0))
    cyl(.40, .10, enamel('#0f7f86'), at=(0, -.20, 0), rot=(90, 0, 0)); cyl(.31, .06, enamel('#25bcb4'), at=(0, -.25, 0), rot=(90, 0, 0)); cyl(.19, .06, mat('#15131a', .15, coat=1), at=(0, -.29, 0), rot=(90, 0, 0)); ball(.085, mat('#ffffff', .1, glow=.6), at=(.13, -.33, .14))
    for k in (0, 180):
        A = [math.radians(k + 24 + i * 108 / 30) for i in range(31)]; e = math.radians(k + 132); f = math.radians(k + 166); R = 1.24; q = lambda r, t: (r * math.cos(t), r * math.sin(t))
        cut([[q(R + .13, t) for t in A] + [q(R + .34, e), q(R - .02, f), q(R - .34, e)] + [q(R - .13, t) for t in A[::-1]]], .26, mat('#ffa81c', .2, .2, .02, 9, coat=1), .06)
@icon(12, 0)
def cup():
    g = gold(.14); lathe([(.10, -.42), (.20, -.36), (.50, -.10), (.68, .30), (.74, .80), (.78, .84), (.74, .86), (.69, .80), (.62, .32), (.45, -.04), (.0001, -.28)], g); lathe([(.36, -.86), (.34, -.80), (.14, -.70), (.09, -.58), (.14, -.50), (.10, -.42)], g); torus(.13, .04, g, at=(0, 0, -.55))
    for q in (-1, 1): tube([(q * .70, 0, .62), (q * 1.02, 0, .66), (q * 1.06, 0, .30), (q * .80, 0, .02), (q * .52, 0, -.04)], .055, g, taper=[1, 1.2, 1.1, .9, .8])
    lathe([(.46, -1.18), (.46, -1.14), (.40, -.90), (.38, -.86)], wood('#4b2413', '#80401f'), bev=.03); box(.42, .02, .13, gold(.25), at=(0, -.445, -1.02), bev=.008, rot=(-12, 0, 0)); cut([starP(.33)], .08, mat('#fff0b8', .15, 1), .025, at=(0, -.70, .40), rot=(-10, 0, 0))
@icon(14, 24)
def page(): # ตำราอาหารปกแข็ง
    c = mat('#b3261c', .55, 0, .35, 140, coat=.15); box(1.5, .30, 2.0, paper('#f3e7cd'), at=(.04, 0, 0), bev=.01)
    for i in range(9): box(1.47, .004, 1.985, mat('#c9b48c', .9), at=(.075, -.12 + i * .03, 0), bev=0)
    box(1.62, .06, 2.14, c, at=(.02, -.18, 0), bev=.025); box(1.62, .06, 2.14, c, at=(.02, .18, 0), bev=.025); tube([(-.80, -.17, 0), (-.90, 0, 0), (-.80, .17, 0)], .03, c, scale=(1, 1, 1)); box(.10, .40, 2.14, c, at=(-.80, 0, 0), bev=.045)
    g = gold(.28); y = -.215; cut([rrect(1.36, 1.88, .08), rrect(1.30, 1.82, .06)], .012, g, .003, at=(.08, y, 0))
    F = [cut([[(-.035, -.55), (.035, -.55), (.03, .1), (-.03, .1)]], .03, g, .008), cut([rrect(.21, .16, .07, 0, .13)], .03, g, .008)] + [cut([rrect(.035, .36, .015, x, .32)], .03, g, .006) for x in (-.085, -.028, .028, .085)]
    S = [cut([[(-.035, -.55), (.035, -.55), (.03, .1), (-.03, .1)]], .03, g, .008), ball(.16, g, at=(0, 0, .28), scale=(.85, .12, 1.4))]; grp(F, at=(-.16, y, 0)); grp(S, at=(.34, y, 0)); tube([(.45, 0, -1.0), (.47, -.03, -1.2), (.44, 0, -1.34)], .045, cloth('#ffcb2e'), scale=(1, .4, 1))
@icon(8, -20)
def lock():
    b = mat('#e0a030', .24, 1, .12, 10, (30, 1, 1)); box(1.44, .56, 1.12, b, bev=.13); tube([(-.46, 0, .45), (-.46, 0, .92), (-.33, 0, 1.24), (0, 0, 1.38), (.33, 0, 1.24), (.46, 0, .92), (.46, 0, .45)], .125, steel(.12)); cyl(.27, .06, gold(.15), at=(0, -.28, .02), rot=(90, 0, 0), bev=.02)
    k = mat('#160d08', .7); cyl(.09, .05, k, at=(0, -.30, .07), rot=(90, 0, 0), bev=0); cut([[(-.045, .05), (.045, .05), (.08, -.18), (-.08, -.18)]], .05, k, .004, at=(0, -.30, 0))
    for x in (-.58, .58):
        for z in (-.42, .42): ball(.045, steel(.2), at=(x, -.275, z), scale=(1, .5, 1))
@icon(10, -24)
def hammer(): # ค้อนหงอน
    h = [box(.30, .24, 1.1, wood('#8b5a2b', '#d3a062', (2, 2, .35)), at=(0, 0, -.1), bev=.10), tube([(0, 0, .75), (0, 0, .1), (0, 0, -.7), (0, 0, -1.35)], .135, wood('#b5793e', '#dba868', (3, 3, .3)), taper=[.8, .85, 1.15, 1.2], scale=(1, .8, 1))]; h.pop(0).hide_render = True
    s = mat('#8e959e', .25, 1, .15, 14); H = [cyl(.26, .34, s, at=(-.66, 0, .92), rot=(0, 90, 0), bev=.05), cyl(.17, .4, s, at=(-.35, 0, .92), rot=(0, 90, 0)), box(.44, .40, .42, s, at=(0, 0, .92), bev=.08)]
    for y in (-.09, .09): H.append(tube([(.15, y, .96), (.50, y * 1.2, .98), (.80, y * 1.6, .86), (1.02, y * 1.9, .62)], .11, s, taper=[1.5, 1.2, .8, .2]))
    grp(h + H, rot=(0, 32, 0))
@icon(10, -18)
def gear():
    n = 8; P = []
    for i in range(n):
        for d, r in ((-.31, .78), (-.22, 1.08), (.22, 1.08), (.31, .78)): a = (i + d) / n * 2 * PI; P.append((math.sin(a) * r, math.cos(a) * r))
    cut([P, arc(.30, 0, 360, 40)[:-1]], .46, mat('#8fa3b8', .26, .8, .08, 12, coat=.5), .075); torus(.55, .035, steel(.15), at=(0, -.23, 0), rot=(90, 0, 0)); lathe([(.31, -.24), (.40, -.24), (.40, .24), (.31, .24), (.31, -.24)], gold(.2), rot=(90, 0, 0), bev=.02); cyl(.33, .3, mat('#5a2f12', .4, .3), rot=(90, 0, 0))
    for i in range(6): a = i / 6 * 2 * PI; cyl(.055, .06, steel(.1), at=(math.sin(a) * .68, -.235, math.cos(a) * .68), rot=(90, 0, 0), bev=.015)
@icon(26, 32)
def dice():
    def die(at, rot, s=1, up=5):
        w = mat('#fbf6ea', .16, 0, coat=1, sss=.15); r = mat('#cf2318', .3); L = [box(1, 1, 1, w, bev=.13)]; D = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 5: [(-1, -1), (1, 1), (-1, 1), (1, -1), (0, 0)], 6: [(-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1)]}
        for a, b in D[up]: L.append(ball(.105, r, at=(a * .25, b * .25, .485), scale=(1, 1, .25)))
        for a, b in D[3 if up != 3 else 1]: L.append(ball(.105, r, at=(a * .25, -.485, b * .25), scale=(1, .25, 1)))
        for a, b in D[6 if up != 6 else 2]: L += [ball(.105, r, at=(q * .485, a * .25, b * .25), scale=(.25, 1, 1)) for q in (-1, 1)]
        return grp(L, at=at, rot=rot, scale=s)
    die((-.30, 0, 0), (0, 0, 8)); die((.72, .35, -.10), (0, 0, 52), .8, 6)
def sheet(at, c, lines=4, rot=(0, 0, 0), clip=False, star=False):
    L = [box(1.3, .03, 1.7, paper(c), bev=.012)] + [box(w, .008, .045, mat('#7b6a58', .8), at=(-.45 + w / 2, -.018, (.42 if not star else -.15) - i * .24), bev=0) for i, w in enumerate((.9, .9, .75, .55)[:lines])]
    return grp(L, at=at, rot=rot)
@icon(8, -18)
def copy(): sheet((-.24, .2, .22), '#9cc7ee', 0, (0, -6, 0)); sheet((.22, -.05, -.12), '#fffaf0', 4, (0, 4, 0))
@icon(8, -20)
def exit(): # ประตูไม้เปิดอยู่ มีลูกศรออก
    w = wood('#7a431f', '#b87840', (1.5, 1.5, .4)); f = wood('#5b3017', '#8a5128', (1.5, 1.5, .4)); box(.16, .3, 2.3, f, at=(-.75, 0, 0)); box(.16, .3, 2.3, f, at=(.53, 0, 0)); box(1.44, .3, .16, f, at=(-.11, 0, 1.15)); box(1.2, .05, 2.2, mat('#ffe9b0', .8, glow=.9), at=(-.11, .12, 0), bev=0)
    D = [box(1.14, .1, 2.18, w, at=(.57, 0, 0), bev=.02)] + [box(.42, .06, h, f, at=(x, -.04, z), bev=.03) for x in (.31, .83) for z, h in ((.52, .8), (-.50, .92))] + [ball(.075, gold(.15), at=(1.03, -.12, .02))]; grp(D, at=(-.67, -.12, 0), rot=(0, 0, -52)); arrow('#d62f22', .17, .2, at=(.75, -.55, -.15), rot=(0, -90, 0))
@icon(20, 32)
def home():
    box(1.4, 1.2, 1.0, mat('#f6e7c9', .8, 0, .3, 40), at=(0, 0, -.35), bev=.02); r = mat('#c2412b', .5, 0, .2, 30, c2='#a8321f', mix=9)
    mesh([(-.7, -.6, .15), (.7, -.6, .15), (0, -.6, .82), (-.7, .6, .15), (.7, .6, .15), (0, .6, .82)], [(0, 1, 2), (4, 3, 5), (0, 2, 5, 3), (1, 4, 5, 2)], mat('#f6e7c9', .8, 0, .3, 40), flat=True)
    for q in (-1, 1): # กระเบื้องเป็นแถว
        for i in range(6):
            t = i / 6; grp([cyl(.115, .21, r, r2=.095, at=(0, -.62 + j * .177, 0), rot=(90, 0, 90), scale=(1, .35, 1), seg=20, bev=.01) for j in range(8)], at=(q * (.87 - t * .80), 0, .06 + t * .80), rot=(0, q * 44, 0 if q > 0 else 0))
    cyl(.07, 1.45, r, at=(0, 0, .90), rot=(90, 0, 0)); box(.24, .24, .6, mat('#a35a3c', .8, 0, .4, 30), at=(.42, .25, .85)); box(.32, .32, .08, mat('#e8dcc4', .7), at=(.42, .25, 1.16)); w = wood('#6b3a1c', '#a56a38', (1.5, 1.5, .5)); box(.40, .06, .68, w, at=(-.02, -.62, -.50), bev=.03); ball(.035, gold(), at=(.12, -.67, -.5))
    for x in (-.45, .43): box(.28, .05, .32, enamel('#ffffff'), at=(x, -.605, -.25)); box(.22, .06, .26, mat('#ffd98a', .1, glow=.7), at=(x, -.61, -.25), bev=.005)
    box(.05, .30, .34, enamel('#ffffff'), at=(.70, 0, -.25)); box(.06, .24, .28, mat('#ffd98a', .1, glow=.7), at=(.705, 0, -.25), bev=.005); box(1.9, 1.7, .08, mat('#5fa03a', .9, 0, .6, 30), at=(0, 0, -.88), bev=.03)
@icon(14, 22)
def shop(): # หน้าร้านกันสาดลายทาง
    w = mat('#f3dfb8', .8, 0, .3, 40); box(1.9, 1.1, 1.7, w, bev=.04); box(2.05, 1.2, .14, wood(), at=(0, 0, .88), bev=.03); box(2.15, 1.6, .10, mat('#a9998a', .9, 0, .5, 30), at=(0, -.12, -.88), bev=.03)
    for i in range(8): # ผ้าใบทีละแถบ ชายโค้ง
        c = cloth('#d3261a' if i % 2 == 0 else '#fff6e6'); x = -.98 + i * .28; P = [(-.53, .66), (-.80, .56), (-1.02, .38), (-1.08, .30), (-1.08, .10)]; v = [(x + a - .14, y, z - (.05 * math.sin(k * PI / 6) if j == 4 else 0)) for j, (y, z) in enumerate(P) for k, a in enumerate([q * .28 / 6 for q in range(7)])]
        o = mesh(v, [(j * 7 + k, j * 7 + k + 1, j * 7 + k + 8, j * 7 + k + 7) for j in range(4) for k in range(6)], c); o.modifiers.new('t', 'SOLIDIFY').thickness = .035
    f = wood('#6b3a1c', '#a56a38', (1.5, 1.5, .5)); box(.56, .08, 1.12, f, at=(.48, -.56, -.28), bev=.03); box(.36, .06, .62, mat('#ffd98a', .2, glow=.6), at=(.48, -.59, -.10), bev=.02); ball(.04, gold(), at=(.68, -.63, -.38)); box(.98, .08, .78, f, at=(-.40, -.56, -.18), bev=.03); box(.82, .06, .62, mat('#ffe2a0', .2, glow=.6), at=(-.40, -.59, -.18), bev=.02); box(.04, .08, .62, f, at=(-.40, -.60, -.18), bev=0); box(1.06, .22, .08, f, at=(-.40, -.64, -.60), bev=.02)
    for i, q in enumerate((-.75, -.52, -.29, -.06)): ball(.11, leafm('#4f9a2b'), at=(q, -.68, -.50)); ball(.06, enamel(['#e8453a', '#ffcb2e'][i % 2]), at=(q, -.76, -.45))

@icon(4, 0)
def wear(): # เสื้อฮาวายผ้าจริง
    O = [(-.30, .80), (-.70, .68), (-1.30, .14), (-.94, -.22), (-.72, -.02), (-.72, -.90), (.72, -.90), (.72, -.02), (.94, -.22), (1.30, .14), (.70, .68), (.30, .80), (0, .56)]; P = [tuple(O[i][j] + (O[(i + 1) % 13][j] - O[i][j]) * k / 6 for j in (0, 1)) for i in range(13) for k in range(6)]
    b = puff(P, cloth('#0f9fae'), .16, .8, -.01); from mathutils.bvhtree import BVHTree; bpy.context.view_layer.update(); T = BVHTree.FromObject(b, bpy.context.evaluated_depsgraph_get())
    def on(x, z): h = T.ray_cast(Vector((x, -3, z)), Vector((0, 1, 0))); return (h[0], h[1]) if h[0] else (None, None)
    for x, z, c, s in ((-.36, .22, '#fff6e6', 1.5), (.30, -.14, '#ff6a45', 1.3), (-.38, -.42, '#ffc62e', 1.6), (.36, -.58, '#fff6e6', 1.45), (-.94, .16, '#ff6a45', 1.2), (.94, .16, '#ffc62e', 1.2)):
        h, nn = on(x, z)
        if h: g = grp([ball(.085, cloth(c), at=(math.cos(k * 1.257) * .10, math.sin(k * 1.257) * .10, 0), scale=(1, .8, .14), rot=(0, 0, k * 72)) for k in range(5)] + [ball(.04, cloth('#c2371d'), scale=(1, 1, .5), at=(0, 0, .01))], at=h, scale=s); g.rotation_euler = nn.to_track_quat('Z', 'Y').to_euler()
    h, _ = on(0, .3); y = h.y if h else -.2; [cut([[(0, .34), (q * .20, .84), (q * .44, .70), (q * .34, .30)]], .07, cloth('#0b7683'), .03, at=(0, y - .05, 0)) for q in (-1, 1)]
    for z in (.16, -.16, -.48, -.76): h, _ = on(0, z); h and ball(.05, porc('#fff1d6'), at=h, scale=(1, .5, 1))
@icon(10, 0)
def wave(): # คลื่นม้วน
    w = mat('#1d8fc4', .06, 0, .35, 7, c2='#0f5f9e', mix=2, coat=1, sss=.2); n, k = 34, 40; v, f = [], []
    P = [(-1.3, -.75), (-1.15, -.2), (-.85, .38), (-.35, .82), (.20, .92), (.62, .70), (.78, .36), (.66, .12), (.50, .20), (.46, .42), (.18, .56), (-.12, .40), (-.24, .02), (-.05, -.34), (.40, -.48), (.95, -.42), (1.35, -.52), (1.35, -.75)]
    cut([P], .9, w, .10, True); foam = mat('#ffffff', .6, 0, .6, 30, sss=.4); random.seed(4)
    for i in range(150):
        t = random.random(); a = 150 - 175 * t; x, z = -.02 + math.cos(rad(a)) * .82, .22 + math.sin(rad(a)) * .72; s = .05 + .085 * random.random() * (.5 + t); ball(s, foam, at=(x + random.uniform(-.05, .05), random.uniform(-.52, .4), z + random.uniform(-.04, .06)))
    for i in range(70): x = random.uniform(-.15, 1.3); ball(random.uniform(.03, .075), foam, at=(x, -.46 + random.uniform(-.06, .05), -.46 + random.uniform(-.05, .05)))
    for i in range(9): ball(random.uniform(.03, .06), mat('#dff4ff', .05, coat=1), at=(.9 + random.uniform(-.2, .3), -.2, .55 + random.uniform(-.2, .5)))
def hat(): # หมวกเชฟผ้า
    c = cloth('#fbfaf6'); L = [lathe([(.62, -.75), (.64, -.72), (.66, -.12), (.62, -.08)], c, bev=.02)]; f = lambda a, r, z: r * (1 + .05 * math.cos(11 * a) * max(0, min(1, (z + .1) * 2.5)) + .05 * noise.noise(Vector((math.cos(a) * 1.5, math.sin(a) * 1.5, z))))
    L.append(lathe([(.60, -.12), (.66, -.02), (.84, .18), (.98, .42), (1.0, .62), (.88, .82), (.62, .94), (.30, .98), (.0001, .96)], c, wob=f, sub=1, seg=132)); return L
@icon(10, 0)
def help(): grp(hat()); text('?', .95, enamel('#d62f22'), .16, at=(0, -1.02, .44), rot=(4, 0, 0))
def star3(m, s=1, at=(0, 0, 0), rot=(0, 0, 0)): # ดาวนูนเป็นสัน
    P = starP(1, .56); v = [(x, 0, z) for x, z in P] + [(0, -.42, 0), (0, .42, 0)]; f = [(i, (i + 1) % 10, 10) for i in range(10)] + [((i + 1) % 10, i, 11) for i in range(10)]; return grp([mesh(v, f, m, bev=.13, ang=50)], at=at, rot=rot, scale=s)
@icon(6, 14)
def star(): star3(mat('#ffb400', .2, .12, .02, 8, coat=1, sss=.1))
def coin_(m, m2, face=True):
    L = [lathe([(.93, -.10), (1, -.06), (1, .06), (.93, .10), (.84, .10), (.80, .06), (.0001, .06)], m, bev=.012, rot=(90, 0, 0))] + [cyl(.018, .2, m, at=(math.cos(i / 60 * 2 * PI) * .985, 0, math.sin(i / 60 * 2 * PI) * .985), rot=(90, 0, 0), bev=0, seg=8) for i in range(60)]
    if face: L += [grp([cut([[(-.045, -.55), (.045, -.55), (.035, .1), (-.035, .1)]], .1, m2, .02), cut([rrect(.30, .18, .08, 0, .12)], .1, m2, .02)] + [cut([rrect(.055, .40, .02, x, .34)], .1, m2, .015) for x in (-.12, -.04, .04, .12)], at=(-.24, -.09, 0)), grp([cut([[(-.045, -.55), (.045, -.55), (.035, .1), (-.035, .1)]], .1, m2, .02), ball(.2, m2, at=(0, 0, .28), scale=(.85, .3, 1.35))], at=(.28, -.09, 0))]
    return L
@icon(6, 16)
def coin(): coin_(gold(.2), gold(.12))
@icon(6, 16)
def coinoff(): coin_(mat('#b9aa94', .6, .2), None, False)
@icon(10, 18)
def stud(): # กระดุม เงินของห้องเสื้อ
    c = mat('#ff6f91', .2, 0, .02, 8, coat=1, sss=.12); lathe([(.90, -.12), (1, -.05), (1, .07), (.93, .15), (.80, .15), (.72, .07), (.0001, .05)], c, bev=.012, rot=(90, 0, 0)); d = mat('#5a1730', .6)
    for x in (-.2, .2):
        for z in (-.2, .2): cyl(.105, .05, d, at=(x, -.045, z), rot=(90, 0, 0), bev=.01)
    t = mat('#fff3d6', .8, 0, .5, 120, sheen=.4); tube([(-.2, -.02, -.2), (-.1, -.12, -.1), (.1, -.12, .1), (.2, -.02, .2)], .055, t); tube([(.2, -.02, -.2), (.1, -.16, -.1), (-.1, -.16, .1), (-.2, -.02, .2)], .055, t)
def paw_(m, s=1, at=(0, 0, 0)): # รอยอุ้งเท้านูน
    return grp([ball(.34, m, at=(0, 0, -.20), scale=(1.12, .34, .86))] + [ball(.155, m, at=(x, 0, z), rot=(0, r, 0), scale=(.86, .5, 1.12)) for x, z, r in ((-.42, .10, -24), (-.16, .36, -8), (.16, .36, 8), (.42, .10, 24))], at=at, scale=s)
def pawcoin(at=(0, 0, 0), rot=(0, 0, 0), s=1): # เหรียญที่ใช้ซื้อของ: ขอบทอง หน้าลงยาแดงเข้ม อุ้งเท้าทอง
    g = gold(.18); return grp([lathe([(.93, -.10), (1, -.06), (1, .06), (.93, .10), (.86, .10), (.82, .05), (.0001, .05)], g, bev=.012, rot=(90, 0, 0)), cyl(.81, .10, enamel('#c8283a'), at=(0, -.02, 0), rot=(90, 0, 0), bev=.01), torus(.74, .022, g, at=(0, -.08, 0), rot=(90, 0, 0)), paw_(gold(.12), 1.0, (0, -.09, 0))], at=at, rot=rot, scale=s)
@icon(6, 16)
def paw(): pawcoin()
@icon(10, 14)
def rename(): # ป้ายชื่อกับดินสอ
    cut([rrect(1.86, 1.36, .26, -.10)], .16, enamel('#3d52e0'), .05, rot=(0, 5, 0)); cut([rrect(1.56, .74, .12, -.10, -.18)], .06, mat('#fffaf0', .5), .02, at=(0, -.11, 0), rot=(0, 5, 0))
    for z, w in ((-.02, 1.15), (-.30, .72)): box(w, .04, .09, mat('#a58d74', .6), at=(-.76 + w / 2, -.16, z + .02), rot=(0, 5, 0), bev=.015)
    for x in (-.42, .30): ball(.085, gold(.15), at=(x - .1, -.10, .40), scale=(1, .6, 1))
    grp([cyl(.13, 1.05, mat('#ffbe1c', .3, coat=.6), at=(0, 0, .1), seg=6, bev=.015), cyl(.135, .14, mat('#c9cdd4', .25, .9), at=(0, 0, .68), bev=.01), cyl(.13, .20, mat('#ee7f86', .6), at=(0, 0, .84), bev=.04), lathe([(.0001, -.78), (.045, -.68), (.13, -.42)], mat('#f0cf9c', .6)), lathe([(.0001, -.80), (.045, -.69), (.0001, -.67)], mat('#2a2a30', .4))], at=(.62, -.40, -.18), rot=(0, 30, 0), scale=.98)
@icon(8, 16)
def guard(): # โล่กันดาว
    P = [(0, 1.02), (.42, .86), (.86, .80), (.84, .10), (.62, -.48), (0, -1.05)]; Q = P + [(-x, z) for x, z in P[::-1] if abs(x) > 1e-6]; k = lambda s: [(x * s, z * s) for x, z in Q]
    cut([k(1)], .26, gold(.18), .06); cut([k(.84)], .12, enamel('#1f8f86'), .04, at=(0, -.12, 0)); star3(mat('#ffc42a', .16, .3, coat=1), .50, (0, -.22, .02))
@icon(16, 18)
def pouch(): # ถุงเหรียญ
    c = mat('#b5472e', .75, 0, .25, 40, sheen=.4); lathe([(.0001, -.92), (.45, -.915)] + [(.42 + .50 * math.sin(rad(a)), -.36 - .55 * math.cos(rad(a))) for a in range(6, 120, 6)] + [(.74, .06), (.60, .22), (.44, .35), (.33, .45), (.30, .52), (.34, .62), (.44, .74), (.52, .86), (.47, .87), (.36, .74), (.24, .56), (.0001, .54)], c, wob=lambda a, r, z: r * (1 + .035 * max(0, z + .2) * math.sin(a * 14)))
    torus(.335, .055, gold(.2), at=(0, 0, .47)); pawcoin((0, -.86, -.28), (6, 0, 0), .42); pawcoin((.78, -.62, -.74), (62, 0, 18), .34); pawcoin((-.80, -.50, -.78), (74, 0, -14), .34)
@icon(12, 16)
def mail(): # ซองจดหมายครั่งแดง
    p = paper('#fff1d2'); box(2.0, .16, 1.36, p, bev=.05); cut([[(-.96, .64), (.96, .64), (.06, -.13), (-.06, -.13)]], .05, paper('#ffe2a6'), .02, at=(0, -.10, 0)); w = mat('#d62a22', .3, 0, .2, 12, coat=.6, sss=.1)
    lathe([(.25, -.05), (.29, 0), (.27, .05), (.21, .055), (.20, .035), (.0001, .03)], w, wob=lambda a, r, z: r * (1 + .05 * math.sin(a * 5 + 1)), rot=(90, 0, 0), at=(0, -.17, -.10)); star3(w, .12, at=(0, -.215, -.10))
@icon(20, 26)
def gift(): # กล่องของขวัญ
    r = enamel('#3d52e0'); g = gold(.25); box(1.4, 1.4, 1.0, r, at=(0, 0, -.35), bev=.05); box(1.56, 1.56, .30, r, at=(0, 0, .28), bev=.05); box(.26, 1.44, 1.02, g, at=(0, 0, -.35), bev=.02); box(1.44, .26, 1.02, g, at=(0, 0, -.35), bev=.02); box(.27, 1.60, .32, g, at=(0, 0, .28), bev=.02); box(1.60, .27, .32, g, at=(0, 0, .28), bev=.02)
    for q in (-1, 1): tube([(0, 0, .44), (q * .30, 0, .82), (q * .62, 0, .84), (q * .58, 0, .56), (0, 0, .46)], .085, g)
    ball(.13, g, at=(0, 0, .50))
# ---------- วิธีทำอาหาร ----------
def pot_(c, r=.95, h=.95, soup=None, m=None): # หม้อก้นหนา ขอบม้วน หูสองข้าง
    m = m or enamel('#d63a2a'); L = [lathe([(r * .92, 0), (r * .97, .04), (r, .12), (r, h), (r * 1.04, h + .03), (r * 1.02, h + .06), (r * .95, h + .03), (r * .94, .1), (.0001, .08)], m, bev=.008), lathe([(r * .9, -.05), (r * .95, -.03), (r * .95, .02)], steel(.35))]
    for q in (-1, 1): L.append(tube([(q * r * .98, -.24, h * .74), (q * (r + .24), -.20, h * .78), (q * (r + .30), 0, h * .79), (q * (r + .24), .20, h * .78), (q * r * .98, .24, h * .74)], .05, m))
    if soup: L.append(cyl(r * .945, .04, soup, at=(0, 0, h * .80), bev=0))
    return L
def slab(c, at, rot=(0, 0, 0), s=1, r=.5): return ball(.2 * s, mat(c, .35, 0, .3, 14, coat=.4, sss=.1), at=at, rot=rot, scale=(1, .7, .5))
def shrimp(at, rot=(0, 0, 0), s=1):
    a = mat('#e8602a', .22, 0, .1, 20, (1, 1, 1), '#ffb48a', 5, coat=.8, sss=.15); P = [(math.cos(t) * .22, math.sin(t) * .22, 0) for t in [rad(a_) for a_ in range(-60, 200, 26)]]; return grp([tube(P, .085, a, taper=[.35, .6, .8, .95, 1.05, 1.1, 1.1, 1.05, .9, .5]), ball(.09, mat('#e2582c', .3, coat=.6), at=(.13, -.24, 0), scale=(1.1, .8, .35), rot=(0, 0, -50))], at=at, rot=rot, scale=s)
def scatter(n, r, z, fn, seed=1):
    random.seed(seed)
    for i in range(n): a, q = i * 2.399, r * math.sqrt((i + .5) / n); fn((math.cos(a) * q, math.sin(a) * q, z + random.uniform(-.02, .03)), (random.uniform(-25, 25), random.uniform(-25, 25), random.uniform(0, 360)), i)
leafm = lambda c='#3c8f2b': mat(c, .4, 0, .3, 26, coat=.3)
def leaf(at, rot, s=1, c='#3c8f2b'): return ball(.16 * s, leafm(c), at=at, rot=rot, scale=(1.4, .75, .12))
@icon(34, 14)
def boil():
    pot_(0, soup=mat('#d9531e', .3, 0, .25, 9, c2='#f0802c', mix=3, coat=.3)); scatter(8, .60, .84, lambda p, r, i: [shrimp(p, r, 1.45), ball(.24, mat('#d3301b', .15, coat=1), at=p, scale=(1, 1, .6)), leaf(p, r, 1.4), ball(.2, mat('#e9d3a4', .4, coat=.4), at=p, scale=(1, 1, .7))][i % 4])
@icon(38, 0)
def stir():
    L = [lathe([(.0001, -.02), (.35, 0), (.75, .16), (1.05, .46), (1.08, .50), (1.03, .50), (.72, .21), (.33, .06), (.0001, .04)], mat('#2c2e33', .32, .7, .25, 60)), tube([(.98, 0, .43), (1.20, 0, .56), (1.36, 0, .62)], .055, steel()), tube([(1.22, 0, .57), (1.45, 0, .67), (1.72, 0, .76)], .13, wood('#7a451f', '#c08348', (.4, 2, 2)), taper=[.85, 1.05, 1])]; grp(L, rot=(0, 0, -38)); n = mat('#f2c35c', .28, 0, .05, 20, coat=.6, sss=.2); random.seed(5)
    for i in range(34):
        a = random.uniform(0, 6.28); c = (random.uniform(-.3, .3), random.uniform(-.3, .3)); R = random.uniform(.2, .42); tube([(c[0] + math.cos(a + t * .9) * R, c[1] + math.sin(a + t * .9) * R, .28 + random.uniform(0, .20)) for t in range(6)], .033, n)
    scatter(9, .52, .50, lambda p, r, i: [shrimp(p, r, 1.3), leaf(p, r, 1.5, '#4f9e30'), box(.42, .12, .10, mat('#e8641c', .35, coat=.4), at=p, rot=r), leaf(p, r, .7), box(.26, .10, .05, mat('#cc2414', .2, coat=.8), at=p, rot=r)][i % 5], 6)
@icon(36, 0)
def curry():
    lathe([(.42, 0), (.44, .02), (.40, .10), (.50, .16), (.86, .46), (1.02, .80), (1.04, .82), (1.0, .83), (.97, .78), (.80, .46), (.0001, .2)], mat('#2f6fb3', .18, 0, .04, 8, coat=1)); torus(1.01, .02, gold(.25), at=(0, 0, .82)); cyl(.93, .03, mat('#e8841c', .38, 0, .2, 6, c2='#c4500f', mix=3, coat=.15), at=(0, 0, .69), bev=0)
    tube([(-.5, .1, .71), (-.2, .32, .71), (.15, .15, .71), (.42, .3, .71), (.6, .05, .71)], .03, mat('#fff4dd', .2, coat=1), scale=(1, 1, 1)); scatter(8, .58, .74, lambda p, r, i: [slab('#e3b98a', p, r, 1.7), leaf(p, r, 1.5, '#2f7f2a'), ball(.22, mat('#7ba83c', .3, coat=.5), at=p, scale=(1, 1, .7)), box(.44, .15, .07, mat('#d0230f', .15, coat=1), at=p, rot=r)][i % 4], 3)
@icon(24, 14)
def fry(): # ตะแกรงทอดกับของทอดกรอบ
    s = steel(.18); r, h = .86, .72
    for z in (0, .18, .36, .54, .72): torus(r - .16 * (1 - z / h), .016 if z < .7 else .04, s, at=(0, 0, z))
    for i in range(40): a = i / 40 * 2 * PI; tube([(math.cos(a) * (r - .16), math.sin(a) * (r - .16), 0), (math.cos(a) * r, math.sin(a) * r, h)], .012, s, smooth=False)
    for i in range(-5, 6): x = i * .125; y = math.sqrt(.49 - x * x); tube([(x, -y, 0), (x, y, 0)], .012, s, smooth=False)
    tube([(.80, 0, .72), (1.15, 0, .86), (1.45, 0, .95)], .045, s); tube([(1.12, 0, .85), (1.35, 0, .93), (1.58, 0, 1.0)], .12, mat('#1b1b1e', .4, coat=.3)); g = mat('#d98a22', .5, 0, 1, 22, c2='#f3b84a', mix=7, coat=.25, sss=.1)
    for q in range(3): scatter(6 - q, .50 - q * .10, .28 + q * .32, lambda p, r, i: ball(.32, g, at=p, rot=r, scale=(1.15, .85, .8)), q)
@icon(30, 26)
def grill(): # เตาถ่านดินกับไม้ย่าง
    c = mat('#b9764a', .85, 0, .4, 26); box(1.9, 1.05, .62, c, at=(0, 0, 0), bev=.06); box(1.98, 1.13, .10, mat('#3a3b3f', .4, .8), at=(0, 0, .30), bev=.02); box(1.7, .85, .1, mat('#ff5a14', .8, 0, .8, 9, c2='#2a1310', mix=7, glow=1.6), at=(0, 0, .315), bev=0)
    for i in range(9): box(.03, 1.05, .03, steel(.3), at=(-.8 + i * .2, 0, .40), bev=0)
    for k, x in enumerate((-.62, -.05, .52)):
        tube([(x, -1.05, .50), (x + .05, .55, .54)], .025, wood('#c79a5c', '#ecd09a'), smooth=False)
        for j, y in enumerate((-.42, -.14, .14, .40)):
            m = mat('#8a3d17', .28, 0, .6, 12, c2='#d07a2c', mix=6, coat=.8) if j != 1 else mat('#c93a1c', .2, 0, .1, 8, coat=.9); ball(.17, m, at=(x + .02 + y * .03, y, .53), scale=(1.15, .82, .75))
    box(.5, .06, .16, mat('#2a1a12', .9), at=(0, -.525, -.12), bev=.02)
@icon(16, 0)
def dessert(): # คัพเค้กครีมสด
    lathe([(.52, 0), (.54, .02), (.76, .62), (.72, .62), (.0001, .6)], mat('#e76a9a', .6, 0, .1, 40), wob=lambda a, r, z: r * (1 + .035 * math.cos(26 * a)), seg=260); lathe([(.74, .56), (.80, .66), (.72, .78), (.0001, .86)], mat('#d9a255', .75, 0, .7, 26)); c = mat('#fff6ea', .32, 0, .05, 10, coat=.3, sss=.4); P = []
    for i in range(80): t = i / 79; a = t * 2 * PI * 3.6; r = .60 * (1 - t) ** .8; P.append((math.cos(a) * r, math.sin(a) * r, .82 + t * .74))
    tube(P, .19, c, taper=[1.05 - .75 * (i / 79) ** 1.4 for i in range(80)]); lathe([(.62, .74), (.5, 1.0), (.25, 1.35), (.0001, 1.45)], c); s = ball(.23, mat('#cf1420', .14, 0, .1, 20, coat=1, sss=.1), at=(0, 0, 1.68)); tube([(0, 0, 1.86), (.05, 0, 2.05), (.2, 0, 2.2)], .02, leafm('#567a25')); random.seed(2)
    for i in range(26): a = random.uniform(PI, 2 * PI); t = random.random(); r = .74 * (1 - t) ** .8 + .10; box(.09, .025, .025, enamel(['#3d8fe0', '#ffcb2e', '#e8453a', '#4fae4a'][i % 4]), at=(math.cos(a) * r, math.sin(a) * r, .86 + t * .60), rot=(random.uniform(0, 90), random.uniform(0, 90), random.uniform(0, 180)), bev=.01)
@icon(38, 0)
def set(): # จัดจาน: ซูชิบนจาน
    plate_(1.2); R = mat('#fdfaf2', .5, 0, .9, 32, coat=.2, sss=.3); ric = lambda x, y, a: grp([ball(.27, R, scale=(1.35, .75, .62), at=(0, 0, .16))] , at=(x, y, .08), rot=(0, 0, a))
    for x, y, a, c, d in ((-.42, .22, 24, '#f2672e', '#ffb58a'), (.30, .36, 24, '#d8323a', '#f0686a')): ric(x, y, a); grp([ball(.31, mat(c, .2, 0, .05, 10, (1, 5, 1), d, 3, coat=.8, sss=.3), scale=(1.45, .75, .32), at=(0, 0, .33))], at=(x, y, .08), rot=(0, 0, a))
    for x, y, c in ((-.35, -.42, '#f2672e'), (.18, -.40, '#86b545'), (.68, -.14, '#ffc53a')): cyl(.23, .30, mat('#15261a', .5, 0, .6, 40, coat=.3), at=(x, y, .24)); cyl(.195, .31, R, at=(x, y, .245)); cyl(.10, .33, mat(c, .25, coat=.6, sss=.2), at=(x, y, .245))
    leaf((-.86, -.10, .22), (0, -15, 60), 1.4)
@icon(24, 0)
def steam(): # ซึ้งไม้ไผ่กับซาลาเปา
    b, d = wood('#b9823f', '#ecc684', (1, 1, 3)), wood('#94602b', '#c99450', (1, 1, 3))
    for z in (0, .52): lathe([(.94, z), (.98, z + .02), (.98, z + .44), (.92, z + .44), (.90, z + .10), (.0001, z + .10)], b, bev=.01); [torus(.985, .03, d, at=(0, 0, z + q), scale=(1, 1, 1.4)) for q in (.06, .40)]; [box(.05, .06, .42, d, at=(math.cos(a) * 1.0, math.sin(a) * 1.0, z + .22), rot=(0, 0, math.degrees(a)), bev=.01) for a in (4.2, 5.2, 0, 3.14)]
    w = mat('#fffaf0', .55, 0, .12, 16, sss=.35, coat=.1)
    for x, y in ((-.42, -.28), (.42, -.28), (0, .42)): lathe([(.30, 0), (.40, .14), (.36, .30), (.20, .42), (.07, .46), (.0001, .42)], w, at=(x, y, .72), wob=lambda a, r, z: r * (1 + .05 * math.cos(12 * a) * max(0, (z - .1) * 3)), sub=1)
@icon(10, 22)
def bake(): # เตาอบ
    r = enamel('#c2301f'); box(1.9, 1.1, 1.75, r, bev=.12); s = steel(.2); box(1.56, .08, 1.08, mat('#26282c', .3, .6), at=(0, -.54, -.22), bev=.05); box(1.32, .06, .80, mat('#ff9a35', .7, 0, 0, c2='#ff6a14', mix=1.5, glow=1.3), at=(0, -.57, -.26), bev=.05); g = mat('#c9781f', .4, 0, .4, 14, c2='#f0b04a', mix=4, coat=.5)
    ball(.40, g, at=(0, -.60, -.42), scale=(1.15, .16, .72)); box(1.2, .05, .04, s, at=(0, -.62, -.60)); [cut([[(-.02, -.13), (.02, -.13), (.05, .13), (.01, .13)]], .02, mat('#7a3f12', .6), .004, at=(x, -.675, -.33)) for x in (-.2, 0, .2)]
    tube([(-.62, -.62, .28), (-.62, -.74, .30), (.62, -.74, .30), (.62, -.62, .28)], .045, s, smooth=False)
    for x in (-.62, -.2, .2, .62): cyl(.12, .12, s, at=(x, -.58, .62), rot=(90, 0, 0)); box(.025, .05, .12, enamel('#c2301f'), at=(x, -.65, .65), bev=.005)
    for x in (-.7, .7): cyl(.12, .16, mat('#26282c', .5), at=(x, -.3, -.94))
@icon(10, 0)
def blend():
    b = mat('#e9e4da', .2, 0, coat=1); lathe([(.62, -1.05), (.66, -1.0), (.60, -.60), (.46, -.42), (.40, -.40)], enamel('#c2301f'), bev=.03); torus(.42, .04, steel(.12), at=(0, 0, -.38)); cyl(.17, .1, steel(.12), at=(0, -.60, -.78), rot=(82, 0, 0)); box(.03, .05, .13, mat('#222222', .4), at=(0, -.66, -.76))
    lathe([(.40, -.34), (.42, -.30), (.60, .85), (.62, .87), (.58, .87)], glass('#eaf6ff', .22), bev=.005); lathe([(.375, -.30), (.385, -.26), (.515, .52), (.0001, .55)], mat('#f0708f', .3, 0, .15, 10, c2='#f8a3b4', mix=4, coat=1, sss=.3)); cyl(.63, .12, mat('#1f2023', .4), at=(0, 0, .92)); cyl(.26, .14, mat('#1f2023', .4), at=(0, 0, 1.02)); tube([(.58, 0, .70), (.92, 0, .66), (.92, 0, .05), (.48, 0, -.10)], .06, mat('#1f2023', .4)); random.seed(3)
    for i in range(7): a = random.uniform(PI * 1.1, PI * 1.9); z = random.uniform(-.1, .42); q = .40 + z * .16; ball(.075, mat('#c8152a', .15, coat=1), at=(math.cos(a) * q, math.sin(a) * q, z), scale=(1, .7, 1.2))
    for z in (0, .2, .4, .6): box(.14, .02, .015, enamel('#ffffff'), at=(-.27, -(.36 + z * .17), z), bev=0)
# ---------- ป้ายโจทย์ ----------
@icon(6, -14)
def fast(): # นาฬิกาจับเวลา
    s = steel(.14); g = grp([lathe([(.90, -.16), (1.0, -.10), (1.0, .12), (.94, .17), (.86, .16), (.85, .08), (.0001, .08)], s, bev=.02), cyl(.85, .02, porc('#fffdf6'), at=(0, 0, .08), bev=0)] + [box(.03 if i % 5 else .055, .10 if i % 5 else .17, .01, mat('#222222', .5), at=(math.sin(i / 60 * 2 * PI) * (.76 if i % 5 else .725), math.cos(i / 60 * 2 * PI) * (.76 if i % 5 else .725), .095), rot=(0, 0, -i * 6), bev=0) for i in range(0, 60, 1) if i % 5 == 0 or i % 1 == 0], rot=(90, 0, 0))
    cut([[(0, 0)] + arc(.62, 90, 20, 20)], .015, mat('#ff8a2a', .5), .003, at=(0, -.10, 0)); box(.05, .03, .72, enamel('#d3261a'), at=(.19, -.14, .22), rot=(0, 42, 0), bev=.01); cyl(.075, .08, s, at=(0, -.14, 0), rot=(90, 0, 0)); cyl(.12, .2, s, at=(0, 0, 1.08)); cyl(.17, .16, s, at=(0, 0, 1.24)); torus(.24, .035, s, at=(0, 0, 1.42), rot=(90, 0, 0)); grp([cyl(.08, .16, s, at=(0, 0, 1.06)), cyl(.11, .1, enamel('#d3261a'), at=(0, 0, 1.17))], rot=(0, 40, 0))
@icon(42, 0)
def many(): # ถาดชุดใหญ่
    t = enamel('#c2301f'); box(2.3, 1.55, .10, t, bev=.05); [box(2.3, .10, .20, t, at=(0, y, .06), bev=.045) for y in (-.74, .74)]; [box(.10, 1.5, .20, t, at=(x, 0, .06), bev=.045) for x in (-1.11, 1.11)]
    plate_(.62, (-.46, -.12, .05), '#2f6fb3', None); egg((-.46, -.12, .10), .84); lathe([(.20, 0), (.22, .04), (.42, .30), (.44, .32), (.40, .32), (.0001, .1)], porc('#2f6fb3'), at=(.60, .22, .06)); cyl(.38, .02, mat('#e2701c', .1, 0, .2, 9, coat=1), at=(.60, .22, .33), bev=0); shrimp((.56, .20, .38), (0, 0, 30), 1.1); leaf((.78, .30, .37), (0, 0, 60), .9); tomato_((.52, -.44, .30), .30); leaf((-.88, .50, .14), (0, 0, 30), 1.5)
@icon(8, -16)
def queue(): # แฟ้มออร์เดอร์
    box(1.5, .07, 2.0, wood('#8a5a2e', '#c4935a', (1, 1, .5)), bev=.05); g = sheet((0, -.06, -.08), '#fffaf0', 0); s = steel(.15); box(.66, .10, .20, s, at=(0, -.07, .92), bev=.03); cyl(.13, .10, s, at=(0, -.07, 1.03), rot=(90, 0, 0)); r = enamel('#d3261a')
    for i, z in enumerate((.42, -.08, -.58)): cyl(.15, .03, enamel(['#d3261a', '#e89a1c', '#2f8a43'][i]), at=(-.40, -.09, z), rot=(90, 0, 0), bev=.01); tube([(-.47, -.115, z), (-.42, -.115, z - .05), (-.33, -.115, z + .06)], .02, mat('#ffffff', .4), smooth=False); box(.60, .01, .055, mat('#5d5046', .8), at=(.18, -.08, z + .05), bev=0); box(.42, .01, .045, mat('#b5a48e', .8), at=(.09, -.08, z - .07), bev=0)
def fire(at=(0, 0, 0), s=1):
    m = lambda a, b, g: mat(a, .5, 0, 0, c2=b, mix=1.6, glow=g); F = lambda k, col, y: cut([[(0, 1.05), (.16, .62), (.44, .30), (.60, -.12), (.46, -.55), (0, -.74), (-.46, -.55), (-.60, -.12), (-.44, .16), (-.28, .02), (-.22, .50)]], .3 * k, col, .12 * k, True, at=(0, y, -.74 + .74 * k), scale=k)
    return grp([F(1, m('#e8380c', '#ff7a14', .8), 0), F(.68, m('#ff8a14', '#ffb52a', 1.1), -.13), F(.38, m('#ffd452', '#fff3b8', 1.3), -.22)], at=at, scale=s)
@icon(4, 12)
def clean(): fire((0, 0, -.02), .82); r = enamel('#d3201a'); torus(1.05, .13, r, rot=(90, 0, 0)); cyl(.12, 2.0, r, at=(0, -.30, 0), rot=(0, -45, 0))
@icon(20, 0)
def batch():
    for i in range(5): plate_(1.0, (0.02 * (i % 2), .015 * (i % 3), i * .19))
    egg((0, 0, .83), 1.02)
@icon(8, 14)
def hurry(): # นาฬิกาทราย
    w = wood('#6b3517', '#a8683a', (1, 1, 3))
    for z in (-1.05, 1.05): lathe([(.66, z - .09), (.72, z - .05), (.72, z + .05), (.66, z + .09)], w, bev=.03)
    for a in (30, 150, 270): lathe([(.05, -.98), (.07, -.7), (.05, -.4), (.085, 0), (.05, .4), (.07, .7), (.05, .98)], w, at=(math.cos(rad(a)) * .60, math.sin(rad(a)) * .60, 0), seg=24)
    P = [(.44, -.95), (.50, -.75), (.46, -.45), (.24, -.15), (.055, 0), (.24, .15), (.46, .45), (.50, .75), (.44, .95)]; lathe([(PP[0], PP[1]) for PP in P], glass('#eaf6ff', .25), sub=2, seg=64); s = mat('#f08a24', .8, 0, .7, 60); lathe([(.40, -.93), (.46, -.74), (.40, -.60), (.0001, -.30)], s, sub=1); lathe([(.035, .03), (.20, .15), (.39, .42), (.0001, .34)], s, sub=1); cyl(.016, .5, s, at=(0, 0, -.15), bev=0)
@icon(6, 0)
def storm():
    c = mat('#6f7f92', .9, 0, .15, 5, c2='#93a3b5', mix=1.6, sss=.2); L = [ball(q, c, at=(x, 0, z), scale=(1, .85, .95)) for x, z, q in ((-.72, .18, .40), (-.30, .52, .52), (.28, .62, .56), (.76, .26, .44), (0, .16, .46), (-.38, .08, .36), (.42, .08, .38))]
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in L]; o = L[0]; bpy.context.view_layer.objects.active = o; bpy.ops.object.join(); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.data.remesh_voxel_size = .035; bpy.ops.object.voxel_remesh(); m = o.modifiers.new('s', 'SMOOTH'); m.factor, m.iterations = .5, 14
    for f in o.data.polygons: f.use_smooth = True
    cut([[(x * .72, z * .72) for x, z in bolt]], .26, mat('#ffb400', .2, .12, coat=1), .07, at=(.05, -.36, -.50), rot=(0, 8, 0))
@icon(16, 0)
def feast(): # ฝาครอบเงินบนถาด
    s = steel(.07, '#e6e8ec'); lathe([(1.18, -.02), (1.24, .04), (1.22, .06), (1.0, .02), (.0001, .02)], s, bev=.008); lathe([(1.0, .05), (1.02, .08), (.98, .12)] + [(math.cos(t) * .96, .12 + math.sin(t) * .84) for t in [i / 24 * PI / 2 for i in range(1, 24)]] + [(.0001, .96)], s); torus(.99, .03, gold(.15), at=(0, 0, .10)); lathe([(.10, .94), (.05, 1.0), (.05, 1.05), (.13, 1.13), (.13, 1.20), (.06, 1.27), (.0001, 1.28)], gold(.14), sub=1)
@icon(8, -16)
def recipe(): sheet((0, 0, 0), '#fff6e2', 3, star=True); star3(mat('#ffb400', .2, .12, coat=1), .38, (0, -.10, .38)); box(.34, .02, .5, mat('#ffe08a', .4, alpha=.85), at=(0, -.03, .85), rot=(0, 78, 0), bev=.004)
@icon(24, 20)
def up(): # แบบแปลนกับลูกศรขึ้น
    b = mat('#2456a8', .8, 0, .1, 50); box(1.9, 1.5, .03, b, bev=.008); l = mat('#dbe8ff', .8)
    for x, y, w, h in ((0, .55, 1.5, .02), (0, -.55, 1.5, .02), (-.75, 0, .02, 1.1), (.75, 0, .02, 1.1), (-.2, 0, .02, 1.1), (-.47, .1, .55, .02)): box(w, h, .01, l, at=(x, y, .02), bev=0)
    cyl(.12, 1.52, b, at=(-1.0, 0, .08), rot=(90, 0, 0)); arrow('#3aa648', .24, .28, at=(.18, 0, .78), rot=(0, 180, 0))

def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = SPP; c.use_denoising = True; c.max_bounces = 8; c.transparent_max_bounces = 16; c.sample_clamp_indirect = 4
    s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = SIZE * 2; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'Medium High Contrast'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; N, K = w.node_tree.nodes, w.node_tree.links; bg = next(n for n in N if n.type == 'BACKGROUND') # ห้องถ่ายภาพ: เพดานสว่าง พื้นอุ่นเข้ม ให้โลหะมีอะไรสะท้อน
    co, sp, r = N.new('ShaderNodeTexCoord'), N.new('ShaderNodeSeparateXYZ'), N.new('ShaderNodeValToRGB'); K.new(co.outputs['Generated'], sp.inputs[0]); mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -1; K.new(sp.outputs['Z'], mr.inputs[0]); K.new(mr.outputs[0], r.inputs[0]); K.new(r.outputs[0], bg.inputs[0])
    e = r.color_ramp.elements; e[0].position, e[0].color = .2, (.24, .15, .09, 1); e[1].position, e[1].color = .85, (.75, .82, .95, 1); q = e.new(.5); q.color = (.50, .49, .50, 1); bg.inputs[1].default_value = .75
    for at, size, power, col in (((-3.2, -4, 4.6), 2.6, 250, (1, .95, .88)), ((4.5, -2.5, 1.5), 2.2, 80, (.85, .92, 1)), ((1.5, 4, 4), 3, 210, (1, 1, 1)), ((-1.5, -7, .5), 4, 95, (1, .98, .95)), ((0, -5, -2.5), 3, 25, (1, .85, .7))):
        l = bpy.data.lights.new('l', 'AREA'); l.size, l.energy, l.color = size, power, col; o = bpy.data.objects.new('l', l); s.collection.objects.link(o); o.location = at; o.rotation_euler = (-Vector(at)).to_track_quat('-Z', 'Y').to_euler()

# ---------- ตราแรงก์ 7 ขั้น (python tools/icons3d.py out=art/ui/rank rank0 ... rank6) ----------
def hat_(m, at, s=1): # หมวกเชฟนูนจากโล่
    L = [cyl(.36, .30, m, at=(0, 0, -.16), bev=.05), torus(.365, .035, m, at=(0, 0, -.28))] + [ball(r, m, at=(x, y, z)) for x, y, z, r in ((-.30, 0, .16, .25), (.30, 0, .16, .25), (0, -.10, .30, .30), (0, .10, .22, .28), (-.16, -.16, .16, .22), (.16, -.16, .16, .22))]
    for q in (-.2, -.07, .07, .2): L.append(box(.02, .02, .20, m, at=(q, -math.sqrt(.36 ** 2 - q * q) - .004, -.13), bev=.008))
    return grp(L, at=at, scale=s)
# ตราแรงก์ 7 ขั้น: ทรงโล่ โลหะ และตราประจำขั้นต่างกันทุกขั้น ยิ่งสูงยิ่งมีชั้นเยอะ
def ngon(r, n, a0=90, sx=1, sz=1): return [(math.cos(rad(a0 + i * 360 / n)) * r * sx, math.sin(rad(a0 + i * 360 / n)) * r * sz) for i in range(n)]
def sym(P): return P + [(-x, z) for x, z in P[::-1] if abs(x) > 1e-6] # ใส่ครึ่งขวาจากบนลงล่าง ได้ทั้งโล่
def frame(P, rim, line, face, ray=None, c=(0, 0), k=.79): # ขอบโลหะสองชั้น พื้นลงยา และรัศมีนูนจากกลาง
    S = lambda q: [(c[0] + (x - c[0]) * q, c[1] + (z - c[1]) * q) for x, z in P]
    cut([S(1)], .34, rim, .085); cut([S(k + .055)], .10, line, .02, at=(0, -.15, 0)); cut([S(k)], .10, mat(face, .3, .1, .03, 12, coat=.5), .025, at=(0, -.175, 0))
    if ray:
        from mathutils.geometry import intersect_line_line_2d as hit
        Q = S(k - .05); m = mat(ray, .32, .15, 0, coat=.5); R = []
        for i in range(12):
            t = []
            for a in (i * 30 - 5.5, i * 30 + 5.5):
                o = Vector(c); far = o + Vector((math.cos(rad(a + 90)), math.sin(rad(a + 90)))) * 5; h = [w for w in (hit(o, far, Vector(Q[j]), Vector(Q[(j + 1) % len(Q)])) for j in range(len(Q))) if w]; t.append(min(h, key=lambda w: (w - o).length) if h else far)
            cut([[(c[0], c[1]), tuple(t[0]), tuple(t[1])]], .03, m, .004, at=(0, -.228, 0))
def gem(r, c, at, sz=1.25): return lathe([(1e-4, -r), (r * .92, -r * .12), (r, 0), (r * .62, r * .5), (1e-4, r * .56)], mat(c, .04, .15, coat=1, glow=.22), seg=8, at=at, rot=(90, 0, 0), scale=(1, sz, 1), flat=True)
def bezel(r, c, g, at): cyl(r * 1.32, .10, g, at=(at[0], at[1] + .05, at[2]), rot=(90, 0, 0), bev=.03); gem(r, c, (at[0], at[1] - .02, at[2]), 1)
def wing(g, n, L, at, a0=62, a1=-34, tip=None): # ปีกขนนกซ้อนชั้น สองข้าง
    for q in (-1, 1):
        for i in range(n):
            t = i / (n - 1); l = L * (1 - .48 * t); a = a0 + (a1 - a0) * t; w = .17 * (1 - .25 * t)
            for f, d, m in ((1, 0, g), (.62, -.05, tip or g)):
                P = [(0, -w * .5), (l * f * .55, -w), (l * f * .93, -w * .35), (l * f, w * .45), (l * f * .6, w * .85), (0, w * .5)]
                cut([P], .07, m, .022, True, at=(q * at[0], at[1] + .025 * i + d, at[2] - .30 * t), rot=(0, -a if q > 0 else a - 180, 0) if q > 0 else (180, a - 180, 0))
def laurel(g, r=1.13, n=9, z=-.05, a0=-80, a1=28, l=.21):
    for q in (-1, 1):
        P = [(q * math.cos(rad(a0 + (a1 - a0) * i / 8)) * r, .06, z + math.sin(rad(a0 + (a1 - a0) * i / 8)) * r) for i in range(9)]; tube(P, .035, g)
        for i in range(n):
            a = a0 + (a1 - a0) * (i + .5) / n
            for d in (-1, 1): ball(l, g, at=(q * math.cos(rad(a)) * (r + d * .09), .02, z + math.sin(rad(a)) * (r + d * .09)), rot=(0, q * -(a + d * -30), 0), scale=(.36, .26, 1))
def crown(g, z, w=.55, h=.52, cols=('#e01e37', '#1f7bff', '#e01e37')):
    P = [(-w * .86, 0), (-w * 1.06, h * .78), (-w * .52, h * .36), (0, h), (w * .52, h * .36), (w * 1.06, h * .78), (w * .86, 0)]; cut([P], .20, g, .04, at=(0, -.04, z)); box(w * 1.8, .26, .13, g, at=(0, -.04, z + .03), bev=.035)
    for (x, y), c in zip((P[1], P[3], P[5]), cols): ball(.075, g, at=(x, -.04, z + y + .03))
    for x, c in zip((-w * .5, 0, w * .5), cols): bezel(.062, c, g, (x, -.18, z + .035))
def knives(m, h, z=0, s=1, y=-.30): # มีดเชฟไขว้
    for q in (-1, 1):
        B = [(-.10, -.18), (-.10, .80), (.02, .72), (.13, .45), (.14, -.18)]; H = [(-.075, -.72), (-.085, -.26), (.075, -.26), (.06, -.72)]
        e = [cut([B], .06, m, .02), cut([H], .11, h, .035), box(.24, .10, .09, m, at=(.01, 0, -.22), bev=.02)] + [ball(.024, m, at=(-.005, -.055, w)) for w in (-.38, -.50, -.62)]; grp(e, at=(0, y - .05 * (q > 0), z), rot=(0, q * 42, 0), scale=s)
def flame(c, P, y, z, s=1, d=.12): return cut([[(x * s, w * s) for x, w in P]], d, c, .03, at=(0, y, z), ang=60)
def curl(*L): # เส้นโค้งต่อกันโดยปลายเปลวไฟยังแหลม  (จุดเริ่ม, จุดดึง, จุดจบ)
    return [tuple((1 - t) ** 2 * a[k] + 2 * t * (1 - t) * b[k] + t * t * c[k] for k in (0, 1)) for a, b, c in L for t in (n / 10 for n in range(10))]
FL = curl(((.06, 1.02), (.02, .72), (.24, .40)), ((.24, .40), (.36, .50), (.36, .74)), ((.36, .74), (.66, .30), (.50, -.14)), ((.50, -.14), (.40, -.56), (0, -.56)), ((0, -.56), (-.40, -.56), (-.50, -.14)), ((-.50, -.14), (-.58, .22), (-.42, .52)), ((-.42, .52), (-.40, .32), (-.26, .24)), ((-.26, .24), (-.30, .66), (.06, 1.02)))
def badge(t):
    cream = mat('#fff6e4', .45, 0, .05, 20, coat=.35, sss=.15); dk = mat('#33201a', .35, 0, .1, 30, coat=.5)
    if t == 0: # ลูกมือ: เขียงกลมกับช้อนส้อมไม้
        w = wood('#7c4522', '#b87a44'); l = wood('#d9a566', '#f0cd93'); C = ngon(1, 64); cut([C], .30, w, .08); cut([[(x * .80, z * .80) for x, z in C]], .10, l, .03, at=(0, -.14, 0)); d = wood('#8a4a20', '#b56a32')
        for q in (-1, 1): # ก้าน
            e = [tube([(0, 0, -.78), (0, 0, -.2), (0, 0, .2)], .062, d, taper=[1.25, .85, 1])]
            e.append(ball(.25, d, at=(0, -.02, .42), scale=(.82, .34, 1.12)) if q > 0 else cut([[(-.19, .74), (-.21, .34), (-.08, .14), (.08, .14), (.21, .34), (.19, .74), (.11, .74), (.10, .42), (.045, .42), (.04, .74), (-.04, .74), (-.045, .42), (-.10, .42), (-.11, .74)]], .10, d, .025)); grp(e, at=(0, -.28 - .07 * (q > 0), 0), rot=(0, q * 38, 0), scale=.86)
        for a in (45, 135, 225, 315): ball(.045, iron('#5a4334', .4), at=(math.cos(rad(a)) * .90, -.15, math.sin(rad(a)) * .90), scale=(1, .6, 1))
    elif t == 1: # ผู้ช่วยกุ๊ก: หกเหลี่ยมทองแดงกับหม้อ
        g = mat('#d0682c', .2, 1, .08, 12); frame(ngon(1.04, 6), g, mat('#6e2f14', .35, .9), '#4b2417', '#64301d'); L = mat('#ffb27a', .16, 1, .04, 10)
        lathe([(.30, -.46), (.40, -.42), (.445, -.30), (.46, .16), (.50, .20), (.50, .25), (.45, .27)], L, at=(0, -.24, 0), scale=(1, .62, 1), bev=.015); [torus(.10, .035, L, at=(q * .50, -.30, .02), rot=(90, 0, 0)) for q in (-1, 1)]
        lathe([(.47, 0), (.47, .04), (.40, .11), (.24, .18), (1e-4, .21)], L, at=(0, -.24, .28), scale=(1, .62, 1)); ball(.075, g, at=(0, -.24, .55)); torus(.462, .016, g, at=(0, -.24, -.12), scale=(1, .62, 1)); [ball(.05, g, at=(x * .93, -.16, z * .93)) for x, z in ngon(1, 6)]
    elif t == 2: # กุ๊ก: โล่เหล็กฟ้ากับมีดไขว้
        g = mat('#dfe5ec', .14, 1, .05, 12); P = sym([(0, .98), (.30, .84), (.84, .84), (.84, -.02), (.62, -.55), (0, -1.04)]); wing(g, 4, .82, (.62, .14, .36), 40, -20, mat('#9fb2c6', .2, 1)); frame(P, g, mat('#26405f', .3, .9), '#123f7a', '#1c569c'); knives(mat('#c3ceda', .24, 1, .1, 9, (1, 9, 30)), dk, -.02, .98); bezel(.10, '#2f9bff', g, (0, -.20, .80))
    elif t == 3: # หัวหน้าเตา: โล่แดงลุกเป็นไฟ
        g = gold(.14); P = sym([(0, .92), (.42, .70), (.90, .88), (.86, .02), (.58, -.58), (0, -1.06)]); hot = mat('#f03a12', .25, .1, coat=.8, glow=.25); org = mat('#ff8a1c', .25, .1, coat=.8, glow=.3)
        for q in (-1, 1):
            for x, z, s, a in ((.80, .72, .80, 14), (1.0, .18, .72, 34), (.92, -.36, .58, 52)): grp([flame(hot, FL, .16, 0, s), flame(org, FL, .10, -.06, s * .62)], at=(q * x, 0, z), rot=(0, q * a, 0))
        frame(P, g, mat('#5c0d0d', .3, .8), '#8e1212', '#b01c16'); flame(mat('#ff5a14', .2, .1, coat=1, glow=.2), FL, -.27, .04, .72, .14); flame(mat('#ffb01e', .2, .1, coat=1, glow=.25), FL, -.34, -.06, .50, .12); flame(mat('#fff0a8', .2, 0, coat=1, glow=.3), FL, -.40, -.15, .26, .10); bezel(.10, '#ff3b1f', g, (0, -.20, .73))
    elif t == 4: # ซูเชฟ: มรกตกับฝาครอบอาหาร ช่อใบไม้ทอง
        g = gold(.12); P = ngon(.98, 8, 22.5); laurel(g, 1.16, 10); frame(P, g, mat('#07452e', .3, .8), '#056140', '#0a7d54'); m = mat('#dfe5ea', .12, 1, .02, 9)
        lathe([(.50, 0), (.52, .03), (.49, .06)] + [(max(1e-4, .48 * math.cos(rad(b))), .06 + .47 * math.sin(rad(b))) for b in range(0, 91, 6)], m, at=(0, -.26, -.18), scale=(1, .62, 1)); box(1.26, .28, .09, g, at=(0, -.31, -.22), bev=.04); box(.86, .22, .06, g, at=(0, -.30, -.30), bev=.025); ball(.085, g, at=(0, -.33, .42)); cut([starP(.14)], .08, g, .02, at=(0, -.27, -.52)); [bezel(.085, '#19d98b', g, (x * .92, -.18, z * .92)) for x, z in ngon(1, 4)]
    elif t == 5: # เฮดเชฟ: ม่วงมีปีกและมงกุฎ
        g = mat('#f0950f', .24, .9, .04, 12, coat=.5); P = sym([(0, .74), (.34, .82), (.62, .66), (.92, .78), (.80, .10), (.84, -.28), (.50, -.72), (0, -1.08)]); wing(g, 6, 1.12, (.62, .16, .42), 58, -24, mat('#fff0c2', .2, .9)); frame(P, g, mat('#2b0f63', .3, .8), '#4a1aa0', '#5f2cc4'); knives(g, mat('#2a0f4e', .3, .2, coat=.6), -.14, .74, -.27); hat_(cream, (0, -.44, .02), .86); crown(g, .84); bezel(.10, '#b04dff', g, (0, -.20, -.82))
    else: # เชฟตำนาน: ดำทอง รัศมี ปีกสองชั้น มงกุฎ และเพชร
        g = mat('#f0950f', .24, .9, .04, 12, coat=.5); P = sym([(0, .78), (.30, .90), (.62, .70), (.98, .86), (.84, .20), (.92, -.22), (.54, -.70), (.22, -.86), (0, -1.16)]); cut([starP(1.58, .70, 16)], .06, mat('#e8860a', .25, .9, coat=.5), .015, at=(0, .42, .06)); cut([starP(1.36, .72, 16)], .06, mat('#ffc840', .25, .8, coat=.5), .015, at=(0, .34, .06), rot=(0, 11.25, 0))
        wing(g, 7, 1.30, (.62, .16, .44), 60, -30, mat('#c8162a', .2, .5, coat=1)); frame(P, g, mat('#a80f1e', .2, .6, coat=1), '#0c0d13', '#24232c'); knives(g, mat('#8f0f1c', .2, .3, coat=1), -.12, .80, -.27); hat_(cream, (0, -.44, .06), .92); crown(g, .92, .62, .62, ('#ff2f45', '#6fe6ff', '#ff2f45')); bezel(.17, '#7fe9ff', g, (0, -.22, -.86)); [bezel(.085, '#ff2f45', g, (q * .86, -.19, .66)) for q in (-1, 1)]
for _t in range(7): ICON[f'rank{_t}'] = ((lambda t: lambda: badge(t))(_t), 4, 8, 110)

def shoot(name):
    from PIL import Image, ImageEnhance, ImageFilter
    random.seed(7); scene(); f, pitch, yaw, lens = ICON[name]; f(); s = bpy.context.scene; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); co = []
    for o in s.objects:
        if o.type in ('MESH', 'CURVE', 'FONT'):
            e = o.evaluated_get(dg); me = e.to_mesh(); M = e.matrix_world; st = max(1, len(me.vertices) // 1500)
            for v in list(me.vertices)[::st]: co.extend(M @ v.co)
            e.to_mesh_clear()
    cam = bpy.data.cameras.new('c'); cam.lens = lens; o = bpy.data.objects.new('c', cam); s.collection.objects.link(o); s.camera = o; o.rotation_euler = (rad(90 - pitch), 0, rad(yaw)); bpy.context.view_layer.update()
    loc, _ = o.camera_fit_coords(bpy.context.evaluated_depsgraph_get(), co); cam.sensor_width *= 1.07; o.location = loc
    p = os.path.join(OUT, name); s.render.filepath = os.path.abspath(p + '.png'); bpy.ops.render.render(write_still=True)
    i = Image.open(p + '.png').convert('RGBA'); A = i.getchannel('A'); i = ImageEnhance.Color(i).enhance(1.14); i.putalpha(A)
    b = Image.new('RGBA', i.size, (74, 34, 16, 0)); b.putalpha(A.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(4)).point(lambda v: int(v * .5))); b.alpha_composite(i) # ขอบน้ำตาลนุ่ม แยกจากพื้นอ่อน
    b.resize((SIZE, SIZE), Image.LANCZOS).save(p + '.webp', quality=90, method=6); os.remove(p + '.png')

if __name__ == '__main__':
    A = sys.argv[1:]; names = []
    for a in A:
        if a.startswith('out='): OUT = a[4:]
        elif a.startswith('spp='): SPP = int(a[4:])
        else: names.append(a)
    os.makedirs(OUT, exist_ok=True); sys.stdout.flush(); fd = os.dup(1); os.dup2(os.open(os.devnull, os.O_WRONLY), 1)
    for n in names or [k for k in ICON if not k.startswith('rank')]:
        try: shoot(n); os.write(fd, (n + '\n').encode())
        except Exception as e: import traceback; traceback.print_exc()
