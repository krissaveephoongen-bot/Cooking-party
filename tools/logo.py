# วาดโลโก้: ตัวอักษรแปลงเป็นเส้นแล้ว ไม่ต้องใช้ฟอนต์ตอนแสดงผล
# ฟอนต์ต้นแบบ: Lilita One (OFL) จาก @fontsource/lilita-one  ใช้: python3 tools/logo.py ไฟล์ฟอนต์.woff2 art/ui/logo.svg
import sys,math
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
F=TTFont(sys.argv[1]);OUT=sys.argv[2];gs=F.getGlyphSet();cm=F.getBestCmap();U=F['head'].unitsPerEm
def glyph(ch,x,y,size,rot):
    g=gs[cm[ord(ch)]];k=size/U;a=math.radians(rot);w=g.width*k;c,s=math.cos(a),math.sin(a);cx,cy=x+w/2,y-size*.33
    m=(k*c,k*s,k*s,-k*c,cx-(w/2)*c-(size*.33)*s, cy-(w/2)*s+(size*.33)*c)
    p=SVGPathPen(gs,ntos=lambda v:('%.1f'%v).rstrip('0').rstrip('.'));g.draw(TransformPen(p,m));return p.getCommands(),w,cx,cy
def word(t,x0,base,size,arc,rots,gap):
    out=[];x=x0;W=sum(gs[cm[ord(c)]].width*size/U+gap for c in t)-gap;L=[]
    for c,r in zip(t,rots):
        w=gs[cm[ord(c)]].width*size/U;u=((x+w/2)-x0-W/2)/(W/2);d,_,cx,cy=glyph(c,x,base+arc*u*u,size,r+arc*u*.16);L.append((c,d,cx,cy,w));x+=w+gap
    return L,W
