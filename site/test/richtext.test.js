import { describe, expect, it } from 'vitest'
import { parseInline } from '../src/components/RichText.js'
import { toUsE164 } from '../src/lib/api.js'
import { detectGpc, nonEssentialAllowed } from '../src/lib/consent.js'

describe('inline copy parser', () => {
  it('parses links, bold and emails as tokens (no HTML)', () => {
    expect(parseInline('See [Terms](/terms), **bold** and help@example.com.')).toEqual([
      { type: 'text', text: 'See ' },
      { type: 'link', text: 'Terms', href: '/terms' },
      { type: 'text', text: ', ' },
      { type: 'bold', text: 'bold' },
      { type: 'text', text: ' and ' },
      { type: 'link', text: 'help@example.com', href: 'mailto:help@example.com' },
      { type: 'text', text: '.' },
    ])
  })

  it('keeps markup-like text as plain text', () => {
    expect(parseInline('<script>x</script> [Business Name]')).toEqual([
      { type: 'text', text: '<script>x</script> [Business Name]' },
    ])
  })
})

describe('phone normalization', () => {
  it('accepts U.S. formats and rejects invalid numbers', () => {
    expect(toUsE164('(415) 555-2671')).toBe('+14155552671')
    expect(toUsE164('+1 415 555 2671')).toBe('+14155552671')
    expect(toUsE164('123')).toBeNull()
    expect(toUsE164('0155552671')).toBeNull()
  })
})

describe('cookie choice', () => {
  it('honors Global Privacy Control and the opt-out choice', () => {
    expect(detectGpc({ globalPrivacyControl: true })).toBe(true)
    expect(nonEssentialAllowed({ choice: null, gpc: false })).toBe(true)
    expect(nonEssentialAllowed({ choice: null, gpc: true })).toBe(false)
    expect(nonEssentialAllowed({ choice: 'optout', gpc: false })).toBe(false)
  })
})
