import * as featureRepo from '../repositories/feature.repository.js';
import db from '../core/database.js';
import * as meetingRepo from '../repositories/meeting.repository.js';
import * as tenantRepo from '../repositories/tenant.repository.js';
import * as userRepo from '../repositories/user.repository.js';
import * as guestInviteRepo from '../repositories/guest_invite.repository.js';
import { generateRtcToken } from '../shared/utils/agora.utils.js';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../core/env.js';

/**
 * Creates and schedules a new meeting.
 * Enforces plan-based limits for session time and participant count.
 */
export async function createMeeting(data: any, creator: any) {
  const { title, description, start_time, end_time, co_host_ids = [], participant_ids = [] } = data;

  if (!title || !start_time || !end_time) {
    throw new Error('Title, start_time, and end_time are required');
  }

  // 1. Fetch Tenant & Plan to enforce limits
  const tenant = await tenantRepo.getTenantWithPlan(creator.tenant_id);
  if (!tenant) throw new Error('Tenant organization not found');

  // Validate session time limit
  const start = new Date(start_time);
  const end = new Date(end_time);
  const durationMins = (end.getTime() - start.getTime()) / (1000 * 60);

  if (tenant.session_time_limit_mins && durationMins > tenant.session_time_limit_mins) {
    throw new Error(`Your current plan limit for meetings is ${tenant.session_time_limit_mins} minutes. Requested: ${Math.round(durationMins)} mins.`);
  }

  // 2. Validate concurrent meetings limit
  if (tenant.max_concurrent_meetings) {
    const concurrentResult = await db('meetings')
      .where('tenant_id', creator.tenant_id)
      .whereIn('status', ['scheduled', 'live'])
      .where(function() {
        this.where('start_time', '<', end_time)
            .andWhere('end_time', '>', start_time);
      })
      .count('id as count')
      .first();
    
    const count = parseInt(concurrentResult?.count as string || '0');
    if (count >= tenant.max_concurrent_meetings) {
      throw new Error(`Your plan allows a maximum of ${tenant.max_concurrent_meetings} concurrent meeting(s). You already have ${count} meeting(s) scheduled or live during this time.`);
    }
  }

  // 3. Validate max participants
  const totalInvited = 1 + co_host_ids.length + participant_ids.length;
  const maxAllowed = tenant.max_participants || 50; 

  if (totalInvited > maxAllowed) {
    throw new Error(`Your current plan allows up to ${maxAllowed} participants per meeting.`);
  }

  // 2. Perform atomic creation in a transaction
  return await db.transaction(async (trx) => {
    // Create Meeting header
    const meeting = await meetingRepo.createMeeting({
      title,
      description,
      host_id: creator.id,
      start_time: start,
      end_time: end,
      tenant_id: creator.tenant_id,
      host_grace_period_seconds: tenant.grace_period_secs || 120
    }, trx);

    // 2. Initialize Meeting Features from Plan defaults
    const meetingFeatures = [
      { key: 'recording', enabled: !!tenant.recording_enabled },
      { key: 'messaging', enabled: !!tenant.messaging_enabled },
      { key: 'screen_share', enabled: !!tenant.screen_share_enabled },
      { key: 'guest_access', enabled: !!tenant.guest_access_enabled },
      { key: 'breakout_rooms', enabled: (tenant.max_breakout_rooms || 0) > 0 },
      { key: 'annotation', enabled: true },
    ];
    
    await featureRepo.initializeFeatures(meeting.id, meetingFeatures, trx);

    // Register Creator as Host
    const hostParticipant = await meetingRepo.addParticipant({
      meeting_id: meeting.id,
      user_id: creator.id,
      name: creator.name,
      email: creator.email,
      role: 'host',
      tenant_id: creator.tenant_id,
    }, trx);

    // Register Co-Hosts
    for (const userId of co_host_ids) {
      const user = await userRepo.findUserById(userId, creator.tenant_id);
      if (user) {
        await meetingRepo.addParticipant({
          meeting_id: meeting.id,
          user_id: user.id,
          name: user.name,
          email: user.email,
          role: 'co_host',
          tenant_id: creator.tenant_id,
        }, trx);
      }
    }

    // Register Participants
    for (const userId of participant_ids) {
      const user = await userRepo.findUserById(userId, creator.tenant_id);
      if (user) {
        await meetingRepo.addParticipant({
          meeting_id: meeting.id,
          user_id: user.id,
          name: user.name,
          email: user.email,
          role: 'participant',
          tenant_id: creator.tenant_id,
        }, trx);
      }
    }

    // Generate Agora Token for the host to start the session
    // Note: In a real app, each participant would get their own token when they join
    const agoraToken = generateRtcToken(meeting.id, creator.id, 'host');

    // Audit Log the creation
    await meetingRepo.logMeetingAction({
      user_id: creator.id,
      meeting_id: meeting.id,
      action_type: 'MEETING_SCHEDULED',
      description: `Meeting "${title}" scheduled for ${start.toISOString()} to ${end.toISOString()}`,
      metadata: { durationMins: Math.round(durationMins) }
    }, trx);

    return {
      meeting,
      host: hostParticipant,
      agoraToken
    };
  });
}

