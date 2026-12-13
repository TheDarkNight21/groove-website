#!/usr/bin/env python3
"""Placeholder ingredient stills: a plain ringed disc for each, not a picture of the fruit.

    python3 -I scripts/placeholder-ingredients.py

Writes public/frames/ingredients/<id>.webp. They hold the place of the real stills
(peach, mango, pineapple, green coffee bean), which are still to be supplied; the page
names each one in type beside it. Replace the files and run `npm run frames`.
"""

from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / "public/frames/ingredients"
IDS = ("peach", "mango", "pineapple", "green-coffee-bean")
SIZE, SCALE = 480, 4  # drawn at four times the size and reduced, for clean edges
INK = (11, 11, 11)


def disc() -> Image.Image:
    big = SIZE * SCALE
    im = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = big / 2
    for radius, alpha, width in ((0.48, 110, 1.5), (0.36, 70, 1.0), (0.24, 70, 1.0)):
        r = radius * big
        d.ellipse((c - r, c - r, c + r, c + r), outline=(*INK, alpha), width=round(width * SCALE))
    r = 0.03 * big
    d.ellipse((c - r, c - r, c + r, c + r), fill=(*INK, 150))
    return im.resize((SIZE, SIZE), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    still = disc()
    for i in IDS:
        still.save(OUT / f"{i}.webp", quality=90, method=6)


if __name__ == "__main__":
    main()
