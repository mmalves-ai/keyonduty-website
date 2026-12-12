// Same-origin JSON client for the website API (contact form, SMS opt-in).
import { siteConfig } from '../../site.config.js'

/**
 * @returns {Promise<{ ok: boolean, status: number, data: any, error: { code: string, message?: string, details?: any } | null }>}
 *   Never throws: network failures come back as status 0 / code "network_error".
 */
export async function apiRequest(path, { method = 'GET', body, fetchImpl } = {}) {
  const doFetch = fetchImpl || (typeof fetch === 'function' ? fetch : null)
  if (!doFetch) return { ok: false, status: 0, data: null, error: { code: 'network_error' } }
  try {
    const headers = { accept: 'application/json' }
    if (body !== undefined) headers['content-type'] = 'application/json'
    const res = await doFetch(`${siteConfig.apiBase}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'same-origin',
    })
    let data = null
    try {
      data = await res.json()
    } catch {
      data = null
    }
    if (res.ok) return { ok: true, status: res.status, data, error: null }
    const error =
      data?.error && typeof data.error === 'object' ? data.error : { code: 'http_error' }
    return { ok: false, status: res.status, data, error }
  } catch {
    return { ok: false, status: 0, data: null, error: { code: 'network_error' } }
  }
}

/** Form outcome for a failed response: "rateLimited" (429), "invalid" (400/422) or "server". */
export function failureKind(res) {
  if (res.status === 429) return 'rateLimited'
  if (res.status === 400 || res.status === 422) return 'invalid'
  return 'server'
}

/**
 * Per-field messages from an API validation error (400/422 with
 * error.fields), limited to the fields a form knows. `message(key, apiText)`
 * returns the text to show (localized copy, falling back to the API text).
 */
export function serverFieldErrors(res, known, message = (key, text) => text) {
  if (res?.status !== 400 && res?.status !== 422) return {}
  const fields = res?.error?.fields
  if (!fields || typeof fields !== 'object') return {}
  const out = {}
  for (const key of known) {
    const text = fields[key]
    if (text) out[key] = message(key, String(text))
  }
  return out
}

/** Pragmatic email check (the API validates again). */
export function isValidEmail(value) {
  const text = String(value || '').trim()
  return text.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text)
}

/**
 * U.S. phone to E.164: "(555) 123-4567", "555.123.4567", "+1 555 123 4567"
 * -> "+15551234567". Returns null when it is not a valid 10-digit NANP number.
 */
export function toUsE164(value) {
  const digits = String(value || '').replace(/\D/g, '')
  const local = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits
  if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(local)) return null
  return `+1${local}`
}
