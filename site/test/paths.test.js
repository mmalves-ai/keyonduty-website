import { describe, expect, it } from 'vitest'
import {
  PAGES,
  localizePath,
  prerenderPaths,
  sitemapBasePaths,
  splitLocalePath,
} from '../src/router/paths.js'
import { routes } from '../src/router/routes.js'

const REQUIRED = [
  '/',
  '/how-it-works',
  '/pricing',
  '/who-its-for',
  '/faq',
  '/contact',
  '/terms',
  '/privacy',
  '/sms-terms',
  '/sms-opt-in',
  '/acceptable-use',
  '/data-deletion',
]

describe('locale paths', () => {
  it('prefixes Spanish paths with /es', () => {
    expect(localizePath('/', 'en')).toBe('/')
    expect(localizePath('/', 'es')).toBe('/es')
    expect(localizePath('/privacy', 'es')).toBe('/es/privacy')
  })

  it('prefixes Portuguese paths with /pt', () => {
    expect(localizePath('/', 'pt')).toBe('/pt')
    expect(localizePath('/sms-terms', 'pt')).toBe('/pt/sms-terms')
  })

  it('splits locale prefixes without matching look-alike paths', () => {
    expect(splitLocalePath('/es')).toEqual({ locale: 'es', path: '/' })
    expect(splitLocalePath('/es/faq')).toEqual({ locale: 'es', path: '/faq' })
    expect(splitLocalePath('/estimates')).toEqual({ locale: 'en', path: '/estimates' })
    expect(splitLocalePath('/pt')).toEqual({ locale: 'pt', path: '/' })
    expect(splitLocalePath('/pt/privacy')).toEqual({ locale: 'pt', path: '/privacy' })
    expect(splitLocalePath('/ptolemy')).toEqual({ locale: 'en', path: '/ptolemy' })
  })
})

describe('prerender list', () => {
  const paths = prerenderPaths()

  it('contains every required page in English, Spanish and Portuguese', () => {
    for (const path of REQUIRED) {
      expect(paths).toContain(path)
      expect(paths).toContain(localizePath(path, 'es'))
      expect(paths).toContain(localizePath(path, 'pt'))
    }
  })

  it('prerenders one English 404 only', () => {
    expect(paths).toContain('/404')
    expect(paths).not.toContain('/es/404')
    expect(paths).not.toContain('/pt/404')
  })

  it('has no duplicates and English first', () => {
    expect(new Set(paths).size).toBe(paths.length)
    expect(paths[0]).toBe('/')
  })

  it('keeps the 404 page out of the sitemap', () => {
    expect(sitemapBasePaths()).not.toContain('/404')
    expect(sitemapBasePaths()).toEqual(expect.arrayContaining(REQUIRED))
  })

  it('has a route record for every prerendered path', () => {
    const recordPaths = routes.map((r) => r.path)
    for (const path of paths) expect(recordPaths).toContain(path)
  })

  it('does not include any funnel page', () => {
    const all = PAGES.map((p) => p.path).join(' ')
    expect(all).not.toMatch(/signup|sign-up|checkout|demo|start|login|app/i)
  })
})
