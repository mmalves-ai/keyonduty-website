// Per-page <head>: title, description, canonical, hreflang (en, es,
// x-default), Open Graph / Twitter tags and optional JSON-LD.
import { computed, toValue } from 'vue'
import { useHead } from '@unhead/vue'
import { useRoute } from 'vue-router'
import { siteConfig } from '../../site.config.js'
import { useCopy } from '../i18n/index.js'
import { DEFAULT_LOCALE, LOCALES, LOCALE_TAGS, OG_LOCALES, localizePath } from '../router/paths.js'

export const OG_IMAGE = '/og/og-default-v2.jpg'

/** Absolute URL on the site for a path (no trailing slash). */
export function absoluteUrl(path = '/', base = siteConfig.siteUrl) {
  const clean = path.length > 1 ? path.replace(/\/+$/, '') : path
  return `${base}${clean === '/' ? '' : clean}`
}

/** Canonical and alternate links for a locale-neutral path. */
export function alternateLinks(basePath, locale, { alternates = true } = {}) {
  const links = [{ rel: 'canonical', href: absoluteUrl(localizePath(basePath, locale)) }]
  if (!alternates) return links
  for (const l of LOCALES) {
    links.push({
      rel: 'alternate',
      hreflang: LOCALE_TAGS[l],
      href: absoluteUrl(localizePath(basePath, l)),
    })
  }
  links.push({
    rel: 'alternate',
    hreflang: 'x-default',
    href: absoluteUrl(localizePath(basePath, DEFAULT_LOCALE)),
  })
  return links
}

/**
 * @param {object} [opts]
 * @param {string} [opts.metaKey]  copy namespace with { title, description } (default route.meta.metaKey)
 * @param {boolean} [opts.noindex]
 * @param {object|object[]|Function|import('vue').Ref} [opts.jsonLd]
 */
export function usePageHead(opts = {}) {
  const route = useRoute()
  const { t, locale } = useCopy()
  const metaKey = opts.metaKey ?? route.meta?.metaKey
  const title = computed(() => (metaKey ? t(`${metaKey}.title`) : siteConfig.siteName))
  const description = computed(() => (metaKey ? t(`${metaKey}.description`) : ''))
  const basePath = route.meta?.basePath || '/'
  const canonical = computed(() => absoluteUrl(localizePath(basePath, locale.value)))
  const image = absoluteUrl(OG_IMAGE)

  // noindex pages (the 404) get no canonical/alternates: /404 is not a real URL.
  const link = computed(() => (opts.noindex ? [] : alternateLinks(basePath, locale.value)))

  const meta = computed(() => {
    const list = [
      { name: 'description', content: description.value },
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: siteConfig.siteName },
      { property: 'og:title', content: title.value },
      { property: 'og:description', content: description.value },
      ...(opts.noindex ? [] : [{ property: 'og:url', content: canonical.value }]),
      { property: 'og:locale', content: OG_LOCALES[locale.value] || OG_LOCALES.en },
      { property: 'og:image', content: image },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:image:alt', content: siteConfig.siteName },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: title.value },
      { name: 'twitter:description', content: description.value },
      { name: 'twitter:image', content: image },
    ]
    if (opts.noindex) list.push({ name: 'robots', content: 'noindex' })
    return list
  })

  const script = computed(() => {
    const value = toValue(opts.jsonLd)
    const list = value ? (Array.isArray(value) ? value : [value]) : []
    return list.map((data) => ({ type: 'application/ld+json', innerHTML: JSON.stringify(data) }))
  })

  return useHead({ title, meta, link, script })
}

export default usePageHead
