// Site facts and build-time configuration.
//
// Domains, mailboxes and the support phone are configuration, never code: they
// come from config/production.json, and the Vite env can override the site URL
// and the phone at build time (VITE_SITE_URL, VITE_SUPPORT_PHONE).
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
    // The parent site's launch-alert form, with KeyOnDuty preselected (Coming soon CTA).
    launchAlertsUrl: launchAlertsUrl(vinciUrl),
  }
}

/** "https://vinci.example" -> "https://vinci.example/notify?product=keyonduty". */
export function launchAlertsUrl(vinciUrl) {
  return `${clean(vinciUrl)}/notify?product=keyonduty`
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
  legalUpdated: '2026-12-11',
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
