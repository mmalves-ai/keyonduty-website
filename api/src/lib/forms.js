// Shared form schema pieces.
import { z } from 'zod';

export const LOCALES = ['en', 'es', 'pt'];

/** Optional trimmed text; an empty string counts as absent. */
export const optionalText = (max, message) =>
  z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.string().trim().max(max, message).optional(),
  );

/** "en" | "es" | "pt"; anything else (or missing) falls back to "en". Accepts "es-US" etc. */
export const locale = z.preprocess(
  (v) => (typeof v === 'string' ? v.slice(0, 2).toLowerCase() : v),
  z.enum(LOCALES).catch('en').default('en'),
);

/** Normalises a locale value outside zod (query strings). */
export function pickLocale(value) {
  const v = typeof value === 'string' ? value.slice(0, 2).toLowerCase() : '';
  return LOCALES.includes(v) ? v : 'en';
}

/** True only for an explicit "yes": true, "true", "on", "1" (forms post strings). */
export function isTrue(v) {
  return v === true || v === 'true' || v === 'on' || v === '1' || v === 1;
}

/** Honeypot: the hidden `website` field must be absent or empty. */
export function honeypotFilled(body) {
  if (!body || typeof body !== 'object') return false;
  if (body.website == null) return false;
  return typeof body.website !== 'string' || body.website.trim() !== '';
}

// Control characters (C0 + DEL). Single-line fields refuse them; multi-line text keeps only
// line feeds and tabs.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f]/;
// eslint-disable-next-line no-control-regex
const CONTROL_EXCEPT_LF_TAB = /[\u0000-\u0008\u000b-\u001f\u007f]/g;

/** True when a string has no control characters (no CR/LF, tab, NUL...). */
export function isSingleLine(value) {
  return typeof value !== 'string' || !CONTROL.test(value);
}

/** Normalises CRLF/CR to LF and removes every other control character except LF and tab. */
export function cleanMultiline(value) {
  if (typeof value !== 'string') return value;
  return value.replace(/\r\n?/g, '\n').replace(CONTROL_EXCEPT_LF_TAB, '');
}
