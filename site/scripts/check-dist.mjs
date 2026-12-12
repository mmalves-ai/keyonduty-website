// Post-build gate: fail when the string "TODO" appears anywhere in dist/, or
// when a required prerendered page or file is missing, or when the privacy
// or the SMS Terms page lacks the A2P 10DLC mobile-data paragraph (both
// sentences of brief section 0c), or when a prerendered HTML file carries a
// third-party script or an inline executable script (Google Analytics is
// injected from the bundle in the browser only, after the consent rules ran),
// or when a launch-alert link points to the parent site's form in the other
// language (es/ pages must link /es/notify, English pages /notify).
//
// A2P readiness: the Twilio campaign needs a U.S. support phone on /sms-terms.
// Until one is configured (supportPhone / VITE_SUPPORT_PHONE) the build only
// warns; set REQUIRE_A2P_READY=1 to make it fail (use it for the build that
// precedes the A2P campaign submission).
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, extname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { prerenderPaths } from '../src/router/paths.js'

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

/** A U.S. phone as rendered by the SMS Terms "Phone (U.S.): ..." paragraph. */
export const SMS_TERMS_PHONE = /Phone \(U\.S\.\): [^<]*\d{3}[^<]*\d{4}/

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
 * Launch-alert links in the wrong language: Spanish pages (es/...) must link the
 * parent site's /es/notify form, English pages its /notify form.
 */
export function launchAlertsProblems(rel, html) {
  const spanish = rel.startsWith('es/')
  return [...html.matchAll(/href="[^"]*?(\/es)?\/notify\?product=keyonduty"/g)]
    .filter(([, es]) => Boolean(es) !== spanish)
    .map(([tag]) => `launch-alert link in the wrong language in ${rel}: ${tag}`)
}

/** dist-relative HTML file for a prerendered path ("/es/faq" -> "es/faq/index.html"). */
/** Local asset URLs (src, srcset, href of icons/manifest/preload) referenced by an HTML page. */
export function localAssetRefs(html) {
  const refs = new Set()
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

export function requiredFiles() {
  return [
    ...prerenderPaths().map(htmlFileFor),
    'manifest.webmanifest',
    'favicon.ico',
    'sitemap.xml',
    'robots.txt',
    'og/og-default.png',
    'brand/icons/icon-maskable-512.png',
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
  for (const file of walk(dist).filter((f) => extname(f) === '.html')) {
    const rel = relative(dist, file).split('\\').join('/')
    for (const problem of launchAlertsProblems(rel, readFileSync(file, 'utf8'))) {
      errors.push(problem)
    }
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
