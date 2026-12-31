import { describe, expect, it } from 'vitest'
import enMain from '../src/content/en.json'
import esMain from '../src/content/es.json'
import ptMain from '../src/content/pt.json'
import enLegal from '../src/content/legal/en.json'
import esLegal from '../src/content/legal/es.json'
import ptLegal from '../src/content/legal/pt.json'
import { collectStrings } from './helpers.js'
import { GLOBAL_PARAMS, interpolate } from '../src/i18n/index.js'
import { PLAN } from '../../shared/plans.js'

// Full copy tree per locale, as the site sees it on a legal route.
const en = { ...enMain, legal: { ...enMain.legal, ...enLegal } }
const es = { ...esMain, legal: { ...esMain.legal, ...esLegal } }
const pt = { ...ptMain, legal: { ...ptMain.legal, ...ptLegal } }

const A2P_PARAGRAPH =
  'We do not sell, rent or share mobile phone numbers, SMS opt-in data or consent with third parties or affiliates for marketing or promotional purposes. Text messaging originator opt-in data and consent will not be shared with any third parties, except service providers that deliver the messages on our behalf.'

/** Shape of a copy tree: object keys and array lengths, recursively. */
function shape(node) {
  if (Array.isArray(node)) return node.map(shape)
  if (node && typeof node === 'object') {
    return Object.fromEntries(
      Object.keys(node)
        .sort()
        .map((k) => [k, shape(node[k])]),
    )
  }
  return typeof node
}

const allStrings = [...collectStrings(en), ...collectStrings(es), ...collectStrings(pt)]

describe('copy files', () => {
  it('English, Spanish and Portuguese have the same keys and list lengths', () => {
    expect(shape(es)).toEqual(shape(en))
    expect(shape(pt)).toEqual(shape(en))
  })

  it('never says "pilot" / "piloto" in public copy (owner decision of 22 Dec 2026)', () => {
    for (const [key, value] of allStrings) expect(value, key).not.toMatch(/\bpilot|\bpiloto/i)
  })

  it('lists Portuguese wherever the site lists the languages it answers in', () => {
    const where = (tree) => [
      tree.meta.faq.description,
      tree.howItWorks.details[0].items.join(' '),
      tree.faq.more.find((q) => q.id === 'spanish').a,
      tree.legal.terms.sections[0].paragraphs[0],
    ]
    for (const text of where(en)) expect(text).toMatch(/Portuguese/)
    for (const text of where(es)) expect(text).toMatch(/portugués/)
    for (const text of where(pt)) expect(text).toMatch(/português/)
  })

  it('Portuguese legal pages keep the English-prevails notice', () => {
    expect(pt.legal.translationNotice).toMatch(/prevalece a versão em inglês/)
  })

  it('has no empty strings', () => {
    for (const [key, value] of allStrings) expect(value.trim(), key).not.toBe('')
  })

  it('uses only known {placeholders}', () => {
    const local = new Set(['date', 'year', 'email', 'phone', 'n'])
    for (const [key, value] of allStrings) {
      for (const [, name] of value.matchAll(/\{(\w+)\}/g)) {
        expect(name in GLOBAL_PARAMS || local.has(name), `${key}: {${name}}`).toBe(true)
      }
    }
  })

  it('never hard-codes the domain (mailboxes come from config)', () => {
    for (const [key, value] of allStrings) expect(value, key).not.toMatch(/keyonduty\.com/i)
  })

  it('has no TODO markers', () => {
    for (const [key, value] of allStrings) expect(value, key).not.toMatch(/TODO/)
  })
})

