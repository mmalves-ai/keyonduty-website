// Meta Pixel (lib/pixel.js): opt-in, revoke before init, no automatic events, one PageView
// per route, one ViewContent per view and page load, Lead without form data. Nothing here
// reaches the network: jsdom does not load the script.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRouter, createWebHistory } from 'vue-router'
import { flushPromises } from '@vue/test-utils'
import FilmSection from '../src/components/FilmSection.vue'
import PlansTable from '../src/components/PlansTable.vue'
import ContactForm from '../src/components/ContactForm.vue'
import {
  PIXEL_SRC,
  _resetPixelForTests,
  isSafeUrl,
  startPixel,
  trackLead,
} from '../src/lib/pixel.js'
import { consentState, setChoice } from '../src/lib/consent.js'
import { activeViews, setView } from '../src/lib/views.js'
import { siteConfig } from '../site.config.js'
import { jsonResponse, mountAt } from './helpers.js'

const ID = '1234567890123456'
const LEAD = 'lead_3f0c2a52-7a51-4b0e-9f0a-0c9f2b1d4e55'
const scripts = () => [...document.querySelectorAll('script')].filter((s) => s.src === PIXEL_SRC)
const queue = () => window.fbq?.queue ?? []
const tracked = (name) => queue().filter((c) => c[0] === 'track' && (!name || c[1] === name))

const page = { template: '<div />' }
async function makeRouter(path = '/') {
  window.history.replaceState(null, '', path)
  const router = createRouter({
    history: createWebHistory(),
    routes: [{ path: '/:any(.*)*', component: page }],
  })
  await router.push(path)
  return router
}

/** As if fbevents.js had loaded: calls go straight to the library. */
function loadLibrary() {
  const sent = []
  window.fbq.callMethod = (...args) => sent.push(args)
  return sent
}

function reset() {
  _resetPixelForTests()
  activeViews.clear()
  document.head.innerHTML = ''
  document.body.innerHTML = ''
  delete window.fbq
  delete window._fbq
  Object.defineProperty(navigator, 'globalPrivacyControl', { value: undefined, configurable: true })
  for (const c of ['kod_cookie_choice', 'kod_consent']) document.cookie = `${c}=; Path=/; Max-Age=0`
  Object.assign(consentState, { choice: null, marketing: null, gpc: false, bannerOpen: false })
  window.history.replaceState(null, '', '/')
}
beforeEach(reset)
afterEach(() => {
  siteConfig.metaPixelId = null
  vi.unstubAllGlobals()
  reset()
})

describe('loading rules', () => {
  it('loads nothing without an id, without an answer, when declined or with GPC', async () => {
    const router = await makeRouter()
    setChoice('ok')
    startPixel(router)
    expect(window.fbq).toBeUndefined()
    for (const state of [
      { marketing: null },
      { marketing: 'denied' },
      { marketing: 'granted', gpc: true },
      { marketing: 'granted', choice: 'optout' },
    ]) {
      _resetPixelForTests()
      Object.assign(consentState, { choice: 'ok', gpc: false }, state)
      startPixel(router, ID)
      expect(scripts(), JSON.stringify(state)).toHaveLength(0)
      expect(window.fbq).toBeUndefined()
    }
  })

  it('revokes before init, grants after it, with automatic events off', async () => {
    setChoice('ok')
    startPixel(await makeRouter(), ID)
    startPixel(await makeRouter(), ID)
    expect(scripts()).toHaveLength(1)
    expect(window.fbq.disablePushState).toBe(true)
    expect(queue()).toEqual([
      ['set', 'autoConfig', false, ID],
      ['consent', 'revoke'],
      ['init', ID],
      ['track', 'PageView', {}],
    ])
  })

  // fbevents.js stops reading the queue at the first revoke: the grant must be a direct call.
  it('grants when the library has loaded, unless the visitor declined meanwhile', async () => {
    setChoice('ok')
    startPixel(await makeRouter(), ID)
    const sent = loadLibrary()
    scripts()[0].onload()
    expect(sent).toEqual([['consent', 'grant']])
    setChoice('optout')
    sent.length = 0
    scripts()[0].onload()
    expect(sent).toEqual([])
  })
})

describe('PageView', () => {
  it('once per route, the first included; not for an anchor on the same page', async () => {
    const router = await makeRouter('/')
    setChoice('ok')
    startPixel(router, ID)
    await router.push('/#pricing')
    await router.push('/faq')
    await router.push('/faq')
    expect(tracked('PageView')).toHaveLength(2)
    await router.push('/')
    expect(tracked('PageView')).toHaveLength(3)
  })

  it('stays silent on an address that could carry personal data', async () => {
    const router = await makeRouter('/contact?email=ana%40example.com')
    setChoice('ok')
    startPixel(router, ID)
    setView('pricing', true)
    expect(trackLead(LEAD, 'contact')).toBe(false)
    expect(tracked()).toHaveLength(0)
    await router.push('/faq')
    expect(tracked('PageView')).toHaveLength(1)
  })

  it('knows the ad parameters as safe and nothing else', () => {
    const url = 'https://site.example/'
    expect(isSafeUrl(`${url}?utm_source=facebook&mc_cid=1&mc_pl=feed&fbclid=x#demo`)).toBe(true)
    for (const q of ['?phone=1', '?utm_source=a@b.co', '?utm_source=a%40b.co', '?token=x']) {
      expect(isSafeUrl(url + q), q).toBe(false)
    }
  })
})

