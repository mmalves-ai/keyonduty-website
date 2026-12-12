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
  launchAlertsProblems,
  localAssetRefs,
  requiredFiles,
} from '../scripts/check-dist.mjs'

let dir

function write(file, content = '<html></html>') {
  const path = join(dir, file)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, content)
}

function completeDist() {
  dir = mkdtempSync(join(tmpdir(), 'kod-dist-'))
  for (const file of requiredFiles()) write(file)
  const a2p = `<p>${A2P_SENTENCE} ${A2P_SENTENCE_2}</p>`
  write('privacy/index.html', a2p)
  write('sms-terms/index.html', a2p)
}

afterEach(() => {
  if (dir) rmSync(dir, { recursive: true, force: true })
  dir = null
})

describe('check-dist', () => {
  it('flags launch-alert links in the wrong language', () => {
    const en = '<a href="https://v.example/notify?product=keyonduty">x</a>'
    const es = '<a href="https://v.example/es/notify?product=keyonduty">x</a>'
    expect(launchAlertsProblems('index.html', en)).toEqual([])
    expect(launchAlertsProblems('es/index.html', es)).toEqual([])
    expect(launchAlertsProblems('es/faq/index.html', en)).toHaveLength(1)
    expect(launchAlertsProblems('pricing/index.html', es)).toHaveLength(1)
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
