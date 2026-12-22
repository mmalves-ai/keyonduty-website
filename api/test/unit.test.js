import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { Writable } from 'node:stream';
import Fastify from 'fastify';
import pino from 'pino';
import { LOOPBACK } from '../src/config.js';
import { decrypt, encrypt, phoneHash } from '../src/lib/crypto.js';
import { clientIp, hashIp } from '../src/lib/ip.js';
import { maskEmail } from '../src/lib/mask.js';
import { toUsE164 } from '../src/lib/phone.js';
import { loggerOptions } from '../src/logger.js';
import { createMailer } from '../src/services/mailer.js';
import { readFileSync } from 'node:fs';
import { contactNotification, TOPICS } from '../src/services/emailTemplates.js';

const KEY = '00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff';
const OTHER_KEY = 'ff'.repeat(32);

describe('crypto (AES-256-GCM)', () => {
  test('round trip, random IV per call', () => {
    const a = encrypt(KEY, '+14155550123');
    const b = encrypt(KEY, '+14155550123');
    assert.notEqual(a, b);
    assert.match(a, /^v1:[\w-]+:[\w-]+:[\w-]+$/);
    assert.ok(!a.includes('4155550123'));
    assert.equal(decrypt(KEY, a), '+14155550123');
    assert.equal(decrypt(KEY, b), '+14155550123');
    assert.equal(encrypt(KEY, null), null);
    assert.equal(decrypt(KEY, null), null);
  });

  test('wrong key or tampered ciphertext throws', () => {
    const a = encrypt(KEY, '+14155550123');
    assert.throws(() => decrypt(OTHER_KEY, a));
    const parts = a.split(':');
    const ct = Buffer.from(parts[3], 'base64url');
    ct[0] ^= 1;
    parts[3] = ct.toString('base64url');
    assert.throws(() => decrypt(KEY, parts.join(':')));
    assert.throws(() => decrypt(KEY, 'v2:a:b:c'), /Unsupported/);
  });

  test('invalid key is refused', () => {
    assert.throws(() => encrypt('short', 'x'), /64 hex/);
  });

  test('phoneHash is deterministic, keyed and not the plain SHA of the number', () => {
    const h = phoneHash(KEY, '+14155550123');
    assert.match(h, /^[0-9a-f]{64}$/);
    assert.equal(h, phoneHash(KEY, '+14155550123'));
    assert.notEqual(h, phoneHash(OTHER_KEY, '+14155550123'));
    assert.notEqual(h, phoneHash(KEY, '+14155550124'));
  });
});

describe('phone normalisation (U.S. E.164)', () => {
  test('accepts common U.S. formats', () => {
    assert.equal(toUsE164('(415) 555-0123'), '+14155550123');
    assert.equal(toUsE164('415-555-0123'), '+14155550123');
    assert.equal(toUsE164('415.555.0123'), '+14155550123');
    assert.equal(toUsE164('1 415 555 0123'), '+14155550123');
    assert.equal(toUsE164('+1 415 555 0123'), '+14155550123');
    assert.equal(toUsE164('+14155550123'), '+14155550123');
  });

  test('rejects non-U.S. and invalid NANP numbers', () => {
    assert.equal(toUsE164('+55 11 98765-4321'), null);
    assert.equal(toUsE164('+44 20 7946 0958'), null);
    assert.equal(toUsE164('015 555 0123'), null);
    assert.equal(toUsE164('415 155 0123'), null);
    assert.equal(toUsE164('12345'), null);
    assert.equal(toUsE164('abc'), null);
    assert.equal(toUsE164(4155550123), null);
  });
});

describe('client IP trust (X-Forwarded-For only from loopback)', () => {
  async function ipApp(trustProxy) {
    const app = Fastify({ trustProxy });
    app.get('/ip', async (req) => ({ ip: clientIp(req) }));
    await app.ready();
    return app;
  }

  test('from loopback: the right-most X-Forwarded-For entry (the one Apache appended)', async () => {
    const app = await ipApp(LOOPBACK);
    let res = await app.inject({ url: '/ip', headers: { 'x-forwarded-for': '203.0.113.9' } });
    assert.equal(res.json().ip, '203.0.113.9');
    res = await app.inject({ url: '/ip', headers: { 'x-forwarded-for': '6.6.6.6, 203.0.113.9' } });
    assert.equal(res.json().ip, '203.0.113.9');
    res = await app.inject({ url: '/ip' });
    assert.equal(res.json().ip, '127.0.0.1');
    await app.close();
  });

  test('from a non-loopback peer: X-Forwarded-For is ignored', async () => {
    const app = await ipApp(LOOPBACK);
    const res = await app.inject({
      url: '/ip',
      remoteAddress: '198.51.100.20',
      headers: { 'x-forwarded-for': '203.0.113.9' },
    });
    assert.equal(res.json().ip, '198.51.100.20');
    await app.close();
  });

  test('CF-Connecting-IP and X-Real-IP are never read', async () => {
    const app = await ipApp(LOOPBACK);
    const res = await app.inject({
      url: '/ip',
      headers: { 'cf-connecting-ip': '6.6.6.6', 'x-real-ip': '7.7.7.7', 'x-forwarded-for': '203.0.113.9' },
    });
    assert.equal(res.json().ip, '203.0.113.9');
    await app.close();
  });

  test('hashIp is salted', () => {
    assert.match(hashIp('203.0.113.9', 's1'), /^[0-9a-f]{64}$/);
    assert.notEqual(hashIp('203.0.113.9', 's1'), hashIp('203.0.113.9', 's2'));
  });
});

