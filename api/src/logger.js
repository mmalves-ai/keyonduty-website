// pino options shared by Fastify and standalone scripts.
// Structured JSON logs without PII: emails and phone numbers are masked, secrets redacted, and
// client IPs and query strings are never logged.
import { maskAny } from './lib/mask.js';

const SECRET_KEYS = new Set(['authorization', 'cookie', 'token', 'password']);

export function loggerOptions(level = 'info') {
  return {
    level,
    redact: {
      paths: [
        'email',
        '*.email',
        'phone',
        '*.phone',
        'to',
        '*.to',
        'replyTo',
        '*.replyTo',
        'req.headers.authorization',
        'req.headers.cookie',
        '*.token',
        'token',
      ],
      censor: (value, path) => {
        const key = String(path[path.length - 1]).toLowerCase();
        if (SECRET_KEYS.has(key)) return '[redacted]';
        if (key === 'phone') return '[redacted]';
        return maskAny(value);
      },
    },
    serializers: {
      req(req) {
        // No query string, no remoteAddress: behind the proxy req.ip is the visitor's raw IP.
        const url = String(req.url || '').split('?')[0];
        return { method: req.method, url };
      },
      // Provider errors (SES) may echo recipient addresses in their message.
      err(err) {
        if (!err || typeof err !== 'object') return err;
        const out = {
          type: err.name || err.constructor?.name,
          message: maskAny(String(err.message || '')),
          stack: maskAny(String(err.stack || '')),
        };
        if (err.code !== undefined) out.code = err.code;
        if (err.statusCode !== undefined) out.statusCode = err.statusCode;
        if (err.$metadata?.httpStatusCode !== undefined) out.httpStatusCode = err.$metadata.httpStatusCode;
        return out;
      },
    },
  };
}
