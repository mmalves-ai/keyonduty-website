// Copy plumbing. All visible text comes from src/content/<locale>.json.
//
// - English is bundled eagerly and is the fallback for every key.
// - Spanish and Portuguese are loaded lazily by the router guard (src/main.js) and cached.
// - The legal pages' copy (legal.terms, legal.privacy, ...) lives in
//   src/content/legal/<locale>.json and is loaded only for legal routes, so
//   the long legal text stays out of the main bundle.
// - The active locale is derived from the current route, never from module
//   state, so parallel prerendering stays correct.
// - "{name}" placeholders are filled from the params passed to t() plus the
//   global facts below (mailboxes, product name, the starting price from shared/plans.js).
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { PLAN, REFUND_WINDOW_DAYS } from '@shared/plans.js'
import en from '../content/en.json'
import { appLinks, formatUsPhone, siteConfig } from '../../site.config.js'
import {
  DEFAULT_LOCALE,
  LOCALES,
  LOCALE_TAGS,
  localizePath,
  splitLocalePath,
} from '../router/paths.js'

const messages = { en }
const loaders = {
  es: () => import('../content/es.json'),
  pt: () => import('../content/pt.json'),
}
const legalLoaders = {
  en: () => import('../content/legal/en.json'),
  es: () => import('../content/legal/es.json'),
  pt: () => import('../content/legal/pt.json'),
}
const legalLoaded = new Set()

/** Facts available to every string as {placeholder}. */
export const GLOBAL_PARAMS = Object.freeze({
  product: siteConfig.siteName,
  company: siteConfig.legalName,
  smsProgram: siteConfig.smsProgram,
  supportEmail: siteConfig.supportEmail,
  privacyEmail: siteConfig.privacyEmail,
  // Hosts of the product pages, as named in the Privacy Policy (go.…, app.…).
  siteHost: new URL(siteConfig.siteUrl).host,
  landingHost: new URL(siteConfig.landingUrl).host,
  appHost: new URL(siteConfig.appUrl).host,
  supportPhone: siteConfig.supportPhone ? formatUsPhone(siteConfig.supportPhone) : null,
  // tel: link target for {supportPhone}, e.g. "[{supportPhone}]({supportPhoneTel})".
  supportPhoneTel: siteConfig.supportPhone ? `tel:${siteConfig.supportPhone}` : null,
  price: PLAN.priceUsd,
  doors: PLAN.maxDoors,
  ...appLinks('en'),
  refundDays: REFUND_WINDOW_DAYS,
})

export function isLocale(value) {
  return LOCALES.includes(value)
}

/** Load (once) the copy for a locale. */
export async function loadLocale(locale) {
  if (!isLocale(locale) || messages[locale]) return
  const mod = await loaders[locale]()
  messages[locale] = mod.default || mod
}

/** Load (once) the legal pages' copy for a locale, plus the English fallback. */
export async function loadLegal(locale) {
  for (const l of new Set([DEFAULT_LOCALE, locale])) {
    if (legalLoaded.has(l) || !legalLoaders[l]) continue
    await loadLocale(l)
    const mod = await legalLoaders[l]()
    const pages = mod.default || mod
    messages[l] = { ...messages[l], legal: { ...messages[l].legal, ...pages } }
    legalLoaded.add(l)
  }
}

/** Everything a route needs before rendering (router guard, SSR and client). */
export async function loadRouteCopy(route) {
  const locale = routeLocale(route)
  await loadLocale(locale)
  if (route?.meta?.legal) await loadLegal(locale)
}

/** Test hook: inject messages without the lazy loader. */
export function setMessages(locale, data) {
  messages[locale] = data
}

function lookup(source, key) {
  if (!source || !key) return undefined
  let node = source
  for (const part of key.split('.')) {
    if (node == null || typeof node !== 'object') return undefined
    node = node[part]
  }
  return node
}

/** Facts that depend on the locale (app signup/login and the live demo in the page's language). */
function localeParams(locale) {
  return appLinks(locale)
}

export function interpolate(text, params) {
  if (typeof text !== 'string') return text
  const all = { ...GLOBAL_PARAMS, ...params }
  return text.replace(/\{(\w+)\}/g, (match, name) =>
    all[name] === undefined || all[name] === null ? match : String(all[name]),
  )
}

function deepInterpolate(value, params) {
  if (typeof value === 'string') return interpolate(value, params)
  if (Array.isArray(value)) return value.map((v) => deepInterpolate(v, params))
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, deepInterpolate(v, params)]),
    )
  }
  return value
}

function rawValue(locale, key) {
  const value = lookup(messages[locale], key)
  if (value !== undefined && value !== null && value !== '') return value
  return lookup(messages[DEFAULT_LOCALE], key)
}

/** Raw value (string, array or object) for a key, English fallback, placeholders filled. */
export function translateRaw(locale, key) {
  return deepInterpolate(rawValue(locale, key), localeParams(locale))
}

/** String for a key. Missing keys return the key itself (and warn in dev). */
export function translate(locale, key, params) {
  const value = rawValue(locale, key)
  if (typeof value === 'string') return interpolate(value, { ...localeParams(locale), ...params })
  if (value === undefined && import.meta.env?.DEV) {
    console.warn(`[i18n] missing copy key "${key}" (${locale})`)
  }
  return value === undefined ? key : String(value)
}

export function hasKey(locale, key) {
  const value = rawValue(locale, key)
  return value !== undefined && value !== null && value !== ''
}

/** Locale of a route: route.meta.locale, else from the path (catch-all route). */
export function routeLocale(route) {
  const value = route?.meta?.locale
  if (isLocale(value)) return value
  return splitLocalePath(route?.path || '/').locale
}

/**
 * Composable used by every page and component.
 *   const { t, tm, has, locale, lp } = useCopy()
 */
export function useCopy() {
  const route = useRoute()
  const locale = computed(() => routeLocale(route))
  return {
    locale,
    langTag: computed(() => LOCALE_TAGS[locale.value]),
    t: (key, params) => translate(locale.value, key, params),
    tm: (key) => translateRaw(locale.value, key),
    has: (key) => hasKey(locale.value, key),
    lp: (path) => localizePath(path, locale.value),
  }
}
