#!/usr/bin/env python3
"""Placeholder frames for the home page, rendered from the current can art (Miami V3.4).

    python3 -I scripts/placeholder-frames.py            # the turn and the lid
    GROOVE_ROOT=/path/to/groove python3 -I scripts/placeholder-frames.py

Writes public/frames/turn/can_0001.webp ... can_0120.webp (one full turn, 3 degrees a frame,
pure white ground, 1600 px tall), public/frames/lid.webp (the lid from straight above, with
alpha) and public/frames/PLACEHOLDER.txt, which marks the folder as not final. Then run
`npm run frames` to derive the phone set, the silhouette and the manifest.

These are stand-ins until the Adobe frames arrive: replace public/frames/ and run
`npm run frames` again. Needs Blender, the groove-can worktree with the V3.4 model, and
the flat V3.4 wrap; every path can be overridden below.
"""

from __future__ import annotations

import os
import subprocess
import sys
import tempfile
from dataclasses import dataclass
from pathlib import Path

from PIL import Image

SITE = Path(__file__).resolve().parents[1]
ROOT = Path(os.environ.get("GROOVE_ROOT", SITE.parent))
BLENDER = Path(os.environ.get("BLENDER_PATH", "/Applications/Blender.app/Contents/MacOS/Blender"))
SCENE = SITE / "scripts/placeholder/can-scene.py"
CAN = Path(os.environ.get("GROOVE_CAN", ROOT / "can-design-miami-v2/out/miami"))
WRAP = Path(os.environ.get("GROOVE_WRAP", ROOT / "company/research/product-visuals/can-v34/flat-wrap-600dpi.png"))
HDRI = Path(os.environ.get("GROOVE_HDRI", ROOT / "website-scroll-hero/assets/hdri/studio_small_09.hdr"))
OUT = SITE / "public/frames"

TURN_FRAMES = 120
DEGREES_PER_FRAME = 360 / TURN_FRAMES
TAB_HEX = "FB6932"  # the V3.4 art's orange
WEBP_QUALITY = 84


@dataclass(frozen=True)
class Shot:
    width: int
    height: int
    frames: int
    yaw_to: float
    pitch: float
    fill: float
    extra: tuple[str, ...] = ()


TURN = Shot(1000, 1600, TURN_FRAMES, -DEGREES_PER_FRAME * (TURN_FRAMES - 1), 3.0, 0.86)
LID = Shot(1200, 1200, 1, 0.0, 90.0, 0.9, ("--look-top", "--no-back-card", "--ortho"))


def blender_args(shot: Shot, out: Path) -> list[str]:
    return [
        str(BLENDER), "-b", "--python", str(SCENE), "--python-exit-code", "1", "--",
        "--glb", str(CAN / "groove-can-sleek355.glb"), "--wrap", str(WRAP),
        "--mask", str(CAN / "wrap-mask-600dpi.png"), "--hdri", str(HDRI), "--out", str(out),
        "--width", str(shot.width), "--height", str(shot.height), "--samples", "64",
        "--matte", "--paper=ffffff", "--exposure=-0.7", "--fill-ratio=0.12",
        "--key-pos=-1.3,-0.9,1.8", "--hdri-strength=0.3", "--focal=135",
        "--frames", str(shot.frames), "--yaw-from=0", f"--yaw-to={shot.yaw_to}",
        f"--pitch-from={shot.pitch}", f"--pitch-to={shot.pitch}", f"--fill={shot.fill}", "--cam-y=0.5",
        f"--tab-color={TAB_HEX}", "--transparent", *shot.extra,
    ]


def render(shot: Shot, out: Path) -> list[Path]:
    res = subprocess.run(blender_args(shot, out), capture_output=True, text=True)
    frames = sorted(out.glob("frame-*.png"))
    if res.returncode or len(frames) != shot.frames:
        raise SystemExit("\n".join((res.stdout + res.stderr).splitlines()[-20:]))
    return frames


def on_white(png: Path) -> Image.Image:
    im = Image.open(png).convert("RGBA")
    ground = Image.new("RGB", im.size, "white")
    ground.paste(im, mask=im.getchannel("A"))
    return ground


def main() -> None:
    missing = [p for p in (BLENDER, SCENE, CAN / "groove-can-sleek355.glb", WRAP, HDRI) if not p.exists()]
    if missing:
        raise SystemExit("missing: " + ", ".join(str(p) for p in missing))
    (OUT / "turn").mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        turn_dir, lid_dir = Path(tmp) / "turn", Path(tmp) / "lid"
        turn_dir.mkdir(), lid_dir.mkdir()
        for i, png in enumerate(render(TURN, turn_dir), start=1):
            on_white(png).save(OUT / "turn" / f"can_{i:04d}.webp", quality=WEBP_QUALITY, method=6)
        (lid,) = render(LID, lid_dir)
        Image.open(lid).convert("RGBA").save(OUT / "lid.webp", quality=90, method=6)
    (OUT / "PLACEHOLDER.txt").write_text(
        "These frames are placeholders rendered from the Miami V3.4 can art by scripts/placeholder-frames.py.\n"
        "Replace this folder with the final frames, delete this file, and run `npm run frames`.\n"
    )
    print(f"wrote {TURN_FRAMES} turn frames and the lid to {OUT}", file=sys.stderr)


if __name__ == "__main__":
    main()
