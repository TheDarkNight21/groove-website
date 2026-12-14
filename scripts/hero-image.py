"""The homepage hero's photograph, cut for the page: public/can/hero-<n>x.webp, and what the
page needs to know about it in src/content/hero-image.json.

assets/stills/hero.json names the photograph, the crop round the can (fractions of the
picture: left, top, right, bottom) and the widths to write. The colour down the crop's left
and right edges is recorded as `stage`, so the page can paint the first screen the same black and
feather the photograph's edges into it.

A photograph may have slivers of side-panel print at the can's edges that the image model
invented (the real can is blank there); when the spec names `sidePrint`, they are taken out,
touching nothing outside the strips it names.

    /opt/anaconda3/bin/python -I scripts/hero-image.py

Needs Pillow, numpy and scipy.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
STILLS = ROOT / "assets" / "stills"
OUT = ROOT / "public" / "can"
MANIFEST = ROOT / "src" / "content" / "hero-image.json"


def without_side_print(a, strips, rows):
    """The photograph with thin dark neutral marks removed inside the given column strips:
    each such pixel takes the value of its neighbourhood with thin dark features closed over."""
    out = a.copy()
    margin = 10
    for x0, x1 in strips:
        reg = a[rows[0]:rows[1], x0 - margin:x1 + margin].astype(np.float32)
        closed = np.stack([ndi.grey_closing(reg[..., c], size=(9, 9)) for c in range(3)], -1)
        ink = (reg.max(-1) - reg.min(-1) > 70) | (closed.max(-1) - closed.min(-1) > 70)  # the orange: left alone
        mark = (closed.mean(-1) - reg.mean(-1) > 6) & ~ink
        m = np.clip(ndi.gaussian_filter(ndi.binary_dilation(mark).astype(np.float32), 0.7) * 1.5, 0, 1)[..., None]
        new = reg * (1 - m) + closed * m
        out[rows[0]:rows[1], x0:x1] = np.clip(new[:, margin:-margin] + 0.5, 0, 255).astype(np.uint8)
    return out


def cropped(a, box):
    h, w, _ = a.shape
    return a[round(box[1] * h):round(box[3] * h), round(box[0] * w):round(box[2] * w)]


def main():
    spec = json.loads((STILLS / "hero.json").read_text())
    a = np.asarray(Image.open(STILLS / spec["still"]).convert("RGB"))
    if "sidePrint" in spec:
        a = without_side_print(a, spec["sidePrint"]["strips"], spec["sidePrint"]["rows"])
    crop = cropped(a, spec["crop"])
    upper = crop[: round(crop.shape[0] * 0.8)]
    sides = np.concatenate([upper[:, :8].reshape(-1, 3), upper[:, -8:].reshape(-1, 3)])
    stage = "#" + "".join(f"{round(c):02x}" for c in sides.mean(0))
    image = Image.fromarray(crop)
    OUT.mkdir(parents=True, exist_ok=True)
    widths = {tag: min(w, image.width) for tag, w in spec["widths"].items()}
    for tag, width in widths.items():
        image.resize((width, round(width * image.height / image.width)), Image.LANCZOS).save(
            OUT / f"hero-{tag}.webp", quality=88, method=6)
    MANIFEST.write_text(json.dumps({"width": image.width, "height": image.height, "stage": stage, "widths": widths}, indent=2) + "\n")
    print(f"hero: {image.width}x{image.height}, stage {stage}, widths {widths}")


if __name__ == "__main__":
    main()
