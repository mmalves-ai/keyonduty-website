// Per-IP rate limit built on @fastify/rate-limit's createRateLimit, keyed on the trusted
// client IP (lib/ip.js), answering with the API error shape.
import { AppError } from './errors.js';
import { clientIp } from './ip.js';

/**
 * @param {import('fastify').FastifyInstance} app (with @fastify/rate-limit registered)
 * @param {{ max: number, timeWindow: string|number, message: string }} opts
 * @returns preHandler hook
 */
export function ipRateLimit(app, { max, timeWindow, message }) {
  const limiter = app.createRateLimit({ max, timeWindow, keyGenerator: (req) => clientIp(req) });
  return async function rateLimitHook(req, reply) {
    const res = await limiter(req);
    if (!res.isAllowed && res.isExceeded) {
      reply.header('retry-after', res.ttlInSeconds);
      throw new AppError(429, 'rate_limited', message);
    }
  };
}
