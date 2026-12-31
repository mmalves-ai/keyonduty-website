// Google Analytics 4 (lib/analytics.js): opt-out model, GPC honored, Consent
// Mode v2, manual page_view, nothing at all without a measurement id.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import {
  PAGE_VIEW_DELAY_MS,
  _resetAnalyticsForTests,
  startAnalytics,
} from '../src/lib/analytics.js'
import { consentState, setChoice } from '../src/lib/consent.js'
import { gaId, resolveConfig } from '../site.config.js'

const ID = 'G-TEST1234'
const gtagScripts = () =>
  [...document.querySelectorAll('script')].filter((s) => s.src.includes('googletagmanager.com'))
const calls = (kind) => (window.dataLayer || []).map((e) => [...e]).filter((e) => e[0] === kind)
const pageViews = () =>
  calls('event')
    .filter((e) => e[1] === 'page_view')
    .map((e) => e[2])

function setGpc(value) {
  Object.defineProperty(navigator, 'globalPrivacyControl', { value, configurable: true })
}

function makeRouter() {
  const page = { template: '<div />' }
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: page },
      { path: '/faq', component: page },
    ],
  })
}

beforeEach(() => {
  _resetAnalyticsForTests()
  document.head.innerHTML = ''
  document.title = 'Home'
  delete window.dataLayer
  delete window[`ga-disable-${ID}`]
  setGpc(undefined)
})

afterEach(() => {
  vi.useRealTimers()
  for (const c of ['kod_cookie_choice', 'kod_consent', '_ga', '_ga_TEST1234']) {
    document.cookie = `${c}=; Path=/; Max-Age=0`
  }
  Object.assign(consentState, { choice: null, marketing: null, gpc: false, bannerOpen: false })
})

describe('measurement id configuration', () => {
  it('reads production.json, VITE_GA_ID overrides, malformed ids are ignored', () => {
    expect(resolveConfig({}, { gaMeasurementId: 'G-ABCD1234' }).gaMeasurementId).toBe('G-ABCD1234')
    expect(
      resolveConfig({ VITE_GA_ID: 'G-ENV12345' }, { gaMeasurementId: 'G-ABCD1234' })
        .gaMeasurementId,
    ).toBe('G-ENV12345')
    expect(resolveConfig({}, {}).gaMeasurementId).toBeNull()
    expect(gaId('G-1"><script>')).toBe('')
    expect(gaId('UA-1234-1')).toBe('')
  })
})

describe('Google Analytics loading rules', () => {
  it('loads nothing without a measurement id', () => {
    startAnalytics(makeRouter(), '')
    startAnalytics(makeRouter(), null)
    expect(gtagScripts()).toHaveLength(0)
    expect(window.dataLayer).toBeUndefined()
  })

  it('loads gtag.js once for a visitor who did not opt out, with Consent Mode v2 defaults', () => {
    startAnalytics(makeRouter(), ID)
    startAnalytics(makeRouter(), ID)
    const scripts = gtagScripts()
    expect(scripts).toHaveLength(1)
    expect(scripts[0].src).toBe(`https://www.googletagmanager.com/gtag/js?id=${ID}`)
    expect(scripts[0].async).toBe(true)
    expect(calls('consent')[0]).toEqual([
      'consent',
      'default',
      {
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        analytics_storage: 'granted',
      },
    ])
    expect(calls('config')[0]).toEqual([
      'config',
      ID,
      {
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        send_page_view: false,
      },
    ])
    expect(pageViews()).toEqual([{ page_location: window.location.href, page_title: 'Home' }])
  })

  it('reads the stored choice and GPC before any script (stale state is not trusted)', () => {
    document.cookie = 'kod_cookie_choice=optout; Path=/'
    Object.assign(consentState, { choice: 'ok', gpc: false })
    expect(gtagScripts()).toHaveLength(0)
    startAnalytics(makeRouter(), ID)
    expect(consentState.choice).toBe('optout')
    expect(gtagScripts()).toHaveLength(0)
  })

  it('does not load when the stored choice is an opt-out', () => {
    document.cookie = 'kod_cookie_choice=optout; Path=/'
    document.cookie = '_ga=GA1.1.1.1; Path=/'
    startAnalytics(makeRouter(), ID)
    expect(gtagScripts()).toHaveLength(0)
    expect(window.dataLayer).toBeUndefined()
    expect(document.cookie).not.toMatch(/_ga=/)
  })

  it('does not load when the shared consent cookie says "denied"', () => {
    document.cookie = 'kod_cookie_choice=ok; Path=/'
    document.cookie = 'kod_consent=denied; Path=/'
    startAnalytics(makeRouter(), ID)
    expect(gtagScripts()).toHaveLength(0)
  })

  it('does not load when the browser sends Global Privacy Control', () => {
    document.cookie = 'kod_cookie_choice=ok; Path=/'
    setGpc(true)
    startAnalytics(makeRouter(), ID)
    expect(gtagScripts()).toHaveLength(0)
    expect(window.dataLayer).toBeUndefined()
  })

  it('an opt-out after loading denies storage, stops hits and deletes the _ga cookies', async () => {
    vi.useFakeTimers()
    const router = makeRouter()
    await router.push('/')
    startAnalytics(router, ID)
    document.cookie = '_ga=GA1.1.1.1; Path=/'
    document.cookie = '_ga_TEST1234=GS1.1.1; Path=/'
    setChoice('optout')
    expect(calls('consent').at(-1)).toEqual(['consent', 'update', { analytics_storage: 'denied' }])
    expect(window[`ga-disable-${ID}`]).toBe(true)
    expect(document.cookie).not.toMatch(/_ga/)
    await router.push('/faq')
    vi.advanceTimersByTime(PAGE_VIEW_DELAY_MS)
    expect(pageViews()).toHaveLength(1)
  })
})

describe('SPA page_view', () => {
  it('sends page_view with location and title on each route change', async () => {
    vi.useFakeTimers()
    const router = makeRouter()
    await router.push('/')
    startAnalytics(router, ID)
    await router.push('/faq')
    document.title = 'FAQ'
    vi.advanceTimersByTime(PAGE_VIEW_DELAY_MS)
    await router.push('/faq')
    vi.advanceTimersByTime(PAGE_VIEW_DELAY_MS)
    const views = pageViews()
    expect(views).toHaveLength(2)
    expect(views[1]).toEqual({ page_location: window.location.href, page_title: 'FAQ' })
  })
})
