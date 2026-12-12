// Encryption at rest for SMS opt-in phone numbers.
// - encrypt/decrypt: AES-256-GCM, output "v1:<iv b64url>:<tag b64url>:<ciphertext b64url>".
// - phoneHash: deterministic HMAC-SHA256 of the E.164 number (key derived from ENCRYPTION_KEY),
//   so a number can be looked up (STOP, data deletion) without storing it in clear.
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';

const FORMAT = 'v1';

function keyBuffer(hexKey) {
  if (!/^[0-9a-fA-F]{64}$/.test(String(hexKey || ''))) {
    throw new Error('ENCRYPTION_KEY must be 64 hex characters');
  }
  return Buffer.from(hexKey, 'hex');
}

/** Sub-key for one purpose, so the master key never serves two kinds of data. */
export function deriveKey(hexKey, purpose) {
  return createHmac('sha256', keyBuffer(hexKey)).update(`kod-site:${purpose}`).digest();
}

/** @returns {string|null} */
export function encrypt(hexKey, plaintext) {
  if (plaintext == null) return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keyBuffer(hexKey), iv);
  const ct = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [FORMAT, iv.toString('base64url'), tag.toString('base64url'), ct.toString('base64url')].join(':');
}

/** Reverses encrypt(). Throws on tampering or a wrong key. Returns null for empty input. */
export function decrypt(hexKey, payload) {
  if (payload == null || payload === '') return null;
  const text = Buffer.isBuffer(payload) ? payload.toString('utf8') : String(payload);
  const parts = text.split(':');
  if (parts.length !== 4 || parts[0] !== FORMAT) throw new Error('Unsupported ciphertext format');
  const [, iv, tag, ct] = parts;
  const decipher = createDecipheriv('aes-256-gcm', keyBuffer(hexKey), Buffer.from(iv, 'base64url'));
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(ct, 'base64url')), decipher.final()]).toString('utf8');
}

/** phone_hash: HMAC-SHA256 hex (64 chars) of the E.164 number. */
export function phoneHash(hexKey, e164) {
  return createHmac('sha256', deriveKey(hexKey, 'phone-hash')).update(String(e164)).digest('hex');
}
