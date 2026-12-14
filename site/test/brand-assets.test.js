// Brand artwork under public/brand/ and public/og/ is served with a one-year immutable cache
// (deploy/apache/keyonduty.body.conf), so a file must never change under the same name: a
// browser that saw the old bytes would keep them for a year. Changed artwork gets a new version
// suffix (-v2 -> -v3, docs/brand/make_logo.mjs BRAND_VERSION), the old names are deleted and the
// lock (test/brand-assets.lock.json) is refreshed:
//   UPDATE_BRAND_LOCK=1 npx vitest run test/brand-assets.test.js
// The refresh adds new names and drops deleted ones, but never accepts new bytes under a locked
// name: that case keeps failing until the file is renamed.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { unversionedBrandFiles, VERSIONED_DIRS } from '../scripts/check-dist.mjs'

const PUBLIC = join(process.cwd(), 'public')
const LOCK = join(process.cwd(), 'test', 'brand-assets.lock.json')

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const file = join(dir, name)
    if (statSync(file).isDirectory()) walk(file, out)
    else out.push(file)
  }
  return out
}

function currentHashes() {
  const hashes = {}
  for (const d of VERSIONED_DIRS) {
    for (const file of walk(join(PUBLIC, d)).sort()) {
      const rel = file
        .slice(PUBLIC.length + 1)
        .split('\\')
        .join('/')
      hashes[rel] = createHash('sha256').update(readFileSync(file)).digest('hex')
    }
  }
  return hashes
}

describe('versioned brand assets', () => {
  it('every file under brand/ and og/ has a version suffix', () => {
    expect(unversionedBrandFiles(PUBLIC)).toEqual([])
  })

  it('no versioned file changed content under the same name', () => {
    const now = currentHashes()
    let locked = JSON.parse(readFileSync(LOCK, 'utf8'))
    const changed = Object.keys(now).filter((f) => f in locked && locked[f] !== now[f])
    if (process.env.UPDATE_BRAND_LOCK === '1' && changed.length === 0) {
      locked = now
      writeFileSync(LOCK, `${JSON.stringify(now, null, 2)}\n`)
    }
    expect(changed, 'changed artwork needs a new -vN name (see the header of this test)').toEqual(
      [],
    )
    expect(Object.keys(now).sort(), 'refresh test/brand-assets.lock.json').toEqual(
      Object.keys(locked).sort(),
    )
  })
})
