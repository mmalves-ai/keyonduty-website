// U.S. phone normalisation to E.164.

/**
 * Normalises a U.S. (NANP) number to E.164 (+1XXXXXXXXXX). Returns null when invalid.
 * Accepts "(415) 555-0123", "415-555-0123", "415.555.0123", "1 415 555 0123", "+14155550123".
 */
export function toUsE164(input) {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!/^\+?[\d\s().-]{10,20}$/.test(trimmed)) return null;
  if (trimmed.startsWith('+') && !trimmed.startsWith('+1')) return null;
  let digits = trimmed.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('1')) digits = digits.slice(1);
  if (digits.length !== 10) return null;
  // NANP: area code and exchange cannot start with 0 or 1.
  if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(digits)) return null;
  return `+1${digits}`;
}
