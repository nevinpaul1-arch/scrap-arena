# Cut Foundry District renders into: ground tiles, overlay sprites (one per structure group), minimap.
import json, math, io, base64, sys, os
import numpy as np
from PIL import Image, ImageFilter
F = json.load(open('/home/claude/r3d/foundry.json'))
OVC = json.load(open('/home/claude/r3d/fd_ovcol.json'))
full = np.array(Image.open('/home/claude/r3d/fd_full.png').convert('RGB'))
ground = np.array(Image.open('/home/claude/r3d/fd_ground.png').convert('RGB'))
lit = np.array(Image.open('/home/claude/r3d/fd_lit.png').convert('RGB'))
idim = np.array(Image.open('/home/claude/r3d/fd_id.png').convert('RGB')).astype(np.int32)
S = float(sys.argv[1]) if len(sys.argv) > 1 else 1.0   # art density multiplier: 1.5 = 1.65 px per game unit, sharper on phones
Q_BG, Q_OV = int(os.environ.get('QBG', 84)), int(os.environ.get('QOV', 88))
if S != 1:
    import cv2
    sr = cv2.dnn_superres.DnnSuperResImpl_create(); sr.readModel('/home/claude/sr/FSRCNN_x2.pb'); sr.setModel('fsrcnn', 2)
    def up(a):
        H0, W0 = a.shape[:2]; outp = np.zeros((H0 * 2, W0 * 2, 3), np.uint8); T, P = 512, 12
        bgr = a[..., ::-1]
        for y in range(0, H0, T):
            for x in range(0, W0, T):
                y0, x0 = max(0, y - P), max(0, x - P); y1, x1 = min(H0, y + T + P), min(W0, x + T + P)
                t = sr.upsample(np.ascontiguousarray(bgr[y0:y1, x0:x1]))
                oy, ox = (y - y0) * 2, (x - x0) * 2; hh, ww = min(T, H0 - y) * 2, min(T, W0 - x) * 2
                outp[y * 2:y * 2 + hh, x * 2:x * 2 + ww] = t[oy:oy + hh, ox:ox + ww]
        r = cv2.resize(outp, (round(W0 * S), round(H0 * S)), interpolation=cv2.INTER_AREA)
        bl = cv2.GaussianBlur(r, (0, 0), 1.1); r = cv2.addWeighted(r, 1.35, bl, -.35, 0)   # light unsharp
        return np.ascontiguousarray(r[..., ::-1])
    full, ground, lit = up(full), up(ground), up(lit)
    idim = np.array(Image.fromarray(idim.astype(np.uint8)).resize((full.shape[1], full.shape[0]), Image.NEAREST)).astype(np.int32)
Hh, Ww = full.shape[:2]
T = math.radians(25); BPU = F['bpu']; TK = math.cos(T)
px = lambda x: (x - F['bx0']) * BPU * S
py = lambda y: (y - F['by0']) * BPU * TK * S
# 1) ground: shadowed ground everywhere, lit floor inside every cover
bg = ground.copy()
for cv in F['covers']:
    x0, y0, x1, y1 = cv['r']
    a, b, c, d = int(px(x0)), int(py(y0)), int(math.ceil(px(x1))), int(math.ceil(py(y1)))
    bg[b:d, a:c] = (lit[b:d, a:c].astype(np.float32) * .82 + ground[b:d, a:c].astype(np.float32) * .18).astype(np.uint8)
FD_OUT = os.environ.get('FD_OUT')   # when set: also save lossless masters there, named like the game data refers to them
NAME = [None]
def webp_url(im, q):
    if FD_OUT and NAME[0]: os.makedirs(FD_OUT, exist_ok=True); im.save(os.path.join(FD_OUT, NAME[0] + '.png'))
    buf = io.BytesIO(); im.save(buf, 'WEBP', quality=q, method=6); return 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode(), len(buf.getvalue())
out = {'bg': [], 'ov': {}, 'mini': None}
tot = 0
NX, NY = (3, 3) if S > 1 else (2, 2)
for j in range(NY):
    for i in range(NX):
        a, b = i * Ww // NX, j * Hh // NY; c, d = (i + 1) * Ww // NX, (j + 1) * Hh // NY
        NAME[0] = 'bg_%d' % len(out['bg']); url, n = webp_url(Image.fromarray(bg[b:d, a:c]), Q_BG); tot += n
        out['bg'].append([url, a, b, c - a, d - b])
# 2) overlay sprites
base = {}
for it in F['items']:
    if it.get('ov'): base[it['ov']] = max(base.get(it['ov'], -1e9), it['r'][3])
for k, col in OVC.items():
    mask = (np.abs(idim - np.array(col)).sum(axis=2) <= 6)
    if not mask.any(): print('empty', k); continue
    mi = Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7 if S == 1 else 9))
    m2 = np.array(mi) > 0
    # inside the outline, only keep pixels where the full scene actually differs from the floor: the outlines are boxes,
    # and the floor left inside a box would otherwise sit as a pale square over the ground's shadow
    import scipy.ndimage as ndi
    ys0, xs0 = np.where(m2); a0, b0, c0, d0 = xs0.min(), ys0.min(), xs0.max() + 1, ys0.max() + 1
    dif = np.abs(full[b0:d0, a0:c0].astype(np.int16) - ground[b0:d0, a0:c0].astype(np.int16)).max(2) > 18
    dif = ndi.binary_closing(dif, np.ones((5, 5))); dif = ndi.binary_fill_holes(dif); dif = ndi.binary_dilation(dif, iterations=2)
    keep = np.zeros_like(m2); keep[b0:d0, a0:c0] = dif
    m3 = m2 & keep
    if m3.sum() > .5 * m2.sum(): m2 = m3      # fall back to the plain outline if the art barely differs from the floor
    else: print('kept outline for', k, round(m3.sum() / max(1, m2.sum()), 2))
    ys, xs = np.where(m2)
    a, b, c, d = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    rgba = np.zeros((d - b, c - a, 4), np.uint8)
    rgba[..., :3] = full[b:d, a:c]; rgba[..., 3] = np.array(Image.fromarray((m2[b:d, a:c] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8)))
    NAME[0] = 'ov_' + k; url, n = webp_url(Image.fromarray(rgba, 'RGBA'), Q_OV); tot += n
    out['ov'][k] = [url, int(a), int(b), int(c - a), int(d - b), base.get(k, 0)]
# 3) minimap: the full render, small
mini = Image.fromarray(full).resize((420, int(420 * Hh / Ww)), Image.LANCZOS)
NAME[0] = 'mini'; url, n = webp_url(mini, 80); tot += n; out['mini'] = url
out['img'] = [Ww, Hh]; out['s'] = S
json.dump(out, open('/home/claude/r3d/fd_assets.json', 'w'), separators=(',', ':'))
print('sprites', len(out['ov']), 'total KB', tot // 1024)
Image.fromarray(bg).resize((Ww // 4, Hh // 4)).save('/home/claude/shots/fd_bg_small.png')