describe('A2P 10DLC wording', () => {
  it('English privacy policy contains the mobile-data paragraph verbatim', () => {
    const paragraphs = en.legal.privacy.sections.flatMap((s) => s.paragraphs || [])
    expect(paragraphs).toContain(A2P_PARAGRAPH)
  })

  it('Spanish privacy policy contains an accurate translation', () => {
    const text = es.legal.privacy.sections.flatMap((s) => s.paragraphs || []).join(' ')
    expect(text).toContain(
      'No vendemos, alquilamos ni compartimos números de teléfono móvil, datos de suscripción a SMS ni consentimientos con terceros o afiliados para fines de marketing o promocionales.',
    )
    expect(text).toContain(
      'excepto con los proveedores de servicios que entregan los mensajes en nuestro nombre',
    )
  })

  it('SMS terms cover every required item', () => {
    const text = collectStrings(en.legal.smsTerms)
      .map(([, v]) => v)
      .join(' ')
    for (const item of [
      'KeyOnDuty Alerts',
      'Message frequency varies.',
      'Msg & data rates may apply.',
      'Reply HELP for help, STOP to opt out.',
      'Carriers are not liable for delayed or undelivered messages.',
      '{supportEmail}',
      '{supportPhone}',
      '](/privacy)',
      'Reply STOP to opt out',
    ]) {
      expect(text).toContain(item)
    }
  })

  it('the opt-in is the app checkbox only: no website form, no confirmation by reply', () => {
    for (const tree of [en, es, pt]) {
      expect(tree.smsOptIn.form).toBeUndefined()
      expect(tree.smsOptIn.states).toBeUndefined()
      expect(tree.smsOptIn.checkbox.label).toBeTruthy()
      expect(tree.smsOptIn.checkbox.text).toMatch(/HELP/)
      expect(tree.smsOptIn.checkbox.text).toMatch(/STOP/)
      const all = [...collectStrings(tree.smsOptIn), ...collectStrings(tree.legal)]
        .map(([, v]) => v)
        .join(' ')
      expect(all).not.toMatch(
        /reply YES|responder YES|responda YES|text you once to confirm|una sola vez para confirmar/i,
      )
      expect(all).not.toMatch(/opt-in form|formulario de suscripci/i)
    }
  })

  it('interpolates the configured mailboxes', () => {
    expect(interpolate('{privacyEmail}')).toMatch(/^privacy@/)
    expect(interpolate('{supportEmail}')).toMatch(/^support@/)
  })
})

