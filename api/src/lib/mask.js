// PII masking helpers for logs.

/** "maria.silva@example.com" -> "m***@e***.com" */
export function maskEmail(value) {
  if (typeof value !== 'string') return value;
  return value.replace(/([^\s<@"]+)@([^\s>@".]+)((?:\.[^\s>@".]+)*)/g, (_m, local, domain, rest) => {
    const tld = rest ? rest.split('.').pop() : '';
    return `${local[0]}***@${domain[0]}***${tld ? `.${tld}` : ''}`;
  });
}

/** Masks whatever looks like an email, recursively in arrays. */
export function maskAny(value) {
  if (Array.isArray(value)) return value.map(maskAny);
  return typeof value === 'string' ? maskEmail(value) : value;
}
