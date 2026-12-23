// The website now points to the product app: Get started (signup), Log in and the
// live demo on the product landing, in the page's language.
import { afterEach, describe, expect, it } from 'vitest'
import SiteHeader from '../src/components/SiteHeader.vue'
import SiteFooter from '../src/components/SiteFooter.vue'
import PlansTable from '../src/components/PlansTable.vue'
import Home from '../src/pages/Home.vue'
import HowItWorks from '../src/pages/HowItWorks.vue'
import Pricing from '../src/pages/Pricing.vue'
import Faq from '../src/pages/Faq.vue'
import { demoUrl, loginUrl, signupUrl } from '../site.config.js'
import { mountAt } from './helpers.js'

const APP = 'https://app.keyonduty.com'
const LANDING = 'https://go.keyonduty.com'

const hrefs = (wrapper) => wrapper.findAll('a').map((a) => a.attributes('href'))
const appLink = (wrapper, kind) => wrapper.findAll(`a[data-app-link="${kind}"]`)

afterEach(() => {
  document.body.innerHTML = ''
})

describe('app link URLs (the app signup contract: ?plan=standard|pro, ?lang=es)', () => {
  it('builds signup, login and demo URLs per language', () => {
    expect(signupUrl(APP)).toBe(`${APP}/signup`)
    expect(signupUrl(APP, { locale: 'es' })).toBe(`${APP}/signup?lang=es`)
    expect(signupUrl(APP, { plan: 'standard' })).toBe(`${APP}/signup?plan=standard`)
    expect(signupUrl(APP, { plan: 'pro', locale: 'es' })).toBe(`${APP}/signup?plan=pro&lang=es`)
    expect(signupUrl(`${APP}/`, { plan: 'gold' })).toBe(`${APP}/signup`)
    expect(loginUrl(APP)).toBe(`${APP}/login`)
    expect(loginUrl(APP, 'es')).toBe(`${APP}/login?lang=es`)
    expect(demoUrl(LANDING)).toBe(`${LANDING}/#demo`)
    expect(demoUrl(LANDING, 'es')).toBe(`${LANDING}/es/#demo`)
  })
})

describe('header', () => {
  it('English: Log in and Get started point to the app; no Contact us button', async () => {
    const wrapper = await mountAt(SiteHeader, '/')
    const login = appLink(wrapper, 'login')
    const signup = appLink(wrapper, 'signup')
    expect(login).toHaveLength(1)
    expect(login[0].attributes('href')).toBe(`${APP}/login`)
    expect(login[0].get('.site-header__login-long').text()).toBe('Log in')
    expect(signup).toHaveLength(1)
    expect(signup[0].attributes('href')).toBe(`${APP}/signup`)
    expect(signup[0].text()).toBe('Get started')
    expect(signup[0].classes()).toContain('btn--primary')
    expect(wrapper.text()).not.toMatch(/Contact us/)
  })

  it('Spanish: Iniciar sesión and Comenzar open the app in Spanish', async () => {
    const wrapper = await mountAt(SiteHeader, '/es')
    expect(appLink(wrapper, 'login')[0].attributes('href')).toBe(`${APP}/login?lang=es`)
    const esLogin = appLink(wrapper, 'login')[0]
    expect(esLogin.get('.site-header__login-long').text()).toBe('Iniciar sesión')
    // Narrow phones show the short label instead (CSS), so the nav keeps one row.
    expect(esLogin.get('.site-header__login-short').text()).toBe('Entrar')
    expect(appLink(wrapper, 'signup')[0].attributes('href')).toBe(`${APP}/signup?lang=es`)
    expect(appLink(wrapper, 'signup')[0].text()).toBe('Comenzar')
  })
})

