#!/usr/bin/env python3
"""Build the optimized site photos (WebP + lossless PNG intermediates for AVIF).

Usage: python3 -I docs/images/build_derivatives.py <scratch-dir>
       NODE_PATH=<dir with node_modules/sharp> node docs/images/encode_avif.cjs <scratch-dir>
Pillow does the Lanczos resizing and WebP output; encode_avif.cjs (sharp) writes the AVIF files.
Logos, icons and the OG image come from docs/brand/make_logo.mjs.
"""
import pathlib
import sys

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
RAW = ROOT / "docs" / "images" / "raw"
SITE = ROOT / "site" / "public"
# -v2 = recolored by recolor.mjs (teal accents to amber); /img is fixed-name, so a changed photo
# gets a new name.
PHOTOS = ["hero-night-v2", "request-leak", "request-heat-v2", "request-power", "request-repair-v2"]
WIDTHS = {800: 533, 1600: 1067}
WEBP_Q = 78
WEBP_800_BUDGET = 80 * 1024


def main():
    scratch = pathlib.Path(sys.argv[1])
    scratch.mkdir(parents=True, exist_ok=True)
    out = SITE / "img"
    out.mkdir(parents=True, exist_ok=True)
    for name in PHOTOS:
        src = Image.open(RAW / f"{name}.png").convert("RGB")
        for w, h in WIDTHS.items():
            im = src.resize((w, h), Image.LANCZOS)
            im.save(scratch / f"{name}-{w}.png")
            dest = out / f"{name}-{w}.webp"
            q = WEBP_Q
            while True:
                im.save(dest, "WEBP", quality=q, method=6)
                if w != 800 or dest.stat().st_size <= WEBP_800_BUDGET or q <= 60:
                    break
                q -= 4
            print(f"{dest.relative_to(ROOT)} q={q} {dest.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
