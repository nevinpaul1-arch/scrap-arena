# Rebuild the two Foundry scrap piles as stacks of the clay crushed-car cubes chat made for the Waves obstacles (same outline, no seams).
import json, colorsys, numpy as np
from PIL import Image, ImageFilter, ImageEnhance
ovc = json.load(open('/home/claude/r3d/fd_ovcol.json'))
idim = np.array(Image.open('/home/claude/r3d/fd_id.png').convert('RGB')).astype(np.int32)
full = Image.open('/home/claude/r3d/fd_full.png').convert('RGBA'); ground = Image.open('/home/claude/r3d/fd_ground.png').convert('RGBA'); lit = Image.open('/home/claude/r3d/fd_lit.png').convert('RGBA')
from scipy import ndimage
ground0 = ground.copy()
s = Image.open('/home/claude/incoming/elements/obstacles/junk_crushed.png').convert('RGBA'); s = s.crop(s.getbbox())
def cut(box, drop_green=False, minx=None):
    c = np.array(s.crop(box)).copy()
    if drop_green:
        r, g, b = c[..., 0].astype(int), c[..., 1].astype(int), c[..., 2].astype(int); c[(g > r + 12) & (g > b + 8), 3] = 0
    if minx is not None: c[:, :minx, 3] = 0
    im = Image.fromarray(c); return im.crop(im.getbbox())
cubes = [cut((0, 0, 341, 262), drop_green=True), cut((338, 0, 675, 272), minx=6), cut((168, 220, 500, 470))]
def hue(im, dh):
    a = np.array(im).astype(np.float32) / 255; rgb = a[..., :3]
    mx, mn = rgb.max(2), rgb.min(2); import matplotlib.colors as mc
    hsv = mc.rgb_to_hsv(rgb); hsv[..., 0] = (hsv[..., 0] + dh) % 1; a[..., :3] = mc.hsv_to_rgb(hsv)
    return Image.fromarray((a * 255).astype(np.uint8))
variants = cubes + [hue(cubes[1], -.12), hue(cubes[2], .5), hue(cubes[0], .08), hue(cubes[1], .45)]   # red, blue, green, purple, teal, orange, rust
rng = np.random.default_rng(11)
def piece(scale):
    q = variants[rng.integers(len(variants))]
    if rng.random() < .5: q = q.transpose(Image.FLIP_LEFT_RIGHT)
    k = scale * rng.uniform(.93, 1.05); q = q.resize((max(1, round(q.width * k)), max(1, round(q.height * k))), Image.LANCZOS)
    q = q.rotate(rng.uniform(-7, 7), resample=Image.BICUBIC, expand=True)
    rgb = ImageEnhance.Brightness(q.convert('RGB')).enhance(rng.uniform(.9, 1.04)).convert('RGBA'); rgb.putalpha(q.getchannel('A')); return rgb
for key, scale in (('scrap', 1.1 / 8 * .8), ('scrap2', 1.1 / 8 * .62)):
    m = (np.abs(idim - np.array(ovc[key])).sum(2) <= 6)
    m = ndimage.binary_fill_holes(ndimage.binary_closing(m, np.ones((31, 31)))) | m     # the old outline is a set of crates with gaps: treat the pile as one block
    core = m.copy(); m = ndimage.binary_dilation(m, iterations=7)                         # and cover chat's ragged fringe just outside it
    ys, xs = np.where(m); x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1; W, H = x1 - x0, y1 - y0
    # floor under the pile: the ground there, blurred (no ghost outlines) and darkened, so gaps read as deep shade
    base = ground0.crop((x0, y0, x1, y1)).filter(ImageFilter.GaussianBlur(6)); base = ImageEnhance.Brightness(base).enhance(.55).convert('RGBA')
    lay = Image.new('RGBA', (W, H), (0, 0, 0, 0)); p = piece(scale); cw, ch = p.size
    sy = ch * .62; ny = max(1, round((H - ch * .9) / sy) + 1) if key == 'scrap' else 1
    for r in range(ny):
        y = r * sy - ch * .12 if key == 'scrap' else (H - ch) / 2
        x = -cw * (.15 + .35 * (r % 2))
        while x < W - cw * .3:
            q = piece(scale); lay.alpha_composite(q, (int(x + rng.uniform(-2, 2)), int(y + rng.uniform(-2, 2)))); x += cw * rng.uniform(.86, .97)
    # cubes stay inside the core outline; the 7 px rim is shaded floor that fades into the ground
    lay_a = np.array(lay.getchannel('A')); lay_a[~core[y0:y1, x0:x1]] = 0; lay.putalpha(Image.fromarray(lay_a))
    base = ground0.crop((x0, y0, x1, y1)).filter(ImageFilter.GaussianBlur(6)); base = ImageEnhance.Brightness(base).enhance(.55).convert('RGBA')
    dist = ndimage.distance_transform_edt(m[y0:y1, x0:x1]); fade = np.clip(dist / 7, 0, 1)[..., None]
    g0 = np.array(ground0.crop((x0, y0, x1, y1))).astype(np.float32); bf = np.array(base).astype(np.float32)
    base = Image.fromarray((bf * fade + g0 * (1 - fade)).astype(np.uint8)); base.alpha_composite(lay)
    reg = np.array(full.crop((x0, y0, x1, y1))); bb = np.array(base); inside = m[y0:y1, x0:x1]; reg[inside] = bb[inside]
    full.paste(Image.fromarray(reg), (x0, y0))
    for L in (ground, lit):            # the gaps between the old crate outlines show the floor layers in game: give them the same heap
        g = np.array(L.crop((x0, y0, x1, y1))); g[inside] = bb[inside]; L.paste(Image.fromarray(g), (x0, y0))
    Image.fromarray(reg).resize((W * 2, H * 2), Image.NEAREST).save(f'/home/claude/shots/heap_{key}.png'); print(key, W, H, 'cube', (cw, ch), 'rows', ny)
full.convert('RGB').save('/home/claude/r3d/fd_full.png'); ground.convert('RGB').save('/home/claude/r3d/fd_ground.png'); lit.convert('RGB').save('/home/claude/r3d/fd_lit.png')
