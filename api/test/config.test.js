import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { LOOPBACK, emailDomain, loadConfig, parseTrustProxy, siteDomain } from '../src/config.js';

const KEY = 'a'.repeat(64);

const dev = (extra = {}) => ({
  DB_USER: 'u',
  IP_HASH_SALT: 'salt',
  ENCRYPTION_KEY: KEY,
  ...extra,
});

const prod = (extra = {}) => ({
  NODE_ENV: 'production',
  DB_USER: 'kod',
  DB_PASSWORD: 'pw',
  DB_NAME: 'kod_site',
  DB_PORT: '3432',
  SITE_URL: 'https://keyonduty.example/',
  ENCRYPTION_KEY: KEY,
  IP_HASH_SALT: '0123456789abcdef',
  EMAIL_PROVIDER: 'ses',
  MAIL_FROM: 'KeyOnDuty <no-reply@keyonduty.example>',
  CONTACT_INBOX: 'support@keyonduty.example',
  PRIVACY_INBOX: 'privacy@keyonduty.example',
  AWS_REGION: 'us-east-1',
  AWS_ACCESS_KEY_ID: 'AKIA',
  AWS_SECRET_ACCESS_KEY: 'secret',
  ...extra,
});

describe('config', () => {
  test('development defaults', () => {
    const c = loadConfig(dev());
    assert.equal(c.env, 'development');
    assert.equal(c.host, '127.0.0.1');
    assert.equal(c.port, 3032);
    assert.equal(c.emailProvider, 'log');
    assert.deepEqual(c.trustProxy, LOOPBACK);
    assert.equal(c.db.database, 'vinci_kod');
    assert.equal(c.retention.contactMonths, 24);
  });

  test('required in every environment: DB_USER, IP_HASH_SALT, ENCRYPTION_KEY', () => {
    assert.throws(() => loadConfig({}), /DB_USER, IP_HASH_SALT, ENCRYPTION_KEY/);
  });

  test('ENCRYPTION_KEY must be 64 hex characters', () => {
    assert.throws(() => loadConfig(dev({ ENCRYPTION_KEY: 'abc' })), /64 hex/);
    assert.throws(() => loadConfig(dev({ ENCRYPTION_KEY: 'z'.repeat(64) })), /64 hex/);
  });

  test('unknown EMAIL_PROVIDER is refused', () => {
    assert.throws(() => loadConfig(dev({ EMAIL_PROVIDER: 'smtp' })), /Unknown EMAIL_PROVIDER/);
  });

  test('a valid production configuration loads; SITE_URL trailing slash removed', () => {
    const c = loadConfig(prod());
    assert.equal(c.siteUrl, 'https://keyonduty.example');
    assert.equal(c.db.port, 3432);
    assert.equal(c.emailProvider, 'ses');
  });

  test('production requires secrets, SITE_URL, senders and AWS credentials for ses', () => {
    assert.throws(
      () =>
        loadConfig(
          prod({
            DB_PASSWORD: '',
            SITE_URL: '',
            MAIL_FROM: '',
            CONTACT_INBOX: '',
            PRIVACY_INBOX: '',
            AWS_REGION: '',
            AWS_ACCESS_KEY_ID: '',
            AWS_SECRET_ACCESS_KEY: '',
          }),
        ),
      (err) => {
        for (const k of [
          'DB_PASSWORD',
          'SITE_URL',
          'MAIL_FROM',
          'CONTACT_INBOX',
          'PRIVACY_INBOX',
          'AWS_REGION',
          'AWS_ACCESS_KEY_ID',
          'AWS_SECRET_ACCESS_KEY',
        ]) {
          assert.ok(err.message.includes(k), `${k} not reported: ${err.message}`);
        }
        return true;
      },
    );
  });

  test('production refuses a short IP_HASH_SALT and a non-https SITE_URL', () => {
    assert.throws(() => loadConfig(prod({ IP_HASH_SALT: 'short' })), /IP_HASH_SALT/);
    assert.throws(() => loadConfig(prod({ SITE_URL: 'http://keyonduty.example' })), /https/);
  });

  test('production + ses: MAIL_FROM and inboxes must be on the SITE_URL domain', () => {
    assert.throws(
      () => loadConfig(prod({ MAIL_FROM: 'Someone <no-reply@other.example>' })),
      /MAIL_FROM must use @keyonduty\.example/,
    );
    assert.throws(
      () => loadConfig(prod({ CONTACT_INBOX: 'me@gmail.example', PRIVACY_INBOX: 'p@gmail.example' })),
      /CONTACT_INBOX, PRIVACY_INBOX must use/,
    );
    // www. on SITE_URL is the same domain.
    assert.ok(loadConfig(prod({ SITE_URL: 'https://www.keyonduty.example' })));
  });

  test('production + ses accepts the documented keyonduty.com values', () => {
    const c = loadConfig(
      prod({
        SITE_URL: 'https://keyonduty.com',
        MAIL_FROM: 'KeyOnDuty <no-reply@keyonduty.com>',
        CONTACT_INBOX: 'support@keyonduty.com',
        PRIVACY_INBOX: 'privacy@keyonduty.com',
        AWS_REGION: 'sa-east-1',
      }),
    );
    assert.equal(c.mailFrom, 'KeyOnDuty <no-reply@keyonduty.com>');
    assert.deepEqual(c.aws, { region: 'sa-east-1', accessKeyId: 'AKIA', secretAccessKey: 'secret' });
  });

  test('production with the log provider does not enforce sender domains or AWS keys', () => {
    const c = loadConfig(
      prod({ EMAIL_PROVIDER: 'log', MAIL_FROM: 'x <x@other.example>', AWS_ACCESS_KEY_ID: '' }),
    );
    assert.equal(c.emailProvider, 'log');
  });

  test('TRUST_PROXY parsing never trusts every hop', () => {
    assert.deepEqual(parseTrustProxy(undefined), LOOPBACK);
    assert.deepEqual(parseTrustProxy('loopback'), LOOPBACK);
    assert.deepEqual(parseTrustProxy('true'), LOOPBACK);
    assert.equal(parseTrustProxy('false'), false);
    assert.deepEqual(parseTrustProxy('1'), LOOPBACK); // "1" means yes, read as loopback
    assert.equal(parseTrustProxy('2'), 2);
    assert.deepEqual(parseTrustProxy('10.0.0.1, 10.0.0.2'), ['10.0.0.1', '10.0.0.2']);
  });

  test('domain helpers', () => {
    assert.equal(emailDomain('KeyOnDuty <no-reply@Example.COM>'), 'example.com');
    assert.equal(emailDomain('support@example.com'), 'example.com');
    assert.equal(emailDomain('nobody'), '');
    assert.equal(siteDomain('https://www.example.com/path'), 'example.com');
    assert.equal(siteDomain('not a url'), '');
  });
});
