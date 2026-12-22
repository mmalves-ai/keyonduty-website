import { afterEach, describe, expect, it, vi } from 'vitest'
import SmsOptIn from '../src/pages/SmsOptIn.vue'
import en from '../src/content/en.json'
import es from '../src/content/es.json'
import pt from '../src/content/pt.json'
import { mountAt } from './helpers.js'

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

// Owner decision of 14 Dec 2026: landlords and managers opt in only with the app checkbox.
describe('SMS opt-in page', () => {
  it('has no form, no input and never calls the API', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const wrapper = await mountAt(SmsOptIn, '/sms-opt-in')
    expect(wrapper.find('form').exists()).toBe(false)
    expect(wrapper.find('input').exists()).toBe(false)
    expect(wrapper.find('button').exists()).toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([
    ['/sms-opt-in', en],
    ['/es/sms-opt-in', es],
    ['/pt/sms-opt-in', pt],
  ])('%s shows the app checkbox label and text verbatim', async (path, copy) => {
    const wrapper = await mountAt(SmsOptIn, path)
    const box = wrapper.get('[data-test="sms-app-checkbox"]')
    expect(box.text()).toContain(copy.smsOptIn.checkbox.label)
    expect(box.text()).toContain(copy.smsOptIn.checkbox.text)
    expect(wrapper.text()).not.toMatch(/\bYES\b/)
  })

  it('keeps the program details, samples and the tenants link', async () => {
    const wrapper = await mountAt(SmsOptIn, '/sms-opt-in')
    expect(wrapper.text()).toContain('Reply HELP for help, STOP to opt out.')
    expect(wrapper.text()).toContain('Consent is not a condition of purchase.')
    expect(wrapper.findAll('.sms__samples li')).toHaveLength(en.smsOptIn.samples.length)
    expect(wrapper.html()).toMatch(/tenants/)
  })
})
