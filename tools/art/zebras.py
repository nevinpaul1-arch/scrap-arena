"""Find the painted zebra crossings in the Foundry ground art and print them in world units.
Usage: python3 tools/art/zebras.py /path/to/fd_ground.png   (output pasted into DR_ZEBRA in 13b-delivery-hazards.js)"""
import json, math, sys, numpy as np
from PIL import Image
from scipy import ndimage
d = json.load(open('src/data/foundry.json')); TK = math.cos(json.load(open('src/data/arenas.json'))['TILT'] * math.pi / 180); b = d['bpu']
im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(int); r, g, bb = im[..., 0], im[..., 1], im[..., 2]
lab, n = ndimage.label((r > 175) & (g > 175) & (bb > 175) & (np.abs(r - bb) < 25) & (np.abs(r - g) < 20))
W = lambda px, py: (d['bx0'] + px / b, d['by0'] + py / (b * TK))
st = []
for i, s in enumerate(ndimage.find_objects(lab)):
    h = s[0].stop - s[0].start; w = s[1].stop - s[1].start; area = (lab[s] == i + 1).sum()
    if area >= 80 and area / (w * h) >= .75 and 2 < max(w, h) / max(1, min(w, h)) < 8 and 25 < max(w, h) < 80: st.append(((s[1].start + s[1].stop) / 2, (s[0].start + s[0].stop) / 2, w, h))
pts = np.array([(x, y) for x, y, w, h in st]); ori = [1 if w > h else 0 for x, y, w, h in st]; used = set(); out = []
for i in range(len(st)):
    if i in used: continue
    q = [i]; used.add(i); grp = [i]
    while q:
        k = q.pop()
        for j in range(len(st)):
            if j not in used and ori[j] == ori[k] and math.hypot(*(pts[j] - pts[k])) < 45: used.add(j); q.append(j); grp.append(j)
    if len(grp) >= 4:
        xs = [st[i][0] + sg * st[i][2] / 2 for i in grp for sg in (-1, 1)]; ys = [st[i][1] + sg * st[i][3] / 2 for i in grp for sg in (-1, 1)]
        x0, y0 = W(min(xs), min(ys)); x1, y1 = W(max(xs), max(ys)); out.append([round(x0), round(y0), round(x1), round(y1), ori[grp[0]]])
print(json.dumps(sorted(out), separators=(',', ':')))
