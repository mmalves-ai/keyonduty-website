// First-party cookies shared by keyonduty.com and its product pages (go., app.).

/** Raw value of a cookie, or null. */
export function readCookie(name, source = document.cookie) {
  const prefix = `${name}=`
  const match = source.split('; ').find((c) => c.startsWith(prefix))
  return match ? match.slice(prefix.length) : null
}

/** ".keyonduty.com" on the site's own domain, null (host-only cookie) anywhere else. */
export function sharedDomain(hostname = window.location.hostname) {
  const host = String(hostname).toLowerCase()
  return host === 'keyonduty.com' || host.endsWith('.keyonduty.com') ? '.keyonduty.com' : null
}

/** `document.cookie` assignment. `value` must already be cookie-safe (encoded). */
export function cookieString(name, value, { days, domain = null, secure = false }) {
  return (
    `${name}=${value}; Path=/; Max-Age=${days * 86400}; SameSite=Lax` +
    (domain ? `; Domain=${domain}` : '') +
    (secure ? '; Secure' : '')
  )
}

export function writeCookie(name, value, { days, shared = false }) {
  document.cookie = cookieString(name, value, {
    days,
    domain: shared ? sharedDomain() : null,
    secure: window.location.protocol === 'https:',
  })
}

/** Delete the cookies whose name matches, on this host and its parent domains (best effort). */
export function deleteCookies(matches) {
  const names = document.cookie
    .split('; ')
    .map((c) => c.split('=')[0])
    .filter((n) => n && matches(n))
  const parts = window.location.hostname.split('.')
  const domains = ['']
  for (let i = 0; i < parts.length - 1; i++) domains.push(`; Domain=.${parts.slice(i).join('.')}`)
  for (const name of names) {
    for (const domain of domains) document.cookie = `${name}=; Path=/; Max-Age=0${domain}`
  }
}
