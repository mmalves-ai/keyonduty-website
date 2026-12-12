// Google Analytics 4 through gtag.js (ARCHITECTURE section 3), opt-out model.
//
// - Browser only, started after hydration (App.vue, at idle): nothing runs
//   during prerender, and nothing loads before initConsent() has read the
//   stored choice and the Global Privacy Control signal.
// - gtag.js loads only while nonEssentialAllowed() (no opt-out, no GPC) and a
//   measurement id is configured. No inline script: dataLayer/gtag live here.
// - Consent Mode v2: ad_storage, ad_user_data and ad_personalization are always
//   "denied"; analytics_storage is "granted" only while allowed. Google signals
//   and ad personalization are off; page_view is sent by hand on the first page
//   and on every route change.
// - Opting out later: consent updated to "denied", GA disabled, no more hits,
//   _ga cookies deleted (best effort).
import { watch } from 'vue'
import { siteConfig } from '../../site.config.js'
import { consentState, initConsent, nonEssentialAllowed } from './consent.js'

export const GTAG_SRC = 'https://www.googletagmanager.com/gtag/js'
/** Lets the new page's <title> render (unhead updates the DOM on a timer). */
export const PAGE_VIEW_DELAY_MS = 100

let measurementId = ''
let loaded = false
let started = false
let stopWatch = null

function gtag() {
  // gtag.js expects the Arguments object, not an array.
  window.dataLayer.push(arguments)
}

const allowed = () => nonEssentialAllowed(consentState)

function sendPageView() {
  if (!loaded || !allowed()) return
  gtag('event', 'page_view', {
    page_location: window.location.href,
    page_title: document.title,
  })
}

/** Delete _ga and _ga_<container> on this host and its parent domains. */
export function deleteGaCookies() {
  const names = document.cookie
    .split('; ')
    .map((c) => c.split('=')[0])
    .filter((n) => n === '_ga' || n.startsWith('_ga_'))
  const parts = window.location.hostname.split('.')
  const domains = ['']
  for (let i = 0; i < parts.length - 1; i++) domains.push(`; Domain=.${parts.slice(i).join('.')}`)
  for (const name of names) {
    for (const domain of domains) document.cookie = `${name}=; Path=/; Max-Age=0${domain}`
  }
}

function load() {
  window.dataLayer = window.dataLayer || []
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'granted',
  })
  gtag('js', new Date())
  gtag('config', measurementId, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    send_page_view: false,
  })
  const script = document.createElement('script')
  script.async = true
  script.src = `${GTAG_SRC}?id=${encodeURIComponent(measurementId)}`
  document.head.appendChild(script)
  loaded = true
}

/** Apply the current consent state: load, re-enable or switch GA off. */
export function applyConsent() {
  if (!measurementId) return
  const ok = allowed()
  if (loaded) {
    window[`ga-disable-${measurementId}`] = !ok
    gtag('consent', 'update', { analytics_storage: ok ? 'granted' : 'denied' })
  } else if (ok) {
    load()
    sendPageView()
  }
  if (!ok) deleteGaCookies()
}

/**
 * Start analytics in the browser (call once, after hydration). `id` defaults
 * to the configured measurement id; without one nothing happens.
 */
export function startAnalytics(router, id = siteConfig.gaMeasurementId) {
  if (started || typeof window === 'undefined' || !id) return
  started = true
  measurementId = id
  initConsent()
  applyConsent()
  stopWatch = watch(allowed, applyConsent, { flush: 'sync' })
  router?.afterEach((to, from, failure) => {
    if (failure || to.path === from.path) return
    window.setTimeout(sendPageView, PAGE_VIEW_DELAY_MS)
  })
}

/** Test helper: forget the module state. */
export function _resetAnalyticsForTests() {
  stopWatch?.()
  stopWatch = null
  measurementId = ''
  loaded = false
  started = false
}
