// Pure route table shared by the Vue app (src/router/routes.js), the build
// (vite.config.js -> includedRoutes) and the SEO script (scripts/seo-files.mjs).
// No Vue imports here: Node loads this file while Vite reads its config.

export const DEFAULT_LOCALE = 'en'
export const LOCALES = ['en', 'es', 'pt']

// HTML lang / hreflang code for each locale (Portuguese is Brazilian Portuguese).
export const LOCALE_TAGS = { en: 'en', es: 'es', pt: 'pt-BR' }

// Open Graph locale for each locale.
export const OG_LOCALES = { en: 'en_US', es: 'es_US', pt: 'pt_BR' }

/**
 * Static pages. `name` is the base route name (Spanish and Portuguese copies
 * are prefixed with "es-" / "pt-"). `metaKey` holds { title, description } in src/content/<locale>.json.
 * `component` names a page in src/router/routes.js; `legal` is the copy
 * namespace of a legal page. `sitemap: false` keeps a page out of sitemap.xml;
 * `localized: false` means English only (Apache serves a single 404.html).
 */
export const PAGES = [
  { name: 'home', path: '/', component: 'home', metaKey: 'meta.home' },
  {
    name: 'how-it-works',
    path: '/how-it-works',
    component: 'howItWorks',
    metaKey: 'meta.howItWorks',
  },
  { name: 'pricing', path: '/pricing', component: 'pricing', metaKey: 'meta.pricing' },
  {
    name: 'who-its-for',
    path: '/who-its-for',
    component: 'whoItsFor',
    metaKey: 'meta.whoItsFor',
  },
  { name: 'faq', path: '/faq', component: 'faq', metaKey: 'meta.faq' },
  { name: 'contact', path: '/contact', component: 'contact', metaKey: 'meta.contact' },
  {
    name: 'terms',
    path: '/terms',
    component: 'legal',
    metaKey: 'legal.terms.meta',
    legal: 'terms',
  },
  {
    name: 'privacy',
    path: '/privacy',
    component: 'legal',
    metaKey: 'legal.privacy.meta',
    legal: 'privacy',
  },
  {
    name: 'sms-terms',
    path: '/sms-terms',
    component: 'legal',
    metaKey: 'legal.smsTerms.meta',
    legal: 'smsTerms',
  },
  { name: 'sms-opt-in', path: '/sms-opt-in', component: 'smsOptIn', metaKey: 'meta.smsOptIn' },
  {
    name: 'acceptable-use',
    path: '/acceptable-use',
    component: 'legal',
    metaKey: 'legal.acceptableUse.meta',
    legal: 'acceptableUse',
  },
  {
    name: 'data-deletion',
    path: '/data-deletion',
    component: 'legal',
    metaKey: 'legal.dataDeletion.meta',
    legal: 'dataDeletion',
  },
  {
    name: 'not-found',
    path: '/404',
    component: 'notFound',
    metaKey: 'meta.notFound',
    sitemap: false,
    localized: false,
  },
]

/** Prefix a locale-neutral path ("/pricing") for a locale ("/es/pricing"). */
export function localizePath(path, locale = DEFAULT_LOCALE) {
  const clean = path.startsWith('/') ? path : `/${path}`
  if (!locale || locale === DEFAULT_LOCALE) return clean
  return clean === '/' ? `/${locale}` : `/${locale}${clean}`
}

/** Split "/es/pricing" into { locale: "es", path: "/pricing" }. */
export function splitLocalePath(fullPath) {
  const match = /^\/(es|pt)(?=\/|$|\?|#)(.*)$/.exec(fullPath || '/')
  if (!match) return { locale: DEFAULT_LOCALE, path: fullPath || '/' }
  return { locale: match[1], path: match[2] || '/' }
}

/** Route name for a base page name in a locale ("pricing" -> "es-pricing"). */
export function localeRouteName(name, locale = DEFAULT_LOCALE) {
  return locale === DEFAULT_LOCALE ? name : `${locale}-${name}`
}

/** Pages that exist in a locale. */
export function pagesFor(locale = DEFAULT_LOCALE) {
  return PAGES.filter((page) => locale === DEFAULT_LOCALE || page.localized !== false)
}

/** Every path to prerender, English first. */
export function prerenderPaths(locales = LOCALES) {
  return locales.flatMap((locale) =>
    pagesFor(locale).map((page) => localizePath(page.path, locale)),
  )
}

/** Locale-neutral paths that belong in the sitemap. */
export function sitemapBasePaths() {
  return PAGES.filter((page) => page.sitemap !== false).map((page) => page.path)
}
