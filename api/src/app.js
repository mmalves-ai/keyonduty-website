// Fastify application factory. Dependencies can be injected (tests).
import Fastify from 'fastify';
import rateLimit from '@fastify/rate-limit';
import { createDb } from './db/knex.js';
import { registerErrorHandlers } from './lib/errors.js';
import { sameOriginGuard } from './lib/origin.js';
import { loggerOptions } from './logger.js';
import { createEmailProvider } from './providers/email/index.js';
import { createMailer } from './services/mailer.js';
import contactRoutes from './routes/contact.js';
import healthRoutes from './routes/health.js';
import smsRoutes from './routes/sms.js';

export const systemClock = { now: () => new Date() };

/**
 * @param {object} config result of loadConfig()
 * @param {{ db?: import('knex').Knex, emailProvider?: object, clock?: { now: () => Date } }} [deps]
 */
export async function buildApp(config, deps = {}) {
  const app = Fastify({
    logger: deps.logger === undefined ? loggerOptions(config.logLevel) : deps.logger,
    trustProxy: config.trustProxy,
    bodyLimit: 64 * 1024,
  });

  const db = deps.db || createDb(config.db);
  const ownsDb = !deps.db;
  const emailProvider = deps.emailProvider || createEmailProvider(config, app.log);
  const mailer = createMailer({ provider: emailProvider, from: config.mailFrom, logger: app.log });
  const clock = deps.clock || systemClock;

  app.decorate('ctx', { config, db, mailer, emailProvider, clock });
  app.addHook('onClose', async () => {
    if (ownsDb) await db.destroy();
  });

  registerErrorHandlers(app, { supportEmail: config.contactInbox });
  // JSON only: no form-urlencoded parser, so a cross-site page cannot post a "simple" form
  // (a cross-origin JSON POST needs a CORS preflight, which the API never grants).
  app.addHook('onRequest', sameOriginGuard(config));
  await app.register(rateLimit, { global: false });

  app.addHook('onSend', async (req, reply) => {
    reply.header('cache-control', 'no-store');
    reply.header('x-content-type-options', 'nosniff');
  });

  await app.register(
    async (api) => {
      await api.register(healthRoutes);
      await api.register(contactRoutes);
      await api.register(smsRoutes);
    },
    { prefix: '/api' },
  );

  return app;
}
