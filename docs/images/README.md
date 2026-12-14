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

The logo is the product app's shield identity (Dec 2026; it replaced the first teal key with
signal arcs): `site/public/brand/logo-mark-v2.svg` (navy tile, amber shield outline around an
amber key) and `logo-horizontal-{light,dark}-v2.svg` (1280x320; wordmark "KeyOnDuty" in Inter
Bold converted to paths, navy on light, white on dark). `docs/brand/make_logo.mjs` writes the SVGs
and every derivative (`brand/*-v2.png`, `brand/opt/*-v2.webp`, `brand/icons/*-v2.*`,
`og/og-default-v2.png`, `/favicon.ico`). Names are versioned (`-v2`) because these files are
cached for a year: changed artwork needs a new version, see `docs/ARCHITECTURE.md` section 5.

```bash
NODE_PATH=<dir with node_modules/{fontkit,sharp,@fontsource/inter}> \
  node docs/brand/make_logo.mjs <node_modules>/@fontsource/inter/files/inter-latin-700-normal.woff2
```

`favicon.ico` (16/32/48 PNG entries) is written by the same script.