describe('scope: the site sells through the product app', () => {
  it('no "coming soon" or launch-alert wording is left in either language', () => {
    const PRELAUNCH =
      /coming soon|launching soon|launch alert|not available to buy|pr[oó]ximamente|se lanzar[aá]|lanzamiento|todav[ií]a no est[aá] disponible/i
    for (const [key, value] of allStrings) expect(value, key).not.toMatch(PRELAUNCH)
  })

  it('the CTAs are Get started, Log in, the live demo and Contact us', () => {
    expect(en.global.cta).toMatchObject({
      getStarted: 'Get started',
      login: 'Log in',
      demo: 'Try the live demo',
      contact: 'Contact us',
    })
    expect(es.global.cta).toMatchObject({
      getStarted: 'Comenzar',
      login: 'Iniciar sesión',
      demo: 'Pruebe la demo en vivo',
      contact: 'Contáctenos',
    })
    expect(pt.global.cta).toMatchObject({
      getStarted: 'Começar',
      login: 'Entrar',
      demo: 'Experimente a demonstração ao vivo',
      contact: 'Fale conosco',
    })
    expect(en.global.status).toBeUndefined()
    expect(en.global.cta.launchAlerts).toBeUndefined()
  })

  it('the FAQ explains how to get started with the app links, in every language', () => {
    for (const tree of [en, es, pt]) {
      const item = tree.shared.faq.find((q) => q.id === 'get-started')
      expect(item.a).toContain('({signupUrl})')
      expect(item.a).toContain('({loginUrl})')
      expect(item.a).toContain('({demoUrl})')
    }
  })

  it('no other purchase wording than the app CTAs (no "buy now", no demo booking)', () => {
    const FUNNEL =
      /buy now|start (your|a|my)?\s*(free )?trial|book a demo|call me now|try (it )?(free|now|today)|compre ahora|compra ahora/i
    for (const [key, value] of allStrings) expect(value, key).not.toMatch(FUNNEL)
  })

  it('"free trial" never appears anywhere (brief Part C item 10)', () => {
    for (const [key, value] of allStrings) {
      expect(value, key).not.toMatch(
        /free trial|prueba gratis|prueba gratuita|teste gr[aá]tis|avalia[cç][aã]o gratuita/i,
      )
    }
  })

  it('the FAQ answers the money-back question with the 14-day guarantee', () => {
    const item = en.faq.more.find((q) => q.id === 'money-back')
    expect(item.q).toBe('Can I get my money back?')
    expect(item.a).toContain('14-day money-back guarantee')
  })

  it('never states a launch date or month', () => {
    const MONTHS =
      /\b(January|February|March|April|May|June|July|August|September|October|November|December|Q[1-4]) (20\d\d)\b|\blaunch(es|ing)? (on|in) /i
    for (const [key, value] of collectStrings(enMain)) expect(value, key).not.toMatch(MONTHS)
  })

  it('legal pages carry the required topics', () => {
    const terms = collectStrings(en.legal.terms)
      .map(([, v]) => v)
      .join(' ')
    expect(terms.includes('{price}') || terms.includes(`USD ${PLAN.priceUsd}`)).toBe(true)
    for (const item of [
      '14 days',
      'first monthly payment',
      '{supportEmail}',
      'Cancel',
      'recorded',
      '/acceptable-use',
      'KeyOnDuty Alerts',
      'Delaware',
    ]) {
      expect(terms).toContain(item)
    }
    // The guarantee stays generic: no promise of a specific in-app refund button.
    expect(terms).not.toMatch(/Request refund/)
    const deletion = collectStrings(en.legal.dataDeletion)
      .map(([, v]) => v)
      .join(' ')
    expect(deletion).toContain('{privacyEmail}')
    expect(deletion).toContain('30 days')
  })

  it('SMS Terms privacy section repeats the full A2P paragraph (en, es and pt)', () => {
    const last = (tree) => tree.legal.smsTerms.sections.at(-1).paragraphs.join(' ')
    expect(last(en)).toContain(A2P_PARAGRAPH)
    expect(last(es)).toContain(
      'excepto con los proveedores de servicios que entregan los mensajes en nuestro nombre',
    )
    expect(last(pt)).toContain(
      'exceto com os prestadores de serviço que entregam as mensagens em nosso nome',
    )
  })

  it('the general sharing clause carves out SMS opt-in data', () => {
    for (const [tree, needle] of [
      [en, 'This does not apply to SMS opt-in data and consent'],
      [es, 'Esto no se aplica a datos de suscripción a SMS ni consentimientos'],
      [pt, 'Isso não se aplica aos dados de inscrição em SMS nem aos consentimentos'],
    ]) {
      const share = tree.legal.privacy.sections.find((s) =>
        (s.paragraphs || []).some((p) => /merger|fusión|fusão/.test(p)),
      )
      expect(share.paragraphs.join(' ')).toContain(needle)
    }
  })

  it('privacy policy covers the Meta tools, their cookies and the choices, in every language', () => {
    for (const tree of [en, es, pt]) {
      const text = tree.legal.privacy.sections
        .flatMap((s) => [...(s.paragraphs || []), ...(s.list || [])])
        .join('\n')
      for (const item of ['kod_consent', 'kod_attr', 'kod_cookie_choice', '_fbp', '_fbc', '_ga']) {
        expect(text).toContain(item)
      }
      for (const item of ['180', '90', '](#privacy-choices)', 'Do Not Sell or Share', 'SHA-256']) {
        expect(text).toContain(item)
      }
      // Statements that stopped being true on 31 Dec 2026.
      expect(text).not.toMatch(
        /does not (load the Meta Pixel|use advertising cookies)|no (carga el Píxel de Meta\.$|usa cookies publicitarias)|não (carrega o Pixel|usa cookies de publicidade)/m,
      )
      expect(JSON.stringify(tree.global.cookie)).toContain('Meta')
    }
    const policy = JSON.stringify(en.legal.privacy)
    expect(policy).toContain('We never send Meta phone numbers, SMS opt-in data or consent')
    // The button the policy names is the one in the notice.
    for (const tree of [en, es, pt]) {
      expect(JSON.stringify(tree.legal.privacy)).toContain(`\\"${tree.global.cookie.optOut}\\"`)
      expect(JSON.stringify(tree.legal.privacy)).toContain(`[${tree.global.footer.privacyChoices}]`)
    }
  })

  it('privacy policy covers business-customer account and billing data', () => {
    const section = en.legal.privacy.sections.find(
      (s) => s.h2 === 'Information about our business customers',
    )
    const text = section.list.join(' ')
    for (const item of ['payment processor', 'full card numbers']) {
      expect(text).toContain(item)
    }
  })

  it('pricing says taxes are extra (the customer is responsible: billing adds no tax)', () => {
    expect(en.pricing.details).toContain(
      'Prices are in USD and do not include taxes; you are responsible for any taxes that apply.',
    )
    expect(es.pricing.details).toContain(
      'Los precios están en USD y no incluyen impuestos; usted es responsable de los impuestos que correspondan.',
    )
    expect(pt.pricing.details).toContain(
      'Os preços estão em USD e não incluem impostos; você é responsável pelos impostos que se aplicarem.',
    )
  })

  it('pricing, the plan card and the FAQ mention the usage allowance and recharges (DECISIONS #25)', () => {
    for (const tree of [en, es, pt]) {
      const text = [
        ...tree.pricing.details,
        tree.shared.plans.note,
        tree.faq.more.find((q) => q.id === 'price').a,
      ].join(' ')
      expect(text).toMatch(/recharge|recarga/i)
      expect(text).toMatch(
        /emergencies are always handled|las emergencias siempre se atienden|as emergências sempre são atendidas/i,
      )
    }
    const terms = en.legal.terms.sections.find((s) => s.h2 === 'Usage allowance and recharges')
    expect(terms.paragraphs.join(' ')).toContain('Automatic recharge is on by default')
  })
})

