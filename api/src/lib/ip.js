// Client IP resolution and salted hashing.
import { createHash } from 'node:crypto';

/**
 * Client IP used for rate limits, contact ip_hash and SMS consent evidence.
 *
 * It is always Fastify's `req.ip`, which honours TRUST_PROXY (default: loopback only). The API
 * listens on 127.0.0.1 behind Apache, which passes the visitor IP in X-Forwarded-For. Fastify
 * reads X-Forwarded-For only when the connecting peer is trusted (loopback), and then takes the
 * right-most untrusted entry, the one Apache appended itself. A direct, non-loopback peer gets
 * its socket address, whatever headers it sends. Client headers are never read here.
 */
export function clientIp(req) {
  return req.ip || '';
}

/** Salted SHA-256 of an IP (contact messages keep only this, never the raw IP). */
export function hashIp(ip, salt) {
  return createHash('sha256')
    .update(`${salt}:${ip || ''}`)
    .digest('hex');
}

/** User agent, truncated to fit the column. Null when absent. */
export function userAgent(req, max = 500) {
  return String(req.headers['user-agent'] || '').slice(0, max) || null;
}
