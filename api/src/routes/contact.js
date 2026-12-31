// POST /api/contact: stores the message, notifies the inbox and acknowledges the sender.
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { parseOrThrow } from '../lib/errors.js';
import { cleanMultiline, honeypotFilled, isSingleLine, locale, optionalText } from '../lib/forms.js';
import { clientIp, hashIp, userAgent } from '../lib/ip.js';
import { toUsE164 } from '../lib/phone.js';
import { ipRateLimit } from '../lib/rateLimit.js';
import { TOPICS, contactAcknowledgement, contactNotification } from '../services/emailTemplates.js';

export const CONTACT_RATE_LIMIT = { max: 5, timeWindow: '1 hour' };

// Topics whose answer carries an event id for the website's "Lead" event. Product questions (which
// tenants may send) and privacy requests never have one.
export const LEAD_TOPICS = ['sales', 'partnership', 'other'];

const MESSAGES = {
  name: 'Please enter your name.',
  email: 'Please enter a valid email address.',
  company: 'Please keep the company name under 120 characters.',
  companyChars: 'Please enter the company name on a single line.',
  phone: 'Please enter a valid U.S. phone number.',
  topic: 'Please choose a topic.',
  messageShort: 'Please tell us a little more (at least 10 characters).',
  messageLong: 'Please keep your message under 3,000 characters.',
  pageUrl: 'Invalid page URL.',
};

export const contactSchema = z.object({
  name: z
    .string({ error: MESSAGES.name })
    .trim()
    .min(2, MESSAGES.name)
    .max(80, MESSAGES.name)
    .refine(isSingleLine, MESSAGES.name),
  email: z.string({ error: MESSAGES.email }).trim().max(254, MESSAGES.email).pipe(z.email(MESSAGES.email)),
  company: optionalText(120, MESSAGES.company).refine(isSingleLine, MESSAGES.companyChars),
  phone: optionalText(30, MESSAGES.phone).refine(
    (v) => v === undefined || toUsE164(v) !== null,
    MESSAGES.phone,
  ),
  topic: z.enum(Object.keys(TOPICS), { error: MESSAGES.topic }),
  message: z.preprocess(
    cleanMultiline,
    z
      .string({ error: MESSAGES.messageShort })
      .trim()
      .min(10, MESSAGES.messageShort)
      .max(3000, MESSAGES.messageLong),
  ),
  locale,
  pageUrl: optionalText(500, MESSAGES.pageUrl),
});

/** True while fewer than `max` contact messages were stored in the last 24 hours (this one included). */
export async function underDailyAckCap(db, clock, max) {
  const since = new Date(clock.now().getTime() - 24 * 60 * 60 * 1000);
  const [{ n }] = await db('contact_messages').where('created_at', '>', since).count({ n: '*' });
  return Number(n) <= max;
}

export default async function contactRoutes(app) {
  const { config, db, mailer, clock } = app.ctx;

  const rateLimit = ipRateLimit(app, {
    ...CONTACT_RATE_LIMIT,
    message: `You've sent several messages in a short time. Please try again later or email ${config.contactInbox}.`,
  });

  app.post('/contact', { preHandler: rateLimit }, async (req, reply) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};

    // Bots get the same success answer, but nothing is stored or sent.
    if (honeypotFilled(body)) {
      req.log.info({ reason: 'honeypot' }, 'contact submission dropped');
      return reply.code(201).send({ ok: true });
    }

    const data = parseOrThrow(contactSchema, body);
    const phone = data.phone ? toUsE164(data.phone) : null;
    const pageUrl = data.pageUrl || String(req.headers.referer || '').slice(0, 500) || null;

    const [id] = await db('contact_messages').insert({
      name: data.name,
      email: data.email,
      company: data.company || null,
      phone,
      topic: data.topic,
      message: data.message,
      locale: data.locale,
      page_url: pageUrl,
      ip_hash: hashIp(clientIp(req), config.ipHashSalt),
      user_agent: userAgent(req),
      created_at: clock.now(),
    });
    req.log.info({ id, topic: data.topic, locale: data.locale }, 'contact message stored');

    // Privacy requests go to the privacy inbox; everything else to the contact inbox.
    const inbox = data.topic === 'privacy' ? config.privacyInbox : config.contactInbox;
    const notification = contactNotification({ id, data: { ...data, phone, pageUrl } });
    const acknowledgement = contactAcknowledgement({
      topic: data.topic,
      locale: data.locale,
      siteUrl: config.siteUrl,
    });

    // The acknowledgement goes to an unverified address: a global daily cap keeps a flood of
    // submissions (rotating IPs) from turning the sending domain into a mail cannon. Above the
    // cap the message is still stored and the inbox still notified.
    const sendAck = await underDailyAckCap(db, clock, config.contactAckDailyMax);
    if (!sendAck)
      req.log.warn({ id, max: config.contactAckDailyMax }, 'contact acknowledgement skipped: daily cap');

    // The message is already stored: an email failure is logged, not shown to the visitor.
    const results = await Promise.allSettled([
      mailer.send({ to: inbox, replyTo: data.email, ...notification }),
      ...(sendAck ? [mailer.send({ to: data.email, replyTo: config.contactInbox, ...acknowledgement })] : []),
    ]);
    results.forEach((r, i) => {
      if (r.status === 'rejected') {
        req.log.error(
          { err: r.reason, id, template: i === 0 ? notification.template : acknowledgement.template },
          'contact email failed',
        );
      }
    });

    // Random and stored nowhere: it only identifies the browser event of this submission.
    const lead = LEAD_TOPICS.includes(data.topic) ? { eventId: `lead_${randomUUID()}` } : {};
    return reply.code(201).send({ ok: true, ...lead });
  });
}
