"""The homepage's pictures below the first screen, cut for the page: public/home/*.webp, and
what the page needs to know about them in src/content/home-images.json.

assets/home/home.json names the sources and how each is cut (see assets/home/SOURCE.txt):
  ingredients  square stills on a white ground become cut-outs: the white is turned into
               transparency, so over a white page they are the picture as it was, and they can
               also travel over another picture. A source that already has transparency is
               only resized.
  can          the can seen from above, closed and opened: one crop for both, and the grey
               studio ground lifted to the page's white (the same correction for both, so
               the two pictures lie exactly on top of each other). `mouth` is where the
               can's opening is, as fractions of the uncropped picture.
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
WEBP = {"quality": 86, "method": 6}


def white_to_alpha(rgb):
    """A picture on white as one layer over nothing: the least opaque colour that, laid over
    white, gives the picture back. rgb is float 0..1; returns straight-alpha RGBA."""
    alpha = 1 - rgb.min(-1)
    safe = np.maximum(alpha, 1e-4)[..., None]
    colour = np.clip((rgb - (1 - alpha)[..., None]) / safe, 0, 1)
    return np.dstack([colour, alpha])


def ground_to_white(rgb, edge=12, headroom=1.015):
    """A still on an almost-white ground with the ground made exactly white: every channel is
    scaled by the ground's level along the picture's border, with a little headroom for noise,
    so no faint square is left where the picture ends."""
    border = np.concatenate([rgb[:edge].reshape(-1, 3), rgb[-edge:].reshape(-1, 3), rgb[:, :edge].reshape(-1, 3), rgb[:, -edge:].reshape(-1, 3)])
    return np.clip(rgb / np.median(border, 0) * headroom, 0, 1)


def lifted(rgb, floor):
    """The picture with its black raised to `floor` (0..1 per channel), white left where it was:
    a photograph on pure black, standing on the page's own black."""
    return floor + (1 - floor) * rgb


def hex_rgb(colour):
    return np.array([int(colour[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255


def ground_field(rgb, frame=0.1, order=2):
    """The studio ground's own brightness as a smooth surface per channel, fitted to the
    picture's left, right and top margins, then refitted without what falls below it (shadow)."""
    h, w, _ = rgb.shape
    step = 8
    ys, xs = np.mgrid[0:h:step, 0:w:step]
    xn, yn = xs / w - 0.5, ys / h - 0.5
    terms = lambda x, y: np.stack([x**i * y**j for i in range(order + 1) for j in range(order + 1 - i)], -1)
    t = terms(xn, yn).reshape(-1, (order + 1) * (order + 2) // 2)
    samples = rgb[::step, ::step].reshape(-1, 3)
    use = ((np.abs(xn) > 0.5 - frame) | (yn < frame - 0.5)).reshape(-1)
    coef = None
    for _ in range(3):
        coef, *_ = np.linalg.lstsq(t[use], samples[use], rcond=None)
        resid = (samples - t @ coef).mean(1)
        use = use & (resid > -1.5 * resid[use].std())
    yf, xf = np.mgrid[0:h, 0:w]
    return terms(xf / w - 0.5, yf / h - 0.5) @ coef


def on_white(rgb, field, headroom=1.02):
    """The picture with its ground divided out, so the ground is the page's white."""
    return np.clip(rgb / field * headroom, 0, 1)


def cropped(a, box):
    h, w = a.shape[:2]
    return a[round(box[1] * h):round(box[3] * h), round(box[0] * w):round(box[2] * w)]


def within(point, box):
    """A point of the whole picture as fractions of the crop."""
    return [round((point[0] - box[0]) / (box[2] - box[0]), 4), round((point[1] - box[1]) / (box[3] - box[1]), 4)]


def as_image(a):
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))


def load(name, mode):
    return np.asarray(Image.open(SRC / name).convert(mode)).astype(np.float32) / 255


def scaled(image, width):
    width = min(width, image.width)
    return image.resize((width, round(width * image.height / image.width)), Image.LANCZOS)


def main():
    spec = json.loads((SRC / "home.json").read_text())
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = {"ingredients": {}}

    size = spec["ingredients"]["size"]
    for name, source in spec["ingredients"]["sources"].items():
        has_alpha = Image.open(SRC / source).mode == "RGBA"
        layer = load(source, "RGBA") if has_alpha else white_to_alpha(ground_to_white(load(source, "RGB")))
        image = scaled(as_image(layer), size)
        image.save(OUT / f"{name}.webp", **WEBP)
        manifest["ingredients"][name] = {"src": f"/home/{name}.webp", "width": image.width, "height": image.height}

    can = spec["can"]
    closed = load(can["closed"], "RGB")
    field = ground_field(closed)
    for key in ("closed", "open"):
        picture = cropped(on_white(load(can[key], "RGB"), field), can["crop"])
        image = scaled(as_image(picture), can["width"])
        image.save(OUT / f"can-{key}.webp", **WEBP)
    manifest["can"] = {
        "closed": "/home/can-closed.webp", "open": "/home/can-open.webp",
        "width": image.width, "height": image.height, "mouth": within(can["mouth"], can["crop"]),
    }

    pack = spec["pack"]
    # The page's black is the hero photograph's (scripts/hero-image.py measures it).
    page_black = hex_rgb(json.loads(HERO_MANIFEST.read_text())["stage"])
    crop = lifted(cropped(load(pack["still"], "RGB"), pack["crop"]), page_black)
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
