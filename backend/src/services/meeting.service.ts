import * as featureRepo from '../repositories/feature.repository.js';
import db from '../core/database.js';
import * as meetingRepo from '../repositories/meeting.repository.js';
import * as tenantRepo from '../repositories/tenant.repository.js';
import * as userRepo from '../repositories/user.repository.js';
import * as guestInviteRepo from '../repositories/guest_invite.repository.js';
import { generateRtcToken } from '../shared/utils/agora.utils.js';
import { NotFoundError, ForbiddenError, BadRequestError } from '../shared/errors/app-error.js';
import * as notificationService from './notification.service.js';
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
      const user = await userRepo.findUserById(userId, creator.tenant_id, trx);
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
      const user = await userRepo.findUserById(userId, creator.tenant_id, trx);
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
    const formatLogDate = (d: Date) => `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    
    await meetingRepo.logMeetingAction({
      user_id: creator.id,
      meeting_id: meeting.id,
      action_type: 'MEETING_SCHEDULED',
      description: `Meeting "${title}" scheduled for ${formatLogDate(start)} to ${formatLogDate(end)}`,
      metadata: { durationMins: Math.round(durationMins) }
    }, trx);

    // Notify all invited participants (excluding the creator)
    const allInvitedIds = Array.from(new Set([...co_host_ids, ...participant_ids])).filter((id: number) => id !== creator.id);
    if (allInvitedIds.length > 0) {
      notificationService.notifyMany(allInvitedIds, creator.tenant_id, {
        title: `New meeting: ${title}`,
        body: `Scheduled for ${start.toLocaleDateString()} at ${start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        data: { event_type: 'meeting_scheduled', meeting_id: meeting.id, meeting_title: title },
      }).catch(err => console.warn('Failed to send meeting notifications:', err));
    }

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
  if (!meeting) throw new NotFoundError('Meeting Unavailable');
  
  const tenant = await tenantRepo.getTenantWithPlan(meeting.tenant_id);
  const participants = await meetingRepo.getMeetingParticipants(id);
  return { ...meeting, participants, plan: tenant };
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
export async function joinMeeting(meetingId: string, user: any, roomId?: string) {
  return await db.transaction(async (trx) => {
    const meeting = await meetingRepo.findMeetingById(meetingId, trx);
    if (!meeting) throw new Error('Meeting not found');

    // 1. Verify organization access
    if (meeting.tenant_id !== user.tenant_id) {
      throw new Error('This meeting belongs to another organization.');
    }

    // 2. Check if user is already a participant
    let participant = await meetingRepo.findParticipant(meetingId, user.id, trx);
    
    if (!participant) {
      // Auto-register member of the same organization
      participant = await meetingRepo.addParticipant({
        meeting_id: meeting.id,
        user_id: user.id,
        name: user.name,
        email: user.email,
        role: 'participant',
        tenant_id: user.tenant_id
      }, trx);
    }

    // 3. Logic for starting the meeting (Host check)
    if (participant.role === 'host') {
      if (meeting.status === 'scheduled') {
        const live_at = new Date();
        // Use atomic update to prevent race conditions (double logging)
        const updatedCount = await trx('meetings')
          .where({ id: meetingId, status: 'scheduled' })
          .update({ 
            status: 'live', 
            live_at: live_at,
            updated_at: trx.fn.now() 
          });

        if (updatedCount > 0) {
          await meetingRepo.logMeetingAction({
            user_id: user.id,
            meeting_id: meetingId,
            action_type: 'MEETING_STARTED',
            description: `Meeting started by host ${user.name}`
          }, trx);
          
          // Update local meeting object for the return
          meeting.status = 'live';
          meeting.live_at = live_at;
          // Notify participants that meeting is now live
          const participants = await meetingRepo.getMeetingParticipants(meetingId, trx);
          const participantIds = Array.from(new Set(participants
            .filter((p: any) => p.user_id !== user.id && !p.is_guest)
            .map((p: any) => p.user_id)));

          if (participantIds.length > 0) {
            notificationService.notifyMany(participantIds, meeting.tenant_id, {
              title: `"${meeting.title}" is now live`,
              body: `${user.name} has started the meeting. Join now!`,
              data: { event_type: 'meeting_started', meeting_id: meeting.id, meeting_title: meeting.title },
            }).catch(err => console.warn('Failed to send live notification:', err));
          }
        }
      }
    } else {
      // Other participants cannot join until it's live
      if (meeting.status !== 'live') {
        throw new Error('The host has not started this meeting yet. Please wait for the host to join.');
      }
    }

    // 3.5 Log the join event (Debounced to prevent duplicates from rapid refreshes/race conditions)
    // We use trx to ensure the check and insert are consistent
    const recentJoinLog = await trx('audit_logs')
      .where({
        meeting_id: meetingId,
        actor_id: user.id,
        action: 'PARTICIPANT_JOINED'
      })
      .where('created_at', '>', new Date(Date.now() - 5000))
      .first();

    if (!recentJoinLog) {
      await meetingRepo.logMeetingAction({
        user_id: user.id,
        meeting_id: meetingId,
        action_type: 'PARTICIPANT_JOINED',
        description: `${user.name} joined the meeting.`
      }, trx);
    }

    // 4. Generate secure token for the session
    const targetChannel = roomId || meetingId;
    const token = generateRtcToken(targetChannel, Number(user.id), participant.role as 'host' | 'co_host' | 'participant');

    return {
      meeting,
      participant,
      token
    };
  });
}

