// Meta Pixel (ARCHITECTURE section 3), opt-in model. App.vue imports this file only after the
// visitor accepted cookies.
//
// - fbevents.js loads only while marketingAllowed() (accepted, no Global Privacy Control) and
//   a pixel id is configured. No inline script: the fbq queue lives here.
// - Consent is revoked before init and granted by the visitor's choice, once the library has
//   loaded: fbevents.js stops reading its queue at the first revoke, so a grant queued behind
//   it would never be read and nothing would be sent. Declining later
//   revokes it at once and drops anything still queued (lib/consent.js deletes its cookies).
// - Automatic events are off (autoConfig, disablePushState): only the calls below are sent.
//   PageView once per route, ViewContent once per page load for each view (lib/views.js), Lead
//   for an accepted contact form. Never a name, email, phone or message, and nothing at all
//   from a page whose address could carry personal data.
import { watch } from 'vue'
import { siteConfig } from '../../site.config.js'
import { ATTRIBUTION_KEYS, URL_NAMES } from './attribution.js'
import { consentState, marketingAllowed } from './consent.js'
import { activeViews } from './views.js'

export const PIXEL_SRC = 'https://connect.facebook.net/en_US/fbevents.js'

/** Query parameters known to be harmless; any other one silences the pixel on that page. */
const SAFE_PARAMS = new Set([
  ...ATTRIBUTION_KEYS,
  ...Object.values(URL_NAMES),
  'utm_id',
  'gclid',
  'gbraid',
  'wbraid',
  'gad_source',
  'gad_campaignid',
  'msclkid',
  'ttclid',
  'srsltid',
  '_gl',
  'lang',
  'plan',
  'ref',
])

let pixelId = ''
let scriptAdded = false
let ready = false
let lastPath = null
let sentViews = new Set()
let stops = []

/** False when an address could carry personal data (the pixel reports the full address). */
export function isSafeUrl(href) {
  if (/@|%40/i.test(href)) return false
  return [...new URL(href).searchParams.keys()].every((key) => SAFE_PARAMS.has(key))
}

/** The page address and, when it is one of our own pages, the referrer. */
function pageIsSafe() {
  const from = document.referrer
  const own = from.startsWith(`${window.location.origin}/`)
  return isSafeUrl(window.location.href) && (!own || isSafeUrl(from))
}

function installQueue() {
  if (window.fbq) return
  const fbq = function (...args) {
    if (fbq.callMethod) fbq.callMethod(...args)
    else fbq.queue.push(args)
  }
  fbq.push = fbq
  fbq.loaded = true
  fbq.version = '2.0'
  fbq.queue = []
  window.fbq = fbq
  window._fbq = fbq
}

function grant() {
  if (!ready) {
    ready = true
    installQueue()
    window.fbq.disablePushState = true
    window.fbq('set', 'autoConfig', false, pixelId)
    window.fbq('consent', 'revoke')
    window.fbq('init', pixelId)
  }
  if (window.fbq.callMethod) window.fbq('consent', 'grant')
  if (scriptAdded) return
  scriptAdded = true
  const script = document.createElement('script')
  script.async = true
  script.src = PIXEL_SRC
  script.onload = () => {
    if (ready && allowed()) window.fbq('consent', 'grant')
  }
  document.head.appendChild(script)
}

function revoke() {
  if (!ready) return
  // Library still loading: what waits in the queue must never go out.
  if (!window.fbq.callMethod) {
    window.fbq.queue.length = 0
    ready = false
    lastPath = null
    sentViews.clear()
  }
  window.fbq('consent', 'revoke')
}

const allowed = () => Boolean(pixelId) && marketingAllowed(consentState)

/** Send one event; false when consent or the page address forbids it. */
function track(name, params, options) {
  if (!allowed() || !ready || !pageIsSafe()) return false
  window.fbq('track', name, params, ...(options ? [options] : []))
  return true
}

function pageView() {
  const { pathname } = window.location
  if (pathname !== lastPath && track('PageView', {})) lastPath = pathname
}

function viewContent() {
  for (const name of activeViews) {
    if (!sentViews.has(name) && track('ViewContent', { content_name: name })) sentViews.add(name)
  }
}

function applyConsent() {
  if (!allowed()) return revoke()
  grant()
  pageView()
  viewContent()
}

/** Contact form accepted by the API: only its name and the event id the API returned. */
export function trackLead(eventId, formName) {
  if (!/^lead_[\w-]{8,64}$/.test(eventId)) return false
  return track('Lead', { content_name: formName }, { eventID: eventId })
}

/** Start the pixel in the browser (call once consent was given; later calls do nothing). */
export function startPixel(router, id = siteConfig.metaPixelId) {
  if (pixelId || typeof window === 'undefined' || !id) return
  pixelId = id
  applyConsent()
  stops = [
    watch(allowed, applyConsent, { flush: 'sync' }),
    watch(activeViews, viewContent, { flush: 'sync' }),
  ]
  const off = router?.afterEach((to, from, failure) => {
    if (!failure) pageView()
  })
  if (off) stops.push(off)
}

/** Test helper: forget the module state. */
export function _resetPixelForTests() {
  stops.forEach((stop) => stop())
  stops = []
  pixelId = ''
  scriptAdded = false
  ready = false
  lastPath = null
  sentViews = new Set()
}
