"""Picture each wash & wear colour as draped cloth instead of a flat swatch.

The shop's own photos of these 27 colours are tiny crops (kept in
media/originals/wash-n-wear), so the product images are built instead: one
photograph of plain draped fabric supplies the folds and light, and each
product's colour (color_hex in the catalog) is laid over it. Every colour
gets a different crop of the drape so the grid does not repeat one picture.

These show the SHADE on real folds; they are not photographs of the actual
bolt. Replace them with shop photos when there are good ones.

Usage:  py -3.12 -I scripts/make-drapes.py
"""

import json
from pathlib import Path

import numpy as np
from PIL import Image

FRONTEND = Path(__file__).resolve().parent.parent
DRAPE = FRONTEND / "media" / "raw" / "hero-fabric.jpeg"
CATALOG = FRONTEND.parent / "wordpress" / "migration" / "catalog-export.v2.json"
OUT_W, OUT_H = 1000, 1250

# (left, top, width) of each crop as fractions of the source, plus a mirror flag.
CROPS = [(0.00, 0.02, 0.78, False), (0.20, 0.28, 0.80, True), (0.05, 0.42, 0.70, False), (0.24, 0.05, 0.74, False), (0.00, 0.30, 0.86, True), (0.14, 0.16, 0.66, True)]


def main() -> None:
    src = Image.open(DRAPE).convert("RGB")
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    made = 0
    for n, p in enumerate(q for q in catalog["products"] if q.get("fabric") == "Wash & Wear"):
        url = (p.get("image_urls") or [""])[0]
        hex_ = (p.get("color_hex") or "").lstrip("#")
        if not url.startswith("/products/wash-n-wear/") or len(hex_) != 6:
            continue
        left, top, width, mirror = CROPS[n % len(CROPS)]
        w = round(src.width * width)
        h = round(w * OUT_H / OUT_W)
        x, y = round(src.width * left), min(round(src.height * top), src.height - h)
        crop = src.crop((x, y, x + w, y + h)).resize((OUT_W, OUT_H), Image.LANCZOS)
        if mirror:
            crop = crop.transpose(Image.FLIP_LEFT_RIGHT)

        a = np.asarray(crop).astype("float32") / 255
        lum = a @ np.array([0.299, 0.587, 0.114], dtype="float32")
        ratio = lum / np.median(lum)  # 1.0 = the cloth's true shade; folds fall either side
        colour = np.array([int(hex_[i : i + 2], 16) for i in (0, 2, 4)], dtype="float32") / 255
        # Dark cloths keep more of the fold contrast, or they read as a black slab.
        depth = 1.25 if colour.mean() < 0.3 else 1.08
        shaded = colour[None, None, :] * (ratio[..., None] ** depth)
        sheen = np.clip(ratio - 1.0, 0, None)[..., None] * (0.16 if colour.mean() < 0.3 else 0.08)
        out = np.clip(shaded + sheen, 0, 1)

        dst = FRONTEND / "public" / url.lstrip("/")
        Image.fromarray((out * 255).astype("uint8")).save(dst, "JPEG", quality=90, optimize=True, progressive=True)
        made += 1
    print(f"{made} draped colour images written to public/products/wash-n-wear")


if __name__ == "__main__":
    main()
