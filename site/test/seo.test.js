import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildRobots, buildSitemap } from '../scripts/seo-files.mjs'
import { organizationJsonLd, productJsonLd } from '../src/seo/jsonld.js'
import { alternateLinks } from '../src/composables/usePageHead.js'
import { appLinks, resolveConfig, siteConfig } from '../site.config.js'
import production from '../config/production.json'
import { interpolate } from '../src/i18n/index.js'
import en from '../src/content/en.json'
import es from '../src/content/es.json'
import pt from '../src/content/pt.json'

describe('config', () => {
  it('Meta Pixel id: production.json, env override, none in dev and tests, digits only', () => {
    const prod = { metaPixelId: '1234567890123456' }
    expect(resolveConfig({}, prod).metaPixelId).toBe('1234567890123456')
    expect(resolveConfig({ VITE_META_PIXEL_ID: '9999999999999999' }, prod).metaPixelId).toBe(
      '9999999999999999',
    )
    expect(resolveConfig({ DEV: true }, prod).metaPixelId).toBeNull()
    expect(resolveConfig({}, { metaPixelId: '1"><script>' }).metaPixelId).toBeNull()
    expect(resolveConfig({}).metaPixelId).toMatch(/^\d{10,20}$/)
    expect(siteConfig.metaPixelId).toBeNull()
  })

  it('reads production.json and lets the env override site URL and phone', () => {
    expect(resolveConfig({})).toMatchObject({
      siteUrl: production.siteUrl,
      supportPhone: '+17867334236',
      vinciUrl: production.vinciUrl,
      appUrl: 'https://app.keyonduty.com',
      landingUrl: 'https://go.keyonduty.com',
    })
    const env = {
      VITE_SITE_URL: 'https://staging.example.com/',
      VITE_SUPPORT_PHONE: '+15555550100',
    }
    expect(
      appLinks('es', { appUrl: 'https://app.example', landingUrl: 'https://go.example' }),
    ).toEqual({
      signupUrl: 'https://app.example/signup?lang=es',
      loginUrl: 'https://app.example/login?lang=es',
      demoUrl: 'https://go.example/es/#demo',
      tenantTextsUrl: 'https://go.example/es/tenants/',
    })
    expect(
      appLinks('pt', { appUrl: 'https://app.example', landingUrl: 'https://go.example' }),
    ).toEqual({
      signupUrl: 'https://app.example/signup?lang=pt',
      loginUrl: 'https://app.example/login?lang=pt',
      demoUrl: 'https://go.example/pt/#demo',
      tenantTextsUrl: 'https://go.example/pt/tenants/',
    })
    expect(
      resolveConfig({
        VITE_APP_URL: 'https://app.staging/',
        VITE_LANDING_URL: 'https://go.staging',
      }),
    ).toMatchObject({ appUrl: 'https://app.staging', landingUrl: 'https://go.staging' })
    expect(resolveConfig(env)).toMatchObject({
      siteUrl: 'https://staging.example.com',
      supportPhone: '+15555550100',
    })
  })
})

describe('sitemap and robots', () => {
  const sitemap = buildSitemap('https://example.test')

  it('lists English, Spanish and Portuguese pages with hreflang alternates', () => {
    expect(sitemap).toContain('<loc>https://example.test</loc>')
    expect(sitemap).toContain('<loc>https://example.test/es/privacy</loc>')
    expect(sitemap).toContain('<loc>https://example.test/pt/privacy</loc>')
    expect(sitemap).toContain('hreflang="pt-BR" href="https://example.test/pt/pricing"')
    expect(sitemap).toContain('hreflang="x-default" href="https://example.test/pricing"')
    expect(sitemap).not.toContain('/404')
  })

  it('robots points to the sitemap and keeps crawlers out of the API', () => {
    const robots = buildRobots('https://example.test')
    expect(robots).toContain('Sitemap: https://example.test/sitemap.xml')
    expect(robots).toContain('Disallow: /api/')
  })
})

describe('head helpers', () => {
  it('keeps the home meta description within what search results show (160 chars)', () => {
    for (const tree of [en, es, pt]) {
      const text = interpolate(tree.meta.home.description)
      expect(text.length, text).toBeLessThanOrEqual(160)
    }
  })

  it('builds canonical and hreflang en/es/pt-BR/x-default links', () => {
    const links = alternateLinks('/faq', 'es')
    expect(links[0]).toEqual({ rel: 'canonical', href: `${siteConfig.siteUrl}/es/faq` })
    expect(links.map((l) => l.hreflang).filter(Boolean)).toEqual(['en', 'es', 'pt-BR', 'x-default'])
    const pt = alternateLinks('/faq', 'pt')
    expect(pt[0]).toEqual({ rel: 'canonical', href: `${siteConfig.siteUrl}/pt/faq` })
    expect(pt).toContainEqual(
      expect.objectContaining({ hreflang: 'pt-BR', href: `${siteConfig.siteUrl}/pt/faq` }),
    )
  })
})

describe('JSON-LD', () => {
  it('Product has one monthly Offer starting at 197 USD and no ratings', () => {
    const data = productJsonLd({ description: 'd', url: 'u', pricingUrl: 'p' })
    expect(data['@type']).toBe('Product')
    expect(data.description).toBe('d')
    expect(data.offers.map((o) => [o.price, o.priceCurrency])).toEqual([['197', 'USD']])
    expect(data.offers[0].priceSpecification).toMatchObject({ unitCode: 'MON', minPrice: '197' })
    expect(JSON.stringify(data)).not.toMatch(/aggregateRating|review|PreOrder/i)
    expect(data.offers[0].availability).toBe('https://schema.org/InStock')
    expect(data.name).toBe('KeyOnDuty')
    const es = productJsonLd({ description: 'd', url: 'u', pricingUrl: 'p', category: 'c' })
    expect(es.category).toBe('c')
  })

  it('Organization is Vinci Intelligence LLC in Dover, DE', () => {
    const org = organizationJsonLd()
    expect(org.name).toBe('Vinci Intelligence LLC')
    expect(org.address.addressLocality).toBe('Dover')
    expect(org.contactPoint[0].telephone).toBe('+17867334236')
    // The KeyOnDuty shield belongs to the product brand, not to Vinci Intelligence.
    expect(org.logo).toBeUndefined()
    expect(productJsonLd({ description: 'd', url: 'u', pricingUrl: 'p' }).brand.logo).toMatch(
      /\/brand\/logo-mark-v\d+\.png$/,
    )
  })
})

describe('PWA manifest', () => {
  const manifest = JSON.parse(
    readFileSync(join(process.cwd(), 'public/manifest.webmanifest'), 'utf8'),
  )

  it('has the brand names, colors, start URL and icons', () => {
    expect(manifest).toMatchObject({
      name: 'KeyOnDuty',
      short_name: 'KeyOnDuty',
      theme_color: '#12304a',
      background_color: '#FFFFFF',
      start_url: '/?source=pwa',
    })
    expect(manifest.icons.some((i) => i.purpose === 'maskable')).toBe(true)
    expect(manifest.icons.map((i) => i.sizes)).toEqual(
      expect.arrayContaining(['192x192', '512x512']),
    )
  })
})
