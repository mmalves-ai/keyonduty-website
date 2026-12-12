// Error type and Fastify handlers producing { error: { code, message } }.

export class AppError extends Error {
  /**
   * @param {number} statusCode
   * @param {string} code machine-readable code
   * @param {string} message human-readable message (English; the site may localise by code)
   * @param {object} [extra] extra fields merged into the error object (for example `fields`)
   */
  constructor(statusCode, code, message, extra = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.extra = extra;
  }
}

/**
 * Turns a failed zod parse into a 400 AppError. Each field gets the first message reported
 * for it, so the site can show it next to the input.
 */
export function validationError(zodError) {
  const fields = {};
  for (const issue of zodError.issues) {
    const key = issue.path.length ? issue.path.join('.') : '_';
    if (!fields[key]) fields[key] = issue.message;
  }
  const first = Object.values(fields)[0] || 'Invalid request.';
  return new AppError(400, 'validation_error', first, { fields });
}

export function parseOrThrow(schema, data) {
  const result = schema.safeParse(data ?? {});
  if (!result.success) throw validationError(result.error);
  return result.data;
}

export function errorBody(code, message, extra) {
  return { error: { code, message, ...(extra || {}) } };
}

export function serverErrorMessage(supportEmail) {
  return supportEmail
    ? `Something went wrong on our side. Please try again, or email ${supportEmail}.`
    : 'Something went wrong on our side. Please try again.';
}

export function registerErrorHandlers(app, { supportEmail } = {}) {
  app.setNotFoundHandler((req, reply) => {
    reply.code(404).send(errorBody('not_found', 'Not found.'));
  });

  app.setErrorHandler((err, req, reply) => {
    if (err instanceof AppError) {
      if (err.statusCode >= 500) req.log.error({ err }, err.message);
      return reply.code(err.statusCode).send(errorBody(err.code, err.message, err.extra));
    }
    if (err.statusCode === 429) {
      return reply.code(429).send(errorBody('rate_limited', 'Too many requests. Please try again later.'));
    }
    if (err.code === 'FST_ERR_CTP_INVALID_MEDIA_TYPE') {
      return reply.code(415).send(errorBody('unsupported_media_type', 'Send the request as JSON.'));
    }
    if (err.validation) {
      return reply.code(400).send(errorBody('bad_request', 'Invalid request.'));
    }
    if (err.statusCode && err.statusCode >= 400 && err.statusCode < 500) {
      const code = err.statusCode === 413 ? 'payload_too_large' : 'bad_request';
      return reply.code(err.statusCode).send(errorBody(code, 'Invalid request.'));
    }
    req.log.error({ err }, 'unhandled error');
    return reply.code(500).send(errorBody('server_error', serverErrorMessage(supportEmail)));
  });
}
