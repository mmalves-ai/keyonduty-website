// Cookie choices: advertising cookies are opt-in (kod_consent, shared with the product
// pages), Google Analytics stays opt-out (kod_cookie_choice), GPC declines everything.
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import CookieBanner from '../src/components/CookieBanner.vue'
import RichText from '../src/components/RichText.js'
import {
  consentState,
  initConsent,
  marketingAllowed,
  nonEssentialAllowed,
  setChoice,
  syncConsent,
} from '../src/lib/consent.js'
import { cookieString, sharedDomain } from '../src/lib/cookies.js'
import { mountAt } from './helpers.js'

const setGpc = (value) =>
  Object.defineProperty(navigator, 'globalPrivacyControl', { value, configurable: true })
const setCookie = (text) => (document.cookie = `${text}; Path=/`)

function reset() {
  for (const c of ['kod_cookie_choice', 'kod_consent', '_fbp', '_fbc']) {
    document.cookie = `${c}=; Path=/; Max-Age=0`
  }
  Object.assign(consentState, { choice: null, marketing: null, gpc: false, bannerOpen: false })
  setGpc(undefined)
  document.body.innerHTML = ''
}
beforeEach(reset)
afterEach(reset)

describe('stored answers', () => {
  it.each([
    // choice, kod_consent, gpc -> banner, analytics, pixel
    [null, null, false, true, true, false],
    ['ok', null, false, true, true, false], // accepted the earlier notice: asked again
    ['optout', null, false, true, false, false],
    ['ok', 'granted', false, false, true, true],
    [null, 'granted', false, false, true, true], // accepted on a product page
    [null, 'denied', false, false, false, false],
    ['ok', 'denied', false, false, false, false],
    ['optout', 'granted', false, true, false, false], // contradictory: ask, run nothing
    [null, null, true, false, false, false],
    ['ok', 'granted', true, false, false, false],
  ])('choice %s, consent %s, GPC %s', (choice, consent, gpc, banner, analytics, pixel) => {
    if (choice) setCookie(`kod_cookie_choice=${choice}`)
    if (consent) setCookie(`kod_consent=${consent}`)
    setGpc(gpc)
    initConsent()
    expect(consentState.bannerOpen).toBe(banner)
    expect(nonEssentialAllowed()).toBe(analytics)
    expect(marketingAllowed()).toBe(pixel)
  })

  it('ignores unknown values', () => {
    setCookie('kod_consent=yes')
    initConsent()
    expect(consentState.marketing).toBeNull()
  })
})

describe('answering', () => {
  it('Accept writes both cookies', () => {
    setChoice('ok')
    expect(document.cookie).toContain('kod_consent=granted')
    expect(document.cookie).toContain('kod_cookie_choice=ok')
  })

  it('Decline writes both cookies and deletes the Meta cookies', () => {
    setCookie('_fbp=fb.1.1.1')
    setCookie('_fbc=fb.1.1.x')
    setChoice('optout')
    expect(document.cookie).toContain('kod_consent=denied')
    expect(document.cookie).toContain('kod_cookie_choice=optout')
    expect(document.cookie).not.toMatch(/_fb[pc]=/)
  })

  it('shares kod_consent for 180 days on .keyonduty.com only; elsewhere it is host-only', () => {
    expect(sharedDomain('keyonduty.com')).toBe('.keyonduty.com')
    expect(sharedDomain('go.keyonduty.com')).toBe('.keyonduty.com')
    expect(sharedDomain('localhost')).toBeNull()
    expect(sharedDomain('notkeyonduty.com')).toBeNull()
    expect(
      cookieString('kod_consent', 'granted', { days: 180, domain: '.keyonduty.com', secure: true }),
    ).toBe(
      'kod_consent=granted; Path=/; Max-Age=15552000; SameSite=Lax; Domain=.keyonduty.com; Secure',
    )
  })

  it('picks up a refusal made in another tab, and keeps the choice when cookies are blocked', () => {
    setChoice('ok')
    setCookie('kod_consent=denied')
    syncConsent()
    expect(marketingAllowed()).toBe(false)
    setCookie('kod_consent=; Max-Age=0')
    syncConsent()
    expect(consentState.marketing).toBe('denied')
  })
})

describe('notice', () => {
  it.each(['/', '/es', '/pt'])('%s: Accept and Decline have the same weight', async (path) => {
    const wrapper = await mountAt(CookieBanner, path)
    const [accept, decline] = wrapper.findAll('button')
    expect(accept.classes()).toEqual(decline.classes())
    expect(wrapper.text()).toMatch(/Meta/)
    await decline.trigger('click')
    expect(consentState.marketing).toBe('denied')
    expect(wrapper.find('section').exists()).toBe(false)
  })

  it('opens from the "Your privacy choices" link of the policy', async () => {
    setCookie('kod_consent=granted')
    initConsent()
    const wrapper = await mountAt(RichText, '/privacy', {
      props: { text: 'Use [Your privacy choices](#privacy-choices).' },
    })
    await wrapper.get('a').trigger('click')
    expect(consentState.bannerOpen).toBe(true)
  })
})
