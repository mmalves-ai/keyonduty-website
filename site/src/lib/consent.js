// Cookie notice (ARCHITECTURE section 3: opt-out model, Global Privacy Control
// respected). This site loads no analytics or advertising tags, so the notice
// only informs and records the visitor's choice; the choice would gate any
// future non-essential tag (none is configured).
//
// - Choice stored in the first-party cookie "kod_cookie_choice" ("ok" | "optout"),
//   12 months.
// - A Global Privacy Control signal (navigator.globalPrivacyControl) counts as
//   an opt-out, whatever the stored choice.
import { reactive } from 'vue'

export const CHOICE_COOKIE = 'kod_cookie_choice'
export const CHOICE_MAX_AGE_DAYS = 365
export const CHOICES = ['ok', 'optout']

export const consentState = reactive({
  /** "ok" | "optout" | null (no choice yet) */
  choice: null,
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

/** Pure rule: may non-essential cookies run (opt-out model)? */
export function nonEssentialAllowed({ choice, gpc } = consentState) {
  return !gpc && choice !== 'optout'
}

export function readChoice() {
  if (!hasBrowser()) return null
  const prefix = `${CHOICE_COOKIE}=`
  const match = document.cookie.split('; ').find((c) => c.startsWith(prefix))
  const value = match ? match.slice(prefix.length) : null
  return CHOICES.includes(value) ? value : null
}

function writeChoice(choice) {
  if (!hasBrowser()) return
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${CHOICE_COOKIE}=${choice}; Path=/; Max-Age=${CHOICE_MAX_AGE_DAYS * 86400}; SameSite=Lax${secure}`
}

/**
 * Read the stored choice and GPC; show the banner when no choice exists yet.
 * A banner already opened ("Your privacy choices" clicked before the banner
 * mounted) stays open.
 */
export function initConsent() {
  if (!hasBrowser()) return consentState
  consentState.choice = readChoice()
  consentState.gpc = detectGpc()
  consentState.bannerOpen = consentState.bannerOpen || consentState.choice === null
  return consentState
}

/** Store the visitor's choice ("ok" | "optout"). */
export function setChoice(choice) {
  if (!CHOICES.includes(choice)) return
  consentState.choice = choice
  consentState.bannerOpen = false
  writeChoice(choice)
}

/** Reopen the notice ("Your privacy choices" in the footer). */
export function openPrivacyChoices() {
  consentState.bannerOpen = true
}