describe('withdrawing the consent', () => {
  it('stops at once: revoke, then no more events; accepting again resumes', async () => {
    const router = await makeRouter()
    setChoice('ok')
    startPixel(router, ID)
    const sent = loadLibrary()
    setChoice('optout')
    expect(sent).toEqual([['consent', 'revoke']])
    await router.push('/faq')
    setView('pricing', true)
    trackLead(LEAD, 'contact')
    expect(sent).toHaveLength(1)
    setChoice('ok')
    expect(sent.slice(1)).toEqual([
      ['consent', 'grant'],
      ['track', 'PageView', {}],
      ['track', 'ViewContent', { content_name: 'pricing' }],
    ])
    expect(scripts()).toHaveLength(1)
  })

  it('drops what waits in the queue while the library is still loading', async () => {
    setChoice('ok')
    startPixel(await makeRouter(), ID)
    setChoice('optout')
    expect(queue()).toEqual([['consent', 'revoke']])
    setChoice('ok')
    expect(queue().map((c) => c.slice(0, 2).join(' '))).toEqual([
      'consent revoke',
      'set autoConfig',
      'consent revoke',
      `init ${ID}`,
      'track PageView',
    ])
  })
})

describe('ViewContent', () => {
  it('once per page load for each view, also for a view still active at the acceptance', async () => {
    const router = await makeRouter()
    setChoice('ok')
    setView('pricing', true)
    startPixel(router, ID)
    setView('sample_call', true)
    setView('pricing', false)
    setView('pricing', true)
    expect(tracked('ViewContent').map((c) => c[2])).toEqual([
      { content_name: 'pricing' },
      { content_name: 'sample_call' },
    ])
  })

  it('the film counts while it plays', async () => {
    const wrapper = await mountAt(FilmSection, '/')
    const video = wrapper.get('video')
    expect(activeViews.has('sample_call')).toBe(false)
    await video.trigger('play')
    expect(activeViews.has('sample_call')).toBe(true)
    await video.trigger('pause')
    expect(activeViews.has('sample_call')).toBe(false)
    await video.trigger('play')
    wrapper.unmount()
    expect(activeViews.has('sample_call')).toBe(false)
  })

  it('the prices count while they are on screen', async () => {
    let notify
    const disconnect = vi.fn()
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback) {
          notify = (ratio) => callback([{ intersectionRatio: ratio }])
        }
        observe() {}
        disconnect = disconnect
      },
    )
    const wrapper = await mountAt(PlansTable, '/pricing')
    notify(0)
    expect(activeViews.has('pricing')).toBe(false)
    notify(0.3)
    expect(activeViews.has('pricing')).toBe(true)
    wrapper.unmount()
    expect(activeViews.has('pricing')).toBe(false)
    expect(disconnect).toHaveBeenCalled()
  })
})

describe('Lead from the contact form', () => {
  async function submit(response) {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => response),
    )
    siteConfig.metaPixelId = ID
    const wrapper = await mountAt(ContactForm, '/contact')
    for (const [name, value] of Object.entries({
      name: 'Alex Rivera',
      email: 'alex@example.com',
      phone: '415-555-2671',
      message: 'How does the plan handle two locations?',
    })) {
      await wrapper.get(`[name="${name}"]`).setValue(value)
    }
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    await vi.dynamicImportSettled()
  }

  it('sends only the form name, with the event id of the API', async () => {
    setChoice('ok')
    startPixel(await makeRouter('/contact'), ID)
    await submit(jsonResponse(201, { ok: true, eventId: LEAD }))
    expect(tracked('Lead')).toEqual([
      ['track', 'Lead', { content_name: 'contact' }, { eventID: LEAD }],
    ])
    expect(JSON.stringify(queue())).not.toMatch(/alex|rivera|555/i)
  })

  it('sends nothing without an event id, when the API refuses, or when declined', async () => {
    setChoice('ok')
    startPixel(await makeRouter('/contact'), ID)
    await submit(jsonResponse(201, { ok: true }))
    await submit(jsonResponse(429, { error: { code: 'rate_limited' } }))
    const sent = loadLibrary()
    setChoice('optout')
    await submit(jsonResponse(201, { ok: true, eventId: LEAD }))
    expect(tracked('Lead')).toHaveLength(0)
    expect(sent).toEqual([['consent', 'revoke']])
  })
})