A,WA=word('Cooking',92,268,250,26,[-7,0,0,3,-2,3,7],2)
B,WB=word('Party',250,476,236,-14,[-5,3,-3,4,-4],2)
oo=[(a[2],a[3]-2) for a in A if a[0]=='o'];R=70
top=''.join(a[1] for a in A if a[0]!='o');bot=''.join(b[1] for b in B)
INK='#3a1c22'
rings=''.join(f'<circle cx="{x:.1f}" cy="{y+8:.1f}" r="{R}"/>' for x,y in oo)
handle=f'<path d="M{oo[0][0]-10:.0f} {oo[0][1]-50:.0f}l-34 -92q-6 -18 11 -24t24 11l34 92z"/>'
hat=lambda x,y:f'M{x-44:.0f} {y-44:.0f}l-7 -40c-34 -4 -36 -50 -2 -54c6 -34 56 -42 70 -14c26 -14 56 6 48 32c22 12 12 44 -16 42l-3 38q-46 -18 -90 -4z'
x1,y1=oo[0];x2,y2=oo[1];y1+=8;y2+=8
ears=f'<path d="M{x2-64:.0f} {y2-20:.0f}l-4 -66q1 -12 13 -7l50 30z"/><path d="M{x2+64:.0f} {y2-20:.0f}l4 -66q-1 -12 -13 -7l-50 30z"/>'
hatp=f'<g transform="rotate(9 {x2:.0f} {y2:.0f})"><path d="{hat(x2-4,y2-14)}"/></g>'
allp=f'<path d="{top}"/>{rings}{handle}{ears}{hatp}';allb=f'<path d="{bot}"/>'
def star(x,y,r,c,rot=0):
    p=[]
    for i in range(10):
        a=math.radians(rot-90+36*i);q=r if i%2==0 else r*.48;p.append(f'{x+q*math.cos(a):.1f} {y+q*math.sin(a):.1f}')
    return f'<path d="M{"L".join(p)}z" fill="{c}" stroke="{INK}" stroke-width="9" stroke-linejoin="round" paint-order="stroke"/>'
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="62 -14 938 578" role="img" aria-label="Cooking Party"><title>Cooking Party</title>
<defs><linearGradient id="w" x1="0" y1="80" x2="0" y2="300" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fff6de"/><stop offset="1" stop-color="#ffdf9c"/></linearGradient>
<linearGradient id="y" x1="0" y1="300" x2="0" y2="500" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffe45c"/><stop offset=".5" stop-color="#ffc21f"/><stop offset="1" stop-color="#ff8a1c"/></linearGradient>
<linearGradient id="r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6a4d"/><stop offset="1" stop-color="#dd2f2a"/></linearGradient><radialGradient id="e" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffe773"/><stop offset="1" stop-color="#ff9d14"/></radialGradient><radialGradient id="c" cx=".45" cy=".3" r=".8"><stop offset="0" stop-color="#ffbf66"/><stop offset="1" stop-color="#ee8a2c"/></radialGradient>
<clipPath id="ct"><path d="{top}"/></clipPath><clipPath id="cb"><path d="{bot}"/></clipPath></defs>
<g stroke-linejoin="round" stroke-linecap="round">
<g fill="{INK}" stroke="{INK}" stroke-width="50" transform="translate(0 16)">{allp}{allb}</g><g fill="{INK}" stroke="{INK}" stroke-width="50">{allp}{allb}</g>
<g fill="#e5372c" stroke="#e5372c" stroke-width="32">{allp}{allb}</g>
<g fill="{INK}" stroke="{INK}" stroke-width="18" transform="translate(0 9)">{allp}{allb}</g><g fill="{INK}" stroke="{INK}" stroke-width="18">{allp}{allb}</g>
<path d="{top}" fill="#e0a75a" transform="translate(0 7)"/><path d="{top}" fill="url(#w)"/><path d="{bot}" fill="#c9540f" transform="translate(0 7)"/><path d="{bot}" fill="url(#y)"/>
<g clip-path="url(#ct)"><path d="M60 196Q550 128 1040 196V60H60z" fill="#fff" opacity=".75"/></g><g clip-path="url(#cb)"><path d="M200 384Q550 420 900 372V260H200z" fill="#fff" opacity=".28"/></g>
<g fill="url(#r)">{handle}</g><circle cx="{x1:.1f}" cy="{y1:.1f}" r="{R}" fill="#4a4550"/><circle cx="{x1:.1f}" cy="{y1:.1f}" r="{R-5}" fill="none" stroke="#7d7787" stroke-width="7"/><circle cx="{x1:.1f}" cy="{y1:.1f}" r="{R-14}" fill="#2f2b36"/>
<path d="M{x1-46:.0f} {y1+4:.0f}c-8 -26 14 -34 26 -42s34 -16 48 2s28 14 24 38s-18 20 -26 34s-34 14 -46 4s-20 -14 -26 -36z" fill="#fff"/><circle cx="{x1+1:.1f}" cy="{y1-3:.1f}" r="23" fill="url(#e)"/><ellipse cx="{x1-7:.1f}" cy="{y1-12:.1f}" rx="8" ry="5" fill="#fff" opacity=".85" transform="rotate(-30 {x1-7:.0f} {y1-12:.0f})"/>
<g fill="#f29a3d">{ears}</g><path d="M{x2-56:.0f} {y2-44:.0f}l-2 -30l26 16zM{x2+56:.0f} {y2-44:.0f}l2 -30l-26 16z" fill="#ffb9a8"/><circle cx="{x2:.1f}" cy="{y2:.1f}" r="{R}" fill="url(#c)"/>
<path d="M{x2-68:.0f} {y2+4:.0f}q16 -2 22 4M{x2-64:.0f} {y2+24:.0f}q14 -5 22 -1M{x2+68:.0f} {y2+4:.0f}q-16 -2 -22 4M{x2+64:.0f} {y2+24:.0f}q-14 -5 -22 -1" stroke="#c9641c" stroke-width="7" fill="none"/>
<ellipse cx="{x2:.1f}" cy="{y2+28:.1f}" rx="33" ry="25" fill="#fff4dd"/><ellipse cx="{x2-26:.1f}" cy="{y2-3:.1f}" rx="9" ry="12" fill="{INK}"/><ellipse cx="{x2+26:.1f}" cy="{y2-3:.1f}" rx="9" ry="12" fill="{INK}"/><circle cx="{x2-23:.1f}" cy="{y2-8:.1f}" r="3.6" fill="#fff"/><circle cx="{x2+29:.1f}" cy="{y2-8:.1f}" r="3.6" fill="#fff"/>
<path d="M{x2-13:.0f} {y2+27:.0f}q13 5 26 0q-2 21 -13 21t-13 -21z" fill="#b3262c" stroke="{INK}" stroke-width="4"/><path d="M{x2-8:.0f} {y2+14:.0f}h16q-2 9 -8 9t-8 -9z" fill="#ef6a72"/>
<g transform="rotate(9 {x2:.0f} {y2:.0f})"><path d="{hat(x2-4,y2-14)}" fill="#fff"/><path d="M{x2-46:.0f} {y2-70:.0f}q44 -14 90 4l-2 -18q-46 -14 -91 -4z" fill="#e5372c"/><path d="M{x2-22:.0f} {y2-92:.0f}v-18M{x2+8:.0f} {y2-92:.0f}v-22" stroke="#e3d4bd" stroke-width="6" fill="none"/></g>
</g>
{star(196,424,38,'#ffd23a',-14)}{star(900,404,44,'#ffd23a',16)}{star(966,486,24,'#7fd6c8',-8)}{star(142,506,22,'#ff8a6b',12)}
</svg>'''
open(OUT,'w').write(svg);print(len(svg),WA,WB,oo)