/**
 * Terminates a meeting session.
 */
export async function endMeeting(meetingId: string, actorId: number = 0) {
  const meeting = await meetingRepo.findMeetingById(meetingId);
  if (!meeting || meeting.status === 'ended') return true;

  await meetingRepo.updateMeetingStatus(meetingId, 'ended');
  
  let description = 'Meeting ended automatically by system (grace period expired)';
  if (actorId !== 0) {
    const actor = await userRepo.findUserById(actorId, meeting.tenant_id);
    description = `Meeting ended by host ${actor?.name || actorId}`;
  }

  await meetingRepo.logMeetingAction({
    user_id: actorId,
    meeting_id: meetingId,
    action_type: 'MEETING_ENDED',
    description
  });
  return true;
}

/**
 * Marks a participant as having left the meeting.
 */
export async function leaveMeeting(meetingId: string, userId: number) {
  const meeting = await meetingRepo.findMeetingById(meetingId);
  if (!meeting) return true;

  const participant = await meetingRepo.findParticipant(meetingId, userId);
  const userName = participant?.name || userId.toString();

  await meetingRepo.updateParticipantStatus(meetingId, userId, { left_at: db.fn.now() });

  // Debounce leave logs (prevent duplicates from socket disconnects/rapid refreshes)
  const recentLeaveLog = await db('audit_logs')
    .where({
      meeting_id: meetingId,
      actor_id: userId,
      action: 'PARTICIPANT_LEFT'
    })
    .where('created_at', '>', new Date(Date.now() - 5000))
    .first();

  if (!recentLeaveLog) {
    await meetingRepo.logMeetingAction({
      user_id: userId,
      meeting_id: meetingId,
      action_type: 'PARTICIPANT_LEFT',
      description: `${userName} left the meeting session.`
    });
  }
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
 * Retrieves meetings scoped by user role with pagination.
 */
export async function getAllMeetings(tenantId: number, userId?: number, role?: string, page: number = 1, limit: number = 10) {
  if (role === 'tenant_admin') {
    return await meetingRepo.listMeetingsByTenant(tenantId, page, limit);
  }
  // Regular members only see meetings they are a participant of
  if (userId) {
    return await meetingRepo.listMeetingsByUser(userId, page, limit);
  }
  return await meetingRepo.listMeetingsByTenant(tenantId, page, limit);
}

/**
 * Retrieves meetings where the specific user is a participant with pagination.
 */
export async function getUserMeetings(userId: number, page: number = 1, limit: number = 10) {
  return await meetingRepo.listMeetingsByUser(userId, page, limit);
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

  // Enforce feature gating
  const feature = await featureRepo.getFeature(meetingId, 'recording');
  if (!feature || !feature.is_enabled) {
    throw new Error('Recording is not enabled for this meeting or plan tier.');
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
  // Fetch recording before updating to get meeting_id for notification
  const recording = await db('recordings').where({ id: recordingId }).first();

  await meetingRepo.updateRecording(recordingId, {
    duration_seconds: duration,
    size_bytes: size,
    status: 'ready'
  });

  // Notify the meeting host that the recording is ready
  if (recording) {
    try {
      const meeting = await meetingRepo.findMeetingById(recording.meeting_id);
      if (meeting) {
        notificationService.notify(meeting.host_id, meeting.tenant_id, {
          title: `Recording ready: ${meeting.title}`,
          body: `Your meeting recording is now available for playback.`,
          data: { event_type: 'recording_ready', meeting_id: meeting.id, recording_id: recordingId },
        }).catch(() => {});
      }
    } catch (err) {
      console.warn('Failed to send recording notification:', err);
    }
  }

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

  // Generate a temporary JWT for the waiting room
  const waitingToken = jwt.sign(
    { 
      id: tempUserId, 
      tenant_id: meeting.tenant_id, 
      meeting_id: meeting.id,
      role: 'guest_waiting',
      name: `${name} (Guest)`,
      invite_id: invite.id
    },
    env.JWT_SECRET as string,
    { expiresIn: '1h' }
  );

  return {
    waitingRoom: true,
    meeting_id: meeting.id,
    temp_user_id: tempUserId,
    token: waitingToken,
    name: `${name} (Guest)`
  };
}

export async function admitGuest(waitingTokenStr: string) {
  const decoded = jwt.verify(waitingTokenStr, env.JWT_SECRET as string) as any;
  if (decoded.role !== 'guest_waiting') throw new Error('Invalid waiting token');

  const meeting = await meetingRepo.findMeetingById(decoded.meeting_id);
  if (!meeting) throw new Error('Meeting not found');

  const participant = await meetingRepo.addParticipant({
    meeting_id: decoded.meeting_id,
    user_id: decoded.id,
    name: decoded.name,
    email: null,
    role: 'participant',
    tenant_id: decoded.tenant_id,
    is_guest: true
  });

  await guestInviteRepo.markInviteAsUsed(decoded.invite_id);

  // Generate the real authenticated JWT for the guest
  const guestJwt = jwt.sign(
    { 
      id: decoded.id, 
      tenant_id: decoded.tenant_id, 
      role: 'guest',
      name: decoded.name,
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

/**
 * Invites a list of tenant members to an active meeting.
 * Sends notifications to each user with the meeting access link.
 */
export async function inviteParticipants(meetingId: string, userIds: number[], tenantId: number, senderName: string) {
  const meeting = await meetingRepo.findMeetingById(meetingId);
  if (!meeting || meeting.tenant_id !== tenantId) {
    throw new Error('Meeting not found or unauthorized');
  }

  const results = [];
  
  for (const userId of userIds) {
    try {
      // Check if already invited/joined
      const existing = await meetingRepo.findParticipant(meetingId, userId);
      
      // Send notification
      await notificationService.notify(userId, tenantId, {
        title: 'Meeting Invitation',
        body: `${senderName} is inviting you to join: ${meeting.title}`,
        data: { 
          event_type: 'meeting_invite', 
          meeting_id: meetingId, 
          meeting_title: meeting.title,
          sender_name: senderName
        },
      });

      results.push({ user_id: userId, status: 'invited' });
    } catch (err) {
      console.error(`Failed to invite user ${userId}:`, err);
      results.push({ user_id: userId, status: 'failed', error: (err as Error).message });
    }
  }

  return results;
}
