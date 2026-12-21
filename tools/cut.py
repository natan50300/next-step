"""Cuts a 2x2 ChatGPT grid into four pictures along its white gutters.
Run: python -X utf8 tools/cut.py art-src/grid-N.png first_number"""
import sys
from pathlib import Path
from PIL import Image
import numpy as np

src, first = Path(sys.argv[1]), int(sys.argv[2])
img = Image.open(src).convert("RGB")
a = np.asarray(img).astype(int)
white = (a.min(axis=2) > 236)

def runs(line):
    """Stretches of picture (not white) along one axis, longest four kept in order."""
    out, start = [], None
    for i, w in enumerate(list(line) + [True]):
        if not w and start is None: start = i
        if w and start is not None:
            out.append((start, i)); start = None
    return sorted(sorted(out, key=lambda r: r[1] - r[0])[-2:])

cols = runs(white.mean(axis=0) > 0.9)
rows = runs(white.mean(axis=1) > 0.9)
assert len(cols) == 2 and len(rows) == 2, (cols, rows)
out = Path(__file__).resolve().parent.parent / "art"
out.mkdir(exist_ok=True)
n = first
for (y0, y1) in rows:
    for (x0, x1) in cols:
        tile = img.crop((x0 + 4, y0 + 4, x1 - 4, y1 - 4))
        w, h = tile.size
        tw = min(w, round(h * 4 / 3)); th = round(tw * 3 / 4)  # 4:3, like the card
        tile = tile.crop(((w - tw) // 2, (h - th) // 2, (w - tw) // 2 + tw, (h - th) // 2 + th)).resize((720, 540), Image.LANCZOS)
        tile.save(out / f"p{n:02d}.jpg", quality=84, optimize=True, progressive=True)
        print(f"p{n:02d}.jpg from {x1 - x0}x{y1 - y0}")
        n += 1
