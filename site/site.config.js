// Site facts and build-time configuration.
//
// Domains, mailboxes, the support phone and the analytics and pixel ids are
// configuration, never code: they come from config/production.json, and the Vite
// env can override the site URL, the phone, the Google Analytics id, the Meta Pixel
// id, the product app and the product landing at build time (VITE_SITE_URL,
// VITE_SUPPORT_PHONE, VITE_GA_ID, VITE_META_PIXEL_ID, VITE_APP_URL, VITE_LANDING_URL).
//
// Loaded by the browser bundle (import.meta.env) and by the Node build scripts
// (process.env), so it must not import anything from Vue.
import production from './config/production.json' with { type: 'json' }

function clean(value) {
  const text = typeof value === 'string' ? value.trim() : ''
  return text.replace(/\/+$/, '')
}

function currentEnv() {
  if (typeof import.meta !== 'undefined' && import.meta.env) return import.meta.env
  return typeof process !== 'undefined' ? process.env : {}
}

/** Resolve the configurable facts for an env object (import.meta.env or process.env). */
export function resolveConfig(env = {}, prod = production) {
  const vinciUrl = clean(prod.vinciUrl)
  return {
    siteUrl: clean(env.VITE_SITE_URL) || clean(prod.siteUrl),
    supportEmail: prod.supportEmail,
    privacyEmail: prod.privacyEmail,
    supportPhone: clean(env.VITE_SUPPORT_PHONE) || clean(prod.supportPhone) || null,
    vinciUrl,
    // Google Analytics 4 measurement id (public "G-..." id); null = no analytics.
    gaMeasurementId: gaId(env.VITE_GA_ID) || gaId(prod.gaMeasurementId) || null,
    // Meta Pixel id (public number); null = no pixel. The dev server and the tests
    // have none unless VITE_META_PIXEL_ID is set.
    metaPixelId:
      metaId(env.VITE_META_PIXEL_ID) || (env.DEV ? '' : metaId(prod.metaPixelId)) || null,
    // The product app (Log in, Get started) and the product landing (live demo).
    appUrl: clean(env.VITE_APP_URL) || clean(prod.appUrl),
    landingUrl: clean(env.VITE_LANDING_URL) || clean(prod.landingUrl),
  }
}

/** A well-formed GA4 measurement id ("G-XXXXXXX"), else "". */
export function gaId(value) {
  const id = clean(value).toUpperCase()
  return /^G-[A-Z0-9]{4,20}$/.test(id) ? id : ''
}

/** A well-formed Meta Pixel id (digits only), else "". */
export function metaId(value) {
  const id = clean(value)
  return /^\d{10,20}$/.test(id) ? id : ''
}

// App plans the signup page accepts (?plan=standard|pro; anything else opens as standard).
export const APP_PLANS = Object.freeze(['standard', 'pro'])

// Page languages that open the app with ?lang=<code> and the landing under /<code>/
// (English is the default of both and adds nothing).
export const LINK_LOCALES = Object.freeze(['es', 'pt'])

/** The page language when the app and the landing have it, else null (English). */
function linkLocale(locale) {
  return LINK_LOCALES.includes(locale) ? locale : null
}

/**
 * Product app signup (the app's contract: ?plan=standard|pro, and ?lang=es / ?lang=pt from
 * Spanish and Portuguese pages; English is the app's default and adds nothing).
 *   signupUrl('https://app.example')                         -> https://app.example/signup
 *   signupUrl('https://app.example', { plan: 'standard', locale: 'es' })
 *                                     -> https://app.example/signup?plan=standard&lang=es
 */
export function signupUrl(appUrl, { plan, locale = 'en' } = {}) {
  const params = new URLSearchParams()
  if (APP_PLANS.includes(plan)) params.set('plan', plan)
  if (linkLocale(locale)) params.set('lang', linkLocale(locale))
  const query = params.toString()
  return `${clean(appUrl)}/signup${query ? `?${query}` : ''}`
}

/** Product app login: https://app.example/login (Spanish/Portuguese pages add ?lang=es|pt). */
export function loginUrl(appUrl, locale = 'en') {
  const lang = linkLocale(locale)
  return `${clean(appUrl)}/login${lang ? `?lang=${lang}` : ''}`
}

/** Landing path prefix for a page language: "/" or "/es/" or "/pt/". */
function landingPrefix(locale) {
  const lang = linkLocale(locale)
  return lang ? `/${lang}/` : '/'
}

/** Live demo on the product landing: https://go.example/#demo (Spanish: /es/#demo, Portuguese: /pt/#demo). */
export function demoUrl(landingUrl, locale = 'en') {
  return `${clean(landingUrl)}${landingPrefix(locale)}#demo`
}

/** Tenants' SMS page on the product landing (KeyOnDuty Alerts for tenants): /tenants/, /es/tenants/ or /pt/tenants/. */
export function tenantTextsUrl(landingUrl, locale = 'en') {
  return `${clean(landingUrl)}${landingPrefix(locale)}tenants/`
}

/** All the outbound product links for a page language. */
export function appLinks(locale = 'en', config = siteConfig) {
  return {
    signupUrl: signupUrl(config.appUrl, { locale }),
    loginUrl: loginUrl(config.appUrl, locale),
    demoUrl: demoUrl(config.landingUrl, locale),
    tenantTextsUrl: tenantTextsUrl(config.landingUrl, locale),
  }
}

export const siteConfig = {
  ...resolveConfig(currentEnv()),
  siteName: 'KeyOnDuty',
  shortName: 'KeyOnDuty',
  legalName: 'Vinci Intelligence LLC',
  parentBrand: 'Vinci Intelligence',
  address: {
    street: '8 The Green, Suite A',
    city: 'Dover',
    region: 'DE',
    postalCode: '19901',
    country: 'US',
    countryName: 'United States',
  },
  smsProgram: 'KeyOnDuty Alerts',
  // Same-origin API (Apache proxies /api/ to 127.0.0.1:3032; the dev server proxies too).
  apiBase: '/api',
  // "Last updated" date of the legal pages.
  legalUpdated: '2026-12-31',
}

/** One-line postal address. */
export function formatAddress(address = siteConfig.address) {
  return `${address.street}, ${address.city}, ${address.region} ${address.postalCode}, ${address.countryName}`
}

/** "+15551234567" -> "(555) 123-4567"; other values are returned unchanged. */
export function formatUsPhone(e164) {
  const digits = String(e164 || '').replace(/\D/g, '')
  const local = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits
  if (local.length !== 10) return String(e164 || '')
  return `(${local.slice(0, 3)}) ${local.slice(3, 6)}-${local.slice(6)}`
}

export default siteConfig
