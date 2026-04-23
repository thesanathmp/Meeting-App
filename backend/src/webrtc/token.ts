import crypto from 'crypto';
import { env } from '../core/env.js';

/**
 * Signs a payload string using WEBRTC_SECRET from environment.
 * Used internally by the provider for token integrity.
 */
export function signPayload(payload: string): string {
  const secret = env.WEBRTC_SECRET ?? 'default-secret';
  return crypto.createHmac('sha256', secret).update(payload).digest('base64url');
}

/**
 * Verifies the signature on a token string.
 */
export function verifyToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const encoded = parts[0];
  const signature = parts[1];
  if (!encoded || !signature) return false;
  const expectedSig = signPayload(encoded);
  return crypto.timingSafeEqual(
    Buffer.from(signature, 'base64url'),
    Buffer.from(expectedSig, 'base64url')
  );
}
