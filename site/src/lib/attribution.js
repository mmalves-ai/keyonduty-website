// Ad attribution shared with the product pages (go., app.).
//
// - When the URL carries ad parameters (utm_*, fbclid, campaign/ad set/ad ids, placement),
//   they are saved in the first-party cookie "kod_attr" (90 days, .keyonduty.com). Nothing is
//   saved without them, with Global Privacy Control or after the visitor declined.
// - Cookie shape: the top level is the last click ({ ...keys, plan, aid, ft, lt }; plan and
//   aid are written by the product pages and preserved here). When a different click replaces
//   the first one, that one is kept once in `first` ({ ...keys, at }) and never changes again.
// - Links to the product pages carry the last click's parameters, in case cookies are blocked.
//   They are added after hydration, so the prerendered HTML stays clean.
import { computed, ref, watch } from 'vue'
import { siteConfig } from '../../site.config.js'
import { consentState, nonEssentialAllowed } from './consent.js'
import { readCookie, writeCookie } from './cookies.js'

export const ATTR_COOKIE = 'kod_attr'
export const ATTR_MAX_AGE_DAYS = 90
/** Longest serialized cookie we write (browsers drop cookies over about 4 KB). */
export const ATTR_MAX_LENGTH = 3800

/** Canonical key -> longest value the product accepts. */
const LIMITS = {
  utm_source: 191,
  utm_medium: 191,
  utm_campaign: 191,
  utm_content: 191,
  utm_term: 191,
  fbclid: 255,
  campaign_id: 64,
  adset_id: 64,
  ad_id: 64,
  placement: 64,
}
export const ATTRIBUTION_KEYS = Object.freeze(Object.keys(LIMITS))
/** Names used in the ad links, read from the URL and written in our outbound links. */
export const URL_NAMES = Object.freeze({
  campaign_id: 'mc_cid',
  adset_id: 'mc_asid',
  ad_id: 'mc_aid',
  placement: 'mc_pl',
})

const urlName = (key) => URL_NAMES[key] || key

/** Trimmed, capped value; "" when it is not text or is an unfilled "{{campaign.id}}" marker. */
function clean(key, value) {
  const text = typeof value === 'string' ? value.trim() : ''
  return text.includes('{{') ? '' : text.slice(0, LIMITS[key])
}

/** Known, non-empty attribution keys of an object. */
function pickKeys(source) {
  const out = {}
  for (const key of ATTRIBUTION_KEYS) {
    const value = clean(key, source?.[key])
    if (value) out[key] = value
  }
  return out
}

/** Attribution keys in a query string (the canonical name wins over its alias). */
export function parseQuery(search = '') {
  const params = new URLSearchParams(search)
  const out = {}
  for (const key of ATTRIBUTION_KEYS) {
    const value = clean(key, params.get(key)) || clean(key, params.get(urlName(key)))
    if (value) out[key] = value
  }
  return out
}

/** Parsed cookie value; {} when missing or corrupt, text values only, `first` preserved. */
export function parseState(raw) {
  try {
    const data = JSON.parse(decodeURIComponent(raw))
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {}
    const texts = (o) =>
      Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === 'string' && v))
    const { first, ...top } = data
    const out = texts(top)
    if (first && typeof first === 'object' && Object.keys(pickKeys(first)).length) {
      out.first = texts(first)
    }
    return out
  } catch {
    return {}
  }
}

/** Stored state plus a click. The same click again (a reload) keeps the time it happened. */
export function mergeClick(stored, click, now = new Date()) {
  const iso = now.toISOString()
  const before = pickKeys(stored)
  const different = ATTRIBUTION_KEYS.some((key) => before[key] !== click[key])
  if (!different && stored.lt) return stored
  const next = { ...stored }
  for (const key of ATTRIBUTION_KEYS) delete next[key]
  Object.assign(next, click, { ft: stored.ft || iso, lt: iso })
  if (!stored.first && Object.keys(before).length && different) {
    const at = stored.lt || stored.ft
    next.first = { ...before, ...(at ? { at } : {}) }
  }
  return next
}

/** Cookie-safe text of a state, within ATTR_MAX_LENGTH: `first` gives way before the last click. */
export function serializeState(state) {
  const encode = (value) => encodeURIComponent(JSON.stringify(value))
  let out = encode(state)
  if (out.length <= ATTR_MAX_LENGTH || !state.first) return out
  const first = { ...state.first }
  delete first.fbclid
  out = encode({ ...state, first })
  if (out.length <= ATTR_MAX_LENGTH) return out
  return encode({ ...state, first: undefined })
}

/** Add attribution parameters to a product page URL, keeping its own query and #anchor. */
export function decorateUrl(href, keys, config = siteConfig) {
  if (!ATTRIBUTION_KEYS.some((key) => keys?.[key])) return href
  if (![config.appUrl, config.landingUrl].some((b) => b && href.startsWith(`${b}/`))) return href
  const url = new URL(href)
  for (const key of ATTRIBUTION_KEYS) {
    if (keys[key]) url.searchParams.set(urlName(key), keys[key])
  }
  return url.href
}

/** Ad parameters of the URL this page load started with; null until startAttribution(). */
const landed = ref(null)
/** Last click kept in the cookie (as read or written by this page load). */
const saved = ref({})
let stopWatch = null

const refused = () => !nonEssentialAllowed(consentState)

function save() {
  if (refused()) return
  const stored = parseState(readCookie(ATTR_COOKIE))
  if (Object.keys(landed.value).length) {
    const next = mergeClick(stored, landed.value)
    writeCookie(ATTR_COOKIE, serializeState(next), { days: ATTR_MAX_AGE_DAYS, shared: true })
    saved.value = landed.value
  } else {
    saved.value = pickKeys(stored)
  }
}

/**
 * Parameters our outbound links carry. After a refusal (or with GPC) the cookie is not used
 * and Meta's click id stays out: only this visit's own campaign tags remain.
 */
const linkKeys = computed(() => {
  if (!landed.value) return null
  if (!refused()) return saved.value
  return { ...landed.value, fbclid: undefined }
})

/** Read the URL once, in the browser, after hydration and after initConsent(). */
export function startAttribution(search = window.location.search) {
  if (landed.value) return
  landed.value = parseQuery(search)
  save()
  // A visitor who changes a refusal into an acceptance: save this visit's click then.
  stopWatch = watch(refused, save, { flush: 'sync' })
}

/** Reactive: a product link with the current attribution (unchanged before hydration). */
export function withAttribution(href) {
  return decorateUrl(href, linkKeys.value)
}

/** Test helper: forget the module state. */
export function _resetAttributionForTests() {
  stopWatch?.()
  stopWatch = null
  landed.value = null
  saved.value = {}
}
