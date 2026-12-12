import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { SMS_CONSENT_TEXTS, SMS_CONSENT_VERSION, consentText } from '../src/content/smsConsent.js';
import { decrypt, phoneHash } from '../src/lib/crypto.js';
import { FIXED_NOW, TEST_KEY, freshIp, resetDb, setup, validOptIn } from './helpers.js';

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

  test('opt-in stores the exact record: encrypted phone, hash, text, version, time, IP, UA, URL', async () => {
    const ip = freshIp();
    const res = await post(validOptIn(), ip);
    assert.equal(res.statusCode, 201);
    assert.deepEqual(res.json(), { ok: true });

    const rows = await ctx.db('sms_consents');
    assert.equal(rows.length, 1);
    const row = rows[0];
    assert.deepEqual(Object.keys(row).sort(), [
      'confirmed_at',
      'consent_text',
      'consent_text_version',
      'consented_at',
      'email',
      'id',
      'ip',
      'locale',
      'page_url',
      'phone_enc',
      'phone_hash',
      'revoked_at',
      'user_agent',
    ]);
    assert.ok(!row.phone_enc.includes('4155550199'));
    assert.match(row.phone_enc, /^v1:/);
    assert.equal(decrypt(TEST_KEY, row.phone_enc), '+14155550199');
    assert.equal(row.phone_hash, phoneHash(TEST_KEY, '+14155550199'));
    assert.match(row.phone_hash, /^[0-9a-f]{64}$/);
    assert.equal(row.email, 'owner@example.com');
    assert.equal(row.consent_text, SMS_CONSENT_TEXTS['kod-sms-optin-v1'].en);
    assert.equal(row.consent_text_version, 'kod-sms-optin-v1');
    assert.equal(row.consented_at.toISOString(), FIXED_NOW.toISOString());
    assert.equal(row.ip, ip);
    assert.equal(row.user_agent, 'node-test UA');
    assert.equal(row.page_url, 'https://site.test/sms-opt-in');
    assert.equal(row.locale, 'en');
    assert.equal(row.revoked_at, null);
    assert.equal(row.confirmed_at, null);

    // Same number, same hash: records can be found for STOP / deletion requests.
    await post(validOptIn({ phone: '+1 415 555 0199', email: '', locale: 'es' }));
    const all = await ctx.db('sms_consents').orderBy('id');
    assert.equal(all.length, 2);
    assert.equal(all[1].phone_hash, row.phone_hash);
    assert.equal(all[1].email, null);
    assert.equal(all[1].consent_text, SMS_CONSENT_TEXTS['kod-sms-optin-v1'].es);
    assert.equal(all[1].locale, 'es');
  });

  test('consent false or missing is rejected and nothing is stored', async () => {
    for (const consent of [false, 'false', undefined, '', 'yes-please']) {
      const res = await post(validOptIn({ consent }));
      assert.equal(res.statusCode, 400, `consent=${consent}`);
      assert.equal(res.json().error.code, 'validation_error');
      assert.ok(res.json().error.fields.consent);
    }
    assert.equal((await ctx.db('sms_consents')).length, 0);
  });

  test('form-encoded posts are refused with 415 (JSON only: no cross-site simple form posts)', async () => {
    const form = new URLSearchParams({ ...validOptIn(), consent: 'on' }).toString();
    const res = await post(form, freshIp(), { 'content-type': 'application/x-www-form-urlencoded' });
    assert.equal(res.statusCode, 415);
    assert.equal(res.json().error.code, 'unsupported_media_type');
    assert.equal((await ctx.db('sms_consents')).length, 0);
  });

  test('cross-site requests are refused with 403 forbidden_origin', async () => {
    for (const headers of [
      { origin: 'https://evil.example' },
      { 'sec-fetch-site': 'cross-site' },
      { 'sec-fetch-site': 'same-site' },
      { origin: 'null' },
    ]) {
      const res = await post(validOptIn(), freshIp(), headers);
      assert.equal(res.statusCode, 403, JSON.stringify(headers));
      assert.equal(res.json().error.code, 'forbidden_origin');
    }
    assert.equal((await ctx.db('sms_consents')).length, 0);
    const ok = await post(validOptIn(), freshIp(), {
      origin: 'https://site.test',
      'sec-fetch-site': 'same-origin',
    });
    assert.equal(ok.statusCode, 201);
  });

  test('pageUrl must be the opt-in page on SITE_URL; query and fragment are dropped', async () => {
    for (const pageUrl of [
      'https://evil.example/sms-opt-in',
      'https://site.test/contact',
      'https://site.test.evil.example/sms-opt-in',
      'http://site.test/sms-opt-in',
      'not a url',
      'javascript:alert(1)',
    ]) {
      const res = await post(validOptIn({ pageUrl }));
      assert.equal(res.statusCode, 400, pageUrl);
      assert.ok(res.json().error.fields.pageUrl, pageUrl);
    }
    assert.equal((await ctx.db('sms_consents')).length, 0);

    assert.equal(
      (await post(validOptIn({ pageUrl: 'https://site.test/es/sms-opt-in/?utm=x#form' }))).statusCode,
      201,
    );
    const [row] = await ctx.db('sms_consents');
    assert.equal(row.page_url, 'https://site.test/es/sms-opt-in');
  });

  test('honeypot filled: 201, nothing stored', async () => {
    const res = await post(validOptIn({ website: 'http://spam.example' }));
    assert.equal(res.statusCode, 201);
    assert.deepEqual(res.json(), { ok: true });
    assert.equal((await ctx.db('sms_consents')).length, 0);
  });

  test('invalid phone, email or missing pageUrl: 400 with fields', async () => {
    const res = await post(validOptIn({ phone: '+44 20 7946 0958', email: 'nope', pageUrl: '' }));
    assert.equal(res.statusCode, 400);
    const { fields } = res.json().error;
    assert.ok(fields.phone);
    assert.ok(fields.email);
    assert.ok(fields.pageUrl);
    assert.equal((await ctx.db('sms_consents')).length, 0);
  });

  test('an outdated consent text version is refused with 409', async () => {
    const res = await post(validOptIn({ consentTextVersion: 'sms-optin-v3' }));
    assert.equal(res.statusCode, 409);
    assert.equal(res.json().error.version, 'kod-sms-optin-v1');
    assert.equal(res.json().error.code, 'consent_text_outdated');
    assert.equal((await ctx.db('sms_consents')).length, 0);
  });

  test('rate limit: 5 per IP per hour', async () => {
    const ip = freshIp();
    for (let i = 0; i < 5; i += 1) {
      assert.equal((await post(validOptIn(), ip)).statusCode, 201);
    }
    const res = await post(validOptIn(), ip);
    assert.equal(res.statusCode, 429);
    assert.equal(res.json().error.code, 'rate_limited');
  });
});