describe('home page', () => {
  it('English hero: Get started + live demo + Log in, no "coming soon"', async () => {
    const wrapper = await mountAt(Home, '/')
    const links = hrefs(wrapper)
    expect(links).toContain(`${APP}/signup`)
    expect(links).toContain(`${APP}/signup?plan=standard`)
    expect(links).toContain(`${APP}/login`)
    expect(links).toContain(`${LANDING}/#demo`)
    expect(links.some((h) => /notify\?product=/.test(h))).toBe(false)
    expect(wrapper.text()).not.toMatch(/coming soon|launching soon|launch alerts|not available/i)
    expect(wrapper.get('.hero__actions').text()).toContain('Get started')
    expect(wrapper.get('.hero__actions').text()).toContain('Try the live demo')
  })

  it('Spanish hero and CTA band: every app/demo link is in Spanish', async () => {
    const wrapper = await mountAt(Home, '/es')
    const links = hrefs(wrapper)
    expect(links).toContain(`${APP}/signup?lang=es`)
    expect(links).toContain(`${APP}/signup?plan=standard&lang=es`)
    expect(links).toContain(`${APP}/login?lang=es`)
    expect(links).toContain(`${LANDING}/es/#demo`)
    for (const h of links.filter((l) => l.startsWith(APP))) expect(h).toMatch(/lang=es/)
    for (const h of links.filter((l) => l.startsWith(LANDING))) expect(h).toMatch(/\/es\//)
    expect(wrapper.text()).not.toMatch(/próximamente|lanzamiento/i)
    expect(wrapper.get('.hero__actions').text()).toContain('Comenzar')
    expect(wrapper.get('.hero__actions').text()).toContain('Pruebe la demo en vivo')
  })
})

describe('pricing', () => {
  it('the plan card buys the Standard plan (USD 197, up to 150 doors)', async () => {
    const wrapper = await mountAt(PlansTable, '/pricing')
    const cta = appLink(wrapper, 'signup')
    expect(cta).toHaveLength(1)
    expect(cta[0].attributes('href')).toBe(`${APP}/signup?plan=standard`)
    expect(wrapper.text()).toContain('197')
    expect(wrapper.text()).toContain('Up to 150 doors')
    expect(wrapper.text()).not.toMatch(/not available to buy|launching soon/i)
  })

  it('Spanish pricing page: Comenzar with plan=standard&lang=es and the CTA band', async () => {
    const wrapper = await mountAt(Pricing, '/es/pricing')
    const links = hrefs(wrapper)
    expect(links).toContain(`${APP}/signup?plan=standard&lang=es`)
    expect(links).toContain(`${APP}/signup?lang=es`)
    expect(links).toContain('/es/contact')
  })
})

describe('FAQ and footer', () => {
  it('the "How do I get started?" answer links the app and the demo (EN and ES)', async () => {
    const en = await mountAt(Faq, '/faq')
    const enGet = en.get('#get-started')
    expect(enGet.text()).toContain('How do I get started?')
    expect(hrefs(enGet)).toEqual(
      expect.arrayContaining([`${APP}/signup`, `${APP}/login`, `${LANDING}/#demo`]),
    )
    en.unmount()
    const es = await mountAt(Faq, '/es/faq')
    expect(hrefs(es.get('#get-started'))).toEqual(
      expect.arrayContaining([
        `${APP}/signup?lang=es`,
        `${APP}/login?lang=es`,
        `${LANDING}/es/#demo`,
      ]),
    )
  })

  it('the footer keeps the legal pages and Contact, and adds the app links', async () => {
    const wrapper = await mountAt(SiteFooter, '/es/terms')
    const links = hrefs(wrapper)
    for (const path of [
      '/es/terms',
      '/es/privacy',
      '/es/sms-terms',
      '/es/sms-opt-in',
      '/es/contact',
    ]) {
      expect(links).toContain(path)
    }
    expect(links).toContain(`${APP}/signup?lang=es`)
    expect(links).toContain(`${APP}/login?lang=es`)
    expect(links).toContain(`${LANDING}/es/#demo`)
  })
})

describe('Portuguese pages (/pt)', () => {
  it('header: Entrar and Começar open the app in Portuguese; the switcher offers PT', async () => {
    const wrapper = await mountAt(SiteHeader, '/pt/pricing')
    expect(appLink(wrapper, 'login')[0].attributes('href')).toBe(`${APP}/login?lang=pt`)
    expect(appLink(wrapper, 'login')[0].get('.site-header__login-long').text()).toBe('Entrar')
    expect(appLink(wrapper, 'signup')[0].attributes('href')).toBe(`${APP}/signup?lang=pt`)
    expect(appLink(wrapper, 'signup')[0].text()).toBe('Começar')
    const switcher = wrapper.findAll('.site-header__lang a')
    expect(switcher.map((a) => a.attributes('href'))).toEqual([
      '/pricing',
      '/es/pricing',
      '/pt/pricing',
    ])
    const current = switcher.find((a) => a.attributes('aria-current') === 'true')
    expect(current.attributes('hreflang')).toBe('pt')
    expect(current.attributes('title')).toBe('Português')
    expect(switcher.map((a) => a.findAll('svg.site-header__flag').length)).toEqual([1, 1, 1])
    expect(current.get('.site-header__lang-code').text()).toBe('PT')
  })

  it('home: every app and demo link is in Portuguese (go.keyonduty.com/pt/)', async () => {
    const wrapper = await mountAt(Home, '/pt')
    const links = hrefs(wrapper)
    expect(links).toContain(`${LANDING}/pt/#demo`)
    for (const h of links.filter((l) => l.startsWith(APP))) expect(h).toMatch(/lang=pt/)
    for (const h of links.filter((l) => l.startsWith(LANDING))) expect(h).toMatch(/\/pt\//)
    expect(wrapper.text()).toContain('[Seu Imóvel]')
    expect(wrapper.text()).toContain('Sou uma assistente de inteligência artificial')
  })

  it('footer keeps every legal page under /pt and the app links in Portuguese', async () => {
    const wrapper = await mountAt(SiteFooter, '/pt/terms')
    const links = hrefs(wrapper)
    for (const path of [
      '/pt/terms',
      '/pt/privacy',
      '/pt/sms-terms',
      '/pt/sms-opt-in',
      '/pt/acceptable-use',
      '/pt/data-deletion',
      '/pt/contact',
    ]) {
      expect(links).toContain(path)
    }
    expect(links).toContain(`${APP}/signup?lang=pt`)
    expect(links).toContain(`${APP}/login?lang=pt`)
    expect(links).toContain(`${LANDING}/pt/#demo`)
  })

  it('FAQ answers in Portuguese with the Portuguese app links', async () => {
    const wrapper = await mountAt(Faq, '/pt/faq')
    expect(wrapper.text()).toContain('Ele atende em português?')
    expect(hrefs(wrapper)).toEqual(
      expect.arrayContaining([
        `${APP}/signup?lang=pt`,
        `${APP}/login?lang=pt`,
        `${LANDING}/pt/#demo`,
      ]),
    )
  })

  it('pricing page: Começar with plan=standard&lang=pt', async () => {
    const wrapper = await mountAt(Pricing, '/pt/pricing')
    expect(hrefs(wrapper)).toContain(`${APP}/signup?plan=standard&lang=pt`)
    expect(hrefs(wrapper)).toContain('/pt/contact')
  })
})

describe('inventory and services section (home and how it works)', () => {
  it.each([
    ['/', 'Equipment inventory'],
    ['/es', 'Inventario de equipos'],
    ['/pt', 'Inventário de equipamentos'],
    ['/how-it-works', 'Equipment inventory'],
    ['/es/how-it-works', 'Inventario de equipos'],
    ['/pt/how-it-works', 'Inventário de equipamentos'],
  ])('%s shows the four cards, inventory first', async (path, first) => {
    const page = path.endsWith('how-it-works') ? HowItWorks : Home
    const wrapper = await mountAt(page, path)
    const cards = wrapper.findAll('#manage .manage__item h3')
    expect(cards).toHaveLength(4)
    expect(cards[0].text()).toBe(first)
  })
})
