# kod-site-api

Small API of the public KeyOnDuty website (Vinci Intelligence LLC). It serves only
the website's own forms: **contact messages** and **SMS opt-in consent records**. Since
14 Dec 2026 no page uses the SMS endpoints below (landlords opt in only with the checkbox in the
KeyOnDuty app; `/sms-opt-in` documents it and has no form). It has no product
features, no payments and no SMS sending (no SMS provider in this phase).

Node 24 (ESM), Fastify 5, Knex + mysql2 (MariaDB), zod, pino JSON logs without PII,
`@fastify/rate-limit`, Amazon SES v2. PM2 app `kod-site-api` on
`127.0.0.1:3032`, behind Apache (`/api/` reverse proxy, same origin as the site, no CORS).

## Run

```bash
cp .env.example .env     # fill in values (never commit .env)
npm ci
npm run migrate          # knex migrations in src/db/migrations
npm start                # or `npm run dev` (watch mode)
```

| Script                      | What it does                                                                                                                                                            |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm start` / `npm run dev` | start the API (dev: `node --watch`)                                                                                                                                     |
| `npm run migrate`           | apply pending migrations (`migrate:rollback`, `migrate:status`)                                                                                                         |
| `npm test`                  | `node --test` against the real test database (name must end in `_test`)                                                                                                 |
| `npm run lint`              | `eslint .` and `prettier --check .`                                                                                                                                     |
| `npm run ses:check`         | SES v2 `GetAccount` (read-only); `node scripts/ses-check.js --send-test TO` sends one test email                                                                        |
| `npm run retention`         | deletes contact messages older than `RETENTION_CONTACT_MONTHS` (24) and SMS consents revoked more than `RETENTION_SMS_CONSENT_YEARS` (5) years ago; run daily from cron |

`api/.env` is loaded automatically (variables already in the environment win).

### Tests

`npm test` builds the app with `buildApp(config, { db, emailProvider, clock })`: real MariaDB
test database, the in-memory `log` email provider and a fixed clock. The database is
`TEST_DB_NAME`, else `DB_NAME` when it ends in `_test`, else `vinci_kod_test`; the harness refuses
any name that does not end in `_test`. Locally: docker `kod-db` on `127.0.0.1:3432`, user
`vinci_kod`, databases `vinci_kod` (dev) and `vinci_kod_test` (tests).

## Environment

| Variable                                                   | Default / rule                                                                     |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `NODE_ENV`                                                 | `development` (`production` turns on the strict checks below)                      |
| `HOST`, `PORT`                                             | `127.0.0.1`, `3032`                                                                |
| `LOG_LEVEL`                                                | `info` (`silent` in tests)                                                         |
| `TRUST_PROXY`                                              | `loopback`: X-Forwarded-For is believed only from 127.0.0.1 / ::1                  |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`  | production: `127.0.0.1`, `3432`, `kod_site`                                        |
| `SITE_URL`                                                 | public origin; required (https) in production. Never hard-coded                    |
| `ENCRYPTION_KEY`                                           | required, 64 hex chars (`openssl rand -hex 32`): AES-256-GCM key for phone numbers |
| `IP_HASH_SALT`                                             | required (16+ chars in production): salt of `contact_messages.ip_hash`             |
| `EMAIL_PROVIDER`                                           | `log` (records in memory, sends nothing) or `ses`                                  |
| `MAIL_FROM`                                                | sender, e.g. `KeyOnDuty <no-reply@DOMAIN>`; required in production                 |
| `CONTACT_INBOX`                                            | receives contact notifications; Reply-To of acknowledgements                       |
| `PRIVACY_INBOX`                                            | receives `topic: "privacy"` notifications (falls back to `CONTACT_INBOX`)          |
| `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | required in production with `EMAIL_PROVIDER=ses`                                   |
| `RETENTION_CONTACT_MONTHS`                                 | `24`                                                                               |

Production refuses to start when a required variable is missing and, with `EMAIL_PROVIDER=ses`,
when `MAIL_FROM`, `CONTACT_INBOX` or `PRIVACY_INBOX` is not on the `SITE_URL` domain (`www.`
ignored): verify the domain in SES before switching to `ses`. Keep `ENCRYPTION_KEY` backed up:
without it the stored phone numbers cannot be read.

## API contract

All routes are under `/api`, JSON in and out. Other body types (including
`application/x-www-form-urlencoded`) get `415 unsupported_media_type`, so a third-party page cannot
post a cross-site "simple" form; a cross-origin JSON POST needs a CORS preflight, which the API never
grants. A POST whose `Origin` is not the `SITE_URL` origin, or whose `Sec-Fetch-Site` is not
`same-origin`, gets `403 forbidden_origin` (outside production any `localhost` port is accepted).
Every response carries `cache-control: no-store`. Errors:

```json
{
  "error": {
    "code": "validation_error",
    "message": "Please enter your name.",
    "fields": { "name": "Please enter your name." }
  }
}
```

Codes: `validation_error` (400, with `fields`), `bad_request` (400), `consent_text_outdated` (409),
`rate_limited` (429, with a `retry-after` header), `not_found` (404), `server_error` (500). Messages
are in English; the site may show its own localised text per `code` / field.

### `GET /api/health`

`200 { "status": "ok", "db": "ok", "email": "log" | "ses" }`;
`503 { "status": "error", "db": "error", "email": ... }` when the database is unreachable.

### `POST /api/contact`

```json
{
  "name": "Maria Silva",
  "email": "maria@example.com",
  "company": "Silva Rentals",
  "phone": "(415) 555-0123",
  "topic": "sales | support | privacy | partnership | other",
  "message": "10 to 3,000 characters",
  "locale": "en | es",
  "pageUrl": "https://DOMAIN/contact",
  "website": ""
}
```

- `company`, `phone`, `pageUrl` are optional (`pageUrl` falls back to the `Referer`). `phone`, when
  given, must be a U.S. number; it is stored as E.164. `name` 2-80 chars. `name` and `company` refuse
  control characters (CR/LF, tab, NUL...); in `message` CRLF becomes LF and control characters other
  than LF and tab are removed.
- `website` is the honeypot: when filled the answer is the same `201 { "ok": true }` but nothing is
  stored or sent.
- `201 { "ok": true, "eventId": "lead_<uuid>" }`: `eventId` (random, not stored) comes only with the
  topics `sales`, `partnership` and `other`; the site uses it as the id of the Meta Pixel "Lead"
  event, sent only if the visitor accepted cookies and without any form data. Stored in `contact_messages` (with a salted `ip_hash`, never the raw IP),
  then a notification goes to `CONTACT_INBOX` (`PRIVACY_INBOX` for `privacy`) with Reply-To = the
  sender, and an acknowledgement goes to the sender in `en` or `es` (plain text + simple branded
  HTML, footer with Vinci Intelligence LLC and its address). The address is unverified, so the
  acknowledgement contains no visitor-supplied text (generic greeting, topic label from the fixed
  list) and stops above `CONTACT_ACK_DAILY_MAX` (default 100) messages per rolling 24 hours; the
  message is still stored and the inbox still notified. An email failure is logged; the
  message stays stored and the visitor still gets 201.
- Rate limit: 5 per hour per client IP.

### `GET /api/sms/consent-text?locale=en|es`

`200 { "version": "sms-optin-v3", "text": "I agree to receive KeyOnDuty Alerts text messages ..." }`.
Unknown or missing locale: English. The single source of the wording is
`src/content/smsConsent.js`; a wording change must get a new version id.

### `POST /api/sms/opt-in`

```json
{
  "phone": "(415) 555-0199",
  "email": "owner@example.com",
  "consent": true,
  "consentTextVersion": "sms-optin-v3",
  "locale": "en | es",
  "pageUrl": "https://DOMAIN/sms-opt-in"
}
```

- `consent` must be `true` (also `"true"`, `"on"`, `"1"`); anything else is a 400
  with `fields.consent`. The checkbox on the page must be unchecked by default.
- `consentTextVersion` must be the current version, otherwise `409 consent_text_outdated` (with
  `version`): the page should reload the text and ask again.
- `phone`: U.S. number. `email` optional. `pageUrl` required: it must be `/sms-opt-in` or
  `/es/sms-opt-in` on the `SITE_URL` origin (else 400 with `fields.pageUrl`) and is stored without
  query string or fragment.
- `website` is the honeypot, as on the contact form.
- `201 { "ok": true }`: one row in `sms_consents` per opt-in: `phone_enc` (AES-256-GCM of the E.164
  number), `phone_hash` (HMAC-SHA256, for STOP / deletion lookups), `email`, `consent_text` (the
  exact text of that version and locale), `consent_text_version`, `consented_at` (UTC), `ip`,
  `user_agent`, `page_url`, `locale`, `revoked_at` (null), `confirmed_at` (null: set only once
  double opt-in exists; when SMS sending starts, only confirmed records count as consent). No SMS
  is sent.
- Rate limit: 5 per hour per client IP.

## Client IP

Apache passes the visitor IP as `X-Forwarded-For`. With `TRUST_PROXY=loopback`, Fastify reads that
header only when the connection comes from loopback, and uses the right-most entry (the one Apache
appended). Any other peer gets its socket address; `CF-Connecting-IP` and similar headers are never
read. The raw IP is stored only in `sms_consents.ip` (consent evidence); logs never contain IPs,
query strings, emails or phone numbers.

## Layout

```
src/server.js          entry point (PM2 kod-site-api)
src/app.js             buildApp(config, { db, emailProvider, clock })
src/config.js          env parsing + production checks
src/content/           smsConsent.js (consent text, en + es)
src/db/                knex.js, migrate.js, migrations/
src/lib/               errors, ip, crypto, phone, forms, rateLimit, mask, html
src/providers/email/   log, ses
src/routes/            health, contact, sms
src/services/          emailTemplates, mailer, retention
scripts/               ses-check.js, retention.js
test/                  node:test suites (real test database)
```
