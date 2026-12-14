// Recolor the off-brand teal/mint accents of three raw photos to the shield palette (amber), with
// no new image generation: a hue shift limited to a hue band, a saturation floor and an optional
// box, feathered at every edge so the change blends in.
// Usage: NODE_PATH=<dir with node_modules/sharp> node docs/images/recolor.mjs
// Reads docs/images/raw/<name>.png and writes docs/images/raw/<name>-v2.png (the -v2 names are
// the ones served; /img is fixed-name with a long cache, so changed photos get a new name).
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(path.join(process.env.NODE_PATH || '.', 'x.js'))
const sharp = require('sharp')
const RAW = path.join(path.dirname(fileURLToPath(import.meta.url)), 'raw')

// box = [x0, y0, x1, y1] as fractions of the image; hue band in degrees; toHue = amber (#f5a524 is
// 37 deg); sMul scales the saturation of recolored pixels (lower = oatmeal instead of amber).
const RULES = {
  // Hero: the phone screen glow (teal) becomes a warm amber glow; the night sky stays blue.
  'hero-night': [{ box: [0.1, 0.55, 0.48, 1], hue: [150, 212], minS: 0.1, toHue: 37, sMul: 1 }],
  // Repair: teal glove cuffs, screwdriver handle, toolbox inserts, cloth and plates become amber.
  'request-repair': [{ box: [0, 0, 1, 1], hue: [168, 200], minS: 0.3, toHue: 36, sMul: 0.95 }],
  // Heat: the mint knit throw becomes a warm oatmeal throw.
  'request-heat': [{ box: [0.64, 0.68, 1, 1], hue: [150, 215], minS: 0.08, toHue: 33, sMul: 0.75 }],
}

const FEATHER_H = 10 // degrees
const FEATHER_S = 0.08
const FEATHER_BOX = 0.03 // fraction of the image

function rgbToHsv(r, g, b) {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  let h = 0
  if (d) {
    if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  return [h, max ? d / max : 0, max]
}

function hsvToRgb(h, s, v) {
  const c = v * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = v - c
  const [r, g, b] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]
  return [r + m, g + m, b + m]
}

const ramp = (d, f) => Math.max(0, Math.min(1, d / f))

for (const [name, rules] of Object.entries(RULES)) {
  const { data, info } = await sharp(path.join(RAW, `${name}.png`))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const { width: W, height: H } = info
  const out = Buffer.from(data)
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 3
      const r = data[i] / 255
      const g = data[i + 1] / 255
      const b = data[i + 2] / 255
      const [h, s, v] = rgbToHsv(r, g, b)
      let rr = r
      let gg = g
      let bb = b
      for (const rule of rules) {
        const [x0, y0, x1, y1] = rule.box
        const fx = x / W
        const fy = y / H
        const wBox = Math.min(
          x0 <= 0 ? 1 : ramp(fx - x0, FEATHER_BOX),
          x1 >= 1 ? 1 : ramp(x1 - fx, FEATHER_BOX),
          y0 <= 0 ? 1 : ramp(fy - y0, FEATHER_BOX),
          y1 >= 1 ? 1 : ramp(y1 - fy, FEATHER_BOX),
        )
        const wHue = Math.min(ramp(h - rule.hue[0], FEATHER_H), ramp(rule.hue[1] - h, FEATHER_H))
        const wSat = ramp(s - rule.minS, FEATHER_S)
        const w = wBox * wHue * wSat
        if (w <= 0) continue
        const [nr, ng, nb] = hsvToRgb(rule.toHue, Math.min(1, s * rule.sMul), v)
        rr = rr + (nr - rr) * w
        gg = gg + (ng - gg) * w
        bb = bb + (nb - bb) * w
      }
      out[i] = Math.round(rr * 255)
      out[i + 1] = Math.round(gg * 255)
      out[i + 2] = Math.round(bb * 255)
    }
  const dest = path.join(RAW, `${name}-v2.png`)
  await sharp(out, { raw: { width: W, height: H, channels: 3 } }).png({ compressionLevel: 9 }).toFile(dest)
  console.log(path.relative(process.cwd(), dest))
}
