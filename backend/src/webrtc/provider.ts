import crypto from 'crypto';

export interface TokenOptions {
  user_id: number;
  room_id: string;
  role: string;
  ttl: number;
  apiKey?: string;
  secret?: string;
  provider?: string;
}

/**
 * Generic WebRTC token provider.
 * Replace the body of createToken() with the SDK of your provider:
 *   - Agora: RtcTokenBuilder.buildTokenWithUid(...)
 *   - Twilio: AccessToken with VideoGrant
 *   - Jitsi: JWT signed with secret
 */
export function createToken(options: TokenOptions): string {
  const { user_id, room_id, role, ttl, apiKey = 'default', secret = 'default' } = options;

  // Generic HMAC-signed token (plug in Agora/Twilio SDK here)
  const payload = JSON.stringify({
    uid: user_id,
    room: room_id,
    role,
    exp: Math.floor(Date.now() / 1000) + ttl,
    iss: apiKey,
  });

  const encoded = Buffer.from(payload).toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(encoded)
    .digest('base64url');

  return `${encoded}.${signature}`;
}
