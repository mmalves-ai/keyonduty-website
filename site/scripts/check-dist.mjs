// Post-build gate: fail when the string "TODO" appears anywhere in dist/, or
// when a required prerendered page or file is missing, or when the privacy
// or the SMS Terms page lacks the A2P 10DLC mobile-data paragraph (both
// sentences of brief section 0c), or when a prerendered HTML file carries a
// third-party script or an inline executable script (Google Analytics is
// injected from the bundle in the browser only, after the consent rules ran),
// or when a link to the product app (Get started, Log in) or to the live demo
// opens it in another language (es/ and pt/ pages must add lang=es|pt to app links
// and use the landing's /es/ or /pt/ page; English pages neither), or when a home page lacks
// the Get started, Log in or demo link, or when a retired launch-alert link remains.
// Assets: every local asset an HTML page or the web manifest references must exist (including
// absolute siteUrl images such as og:image, twitter:image and JSON-LD logo/image), and every file
// under brand/ and og/ must carry a version suffix (name-v2.png): Apache caches those paths for a
// year as immutable, so changed artwork needs a new name (deploy/apache/keyonduty.body.conf).
//
// A2P readiness: the Twilio campaign needs a U.S. support phone on /sms-terms
// (a tel:+1 link in the Support paragraph, from supportPhone in config/production.json).
// Without it the build only warns; set REQUIRE_A2P_READY=1 to make it fail.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, extname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { prerenderPaths } from '../src/router/paths.js'
import { LINK_LOCALES, siteConfig } from '../site.config.js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const TEXT = new Set([
  '.html',
  '.js',
  '.mjs',
  '.css',
  '.json',
  '.xml',
  '.txt',
  '.svg',
  '.webmanifest',
])

export const A2P_SENTENCE =
  'We do not sell, rent or share mobile phone numbers, SMS opt-in data or consent with third parties or affiliates for marketing or promotional purposes.'

export const A2P_SENTENCE_2 =
  'Text messaging originator opt-in data and consent will not be shared with any third parties, except service providers that deliver the messages on our behalf.'

/** A U.S. phone link as rendered by the SMS Terms Support paragraph ("... or call (786) 733-4236."). */
export const SMS_TERMS_PHONE = /<a href="tel:\+1\d{10}">\(\d{3}\) \d{3}-\d{4}<\/a>/

/** A <script> in prerendered HTML that runs code inline or loads a third-party host. */
export function forbiddenScripts(html) {
  return [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attrs, body]) => {
      if (/\bsrc\s*=\s*["']?(https?:)?\/\//i.test(attrs)) return true
      const data = /\btype\s*=\s*["']?application\/(ld\+)?json/i.test(attrs)
      return !/\bsrc\s*=/i.test(attrs) && !data && body.trim() !== ''
    })
    .map(([tag]) => tag.slice(0, 120))
}

/**
 * Links to the product app and to the live demo in the wrong language. Spanish and
 * Portuguese pages (es/..., pt/...) must open the app with lang=es|pt and the landing's
 * /es/ or /pt/ page; English pages neither. A retired launch-alert link (".../notify?product=keyonduty") is always a problem.
 */
export function appLinkProblems(rel, html, config = siteConfig) {
  const pageLang = LINK_LOCALES.find((l) => rel.startsWith(`${l}/`)) || null
  const problems = []
  for (const [, raw] of html.matchAll(/href="([^"]*)"/g)) {
    const href = raw.replace(/&amp;/g, '&')
    if (/\/notify\?product=keyonduty/.test(href)) {
      problems.push(`retired launch-alert link in ${rel}: ${href}`)
    } else if (config.appUrl && href.startsWith(`${config.appUrl}/`)) {
      const lang = new URL(href).searchParams.get('lang')
      if (lang !== pageLang) problems.push(`app link in the wrong language in ${rel}: ${href}`)
    } else if (config.landingUrl && href.startsWith(`${config.landingUrl}/`)) {
      const first = new URL(href).pathname.split('/')[1]
      const lang = LINK_LOCALES.includes(first) ? first : null
      if (lang !== pageLang) problems.push(`demo link in the wrong language in ${rel}: ${href}`)
    }
  }
  return problems
}

