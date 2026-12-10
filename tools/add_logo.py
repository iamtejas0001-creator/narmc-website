"""Paint the real NA RMC logo onto the film art where it fits, and erase the other placeholders.

Usage: python tools/add_logo.py           (every film/art/raw/NN.png -> film/art/NN.png)
       python tools/add_logo.py 03 07     (just those chapters)

The image model can't draw the logo faithfully, so each scene is generated with flat
magenta (#FF00FF) circles where a logo could go. Every circle is first painted over with the
surface around it. Then, only on circles big enough for the logo to read (drums, silos,
hoppers, pumps), the logo is painted on with the surface's light and shade, so it looks
like part of the picture rather than a sticker. Small ones (vests, distant machines) stay erased.
"""
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

root = Path(__file__).resolve().parent.parent
LOGO = Image.open(root / "assets" / "logo-mark.png").convert("RGBA")
MIN_AREA = 20    # smaller magenta specks are stray pixels, not placeholders
MIN_LOGO = 54    # px; below this the logo is an unreadable blob, so the spot is just erased
FILL = 0.86      # logo size relative to its placeholder
MIN_ASPECT = 0.75 * LOGO.width / LOGO.height  # cap the perspective squeeze so it never looks squashed


def magenta(a):
    r, g, b = (a[..., i].astype(int) for i in range(3))
    plain = (r > 160) & (b > 160) & (g < 120) & (r - g > 80) & (b - g > 80)
    tinted = (g < 40) & (r > 150) & (b > 60) & (r - g > 120)  # warm light shifts it toward pink
    return plain | tinted


def blobs(mask):
    """Connected groups of True pixels, as lists of (y, x)."""
    todo = set(zip(*(c.tolist() for c in np.nonzero(mask))))
    found = []
    while todo:
        first = todo.pop()
        queue, pts = deque([first]), [first]
        while queue:
            y, x = queue.popleft()
            for n in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if n in todo:
                    todo.remove(n)
                    queue.append(n)
                    pts.append(n)
        if len(pts) >= MIN_AREA:
            found.append(pts)
    return found


def box(a, r):
    """Mean over a (2r+1)-square window, edges clamped. a: H x W x C float."""
    p = np.pad(a, ((r + 1, r), (r + 1, r), (0, 0)), mode="edge").cumsum(0).cumsum(1)
    s = p[2 * r + 1:, 2 * r + 1:] - p[:-2 * r - 1, 2 * r + 1:] - p[2 * r + 1:, :-2 * r - 1] + p[:-2 * r - 1, :-2 * r - 1]
    return s / (2 * r + 1) ** 2


def runs(mask_line):
    """Index runs of True in a 1-D mask."""
    idx = np.flatnonzero(mask_line)
    return np.split(idx, np.flatnonzero(np.diff(idx) > 1) + 1) if idx.size else []


def bridge(a, hole):
    """Across each horizontal gap in the hole, blend from the colour on its left to the colour
    on its right. Returns the estimate and how different the two ends are (inf where unknown)."""
    est = np.zeros_like(a)
    diff = np.full(hole.shape, np.inf)
    W = hole.shape[1]
    for y in np.unique(np.nonzero(hole)[0]):
        for run in runs(hole[y]):
            l, r = run[0] - 1, run[-1] + 1
            if l < 0 and r >= W:
                continue
            L = a[y, l] if l >= 0 else a[y, r]
            R = a[y, r] if r < W else a[y, l]
            t = ((run - l) / (r - l))[:, None]
            est[y, run] = L * (1 - t) + R * t
            diff[y, run] = np.abs(L - R).sum() + (300 if l < 0 or r >= W else 0)
    return est, diff


def erase(a, hole):
    """Paint the hole over from its edges. Each pixel blends across its row and its column,
    trusting whichever direction has matching colours at both ends, so flat panels, vertical
    silo shading and stripe edges carry straight through the gap instead of smudging."""
    eh, dh = bridge(a, hole)
    ev, dv = bridge(a.transpose(1, 0, 2), hole.T)
    ev, dv = ev.transpose(1, 0, 2), dv.T
    wh, wv = 1 / (dh + 8) ** 2, 1 / (dv + 8) ** 2
    out = a.copy()
    wh, wv = wh[hole][:, None], wv[hole][:, None]
    out[hole] = (eh[hole] * wh + ev[hole] * wv) / (wh + wv)
    assert np.isfinite(out[hole]).all(), "a gap had no edge colour to fill from"
    soft = box(out, 1)  # take the stair-steps off where the two directions meet
    out[hole] = soft[hole]
    return out


def lum(a):
    return a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114


def paint_logo(a, x0, y0, x1, y1):
    """Paint the logo into the box, lit like the surface it sits on."""
    bw, bh = x1 - x0, y1 - y0
    aspect = max(bw / bh, MIN_ASPECT)
    w = min(bw, bh * aspect) * FILL
    w, h = round(w), round(w / aspect)
    lx, ly = x0 + (bw - w) // 2, y0 + (bh - h) // 2
    logo = np.asarray(LOGO.resize((w, h), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.5))).astype(float)
    surf = a[ly:ly + h, lx:lx + w]
    # light and shade: the surface's brightness relative to its bright parts, gently applied
    s = lum(surf)
    shade = np.clip(s / max(np.percentile(s, 90), 1), 0.55, 1.05)[..., None]
    tint = surf.reshape(-1, 3).mean(0) / max(lum(surf).mean(), 1)  # colour of the light on it
    rgb = logo[..., :3] * (0.75 + 0.25 * shade) * (0.85 + 0.15 * tint)
    alpha = logo[..., 3:] / 255 * 0.96
    a[ly:ly + h, lx:lx + w] = surf * (1 - alpha) + np.clip(rgb, 0, 255) * alpha


def add_logo(src, dst):
    img = Image.open(src).convert("RGB")
    a = np.asarray(img).astype(float)
    spots = blobs(magenta(a.astype(np.uint8)))
    if not spots:  # a scene with nowhere neat for the logo is used as it is
        img.save(dst)
        print(f"{src.name}: no logo spot, copied as it is")
        return
    hole = np.zeros(a.shape[:2], np.uint8)
    for pts in spots:
        ys, xs = zip(*pts)
        hole[ys, xs] = 255
    # grow a few pixels so the anti-aliased pink rim goes too
    hole = np.asarray(Image.fromarray(hole).filter(ImageFilter.MaxFilter(9))) > 0
    a = erase(a, hole)
    logos = 0
    for pts in spots:
        ys, xs = zip(*pts)
        x0, y0, x1, y1 = min(xs), min(ys), max(xs) + 1, max(ys) + 1
        if min(x1 - x0, y1 - y0) >= MIN_LOGO:
            paint_logo(a, x0, y0, x1, y1)
            logos += 1
    out = np.clip(a, 0, 255).astype(np.uint8)
    left = int(magenta(out).sum())
    Image.fromarray(out).save(dst)
    print(f"{src.name}: {logos} logos, {len(spots) - logos} spots erased, {left} magenta pixels left")


raw = root / "film" / "art" / "raw"
names = [f"{n}.png" for n in sys.argv[1:]] or sorted(p.name for p in raw.glob("*.png"))
for name in names:
    add_logo(raw / name, root / "film" / "art" / name)
