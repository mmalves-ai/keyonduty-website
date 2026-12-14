import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { SMS_CONSENT_TEXTS, SMS_CONSENT_VERSION, consentText } from '../src/content/smsConsent.js';
import { freshIp, resetDb, setup, validOptIn } from './helpers.js';

describe('SMS consent text (single source)', () => {
  test('en and es mention every required A2P element', () => {
    const en = SMS_CONSENT_TEXTS[SMS_CONSENT_VERSION].en;
    assert.equal(SMS_CONSENT_VERSION, 'kod-sms-optin-v1');
    for (const part of [
      'KeyOnDuty Alerts',
      'Vinci Intelligence LLC',
      'landlords and property managers',
      'new maintenance request',
      'emergency request',
      'vendor update',
      'daily summary',
      'Message frequency varies',
      'Msg & data rates may apply',
      'Reply HELP for help, STOP to opt out',
      'Consent is not a condition of purchase',
      'SMS Terms',
      'Privacy Policy',
    ]) {
      assert.ok(en.includes(part), `en text misses "${part}"`);
    }
    const es = SMS_CONSENT_TEXTS[SMS_CONSENT_VERSION].es;
    for (const part of [
      'KeyOnDuty Alerts',
      'Vinci Intelligence LLC',
      'solicitudes de mantenimiento',
      'Responda HELP para obtener ayuda o STOP para darse de baja',
      'condición de compra',
      'Términos de SMS',
      'Política de Privacidad',
    ]) {
      assert.ok(es.includes(part), `es text misses "${part}"`);
    }
    assert.ok(!/\b(Responde|darte|Consulta|tu|te)\b/.test(es), 'no informal forms in es');
    assert.ok(!/\b(lead|booking|calendar|visit fee|contractor)/i.test(en), 'no Lead-to-Call wording');
    assert.ok(!/TO[D]O/i.test(en + es)); // no placeholder text
  });

  test('current version is served by default; unknown versions return null', () => {
    assert.deepEqual(Object.keys(SMS_CONSENT_TEXTS[SMS_CONSENT_VERSION]).sort(), ['en', 'es']);
    assert.equal(consentText('en'), SMS_CONSENT_TEXTS[SMS_CONSENT_VERSION].en);
    assert.equal(consentText('es'), SMS_CONSENT_TEXTS[SMS_CONSENT_VERSION].es);
    assert.equal(consentText('fr'), SMS_CONSENT_TEXTS[SMS_CONSENT_VERSION].en);
    assert.equal(consentText('en', 'sms-optin-v3'), null);
  });
});

describe('/api/sms', () => {
  let ctx;
  before(async () => {
    ctx = await setup();
  });
  after(async () => ctx.close());
  beforeEach(async () => resetDb(ctx.db));

  const post = (payload, ip = freshIp(), headers = {}) =>
    ctx.app.inject({
      method: 'POST',
      url: '/api/sms/opt-in',
      headers: { 'x-forwarded-for': ip, 'user-agent': 'node-test UA', ...headers },
      payload,
    });

  test('GET consent-text returns { version, text } per locale, English by default', async () => {
    for (const [query, lang] of [
      ['?locale=en', 'en'],
      ['?locale=es', 'es'],
      ['?locale=fr', 'en'],
      ['', 'en'],
    ]) {
      const res = await ctx.app.inject({ method: 'GET', url: `/api/sms/consent-text${query}` });
      assert.equal(res.statusCode, 200);
      assert.deepEqual(res.json(), { version: 'kod-sms-optin-v1', text: consentText(lang) });
      assert.equal(res.headers['cache-control'], 'no-store');
    }
  });

  test('opt-in on the website is closed (owner, 2026-12-14): 410, nothing stored', async () => {
    const res = await post(validOptIn());
    assert.equal(res.statusCode, 410);
    assert.equal(res.json().error.code, 'opt_in_in_app');
    assert.equal((await ctx.db('sms_consents')).length, 0);
  });
});
