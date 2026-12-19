"""Draws the app icons. Run: python -X utf8 tools/setup.py"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
N = 1024
img = Image.new("RGB", (N, N))
d = ImageDraw.Draw(img)
top, low = (255, 158, 188), (200, 25, 95)
for y in range(N):
    k = y / N
    d.line([(0, y), (N, y)], fill=tuple(round(a + (b - a) * k) for a, b in zip(top, low)))
d.ellipse((600, 170, 800, 370), fill=(255, 226, 174))
for i, color in enumerate([(255, 214, 227), (255, 235, 242), (255, 255, 255)]):
    x = 210 + i * 200
    d.rounded_rectangle((x, 660 - i * 130, 820, 830), 34, fill=color)
d.line([(715, 400), (715, 240)], fill=(94, 31, 72), width=18)
d.polygon([(715, 236), (590, 278), (715, 322)], fill=(194, 24, 91))
for name, size in [("icon-192.png", 192), ("icon-512.png", 512), ("apple-touch-icon.png", 180)]:
    img.resize((size, size), Image.LANCZOS).save(ROOT / name)
