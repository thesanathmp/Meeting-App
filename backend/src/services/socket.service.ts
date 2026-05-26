import { Server, Socket } from 'socket.io';
import * as meetingService from './meeting.service.js';
import * as meetingRepo from '../repositories/meeting.repository.js';
import * as featureRepo from '../repositories/feature.repository.js';
import * as userRepo from '../repositories/user.repository.js';
import * as auditRepo from '../repositories/audit.repository.js';

// Lazy import for notification service to prevent circular dependency
let _notifService: typeof import('./notification.service.js') | null = null;
async function getNotifService() {
  if (!_notifService) {
    _notifService = await import('./notification.service.js');
  }
  return _notifService;
}

let io: Server;

// In-memory state for host presence and grace periods
const hostSessions = new Map<string, { socketId: string; timeout?: any; gracePeriodMs?: number }>();
const socketToMeeting = new Map<string, string>();
const socketToUser = new Map<string, { user_id: number; tenant_id: number }>();
const planLimitTimeouts = new Map<string, any>();

const GRACE_PERIOD_MS = 5 * 60 * 1000;

// In-memory state for annotation control
const annotationLocks = new Map<string, { user_id: number; name: string }>();
const annotationSettings = new Map<string, { enabled: boolean; internalOnly: boolean }>();

/**
 * Initializes the Socket.io server and defines event listeners for real-time meeting controls and engagement.
 */
