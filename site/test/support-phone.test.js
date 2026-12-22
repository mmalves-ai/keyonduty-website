import { describe, expect, it } from 'vitest'
import Contact from '../src/pages/Contact.vue'
import LegalPage from '../src/pages/legal/LegalPage.vue'
import SiteFooter from '../src/components/SiteFooter.vue'
import { mountAt } from './helpers.js'

// U.S. automated support line, 14 Dec 2026 (website-support-phone v1.0).
const TEL = 'a[href="tel:+17867334236"]'

describe('support line', () => {
  it.each(['/contact', '/es/contact', '/pt/contact'])(
    '%s shows the tel: link under the e-mail',
    async (path) => {
      const wrapper = await mountAt(Contact, path)
      const items = wrapper.findAll('.contact__aside li')
      expect(items[0].text()).toMatch(/support@keyonduty\.com/)
      expect(items[1].get(TEL).text()).toBe('(786) 733-4236')
      expect(items[1].text()).toMatch(/911/)
    },
  )

  it.each([
    ['/sms-terms', 'For help, reply HELP, e-mail support@keyonduty.com or call (786) 733-4236.'],
    [
      '/es/sms-terms',
      'Para obtener ayuda, responda HELP o AYUDA, escriba a support@keyonduty.com o llame al (786) 733-4236.',
    ],
    [
      '/pt/sms-terms',
      'Para ajuda, responda HELP, escreva para support@keyonduty.com ou ligue para (786) 733-4236.',
    ],
  ])('%s has the help paragraph with the tel: link', async (path, text) => {
    const wrapper = await mountAt(LegalPage, path)
    expect(wrapper.text()).toContain(text)
    expect(wrapper.find(TEL).exists()).toBe(true)
    expect(wrapper.html()).not.toMatch(/TODO/)
  })

  it('the footer keeps the e-mail and no phone', async () => {
    const wrapper = await mountAt(SiteFooter, '/')
    expect(wrapper.find('a[href^="tel:"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('support@keyonduty.com')
  })
})

describe('Portuguese legal pages', () => {
  it('show the English-prevails notice and the date in Portuguese', async () => {
    const wrapper = await mountAt(LegalPage, '/pt/privacy')
    expect(wrapper.text()).toContain('Política de Privacidade')
    expect(wrapper.text()).toContain('prevalece a versão em inglês')
    expect(wrapper.text()).toMatch(/Última atualização: \d{1,2} de dezembro de 2026/)
  })
})
