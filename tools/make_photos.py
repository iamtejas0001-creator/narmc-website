"""Write web copies of the real plant photos the page uses.

photos/NAME-720.webp is shown on the page, photos/NAME-1600.webp when a visitor taps to enlarge.
Which photos to make is read from index.html, so the page and the folder can't drift apart.
"""
import re
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
out = root / "photos"
out.mkdir(exist_ok=True)
names = sorted(set(re.findall(r'photos/([\w-]+?)-(?:720|1600)\.webp', (root / "index.html").read_text(encoding="utf-8"))))
assert names, "index.html uses no photos"
for old in out.glob("*.webp"):
    if re.sub(r"-(720|1600)$", "", old.stem) not in names:
        old.unlink()  # photo no longer on the page
small = 0
for name in names:
    im = Image.open(root / "assets" / f"{name}.jpg").convert("RGB")
    for w in (720, 1600):
        c = im.copy()
        c.thumbnail((w, w * 2))  # bound the width only; never upscales
        dst = out / f"{name}-{w}.webp"
        c.save(dst, "WEBP", quality=74, method=6)
        if w == 720:
            small += dst.stat().st_size
print(f"{len(names)} photos, {small / 1e6:.2f} MB on the page (enlarged copies load only when tapped)")