/**
 * Logs a specific moderation action.
 */
export async function logModerationAction(meetingId: string, actorId: number, action: string, targetId?: number) {
  return meetingRepo.logMeetingAction({
    user_id: actorId,
    meeting_id: meetingId,
    action_type: action,
    description: `Moderation action: ${action} performed by user ${actorId}${targetId ? ` on user ${targetId}` : ''}`,
    metadata: { targetId }
  });
}

/**
 * Retrieves a meeting and its participants.
 */
export async function getMeetingDetails(id: string) {
  const meeting = await meetingRepo.findMeetingById(id);
  if (!meeting) throw new Error('Meeting not found');
  
  const participants = await meetingRepo.getMeetingParticipants(id);
  return { ...meeting, participants };
}

/**
 * Updates an existing meeting.
 */
export async function updateMeeting(id: string, tenantId: number, data: any) {
  const meeting = await meetingRepo.findMeetingById(id);
  if (!meeting || meeting.tenant_id !== tenantId) throw new Error('Meeting not found or unauthorized');

  await meetingRepo.updateMeeting(id, data);
  return await meetingRepo.findMeetingById(id);
}

/**
 * Deletes a meeting.
 */
export async function deleteMeeting(id: string, tenantId: number) {
  const meeting = await meetingRepo.findMeetingById(id);
  if (!meeting || meeting.tenant_id !== tenantId) throw new Error('Meeting not found or unauthorized');

  await meetingRepo.deleteMeeting(id);
  return true;
}

/**
 * Securely joins a participant to a meeting.
 * Validates assignment and ensures the session is started by the host.
 */
export async function joinMeeting(meetingId: string, user: any) {
  const meeting = await meetingRepo.findMeetingById(meetingId);
  if (!meeting) throw new Error('Meeting not found');

  // 1. Verify organization access
  if (meeting.tenant_id !== user.tenant_id) {
    throw new Error('This meeting belongs to another organization.');
  }

  // 2. Check if user is already a participant
  let participant = await meetingRepo.findParticipant(meetingId, user.id);
  
  if (!participant) {
    // Auto-register member of the same organization
    participant = await meetingRepo.addParticipant({
      meeting_id: meeting.id,
      user_id: user.id,
      name: user.name,
      email: user.email,
      role: 'participant',
      tenant_id: user.tenant_id
    });
  }

  // 3. Logic for starting the meeting (Host check)
  if (participant.role === 'host') {
    if (meeting.status === 'scheduled') {
      const live_at = new Date();
      await meetingRepo.updateMeetingStatus(meetingId, 'live');
      await db('meetings').where({ id: meetingId }).update({ live_at });
      await meetingRepo.logMeetingAction({
        user_id: user.id,
        meeting_id: meetingId,
        action_type: 'MEETING_STARTED',
        description: `Meeting started by host ${user.name}`
      });
      // Update local meeting object for the return
      meeting.status = 'live';
      meeting.live_at = live_at;
    }
  } else {
    // Other participants cannot join until it's live
    if (meeting.status !== 'live') {
      throw new Error('The host has not started this meeting yet. Please wait for the host to join.');
    }
  }

  // 4. Generate secure token for the session
  // Ensure we pass the required role and cast user.id to number for Agora compatibility
  const token = generateRtcToken(meetingId, Number(user.id), participant.role as 'host' | 'co_host' | 'participant');

  return {
    meeting,
    participant,
    token
  };
}

/**
 * Terminates a meeting session.
 */
export async function endMeeting(meetingId: string, actorId: number = 0) {
  await meetingRepo.updateMeetingStatus(meetingId, 'ended');
  await meetingRepo.logMeetingAction({
    user_id: actorId,
    meeting_id: meetingId,
    action_type: 'MEETING_ENDED',
    description: actorId === 0 ? 'Meeting ended automatically by system (grace period expired)' : `Meeting ended by host ${actorId}`
  });
  return true;
}

/**
 * Marks a participant as having left the meeting.
 */
export async function leaveMeeting(meetingId: string, userId: number) {
  await meetingRepo.updateParticipantStatus(meetingId, userId, { left_at: db.fn.now() });
  await meetingRepo.logMeetingAction({
    user_id: userId,
    meeting_id: meetingId,
    action_type: 'PARTICIPANT_LEFT',
    description: `User ${userId} left the meeting session.`
  });
  return true;
}

/**
 * Promotes a participant to co-host.
 * Only the meeting host can perform this action.
 */
export async function promoteToCoHost(meetingId: string, requesterId: number, targetUserId: number) {
  const meeting = await meetingRepo.findMeetingById(meetingId);
  if (!meeting) throw new Error('Meeting not found');

  if (meeting.host_id !== requesterId) {
    throw new Error('Only the meeting host can promote other participants to co-host.');
  }

  const participant = await meetingRepo.findParticipant(meetingId, targetUserId);
  if (!participant) throw new Error('Target user is not a participant of this meeting.');
  if (participant.is_guest) throw new Error('Guest users cannot be promoted to co-host.');

  await meetingRepo.promoteParticipant(meetingId, targetUserId);
  
  await meetingRepo.logMeetingAction({
    user_id: requesterId,
    meeting_id: meetingId,
    action_type: 'COHOST_PROMOTED',
    description: `User ${targetUserId} was promoted to co-host by host ${requesterId}`
  });

  return true;
}

