import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import SmsOptInForm from '../src/components/SmsOptInForm.vue'
import { FALLBACK_CONSENT_TEXT } from '../src/lib/smsConsent.js'
import { jsonResponse, mountAt } from './helpers.js'

let fetchMock

beforeEach(() => {
  fetchMock = vi.fn((url) => {
    if (String(url).startsWith('/api/sms/consent-text')) {
      return jsonResponse(200, { version: 'kod-sms-optin-v1', text: 'API consent text.' })
    }
    return jsonResponse(201, { ok: true })
  })
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('SMS opt-in form', () => {
  it('renders the consent checkbox unchecked and the submit button disabled', async () => {
    const wrapper = await mountAt(SmsOptInForm, '/sms-opt-in')
    const box = wrapper.get('[data-test="sms-consent"]')
    expect(box.element.checked).toBe(false)
    expect(wrapper.get('[data-test="sms-submit"]').attributes('disabled')).toBeDefined()
  })

  it('enables the submit button only after the box is checked', async () => {
    const wrapper = await mountAt(SmsOptInForm, '/sms-opt-in')
    await wrapper.get('[data-test="sms-consent"]').setValue(true)
    expect(wrapper.get('[data-test="sms-submit"]').attributes('disabled')).toBeUndefined()
    await wrapper.get('[data-test="sms-consent"]').setValue(false)
    expect(wrapper.get('[data-test="sms-submit"]').attributes('disabled')).toBeDefined()
  })

  it('loads the consent text from the API for the page locale', async () => {
    const wrapper = await mountAt(SmsOptInForm, '/es/sms-opt-in')
    expect(fetchMock).toHaveBeenCalledWith('/api/sms/consent-text?locale=es', expect.any(Object))
    expect(wrapper.text()).toContain('API consent text.')
  })

  it('falls back to the bundled text when the API is unreachable', async () => {
    fetchMock.mockImplementation(() => Promise.reject(new Error('offline')))
    const wrapper = await mountAt(SmsOptInForm, '/sms-opt-in')
    expect(wrapper.text()).toContain(FALLBACK_CONSENT_TEXT.en)
    expect(wrapper.get('label[data-version]').attributes('data-version')).toBe('kod-sms-optin-v1')
  })

  it('does not bundle the consent with the Terms', async () => {
    const wrapper = await mountAt(SmsOptInForm, '/sms-opt-in')
    expect(wrapper.findAll('input[type="checkbox"]')).toHaveLength(1)
    expect(wrapper.get('label[data-version]').text()).not.toMatch(/Terms of Service/)
  })

  it('posts phone (E.164), consent, text version, locale and page URL', async () => {
    const wrapper = await mountAt(SmsOptInForm, '/sms-opt-in')
    await wrapper.get('input[name="phone"]').setValue('(415) 555-2671')
    await wrapper.get('input[name="email"]').setValue('owner@example.com')
    await wrapper.get('[data-test="sms-consent"]').setValue(true)
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    const call = fetchMock.mock.calls.find(([url]) => url === '/api/sms/opt-in')
    expect(call).toBeTruthy()
    const body = JSON.parse(call[1].body)
    expect(body).toMatchObject({
      phone: '+14155552671',
      email: 'owner@example.com',
      consent: true,
      consentTextVersion: 'kod-sms-optin-v1',
      locale: 'en',
      website: '',
    })
    expect(typeof body.pageUrl).toBe('string')
    expect(wrapper.find('[data-state="success"]').exists()).toBe(true)
  })

  it('rejects an invalid phone without calling the API', async () => {
    const wrapper = await mountAt(SmsOptInForm, '/sms-opt-in')
    await wrapper.get('input[name="phone"]').setValue('12345')
    await wrapper.get('[data-test="sms-consent"]').setValue(true)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(fetchMock.mock.calls.some(([url]) => url === '/api/sms/opt-in')).toBe(false)
    expect(wrapper.find('.field__error').exists()).toBe(true)
  })

  it('shows the rate-limit message on 429', async () => {
    fetchMock.mockImplementation((url) =>
      String(url).startsWith('/api/sms/consent-text')
        ? jsonResponse(200, { version: 'kod-sms-optin-v1', text: 'x' })
        : jsonResponse(429, { error: { code: 'rate_limited', message: 'slow down' } }),
    )
    const wrapper = await mountAt(SmsOptInForm, '/sms-opt-in')
    await wrapper.get('input[name="phone"]').setValue('4155552671')
    await wrapper.get('[data-test="sms-consent"]').setValue(true)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[data-state="error"]').text()).toMatch(/Too many attempts/)
  })

  it('maps server field errors (400) to the phone field', async () => {
    fetchMock.mockImplementation((url) =>
      String(url).startsWith('/api/sms/consent-text')
        ? jsonResponse(200, { version: 'kod-sms-optin-v1', text: 'x' })
        : jsonResponse(400, {
            error: { code: 'validation_error', message: 'bad', fields: { phone: 'Invalid' } },
          }),
    )
    const wrapper = await mountAt(SmsOptInForm, '/sms-opt-in')
    await wrapper.get('input[name="phone"]').setValue('4155552671')
    await wrapper.get('[data-test="sms-consent"]').setValue(true)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('input[name="phone"]').attributes('aria-invalid')).toBe('true')
    expect(wrapper.get('.field__error').text()).toMatch(/10-digit U\.S\. mobile/)
  })
})
