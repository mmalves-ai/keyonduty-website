// Build the KeyOnDuty vector logo (SVG) from Inter Bold (static 700) outlines.
// Usage: NODE_PATH=<dir with node_modules/{fontkit,sharp}> node docs/brand/make_logo.mjs <@fontsource/inter/files/inter-latin-700-normal.woff2>
// Writes site/public/brand/{logo-mark,logo-horizontal-light,logo-horizontal-dark}.svg (wordmark as
// paths, no font needed) and the PNG/WebP derivatives used by the site and the icons.
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(path.join(process.env.NODE_PATH || '.', 'x.js'))
const fontkit = require('fontkit')
const sharp = require('sharp')

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const OUT = path.join(ROOT, 'site', 'public', 'brand')
const NAVY = '#101b31', TEAL = '#136d64', MINT = '#9ee5d3', WHITE = '#ffffff'

// Mark on a 256 grid: teal tile, white key (ring bow + shaft + two bits), mint signal arcs.
const MARK = `<rect width="256" height="256" rx="58" fill="${TEAL}"/>
<circle cx="84" cy="156" r="35" fill="none" stroke="${WHITE}" stroke-width="22"/>
<path d="M115 145h93a11 11 0 0 1 0 22h-6v20a9 9 0 0 1-18 0v-20h-12v13a9 9 0 0 1-18 0v-13h-39z" fill="${WHITE}"/>
<path d="M146 98a46 46 0 0 1 46 46" fill="none" stroke="${MINT}" stroke-width="15" stroke-linecap="round"/>
<path d="M146 60a84 84 0 0 1 84 84" fill="none" stroke="${MINT}" stroke-width="15" stroke-linecap="round" opacity=".7"/>`

const font = fontkit.openSync(process.argv[2])

function wordmark(size, x0, baseline, chunks) {
  const scale = size / font.unitsPerEm
  const track = -0.025 * size
  let x = x0
  const parts = chunks.map(([text, color]) => {
    let d = ''
    for (const glyph of font.layout(text).glyphs) {
      const t = glyph.path.scale(scale, -scale).translate(x, baseline)
      d += t.toSVG()
      x += glyph.advanceWidth * scale + track
    }
    return `<path fill="${color}" d="${d}"/>`
  })
  return { body: parts.join('\n'), end: x - track }
}

const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="KeyOnDuty"><title>KeyOnDuty</title>\n${body}\n</svg>\n`

fs.mkdirSync(path.join(OUT, 'opt'), { recursive: true })
fs.mkdirSync(path.join(OUT, 'icons'), { recursive: true })
const markSvg = svg(256, 256, MARK)
fs.writeFileSync(path.join(OUT, 'logo-mark.svg'), markSvg)
const files = {}
for (const [variant, c1, c2] of [['light', NAVY, TEAL], ['dark', WHITE, MINT]]) {
  const { body, end } = wordmark(168, 314, 218, [['Key', c1], ['On', c2], ['Duty', c1]])
  const width = 1280 // fixed artwork aspect 1280x320 (BrandLogo.vue); text ends before it
  const s = svg(width, 320, `<g transform="translate(24 32)">${MARK}</g>\n${body}`)
  files[variant] = { s, width }
  fs.writeFileSync(path.join(OUT, `logo-horizontal-${variant}.svg`), s)
  console.log(variant, 'width', width)
}

const png = (s, w, h, bg) => {
  let p = sharp(Buffer.from(s), { density: 288 }).resize(w, h, { fit: 'contain', background: '#0000' })
  if (bg) p = p.flatten({ background: bg })
  return p
}
const W = files.light.width
// Raster logos (the site <img> fallback and the WebP srcset)
await png(files.light.s, W, 320).png().toFile(path.join(OUT, 'logo-horizontal-transparent.png'))
await png(files.dark.s, W, 320).png().toFile(path.join(OUT, 'logo-horizontal-dark.png'))
for (const [variant, name] of [['light', 'logo-light'], ['dark', 'logo-dark']])
  for (const h of [64, 128]) {
    const w = Math.round((W * h) / 320)
    await png(files[variant].s, w, h).webp({ lossless: true }).toFile(path.join(OUT, 'opt', `${name}-${w}.webp`))
    console.log(`${name}-${w}.webp`)
  }
await png(markSvg, 512, 512).png().toFile(path.join(OUT, 'logo-mark.png'))
for (const s of [64, 128, 256]) await png(markSvg, s, s).webp({ lossless: true }).toFile(path.join(OUT, 'opt', `mark-${s}.webp`))
// Icons: full-bleed tile for maskable/apple (safe zone 80%), rounded tile for the others.
const bleed = svg(256, 256, `<rect width="256" height="256" fill="${TEAL}"/><g transform="translate(25.6 25.6) scale(.8)">${MARK.replace(/rx="58"/, 'rx="0"')}</g>`)
for (const [name, s, src] of [
  ['icon-192.png', 192, markSvg], ['icon-512.png', 512, markSvg], ['favicon-32.png', 32, markSvg],
  ['icon-maskable-512.png', 512, bleed], ['apple-touch-icon-180.png', 180, bleed],
]) await png(src, s, s).png().toFile(path.join(OUT, 'icons', name))
console.log('done; logo aspect', W, 'x 320')

// Open Graph image 1200x630: navy panel with the dark logo and the tagline, hero photo on the right.
const regular = fontkit.openSync(process.argv[2].replace('-700-', '-500-'))
function line(f, text, size, x, baseline, color) {
  const scale = size / f.unitsPerEm
  let cx = x, d = ''
  for (const g of f.layout(text).glyphs) {
    d += g.path.scale(scale, -scale).translate(cx, baseline).toSVG()
    cx += g.advanceWidth * scale - 0.01 * size
  }
  return `<path fill="${color}" d="${d}"/>`
}
const taglines = ["Your rentals' maintenance line,", 'answered day and night', 'by call or text.']
const ogText = taglines.map((t, i) => line(regular, t, 40, 64, 330 + i * 54, WHITE)).join('\n')
// Badge: the starting price (was "Launching soon" until the site linked to the app, 13 Dec 2026).
const BADGE = 'Starting at USD 197/month'
const badgeWidth = Math.round(
  regular.layout(BADGE).glyphs.reduce((w, g) => w + g.advanceWidth * (24 / regular.unitsPerEm) - 0.24, 0) + 56,
)
const badge = `<rect x="64" y="500" width="${badgeWidth}" height="48" rx="24" fill="none" stroke="${MINT}" stroke-width="2"/>` +
  line(regular, BADGE, 24, 92, 532, MINT)
const ogSvg = svg(1200, 630, `<rect width="1200" height="630" fill="${NAVY}"/>
<g transform="translate(64 120) scale(.42)">${files.dark.s.replace(/^<svg[^>]*>|<\/svg>\s*$/g, '').replace(/<title>.*?<\/title>/, '')}</g>
${ogText}
${badge}`)
const photo = await sharp(path.join(ROOT, 'docs', 'images', 'raw', 'hero-night.png')).resize(520, 630, { fit: 'cover', position: 'left' }).toBuffer()
fs.mkdirSync(path.join(ROOT, 'site', 'public', 'og'), { recursive: true })
await sharp(Buffer.from(ogSvg)).composite([{ input: photo, left: 680, top: 0 }]).png({ compressionLevel: 9 })
  .toFile(path.join(ROOT, 'site', 'public', 'og', 'og-default.png'))
console.log('og/og-default.png')
