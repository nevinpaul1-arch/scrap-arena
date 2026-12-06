# Foundry art -> repo: chat's 2x buildings swapped in, every picture saved as AVIF (small) and WebP (for phones without AVIF).
import json, os, numpy as np
from PIL import Image, ImageFilter
M = '/tmp/fd_out'; RT = '/home/claude/incoming/fd_redraw/runtime'; REPO = '/home/claude/scrap-arena/src'
OUT = REPO + '/assets/foundry'; os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT): os.remove(os.path.join(OUT, f))
two_x = ['shopn0', 'shopn1', 'shopn2', 'plant', 'pump', 'bridge', 'shed', 'park', 'tanks', 'office', 'skip']
fda = json.load(open('/home/claude/r3d/fd_assets.json'))
sizes = {'webp': 0, 'avif': 0}
def save(im, name, q_webp, q_avif):
    im.save(f'{OUT}/{name}.webp', 'WEBP', quality=q_webp, method=6, alpha_quality=90)
    im.save(f'{OUT}/{name}.avif', 'AVIF', quality=q_avif, speed=4)
    for e in sizes: sizes[e] += os.path.getsize(f'{OUT}/{name}.{e}')
for i, t in enumerate(fda['bg']):
    save(Image.open(f'{M}/bg_{i}.png').convert('RGB'), f'bg_{i}', 78, 50); t[0] = f'foundry/bg_{i}.webp'
for k, v in fda['ov'].items():
    mine = Image.open(f'{M}/ov_{k}.png').convert('RGBA')
    if k in two_x:   # chat's 2x painting, cut with the same outline as the 1x piece
        hi = Image.open(f'{RT}/{k}_2x.webp').convert('RGBA')
        a_mine = mine.getchannel('A').resize(hi.size, Image.BICUBIC).filter(ImageFilter.GaussianBlur(.6))
        a = np.minimum(np.array(hi.getchannel('A')), np.array(a_mine)); hi.putalpha(Image.fromarray(a)); im = hi
    else:
        im = mine
    save(im, f'ov_{k}', 86, 55); v[0] = f'foundry/ov_{k}.webp'
save(Image.open(f'{M}/mini.png').convert('RGB'), 'mini', 80, 55); fda['mini'] = 'foundry/mini.webp'
json.dump(fda, open(REPO + '/data/fd_assets.json', 'w'), indent=1)
print({e: f'{n // 1024} KB' for e, n in sizes.items()})
