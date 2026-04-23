import agora from 'agora-token';
const { RtcTokenBuilder, RtcRole } = agora;
import { env } from '../../core/env.js';

/**
 * Generates an Agora RTC token for a specific meeting channel and user.
 * 
 * @param channelName The meeting ID (typically the meeting's UUID).
 * @param uid The user's integer ID.
 * @param role The user's role in the meeting.
 * @param expireTimeInSeconds Token validity duration (default: 3600s/1hr).
 * @returns A string token for RTC connection.
 */
export function generateRtcToken(
  channelName: string,
  uid: number,
  role: 'host' | 'co_host' | 'participant',
  expireTimeInSeconds: number = 3600
): string {
  const appId = env.APPID;
  const appCertificate = env.APP_Certificate;
  
  const currentTimestamp = Math.floor(Date.now() / 1000);
  const privilegeExpiredTimestamp = currentTimestamp + expireTimeInSeconds;

  // Map our roles to Agora RTC roles
  // Use PUBLISHER for host/co_host and SUBSCRIBER for participants (if restrict-only)
  // For most meeting apps, all participants can publish, so we default to PUBLISHER
  // but allow custom mapping if needed.
  const agoraRole = (role === 'host' || role === 'co_host') 
    ? RtcRole.PUBLISHER 
    : RtcRole.PUBLISHER; // Change to SUBSCRIBER if you want strict join-only for some

  const token = RtcTokenBuilder.buildTokenWithUid(
    appId,
    appCertificate,
    channelName,
    uid,
    agoraRole,
    privilegeExpiredTimestamp,
    privilegeExpiredTimestamp
  );

  return token;
}
