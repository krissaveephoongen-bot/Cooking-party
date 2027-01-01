# เพลงประกอบ: แต่งเป็นโน้ตเอง เล่นด้วยเครื่องดนตรีตัวอย่างจาก FluidR3 GM (MIT) ผ่าน fluidsynth
# ทำนองหนึ่งห้องมี 8 ช่อง (เขบ็ตหนึ่งชั้น) หรือ 6 ช่องสำหรับ 3/4  โน้ต = เริ่ม  - = ลากต่อ  . = เงียบ  คู่โน้ตในช่องเดียวคั่นด้วย /
import mido, subprocess, os, re
from dsp import *
SF = '/usr/share/sounds/sf2/FluidR3_GM.sf2'; TPB = 480
PC = dict(c=0, d=2, e=4, f=5, g=7, a=9, b=11)
def nn(s): m = re.match(r'([a-g])([#b]?)(\d)', s); return PC[m[1]] + {'#': 1, 'b': -1, '': 0}[m[2]] + 12 * (int(m[3]) + 1)
CH = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'M7': (0, 4, 7, 11), '6': (0, 4, 7, 9), 'm6': (0, 3, 7, 9), 'dim': (0, 3, 6, 9), 'sus': (0, 5, 7), '9': (0, 4, 10, 14), 'M9': (0, 4, 11, 14), 'm9': (0, 3, 10, 14)}
def chord(s): m = re.match(r'([A-G])([#b]?)(.*)', s); return (PC[m[1].lower()] + {'#': 1, 'b': -1, '': 0}[m[2]]) % 12, CH[m[3]]
def voic(c, lo=55): r, iv = chord(c); return sorted((lo + ((r + i - lo) % 12)) for i in iv)
P = dict(piano=0, ep=4, cel=8, glock=9, box=10, vib=11, mar=12, xyl=13, dulc=15, acc=21, nyl=24, steel=25, jazz=26, clean=27, mute=28, up=32, fbass=33, slap=36, violin=40, pizz=45, harp=46, str=48, choir=52, tpt=56, mtpt=59, brass=61, sax=65, clar=71, flute=73, rec=74, pan=75, whis=78, ocar=79, koto=107, kal=108, steeld=114, taiko=116)
KIT = dict(k=36, s=38, r=37, h=42, o=46, c=49, t=45, T=48, b=54, g=69, G=70, w=76, W=77, C=39, q=56, H=63, L=64, d=51, y=81, B=35, p=44, z=82)
class Song:
    def __init__(s, bpm, bars, beats=4, swing=0., tr=0): s.bpm, s.bars, s.beats, s.sw, s.tr, s.ev, s.pr, s.n = bpm, bars, beats, swing, tr, [], {}, 0; s.cells = beats * 2
    def chan(s, name, vol=90, pan=64, rev=30):
        if name == 'drums': ch = 9
        else: ch = s.n + (s.n >= 9); s.n += 1
        s.pr[ch] = (P.get(name, 0), vol, pan, rev); return ch
    def note(s, ch, bar, cell, n, L, v):  # cell นับเป็นเขบ็ต ช่องคี่เลื่อนตามสวิง
        f = cell % 1; c = int(cell); t = bar * s.cells + c + f; off = s.sw * (c % 2 + (f if c % 2 == 0 else -f * 0)) if s.sw else 0
        a = (t + off) * TPB / 2 + rng.normal(0, 3); n += 0 if ch == 9 else s.tr; s.ev.append((max(0, a), ch, int(n), int(np.clip(v + rng.normal(0, 4), 8, 127)), max(30, L * TPB / 2 - 12)))
    def mel(s, ch, bar, txt, v=95, up=0, harm=None, chords=None):  # harm: เติมเสียงประสานล่างจากคอร์ด
        for b, line in enumerate(x for x in txt.split('|') if x.strip()):
            q = line.split(); assert len(q) in (s.cells, s.cells * 2), (len(q), line); st = s.cells / len(q); i = 0
            while i < len(q):
                if q[i] in '.-': i += 1; continue
                j = i + 1
                while j < len(q) and q[j] == '-': j += 1
                for k in q[i].split('/'):
                    n = nn(k) + up; acc = 6 if i * st % 4 == 0 else 0; s.note(ch, bar + b, i * st, n, (j - i) * st, v + acc)
                    if harm and (j - i) * st >= 1:
                        hs = chords[bar + b].split('/'); r, iv = chord(hs[int(i / len(q) * len(hs))]); c = [m for m in range(n - 9, n - 2) if (m - r) % 12 in [x % 12 for x in iv]]
                        if c: s.note(ch, bar + b, i * st, c[-1], (j - i) * st, v - 18)
                i = j
    def comp(s, ch, bars, prog, pat, v=70, lo=55, strum=0, L=1., arp=False):  # pat: ตัวเลข = ลำดับในอาร์เปจ์ x = ทั้งคอร์ด
        for b in bars:
            hs = prog[b].split('/'); N = pat[b % len(pat)] if isinstance(pat, (list, tuple)) else pat; st = s.cells / len(N)
            for i, x in enumerate(N):
                if x in '.-': continue
                V = voic(hs[min(len(hs) - 1, int(i / len(N) * len(hs)))], lo); k = 1
                while i + k < len(N) and N[i + k] == '-': k += 1
                if x in 'xX': [s.note(ch, b, i * st + j * strum, n, L * k * st, v + 14 * (x == 'X')) for j, n in enumerate(V)]
                else: j = int(x); s.note(ch, b, i * st, V[j % len(V)] + 12 * (j // len(V)), L * k * st, v)
    def bass(s, ch, bars, prog, pat, v=88, lo=36, L=.9):  # r ราก 5 ห้า 8 อ็อกเทฟ 3 สาม a โน้ตนำเข้าห้องถัดไป
        for b in bars:
            hs = prog[b].split('/'); N = pat[b % len(pat)] if isinstance(pat, (list, tuple)) else pat; st = s.cells / len(N)
            for i, x in enumerate(N):
                if x in '.-': continue
                r, iv = chord(hs[min(len(hs) - 1, int(i / len(N) * len(hs)))]); R0 = lo + ((r - lo) % 12); nx = lo + ((chord(prog[(b + 1) % len(prog)].split('/')[0])[0] - lo) % 12); k = 1
                while i + k < len(N) and N[i + k] == '-': k += 1
                s.note(ch, b, i * st, {'r': R0, '5': R0 + iv[2] if R0 + iv[2] < lo + 15 else R0 + iv[2] - 12, '8': R0 + 12, '3': R0 + iv[1], '6': R0 + 9, 'a': nx + (1 if nx < R0 else -1)}[x], L * k * st, v + 8 * (i == 0))
    def drums(self, bars, **pat):
        for k, N in pat.items():
            for b in bars:
                q = N[b % len(N)] if isinstance(N, (list, tuple)) else N; st = self.cells / len(q)
                for i, x in enumerate(q):
                    if x != '.': self.note(9, b, i * st, KIT[k], .3, {'x': 82, 'X': 108, 'o': 52, '-': 34}[x])
    def render(s, lufs=-17, warm=0., wide=.16):  # เล่นสองรอบแล้วเอารอบหลัง หางเสียงท้ายเพลงจึงต่อเข้าหัวเพลงพอดี
        T1 = s.bars * s.beats * TPB; mid = mido.MidiFile(ticks_per_beat=TPB); tr = mido.MidiTrack(); mid.tracks.append(tr); M = [(0, 0, mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(s.bpm)))]
        for ch, (p, v, pan, rev) in s.pr.items(): M += [(0, 1, mido.Message('program_change', channel=ch, program=p if ch != 9 else 0)), (0, 1, mido.Message('control_change', channel=ch, control=7, value=v)), (0, 1, mido.Message('control_change', channel=ch, control=10, value=pan)), (0, 1, mido.Message('control_change', channel=ch, control=91, value=rev)), (0, 1, mido.Message('control_change', channel=ch, control=93, value=0))]
        for r in range(3):
            for a, ch, n, v, L in s.ev:
                t = int(a) + r * T1
                if t < 2 * T1 + TPB * 4: M += [(t, 3, mido.Message('note_on', channel=ch, note=n, velocity=v)), (t + int(L), 2, mido.Message('note_off', channel=ch, note=n, velocity=0))]
        M.sort(key=lambda m: (m[0], m[1])); at = 0
        for t, _, m in M: tr.append(m.copy(time=t - at)); at = t
        f = f'/tmp/_song{os.getpid()}'; mid.save(f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-g', '.5', '-r', str(SR), '-o', 'synth.chorus.active=0', '-o', 'synth.reverb.room-size=.5', '-o', 'synth.reverb.level=.45', '-o', 'synth.polyphony=512', '-F', f + '.wav', SF, f + '.mid'], check=True, capture_output=True); x = load(f + '.wav', 2); os.remove(f + '.wav'); os.remove(f + '.mid')
        d = s.bars * s.beats * 60 / s.bpm; n = int(round(d * SR)); y = x[n:2 * n + int(.4 * SR)].astype('f8')
        y = hp(y, 38); y = y + .22 * hp(y, 4500, 1) - .18 * bp(y, 220, 420, 1) if not warm else lp(y, 11000 - 5000 * warm) # เกลาย่านขุ่น เติมความใส
        e = np.sqrt(np.maximum(1e-9, lp((y ** 2).mean(1), 6, 1))); g = np.minimum(1, (e / (np.median(e) * 1.5)) ** -.45); y = y * g[:, None]  # คอมเพรสเบา ๆ
        return level(loop(y, d, .03), lufs, .8), d
S = {}
def song(f): S[f.__name__] = f; return f
seqb = lambda *r: [b for a in r for b in (range(*a) if isinstance(a, tuple) else [a])]
# ---------- หน้าแรก: สดใส อบอุ่น มีเสียงผิวปาก ----------
@song
def home():
    s = Song(108, 32, swing=.16, tr=0); A = 'C Am7 Dm7 G7 C Am7 F/G C'.split(); B = 'F G Em7 Am7 Dm7 G7 C C7'.split(); p = A + A + B + A[:6] + ['F/G', 'C']
    uk, wh, gl, ba, d, pz, cl, st = s.chan('nyl', 88, 44), s.chan('whis', 74, 70, 60), s.chan('glock', 60, 84, 50), s.chan('up', 104, 62, 10), s.chan('drums', 84), s.chan('pizz', 86, 90, 40), s.chan('clar', 76, 36, 50), s.chan('str', 48, 64, 70)
    m = 'g5 - e5 - g5 - a5 g5 | e5 - - - . c5 d5 e5 | f5 - d5 - f5 - g5 f5 | d5 - - - . . g5 - | g5 - e5 - g5 - c6 b5 | a5 - - e5 - - . e5 | f5 - a5 - g5 - b4 - | c5 - - - . . . . |'
    n = 'a5 - - g5 f5 - e5 f5 | g5 - - - . d5 e5 f5 | g5 - - f5 e5 - d5 e5 | c5 - - - . a4 b4 c5 | d5 - f5 - a5 - g5 f5 | e5 - d5 - b4 - d5 - | c5 - e5 - g5 - c6 - | bb5 - - - g5 - . . |'
    s.comp(uk, range(32), p, ['x.xx.xx.', 'x.xx.xxx'], 62, 60, .06, .8); s.bass(ba, range(32), p, ['r..5r...', 'r..5r.a.'], 86); s.drums(range(32), k='x...x...', b='-x-x-x-x', r='..x...x.', g=['x-x-x-x-', 'x-x-xxx-']); s.drums([15, 31], s='......xx', T='....xx..'); s.drums([0, 16], c='o.......')
    s.mel(wh, 0, m, 92); s.mel(cl, 8, m, 84, -12, True, p); s.mel(gl, 8, m, 60, 12); s.mel(wh, 16, n, 90); s.mel(wh, 24, m, 94); s.mel(pz, 24, m, 78, -12, True, p); s.mel(gl, 24, m, 54, 12)
    s.comp(st, range(16, 32), p, 'x-------', 46, 60); s.comp(pz, seqb((8, 24)), p, '0.2.1.2.', 58, 60, 0, .5); return s.render(-18)
# ---------- ร้านคุณยาย: วอลทซ์ช้า ๆ อุ่น ๆ ----------
@song
def shop():
    s = Song(96, 32, 3, tr=0); A = 'F Dm7 Gm7 C7 F Dm7 Gm7/C7 F'.split(); B = 'Bb C7 Am7 Dm7 Gm7 C7 F F7'.split(); p = A + A + B + A
    gt, ac, cl, ba, bx, st, d = s.chan('nyl', 92, 50, 40), s.chan('acc', 58, 78, 50), s.chan('clar', 80, 42, 60), s.chan('up', 96, 64, 15), s.chan('box', 66, 84, 70), s.chan('str', 50, 64, 80), s.chan('drums', 58)
    m = 'a4 - c5 - f5 - | e5 - d5 - c5 - | d5 - bb4 - d5 - | c5 - - - g4 - | a4 - c5 - f5 - | g5 - f5 - a5 - | g5 - f5 - e5 - | f5 - - - . . |'
    n = 'd5 - f5 - bb5 - | bb5 - a5 g5 - - | a5 - g5 - e5 - | f5 - - - d5 - | bb4 - d5 - g5 - | f5 - e5 - g5 - | a5 - - - f5 - | eb5 - - - c5 - |'
    s.comp(gt, range(32), p, ['0.2.3.', '0.1.2.'], 66, 53, 0, 1.6); s.comp(gt, range(8, 32), p, '..x.x.', 44, 60, .05); s.bass(ba, range(32), p, ['r-----', 'r---5-'], 76); s.mel(cl, 0, m, 86); s.mel(ac, 8, m, 80, 0, True, p); s.mel(bx, 16, n, 80, 12); s.mel(cl, 16, n, 76); s.mel(ac, 24, m, 76, 0, True, p); s.mel(bx, 24, m, 66, 12); s.comp(st, range(8, 32), p, 'x-----', 42, 58); s.drums(range(8, 32), p='..o.o.', B='o.....', y='o.....'); return s.render(-19, .35)
# ---------- สตอรี่บอร์ด: เปียโนกับเครื่องสาย ----------
@song
def tale():
    s = Song(76, 16, tr=0); p = 'C G/B Am7 Em7 F C Dm7 G F G Em7 Am7 Dm7 G7 C G7'.replace('G/B', 'G').split(); pn, bx, st, hp_ = s.chan('piano', 82, 60, 60), s.chan('box', 58, 80, 80), s.chan('str', 60, 60, 90), s.chan('harp', 60, 44, 70)
    s.comp(pn, range(16), p, '0.2.3.2.', 52, 48, 0, 2); s.comp(st, range(16), p, 'x-------', 48, 55); s.comp(hp_, range(8, 16), p, '01234543', 44, 60, 0, 1.5)
    s.mel(pn, 0, 'e5 - - - g5 - e5 - | d5 - - - b4 - - - | c5 - - - e5 - c5 - | b4 - - - . . . . | a4 - - - c5 - f5 - | e5 - - - c5 - - - | d5 - - - f5 - e5 - | d5 - - - . . . . |', 74); s.mel(bx, 8, 'a5 - - - c6 - a5 - | g5 - - - b5 - g5 - | g5 - - - e5 - - - | c5 - - - e5 - - - | f5 - - - a5 - f5 - | f5 - - - d5 - b4 - | c5 - - - - - - - | d5 - - - . . . . |', 76); return s.render(-20, .3)
# ---------- ครัวทั้งเจ็ด  R = ช่วงโค้งสุดท้าย เร็วขึ้น สูงขึ้นหนึ่งเสียง และเครื่องเคาะแน่นขึ้น ----------
def kitchen(bpm, tr, prog, m, n, build, swing=0., lufs=-17):
    def go(R=False):
        s = Song(bpm * (1.17 if R else 1), 32, 4, swing, tr + (2 if R else 0)); A, B = prog; p = A + A + B + A; build(s, p, m, n, R)
        if R: s.chan('drums', s.pr.get(9, (0, 88))[1]); s.drums(range(32), k='x.x.x.x.', h='xoxoxoxoxoxoxoxo'); s.drums([7, 15, 23, 31], s='....xxxxxXxXXXXX')
        return s.render(lufs + (1 if R else 0))
    return go
def island(s, p, m, n, R):  # คาลิปโซ: สตีลดรัม มาริมบา
    sd, ma, uk, ba, d, fl = s.chan('steeld', 92, 74, 45), s.chan('mar', 92, 44, 30), s.chan('nyl', 74, 52, 30), s.chan('fbass', 96, 64, 5), s.chan('drums', 90), s.chan('flute', 70, 84, 50)
    s.comp(uk, range(32), p, 'x.xx.xx.', 60, 60, .04, .6); s.comp(ma, seqb((0, 16), (24, 32)), p, '0.21.231', 62, 55, 0, .6); s.bass(ba, range(32), p, 'r..5..8.', 92); s.drums(range(32), k='x..x....', r='...x..x.', G='xoxoxoxoxoxoxoxo', H='..x..x..', L='....x..x'); s.mel(sd, 0, m, 96); s.mel(sd, 8, m, 92, 0, True, p); s.mel(fl, 8, m, 70, 12); s.mel(ma, 16, n, 96, 0, True, p); s.mel(fl, 16, n, 72, 12); s.mel(sd, 24, m, 98, 0, True, p); s.drums([15, 31], T='....x.x.', t='.....x.x')
S['island'] = kitchen(126, 0, ('C F G C C F G C'.split(), 'F C G C F C D7 G'.split()), 'e5 - g5 e5 - c5 d5 e5 | f5 - a5 f5 - d5 - . | g5 - b5 g5 - d5 f5 g5 | e5 - - c5 - . g4 - | c5 - e5 g5 - e5 c6 - | a5 - f5 a5 - c6 a5 - | g5 a5 g5 f5 - d5 b4 - | c5 - - - . . . . |', 'a5 - - f5 - - a5 - | g5 - - e5 - . . . | b4 - d5 g5 - f5 d5 - | e5 - - g5 - . . . | a5 - c6 a5 - f5 a5 - | g5 - c6 g5 - e5 - . | f#5 - a5 f#5 - d5 e5 f#5 | g5 - - - g5 a5 b5 - |', island)
def market(s, p, m, n, R):  # ตลาดน้ำ: ขิม ระนาด ขลุ่ย ฉิ่ง
    kh, ra, kl, ba, d, ko = s.chan('dulc', 90, 40, 50), s.chan('mar', 96, 80, 25), s.chan('rec', 78, 62, 60), s.chan('up', 98, 64, 8), s.chan('drums', 84), s.chan('koto', 62, 90, 40)
    s.comp(kh, range(32), p, ['0212321202123212', '0121232101212321'], 54, 60, 0, 1.4); s.bass(ba, range(32), p, ['r...5...', 'r...5.6.'], 90); s.drums(range(32), y='o...x...', z='..o...o.', H='x..x..x.', L='..x..x.x', k='x.......', w='....o..o'); s.mel(ra, 0, m, 94); s.mel(kl, 8, m, 88); s.mel(ra, 8, m, 72, 12); s.mel(kl, 16, n, 90); s.mel(ko, 16, n, 74, -12); s.mel(ra, 24, m, 96); s.mel(kl, 24, m, 78, 0); s.mel(ko, 24, m, 60, 12); s.drums([7, 15, 23, 31], H='....xxxx', q='......x.')
S['market'] = kitchen(118, 0, ('C C Am G C C Am C'.split(), 'Am Am C C G G Am G'.split()), 'c5 d5 e5 g5 e5 d5 c5 d5 | e5 - g5 - a5 - g5 - | a5 g5 e5 d5 c5 d5 e5 g5 | d5 - - - . . g4 a4 | c5 d5 e5 g5 a5 c6 a5 g5 | e5 - g5 - c6 - a5 g5 | a5 g5 e5 g5 e5 d5 c5 a4 | c5 - - - . . . . |', 'a5 - - g5 a5 - c6 - | a5 - g5 e5 - - . . | g5 - - e5 g5 - a5 - | g5 - e5 d5 - - . . | d5 - - e5 g5 - a5 - | g5 - e5 d5 b4 - d5 - | e5 g5 a5 c6 a5 g5 e5 g5 | d5 - - - g5 - a5 - |', market)
def ice(s, p, m, n, R):  # ลานน้ำแข็ง: เซเลสตา พิซซิกาโต กระพรวน
    ce, pz, st, ba, d, cl = s.chan('cel', 98, 78, 55), s.chan('pizz', 100, 46, 35), s.chan('str', 52, 60, 70), s.chan('up', 96, 64, 10), s.chan('drums', 76), s.chan('clar', 76, 40, 50)
    s.comp(pz, range(32), p, ['0.x.1.x.', '0.x.2.x.'], 66, 55, 0, .5); s.bass(ba, range(32), p, ['r...5...', 'r...5.a.'], 84); s.drums(range(32), k='x...x...', r='..x...x.', b='xoxoxoxoxoxoxoxo'); s.mel(ce, 0, m, 98, 0); s.mel(cl, 8, m, 84, -12); s.mel(ce, 8, m, 80, 12); s.mel(cl, 16, n, 86); s.mel(ce, 16, n, 68, 12); s.mel(ce, 24, m, 100, 0, True, p); s.mel(pz, 24, m, 80, 0); s.comp(st, range(8, 32), p, 'x-------', 48, 60); s.drums([15, 31], y='x.x.x.x.')
S['ice'] = kitchen(122, 2, ('C E7 Am7 D7 Dm7 G7 C G7'.split(), 'Am7 Em7 F C Dm7 A7 D7 G7'.split()), 'g5 - . e5 - . g5 - | g#5 - . e5 - . d5 - | c5 d5 e5 a5 - e5 c5 - | f#5 - - - . a5 - . | a5 - f5 d5 - f5 a5 - | g5 f5 e5 d5 b4 - d5 - | c5 - e5 g5 c6 - . . | b5 - g5 - . . . . |', 'c6 - b5 a5 - e5 a5 - | b5 - g5 e5 - . . . | a5 - g5 f5 - c5 f5 - | g5 - e5 c5 - . . . | f5 - a5 f5 - d5 f5 - | e5 - g5 e5 - c#5 e5 - | f#5 - a5 c6 - a5 f#5 - | g5 - a5 - b5 - . . |', ice, .2)
def sunset(s, p, m, n, R):  # อ่าวตะวันตก: บอสซาโนวา
    gt, fl, vb, ba, d, sx = s.chan('nyl', 94, 46, 35), s.chan('flute', 84, 72, 55), s.chan('vib', 76, 88, 50), s.chan('up', 104, 62, 8), s.chan('drums', 80), s.chan('sax', 70, 40, 50)
    s.comp(gt, range(32), p, ['x..x..x.', '.x.x..x.'], 66, 55, .03, .8); s.bass(ba, range(32), p, 'r..55..r', 88, 36, .9); s.drums(range(32), k='x..xx..x', r=['x..x..x.', '..x.x...'], G='xoxoxoxo', h='oooooooo'); s.mel(fl, 0, m, 90); s.mel(sx, 8, m, 78, -12); s.mel(vb, 8, m, 66, 0, True, p); s.mel(vb, 16, n, 88); s.mel(fl, 16, n, 72); s.mel(fl, 24, m, 92); s.mel(sx, 24, m, 64, -12, True, p); s.comp(vb, range(0, 8), p, 'x-----..', 44, 60)
S['sunset'] = kitchen(132, 0, ('FM7 FM7 G7 G7 Gm7 C7 FM7 C7'.split(), 'BbM7 Bbm6 Am7 D7 Gm7 C7 FM7 F7'.split()), 'a5 - - g5 - e5 - f5 | - - c5 - e5 - g5 - | f5 - - d5 - b4 - d5 | - - - - . f5 g5 a5 | bb5 - - a5 - g5 - f5 | - - e5 - d5 - bb4 - | c5 - - e5 - a5 - g5 | - - - - . . . . |', 'd6 - - c6 - a5 - bb5 | - - g5 - f5 - db5 - | e5 - - g5 - c6 - a5 | - - f#5 - . d5 e5 f#5 | g5 - - bb5 - a5 - g5 | - - e5 - g5 - bb5 - | a5 - - - e5 - f5 g5 | a5 - - - . . . . |', sunset)
def street(s, p, m, n, R):  # ตลาดกลางคืน: ฟังก์
    cv, sl, br, ep, d, sx, gt = s.chan('clean', 74, 40, 20), s.chan('slap', 104, 64, 4), s.chan('brass', 78, 74, 40), s.chan('ep', 80, 84, 35), s.chan('drums', 98), s.chan('sax', 84, 54, 40), s.chan('mute', 70, 90, 15)
    s.comp(gt, range(32), p, ['0.0101.00.1.01.1'], 60, 57, 0, .4); s.comp(cv, range(32), p, '...x..x....x..x.', 62, 62, .02, .5); s.bass(sl, range(32), p, ['r..r..8.r.5.8..5', 'r..r..8.r.8.5.a.'], 94, 33, .8); s.drums(range(32), k=['x..x..x...x.....', 'x..x..x.x....x..'], s='....X..o.o..X..o', h='xoxoxoxoxoxoxxxo', o='..............x.'); s.comp(ep, range(32), p, 'x---..x-..x-....', 54, 58); s.mel(sx, 0, m, 94); s.mel(br, 8, m, 84, 0, True, p); s.mel(sx, 16, n, 94); s.comp(br, range(16, 24), p, 'X...........X.X.', 78, 62, 0, .6); s.mel(br, 24, m, 88, 0, True, p); s.mel(sx, 24, m, 80); s.drums([15, 31], C='....x.x.xx..xxxx')
S['street'] = kitchen(112, 0, ('Am7 Am7 D7 D7 Am7 Am7 F7 E7'.split(), 'Dm7 Dm7 Am7 Am7 Dm7 Dm7 F7 E7'.split()), 'a4 . c5 . d5 eb5 d5 c5 | a4 - . g4 a4 - . . | f#4 . a4 . c5 d5 c5 a4 | d5 - - - . . . . | a5 . g5 . e5 g5 e5 d5 | c5 - . a4 c5 - d5 e5 | eb5 - d5 c5 - a4 c5 - | b4 - - e5 - . . . |', 'f5 - - e5 d5 - c5 d5 | - - . a4 c5 d5 f5 - | e5 - - d5 c5 - a4 c5 | - - . . . . . . | f5 - - e5 d5 - f5 a5 | - - g5 f5 d5 - . . | eb5 - c5 eb5 - f5 eb5 - | e5 - - g#5 - b5 - . |', street, .1)
def snow(s, p, m, n, R):  # ทะเลสาบหิมะ: โพลกา แอคคอร์เดียน
    ac, gl, pz, tb, d, vi, hr = s.chan('acc', 80, 72, 40), s.chan('glock', 66, 88, 55), s.chan('pizz', 94, 44, 35), s.chan('up', 104, 62, 8), s.chan('drums', 84), s.chan('violin', 74, 38, 50), s.chan('harp', 60, 92, 60)
    s.comp(pz, range(32), p, '..x...x.', 74, 57, 0, .5); s.comp(ac, seqb((0, 8), (16, 24)), p, '..x...x.', 50, 57, 0, .4); s.bass(tb, range(32), p, ['r...5...', 'r...5.a.'], 94); s.drums(range(32), k='x...x...', s='..o...o.', b='oxoxoxox'); s.mel(vi, 0, m, 92); s.mel(ac, 8, m, 90, 0, True, p); s.mel(gl, 8, m, 64, 12); s.mel(gl, 16, n, 84, 12); s.mel(vi, 16, n, 82); s.comp(hr, range(16, 24), p, '01234321', 50, 60); s.mel(ac, 24, m, 94, 0, True, p); s.mel(vi, 24, m, 80, 12); s.drums([7, 15, 23, 31], s='....x.xx')
S['snow'] = kitchen(130, -3, ('C G7 C G7 C F G7 C'.split(), 'Am E7 Am E7 F C D7 G7'.split()), 'g5 - e5 g5 c6 - g5 - | f5 - d5 f5 b5 - f5 - | e5 g5 c6 g5 e5 - c5 - | d5 - e5 f5 g5 - . . | g5 - e5 g5 c6 - g5 - | a5 - f5 a5 c6 - a5 - | g5 a5 g5 f5 d5 - b4 - | c5 - e5 - c5 - . . |', 'a5 - e5 - c6 - a5 - | g#5 - e5 - b5 - g#5 - | a5 b5 c6 b5 a5 - e5 - | g#5 - - - e5 - . . | f5 - a5 - c6 - a5 - | g5 - e5 - c6 - g5 - | f#5 g5 a5 b5 c6 - a5 - | b5 - g5 - g5 a5 b5 - |', snow)
def yacht(s, p, m, n, R):  # เรือยอชต์: สกา เครื่องเป่า
    og, br, tp, ba, d, sx, ma = s.chan('jazz', 84, 40, 20), s.chan('brass', 76, 80, 40), s.chan('mtpt', 80, 68, 45), s.chan('fbass', 104, 64, 5), s.chan('drums', 92), s.chan('sax', 80, 48, 40), s.chan('mar', 78, 90, 30)
    s.comp(og, range(32), p, '.x.x.x.x', 72, 60, .02, .4); s.bass(ba, range(32), p, ['r.3.5.6.', 'r.3.5.a.'], 94, 34); s.drums(range(32), k='..x...x.', r='..x...x.', h='xoxoxoxo', o='.......x'); s.mel(tp, 0, m, 92); s.mel(br, 8, m, 84, 0, True, p); s.mel(ma, 8, m, 70, 12); s.mel(sx, 16, n, 92); s.comp(ma, range(16, 24), p, '0.12.231', 60, 60, 0, .5); s.mel(br, 24, m, 86, 0, True, p); s.mel(tp, 24, m, 88); s.drums([7, 15, 23, 31], s='....x.xx'); s.drums([0, 8, 16, 24], c='x.......')
S['yacht'] = kitchen(136, 0, ('F Dm7 Gm7 C7 F Dm7 Gm7/C7 F'.split(), 'Bb C7 F Dm7 Bb C7 F C7'.split()), 'c5 f5 a5 - g5 f5 a5 - | f5 - d5 - . c5 d5 f5 | g5 - bb5 - a5 g5 bb5 - | g5 - e5 - . . c5 - | c5 f5 a5 - g5 f5 c6 - | a5 - f5 - . d5 f5 a5 | g5 - bb5 - c6 bb5 g5 e5 | f5 - . c5 f5 - . . |', 'd6 - bb5 - f5 - bb5 d6 | c6 - g5 - e5 - . . | a5 - c6 - a5 - f5 a5 | f5 - d5 - . . . . | bb5 - d6 - bb5 - f5 - | g5 - bb5 - c6 - bb5 - | a5 g5 f5 g5 a5 - c6 - | bb5 - g5 - e5 - g5 - |', yacht)
def festival(s, p, m, n, R):  # ตลาดพลุยักษ์: ขบวนกลองยาว แตรวง ระนาด
    st, tp, ta, dr, tr, pi = s.chan('brass', 70, 80, 45), s.chan('tpt', 84, 66, 40), s.chan('taiko', 96, 64, 10), s.chan('drums', 94), s.chan('fbass', 100, 64, 8), s.chan('xyl', 78, 40, 35)
    s.bass(tr, range(32), p, ['r...5...', 'r.5.r.5.'], 92, 34); s.drums(range(32), k='x...x...', r='..x...x.', b='x.x.x.x.', h='xxxxxxxx', c='x.......'); s.drums(range(32), T='....x...', L='..x..x..')
    s.mel(st, 0, m, 92); s.mel(tp, 8, m, 90, 0, True, p); s.mel(tp, 16, n, 88); s.mel(pi, 8, m, 66, 12); s.mel(st, 24, n, 88, 0, True, p)
S['festival'] = kitchen(132, 0, ('D D A7 A7 G A7 D A7'.split(), 'G G D D A7 A7 D A7'.split()), 'a5 - . d6 - . a5 - | f#5 - . a5 - . e5 - | g5 - b5 - d6 - b5 - | a5 - - - . . . . | g5 - . b5 - . g5 - | f#5 - . g5 - . e5 - | d5 f#5 a5 - d6 - a5 - | a5 - - - . . . . |', 'd6 - . a5 - . f#5 - | d6 - . a5 - . e6 - | d6 - b5 - g5 - b5 - | a5 - - - . . . . | g5 b5 d6 - b5 - g5 - | a5 - c#6 - e6 - c#6 - | d6 - a5 - f#5 - d5 - | a5 - - - . . . . |', festival)
MAPS = ['island', 'market', 'ice', 'sunset', 'street', 'snow', 'yacht', 'festival']
