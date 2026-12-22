import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  A2P_SENTENCE,
  A2P_SENTENCE_2,
  a2pReadiness,
  checkDist,
  forbiddenScripts,
  htmlFileFor,
  appLinkProblems,
  localAssetRefs,
  missingAppLinks,
  missingManifestIcons,
  requiredFiles,
  unversionedBrandFiles,
} from '../scripts/check-dist.mjs'

let dir

const CFG = { appUrl: 'https://app.keyonduty.com', landingUrl: 'https://go.keyonduty.com' }
const HOME_EN =
  '<a href="https://app.keyonduty.com/signup">G</a><a href="https://app.keyonduty.com/login">L</a>' +
  '<a href="https://go.keyonduty.com/#demo">D</a>'
const HOME_ES =
  '<a href="https://app.keyonduty.com/signup?plan=standard&amp;lang=es">G</a>' +
  '<a href="https://app.keyonduty.com/login?lang=es">L</a><a href="https://go.keyonduty.com/es/#demo">D</a>'
const HOME_PT =
  '<a href="https://app.keyonduty.com/signup?plan=standard&amp;lang=pt">G</a>' +
  '<a href="https://app.keyonduty.com/login?lang=pt">L</a><a href="https://go.keyonduty.com/pt/#demo">D</a>'

function write(file, content = '<html></html>') {
  const path = join(dir, file)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, content)
}

function completeDist() {
  dir = mkdtempSync(join(tmpdir(), 'kod-dist-'))
  for (const file of requiredFiles()) write(file)
  write('manifest.webmanifest', '{"icons":[]}')
  const a2p = `<p>${A2P_SENTENCE} ${A2P_SENTENCE_2}</p>`
  write('privacy/index.html', a2p)
  write('sms-terms/index.html', a2p)
  write('index.html', HOME_EN)
  write('es/index.html', HOME_ES)
  write('pt/index.html', HOME_PT)
}

afterEach(() => {
  if (dir) rmSync(dir, { recursive: true, force: true })
  dir = null
})

describe('check-dist', () => {
  it('flags app and demo links in the wrong language, and retired launch-alert links', () => {
    expect(appLinkProblems('index.html', HOME_EN, CFG)).toEqual([])
    expect(appLinkProblems('es/index.html', HOME_ES, CFG)).toEqual([])
    expect(appLinkProblems('es/faq/index.html', HOME_EN, CFG)).toHaveLength(3)
    expect(appLinkProblems('pricing/index.html', HOME_ES, CFG)).toHaveLength(3)
    expect(appLinkProblems('pt/index.html', HOME_PT, CFG)).toEqual([])
    expect(appLinkProblems('pt/faq/index.html', HOME_ES, CFG)).toHaveLength(3)
    expect(appLinkProblems('es/faq/index.html', HOME_PT, CFG)).toHaveLength(3)
    expect(appLinkProblems('pricing/index.html', HOME_PT, CFG)).toHaveLength(3)
    const notify = '<a href="https://v.example/notify?product=keyonduty">x</a>'
    expect(appLinkProblems('index.html', notify, CFG)).toHaveLength(1)
  })

  it('requires Get started, Log in and the demo on the home pages', () => {
    expect(missingAppLinks('index.html', HOME_EN, CFG)).toEqual([])
    expect(missingAppLinks('es/index.html', HOME_ES, CFG)).toEqual([])
    expect(missingAppLinks('pt/index.html', HOME_PT, CFG)).toEqual([])
    expect(missingAppLinks('index.html', '<a href="/contact">C</a>', CFG)).toHaveLength(3)
  })

  it('maps paths to nested index files and a single 404.html', () => {
    expect(htmlFileFor('/')).toBe('index.html')
    expect(htmlFileFor('/es/faq')).toBe('es/faq/index.html')
    expect(htmlFileFor('/404')).toBe('404.html')
  })

  it('passes on a complete dist', () => {
    completeDist()
    expect(checkDist(dir)).toEqual([])
  })

  it('fails when the Portuguese home page lacks the app links', () => {
    completeDist()
    write('pt/index.html', '<a href="/pt/contact">C</a>')
    expect(checkDist(dir)).toEqual(
      expect.arrayContaining([
        'pt/index.html has no signup link',
        'pt/index.html has no demo link',
      ]),
    )
  })

  it('fails when a required page is missing', () => {
    completeDist()
    rmSync(join(dir, 'es/sms-opt-in'), { recursive: true })
    expect(checkDist(dir)).toContain('missing es/sms-opt-in/index.html')
  })

  it('fails when prerendered HTML loads gtag or runs an inline script', () => {
    completeDist()
    write(
      'faq/index.html',
      '<script async src="https://www.googletagmanager.com/gtag/js?id=G-X1"></script>',
    )
    expect(checkDist(dir).some((e) => e.includes('faq/index.html'))).toBe(true)
    expect(forbiddenScripts('<script>window.dataLayer=[]</script>')).toHaveLength(1)
    expect(
      forbiddenScripts(
        '<script type="module" src="/assets/app.js"></script><script type="application/ld+json">{}</script>',
      ),
    ).toEqual([])
  })

  it('fails on a TODO marker', () => {
    completeDist()
    write('assets/app.js', 'const x = 1 // TO' + 'DO fix')
    expect(checkDist(dir).some((e) => e.includes('assets/app.js'))).toBe(true)
  })

  it('fails when the privacy page lacks the A2P paragraph', () => {
    completeDist()
    write('privacy/index.html', '<p>Privacy</p>')
    expect(checkDist(dir).join('\n')).toMatch(/A2P/)
  })

  it('fails when the SMS Terms privacy section has only half of the A2P paragraph', () => {
    completeDist()
    write('sms-terms/index.html', `<p>${A2P_SENTENCE}</p>`)
    expect(checkDist(dir)).toContain(
      'sms-terms/index.html lacks the full A2P mobile-data paragraph',
    )
  })

  it('reports the A2P submission as blocked until /sms-terms shows a U.S. phone', () => {
    completeDist()
    expect(a2pReadiness(dir).join('\n')).toMatch(/supportPhone/)
    write('sms-terms/index.html', '<p>Phone (U.S.): (302) 555-0100.</p>')
    expect(a2pReadiness(dir).join('\n')).toMatch(/supportPhone/)
    write(
      'sms-terms/index.html',
      '<p>For help, reply HELP, e-mail x or call <a href="tel:+13025550100">(302) 555-0100</a>.</p>',
    )
    expect(a2pReadiness(dir)).toEqual([])
  })
})