describe('product model (KeyOnDuty, spec v1.5 B4.1)', () => {
  const TAGLINE = "Your rentals' maintenance line, answered day and night by call or text."
  // Updated from the spec wording to what the product does: routine requests are never sent to a
  // vendor (dispatch.js), and texts to the landlord need the KeyOnDuty Alerts opt-in.
  const SUMMARY =
    'Tenants call or text one number. The AI separates real emergencies from routine requests, tells callers to dial 911 first when lives are at risk, gets your own vendor on urgent problems and logs routine requests for business hours. You follow every request in the app.'
  const GOOD_TO_KNOW = [
    'KeyOnDuty is not an emergency service. In any situation involving fire, gas or risk to life, the AI tells the caller to call 911.',
    'The AI identifies itself as an assistant answering for your property. Calls are recorded and transcribed, and callers are told so.',
    'Vendors are yours: KeyOnDuty contacts them, it does not supply them or guarantee their work.',
    '14-day money-back guarantee. Cancel anytime from your account.',
  ]

  it('uses the spec tagline and summary', () => {
    expect(en.home.hero.h1).toBe(TAGLINE)
    expect(en.global.footer.tagline).toBe(TAGLINE)
    expect(en.meta.home.description).toContain('From USD {price}/month')
    expect(en.home.hero.sub).toBe(SUMMARY)
  })

  it('shows the four "Good to know" lines verbatim (Home/How it works) and in the FAQ', () => {
    expect(en.shared.compliance.map((c) => c.text)).toEqual(GOOD_TO_KNOW)
    const faq = [...en.shared.faq, ...en.faq.more].map((i) => i.a).join(' ')
    for (const line of GOOD_TO_KNOW.slice(0, 3)) expect(faq).toContain(line)
    expect(faq).toContain('14-day money-back guarantee on your first monthly payment')
  })

  it('lists the spec "What you get" items, the starting price and the doors note', () => {
    expect(en.home.whatYouGet.items).toEqual([
      'A maintenance line answered 24/7 by call and text',
      'Emergency triage with a 911-first script for life-safety situations',
      'Urgent jobs dispatched to your own vendors, by trade',
      'Updates in the app and by e-mail (and by text if you opt in), plus a log of every request',
      'An app you install on your phone from the browser, with notifications for every emergency',
      'A monthly usage allowance (shown as a % bar in the app)',
    ])
    expect(en.shared.plans.includes).toEqual(en.home.whatYouGet.items)
    expect(en.shared.plans.startingAt).toBe('Starting at')
    expect(PLAN.priceUsd).toBe(197)
    expect(PLAN.maxDoors).toBe(150)
    expect(interpolate(en.meta.pricing.description)).toContain('USD 197/month (up to 150 doors)')
  })

  it('labels the hero sample with the spec lines', () => {
    const lines = en.home.hero.sampleCard.lines.map((l) => `${l.title} · ${l.detail}`)
    expect(lines).toEqual([
      'Tenant call · Unit 4B · 2:14 AM',
      'AI answered · Water leak under the sink',
      'Plumber dispatched · You and the tenant were updated',
    ])
    expect(en.home.hero.sampleCard.lines[1].tag).toBe('Urgent')
  })

  it('has no wording from the template products (Lead-to-Call)', () => {
    const OLD =
      /contractor|\btrades\b|HVAC|roofing|booking a job|booked|visit fee|visit-fee|calendar|Lead Ads|Meta Lead|Facebook Login|\b60\b|\b347\b|\b597\b|receptionist|\{(standardPrice|proPrice|standardCalls|proCalls|proNumbers|cadenceHours)\}/i
    for (const [key, value] of collectStrings(enMain)) expect(value, key).not.toMatch(OLD)
  })

  it('never names retired product names or claims a free trial', () => {
    const BANNED = /DoorLine|Hal-AI|CounselDesk|SubProof|ClaimLift|SubShield|try free/i
    for (const [key, value] of collectStrings(enMain)) expect(value, key).not.toMatch(BANNED)
  })
})

