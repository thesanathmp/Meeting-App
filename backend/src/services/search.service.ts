import * as userRepository from '../repositories/user.repository.js';
import * as meetingRepository from '../repositories/meeting.repository.js';

/**
 * Performs a global search across all tenant resources.
 * For tenant_admin: searches all org meetings/recordings.
 * For members: searches only their participated meetings/recordings.
 */
export async function performGlobalSearch(tenantId: number, query: string, userId?: number, role?: string) {
  if (!query || query.length < 2) {
    return {
      members: [],
      meetings: [],
      recordings: []
    };
  }

  // Only scope search to user's meetings for non-admin roles
  const scopedUserId = role === 'tenant_admin' ? undefined : userId;

  const [members, meetings, recordings] = await Promise.all([
    userRepository.searchUsers(tenantId, query),
    meetingRepository.searchMeetings(tenantId, query, scopedUserId),
    meetingRepository.searchRecordings(tenantId, query, scopedUserId)
  ]);

  return {
    members,
    meetings,
    recordings
  };
}
