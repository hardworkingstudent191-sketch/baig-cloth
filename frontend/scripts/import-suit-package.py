"""Bring a "website-upload-package" of styled suit previews into the storefront.

The package holds transparent 1024x1536 PNGs of a model wearing a stitched
version of each unstitched suit, plus products.json. This script:

  1. Places every cutout on a soft 1000x1250 studio backdrop (the 4:5 shape
     every card and gallery on the site uses) and writes it to
     public/products/womens-styled/<slug>.jpg.
  2. Appends the products to wordpress/migration/catalog-export.v2.json so
     `wp baig import` creates them. Re-running is safe: products are matched
     by SKU and updated in place.

Prices are set per design family (PRICING below). Edit them there, or later
in wp-admin: the importer never overwrites wp-admin edits unless --overwrite.

Usage:  py -3.12 -I scripts/import-suit-package.py <path-to-package-folder>
"""

import json
import sys
from datetime import datetime, timezone, timedelta
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

FRONTEND = Path(__file__).resolve().parent.parent
OUT_DIR = FRONTEND / "public" / "products" / "womens-styled"
CATALOG = FRONTEND.parent / "wordpress" / "migration" / "catalog-export.v2.json"

W, H = 1000, 1250
FIRST_ID = 101
CATEGORY_ID = 3  # women / Embroidered

# family -> (price, sale price)
PRICING = {
    "Velvet Flower Net": (7000, 6000),
    "Statement Stone Border": (7000, 6000),
    "Raised Floral": (6800, 6000),
    "China Apti Diamond": (6500, 5800),
    "Metallic Floral": (6500, 5800),
    "Radiant Stonework": (6500, 5800),
    "Ornamental Jacquard": (6000, 5500),
    "Paisley Border": (6000, 5500),
    "Silver Motif": (6000, 5500),
}
FEATURED = {"stone-border-navy", "china-apti-ivory", "red-maroon-three-piece", "metallic-floral-emerald", "black-net-velvet-flowers", "large-floral-teal"}
CARE = "Dry clean recommended. If washing by hand, use cold water and mild detergent, turn inside out, never wring. Dry flat in shade. Iron inside out on low, avoiding the embroidery."
PREVIEW_NOTE = "Styling preview. The fabric is sold unstitched; ask on WhatsApp for photos of the actual piece."


def backdrop() -> Image.Image:
    """Warm studio paper: lighter at the top, a soft pool of light behind the figure."""
    top, bottom = np.array([243, 239, 231.0]), np.array([226, 218, 204.0])
    t = np.linspace(0, 1, H)[:, None, None]
    grad = top * (1 - t) + bottom * t
    yy, xx = np.mgrid[0:H, 0:W]
    glow = np.exp(-(((xx - W / 2) / (W * 0.42)) ** 2 + ((yy - H * 0.42) / (H * 0.5)) ** 2))[..., None]
    arr = np.clip(grad + glow * 9, 0, 255).astype("uint8")
    return Image.fromarray(np.broadcast_to(arr, (H, W, 3)).copy(), "RGB")


def compose(src: Path, dst: Path) -> str:
    cut = Image.open(src).convert("RGBA")
    box = cut.getchannel("A").point(lambda a: 255 if a > 24 else 0).getbbox()
    cut = cut.crop(box)
    scale = min((H * 0.94) / cut.height, (W * 0.92) / cut.width)
    cut = cut.resize((round(cut.width * scale), round(cut.height * scale)), Image.LANCZOS)
    x, y = (W - cut.width) // 2, H - cut.height - round(H * 0.025)

    canvas = backdrop().convert("RGBA")
    shadow = Image.new("L", (W, H), 0)
    foot = y + cut.height
    ImageDraw.Draw(shadow).ellipse((W / 2 - cut.width * 0.34, foot - 16, W / 2 + cut.width * 0.34, foot + 14), fill=70)
    shadow = shadow.filter(ImageFilter.GaussianBlur(16))
    canvas.paste(Image.new("RGBA", (W, H), (60, 48, 36, 255)), (0, 0), shadow)
    canvas.alpha_composite(cut, (x, y))
    canvas.convert("RGB").save(dst, "JPEG", quality=92, optimize=True, progressive=True)

    # Garment colour: median of the opaque pixels across the kameez body.
    a = np.asarray(cut)
    band = a[int(cut.height * 0.32) : int(cut.height * 0.62), int(cut.width * 0.38) : int(cut.width * 0.62)]
    px = band[band[..., 3] > 240][:, :3]
    r, g, b = (int(v) for v in np.median(px, axis=0)) if len(px) else (120, 120, 120)
    return f"#{r:02x}{g:02x}{b:02x}"


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    pkg = Path(sys.argv[1])
    items = json.loads((pkg / "products.json").read_text(encoding="utf-8"))
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    by_sku = {p.get("sku"): p for p in catalog["products"]}
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    now = datetime.now(timezone(timedelta(hours=5)))

    for n, it in enumerate(items):
        slug = it["slug"]
        hex_ = compose(pkg / it["image"], OUT_DIR / f"{slug}.jpg")
        price, sale = PRICING[it["design_family"]]
        sku = f"BC-W{n + 1:03d}"
        prod = by_sku.get(sku) or {"id": FIRST_ID + n, "sku": sku, "created_at": (now - timedelta(minutes=n)).isoformat()}
        prod.update(
            name=it["title"].removesuffix(" Suit"),
            category_id=CATEGORY_ID,
            description=it["description"],
            price=f"{price:.2f}",
            sale_price=f"{sale:.2f}",
            on_sale=True,
            sale_ends_at=None,
            in_stock=True,
            image_urls=[f"/products/womens-styled/{slug}.jpg"],
            featured=slug in FEATURED,
            fabric="Embroidered",
            color=it["colour"],
            design_group=it["design_family"].lower().replace(" ", "-"),
            pieces=3,
            piece_details=[],
            color_hex=hex_,
            care=CARE,
            details=[
                {"label": "Design", "value": it["design_family"]},
                {"label": "Pieces", "value": "3-piece unstitched"},
                {"label": "Photo", "value": PREVIEW_NOTE},
            ],
            collections=[],
        )
        if sku not in by_sku:
            catalog["products"].append(prod)
            by_sku[sku] = prod
        print(f"{sku}  {prod['name']:<38} Rs {sale} (was {price})  {hex_}")

    CATALOG.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"\n{len(items)} products written to {CATALOG.name}; images in {OUT_DIR}")


if __name__ == "__main__":
    main()
