// Ad attribution: kod_attr cookie (last click on top, first click kept once) and the
// parameters carried by the links to the product pages.
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import Home from '../src/pages/Home.vue'
import Faq from '../src/pages/Faq.vue'
import SmsOptIn from '../src/pages/SmsOptIn.vue'
import {
  ATTR_MAX_LENGTH,
  _resetAttributionForTests,
  decorateUrl,
  mergeClick,
  parseQuery,
  parseState,
  serializeState,
  startAttribution,
} from '../src/lib/attribution.js'
import { consentState, setChoice } from '../src/lib/consent.js'
import { readCookie } from '../src/lib/cookies.js'
import { mountAt } from './helpers.js'

const APP = 'https://app.keyonduty.com'
const LANDING = 'https://go.keyonduty.com'
const T1 = new Date('2026-12-01T10:00:00Z')
const T2 = new Date('2026-12-05T10:00:00Z')
const T3 = new Date('2026-12-09T10:00:00Z')
const stored = () => parseState(readCookie('kod_attr'))
const put = (state) => (document.cookie = `kod_attr=${serializeState(state)}; Path=/`)

function reset() {
  _resetAttributionForTests()
  for (const c of ['kod_attr', 'kod_consent', 'kod_cookie_choice']) {
    document.cookie = `${c}=; Path=/; Max-Age=0`
  }
  Object.assign(consentState, { choice: null, marketing: null, gpc: false, bannerOpen: false })
  document.body.innerHTML = ''
}
beforeEach(reset)
afterEach(reset)

describe('reading the URL', () => {
  it('maps the aliases, prefers canonical names, drops unfilled markers and unknown keys', () => {
    expect(
      parseQuery(
        '?utm_source=facebook&utm_term={{adset.name}}&mc_cid=11&campaign_id=22&mc_asid=33&mc_aid=%7B%7Bad.id%7D%7D&mc_pl=feed&fbclid=abc&email=x',
      ),
    ).toEqual({
      utm_source: 'facebook',
      campaign_id: '22',
      adset_id: '33',
      placement: 'feed',
      fbclid: 'abc',
    })
  })

  it('caps long values at what the product accepts', () => {
    const q = parseQuery(`?utm_source=${'a'.repeat(400)}&mc_cid=${'1'.repeat(400)}`)
    expect(q.utm_source).toHaveLength(191)
    expect(q.campaign_id).toHaveLength(64)
  })
})

describe('cookie state', () => {
  it('keeps the last click on top and the first one once', () => {
    const one = mergeClick({ plan: 'pro', aid: 'anon-1234' }, { utm_source: 'a', fbclid: 'x' }, T1)
    expect(one).toEqual({
      plan: 'pro',
      aid: 'anon-1234',
      utm_source: 'a',
      fbclid: 'x',
      ft: T1.toISOString(),
      lt: T1.toISOString(),
    })
    const same = mergeClick(one, { utm_source: 'a', fbclid: 'x' }, T2)
    expect(same.first).toBeUndefined()
    const two = mergeClick(one, { utm_source: 'b' }, T2)
    expect(two).toEqual({
      plan: 'pro',
      aid: 'anon-1234',
      utm_source: 'b',
      ft: T1.toISOString(),
      lt: T2.toISOString(),
      first: { utm_source: 'a', fbclid: 'x', at: T1.toISOString() },
    })
    expect(mergeClick(two, { utm_source: 'c' }, T3).first).toEqual(two.first)
  })

  it('tolerates missing, old and corrupt cookies', () => {
    expect(parseState(null)).toEqual({})
    expect(parseState('%7Bbroken')).toEqual({})
    expect(parseState('%E0%A4%A')).toEqual({})
    expect(parseState('[1]')).toEqual({})
    expect(parseState(encodeURIComponent('{"utm_source":"a","aid":3,"first":"x"}'))).toEqual({
      utm_source: 'a',
    })
  })

  it('stays under the size limit: first.fbclid goes first, then `first`', () => {
    const at = T1.toISOString()
    const top = { utm_source: 'a', lt: at }
    const big = { ...top, first: { utm_source: 'b', fbclid: 'f'.repeat(ATTR_MAX_LENGTH), at } }
    expect(parseState(serializeState(big))).toEqual({ ...top, first: { utm_source: 'b', at } })
    const huge = { ...top, first: { utm_source: 'b'.repeat(ATTR_MAX_LENGTH), fbclid: 'f', at } }
    expect(parseState(serializeState(huge))).toEqual(top)
  })
})