export function initSocket(server: any) {
  io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    }
  });

  io.on('connection', (socket: Socket) => {
    /**
     * Join Notifications: User joins a personal room for real-time notification delivery.
     */
    socket.on('join-notifications', async (data: { user_id: number, tenant_id: number }) => {
      const { user_id, tenant_id } = data;
      socket.join(`user-${user_id}`);
      socket.join(`tenant-${tenant_id}`);
      
      socketToUser.set(socket.id, { user_id, tenant_id });

      try {
        await userRepo.updateUserStatus(user_id, 'online');
        io.to(`tenant-${tenant_id}`).emit('user-status-changed', { user_id, status: 'online' });
      } catch (err) {
        console.error('Failed to update user status to online:', err);
      }
    });

    /**
     * Join Room: Participants join a room uniquely identified by the meeting_id.
     */
    socket.on('join-meeting', async (data: { meeting_id: string, user_id: number, name: string }) => {
      const { meeting_id, user_id, name } = data;
      socket.join(meeting_id);

      try {
        const details = await meetingService.getMeetingDetails(meeting_id);
        const isHost = details.host_id === user_id;

        if (isHost) {
          const existing = hostSessions.get(meeting_id);
          if (existing?.timeout) {
            clearTimeout(existing.timeout);
          }

          const gracePeriodMs = (details.host_grace_period_seconds || 120) * 1000;
          hostSessions.set(meeting_id, { socketId: socket.id, gracePeriodMs });
          socketToMeeting.set(socket.id, meeting_id);

          // Enforce Plan-based Session Time Limit
          if (details.session_time_limit_mins && details.live_at && !planLimitTimeouts.has(meeting_id)) {
            const liveAt = new Date(details.live_at).getTime();
            const limitMs = details.session_time_limit_mins * 60 * 1000;
            const elapsedMs = Date.now() - liveAt;
            const remainingMs = limitMs - elapsedMs;

            if (remainingMs <= 0) {
               // Already expired!
               io.to(meeting_id).emit('meeting-ended', { reason: 'Plan session limit reached.' });
               await meetingService.endMeeting(meeting_id);
            } else {
               // Warn participants 5 mins before (if possible)
                if (remainingMs > 5 * 60 * 1000) {
                   setTimeout(async () => {
                     io.to(meeting_id).emit('plan-limit-warning', { minutesRemaining: 5 });
                   }, remainingMs - 5 * 60 * 1000);
                }

               const timeout = setTimeout(async () => {
                  io.to(meeting_id).emit('meeting-ended', { reason: 'Plan session limit reached.' });
                  await meetingService.endMeeting(meeting_id);
                  const roomSockets = await io.in(meeting_id).fetchSockets();
                  roomSockets.forEach(s => s.disconnect(true));
                  planLimitTimeouts.delete(meeting_id);
               }, remainingMs);
               
               planLimitTimeouts.set(meeting_id, timeout);
            }
          }

          // Notify that host has arrived and meeting is live
          io.to(meeting_id).emit('meeting-started', { host_id: user_id, host_name: name });
          io.to(meeting_id).emit('host-status', { online: true });
        }
      } catch (e) {
        console.error('Error in join-meeting:', e);
      }

      socket.to(meeting_id).emit('user-joined', { user_id, name });

      // Mark participant as actively connected (for breakout room filtering)
      try {
        await meetingRepo.updateParticipantStatus(meeting_id, user_id, { connection_id: socket.id, left_at: null });
      } catch (err) {}

      // Update global presence status
      try {
        const user = socketToUser.get(socket.id);
        if (user) {
          await userRepo.updateUserStatus(user_id, 'in_meeting');
          io.to(`tenant-${user.tenant_id}`).emit('user-status-changed', { user_id, status: 'in_meeting' });
        }
      } catch (err) {}
    });

    /**
     * Waiting Room: Guest joins the waiting room
     */
    socket.on('guest-join-waiting-room', (data: { meeting_id: string, temp_user_id: number, name: string, token: string }) => {
      const { meeting_id, temp_user_id, name, token } = data;
      // Join a private room just for this guest's waiting session
      socket.join(`guest-waiting-${temp_user_id}`);
      
      // Notify the meeting host that a guest is waiting
      io.to(meeting_id).emit('guest-waiting', { 
        temp_user_id, 
        name, 
        token 
      });
    });

    /**
     * Waiting Room: Host admits a guest
     */
    socket.on('admit-guest', async (data: { meeting_id: string, host_id: number, temp_user_id: number, waitingToken: string }) => {
      const { temp_user_id, waitingToken } = data;
      try {
        const result = await meetingService.admitGuest(waitingToken);
        
        // Emit to the specific guest that they are admitted, sending them the real JWT
        io.to(`guest-waiting-${temp_user_id}`).emit('guest-admitted', {
          token: result.token,
          participant: result.participant,
          meeting: result.meeting
        });
      } catch (err) {
        console.error('Failed to admit guest:', err);
      }
    });

    /**
     * Waiting Room: Host denies a guest
     */
    socket.on('deny-guest', (data: { temp_user_id: number }) => {
      io.to(`guest-waiting-${data.temp_user_id}`).emit('guest-denied', {
        reason: 'Host denied entry.'
      });
    });

    /**
     * Formal Leave: Triggered when a user explicitly leaves via the UI.
     */
    socket.on('leave-meeting', async (data: { meeting_id: string, user_id: number, name: string }) => {
      const { meeting_id, user_id, name } = data;

      try {
        // Clear connection_id so participant is no longer considered "live"
        await meetingRepo.updateParticipantStatus(meeting_id, user_id, { connection_id: null });
        await meetingService.leaveMeeting(meeting_id, user_id);
        socket.leave(meeting_id);
        io.to(meeting_id).emit('user-left', { user_id, name });

        // Restore global presence to online
        const user = socketToUser.get(socket.id);
        if (user) {
          await userRepo.updateUserStatus(user_id, 'online');
          io.to(`tenant-${user.tenant_id}`).emit('user-status-changed', { user_id, status: 'online' });
        }
      } catch (e) {
        console.error('Error in leave-meeting:', e);
      }
    });

    /**
     * Moderation & Status Controls
     */
    socket.on('mute-all', async (data: { meeting_id: string, actor_id: number, muted?: boolean }) => {
      const { meeting_id, actor_id, muted = true } = data;
      io.to(meeting_id).emit('audio-status-changed', { target_id: null, muted, actor_id });
      await meetingService.logModerationAction(meeting_id, actor_id, muted ? 'HOST_MUTE_ALL' : 'HOST_UNMUTE_ALL');
    });

    socket.on('toggle-audio', async (data: { meeting_id: string, actor_id: number, target_id: number, muted: boolean }) => {
      const { meeting_id, actor_id, target_id, muted } = data;
      io.to(meeting_id).emit('audio-status-changed', { target_id, muted, actor_id });
    });

    socket.on('toggle-video', async (data: { meeting_id: string, actor_id: number, target_id: number, muted: boolean }) => {
      const { meeting_id, actor_id, target_id, muted } = data;
      io.to(meeting_id).emit('video-status-changed', { target_id, muted, actor_id });
    });

    /**
     * @engagement Screen Sharing
     */
    socket.on('start-screen-share', async (data: { meeting_id: string, user_id: number, name: string }) => {
      const { meeting_id, user_id, name } = data;
      try {
        const participant = await meetingRepo.findParticipant(meeting_id, user_id);
        if (participant?.is_guest) {
          console.warn(`Guest user ${user_id} attempted to screen share. Blocked.`);
          return;
        }

        // Enforce Plan-based Feature Gate
        const feature = await featureRepo.getFeature(meeting_id, 'screen_share');
        if (!feature || !feature.is_enabled) {
          socket.emit('error', { message: 'Screen sharing is not included in your current plan tier.' });
          return;
        }
        socket.to(meeting_id).emit('screen-share-started', { user_id, name });
      } catch (e) {
        console.error('Failed to verify screen share permission:', e);
      }
    });

    socket.on('stop-screen-share', (data: { meeting_id: string, user_id: number }) => {
      const { meeting_id, user_id } = data;
      socket.to(meeting_id).emit('screen-share-stopped', { user_id });
    });

    /**
     * @engagement Real-time Annotations / Whiteboard
     */
    socket.on('get-annotation-state', (data: { meeting_id: string }) => {
      const { meeting_id } = data;
      const lock = annotationLocks.get(meeting_id) || { user_id: null, name: null };
      const settings = annotationSettings.get(meeting_id) || { enabled: true, internalOnly: false };
      
      socket.emit('annotation-control-updated', lock);
      socket.emit('annotation-settings-updated', settings);
    });

    socket.on('request-annotation-control', async (data: { meeting_id: string, user_id: number, name: string, is_guest?: boolean }) => {
      const { meeting_id, user_id, name, is_guest } = data;
      
      const settings = annotationSettings.get(meeting_id) || { enabled: true, internalOnly: false };
      
      // Enforce Plan-based Feature Gate
      try {
        const feature = await featureRepo.getFeature(meeting_id, 'annotation');
        if (!feature || !feature.is_enabled) {
          socket.emit('annotation-error', { message: 'Whiteboard/Annotation is not included in your current plan tier.' });
          return;
        }
      } catch (e) {
        console.error('Failed to verify annotation feature state:', e);
      }

      if (!settings.enabled) {
        socket.emit('annotation-error', { message: 'Annotation is currently disabled by the host.' });
        return;
      }
      
      if (settings.internalOnly && is_guest) {
        socket.emit('annotation-error', { message: 'Annotation is restricted to internal users only.' });
        return;
      }

      // Grant control
      annotationLocks.set(meeting_id, { user_id, name });
      
      // Notify EVERYONE in the room about the new controller
      io.to(meeting_id).emit('annotation-control-updated', { user_id, name });
    });

    socket.on('update-annotation-settings', async (data: { meeting_id: string, user_id: number, enabled: boolean, internalOnly: boolean }) => {
      const { meeting_id, user_id, enabled, internalOnly } = data;

      try {
        const details = await meetingService.getMeetingDetails(meeting_id);
        if (details.host_id !== user_id) {
          socket.emit('annotation-error', { message: 'Only the host can change annotation settings.' });
          return;
        }

        annotationSettings.set(meeting_id, { enabled, internalOnly });
        
        // If disabled, clear any existing lock
        if (!enabled) {
          annotationLocks.delete(meeting_id);
          io.to(meeting_id).emit('annotation-control-updated', { user_id: null, name: null });
        }

        io.to(meeting_id).emit('annotation-settings-updated', { enabled, internalOnly });
      } catch (e) {
        console.error('Failed to update annotation settings:', e);
      }
    });

    socket.on('send-annotation', async (data: { meeting_id: string, user_id: number, payload: any }) => {
      const { meeting_id, user_id, payload } = data;

      // Enforce lock
      const lock = annotationLocks.get(meeting_id);
      if (!lock || lock.user_id !== user_id) {
        // Silently ignore or send error
        return;
      }

      // Save to database for persistence
      try {
        await meetingService.saveAnnotation(meeting_id, user_id, payload);
      } catch (e) {
        console.error('Failed to save annotation:', e);
      }

      // Broadcast annotation data to all OTHER participants
      socket.to(meeting_id).emit('annotation-received', { user_id, payload });
    });

    /**
     * @engagement Real-time Chat
     */
    socket.on('send-chat-message', async (data: { meeting_id: string, user_id: number, name: string, text: string }) => {
      const { meeting_id, user_id, name, text } = data;

      try {
        const feature = await featureRepo.getFeature(meeting_id, 'messaging');
        if (feature && !feature.is_enabled) {
          socket.emit('error', { message: 'Messaging is disabled for this meeting.' });
          return;
        }
      } catch (e) {
        console.error('Failed to verify messaging feature state:', e);
      }

      const message = {
        id: Math.random().toString(36).substr(2, 9),
        user_id,
        name,
        text,
        timestamp: new Date().toISOString()
      };

      // Broadcast to EVERYONE in the meeting room (including the sender for consistency)
      io.to(meeting_id).emit('receive-chat-message', message);
    });

    /**
     * @engagement Feature Toggles
     */
    socket.on('feature-updated', (data: { meeting_id: string, featureKey: string, isEnabled: boolean }) => {
      const { meeting_id, featureKey, isEnabled } = data;
      // Broadcast to all OTHER participants in the room
      socket.to(meeting_id).emit('feature-updated', { featureKey, isEnabled });
    });

    /**
     * @engagement 1-on-1 Audio Calls
     */
    socket.on('call-user', (data: { caller_id: number, recipient_id: number, caller_name: string, caller_avatar?: string, agora_channel?: string }) => {
      const channel = data.agora_channel || `call_${data.caller_id}_${data.recipient_id}_${Date.now()}`;
      io.to(`user-${data.recipient_id}`).emit('incoming-call', {
        caller_id: data.caller_id,
        caller_name: data.caller_name,
        caller_avatar: data.caller_avatar,
        agora_channel: channel
      });
      
      // Audit log the call initiation
      auditRepo.logAction({
        actor_id: data.caller_id,
        action: 'AUDIO_CALL_INITIATED',
        metadata: {
          recipient_id: data.recipient_id,
          recipient_name: 'Team Member',
          channel: channel
        }
      }).catch(err => console.error('Failed to log call initiation:', err));
    });

    socket.on('accept-call', (data: { caller_id: number, recipient_id: number, agora_channel: string }) => {
      io.to(`user-${data.caller_id}`).emit('call-accepted', {
        recipient_id: data.recipient_id,
        agora_channel: data.agora_channel
      });

      // Audit log the call acceptance
      auditRepo.logAction({
        actor_id: data.recipient_id,
        action: 'AUDIO_CALL_ACCEPTED',
        metadata: {
          caller_id: data.caller_id,
          channel: data.agora_channel
        }
      }).catch(err => console.error('Failed to log call acceptance:', err));
    });

    socket.on('decline-call', (data: { caller_id: number, recipient_id: number }) => {
      io.to(`user-${data.caller_id}`).emit('call-declined', {
        recipient_id: data.recipient_id
      });

      // Audit log the call decline
      auditRepo.logAction({
        actor_id: data.recipient_id,
        action: 'AUDIO_CALL_DECLINED',
        metadata: {
          caller_id: data.caller_id
        }
      }).catch(err => console.error('Failed to log call decline:', err));
    });

    socket.on('cancel-call', async (data: { caller_id: number, recipient_id: number, caller_name?: string }) => {
      io.to(`user-${data.recipient_id}`).emit('call-cancelled', {
        caller_id: data.caller_id
      });

      // Audit log the call cancellation
      auditRepo.logAction({
        actor_id: data.caller_id,
        action: 'AUDIO_CALL_CANCELLED',
        metadata: {
          recipient_id: data.recipient_id
        }
      }).catch(err => console.error('Failed to log call cancellation:', err));

      // Generate a missed call notification
      const user = socketToUser.get(socket.id);
      if (user) {
        try {
          const notifSvc = await getNotifService();
          await notifSvc.notify(data.recipient_id, user.tenant_id, {
            type: 'in_app',
            title: 'Missed Call',
            body: `You have a missed audio call${data.caller_name ? ` from ${data.caller_name}` : ''}.`,
            data: {
              event_type: 'missed_call',
              caller_id: data.caller_id
            }
          });

          // Also insert a message into their direct messages
          const { createDirectMessage } = await import('../repositories/messaging.repository.js');
          const missedCallMsg = await createDirectMessage({
            tenant_id: user.tenant_id,
            sender_id: data.caller_id,
            recipient_id: data.recipient_id,
            content: 'Missed audio call',
            type: 'system',
            metadata: { event_type: 'missed_call' }
          });
          
          // Emit to both users to update chat screen instantly
          io.to(`user-${data.recipient_id}`).emit('new-direct-message', missedCallMsg);
          io.to(`user-${data.caller_id}`).emit('new-direct-message', missedCallMsg);
        } catch (err) {
          console.error('Failed to create missed call notification:', err);
        }
      }
    });

    socket.on('end-call', (data: { caller_id: number, recipient_id: number, duration?: number }) => {
      io.to(`user-${data.caller_id}`).emit('call-ended', { duration: data.duration, ended_by: data.caller_id });
      io.to(`user-${data.recipient_id}`).emit('call-ended', { duration: data.duration, ended_by: data.caller_id });

      // Audit log the call end
      auditRepo.logAction({
        actor_id: data.caller_id,
        action: 'AUDIO_CALL_ENDED',
        metadata: {
          recipient_id: data.recipient_id,
          duration_seconds: data.duration
        }
      }).catch(err => console.error('Failed to log call end:', err));
    });

    /**
     * Cleanup and Disconnection
     */
    socket.on('disconnect', async () => {
      const meeting_id = socketToMeeting.get(socket.id);
      if (meeting_id) {
        const session = hostSessions.get(meeting_id);
        if (session && session.socketId === socket.id) {
          const graceMs = session.gracePeriodMs || GRACE_PERIOD_MS;
          io.to(meeting_id).emit('host-status', { online: false, grace_period_ends_at: Date.now() + graceMs });

          const timeout = setTimeout(async () => {
            try {
              await meetingService.endMeeting(meeting_id);
              io.to(meeting_id).emit('meeting-ended', { reason: 'Grace period expired.' });
              const roomSockets = await io.in(meeting_id).fetchSockets();
              roomSockets.forEach(s => s.disconnect(true));
              hostSessions.delete(meeting_id);
            } catch (err) { }
          }, graceMs);

          hostSessions.set(meeting_id, { ...session, timeout });
        }
        socketToMeeting.delete(socket.id);
      }

      const user = socketToUser.get(socket.id);
      if (user) {
        try {
          await userRepo.updateUserStatus(user.user_id, 'offline');
          io.to(`tenant-${user.tenant_id}`).emit('user-status-changed', { user_id: user.user_id, status: 'offline' });
        } catch (err) {}
        socketToUser.delete(socket.id);
      }
    });
  });

  return io;
}

export function getIO() {
  if (!io) throw new Error('Socket.io not initialized.');
  return io;
}