describe('logs hold no PII', () => {
  function capture() {
    const lines = [];
    const stream = new Writable({
      write(chunk, _enc, done) {
        lines.push(String(chunk));
        done();
      },
    });
    return { logger: pino(loggerOptions('info'), stream), text: () => lines.join('') };
  }

  test('request logs carry neither the client IP nor the query string', () => {
    const { logger, text } = capture();
    const req = {
      method: 'GET',
      url: '/api/sms/consent-text?locale=es&x=secret-value',
      ip: '203.0.113.77',
      headers: { 'user-agent': 'node-test', 'x-forwarded-for': '203.0.113.77' },
    };
    logger.info({ req }, 'incoming request');
    const out = text();
    assert.ok(out.includes('/api/sms/consent-text'));
    assert.ok(!out.includes('203.0.113.77'), out);
    assert.ok(!out.includes('secret-value'), out);
  });

  test('emails and phones are masked; "email sent" logs the template, not the subject', async () => {
    const { logger, text } = capture();
    logger.info({ email: 'maria.silva@example.com', phone: '+14155550123' }, 'x');
    const provider = { send: async () => ({ messageId: 'm-1' }) };
    const mailer = createMailer({ provider, from: 'KOD <no-reply@site.test>', logger });
    const message = contactNotification({
      id: 1,
      data: {
        name: 'Maria Silva',
        email: 'maria@example.com',
        topic: 'sales',
        message: 'hello there friend',
        locale: 'en',
      },
    });
    await mailer.send({ to: 'maria@example.com', ...message });
    const out = text();
    assert.ok(!out.includes('maria.silva@example.com'), out);
    assert.ok(!out.includes('maria@example.com'), out);
    assert.ok(!out.includes('4155550123'), out);
    assert.ok(!out.includes('Maria Silva'), out);
    assert.ok(out.includes('contact.notification'));
    assert.equal(maskEmail('maria.silva@example.com'), 'm***@e***.com');
  });
});

describe('origin helpers', async () => {
  const { isSiteOrigin, sitePageUrl } = await import('../src/lib/origin.js');
  const prod = { env: 'production', siteUrl: 'https://keyonduty.com' };
  const dev = { env: 'development', siteUrl: 'http://localhost:5173' };

  test('isSiteOrigin: exact site origin in production; any localhost port in development', () => {
    assert.equal(isSiteOrigin('https://keyonduty.com', prod), true);
    assert.equal(isSiteOrigin('https://evil.example', prod), false);
    assert.equal(isSiteOrigin('http://localhost:4173', prod), false);
    assert.equal(isSiteOrigin(null, prod), false);
    assert.equal(isSiteOrigin('http://localhost:4173', dev), true);
    assert.equal(isSiteOrigin('https://evil.example', dev), false);
  });

  test('sitePageUrl keeps origin + path only, for the listed paths', () => {
    const paths = ['/sms-opt-in', '/es/sms-opt-in'];
    assert.equal(
      sitePageUrl('https://keyonduty.com/sms-opt-in?x=1#a', prod, paths),
      'https://keyonduty.com/sms-opt-in',
    );
    assert.equal(
      sitePageUrl('https://keyonduty.com/es/sms-opt-in/', prod, paths),
      'https://keyonduty.com/es/sms-opt-in',
    );
    assert.equal(sitePageUrl('https://keyonduty.com/', prod, paths), null);
    assert.equal(sitePageUrl('https://other.example/sms-opt-in', prod, paths), null);
    assert.equal(sitePageUrl('', prod, paths), null);
  });
});

describe('contact topics', () => {
  // The acknowledgement names the topic as the visitor saw it in the contact form.
  for (const locale of ['en', 'es', 'pt']) {
    test(`labels match the contact form (${locale})`, () => {
      const content = JSON.parse(
        readFileSync(new URL(`../../site/src/content/${locale}.json`, import.meta.url), 'utf8'),
      );
      const form = content.contact.form.topics;
      assert.deepEqual(Object.keys(TOPICS), Object.keys(form));
      for (const [key, labels] of Object.entries(TOPICS)) assert.equal(labels[locale], form[key], key);
    });
  }
});

describe('email subject hygiene', async () => {
  const { oneLine } = await import('../src/services/emailTemplates.js');
  test('control characters in the notification subject become spaces', () => {
    const { subject } = contactNotification({
      id: 1,
      data: {
        topic: 'sales',
        name: 'Maria\r\nBcc: x\u0000y',
        email: 'm@example.com',
        message: 'hi',
        locale: 'en',
      },
    });
    assert.equal(subject, '[KeyOnDuty contact] Pricing: Maria Bcc: x y');
    assert.equal(oneLine('\tA\nB '), 'A B');
  });
});