describe('support line and keyword replies (14 Dec 2026)', () => {
  // The exact texts Twilio sends (Advanced Opt-Out), English only.
  const TWILIO = [
    "KeyOnDuty Alerts: you're unsubscribed and will get no more texts. Reply START to resubscribe.",
    "KeyOnDuty Alerts: you're subscribed to maintenance alerts. Msg frequency varies. Msg & data rates may apply. Reply HELP for help, STOP to opt out.",
    'KeyOnDuty Alerts: maintenance alerts for landlords and their tenants. Help: support@keyonduty.com or (786) 733-4236. Msg & data rates may apply. Reply STOP to opt out.',
  ]

  it('the support line is (786) 733-4236 with a tel:+17867334236 link', () => {
    expect(GLOBAL_PARAMS.supportPhone).toBe('(786) 733-4236')
    expect(GLOBAL_PARAMS.supportPhoneTel).toBe('tel:+17867334236')
  })

  it('/sms-opt-in and /sms-terms show the Twilio keyword replies verbatim, in both languages', () => {
    for (const list of [
      en.smsOptIn.samples,
      es.smsOptIn.samples,
      en.legal.smsTerms.sections.find((s) => s.h2 === 'Sample messages').list,
      es.legal.smsTerms.sections.find((s) => s.h2 === 'Mensajes de ejemplo').list,
    ]) {
      const text = interpolate(list.join('\n'))
      for (const reply of TWILIO) expect(text).toContain(`"${reply}"`)
    }
  })

  it('/contact and /sms-terms carry the support line wording; no sales wording', () => {
    expect(interpolate(en.contact.aside.phone)).toBe(
      'Support line: [(786) 733-4236](tel:+17867334236) (automated, 24/7). For maintenance emergencies call 911; tenants should call the number their landlord gave them.',
    )
    const support = en.legal.smsTerms.sections.find((s) => s.h2 === 'Support')
    expect(interpolate(support.phoneParagraph)).toBe(
      'For help, reply HELP, e-mail support@keyonduty.com or call [(786) 733-4236](tel:+17867334236).',
    )
    for (const [key, value] of allStrings) expect(value, key).not.toMatch(/call (our )?sales/i)
  })
})
