// Renders a copy string with a tiny inline markup, as VNodes only (never v-html):
//   [text](/path)  -> RouterLink (internal path, localized) or <a> (absolute URL)
//   **text**       -> <strong>
//   name@domain    -> mailto: link
//   [text](#privacy-choices) -> opens the cookie notice ("Your privacy choices")
// Links to the product app and landing carry the ad click parameters after hydration.
import { h } from 'vue'
import { RouterLink } from 'vue-router'
import { withAttribution } from '../lib/attribution.js'
import { openPrivacyChoices } from '../lib/consent.js'

export const PRIVACY_CHOICES_HREF = '#privacy-choices'

const TOKEN =
  /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/g

function link(text, href, localize) {
  if (/^https?:\/\//i.test(href)) {
    return h('a', { href: withAttribution(href), rel: 'noopener' }, text)
  }
  if (href === PRIVACY_CHOICES_HREF) {
    const onClick = (event) => {
      event.preventDefault()
      openPrivacyChoices()
    }
    return h('a', { href, role: 'button', onClick }, text)
  }
  if (/^(mailto|tel):/i.test(href)) return h('a', { href }, text)
  return h(RouterLink, { to: localize ? localize(href) : href }, () => text)
}

/** Parse a string into tokens (exported for tests). */
export function parseInline(text) {
  const out = []
  const source = String(text ?? '')
  let last = 0
  for (const match of source.matchAll(TOKEN)) {
    if (match.index > last) out.push({ type: 'text', text: source.slice(last, match.index) })
    const [, linkText, href, bold, email] = match
    if (linkText) out.push({ type: 'link', text: linkText, href })
    else if (bold) out.push({ type: 'bold', text: bold })
    else if (email) out.push({ type: 'link', text: email, href: `mailto:${email}` })
    last = match.index + match[0].length
  }
  if (last < source.length) out.push({ type: 'text', text: source.slice(last) })
  return out
}

/** Split a string into VNodes / strings. */
export function renderInline(text, localize) {
  return parseInline(text).map((token) => {
    if (token.type === 'link') return link(token.text, token.href, localize)
    if (token.type === 'bold') return h('strong', token.text)
    return token.text
  })
}

/** <RichText :text="..." tag="p" /> (internal links are localized automatically). */
export default {
  name: 'RichText',
  props: {
    text: { type: String, default: '' },
    tag: { type: String, default: 'span' },
    localize: { type: Function, default: null },
  },
  setup(props) {
    return () => h(props.tag, renderInline(props.text, props.localize))
  },
}