/** Home pages must offer Get started (app signup), Log in (app login) and the live demo. */
export function missingAppLinks(rel, html, config = siteConfig) {
  const hrefs = [...html.matchAll(/href="([^"]*)"/g)].map(([, h]) => h.replace(/&amp;/g, '&'))
  const wanted = {
    signup: (h) => h.startsWith(`${config.appUrl}/signup`),
    login: (h) => h.startsWith(`${config.appUrl}/login`),
    demo: (h) => h.startsWith(`${config.landingUrl}/`) && h.endsWith('#demo'),
  }
  return Object.entries(wanted)
    .filter(([, test]) => !hrefs.some(test))
    .map(([name]) => `${rel} has no ${name} link`)
}

/** dist-relative HTML file for a prerendered path ("/es/faq" -> "es/faq/index.html"). */
/**
 * Local asset URLs referenced by an HTML page: src, srcset, href of icons/manifest/preload, and
 * absolute URLs on the site's own origin that point at a file (og:image, twitter:image, JSON-LD).
 */
export function localAssetRefs(html, siteUrl = siteConfig.siteUrl) {
  const refs = new Set()
  if (siteUrl) {
    const origin = siteUrl.replace(/\/+$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const abs = new RegExp(`${origin}(/[^"'\\s<>?#]+\\.[a-z0-9]{2,5})(?=["'\\s<>?#])`, 'gi')
    for (const m of html.matchAll(abs)) refs.add(m[1])
  }
  for (const m of html.matchAll(/\s(?:src|srcset|imagesrcset)="([^"]+)"/g)) {
    for (const part of m[1].split(',')) {
      const url = part.trim().split(/\s+/)[0]
      if (url.startsWith('/') && !url.startsWith('//')) refs.add(url.split(/[?#]/)[0])
    }
  }
  for (const m of html.matchAll(
    /<link\b[^>]*\brel="(?:icon|apple-touch-icon|manifest|preload|modulepreload|stylesheet)"[^>]*>/g,
  )) {
    const href = /\shref="([^"]+)"/.exec(m[0])
    if (href && href[1].startsWith('/') && !href[1].startsWith('//'))
      refs.add(href[1].split(/[?#]/)[0])
  }
  return [...refs]
}

export function htmlFileFor(path) {
  if (path === '/404') return '404.html'
  if (path === '/') return 'index.html'
  return `${path.slice(1)}/index.html`
}

/** Brand artwork must be versioned (name-v2.ext): it is served with a one-year immutable cache. */
export const VERSIONED_DIRS = ['brand', 'og']
export const VERSIONED_NAME = /-v\d+\.[a-z0-9]+$/

/** Files under brand/ and og/ (dist- or public-relative paths) without a version suffix. */
export function unversionedBrandFiles(dir) {
  return VERSIONED_DIRS.filter((d) => existsSync(join(dir, d)))
    .flatMap((d) => walk(join(dir, d)))
    .map((f) => relative(dir, f).split('\\').join('/'))
    .filter((f) => !VERSIONED_NAME.test(f))
}

/** Icons listed in the web manifest that are missing from dist. */
export function missingManifestIcons(dist) {
  const file = join(dist, 'manifest.webmanifest')
  if (!existsSync(file)) return []
  let icons
  try {
    icons = JSON.parse(readFileSync(file, 'utf8')).icons || []
  } catch {
    return ['manifest.webmanifest is not valid JSON']
  }
  return icons
    .map((i) => i.src)
    .filter((src) => src.startsWith('/') && !existsSync(join(dist, src.split(/[?#]/)[0])))
    .map((src) => `manifest.webmanifest references missing ${src}`)
}

export function requiredFiles() {
  return [
    ...prerenderPaths().map(htmlFileFor),
    'manifest.webmanifest',
    'favicon.ico',
    'sitemap.xml',
    'robots.txt',
    'og/og-default-v2.jpg',
    'brand/icons/icon-maskable-512-v2.png',
  ]
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const file = join(dir, name)
    if (statSync(file).isDirectory()) walk(file, out)
    else out.push(file)
  }
  return out
}

/** Every problem found in a dist directory (empty array = OK). */
export function checkDist(dist) {
  if (!existsSync(dist)) return [`${dist} not found. Run the build first.`]
  const errors = []
  for (const file of requiredFiles()) {
    if (!existsSync(join(dist, file))) errors.push(`missing ${file}`)
  }
  for (const file of walk(dist)) {
    if (!TEXT.has(extname(file))) continue
    const lines = readFileSync(file, 'utf8').split('\n')
    lines.forEach((line, i) => {
      let at = line.indexOf('TODO')
      while (at !== -1) {
        const snippet = line.slice(Math.max(0, at - 40), at + 40).replace(/\s+/g, ' ')
        errors.push(`"TODO" in ${relative(dist, file)}:${i + 1}: ...${snippet}...`)
        at = line.indexOf('TODO', at + 4)
      }
    })
  }
  for (const file of walk(dist).filter((f) => extname(f) === '.html')) {
    for (const tag of forbiddenScripts(readFileSync(file, 'utf8'))) {
      errors.push(`third-party or inline script in ${relative(dist, file)}: ${tag}`)
    }
  }
  for (const file of walk(dist).filter((f) => extname(f) === '.html')) {
    for (const url of localAssetRefs(readFileSync(file, 'utf8'))) {
      if (!existsSync(join(dist, decodeURIComponent(url)))) {
        errors.push(`${relative(dist, file)} references missing ${url}`)
      }
    }
  }
  errors.push(...missingManifestIcons(dist))
  for (const file of unversionedBrandFiles(dist)) {
    errors.push(`${file} has no version suffix (-v2): brand/ and og/ are cached as immutable`)
  }
  for (const file of walk(dist).filter((f) => extname(f) === '.html')) {
    const rel = relative(dist, file).split('\\').join('/')
    const html = readFileSync(file, 'utf8')
    errors.push(...appLinkProblems(rel, html))
    const homes = ['index.html', ...LINK_LOCALES.map((l) => `${l}/index.html`)]
    if (homes.includes(rel)) errors.push(...missingAppLinks(rel, html))
  }
  for (const page of ['privacy/index.html', 'sms-terms/index.html']) {
    const file = join(dist, page)
    if (!existsSync(file)) continue
    const html = readFileSync(file, 'utf8')
    if (!html.includes(A2P_SENTENCE) || !html.includes(A2P_SENTENCE_2)) {
      errors.push(`${page} lacks the full A2P mobile-data paragraph`)
    }
  }
  return errors
}

/** What still blocks the A2P campaign submission (empty array = ready). */
export function a2pReadiness(dist) {
  const file = join(dist, 'sms-terms/index.html')
  if (!existsSync(file)) return ['sms-terms/index.html not found']
  if (!SMS_TERMS_PHONE.test(readFileSync(file, 'utf8'))) {
    return [
      'sms-terms/index.html shows no U.S. support phone: set supportPhone in config/production.json (or VITE_SUPPORT_PHONE) and rebuild before submitting the KeyOnDuty Alerts A2P campaign',
    ]
  }
  return []
}

function main() {
  const dist = join(root, 'dist')
  const errors = checkDist(dist)
  const pending = a2pReadiness(dist)
  if (process.env.REQUIRE_A2P_READY === '1') errors.push(...pending)
  else for (const p of pending) console.warn(`[check-dist] warning (A2P not ready): ${p}`)
  if (errors.length) {
    console.error(`[check-dist] FAILED (${errors.length} problem(s)):`)
    for (const e of errors.slice(0, 50)) console.error(`  - ${e}`)
    process.exit(1)
  }
  console.log('[check-dist] OK: no "TODO", required pages present, A2P paragraph present.')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
