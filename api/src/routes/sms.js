// SMS opt-in (A2P 10DLC evidence). This phase stores consent only and sends no SMS.
//   GET  /api/sms/consent-text?locale=en|es -> { version, text }
//   POST /api/sms/opt-in                    -> 410 opt_in_in_app (closed 2026-12-14: opt-in is in the app)
import { z } from 'zod';
import { SMS_CONSENT_VERSION, consentText } from '../content/smsConsent.js';
import { AppError, parseOrThrow } from '../lib/errors.js';
import { honeypotFilled, isTrue, locale, optionalText, pickLocale } from '../lib/forms.js';
import { encrypt, phoneHash } from '../lib/crypto.js';
import { clientIp, userAgent } from '../lib/ip.js';
import { sitePageUrl } from '../lib/origin.js';
import { toUsE164 } from '../lib/phone.js';
import { ipRateLimit } from '../lib/rateLimit.js';

/** Website opt-in is closed: landlords opt in with the checkbox in the app (owner, 2026-12-14). */
const WEB_OPT_IN_OPEN = false;

export const OPT_IN_RATE_LIMIT = { max: 5, timeWindow: '1 hour' };

const MESSAGES = {
  phone: 'Please enter a valid U.S. mobile number.',
  email: 'Please enter a valid email address.',
  consent: 'Please check the box to agree to receive text messages.',
  version: 'Missing consent text version.',
  pageUrl: 'Missing or invalid page URL.',
};

/** Pages that host the opt-in form; the stored page URL must be one of them on SITE_URL. */
export const OPT_IN_PATHS = ['/sms-opt-in', '/es/sms-opt-in'];

export const optInSchema = (config) =>
  z.object({
    phone: z
      .string({ error: MESSAGES.phone })
      .trim()
      .refine((v) => toUsE164(v) !== null, MESSAGES.phone),
    email: optionalText(254, MESSAGES.email).pipe(z.email(MESSAGES.email).optional()),
    // Only an explicit true counts: false, missing or anything else is not consent.
    consent: z.preprocess(isTrue, z.literal(true, { error: MESSAGES.consent })),
    consentTextVersion: z.string({ error: MESSAGES.version }).trim().min(1, MESSAGES.version).max(32),
    locale,
    // Consent evidence: the URL where consent was captured, checked against the site itself
    // and stored without query string or fragment.
    pageUrl: z
      .string({ error: MESSAGES.pageUrl })
      .trim()
      .max(500, MESSAGES.pageUrl)
      .transform((v, ctx) => {
        const url = sitePageUrl(v, config, OPT_IN_PATHS);
        if (!url) {
          ctx.addIssue({ code: 'custom', message: MESSAGES.pageUrl });
          return z.NEVER;
        }
        return url;
      }),
  });

export default async function smsRoutes(app) {
  const { config, db, clock } = app.ctx;

  app.get('/sms/consent-text', async (req) => {
    const lang = pickLocale(req.query?.locale);
    return { version: SMS_CONSENT_VERSION, text: consentText(lang) };
  });

  const rateLimit = ipRateLimit(app, {
    ...OPT_IN_RATE_LIMIT,
    message: `Too many opt-in attempts in a short time. Please try again later or email ${config.contactInbox}.`,
  });

  const schema = optInSchema(config);

  app.post('/sms/opt-in', { preHandler: rateLimit }, async (req, reply) => {
    // Closed (owner decision 2026-12-14): landlords opt in ONLY with the checkbox inside the
    // KeyOnDuty app. Kept as code for the history of stored records; nothing new is stored.
    if (!WEB_OPT_IN_OPEN) {
      throw new AppError(410, 'opt_in_in_app', 'Text alerts are turned on inside the KeyOnDuty app.');
    }
    // Bots get the same success answer, but nothing is stored.
    if (honeypotFilled(req.body)) {
      req.log.info({ reason: 'honeypot' }, 'sms opt-in dropped');
      return reply.code(201).send({ ok: true });
    }

    const data = parseOrThrow(schema, req.body);

    // The visitor must have seen the current text: the record stores exactly that text.
    if (data.consentTextVersion !== SMS_CONSENT_VERSION) {
      throw new AppError(
        409,
        'consent_text_outdated',
        'The consent text has changed. Please reload the page and try again.',
        { version: SMS_CONSENT_VERSION },
      );
    }

    const e164 = toUsE164(data.phone);
    const [id] = await db('sms_consents').insert({
      phone_enc: encrypt(config.encryptionKey, e164),
      phone_hash: phoneHash(config.encryptionKey, e164),
      email: data.email || null,
      consent_text: consentText(data.locale, SMS_CONSENT_VERSION),
      consent_text_version: SMS_CONSENT_VERSION,
      consented_at: clock.now(),
      ip: clientIp(req).slice(0, 45),
      user_agent: userAgent(req),
      page_url: data.pageUrl,
      locale: data.locale,
    });
    req.log.info({ id, version: SMS_CONSENT_VERSION, locale: data.locale }, 'sms consent stored');

    return reply.code(201).send({ ok: true });
  });
}
