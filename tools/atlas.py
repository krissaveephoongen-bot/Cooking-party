# รวมไอคอน art/ui/ico ตามรายการ CP.PICS เป็นแผ่นเดียว (ลดจำนวนไฟล์ตอนเปิดเกม)  รันใหม่เมื่อเพิ่มหรือแก้ไอคอน: python3 tools/atlas.py
import hashlib, os, subprocess
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); W = 7; S = 256; G = 4  # G = ช่องไฟรอบไอคอน กันสีข้างกันรั่ว
names = subprocess.run(['node', '-e', "require('./js/icons.js');console.log(CP.PICS.join(' '))"], cwd=R, capture_output=True, text=True, check=True).stdout.split()
assert len(names) <= W * W, 'แผ่นเต็ม เพิ่ม W ที่นี่และใน js/icons.js'
o = Image.new('RGBA', (W * (S + 2 * G), W * (S + 2 * G))); meta = []
for i, n in enumerate(names):
    p = os.path.join(R, 'art/ui/ico', n + '.webp'); o.paste(Image.open(p).convert('RGBA').resize((S, S)), (i % W * (S + 2 * G) + G, i // W * (S + 2 * G) + G)); meta.append(n + ' ' + hashlib.sha256(open(p, 'rb').read()).hexdigest()[:12])
o.save(os.path.join(R, 'art/ui/icons.webp'), quality=86, alpha_quality=100, method=6)
open(os.path.join(R, 'tools/atlas.txt'), 'w').write('\n'.join(meta) + '\n'); print(len(names), 'ไอคอน', os.path.getsize(os.path.join(R, 'art/ui/icons.webp')) // 1024, 'KB')
