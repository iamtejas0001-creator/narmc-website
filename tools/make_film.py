"""Export the 14 chapter illustrations as the web images the film animates.

Usage: python tools/make_film.py      (film/art/01.png .. 14.png -> film/01.webp .. 14.webp)

Run tools/add_logo.py first. The page does the zoom, pan and crossfade itself (film.js),
so each chapter is one image, not a stack of pre-rendered frames.
"""
from pathlib import Path
from PIL import Image

QUALITY = 78
root = Path(__file__).resolve().parent.parent
total = 0
for i in range(1, 15):
    src, dst = root / "film" / "art" / f"{i:02d}.png", root / "film" / f"{i:02d}.webp"
    Image.open(src).convert("RGB").save(dst, quality=QUALITY, method=6)
    total += dst.stat().st_size
    print(f"{dst.name}: {dst.stat().st_size / 1e3:.0f} KB")
print(f"14 images, {total / 1e6:.2f} MB")
