# Chat drew 4 loading doors on the warehouse where the old art had 3; move the yellow dock bumpers under the new doors and add the 4th.
import cv2, numpy as np
OX, OY = 1584, 628                     # crop origin of the warehouse front, in map pixels
def fix(path):
    im = cv2.imread(path)
    src = im[OY + 120:OY + 154, OX + 203:OX + 237].copy()        # bumper 2 (already under its door), with its shadow
    m = np.zeros(im.shape[:2], np.uint8)
    for cx in (87, 351):                                          # bumpers 1 and 3 sit 9 px left of their doors: erase
        m[OY + 122:OY + 152, OX + cx - 13:OX + cx + 15] = 255
    im = cv2.inpaint(im, m, 7, cv2.INPAINT_TELEA)
    h, w = src.shape[:2]; a = np.ones((h, w), np.float32)
    a = cv2.GaussianBlur(np.pad(np.ones((h - 6, w - 6), np.float32), 3), (0, 0), 1.5)[..., None]
    for cx in (96, 360, 499):                                     # under doors 1, 3 and 4
        x = OX + cx - 16; y = OY + 120
        im[y:y + h, x:x + w] = (src * a + im[y:y + h, x:x + w] * (1 - a)).astype(np.uint8)
    cv2.imwrite(path, im)
for p in ('fd_full.png', 'fd_ground.png', 'fd_lit.png'): fix('/home/claude/r3d/' + p)

# The open loading bay (the "bay" hiding spot): chat left a flat floor-coloured box across the bottom of it. Paint a dark open bay mouth instead.
def bay(path):
    im = cv2.imread(path).astype(np.float32)
    x0, x1, y0, y1 = OX + 541, OX + 682, OY + 57, OY + 92
    h, w = y1 - y0, x1 - x0
    t = np.linspace(0, 1, h)[:, None, None]
    col = np.array([30, 28, 27], np.float32) * (1 - t) + np.array([58, 62, 66], np.float32) * t      # dark inside, lighter at the lip
    rng = np.random.default_rng(3); col = col + rng.normal(0, 2.2, (h, w, 1))
    col = np.broadcast_to(col, (h, w, 3)).copy()
    col[:, :3] = col[:, :3] * .7; col[:, -3:] = col[:, -3:] * .7                                      # side frames
    stripe = ((np.arange(w) // 7) % 2 == 0)                                                          # hazard lip along the bottom
    col[-4:, stripe] = [40, 190, 245]; col[-4:, ~stripe] = [25, 25, 28]
    im[y0:y1, x0:x1] = col
    cv2.imwrite(path, np.clip(im, 0, 255).astype(np.uint8))
bay('/home/claude/r3d/fd_full.png')