describe('localAssetRefs', () => {
  it('collects local src, srcset candidates and icon/manifest links, ignoring external URLs', () => {
    const html =
      '<img src="/brand/logo.png?v=1" srcset="/brand/a-256.webp, /brand/a-512.webp 2x">' +
      '<source srcset="/img/x-800.avif 800w, /img/x-1600.avif 1600w">' +
      '<link rel="icon" href="/favicon.ico"><link rel="manifest" href="/manifest.webmanifest">' +
      '<a href="/pricing">x</a><img src="https://example.com/y.png"><img src="//cdn.example/z.png">'
    expect(localAssetRefs(html).sort()).toEqual(
      [
        '/brand/a-256.webp',
        '/brand/a-512.webp',
        '/brand/logo.png',
        '/favicon.ico',
        '/img/x-1600.avif',
        '/img/x-800.avif',
        '/manifest.webmanifest',
      ].sort(),
    )
  })
})

describe('brand asset references', () => {
  it('collects absolute same-origin images (og:image, JSON-LD) but not page links or other hosts', () => {
    const html =
      '<meta property="og:image" content="https://keyonduty.com/og/og-default-v2.jpg">' +
      '<script type="application/ld+json">{"logo":"https://keyonduty.com/brand/logo-mark-v2.png"}</script>' +
      '<link rel="canonical" href="https://keyonduty.com/pricing">' +
      '<meta name="twitter:image" content="https://cdn.example.com/x.png">'
    expect(localAssetRefs(html, 'https://keyonduty.com').sort()).toEqual([
      '/brand/logo-mark-v2.png',
      '/og/og-default-v2.jpg',
    ])
  })

  it('fails a dist whose og:image or manifest icon is missing (renamed artwork)', () => {
    completeDist()
    write(
      'index.html',
      `${HOME_EN}<meta property="og:image" content="https://keyonduty.com/og/old.png">`,
    )
    write('manifest.webmanifest', JSON.stringify({ icons: [{ src: '/brand/icons/icon-192.png' }] }))
    const errors = checkDist(dir)
    expect(errors).toContain('index.html references missing /og/old.png')
    expect(errors).toContain('manifest.webmanifest references missing /brand/icons/icon-192.png')
    expect(missingManifestIcons(dir)).toHaveLength(1)
  })

  it('flags brand/ and og/ files without a version suffix', () => {
    completeDist()
    write('brand/logo-mark.svg', '<svg/>')
    write('brand/opt/mark-64-v2.webp', 'x')
    expect(unversionedBrandFiles(dir)).toEqual(['brand/logo-mark.svg'])
    expect(checkDist(dir).join('\n')).toMatch(/brand\/logo-mark\.svg has no version suffix/)
  })
})
