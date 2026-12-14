"""The homepage's pictures below the first screen, cut for the page: public/home/*.webp, and
what the page needs to know about them in src/content/home-images.json.

assets/home/home.json names the sources and how each is cut (see assets/home/SOURCE.txt):
  ingredients  the four ingredient pictures, scaled to `width`. Nothing else is done to them.
  pack         the carton and can on black: cropped, its black raised to the page's black
               (the hero's `stage`), and the black at its top edge recorded as `stage`.

    /opt/anaconda3/bin/python -I scripts/home-images.py

Needs Pillow and numpy. Pure functions over arrays; files are read and written in main().
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "home"
OUT = ROOT / "public" / "home"
MANIFEST = ROOT / "src" / "content" / "home-images.json"
HERO_MANIFEST = ROOT / "src" / "content" / "hero-image.json"
WEBP = {"quality": 84, "method": 6}


def lifted(rgb, floor):
    """The picture with its black raised to `floor` (0..1 per channel), white left where it was:
    a photograph on pure black, standing on the page's own black."""
    return floor + (1 - floor) * rgb


def hex_rgb(colour):
    return np.array([int(colour[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255


def cropped(a, box):
    h, w = a.shape[:2]
    return a[round(box[1] * h):round(box[3] * h), round(box[0] * w):round(box[2] * w)]


def as_image(a):
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))


def load(name):
    return np.asarray(Image.open(SRC / name).convert("RGB")).astype(np.float32) / 255


def scaled(image, width):
    width = min(width, image.width)
    return image.resize((width, round(width * image.height / image.width)), Image.LANCZOS)


def main():
    spec = json.loads((SRC / "home.json").read_text())
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = {"ingredients": {}}

    for name, source in spec["ingredients"]["sources"].items():
        image = scaled(Image.open(SRC / source).convert("RGB"), spec["ingredients"]["width"])
        image.save(OUT / f"{name}.webp", **WEBP)
        manifest["ingredients"][name] = {"src": f"/home/{name}.webp", "width": image.width, "height": image.height}

    pack = spec["pack"]
    # The page's black is the hero photograph's (scripts/hero-image.py measures it).
    page_black = hex_rgb(json.loads(HERO_MANIFEST.read_text())["stage"])
    crop = lifted(cropped(load(pack["still"]), pack["crop"]), page_black)
    stage = "#" + "".join(f"{round(c * 255):02x}" for c in crop[:8].reshape(-1, 3).mean(0))
    full = as_image(crop)
    widths = {tag: min(w, full.width) for tag, w in pack["widths"].items()}
    for tag, width in widths.items():
        scaled(full, width).save(OUT / f"pack-{tag}.webp", **WEBP)
    manifest["pack"] = {"width": full.width, "height": full.height, "stage": stage, "widths": widths,
                        "srcs": {tag: f"/home/pack-{tag}.webp" for tag in widths}}

    MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n")
    print(json.dumps(manifest))


if __name__ == "__main__":
    main()
