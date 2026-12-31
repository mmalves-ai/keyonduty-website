// Cookie choices (ARCHITECTURE section 3). Two cookies, one notice:
//
// - "kod_consent" ("granted" | "denied", 180 days, shared by keyonduty.com and the
//   product pages): the answer about advertising cookies. The Meta Pixel (lib/pixel.js)
//   runs only with "granted" (opt-in). While there is no answer the notice opens, also for
//   visitors who accepted the earlier notice, which said there were no advertising cookies.
// - "kod_cookie_choice" ("ok" | "optout", 12 months, this host): the choice about Google
//   Analytics (lib/analytics.js), which runs until declined (opt-out). "denied" in
//   kod_consent counts as declining it too.
// - A Global Privacy Control signal (navigator.globalPrivacyControl) declines everything,
//   whatever is stored, and the visitor is not asked.
import { reactive } from 'vue'
import { deleteCookies, readCookie, writeCookie } from './cookies.js'

export const CHOICE_COOKIE = 'kod_cookie_choice'
export const CHOICE_MAX_AGE_DAYS = 365
export const CHOICES = ['ok', 'optout']
export const CONSENT_COOKIE = 'kod_consent'
export const CONSENT_MAX_AGE_DAYS = 180

export const consentState = reactive({
  /** Google Analytics: "ok" | "optout" | null (no choice yet) */
  choice: null,
  /** Advertising cookies: "granted" | "denied" | null (not asked yet) */
  marketing: null,
  /** Global Privacy Control signal present */
  gpc: false,
  /** Banner visible */
  bannerOpen: false,
})

function hasBrowser() {
  return typeof window !== 'undefined' && typeof document !== 'undefined'
}

/** True when the browser sends Global Privacy Control. */
export function detectGpc(nav = typeof navigator !== 'undefined' ? navigator : undefined) {
  return Boolean(nav && nav.globalPrivacyControl === true)
}

/** Pure rule: may Google Analytics run (opt-out model)? False = the visitor refused. */
export function nonEssentialAllowed({ choice, marketing, gpc } = consentState) {
  return !gpc && choice !== 'optout' && marketing !== 'denied'
}

/** Pure rule: may the Meta Pixel run (opt-in model)? */
export function marketingAllowed({ choice, marketing, gpc } = consentState) {
  return marketing === 'granted' && nonEssentialAllowed({ choice, marketing, gpc })
}

/**
 * Pure rule: does the notice open by itself? Without an answer about advertising cookies, or
 * when an analytics opt-out kept here contradicts an acceptance given on a product page.
 */
export function needsAnswer({ choice, marketing, gpc } = consentState) {
  return !gpc && (marketing === null || (marketing === 'granted' && choice === 'optout'))
}

export function readChoice() {
  const value = hasBrowser() ? readCookie(CHOICE_COOKIE) : null
  return CHOICES.includes(value) ? value : null
}

export function readMarketing() {
  const value = hasBrowser() ? readCookie(CONSENT_COOKIE) : null
  return value === 'granted' || value === 'denied' ? value : null
}

/**
 * Read the stored choices and GPC; show the banner when an answer is missing.
 * A banner already opened ("Your privacy choices" clicked before the banner
 * mounted) stays open.
 */
export function initConsent() {
  if (!hasBrowser()) return consentState
  consentState.choice = readChoice()
  consentState.marketing = readMarketing()
  consentState.gpc = detectGpc()
  consentState.bannerOpen = consentState.bannerOpen || needsAnswer()
  forgetMetaCookies()
  return consentState
}

/** The Meta cookies go with the consent, also those set on a product page. */
function forgetMetaCookies() {
  if (consentState.marketing === 'denied') deleteCookies((n) => n === '_fbp' || n === '_fbc')
}

/**
 * Pick up an answer given meanwhile in another tab (this site or a product page). Without a
 * stored answer nothing changes: with cookies blocked, the choice of this page view stands.
 */
export function syncConsent() {
  const marketing = readMarketing()
  if (!marketing || marketing === consentState.marketing) return
  consentState.choice = readChoice()
  consentState.marketing = marketing
  consentState.bannerOpen = needsAnswer()
  forgetMetaCookies()
}

/** Store the visitor's answer: "ok" accepts, "optout" declines analytics and advertising. */
export function setChoice(choice) {
  if (!CHOICES.includes(choice)) return
  consentState.choice = choice
  consentState.marketing = choice === 'ok' ? 'granted' : 'denied'
  consentState.bannerOpen = false
  if (!hasBrowser()) return
  writeCookie(CHOICE_COOKIE, choice, { days: CHOICE_MAX_AGE_DAYS })
  writeCookie(CONSENT_COOKIE, consentState.marketing, { days: CONSENT_MAX_AGE_DAYS, shared: true })
  forgetMetaCookies()
}

/** Reopen the notice ("Your privacy choices" in the footer and in the Privacy Policy). */
export function openPrivacyChoices() {
  consentState.bannerOpen = true
}
