# Website images and brand artwork

## Photos

Five photos, generated with the OpenAI Images API (`gpt-image-2`, 1536x1024, quality `high`):
prompts in [prompts.md](prompts.md), raw PNGs in `raw/`. **Generation cost: 5 generations, one per
photo, no retries** (well under the USD 5 budget set for this site). No other paid API calls.

| Name | Used on |
|---|---|
| `hero-night` | Home hero, OG image |
| `request-leak`, `request-heat`, `request-power`, `request-repair` | Who it's for (request types) |

Rebuild the served files (`site/public/img/<name>-{800,1600}.{webp,avif}`):

```bash
python3 -I docs/images/build_derivatives.py /tmp/kod-img        # Pillow: resize + WebP
NODE_PATH=<dir with node_modules/sharp> node docs/images/encode_avif.cjs /tmp/kod-img   # AVIF
```

## Logo, icons and OG image

No final logo files existed, so the logo was designed as vector artwork:
`site/public/brand/logo-mark.svg` (teal tile, white key, mint signal arcs) and
`logo-horizontal-{light,dark}.svg` (1280x320; wordmark "KeyOnDuty" in Inter Bold converted to
paths, "On" in teal / mint). `docs/brand/make_logo.mjs` writes the SVGs and every derivative
(`brand/*.png`, `brand/opt/*.webp`, `brand/icons/*`, `og/og-default.png`):

```bash
NODE_PATH=<dir with node_modules/{fontkit,sharp,@fontsource/inter}> \
  node docs/brand/make_logo.mjs <node_modules>/@fontsource/inter/files/inter-latin-700-normal.woff2
```

`favicon.ico` (16/32/48) is made from `brand/icons/icon-512.png` with Pillow.
