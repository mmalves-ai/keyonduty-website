// Post-build SEO files, written into dist/:
//   sitemap.xml  every prerendered page in English, Spanish and Portuguese (except /404),
//                with hreflang alternates (en, es, pt-BR, x-default);
//   robots.txt   allows all crawlers, keeps them out of /api/, points to the sitemap.
// The site URL comes from config (site.config.js), never from code.
import { existsSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  DEFAULT_LOCALE,
  LOCALES,
  LOCALE_TAGS,
  localizePath,
  sitemapBasePaths,
} from '../src/router/paths.js'
import { siteConfig } from '../site.config.js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')

const xml = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

export function absolute(path, base = siteConfig.siteUrl) {
  return `${base}${path === '/' ? '' : path.replace(/\/+$/, '')}`
}

const LEGAL = new Set([
  '/terms',
  '/privacy',
  '/sms-terms',
  '/sms-opt-in',
  '/acceptable-use',
  '/data-deletion',
])

export function buildSitemap(base = siteConfig.siteUrl) {
  const entries = []
  for (const path of sitemapBasePaths()) {
    const alternates = LOCALES.map(
      (l) =>
        `    <xhtml:link rel="alternate" hreflang="${LOCALE_TAGS[l]}" href="${xml(absolute(localizePath(path, l), base))}"/>`,
    )
    alternates.push(
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${xml(absolute(localizePath(path, DEFAULT_LOCALE), base))}"/>`,
    )
    const priority = path === '/' ? '1.0' : LEGAL.has(path) ? '0.3' : '0.8'
    for (const locale of LOCALES) {
      entries.push(
        [
          '  <url>',
          `    <loc>${xml(absolute(localizePath(path, locale), base))}</loc>`,
          ...alternates,
          `    <priority>${priority}</priority>`,
          '  </url>',
        ].join('\n'),
      )
    }
  }
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n')
}

export function buildRobots(base = siteConfig.siteUrl) {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    '',
    `Sitemap: ${base}/sitemap.xml`,
    '',
  ].join('\n')
}

function main() {
  if (!existsSync(dist)) {
    console.error('[seo-files] dist/ not found. Run the build first.')
    process.exit(1)
  }
  const sitemap = buildSitemap()
  writeFileSync(join(dist, 'sitemap.xml'), sitemap)
  writeFileSync(join(dist, 'robots.txt'), buildRobots())
  const count = (sitemap.match(/<url>/g) || []).length
  console.log(`[seo-files] sitemap.xml (${count} URLs) and robots.txt written.`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
