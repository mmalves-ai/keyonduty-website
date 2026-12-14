// Build the KeyOnDuty vector logo (SVG) from Inter Bold (static 700) outlines.
// Usage: NODE_PATH=<dir with node_modules/{fontkit,sharp}> node docs/brand/make_logo.mjs <@fontsource/inter/files/inter-latin-700-normal.woff2>
// Writes site/public/brand/{logo-mark,logo-horizontal-light,logo-horizontal-dark}-v2.svg (wordmark
// as paths, no font needed) and the PNG/WebP derivatives used by the site and the icons.
//
// Versioned names: every file under brand/ and og/ carries BRAND_VERSION ("-v2") because Apache
// caches them for a year as immutable. Artwork that changes MUST get a new version: bump
// BRAND_VERSION, update the references (site/index.html, manifest.webmanifest, BrandLogo.vue,
// usePageHead.js, seo/jsonld.js, scripts/check-dist.mjs), delete the old files and refresh
// site/test/brand-assets.lock.json (site/test/brand-assets.test.js fails until then).
// /favicon.ico is the one fixed name (browsers ask for it by path; short cache).
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(path.join(process.env.NODE_PATH || '.', 'x.js'))
const fontkit = require('fontkit')
const sharp = require('sharp')

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const OUT = path.join(ROOT, 'site', 'public', 'brand')
const BRAND_VERSION = '-v2'
// 'logo-mark.svg' -> 'logo-mark-v2.svg'
const v = (name) => name.replace(/(\.[a-z0-9]+)$/, `${BRAND_VERSION}$1`)
// Shield identity (owner decision, Dec 2026): the same mark as the product app
// (keyonduty-app app/public/favicon.svg): navy tile, amber shield outline with an amber key.
const NAVY = '#12304a', AMBER = '#f5a524', WHITE = '#ffffff'

// Mark on a 256 grid = the app's 512 favicon at half scale. `s` shrinks the glyph around the
// centre (maskable / apple icons keep it inside the safe zone).
const glyph = (s = 1) => {
  const t = (x, y) => `${+(128 + (x - 128) * s).toFixed(2)} ${+(128 + (y - 128) * s).toFixed(2)}`
  const w = (n) => +(n * s).toFixed(2)
  return `<path d="M${t(128, 46)} L${t(196, 71)} L${t(196, 131)} C${t(196, 176)} ${t(165, 205)} ${t(128, 220)} C${t(91, 205)} ${t(60, 176)} ${t(60, 131)} L${t(60, 71)} Z" fill="none" stroke="${AMBER}" stroke-width="${w(13)}" stroke-linejoin="round"/>
<circle cx="128" cy="${+(128 + (111 - 128) * s).toFixed(2)}" r="${w(22)}" fill="none" stroke="${AMBER}" stroke-width="${w(12)}"/>
<path d="M${t(128, 133)} L${t(128, 183)} M${t(128, 159)} L${t(146, 159)} M${t(128, 176)} L${t(141, 176)}" fill="none" stroke="${AMBER}" stroke-width="${w(12)}" stroke-linecap="round"/>`
}
const MARK = `<rect width="256" height="256" rx="56" fill="${NAVY}"/>\n${glyph()}`
// On-dark lockup (footer, OG card): the navy tile would vanish on the navy background, so the
// tile is the darker navy with a faint light edge and reads as the same tile as in the header.
const NAVY_DEEP = '#0c2236'
const MARK_ON_DARK = `<rect x="3" y="3" width="250" height="250" rx="53" fill="${NAVY_DEEP}" stroke="${WHITE}" stroke-opacity=".22" stroke-width="6"/>\n${glyph()}`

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
fs.writeFileSync(path.join(OUT, v('logo-mark.svg')), markSvg)
const files = {}
// Wordmark in one colour, as in the app's lockup (BrandMark.vue): navy on light, white on dark.
for (const [variant, c1] of [['light', NAVY], ['dark', WHITE]]) {
  const { body } = wordmark(168, 314, 218, [['KeyOnDuty', c1]])
  const width = 1280 // fixed artwork aspect 1280x320 (BrandLogo.vue); text ends before it
  const tile = variant === 'dark' ? MARK_ON_DARK : MARK
  const s = svg(width, 320, `<g transform="translate(24 32)">${tile}</g>\n${body}`)
  files[variant] = { s, width }
  fs.writeFileSync(path.join(OUT, v(`logo-horizontal-${variant}.svg`)), s)
  console.log(variant, 'width', width)
}

