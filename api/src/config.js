// Central configuration, read once from environment variables (ARCHITECTURE.md section 4).
// Nothing in here is secret by itself; secrets only live in .env (never committed).
// The public domain is never hard-coded: it comes from SITE_URL.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const API_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const pkg = JSON.parse(readFileSync(path.join(API_ROOT, 'package.json'), 'utf8'));
export const VERSION = pkg.version;

export const EMAIL_PROVIDERS = ['log', 'ses'];

/**
 * Loads `api/.env` into process.env (without overriding variables already set),
 * so `node src/server.js` works the same under PM2 and in development.
 */
export function loadDotEnv(file = path.join(API_ROOT, '.env')) {
  if (existsSync(file)) process.loadEnvFile(file);
}

function int(value, fallback) {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
}

function list(value) {
  return String(value || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function stripSlash(url) {
  return String(url || '').replace(/\/+$/, '');
}

// Proxies whose X-Forwarded-For entry Fastify believes. The API listens on 127.0.0.1 behind
// Apache, so only the loopback hop is trusted and req.ip is the address Apache appended.
// "true" is read as loopback too: trusting every hop would make req.ip the left-most
// X-Forwarded-For entry, which any client can forge (rate limits, consent evidence).
export const LOOPBACK = ['127.0.0.1', '::1'];

export function parseTrustProxy(value) {
  if (value === undefined || value === '') return LOOPBACK;
  const v = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'on', 'loopback'].includes(v)) return LOOPBACK;
  if (['false', '0', 'no', 'off'].includes(v)) return false;
  if (/^\d+$/.test(v)) return Number.parseInt(v, 10); // hop count
  return list(value); // comma-separated list of trusted addresses / CIDRs
}

/** Domain part of an address, also inside "Name <user@domain>". Lower case; '' when absent. */
export function emailDomain(address) {
  const m = String(address || '').match(/@([^\s<>@"]+)>?\s*$/);
  return m ? m[1].toLowerCase() : '';
}

/** Registrable host of SITE_URL without a leading "www.". '' when SITE_URL is not a URL. */
export function siteDomain(siteUrl) {
  try {
    return new URL(siteUrl).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
}

/**
 * Production guard: when real email goes out (EMAIL_PROVIDER=ses), every address a visitor can
 * see (sender, Reply-To inbox) must be on the SITE_URL domain. Refuses to start otherwise, so a
 * temporary sender from another domain cannot reach go-live by accident.
 */
export function assertBrandSenders(config) {
  if (config.env !== 'production' || config.emailProvider !== 'ses') return;
  const domain = siteDomain(config.siteUrl);
  const wrong = [
    ['MAIL_FROM', config.mailFrom],
    ['CONTACT_INBOX', config.contactInbox],
    ['PRIVACY_INBOX', config.privacyInbox],
  ].filter(([, value]) => !domain || emailDomain(value) !== domain);
  if (wrong.length) {
    throw new Error(
      `${wrong.map(([k]) => k).join(', ')} must use @${domain || '<SITE_URL domain>'} in production ` +
        'with EMAIL_PROVIDER=ses (verify the domain in SES first)',
    );
  }
}

export function loadConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || 'development';
  const production = nodeEnv === 'production';
  const config = {
    env: nodeEnv,
    host: env.HOST || '127.0.0.1',
    port: int(env.PORT, 3032),
    logLevel: env.LOG_LEVEL || (nodeEnv === 'test' ? 'silent' : 'info'),
    trustProxy: parseTrustProxy(env.TRUST_PROXY),
    db: {
      host: env.DB_HOST || '127.0.0.1',
      port: int(env.DB_PORT, 3306),
      database: env.DB_NAME || 'vinci_kod',
      user: env.DB_USER || '',
      password: env.DB_PASSWORD || '',
    },
    siteUrl: stripSlash(env.SITE_URL || (production ? '' : 'http://localhost:5173')),
    encryptionKey: env.ENCRYPTION_KEY || '',
    ipHashSalt: env.IP_HASH_SALT || '',
    emailProvider: String(env.EMAIL_PROVIDER || 'log')
      .trim()
      .toLowerCase(),
    // Development defaults use the reserved .test TLD; production must set real values.
    mailFrom: env.MAIL_FROM || (production ? '' : 'KeyOnDuty <no-reply@localhost.test>'),
    contactInbox: env.CONTACT_INBOX || (production ? '' : 'support@localhost.test'),
    privacyInbox: env.PRIVACY_INBOX || env.CONTACT_INBOX || (production ? '' : 'privacy@localhost.test'),
    aws: {
      region: env.AWS_REGION || '',
      accessKeyId: env.AWS_ACCESS_KEY_ID || '',
      secretAccessKey: env.AWS_SECRET_ACCESS_KEY || '',
    },
    // Global cap on acknowledgement emails per rolling 24 hours (anti-abuse; messages are still stored).
    contactAckDailyMax: int(env.CONTACT_ACK_DAILY_MAX, 100),
    retention: {
      contactMonths: int(env.RETENTION_CONTACT_MONTHS, 24),
      smsConsentYears: int(env.RETENTION_SMS_CONSENT_YEARS, 5),
    },
  };

  const missing = [];
  if (!config.db.user) missing.push('DB_USER');
  if (!config.ipHashSalt) missing.push('IP_HASH_SALT');
  if (!config.encryptionKey) missing.push('ENCRYPTION_KEY');
  if (production) {
    if (!config.db.password) missing.push('DB_PASSWORD');
    if (!env.SITE_URL) missing.push('SITE_URL');
    if (!config.mailFrom) missing.push('MAIL_FROM');
    if (!config.contactInbox) missing.push('CONTACT_INBOX');
    if (!config.privacyInbox) missing.push('PRIVACY_INBOX');
    if (config.emailProvider === 'ses') {
      if (!config.aws.region) missing.push('AWS_REGION');
      if (!config.aws.accessKeyId) missing.push('AWS_ACCESS_KEY_ID');
      if (!config.aws.secretAccessKey) missing.push('AWS_SECRET_ACCESS_KEY');
    }
  }
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  if (!/^[0-9a-fA-F]{64}$/.test(config.encryptionKey)) {
    throw new Error('ENCRYPTION_KEY must be 64 hex characters (32 bytes), e.g. `openssl rand -hex 32`');
  }
  if (production && config.ipHashSalt.length < 16) {
    throw new Error('IP_HASH_SALT must be at least 16 characters in production');
  }
  if (!EMAIL_PROVIDERS.includes(config.emailProvider)) {
    throw new Error(`Unknown EMAIL_PROVIDER "${config.emailProvider}" (use ${EMAIL_PROVIDERS.join(' or ')})`);
  }
  try {
    new URL(config.siteUrl);
  } catch {
    throw new Error(`SITE_URL must be an absolute URL (got "${config.siteUrl}")`);
  }
  if (production && !config.siteUrl.startsWith('https://')) {
    throw new Error('SITE_URL must use https:// in production');
  }

  assertBrandSenders(config);
  return config;
}
