import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import ContactForm from '../src/components/ContactForm.vue'
import { jsonResponse, mountAt } from './helpers.js'

let fetchMock

beforeEach(() => {
  fetchMock = vi.fn(() => jsonResponse(201, { ok: true }))
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function fillAndSubmit(wrapper, overrides = {}) {
  const values = {
    name: 'Alex Rivera',
    email: 'alex@example.com',
    company: 'Rivera Rentals',
    message: 'How does the Pro plan handle two locations?',
    ...overrides,
  }
  for (const [name, value] of Object.entries(values)) {
    await wrapper.get(`[name="${name}"]`).setValue(value)
  }
  await wrapper.get('form').trigger('submit')
  await flushPromises()
}

describe('contact form', () => {
  it('has the expected fields, topics and a hidden honeypot', async () => {
    const wrapper = await mountAt(ContactForm, '/contact')
    for (const name of ['name', 'email', 'company', 'phone', 'topic', 'message', 'website']) {
      expect(wrapper.find(`[name="${name}"]`).exists(), name).toBe(true)
    }
    const topics = wrapper.findAll('select[name="topic"] option').map((o) => o.attributes('value'))
    expect(topics).toEqual(['sales', 'support', 'privacy', 'partnership', 'other'])
    const hp = wrapper.get('[name="website"]')
    expect(hp.attributes('tabindex')).toBe('-1')
    expect(hp.element.closest('[aria-hidden="true"]')).not.toBeNull()
  })

  it('posts to /api/contact and shows the success state', async () => {
    const wrapper = await mountAt(ContactForm, '/contact')
    await fillAndSubmit(wrapper, { phone: '415-555-2671' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/contact')
    expect(init.method).toBe('POST')
    const body = JSON.parse(init.body)
    expect(body).toMatchObject({
      name: 'Alex Rivera',
      email: 'alex@example.com',
      company: 'Rivera Rentals',
      phone: '+14155552671',
      topic: 'sales',
      locale: 'en',
      website: '',
    })
    const success = wrapper.get('[data-state="success"]')
    expect(success.text()).toContain('alex@example.com')
  })

  it('sends the Portuguese locale from /pt/contact', async () => {
    const wrapper = await mountAt(ContactForm, '/pt/contact')
    await fillAndSubmit(wrapper)
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).locale).toBe('pt')
  })

  it('sends the Spanish locale from /es/contact', async () => {
    const wrapper = await mountAt(ContactForm, '/es/contact')
    await fillAndSubmit(wrapper)
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).locale).toBe('es')
    expect(wrapper.get('[data-state="success"]').text()).toMatch(/Gracias/)
  })

  it('validates required fields on the client', async () => {
    const wrapper = await mountAt(ContactForm, '/contact')
    await fillAndSubmit(wrapper, { name: '', email: 'not-an-email', message: 'short' })
    expect(fetchMock).not.toHaveBeenCalled()
    expect(wrapper.findAll('.field__error').length).toBe(3)
  })

  it('shows the rate-limit message on 429', async () => {
    fetchMock.mockImplementation(() =>
      jsonResponse(429, { error: { code: 'rate_limited', message: 'Too many requests' } }),
    )
    const wrapper = await mountAt(ContactForm, '/contact')
    await fillAndSubmit(wrapper)
    expect(wrapper.get('[data-state="error"]').text()).toMatch(/several messages/)
    expect(wrapper.find('form').exists()).toBe(true)
  })

  it('shows a generic error on server or network failure', async () => {
    fetchMock.mockImplementation(() => Promise.reject(new Error('offline')))
    const wrapper = await mountAt(ContactForm, '/contact')
    await fillAndSubmit(wrapper)
    expect(wrapper.get('[data-state="error"]').text()).toMatch(/went wrong/)
  })

  it('shows the validation message on 400', async () => {
    fetchMock.mockImplementation(() =>
      jsonResponse(400, { error: { code: 'validation_error', message: 'Invalid body' } }),
    )
    const wrapper = await mountAt(ContactForm, '/contact')
    await fillAndSubmit(wrapper)
    expect(wrapper.get('[data-state="error"]').text()).toMatch(/check the highlighted fields/)
  })

  it('maps server field errors (400) to the fields and marks them invalid', async () => {
    fetchMock.mockImplementation(() =>
      jsonResponse(400, {
        error: {
          code: 'validation_error',
          message: 'Invalid body',
          fields: { email: 'Invalid email', company: 'Too long', unknown: 'x' },
        },
      }),
    )
    const wrapper = await mountAt(ContactForm, '/contact')
    await fillAndSubmit(wrapper)
    const email = wrapper.get('[name="email"]')
    expect(email.attributes('aria-invalid')).toBe('true')
    expect(wrapper.get('[name="company"]').attributes('aria-invalid')).toBe('true')
    const errors = wrapper.findAll('.field__error').map((e) => e.text())
    expect(errors).toEqual(['Please enter a valid email address.', 'Too long'])
    expect(wrapper.get('[data-state="error"]').text()).toMatch(/check the highlighted fields/)
  })
})