const png = (s, w, h, bg) => {
  let p = sharp(Buffer.from(s), { density: 288 }).resize(w, h, { fit: 'contain', background: '#0000' })
  if (bg) p = p.flatten({ background: bg })
  return p
}
const W = files.light.width
// Raster logos (the site <img> fallback and the WebP srcset)
await png(files.light.s, W, 320).png().toFile(path.join(OUT, v('logo-horizontal-transparent.png')))
await png(files.dark.s, W, 320).png().toFile(path.join(OUT, v('logo-horizontal-dark.png')))
for (const [variant, name] of [['light', 'logo-light'], ['dark', 'logo-dark']])
  for (const h of [64, 128]) {
    const w = Math.round((W * h) / 320)
    await png(files[variant].s, w, h).webp({ lossless: true }).toFile(path.join(OUT, 'opt', v(`${name}-${w}.webp`)))
    console.log(v(`${name}-${w}.webp`))
  }
await png(markSvg, 512, 512).png().toFile(path.join(OUT, v('logo-mark.png')))
for (const s of [64, 128, 256]) await png(markSvg, s, s).webp({ lossless: true }).toFile(path.join(OUT, 'opt', v(`mark-${s}.webp`)))
// Icons: full-bleed tile for maskable/apple (safe zone 80%), rounded tile for the others.
const bleed = svg(256, 256, `<rect width="256" height="256" fill="${NAVY}"/>\n${glyph(0.72)}`)
const apple = svg(256, 256, `<rect width="256" height="256" fill="${NAVY}"/>\n${glyph(0.9)}`)
for (const [name, s, src] of [
  ['icon-192.png', 192, markSvg], ['icon-512.png', 512, markSvg], ['favicon-32.png', 32, markSvg],
  ['icon-maskable-512.png', 512, bleed], ['apple-touch-icon-180.png', 180, apple],
]) await png(src, s, s).png().toFile(path.join(OUT, 'icons', v(name)))
// favicon.ico (16/32/48 PNG entries) for /favicon.ico (fixed name) and /brand/icons/favicon-v2.ico.
const icoImgs = await Promise.all([16, 32, 48].map((s) => png(markSvg, s, s).png().toBuffer()))
const icoHead = Buffer.alloc(6 + 16 * icoImgs.length)
icoHead.writeUInt16LE(0, 0); icoHead.writeUInt16LE(1, 2); icoHead.writeUInt16LE(icoImgs.length, 4)
let icoOff = icoHead.length
icoImgs.forEach((b, i) => {
  const sz = [16, 32, 48][i], o = 6 + 16 * i
  icoHead.writeUInt8(sz, o); icoHead.writeUInt8(sz, o + 1); icoHead.writeUInt16LE(1, o + 4); icoHead.writeUInt16LE(32, o + 6)
  icoHead.writeUInt32LE(b.length, o + 8); icoHead.writeUInt32LE(icoOff, o + 12); icoOff += b.length
})
const ico = Buffer.concat([icoHead, ...icoImgs])
fs.writeFileSync(path.join(OUT, 'icons', v('favicon.ico')), ico)
fs.writeFileSync(path.join(ROOT, 'site', 'public', 'favicon.ico'), ico)
console.log('done; logo aspect', W, 'x 320')

// Open Graph image 1200x630 (JPEG): navy panel with the dark logo and the tagline, hero photo on the right.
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
const badge = `<rect x="64" y="500" width="${badgeWidth}" height="48" rx="24" fill="none" stroke="${AMBER}" stroke-width="2"/>` +
  line(regular, BADGE, 24, 92, 532, AMBER)
const ogSvg = svg(1200, 630, `<rect width="1200" height="630" fill="${NAVY}"/>
<g transform="translate(64 120) scale(.42)">${files.dark.s.replace(/^<svg[^>]*>|<\/svg>\s*$/g, '').replace(/<title>.*?<\/title>/, '')}</g>
${ogText}
${badge}`)
// hero-night-v2 = the recolored hero (warm amber phone glow, docs/images/recolor.mjs).
const photo = await sharp(path.join(ROOT, 'docs', 'images', 'raw', 'hero-night-v2.png')).resize(520, 630, { fit: 'cover', position: 'left' }).toBuffer()
fs.mkdirSync(path.join(ROOT, 'site', 'public', 'og'), { recursive: true })
// JPEG, not PNG: half of the card is a photo, and link previews (WhatsApp) skip images over ~300 KB.
await sharp(Buffer.from(ogSvg)).composite([{ input: photo, left: 680, top: 0 }]).flatten({ background: NAVY })
  .jpeg({ quality: 85, mozjpeg: true })
  .toFile(path.join(ROOT, 'site', 'public', 'og', v('og-default.jpg')))
console.log(`og/${v('og-default.jpg')}`)
