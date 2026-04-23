import crypto from 'crypto';

/**
 * Generate a cryptographically secure random token for guest invite links.
 */
export function generateSecureToken(length = 48): string {
  return crypto.randomBytes(length).toString('base64url');
}

/**
 * Hash a token using SHA-256 for storage (never store raw tokens).
 */
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Compare a raw token against its stored hash.
 */
export function verifyTokenHash(rawToken: string, storedHash: string): boolean {
  const hash = hashToken(rawToken);
  return crypto.timingSafeEqual(
    Buffer.from(hash, 'hex'),
    Buffer.from(storedHash, 'hex')
  );
}

/**
 * Generate a short meeting code (e.g., "abc-defg-hij").
 */
export function generateMeetingCode(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz';
  const segment = (len: number) =>
    Array.from({ length: len }, () => chars[crypto.randomInt(chars.length)]).join('');
  return `${segment(3)}-${segment(4)}-${segment(3)}`;
}
