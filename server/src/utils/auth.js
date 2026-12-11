import crypto from 'node:crypto';
import env from '../config/env.js';

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function toBase64Url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function fromBase64Url(input) {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(padded, 'base64').toString('utf8');
}

/**
 * Constant-time string comparison to prevent timing attacks on credentials/signatures.
 */
export function safeEqual(a, b) {
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyAdminCredentials(username, password) {
  return (
    safeEqual(String(username || '').trim(), env.ADMIN_USERNAME) &&
    safeEqual(String(password || ''), env.ADMIN_PASSWORD)
  );
}

export function createAuthToken(username) {
  const payload = {
    sub: username,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const signature = toBase64Url(
    crypto
      .createHmac('sha256', env.AUTH_SECRET)
      .update(encodedPayload)
      .digest()
  );
  return `${encodedPayload}.${signature}`;
}

export function verifyAuthToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encodedPayload, providedSig] = parts;
  const expectedSig = toBase64Url(
    crypto
      .createHmac('sha256', env.AUTH_SECRET)
      .update(encodedPayload)
      .digest()
  );

  if (!safeEqual(providedSig, expectedSig)) {
    return null;
  }

  try {
    const payload = JSON.parse(fromBase64Url(encodedPayload));
    if (!payload?.sub || !payload?.exp || Date.now() > payload.exp) {
      return null;
    }
    return { username: payload.sub };
  } catch {
    return null;
  }
}
