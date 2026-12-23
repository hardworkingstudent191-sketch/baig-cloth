"""Rebuild the wash & wear colour photos as clean swatches.

The shop's originals are tiny crops stretched to 1000x1250, so they render
blocky with a dark band on top. Each is replaced by a smooth swatch in the
photo's own median colour with soft drape shading. Originals are kept in
media/originals/wash-n-wear. Run: py -3.12 scripts/clean-swatches.py
"""
import math, shutil, sys
from pathlib import Path
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public" / "products" / "wash-n-wear"
KEEP = ROOT / "media" / "originals" / "wash-n-wear"
W, H = 1000, 1250

def median_colour(img):
    crop = img.crop((int(img.width * 0.1), int(img.height * 0.35), int(img.width * 0.9), int(img.height * 0.95))).resize((64, 64), Image.BILINEAR)
    px = sorted(crop.getdata(), key=lambda p: p[0] * 0.299 + p[1] * 0.587 + p[2] * 0.114)
    mid = px[len(px) // 4 : 3 * len(px) // 4]
    return tuple(sum(p[i] for p in mid) / len(mid) for i in range(3))

def shade_map():
    small = Image.new("L", (100, 125))
    data = []
    for y in range(125):
        for x in range(100):
            u, v = x / 100, y / 125
            fold = 0.55 * math.sin((u * 1.15 + v * 0.55) * math.pi * 2.1 + 0.6) + 0.45 * math.sin((u * 0.5 - v * 0.9) * math.pi * 1.7 + 2.0)
            light = 0.5 - (v - 0.35) * 0.35
            data.append(max(0, min(255, int(128 + fold * 26 + (light - 0.5) * 60))))
    small.putdata(data)
    return small.resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(40))

SHADE = shade_map()
KEEP.mkdir(parents=True, exist_ok=True)
n = 0
for jpg in sorted(SRC.glob("*.jpg")):
    keep = KEEP / jpg.name
    if not keep.exists():
        shutil.copy2(jpg, keep)
    r, g, b = median_colour(Image.open(keep).convert("RGB"))
    out = Image.new("RGB", (W, H))
    sd = SHADE.getdata()
    out.putdata([tuple(max(0, min(255, int(c * (0.95 + (s / 255) * 0.10)))) for c in (r, g, b)) for s in sd])
    out.save(jpg, "JPEG", quality=93, subsampling=0)
    n += 1
print(f"{n} swatches rebuilt; originals in {KEEP}")
