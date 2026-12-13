#!/usr/bin/env python3
"""Check public/frames/ against the home page's frame spec and prepare what the page needs.

    npm run frames            (python3 -I scripts/frames.py)

What must be in public/frames/ (supplied, or the placeholders):
    turn/can_0001.webp ... can_0120.webp   one full turn, 3 degrees a frame, 1600 px tall,
                                           pure white ground, identical light and framing
    lid.webp                               the lid from straight above, square
    ingredients/<id>.webp                  one still per ingredient (optional; a missing one
                                           shows its label alone)
Optional, derived here when absent:
    turn-mobile/can_0001.webp ... can_0060.webp   900 px tall, every second desktop frame

Always derived (public/frames/derived/): the can's silhouette for each set, so the white
ground can give way to the flavor's colour on the last screen. A can is a body of
revolution, so one silhouette fits every frame: per row, from the leftmost to the
rightmost pixel that is not ground in any frame.

Writes src/content/frames.manifest.json. Exits non-zero, naming every problem, when the
folder does not meet the spec.
"""

from __future__ import annotations

import json
import sys
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

SITE = Path(__file__).resolve().parents[1]
FRAMES = SITE / "public/frames"
MANIFEST = SITE / "src/content/frames.manifest.json"

# Mirrors FRAME_SPEC in src/content/scroll-home.ts; a test holds the two together.
DESKTOP = ("turn", 120, 1600)
MOBILE = ("turn-mobile", 60, 900)
INGREDIENTS = ("peach", "mango", "pineapple", "green-coffee-bean")
GROUND_MIN = 250  # a channel at or above this, in every frame, is ground
CORNER_MIN = 252  # the frame's corners must be this white
WEBP_QUALITY = 82


@dataclass(frozen=True)
class FrameSet:
    dir: str
    count: int
    width: int
    height: int
    mask: str


def name(i: int) -> str:
    return f"can_{i:04d}.webp"


def check_set(folder: Path, count: int, height: int) -> tuple[list[str], tuple[int, int] | None]:
    """Problems with a frame set, and its frame size when every frame agrees."""
    missing = [name(i) for i in range(1, count + 1) if not (folder / name(i)).exists()]
    if missing:
        return [f"{folder.name}: {len(missing)} of {count} frames missing (first: {missing[0]})"], None
    extra = sorted(p.name for p in folder.glob("can_*.webp") if p.name not in {name(i) for i in range(1, count + 1)})
    sizes = {Image.open(folder / name(i)).size for i in range(1, count + 1)}
    problems = [f"{folder.name}: unexpected frames beyond {count} ({extra[0]}, ...)"] if extra else []
    if len(sizes) != 1:
        return problems + [f"{folder.name}: frames differ in size: {sorted(sizes)}"], None
    (size,) = sizes
    if size[1] != height:
        problems.append(f"{folder.name}: frames are {size[1]} px tall, the spec is {height}")
    first = np.asarray(Image.open(folder / name(1)).convert("RGB"))
    corners = [first[0, 0], first[0, -1], first[-1, 0], first[-1, -1]]
    if min(int(c.min()) for c in corners) < CORNER_MIN:
        problems.append(f"{folder.name}: the ground is not pure white at the corners of {name(1)}")
    return problems, size


def derive_mobile(desktop: Path, mobile: Path, count: int, height: int, step: int) -> None:
    mobile.mkdir(parents=True, exist_ok=True)
    for i in range(count):
        im = Image.open(desktop / name(i * step + 1)).convert("RGB")
        width = round(im.width * height / im.height)
        im.resize((width, height), Image.LANCZOS).save(mobile / name(i + 1), quality=WEBP_QUALITY, method=6)


def silhouette(folder: Path, count: int) -> Image.Image:
    """White where the can is in any frame, as the alpha of an otherwise black image."""
    darkest = None
    for i in range(1, count + 1):
        lum = np.asarray(Image.open(folder / name(i)).convert("RGB")).min(axis=2)
        darkest = lum if darkest is None else np.minimum(darkest, lum)
    body = darkest < GROUND_MIN
    cols = np.arange(body.shape[1])
    any_row = body.any(axis=1)
    left = np.where(body, cols, body.shape[1]).min(axis=1)
    right = np.where(body, cols, -1).max(axis=1)
    hull = any_row[:, None] & (cols >= left[:, None]) & (cols <= right[:, None])
    alpha = Image.fromarray((hull * 255).astype(np.uint8), "L")
    # Pull the edge in a pixel and soften it, so no white rim shows against a colour.
    alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    out = Image.new("RGBA", alpha.size, (0, 0, 0, 0))
    out.putalpha(alpha)
    return out


def picture(path: Path) -> dict | None:
    if not path.exists():
        return None
    w, h = Image.open(path).size
    return {"src": "/" + str(path.relative_to(SITE / "public")), "width": w, "height": h}


def main() -> None:
    d_dir, d_count, d_height = DESKTOP
    m_dir, m_count, m_height = MOBILE
    problems, d_size = check_set(FRAMES / d_dir, d_count, d_height)
    if d_size and not any((FRAMES / m_dir).glob("can_*.webp")):
        derive_mobile(FRAMES / d_dir, FRAMES / m_dir, m_count, m_height, d_count // m_count)
        print(f"derived {m_dir}/ from {d_dir}/", file=sys.stderr)
    m_problems, m_size = check_set(FRAMES / m_dir, m_count, m_height)
    problems += m_problems
    lid = picture(FRAMES / "lid.webp")
    if lid is None:
        problems.append("lid.webp is missing")
    elif lid["width"] != lid["height"]:
        problems.append(f"lid.webp is {lid['width']}x{lid['height']}; it must be square")
    if problems or d_size is None or m_size is None:
        raise SystemExit("public/frames does not meet the spec:\n  " + "\n  ".join(problems))

    derived = FRAMES / "derived"
    derived.mkdir(exist_ok=True)
    sets = {}
    for key, (folder, count, _), size in (("desktop", DESKTOP, d_size), ("mobile", MOBILE, m_size)):
        mask = derived / f"silhouette-{key}.png"
        silhouette(FRAMES / folder, count).save(mask, optimize=True)
        sets[key] = FrameSet(f"/frames/{folder}", count, size[0], size[1], f"/frames/derived/{mask.name}").__dict__

    manifest = {
        "placeholder": (FRAMES / "PLACEHOLDER.txt").exists(),
        **sets,
        "lid": lid,
        "ingredients": {i: picture(FRAMES / "ingredients" / f"{i}.webp") for i in INGREDIENTS},
    }
    MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n")
    total = sum(p.stat().st_size for p in FRAMES.rglob("*") if p.is_file())
    print(f"ok: {MANIFEST.relative_to(SITE)} written; public/frames is {total / 1e6:.1f} MB", file=sys.stderr)


if __name__ == "__main__":
    main()