describe('saving', () => {
  it('writes nothing when the URL has no ad parameters', () => {
    startAttribution('?lang=es&plan=pro')
    expect(readCookie('kod_attr')).toBeNull()
  })

  it.each([{ gpc: true }, { marketing: 'denied' }, { choice: 'optout' }])(
    'writes nothing after a refusal or with GPC: %o',
    (state) => {
      Object.assign(consentState, state)
      startAttribution('?utm_source=facebook&fbclid=abc')
      expect(readCookie('kod_attr')).toBeNull()
    },
  )

  it('saves the click before an answer, and when a refusal becomes an acceptance', () => {
    startAttribution('?utm_source=facebook&mc_cid=11')
    expect(stored()).toMatchObject({ utm_source: 'facebook', campaign_id: '11' })
    reset()
    Object.assign(consentState, { marketing: 'denied' })
    startAttribution('?utm_source=facebook')
    expect(readCookie('kod_attr')).toBeNull()
    setChoice('ok')
    expect(stored()).toMatchObject({ utm_source: 'facebook' })
  })
})

describe('links to the product pages', () => {
  const keys = { utm_source: 'facebook', campaign_id: '11', placement: 'feed', fbclid: 'x y' }

  it('keep plan, language, #demo and the tenants page', () => {
    expect(decorateUrl(`${APP}/signup?plan=pro&lang=es`, keys)).toBe(
      `${APP}/signup?plan=pro&lang=es&utm_source=facebook&fbclid=x+y&mc_cid=11&mc_pl=feed`,
    )
    expect(decorateUrl(`${LANDING}/es/#demo`, { utm_source: 'a' })).toBe(
      `${LANDING}/es/?utm_source=a#demo`,
    )
    expect(decorateUrl(`${LANDING}/pt/tenants/`, { ad_id: '9' })).toBe(
      `${LANDING}/pt/tenants/?mc_aid=9`,
    )
  })

  it('leaves other links alone', () => {
    for (const href of ['https://www.facebook.com/privacy/policy/', `${APP}.evil.example/x`]) {
      expect(decorateUrl(href, keys)).toBe(href)
    }
    expect(decorateUrl(`${APP}/login`, {})).toBe(`${APP}/login`)
  })

  const productLinks = (wrapper) =>
    wrapper
      .findAll('a')
      .map((a) => a.attributes('href'))
      .filter((h) => h.startsWith(APP) || h.startsWith(LANDING))

  it.each([
    [Home, '/es'],
    [Faq, '/pt/faq'],
    [SmsOptIn, '/sms-opt-in'],
  ])('every button and text link gets them, only once started (%#)', async (component, path) => {
    const wrapper = await mountAt(component, path)
    const before = productLinks(wrapper)
    expect(before.length).toBeGreaterThan(0)
    expect(before.join()).not.toMatch(/utm_/)
    startAttribution('?utm_source=facebook&mc_aid=7')
    await nextTick()
    const after = productLinks(wrapper)
    expect(after).toHaveLength(before.length)
    for (const h of after) expect(h).toMatch(/utm_source=facebook&mc_aid=7/)
  })

  it('use the cookie when the URL has none, and drop the click id after a refusal', async () => {
    put({ utm_source: 'facebook', fbclid: 'abc', lt: T1.toISOString() })
    const wrapper = await mountAt(Home, '/')
    startAttribution('')
    await nextTick()
    expect(productLinks(wrapper)[0]).toBe(`${APP}/signup?utm_source=facebook&fbclid=abc`)
    setChoice('optout')
    await nextTick()
    expect(productLinks(wrapper)[0]).toBe(`${APP}/signup`)
    _resetAttributionForTests()
    startAttribution('?utm_source=google&fbclid=zzz')
    await nextTick()
    expect(productLinks(wrapper)[0]).toBe(`${APP}/signup?utm_source=google`)
  })
})
