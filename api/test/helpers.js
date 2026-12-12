// Test harness: dedicated database (name must end in _test), "log" email provider, fixed clock.
import { buildApp } from '../src/app.js';
import { loadConfig, loadDotEnv } from '../src/config.js';
import { createDb } from '../src/db/knex.js';
import { createLogProvider } from '../src/providers/email/log.js';

loadDotEnv(); // DB credentials for local runs; the server's test-db.env provides them as env vars

export const SITE = 'https://site.test';
export const TEST_KEY = '00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff';
export const FIXED_NOW = new Date('2026-12-07T15:04:05.678Z');

const TABLES = ['sms_consents', 'contact_messages'];

function testDbName() {
  if (process.env.TEST_DB_NAME) return process.env.TEST_DB_NAME;
  if (process.env.DB_NAME?.endsWith('_test')) return process.env.DB_NAME;
  return 'vinci_kod_test';
}

export function testConfig(overrides = {}) {
  const config = loadConfig({
    ...process.env,
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DB_NAME: testDbName(),
    EMAIL_PROVIDER: 'log',
    TRUST_PROXY: 'loopback',
    SITE_URL: SITE,
    ENCRYPTION_KEY: TEST_KEY,
    IP_HASH_SALT: 'test-salt',
    MAIL_FROM: 'KeyOnDuty <no-reply@site.test>',
    CONTACT_INBOX: 'support@site.test',
    PRIVACY_INBOX: 'privacy@site.test',
    ...overrides,
  });
  if (!config.db.database.endsWith('_test')) {
    throw new Error(`Refusing to run tests against "${config.db.database}" (name must end with _test)`);
  }
  return config;
}

/** Builds an app on a clean test database. Call `ctx.close()` in `after`. */
export async function setup(overrides = {}, deps = {}) {
  const config = testConfig(overrides);
  const db = createDb(config.db);
  await db.migrate.latest();
  await resetDb(db);

  const email = deps.emailProvider || createLogProvider();
  const clock = { now: () => FIXED_NOW };
  const app = await buildApp(config, { db, emailProvider: email, clock, ...deps });
  await app.ready();

  return {
    app,
    db,
    config,
    email,
    async close() {
      await app.close();
      await db.destroy();
    },
  };
}

export async function resetDb(db) {
  for (const table of TABLES) await db.raw('TRUNCATE TABLE ??', [table]);
}

let ipCounter = 0;
/** A fresh client IP per call, so rate limits do not leak between tests. */
export function freshIp() {
  ipCounter += 1;
  return `10.${Math.floor(ipCounter / 250) % 250}.${ipCounter % 250}.7`;
}

export function validContact(overrides = {}) {
  return {
    name: 'Maria Silva',
    email: 'maria@example.com',
    company: 'Silva Rentals',
    phone: '(415) 555-0123',
    topic: 'sales',
    message: 'I would like to know how the plan works for my 12 rental units.',
    locale: 'en',
    website: '',
    ...overrides,
  };
}

export function validOptIn(overrides = {}) {
  return {
    phone: '(415) 555-0199',
    email: 'owner@example.com',
    consent: true,
    consentTextVersion: 'kod-sms-optin-v1',
    locale: 'en',
    pageUrl: 'https://site.test/sms-opt-in',
    ...overrides,
  };
}
