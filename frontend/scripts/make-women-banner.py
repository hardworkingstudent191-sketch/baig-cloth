"""Build the home page's women's line-up from the styled suit cutouts.

Writes two transparent WebPs to public/media/ (five figures for wide screens,
three for phones). They sit on the section's own background colour, so the
palette can change without re-rendering.

Usage:  py -3.12 -I scripts/make-women-banner.py <path-to-package-folder>
"""

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parent.parent / "public" / "media"

WIDE = ["metallic-floral-mustard", "china-apti-turquoise", "china-apti-ivory", "stone-border-magenta", "metallic-floral-emerald"]
NARROW = ["china-apti-turquoise", "china-apti-ivory", "stone-border-magenta"]


def figure(pkg: Path, slug: str, height: int) -> Image.Image:
    im = Image.open(pkg / "images" / f"{slug}.png").convert("RGBA")
    im = im.crop(im.getchannel("A").point(lambda a: 255 if a > 24 else 0).getbbox())
    return im.resize((round(im.width * height / im.height), height), Image.LANCZOS)


def lineup(pkg: Path, slugs: list[str], size: tuple[int, int], step: float, out: Path) -> None:
    w, h = size
    canvas = Image.new("RGBA", size, (0, 0, 0, 0))
    mid = len(slugs) // 2
    # Outer figures first so the centre one overlaps them.
    order = sorted(range(len(slugs)), key=lambda i: -abs(i - mid))
    for i in order:
        d = abs(i - mid)
        fig = figure(pkg, slugs[i], round(h * (0.97 - 0.045 * d)))
        cx = w / 2 + (i - mid) * w * step
        x, y = round(cx - fig.width / 2), h - fig.height
        shadow = Image.new("L", size, 0)
        ImageDraw.Draw(shadow).ellipse((cx - fig.width * 0.3, h - 26, cx + fig.width * 0.3, h + 10), fill=120)
        canvas.paste(Image.new("RGBA", size, (0, 0, 0, 255)), (0, 0), shadow.filter(ImageFilter.GaussianBlur(14)))
        canvas.alpha_composite(fig, (x, y))
    canvas.save(out, "WEBP", quality=86, method=6)
    print(out.name, size, f"{out.stat().st_size // 1024} KB")


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    pkg = Path(sys.argv[1])
    lineup(pkg, WIDE, (1800, 1100), 0.178, OUT / "women-edit-wide.webp")
    lineup(pkg, NARROW, (1000, 900), 0.29, OUT / "women-edit-narrow.webp")


if __name__ == "__main__":
    main()
