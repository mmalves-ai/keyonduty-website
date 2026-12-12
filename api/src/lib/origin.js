// Same-origin checks for state-changing requests (CSRF defence) and for page URLs stored
// as consent evidence. The site is served from SITE_URL and calls the API on the same origin.

const DEV_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/** Origin ("scheme://host[:port]") of a URL string, or null when it does not parse. */
export function originOf(value) {
  try {
    const url = new URL(String(value));
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return url.origin;
  } catch {
    return null;
  }
}

/**
 * True when `origin` is the site's own origin. Outside production, local development
 * servers (any port on localhost / 127.0.0.1) are accepted too.
 */
export function isSiteOrigin(origin, config) {
  if (!origin) return false;
  if (origin === originOf(config.siteUrl)) return true;
  if (config.env === 'production') return false;
  try {
    return DEV_HOSTS.has(new URL(origin).hostname);
  } catch {
    return false;
  }
}

/**
 * Normalises a page URL on the site whose path is one of `paths` (an optional trailing
 * slash is accepted). Returns "origin + path" without query or fragment, or null.
 */
export function sitePageUrl(value, config, paths) {
  let url;
  try {
    url = new URL(String(value));
  } catch {
    return null;
  }
  if (!isSiteOrigin(url.origin, config)) return null;
  const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;
  if (!paths.includes(path)) return null;
  return `${url.origin}${path}`;
}

/**
 * onRequest hook: refuses POST/PUT/PATCH/DELETE coming from another site. Browsers send
 * Origin and Sec-Fetch-Site on cross-origin requests; requests without them (curl, health
 * checks, server-to-server) are not a browser CSRF vector and pass.
 */
export function sameOriginGuard(config) {
  const unsafe = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
  return async function guard(req, reply) {
    if (!unsafe.has(req.method)) return;
    const site = req.headers['sec-fetch-site'];
    if (site !== undefined && site !== 'same-origin' && site !== 'none') {
      return reject(reply);
    }
    const origin = req.headers.origin;
    if (origin !== undefined && !isSiteOrigin(originOf(origin), config)) {
      return reject(reply);
    }
  };
}

function reject(reply) {
  return reply
    .code(403)
    .send({ error: { code: 'forbidden_origin', message: 'Requests must come from the website.' } });
}
