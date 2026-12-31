import { afterEach, describe, expect, it } from 'vitest'
import FaqList from '../src/components/FaqList.vue'
import { consentState, initConsent, openPrivacyChoices } from '../src/lib/consent.js'
import { routes } from '../src/router/routes.js'
import { routeLocale } from '../src/i18n/index.js'
import { alternateLinks } from '../src/composables/usePageHead.js'
import { mountAt } from './helpers.js'

const items = [
  { id: 'what-is-it', q: 'What is it?', a: 'A service.' },
  { id: 'disclosure', q: 'Does the AI say it is an AI?', a: 'Yes.' },
]

afterEach(() => {
  document.body.innerHTML = ''
  for (const c of ['kod_cookie_choice', 'kod_consent']) document.cookie = `${c}=; Path=/; Max-Age=0`
  Object.assign(consentState, { choice: null, marketing: null, gpc: false, bannerOpen: false })
})

describe('FAQ deep links', () => {
  it('opens the <details> named by the URL hash', async () => {
    const wrapper = await mountAt(FaqList, '/faq#disclosure', { props: { items } })
    expect(wrapper.get('#disclosure').element.open).toBe(true)
    expect(wrapper.get('#what-is-it').element.open).toBe(false)
  })

  it('leaves every item closed without a hash', async () => {
    const wrapper = await mountAt(FaqList, '/faq', { props: { items } })
    expect(wrapper.findAll('details').every((d) => !d.element.open)).toBe(true)
  })
})

describe('privacy choices before the banner mounts', () => {
  it('keeps the banner open for a returning visitor who clicked the footer button', () => {
    document.cookie = 'kod_cookie_choice=ok; Path=/'
    openPrivacyChoices()
    initConsent()
    expect(consentState.choice).toBe('ok')
    expect(consentState.bannerOpen).toBe(true)
  })

  it('stays closed for a returning visitor who did not ask', () => {
    document.cookie = 'kod_cookie_choice=ok; Path=/'
    document.cookie = 'kod_consent=granted; Path=/'
    initConsent()
    expect(consentState.bannerOpen).toBe(false)
  })
})

describe('404 catch-all', () => {
  it('is always English, matching the single English 404.html', () => {
    const catchAll = routes.find((r) => r.name === 'catch-all')
    expect(routeLocale({ path: '/es/no-such-page', meta: catchAll.meta })).toBe('en')
  })

  it('canonical/alternates are still produced for indexable pages', () => {
    expect(alternateLinks('/faq', 'en')[0]).toMatchObject({ rel: 'canonical' })
  })
})
