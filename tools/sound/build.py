#!/usr/bin/env python3
# สร้างชุดเสียงทั้งเกมลง snd/ และรายการเสียง js/sounds.js
# ใช้: pip install numpy scipy mido และ apt install fluidsynth fluid-soundfont-gm ffmpeg แล้วสั่ง python3 tools/sound/build.py [sfx|nature|music] [ชื่อเพลง...]
import sys, os, json, zlib
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0, os.path.dirname(__file__)); ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); OUT = os.path.join(ROOT, 'snd')
import dsp, sfx, nature, music
from dsp import *
seed = lambda k: dsp.seed(zlib.crc32(k.encode()))
PRE, POST, GAP = .1, .2, .09  # ลูปมีหัวท้ายเกินมาให้ตัวเล่นวนข้างใน ไม่เจอช่องว่างที่ mp3 เติม
def cut(x): return fade(trim(x), .0008, .02)
def sprite(name):  # รวมเสียงสั้นเป็นไฟล์เดียว ขึ้นต้นด้วยคลิกไว้จับตำแหน่งจริงหลังถอดรหัส
    src = {k: (l, L) for k, (g, l, L) in sfx.S.items() if g == name} if name != 'nature' else {k: (l, [f]) for k, (f, l) in nature.SHOTS.items()}
    st = name in ('jingle', 'nature'); at = .1; parts = []; idx = {}; seed(name); ck = np.zeros(int(.004 * SR)); ck[:88] = .9
    for k, (l, L) in src.items():
        v = []
        for i, f in enumerate(L):
            seed(k + str(i)); x = level(cut(f()), l); x = x if st else mono(x); v.append([round(at, 4), round(len(x) / SR, 3)]); parts.append((x if x.ndim > 1 or not st else np.stack([x, x], 1), at)); at += len(x) / SR + GAP
        idx[k] = v
    o = np.zeros((int((at + .1) * SR), 2) if st else int((at + .1) * SR)); o[int(.02 * SR):int(.02 * SR) + len(ck)] = ck[:, None] if st else ck
    for x, t in parts: i = int(round(t * SR)); o[i:i + len(x)] += x
    save(f'{OUT}/s_{name}.mp3', o, '3' if st else '4'); return 'sprites', name, idx
def bed(k): d, f, l = {**nature.LOOPS, **sfx.BEDS}[k]; seed(k); save(f'{OUT}/a_{k}.mp3', wrap(level(f(d), l), PRE, POST), '5'); return 'loops', 'a_' + k, d
def tune(k): seed(k); x, d = music.S[k.rstrip('+')](True) if k[-1] == '+' else music.S[k](); n = 'm_' + k.replace('+', '_rush'); save(f'{OUT}/{n}.mp3', wrap(x, PRE, POST), '5'); return 'loops', n, round(len(x) / SR, 6)
def go(j): return j[0](j[1])
if __name__ == '__main__':
    a = sys.argv[1:]; what = [w for w in a if w in ('sfx', 'nature', 'music')] or ['sfx', 'nature', 'music']; only = [w for w in a if w not in ('sfx', 'nature', 'music')]; J = []
    if 'sfx' in what: J += [(sprite, k) for k in ('ui', 'jingle', 'game')] + [(bed, k) for k in sfx.BEDS]
    if 'nature' in what: J += [(sprite, 'nature')] + [(bed, k) for k in nature.LOOPS]
    if 'music' in what: J += [(tune, k) for k in [*music.S] + [m + '+' for m in music.MAPS]]
    if only: J = [j for j in J if j[1] in only]
    p = os.path.join(ROOT, 'js/sounds.js'); D = {'sprites': {}, 'loops': {}}
    if os.path.exists(p): D = json.loads(open(p).read().split('CP.SOUNDS = ')[1].rstrip().rstrip(';'))
    with ProcessPoolExecutor(4) as ex:
        for g, k, v in ex.map(go, J): D[g][k] = v
    open(p, 'w').write('// สร้างโดย tools/sound/build.py อย่าแก้มือ: ตำแหน่งเสียงในไฟล์รวม [เริ่ม, ยาว] และความยาวลูป (วินาที)\nglobalThis.CP = globalThis.CP || {};\nCP.SOUNDS = ' + json.dumps({g: dict(sorted(D[g].items())) for g in D}, separators=(',', ':')) + ';\n')