/**
 * Retrieves all meetings for a specific tenant.
 */
export async function getAllMeetings(tenantId: number) {
  return await meetingRepo.listMeetingsByTenant(tenantId);
}

/**
 * Retrieves meetings where the specific user is a participant.
 */
export async function getUserMeetings(userId: number) {
  return await meetingRepo.listMeetingsByUser(userId);
}

/**
 * Persists an annotation payload to the database.
 */
export async function saveAnnotation(meetingId: string, userId: number, payload: any) {
  return await meetingRepo.storeAnnotation({
    meeting_id: meetingId,
    user_id: userId,
    payload
  });
}

/**
 * Starts a new recording session.
 */
export async function startRecording(meetingId: string, tenantId: number) {
  const meeting = await meetingRepo.findMeetingById(meetingId);
  if (!meeting || meeting.tenant_id !== tenantId) {
    throw new Error('Meeting not found or unauthorized.');
  }

  // Generate a mock storage path for now
  const storagePath = `recordings/${tenantId}/${meetingId}/${Date.now()}.mp4`;
  
  const recording = await meetingRepo.createRecording({
    meeting_id: meetingId,
    storage_path: storagePath
  });

  await meetingRepo.logMeetingAction({
    user_id: 0, // System action
    meeting_id: meetingId,
    action_type: 'RECORDING_STARTED',
    description: `Recording session started for meeting ${meetingId}`,
    metadata: { recordingId: recording.id }
  });

  return recording;
}

/**
 * Completes a recording session and updates metadata.
 */
export async function stopRecording(recordingId: string, duration?: number, size?: number) {
  await meetingRepo.updateRecording(recordingId, {
    duration_seconds: duration,
    size_bytes: size,
    status: 'ready'
  });

  return true;
}

// --- GUEST ACCESS SERVICES ---

export async function createGuestLink(meetingId: string, user: any, expiresInHours: number = 24) {
  const meeting = await meetingRepo.findMeetingById(meetingId);
  if (!meeting || meeting.tenant_id !== user.tenant_id) throw new Error('Meeting not found or unauthorized');

  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + expiresInHours);

  const invite = await guestInviteRepo.createGuestInvite({
    meeting_id: meetingId,
    token: token,
    created_by: user.id,
    expires_at: expiresAt
  });

  return {
    ...invite,
    token: token // Ensure frontend gets 'token' key
  };
}

export async function revokeGuestLink(meetingId: string, linkId: string, user: any) {
  const meeting = await meetingRepo.findMeetingById(meetingId);
  if (!meeting || meeting.tenant_id !== user.tenant_id) throw new Error('Meeting not found or unauthorized');

  return await guestInviteRepo.revokeGuestInvite(linkId);
}

export async function validateGuestLink(token: string) {
  const invite = await guestInviteRepo.getGuestInviteByToken(token);
  if (!invite) throw new Error('Invalid guest link');
  if (invite.revoked_at) throw new Error('This guest link has been revoked');
  if (new Date(invite.expires_at) < new Date()) throw new Error('This guest link has expired');

  const meeting = await meetingRepo.findMeetingById(invite.meeting_id);
  if (!meeting) throw new Error('Meeting not found');

  return {
    meeting_id: meeting.id,
    title: meeting.title,
    start_time: meeting.start_time,
    status: meeting.status,
    host_id: meeting.host_id
  };
}

export async function joinAsGuest(token: string, name: string) {
  const invite = await guestInviteRepo.getGuestInviteByToken(token);
  if (!invite) throw new Error('Invalid guest link');
  if (invite.revoked_at) throw new Error('This guest link has been revoked');
  if (new Date(invite.expires_at) < new Date()) throw new Error('This guest link has expired');

  const meeting = await meetingRepo.findMeetingById(invite.meeting_id);
  if (!meeting) throw new Error('Meeting not found');

  if (meeting.status !== 'live') {
    throw new Error('The host has not started this meeting yet. Please wait for the host to join.');
  }

  // Generate a large positive user ID for the guest to avoid collisions and stay within Agora uint32 limits
  const tempUserId = 2000000 + Math.floor(Math.random() * 1000000);

  const participant = await meetingRepo.addParticipant({
    meeting_id: meeting.id,
    user_id: tempUserId,
    name: `${name} (Guest)`,
    email: null,
    role: 'participant',
    tenant_id: meeting.tenant_id,
    is_guest: true
  });

  await guestInviteRepo.markInviteAsUsed(invite.id);

  // Generate a real JWT for the guest so they can use the authenticated API
  const guestJwt = jwt.sign(
    { 
      id: tempUserId, 
      tenant_id: meeting.tenant_id, 
      role: 'guest',
      name: `${name} (Guest)`,
      email: null 
    },
    env.JWT_SECRET as string,
    { expiresIn: '24h' }
  );

  return {
    meeting,
    participant,
    token: guestJwt
  };
}
